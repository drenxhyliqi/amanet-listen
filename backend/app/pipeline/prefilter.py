import re
from datetime import UTC, datetime, timedelta

from app.models import Author, Post

SHORTENER = re.compile(
    r"\b(bit\.ly|buff\.ly|tinyurl\.com|ow\.ly|lnkd\.in|linktr\.ee)/", re.IGNORECASE
)
HASHTAG = re.compile(r"#\w+")
BUSINESS_NAME = re.compile(
    r"\b(shop|store|boutique|realty|realtor|real estate|photography|law firm|attorneys?"
    r"|official|llc|inc|deals|agency|insurance|mortgage)\b",
    re.IGNORECASE,
)

MAX_HASHTAGS = 5
MIN_TEXT_LENGTH = 20
MIN_ACCOUNT_AGE = timedelta(days=30)


def prefilter(post: Post, author: Author, contacted_author_ids: set[int]) -> str | None:
    """Returns why a post should be filtered out, or None if it should go to the AI."""
    if author.do_not_contact:
        return "Asked not to be contacted"
    if author.id in contacted_author_ids:
        return "Already contacted"

    text = (post.text or "").strip()
    if len(text) < MIN_TEXT_LENGTH:
        return "Too short to judge"
    if SHORTENER.search(text):
        return "Marketing link (link shortener)"
    if len(HASHTAG.findall(text)) > MAX_HASHTAGS:
        return "Too many hashtags (typical of marketing)"

    handle_words = re.sub(r"[._-]", " ", author.handle)
    if BUSINESS_NAME.search(f"{author.display_name or ''} {handle_words}"):
        return "Business account"

    if (
        author.account_created_at
        and datetime.now(UTC) - author.account_created_at < MIN_ACCOUNT_AGE
    ):
        return "Very new account (possible bot)"

    return None
