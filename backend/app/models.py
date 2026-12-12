from datetime import datetime
from enum import StrEnum

from sqlalchemy import DateTime, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class ResultStatus(StrEnum):
    NEW = "new"  # passed the pre-filter, waiting for the AI
    FILTERED_OUT = "filtered_out"
    PENDING_REVIEW = "pending_review"
    APPROVED = "approved"
    SKIPPED = "skipped"
    CLEARED = "cleared"  # removed with Clear queue, nobody read it


class SearchStatus(StrEnum):
    RUNNING = "running"
    DONE = "done"
    FAILED = "failed"


class ReviewAction(StrEnum):
    APPROVED = "approved"
    SKIPPED = "skipped"
    CLEARED = "cleared"  # removed with Clear queue, nobody read it


class LifeEvent(StrEnum):
    NEW_BABY = "new_baby"
    NEW_HOME = "new_home"
    NEW_BUSINESS = "new_business"
    LOSS_OF_PARENT = "loss_of_parent"


class Platform(StrEnum):
    BLUESKY = "bluesky"
    X = "x"


class Match(StrEnum):
    HIGH = "high"
    MEDIUM = "medium"


# Tables


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    password_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Search(Base):
    __tablename__ = "searches"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(200))
    keywords: Mapped[list[str]] = mapped_column(ARRAY(String))
    life_event: Mapped[str] = mapped_column(String(50))
    platforms: Mapped[list[str]] = mapped_column(ARRAY(String))
    status: Mapped[str] = mapped_column(String(20), default=SearchStatus.RUNNING)
    found_count: Mapped[int] = mapped_column(default=0)
    checked_count: Mapped[int] = mapped_column(default=0)
    matched_count: Mapped[int] = mapped_column(default=0)
    error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    user: Mapped[User] = relationship()


class Author(Base):
    __tablename__ = "authors"
    __table_args__ = (UniqueConstraint("platform", "platform_user_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    platform: Mapped[str] = mapped_column(String(20))
    platform_user_id: Mapped[str] = mapped_column(String(100))
    handle: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str | None] = mapped_column(String(255))
    profile_url: Mapped[str | None] = mapped_column(Text)
    account_created_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    followers_count: Mapped[int | None]
    following_count: Mapped[int | None]
    posts_count: Mapped[int | None]
    do_not_contact: Mapped[bool] = mapped_column(default=False)


class Post(Base):
    __tablename__ = "posts"
    __table_args__ = (UniqueConstraint("platform", "platform_post_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    platform: Mapped[str] = mapped_column(String(20))
    platform_post_id: Mapped[str] = mapped_column(String(100))
    author_id: Mapped[int] = mapped_column(ForeignKey("authors.id"), index=True)
    text: Mapped[str] = mapped_column(Text)
    url: Mapped[str] = mapped_column(Text)
    lang: Mapped[str | None] = mapped_column(String(10))
    posted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    fetched_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    author: Mapped[Author] = relationship()


class SearchResult(Base):
    __tablename__ = "search_results"
    __table_args__ = (UniqueConstraint("search_id", "post_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    search_id: Mapped[int] = mapped_column(ForeignKey("searches.id"), index=True)
    post_id: Mapped[int] = mapped_column(ForeignKey("posts.id"))
    status: Mapped[str] = mapped_column(String(20), index=True)
    filter_reason: Mapped[str | None] = mapped_column(String(100))
    category: Mapped[str | None] = mapped_column(String(50))
    is_own_event: Mapped[bool | None]
    sensitive: Mapped[bool] = mapped_column(default=False)
    exclude_reason: Mapped[str | None] = mapped_column(String(50))
    match: Mapped[str | None] = mapped_column(String(10))
    reason: Mapped[str | None] = mapped_column(Text)
    classify_model: Mapped[str | None] = mapped_column(String(50))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    search: Mapped[Search] = relationship()
    post: Mapped[Post] = relationship()


class Draft(Base):
    __tablename__ = "drafts"
    __table_args__ = (UniqueConstraint("search_result_id", "version"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    search_result_id: Mapped[int] = mapped_column(ForeignKey("search_results.id"))
    version: Mapped[int]
    text: Mapped[str] = mapped_column(Text)
    model: Mapped[str] = mapped_column(String(50))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Review(Base):
    """Append only. Rows get added, never changed or deleted."""

    __tablename__ = "reviews"

    id: Mapped[int] = mapped_column(primary_key=True)
    search_result_id: Mapped[int] = mapped_column(
        ForeignKey("search_results.id"), index=True
    )
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    final_text: Mapped[str | None] = mapped_column(Text)
    was_edited: Mapped[bool] = mapped_column(default=False)
    draft_id: Mapped[int | None] = mapped_column(ForeignKey("drafts.id"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    user: Mapped[User] = relationship()
    search_result: Mapped[SearchResult] = relationship()
