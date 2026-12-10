from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models import LifeEvent, Platform


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    name: str


class SearchCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    keywords: list[str] = Field(min_length=1, max_length=10)
    life_event: LifeEvent
    platforms: list[Platform] = Field(min_length=1)

    @field_validator("keywords")
    @classmethod
    def clean_keywords(cls, keywords: list[str]) -> list[str]:
        # Trim, drop empty ones and duplicates, keep the order.
        cleaned = list(dict.fromkeys(k.strip() for k in keywords if k.strip()))
        if not cleaned:
            raise ValueError("Enter at least one keyword")
        return cleaned


class SearchOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    keywords: list[str]
    life_event: str
    platforms: list[str]
    status: str
    found_count: int
    checked_count: int
    matched_count: int
    error: str | None
    created_at: datetime
    finished_at: datetime | None


class PostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    platform: str
    text: str
    url: str
    posted_at: datetime


class AuthorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    handle: str
    display_name: str | None
    profile_url: str | None
    account_created_at: datetime | None
    followers_count: int | None


class DraftOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    version: int
    text: str


class ResultOut(BaseModel):
    id: int
    search_id: int
    status: str
    match: str | None
    reason: str | None
    filter_reason: str | None
    category: str | None
    sensitive: bool
    post: PostOut
    author: AuthorOut
    draft: DraftOut | None
    already_contacted: bool


class ApproveIn(BaseModel):
    draft_id: int | None = None  # None means written from scratch
    final_text: str = Field(min_length=1, max_length=1000)  # exactly what gets posted


class ReviewOut(BaseModel):
    id: int
    action: str
    final_text: str | None
    was_edited: bool
    created_at: datetime
    reviewer: str
    platform: str
    author_handle: str
    post_text: str
    post_url: str
