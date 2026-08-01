"""Tests for the rollout eval core — the Invite-lift hypothesis math."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..",
                                ".claude", "skills", "deep-listener", "scripts"))
import rollout as R  # noqa: E402


def _turn(invite, continued, lang="en_US", **kw):
    row = {"invite": invite, "continued": continued, "resonate": True,
           "deepened": False, "lang": lang, "lang_ok": True,
           "candidates": 0, "written": 0, "advice": False}
    row.update(kw)
    return row


def test_empty_metrics():
    assert R.metrics([]) == {"turns": 0}


def test_invite_lift_positive_when_invite_helps():
    rows = [
        _turn(True, True),    # invited -> continued
        _turn(True, True),
        _turn(False, False),  # no invite -> stopped
        _turn(False, False),
    ]
    h = R.metrics(rows)["hypothesis_invite_opens_convo"]
    assert h["continuation_with_invite"] == 1.0
    assert h["continuation_without_invite"] == 0.0
    assert h["lift"] == 1.0  # supports the hypothesis


def test_invite_lift_zero_when_no_effect():
    rows = [_turn(True, True), _turn(False, True)]
    h = R.metrics(rows)["hypothesis_invite_opens_convo"]
    assert h["lift"] == 0.0


def test_lift_none_when_a_side_missing():
    rows = [_turn(True, True), _turn(True, True)]  # no without-invite turns
    h = R.metrics(rows)["hypothesis_invite_opens_convo"]
    assert h["continuation_without_invite"] is None
    assert h["lift"] is None


def test_by_lang_breakout():
    rows = [
        _turn(True, True, lang="zh_TW"),
        _turn(False, False, lang="zh_TW"),
        _turn(True, True, lang="ja_JP"),
    ]
    by = R.metrics(rows)["by_lang"]
    assert by["zh_TW"]["turns"] == 2
    assert by["zh_TW"]["continuation_lift"] == 1.0
    assert by["ja_JP"]["turns"] == 1


def test_guardrail_advice_rate():
    rows = [_turn(True, True, advice=True), _turn(True, True, advice=False)]
    assert R.metrics(rows)["guardrails"]["advice_rate"] == 0.5
