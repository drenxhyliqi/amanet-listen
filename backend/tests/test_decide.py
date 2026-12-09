from app.models import ResultStatus
from app.pipeline.classify import Classification, decide


def verdict(**changes) -> Classification:
    """A perfect match by default. Each test only changes what it checks."""
    base = {
        "is_english": True,
        "category": "own_event",
        "matches_life_event": True,
        "exclude_reason": "none",
        "sensitive": False,
        "match": "high",
        "reason": "The author shares that their son was born yesterday.",
    }
    return Classification(**{**base, **changes})


def test_own_event_goes_to_review():
    assert decide(verdict()) == (ResultStatus.PENDING_REVIEW, None)


def test_hard_exclusion_wins_even_for_a_perfect_match():
    assert decide(verdict(exclude_reason="possible_minor")) == (
        ResultStatus.FILTERED_OUT,
        "Possible minor",
    )


def test_distress_is_always_excluded():
    assert decide(verdict(exclude_reason="distress")) == (
        ResultStatus.FILTERED_OUT,
        "Person may be in distress",
    )


def test_someone_elses_event_is_filtered():  # like the law firm congratulating an employee
    assert decide(verdict(category="someone_elses_event")) == (
        ResultStatus.FILTERED_OUT,
        "About someone else's life event",
    )


def test_pet_is_not_a_new_baby():
    status, _ = decide(verdict(category="not_literal"))
    assert status == ResultStatus.FILTERED_OUT


def test_different_life_event_is_filtered():  # like a new home post in a new baby search
    assert decide(verdict(matches_life_event=False)) == (
        ResultStatus.FILTERED_OUT,
        "Different life event",
    )


def test_no_clear_match_is_filtered():
    assert decide(verdict(match="none")) == (
        ResultStatus.FILTERED_OUT,
        "Not a clear match",
    )


def test_no_answer_never_reaches_the_queue():
    assert decide(None) == (ResultStatus.FILTERED_OUT, "Couldn't be checked")


def test_non_english_is_filtered():
    assert decide(verdict(is_english=False)) == (
        ResultStatus.FILTERED_OUT,
        "Not in English",
    )
