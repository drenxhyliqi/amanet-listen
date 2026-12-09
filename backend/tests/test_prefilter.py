from datetime import UTC, datetime, timedelta

from app.models import Author, Post
from app.pipeline.prefilter import prefilter


def make(
    text: str, handle: str = "jane.bsky.social", name: str = "Jane", age_days: int = 900
):
    author = Author(
        id=1,
        handle=handle,
        display_name=name,
        do_not_contact=False,
        account_created_at=datetime.now(UTC) - timedelta(days=age_days),
    )
    return Post(text=text), author


def test_real_post_passes():
    post, author = make(
        "Our daughter was born on Tuesday and we are so tired and so happy"
    )
    assert prefilter(post, author, set()) is None


def test_link_shortener_is_filtered():
    post, author = make(
        "Thinking of buying a house? Read our full guide buff.ly/3abc #HomeBuying"
    )
    assert prefilter(post, author, set()) == "Marketing link (link shortener)"


def test_business_name_is_filtered():  # like the real estate agents
    post, author = make(
        "Just listed: a lovely three bedroom family home",
        handle="sunny.realty.bsky.social",
    )
    assert prefilter(post, author, set()) == "Business account"


def test_new_account_is_filtered():  # like the AI/bot accounts on X
    post, author = make(
        "Welcome to the world little one, we love you so much", age_days=3
    )
    assert prefilter(post, author, set()) == "Very new account (possible bot)"


def test_already_contacted_is_filtered():
    post, author = make("Our son arrived this morning and everyone is doing well")
    assert prefilter(post, author, contacted_author_ids={1}) == "Already contacted"


def test_x_photo_link_is_not_a_shortener():  # t.co appears on almost every X post with a photo
    post, author = make("Meet our little girl, born last night! https://t.co/AbC123")
    assert prefilter(post, author, set()) is None
