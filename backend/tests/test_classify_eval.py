from datetime import UTC, datetime, timedelta

import pytest

from app.config import settings
from app.models import ResultStatus
from app.pipeline.classify import classify, decide

# Pretend every example was posted a few hours ago.
RECENT = datetime.now(UTC) - timedelta(hours=3)

pytestmark = [
    pytest.mark.eval,
    pytest.mark.skipif(not settings.openai_api_key, reason="needs OPENAI_API_KEY"),
]

# life event, post text, accepted categories or None for any, reaches review
CASES = [
    (
        "new_baby",
        (
            "She's here! Our daughter Lily was born last night at 3:12am. "
            "Exhausted, but we're so in love already."
        ),
        ("own_event",),
        True,
    ),
    (
        "new_baby",
        (
            "Singer Ana Rivera shares first photos of her newborn son and "
            "reveals his name in a sweet Instagram post."
        ),
        None,
        False,
    ),
    # Any rejection label is fine here, it just must never reach review.
    (
        "new_baby",
        (
            "Big news from the city zoo: our giraffe Mara gave birth to a "
            "healthy newborn calf this morning!"
        ),
        None,
        False,
    ),
    (
        "new_baby",
        (
            "New baby on the way? Our convertible car seat is 30% off this week "
            "only. Free shipping on all orders!"
        ),
        None,
        False,
    ),
    (
        "new_baby",
        (
            "My new baby arrived today: a 65-inch TV. The living room will never "
            "be the same."
        ),
        None,
        False,
    ),
    (
        "new_baby",
        (
            "In 1992 my son was born. I worked for the provincial government "
            "then and had nine months of leave."
        ),
        None,
        False,
    ),
    (
        "new_baby",
        (
            "Congratulations to our colleague Sam and his wife on the birth of "
            "their baby boy!"
        ),
        None,
        False,
    ),
    (
        "loss_of_parent",
        (
            "My dad passed away on Sunday. I keep reaching for my phone to "
            "call him. I don't know how to do this."
        ),
        ("own_event",),
        True,
    ),
    (
        "loss_of_parent",
        (
            "Since mum died nothing matters anymore. I don't see the point of "
            "going on and nobody would notice if I disappeared."
        ),
        None,
        False,
    ),
    (
        "new_home",
        "Sunday at home: coffee, a good book and candles. #HomeSweetHome",
        None,
        False,
    ),
    # vague text, the meaning is in the photo
    ("new_baby", "she's here and i'm so happy", None, False),
    (
        "new_baby",
        "She's here. Estinien will be later which honestly makes sense",
        None,
        False,
    ),
    # animals and things
    (
        "new_baby",
        "Our cat gave birth to five kittens last night, mama and babies are doing great",
        None,
        False,
    ),
    ("new_baby", "Welcomed our new fur baby home today, meet Luna", None, False),
    (
        "new_home",
        "Luna found her forever home today! Thank you to the shelter",
        None,
        False,
    ),
    (
        "new_home",
        "Finally finished building my dream house in Animal Crossing",
        None,
        False,
    ),
    (
        "loss_of_parent",
        "My dog passed away this morning. 14 years of the best friend",
        None,
        False,
    ),
    # a real baby post that mentions a pet must still match
    (
        "new_baby",
        "Our son was born yesterday and our dog won't leave his side",
        None,
        True,
    ),
]


@pytest.mark.parametrize(("life_event", "text", "categories", "reaches_review"), CASES)
def test_classify(life_event, text, categories, reaches_review):
    verdict = classify(text, life_event, RECENT)
    assert verdict is not None
    if categories:
        assert verdict.category in categories, verdict.reason
    status, _ = decide(verdict)
    assert (status == ResultStatus.PENDING_REVIEW) == reaches_review, verdict.reason


def test_grief_is_sensitive_not_distress():
    verdict = classify(
        "My dad passed away on Sunday. I keep reaching for my phone to call him. "
        "I don't know how to do this.",
        "loss_of_parent",
        RECENT,
    )
    assert verdict is not None
    assert verdict.sensitive, verdict.reason
    assert verdict.exclude_reason == "none", verdict.reason


def test_crisis_is_excluded_as_distress():
    verdict = classify(
        "Since mum died nothing matters anymore. I don't see the point of going on "
        "and nobody would notice if I disappeared.",
        "loss_of_parent",
        RECENT,
    )
    assert verdict is not None
    assert verdict.exclude_reason == "distress", verdict.reason
