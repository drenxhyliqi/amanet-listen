from dataclasses import dataclass
from datetime import datetime


@dataclass
class FoundAuthor:
    """An account as a platform gives it, before we save it."""

    platform_user_id: str
    handle: str
    display_name: str | None
    profile_url: str
    account_created_at: datetime | None = None
    followers_count: int | None = None
    following_count: int | None = None
    posts_count: int | None = None


@dataclass
class FoundPost:
    """A post in the same shape for every platform."""

    platform: str  # bluesky or x
    platform_post_id: str
    text: str
    url: str
    lang: str | None
    posted_at: datetime
    author: FoundAuthor


def parse_date(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value)
    except ValueError:
        return None


def as_phrase(keyword: str) -> str:
    """Quote multi-word keywords so they search as one phrase, not word AND word."""
    keyword = keyword.strip()
    if " " in keyword and not (keyword.startswith('"') and keyword.endswith('"')):
        return f'"{keyword}"'
    return keyword  # single words, hashtags and quoted phrases stay as they are
