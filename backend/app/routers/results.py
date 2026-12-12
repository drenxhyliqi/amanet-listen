import logging

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.config import settings
from app.db import DbSession
from app.models import Draft, Post, ResultStatus, Review, ReviewAction, SearchResult
from app.pipeline.draft import draft_reply
from app.schemas import ApproveIn, AuthorOut, DraftOut, PostOut, ResultOut

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/results", tags=["results"])


@router.get("", response_model=list[ResultOut])
def list_results(
    user: CurrentUser,  # login required
    db: DbSession,
    status_filter: str = Query(ResultStatus.PENDING_REVIEW, alias="status"),
    search_id: int | None = None,
) -> list[ResultOut]:
    # Several searches can find the same post, so show it once with its newest result.
    newest = select(func.max(SearchResult.id)).where(
        SearchResult.status == status_filter
    )
    if search_id is not None:
        newest = newest.where(SearchResult.search_id == search_id)
    newest = newest.group_by(SearchResult.post_id)

    query = (
        select(SearchResult)
        .join(Post, SearchResult.post_id == Post.id)
        .where(SearchResult.id.in_(newest))
        .order_by(Post.posted_at.desc())
        .limit(200)
    )
    return [_to_out(db, result) for result in db.scalars(query)]


@router.post("/{result_id}/approve", response_model=ResultOut)
def approve(
    result_id: int, body: ApproveIn, user: CurrentUser, db: DbSession
) -> ResultOut:
    result = _get_pending(db, result_id, lock=True)
    if _already_contacted(db, result):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "This person was already contacted"
        )

    draft = db.get(Draft, body.draft_id) if body.draft_id else None
    if draft is not None and draft.search_result_id != result.id:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "That draft belongs to another post"
        )

    final_text = body.final_text.strip()
    db.add(
        Review(
            search_result_id=result.id,
            user_id=user.id,
            action=ReviewAction.APPROVED,
            final_text=final_text,
            draft_id=draft.id if draft else None,
            was_edited=draft is None or final_text != draft.text.strip(),
        )
    )
    result.status = ResultStatus.APPROVED
    # Close this post's other open results too, so it can't come back from another search.
    db.execute(
        update(SearchResult)
        .where(
            SearchResult.post_id == result.post_id,
            SearchResult.status == ResultStatus.PENDING_REVIEW,
        )
        .values(status=result.status)
    )
    db.commit()
    return _to_out(db, result)


@router.post("/{result_id}/skip", response_model=ResultOut)
def skip(result_id: int, user: CurrentUser, db: DbSession) -> ResultOut:
    result = _get_pending(db, result_id, lock=True)
    db.add(
        Review(search_result_id=result.id, user_id=user.id, action=ReviewAction.SKIPPED)
    )
    result.status = ResultStatus.SKIPPED
    # Close this post's other open results too, so it can't come back from another search.
    db.execute(
        update(SearchResult)
        .where(
            SearchResult.post_id == result.post_id,
            SearchResult.status == ResultStatus.PENDING_REVIEW,
        )
        .values(status=result.status)
    )
    db.commit()
    return _to_out(db, result)


@router.post("/clear")
def clear_queue(
    user: CurrentUser, db: DbSession, search_id: int | None = None
) -> dict[str, int]:
    """Empty the queue when no more replies are wanted. It only removes, never sends."""
    query = select(SearchResult).where(
        SearchResult.status == ResultStatus.PENDING_REVIEW
    )
    if search_id is not None:
        query = query.where(SearchResult.search_id == search_id)
    results = list(db.scalars(query.with_for_update()))
    for result in results:
        # its own action, so History doesn't pretend someone read and skipped it
        db.add(
            Review(
                search_result_id=result.id,
                user_id=user.id,
                action=ReviewAction.CLEARED,
            )
        )
        result.status = ResultStatus.CLEARED
    # like skip, the same post found by another search must not come back
    db.execute(
        update(SearchResult)
        .where(
            SearchResult.post_id.in_([r.post_id for r in results]),
            SearchResult.status == ResultStatus.PENDING_REVIEW,
        )
        .values(status=ResultStatus.CLEARED)
    )
    db.commit()
    return {"cleared": len(results)}


@router.post("/{result_id}/regenerate", response_model=DraftOut)
def regenerate(result_id: int, user: CurrentUser, db: DbSession) -> Draft:
    # No lock here: writing a draft takes a few seconds and decides nothing.
    result = _get_pending(db, result_id, lock=False)
    try:
        text = draft_reply(
            result.post.text,
            result.search.life_event,
            result.sensitive,
            result.post.posted_at,
        )
    except Exception:  # OpenAI down, tell the reviewer instead of crashing
        logger.exception("Regenerating a draft failed")
        text = None
    if text is None:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            "Couldn't write a new draft. Try again or write your own.",
        )

    latest = _latest_draft(db, result.id)
    draft = Draft(
        search_result_id=result.id,
        version=latest.version + 1
        if latest
        else 1,  # a new version, the old ones are kept
        text=text,
        model=settings.openai_draft_model,
    )
    db.add(draft)
    db.commit()
    db.refresh(draft)
    return draft


def _get_pending(db: Session, result_id: int, lock: bool) -> SearchResult:
    # with_for_update locks the row until commit, so two reviewers can't decide the same post at once.
    result = db.get(SearchResult, result_id, with_for_update=lock)
    if result is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Result not found")
    if result.status != ResultStatus.PENDING_REVIEW:
        raise HTTPException(status.HTTP_409_CONFLICT, "This post was already reviewed")
    return result


def _latest_draft(db: Session, result_id: int) -> Draft | None:
    return db.scalar(
        select(Draft)
        .where(Draft.search_result_id == result_id)
        .order_by(Draft.version.desc())
        .limit(1)
    )


def _already_contacted(db: Session, result: SearchResult) -> bool:
    """True if this author already received an approved message, from any search."""
    approved_id = db.scalar(
        select(Review.id)
        .join(SearchResult, Review.search_result_id == SearchResult.id)
        .join(Post, SearchResult.post_id == Post.id)
        .where(
            Review.action == ReviewAction.APPROVED,
            Post.author_id == result.post.author_id,
        )
        .limit(1)
    )
    return approved_id is not None


def _to_out(db: Session, result: SearchResult) -> ResultOut:
    draft = _latest_draft(db, result.id)
    return ResultOut(
        id=result.id,
        search_id=result.search_id,
        status=result.status,
        match=result.match,
        reason=result.reason,
        filter_reason=result.filter_reason,
        category=result.category,
        sensitive=result.sensitive,
        post=PostOut.model_validate(result.post),
        author=AuthorOut.model_validate(result.post.author),
        draft=DraftOut.model_validate(draft) if draft else None,
        already_contacted=(
            result.status == ResultStatus.PENDING_REVIEW
            and _already_contacted(db, result)
        ),
    )
