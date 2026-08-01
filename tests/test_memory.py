"""Tests for the memory store pure core — tokenizer, candidate build, retrieval."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..",
                                ".claude", "skills", "deep-listener", "scripts"))
import memory as M  # noqa: E402


# ---------------------------------------------------------------- tokenizer

def test_tokenizer_english_drops_stopwords():
    toks = M._tokens("I prefer concise warm replies")
    assert "concise" in toks and "warm" in toks and "replies" in toks
    assert "i" not in toks  # stopword


def test_tokenizer_cjk_produces_unigrams_and_bigrams():
    toks = M._tokens("简短回复")
    assert "简" in toks and "短" in toks          # unigrams
    assert "简短" in toks and "短回" in toks        # bigrams


def test_cjk_query_overlaps_stored_value():
    # THE bug this guards: latin-only tokenizing returns zero for CJK -> no matches.
    q = M._tokens("简短 回复")
    v = M._tokens("喜欢简短温暖的回复")
    assert q & v, "CJK query must overlap the stored value on shared characters"
    assert "简短" in (q & v)


def test_japanese_tokenizes():
    toks = M._tokens("秋のマラソンに向けて練習中")
    assert any("一" <= c <= "鿿" for t in toks for c in t)  # has kanji
    assert "マラ" in toks or "ラソ" in toks  # katakana bigram


# ---------------------------------------------------------------- candidate

def test_make_candidate_tags_lang_and_defaults():
    c = M.make_candidate(type="preference", key="response_style",
                         value="喜歡簡短", evidence="explicit",
                         lang="zh_TW", now="T0")
    assert c["lang"] == "zh_TW"
    assert c["status"] == "candidate"
    assert c["evidence_count"] == 1


def test_invalid_lang_falls_back():
    c = M.make_candidate(type="fact", key="k", value="v",
                         evidence="weak", lang="fr_FR", now="T0")
    assert c["lang"] == "en_US"


def test_upsert_reinforces_same_key():
    intra = M.empty_intraday("2026-07-31")
    a = M.make_candidate(type="preference", key="style", value="x",
                         evidence="weak", now="T0")
    M.upsert_candidate(intra, a)
    b = M.make_candidate(type="preference", key="style", value="x",
                         evidence="weak", now="T1")
    M.upsert_candidate(intra, b)
    assert len(intra["entries"]) == 1
    assert intra["entries"][0]["evidence_count"] == 2
    assert intra["entries"][0]["evidence"] == "repeated"  # weak+weak -> repeated


# ---------------------------------------------------------------- retrieval

def _lt_with(key, value, field="response_style", type="preference"):
    lt = M.empty_longterm()
    lt["structured"][field] = [{"key": key, "value": value, "type": type}]
    return lt


def test_retrieve_empty_query_returns_nothing():
    lt = _lt_with("style", "prefers concise replies")
    assert M.retrieve(lt, "", 5) == []


def test_retrieve_no_overlap_returns_nothing():
    # never floods the prompt with the whole store on a miss
    lt = _lt_with("style", "prefers concise replies")
    assert M.retrieve(lt, "weather tomorrow", 5) == []


def test_retrieve_ranks_by_overlap():
    lt = _lt_with("style", "prefers concise warm replies")
    hits = M.retrieve(lt, "how do they like replies", 5)
    assert hits and hits[0]["key"] == "style"


def test_retrieve_cjk():
    lt = _lt_with("style", "喜歡簡短、溫暖的回覆")
    hits = M.retrieve(lt, "簡短 回覆", 5)
    assert hits and hits[0]["key"] == "style"
