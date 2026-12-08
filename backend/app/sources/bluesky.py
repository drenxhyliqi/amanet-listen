from datetime import UTC, datetime, timedelta

import httpx

from app.models import Platform
from app.sources.base import FoundAuthor, FoundPost

from app.sources.base import FoundAuthor, FoundPost, parse_date

# Bluesky's public search: no login needed, read-only.
SEARCH_URL = "https://api.bsky.app/xrpc/app.bsky.feed.searchPosts"


def search_bluesky(query: str, limit: int = 50, since_days: int = 7) -> list[FoundPost]:
    # Only send what we know Bluesky's public search accepts: the query and a limit.
    # Language, age and order are handled below, in our own code.
    params = {"q": query, "limit": min(limit, 100), "sort": "latest"}
    response = httpx.get(SEARCH_URL, params=params, timeout=15)
    response.raise_for_status()  # turns HTTP errors (4xx/5xx) into an exception

    cutoff = datetime.now(UTC) - timedelta(days=since_days)
    posts = [_to_found_post(post) for post in response.json().get("posts", [])]
    posts = [p for p in posts if p.lang is None or p.lang.lower().startswith("en")]
    posts = [p for p in posts if p.posted_at >= cutoff]  # only recent posts
    posts.sort(key=lambda p: p.posted_at, reverse=True)  # newest first
    return posts


def _to_found_post(post: dict) -> FoundPost:
    author = post["author"]
    record = post["record"]
    handle = author["handle"]
    # The uri looks like at://did:plc:abc/app.bsky.feed.post/3kx…; the last part is the post's id.
    short_id = post["uri"].rsplit("/", 1)[-1]
    langs = record.get("langs") or []

    return FoundPost(
        platform=Platform.BLUESKY,
        platform_post_id=post["uri"],
        text=record.get("text", ""),
        url=f"https://bsky.app/profile/{handle}/post/{short_id}",
        lang=langs[0] if langs else None,
        posted_at=_parse_date(record.get("createdAt")) or datetime.now(UTC),
        author=FoundAuthor(
            platform_user_id=author["did"],  # permanent account id (handles can change)
            handle=handle,
            display_name=author.get("displayName"),
            profile_url=f"https://bsky.app/profile/{handle}",
            account_created_at=_parse_date(author.get("createdAt")),
        ),
    )

