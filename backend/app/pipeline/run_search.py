import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import SessionLocal
from app.models import (
    Author,
    Draft,
    Platform,
    Post,
    ResultStatus,
    Review,
    ReviewAction,
    Search,
    SearchResult,
    SearchStatus,
)
from app.pipeline.classify import classify, decide
from app.pipeline.draft import draft_reply
from app.pipeline.prefilter import prefilter
from app.sources.base import FoundPost
from app.sources.bluesky import search_bluesky
from app.sources.x import search_x

logger = logging.getLogger(__name__)


def run_search(search_id: int) -> None:
    """Runs in the background after POST /api/searches has answered."""
    # Own session, the request's one is already closed by now.
    with SessionLocal() as db:
        search = db.get(Search, search_id)
        if search is None:
            return

        try:
            found, errors = _fetch(search)
            search.found_count = len(found)
            db.commit()  # so the frontend can show progress

            # Never contact the same author twice.
            contacted = set(
                db.scalars(
                    select(Post.author_id)
                    .join(SearchResult, SearchResult.post_id == Post.id)
                    .join(Review, Review.search_result_id == SearchResult.id)
                    .where(Review.action == ReviewAction.APPROVED)
                )
            )
            for post in found:
                _save(db, search, post, contacted)
            db.commit()

            _classify_new(db, search)
            db.commit()

            _draft_matches(db, search)
            db.commit()

            # Only failed if nothing was found and something broke.
            # If X fails but Bluesky works, it's done with a note.
            search.status = (
                SearchStatus.FAILED if errors and not found else SearchStatus.DONE
            )
            search.error = "; ".join(errors) or None
        except Exception as exc:  # save anything unexpected instead of losing it
            logger.exception("Search %s failed", search_id)
            db.rollback()
            search.status = SearchStatus.FAILED
            search.error = f"Unexpected error: {exc}"

        search.finished_at = datetime.now(UTC)
        db.commit()


def _fetch(search: Search) -> tuple[list[FoundPost], list[str]]:
    found: dict[
        tuple[str, str], FoundPost
    ] = {}  # keyed by platform and post id, so no duplicates
    errors: list[str] = []

    if Platform.BLUESKY in search.platforms:
        # Bluesky ANDs the words in one query, so one request per keyword.
        for keyword in search.keywords:
            try:
                for post in search_bluesky(
                    keyword, limit=100, since_days=settings.search_window_days
                ):
                    found[(post.platform, post.platform_post_id)] = post
            except Exception as exc:  # one bad keyword shouldn't stop the search
                logger.exception("Bluesky search failed for %r", keyword)
                errors.append(f"Bluesky ({keyword}): {exc}")

    if Platform.X in search.platforms:
        try:
            for post in search_x(search.keywords):
                found[(post.platform, post.platform_post_id)] = post
        except Exception as exc:  # if X fails, Bluesky results still count
            logger.exception("X search failed")
            errors.append(f"X: {exc}")

    return list(found.values()), errors


def _save(db: Session, search: Search, found: FoundPost, contacted: set[int]) -> None:
    author = _upsert_author(db, found)

    post = db.scalar(
        select(Post).where(
            Post.platform == found.platform,
            Post.platform_post_id == found.platform_post_id,
        )
    )
    if post is None:  # store each post once, even across searches
        post = Post(
            platform=found.platform,
            platform_post_id=found.platform_post_id,
            author=author,
            text=found.text,
            url=found.url,
            lang=found.lang,
            posted_at=found.posted_at,
        )
        db.add(post)
        db.flush()  # need the id right away

    already_linked = db.scalar(
        select(SearchResult.id).where(
            SearchResult.search_id == search.id,
            SearchResult.post_id == post.id,
        )
    )
    if already_linked is None:
        reason = prefilter(post, author, contacted)
        db.add(
            SearchResult(
                search=search,
                post=post,
                status=ResultStatus.FILTERED_OUT if reason else ResultStatus.NEW,
                filter_reason=reason,
            )
        )


