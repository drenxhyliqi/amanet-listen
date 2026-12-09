from datetime import UTC, datetime

import httpx

from app.config import settings
from app.models import Platform
from app.sources.base import FoundAuthor, FoundPost, as_phrase, parse_date

# X API v2 recent search: covers about the last 7 days. App-only Bearer Token: read-only.
SEARCH_URL = "https://api.x.com/2/tweets/search/recent"


def search_x(keywords: list[str], limit: int | None = None) -> list[FoundPost]:
    if not settings.x_bearer_token:
        raise RuntimeError("X is not configured (no X_BEARER_TOKEN)")

    # X charges per post returned, so never read more than our configured cap.
    cap = settings.x_max_posts_per_search
    max_posts = min(limit or cap, cap)

    # X supports OR, so all keywords go into one request: one call, same cost per post.
    query = " OR ".join(as_phrase(keyword) for keyword in keywords)
    params = {
        "query": f"({query}) -is:retweet lang:en",  # original posts only, in English
        "max_results": max(10, min(max_posts, 100)),  # X requires 10–100 per request
        "tweet.fields": "created_at,lang,author_id",
        "expansions": "author_id",  # include each post's author in the same response
        "user.fields": "created_at,public_metrics,username,name",
    }
    headers = {"Authorization": f"Bearer {settings.x_bearer_token}"}
    response = httpx.get(SEARCH_URL, params=params, headers=headers, timeout=15)
    response.raise_for_status()
    data = response.json()

    # X returns posts and authors in two separate lists, linked by the author's id.
    users = {user["id"]: user for user in data.get("includes", {}).get("users", [])}

    posts = []
    for tweet in data.get("data", []):
        user = users.get(tweet["author_id"])
        if user is not None:
            posts.append(_to_found_post(tweet, user))
    return posts[:max_posts]


def _to_found_post(tweet: dict, user: dict) -> FoundPost:
    metrics = user.get("public_metrics", {})
    username = user["username"]

    return FoundPost(
        platform=Platform.X,
        platform_post_id=tweet["id"],
        text=tweet["text"],
        url=f"https://x.com/{username}/status/{tweet['id']}",
        lang=tweet.get("lang"),
        posted_at=parse_date(tweet.get("created_at")) or datetime.now(UTC),
        author=FoundAuthor(
            platform_user_id=user["id"],
            handle=username,
            display_name=user.get("name"),
            profile_url=f"https://x.com/{username}",
            # Bot signals from the research: very new accounts, odd follower ratios.
            account_created_at=parse_date(user.get("created_at")),
            followers_count=metrics.get("followers_count"),
            following_count=metrics.get("following_count"),
            posts_count=metrics.get("tweet_count"),
        ),
    )
