from pydantic import BaseModel, ConfigDict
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
        # Trim spaces, drop empty entries and duplicates (keeping the order).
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