def _upsert_author(db: Session, found: FoundPost) -> Author:
    data = found.author
    author = db.scalar(
        select(Author).where(
            Author.platform == found.platform,
            Author.platform_user_id == data.platform_user_id,
        )
    )
    if author is None:
        author = Author(platform=found.platform, platform_user_id=data.platform_user_id)
        db.add(author)

    # Always refresh, handles and follower counts change.
    author.handle = data.handle
    author.display_name = data.display_name
    author.profile_url = data.profile_url
    author.account_created_at = data.account_created_at
    author.followers_count = data.followers_count
    author.following_count = data.following_count
    author.posts_count = data.posts_count

    # Flush now so a second post by the same author finds this row
    # and doesn't make a duplicate. Autoflush is off.
    db.flush()
    return author


def _safe_classify(text: str, life_event: str, posted_at: datetime):
    """One API error shouldn't stop the search. The post just shows as couldn't be checked."""
    try:
        return classify(text, life_event, posted_at)
    except Exception:
        logger.exception("Classification failed")  # full error goes to the server log
        return None


def _classify_new(db: Session, search: Search) -> None:
    results = list(
        db.scalars(
            select(SearchResult)
            .join(Post, SearchResult.post_id == Post.id)
            .where(
                SearchResult.search_id == search.id,
                SearchResult.status == ResultStatus.NEW,
            )
            .order_by(Post.posted_at.desc())  # the limit below cuts the oldest
        )
    )
    to_check = results[: settings.classify_max_per_search]
    for result in results[
        settings.classify_max_per_search :
    ]:  # over the limit, say so instead of hiding them
        result.status = ResultStatus.FILTERED_OUT
        result.filter_reason = "Not checked (limit per search)"

    # Check a few posts at once. Threads only call OpenAI.
    # All database work stays here, a session isn't thread safe.
    with ThreadPoolExecutor(max_workers=settings.ai_workers) as pool:
        futures = {
            pool.submit(
                _safe_classify,
                result.post.text,
                search.life_event,
                result.post.posted_at,
            ): result
            for result in to_check
        }
        for checked, future in enumerate(as_completed(futures), start=1):
            result, verdict = futures[future], future.result()
            result.status, result.filter_reason = decide(verdict)
            if verdict is not None:
                result.category = verdict.category
                result.is_own_event = verdict.category == "own_event"
                result.sensitive = verdict.sensitive
                result.exclude_reason = (
                    None if verdict.exclude_reason == "none" else verdict.exclude_reason
                )
                result.match = None if verdict.match == "none" else verdict.match
                result.reason = verdict.reason
                result.classify_model = settings.openai_classify_model
            search.checked_count = checked
            if checked % 10 == 0:
                db.commit()  # let the frontend show progress

    search.matched_count = sum(
        r.status == ResultStatus.PENDING_REVIEW for r in to_check
    )


def _safe_draft(
    text: str, life_event: str, sensitive: bool, posted_at: datetime
) -> str | None:
    """Same idea as _safe_classify. A failed draft just leaves the post without one."""
    try:
        return draft_reply(text, life_event, sensitive, posted_at)
    except Exception:
        logger.exception("Drafting failed")
        return None


def _draft_matches(db: Session, search: Search) -> None:
    results = list(
        db.scalars(
            select(SearchResult).where(
                SearchResult.search_id == search.id,
                SearchResult.status == ResultStatus.PENDING_REVIEW,
            )
        )
    )

    # Same as classifying, threads only call OpenAI.
    with ThreadPoolExecutor(max_workers=settings.ai_workers) as pool:
        futures = {
            pool.submit(
                _safe_draft,
                result.post.text,
                search.life_event,
                result.sensitive,
                result.post.posted_at,
            ): result
            for result in results
        }
        for future in as_completed(futures):
            result, text = futures[future], future.result()
            if text:  # no draft, the reviewer can write one or regenerate
                db.add(
                    Draft(
                        search_result_id=result.id,
                        version=1,
                        text=text,
                        model=settings.openai_draft_model,
                    )
                )
