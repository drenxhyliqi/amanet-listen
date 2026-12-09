from app.pipeline.draft import FORBIDDEN


def test_forbidden_catches_links_hashtags_and_insurance():
    assert FORBIDDEN.search("see https://x.example")
    assert FORBIDDEN.search("great deal #deal")
    assert FORBIDDEN.search("life insurance for your family")
    assert not FORBIDDEN.search("Congratulations! Enjoy the pizza on the floor.")
