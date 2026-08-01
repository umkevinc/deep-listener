"""Tests for compaction pure core — promote / reinforce / conflict-keep-both."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..",
                                ".claude", "skills", "deep-listener", "scripts"))
import memory as M  # noqa: E402
import compaction as C  # noqa: E402


def _intraday(*cands):
    intra = M.empty_intraday("2026-07-31")
    intra["entries"] = list(cands)
    return intra


def _cand(**kw):
    base = dict(type="preference", key="style", value="concise",
                evidence="explicit", now="T0")
    base.update(kw)
    return M.make_candidate(**base)


# ---------------------------------------------------------------- stability

def test_is_stable_explicit_once():
    assert C.is_stable(_cand(evidence="explicit"))


def test_is_stable_weak_needs_repeats():
    c = _cand(evidence="weak")
    assert not C.is_stable(c)
    c["evidence_count"] = 2
    assert C.is_stable(c)


# ---------------------------------------------------------------- operations

def test_promote_creates_entry():
    lt, actions = C.compact(M.empty_longterm(), _intraday(_cand()), "T1")
    assert actions[0]["op"] == "promote"
    assert lt["structured"]["response_style"][0]["key"] == "style"


def test_reinforce_bumps_confidence_and_sessions():
    lt0 = M.empty_longterm()
    lt0, _ = C.compact(lt0, _intraday(_cand(value="concise")), "T1")
    lt1, actions = C.compact(lt0, _intraday(_cand(value="concise")), "T2")
    assert actions[0]["op"] == "reinforce"
    entry = lt1["structured"]["response_style"][0]
    assert entry["confidence"] == 2
    assert entry["sessions_seen"] == 2


def test_conflict_keeps_both_by_default():
    lt0, _ = C.compact(M.empty_longterm(), _intraday(_cand(value="concise")), "T1")
    # a NON-durable conflicting preference must NOT overwrite
    lt1, actions = C.compact(lt0, _intraday(_cand(value="detailed")), "T2")
    assert actions[0]["op"] == "conflict_keep_both"
    assert lt1["structured"]["response_style"][0]["value"] == "concise"  # unchanged
    assert len(lt1["conflict_log"]) == 1


def test_durable_correction_supersedes():
    lt0, _ = C.compact(M.empty_longterm(), _intraday(_cand(value="concise")), "T1")
    # explicit + permanent language -> the rare supersede path
    lt1, actions = C.compact(lt0, _intraday(_cand(value="always be detailed")), "T2")
    assert actions[0]["op"] == "update"
    assert lt1["structured"]["response_style"][0]["value"] == "always be detailed"


def test_weak_candidate_is_forwarded_not_promoted():
    intra = _intraday(_cand(evidence="weak"))
    lt, actions = C.compact(M.empty_longterm(), intra, "T1")
    assert actions[0]["op"] == "discard_or_forward"
    assert lt["structured"] == {}  # nothing promoted
    assert C.forwarded(intra)[0]["key"] == "style"


def test_idempotent_rerun_does_not_double_count():
    intra = _intraday(_cand(value="concise"))
    lt0, _ = C.compact(M.empty_longterm(), intra, "T1")
    # entries are now marked processed; a re-run over the SAME intraday is a no-op
    lt1, actions = C.compact(lt0, intra, "T2")
    assert actions == []
    assert lt1["structured"]["response_style"][0]["confidence"] == 1
