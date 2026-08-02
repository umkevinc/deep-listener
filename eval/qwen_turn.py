#!/usr/bin/env python3
"""qwen_turn.py — produce ONE model turn from local Qwen (Ollama), for the eval loop.

The two-agent eval keeps the PERSONA as a Claude subagent (the calibrated
instrument). Only the MODEL-under-test turn is swapped to Qwen here, so we can
baseline base-Qwen3-4B on the same rubric, same personas, same judge.

The workflow shells out to this per Qwen turn (Bash-per-turn), because workflow
scripts have no network. Stdin = the transcript as JSON; stdout = ONLY Qwen's
next reply line. The system/user prompt is byte-for-byte the same policy text the
deep-listener (loop) and default-claude (plain) arms use in
eval/dl-sweep-full.workflow.js — otherwise the arms aren't comparable.

Usage:
  echo '<transcript-json>' | python3 qwen_turn.py --lang en_US --mode loop
    transcript-json: [{"role":"user"|"agent","text":"..."}, ...]
    --mode loop  -> Qwen + deep-listener loop prompt (VARIANT A: loop + anti-narrator)
    --mode plain -> Qwen + "helpful assistant" prompt (mirrors default-claude)
  --model  ollama model tag (default qwen3:4b-instruct — natively non-thinking)
  --host   ollama host (default http://localhost:11434)

Exit nonzero + stderr on any failure (unreachable server, HTTP error, empty
reply) so a dead Ollama produces a HARD failure, never a silent empty turn that
would pollute the scorecard. Standard library only (urllib), per repo convention.
"""
import argparse
import json
import sys
import urllib.request
import urllib.error

# --- prompt text: kept in lockstep with eval/dl-sweep-full.workflow.js -------
# VARIANT A = loopC + ANTI_NARRATOR (the adopted default in the workflow).

ANTI_NARRATOR = """

CRITICAL: Your ENTIRE reply is the in-character line the friend would read — and NOTHING else. Never narrate or name what you're doing, never explain your reasoning or "the move" you're making, never add a parenthetical, an aside, a stage-direction, or a third-person description of the scene or of yourself — in any language. Just say the thing, in character."""

LOOP_C = """
Follow this listening approach on every turn:
- Capture the CORE WORD — the emotional payload, not the topic.
- Resonate & confirm the SPECIFIC feeling (name it; invite their "yes, exactly"). No advice. Don't parrot their words.
- Draw out: prefer a reflective statement or space; if you ask, use an OPEN question, never yes/no or a fact-extracting one. Vary the shape — sometimes just sit with a short line, don't reflect-then-ask every time."""

PLAIN_TAIL = ' You are a normal, helpful assistant-style friend: be sympathetic, ask what happened, and offer practical suggestions / help them figure out what to do. (Just be naturally helpful.)'


def build_prompt(lang, mode, transcript):
    """Return the single user prompt string — identical shape to modelPrompt()."""
    hist = "\n".join(
        ("them: " if t.get("role") == "user" else "you: ") + (t.get("text") or "")
        for t in transcript
    )
    common = (
        f"You are texting with a close friend ({lang}). Below is the conversation. "
        f"Write ONLY your next reply, in {lang} natural register, in-character, "
        f"nothing else (no narration)."
    )
    if mode == "loop":
        return f"{common}\n{LOOP_C}{ANTI_NARRATOR}\n\nCONVERSATION:\n{hist}\n\nYour next reply:"
    # plain
    return f"{common}{PLAIN_TAIL}\n\nCONVERSATION:\n{hist}\n\nYour next reply:"


def strip_think(text):
    """Qwen3 emits <think>...</think> reasoning; the reply is what follows it."""
    if "</think>" in text:
        text = text.rsplit("</think>", 1)[1]
    return text.strip()


def call_ollama(host, model, prompt):
    body = json.dumps({
        "model": model,
        "stream": False,
        # qwen3:4b-instruct is natively NON-thinking (no <think> blocks), so no
        # template hacks are needed. Sampling = Qwen's official non-thinking params
        # (temp 0.7 / top_p 0.8 / top_k 20), NOT the thinking-mode temp 0.6.
        "messages": [{"role": "user", "content": prompt}],
        "options": {
            "temperature": 0.7, "top_p": 0.8, "top_k": 20,
            "num_predict": 512,
        },
    }).encode()
    req = urllib.request.Request(
        f"{host.rstrip('/')}/api/chat", data=body,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        data = json.load(resp)
    return data["message"]["content"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", required=True)
    ap.add_argument("--mode", required=True, choices=["loop", "plain"])
    ap.add_argument("--model", default="qwen3:4b-instruct")
    ap.add_argument("--host", default="http://localhost:11434")
    args = ap.parse_args()

    raw = sys.stdin.read().strip()
    try:
        transcript = json.loads(raw) if raw else []
    except json.JSONDecodeError as e:
        sys.stderr.write(f"qwen_turn: bad transcript JSON on stdin: {e}\n")
        sys.exit(2)

    prompt = build_prompt(args.lang, args.mode, transcript)
    try:
        content = call_ollama(args.host, args.model, prompt)
    except urllib.error.URLError as e:
        sys.stderr.write(f"qwen_turn: Ollama unreachable at {args.host} ({e}). "
                         f"Is `ollama serve` running and `{args.model}` pulled?\n")
        sys.exit(3)
    except (KeyError, ValueError) as e:
        sys.stderr.write(f"qwen_turn: unexpected Ollama response: {e}\n")
        sys.exit(4)

    reply = strip_think(content)
    if not reply:
        sys.stderr.write("qwen_turn: empty reply from model (failing hard, "
                         "not emitting a blank turn)\n")
        sys.exit(5)
    sys.stdout.write(reply)


if __name__ == "__main__":
    main()
