from datetime import UTC, datetime, timedelta

import httpx

from app.models import Platform
from app.sources.base import FoundAuthor, FoundPost, as_phrase, parse_date

# Public search, no login needed.
SEARCH_URL = "https://api.bsky.app/xrpc/app.bsky.feed.searchPosts"


def search_bluesky(query: str, limit: int = 50, since_days: int = 7) -> list[FoundPost]:
    # Only send params we know the public search accepts.
    # Language, age and order get handled below.
    params = {"q": as_phrase(query), "limit": min(limit, 100), "sort": "latest"}
    response = httpx.get(SEARCH_URL, params=params, timeout=15)
    response.raise_for_status()

    cutoff = datetime.now(UTC) - timedelta(days=since_days)
    posts = [_to_found_post(post) for post in response.json().get("posts", [])]
    posts = [p for p in posts if p.lang is None or p.lang.lower().startswith("en")]
    posts = [p for p in posts if p.posted_at >= cutoff]
    posts.sort(key=lambda p: p.posted_at, reverse=True)
    return posts


def _to_found_post(post: dict) -> FoundPost:
    author = post["author"]
    record = post["record"]
    handle = author["handle"]
    # The last part of the uri is the post id.
    short_id = post["uri"].rsplit("/", 1)[-1]
    langs = record.get("langs") or []

    return FoundPost(
        platform=Platform.BLUESKY,
        platform_post_id=post["uri"],
        text=record.get("text", ""),
        url=f"https://bsky.app/profile/{handle}/post/{short_id}",
        lang=langs[0] if langs else None,
        posted_at=parse_date(record.get("createdAt")) or datetime.now(UTC),
        author=FoundAuthor(
            platform_user_id=author["did"],  # the did never changes, handles can
            handle=handle,
            display_name=author.get("displayName"),
            profile_url=f"https://bsky.app/profile/{handle}",
            account_created_at=parse_date(author.get("createdAt")),
        ),
    )
