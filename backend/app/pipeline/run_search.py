from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models import Author, Platform, Post, ResultStatus, Search, SearchResult, SearchStatus
from app.sources.base import FoundPost
from app.sources.bluesky import search_bluesky
from app.sources.x import search_x


def run_search(search_id: int) -> None:
    """Runs in the background, after POST /api/searches has already answered."""
    # Its own database session: the request's session is already closed when this runs.
    with SessionLocal() as db:
        search = db.get(Search, search_id)
        if search is None:
            return

        try:
            found, errors = _fetch(search)
            search.found_count = len(found)
            db.commit()  # progress the frontend can already show

            for post in found:
                _save(db, search, post)
            db.commit()

            # Failed only if nothing was found AND something went wrong.
            # If X failed but Bluesky worked, the search is "done", with a note.
            search.status = SearchStatus.FAILED if errors and not found else SearchStatus.DONE
            search.error = "; ".join(errors) or None
        except Exception as exc:  # anything unexpected is recorded, never lost silently
            db.rollback()
            search.status = SearchStatus.FAILED
            search.error = f"Unexpected error: {exc}"

        search.finished_at = datetime.now(UTC)
        db.commit()


def _fetch(search: Search) -> tuple[list[FoundPost], list[str]]:
    found: dict[tuple[str, str], FoundPost] = {}  # key (platform, post id): no duplicates
    errors: list[str] = []

    if Platform.BLUESKY in search.platforms:
        # Bluesky treats words in one query as AND, so each keyword is its own request.
        for keyword in search.keywords:
            try:
                for post in search_bluesky(keyword, limit=100):
                    found[(post.platform, post.platform_post_id)] = post
            except Exception as exc:
                errors.append(f"Bluesky ({keyword}): {exc}")

    if Platform.X in search.platforms:
        # X supports OR, so all keywords go into one request: one call, same cost per post.
        query = " OR ".join(_x_term(keyword) for keyword in search.keywords)
        try:
            for post in search_x(query):
                found[(post.platform, post.platform_post_id)] = post
        except Exception as exc:
            errors.append(f"X: {exc}")

    return list(found.values()), errors


def _x_term(keyword: str) -> str:
    # Multi-word keywords become exact phrases: "new baby", not new AND baby.
    return f'"{keyword}"' if " " in keyword else keyword


def _save(db: Session, search: Search, found: FoundPost) -> None:
    author = _upsert_author(db, found)

    post = db.scalar(
        select(Post).where(
            Post.platform == found.platform,
            Post.platform_post_id == found.platform_post_id,
        )
    )
    if post is None:  # stored once, even if an earlier search already found it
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
        db.flush()  # gives the new post its id now

    already_linked = db.scalar(
        select(SearchResult.id).where(
            SearchResult.search_id == search.id,
            SearchResult.post_id == post.id,
        )
    )
    if already_linked is None:
        # Wednesday's AI step will decide the real status. Until then, everything waits for review.
        db.add(SearchResult(search=search, post=post, status=ResultStatus.PENDING_REVIEW))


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

    # Refresh the details every time: handles and follower counts change.
    author.handle = data.handle
    author.display_name = data.display_name
    author.profile_url = data.profile_url
    author.account_created_at = data.account_created_at
    author.followers_count = data.followers_count
    author.following_count = data.following_count
    author.posts_count = data.posts_count

    # Write it now, so a second post by the same author in this search finds this row
    # instead of creating a duplicate (our session doesn't flush automatically).
    db.flush()
    return author