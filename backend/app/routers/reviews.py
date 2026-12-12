from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import select

from app.auth import CurrentUser
from app.db import DbSession
from app.models import Review
from app.schemas import ReviewOut

router = APIRouter(prefix="/api/reviews", tags=["reviews"])


@router.get("", response_model=list[ReviewOut])
def list_reviews(
    user: CurrentUser,
    db: DbSession,
    # can repeat, so History can ask for skipped and cleared together
    action: Annotated[list[str] | None, Query()] = None,
) -> list[ReviewOut]:
    """Every decision a reviewer made, newest first. Rows never change."""
    query = select(Review).order_by(Review.created_at.desc()).limit(200)
    if action:
        query = query.where(Review.action.in_(action))
    return [_to_out(review) for review in db.scalars(query)]


def _to_out(review: Review) -> ReviewOut:
    post = review.search_result.post
    return ReviewOut(
        id=review.id,
        action=review.action,
        final_text=review.final_text,
        was_edited=review.was_edited,
        created_at=review.created_at,
        reviewer=review.user.name,
        platform=post.platform,
        author_handle=post.author.handle,
        post_text=post.text,
        post_url=post.url,
    )
