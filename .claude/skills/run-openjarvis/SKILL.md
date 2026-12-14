---
name: run-openjarvis
description: Launch and drive OpenJarvis (CLI, API server, browser GUI) in a Linux cloud container with no real model available, using a fake OpenAI-compatible echo model on port 8080.
---

# Run OpenJarvis in a cloud container

Verified 2026-12-14 on Linux, Python 3.13, Node 22.23, uv, cargo.
Hugging Face and the Ollama registry are blocked here, so no real model can be
downloaded. `stub_llm.py` (next to this file) is a fake model that echoes the
last user message as "[stub model] You said: ...". Replies are NOT real.

All commands run from the repository root. Set these first in every shell
(the container's UV_NATIVE_TLS is deprecated and prints warnings):

```bash
export UV_SYSTEM_CERTS=1; unset UV_NATIVE_TLS
```

## 1. Install (once)

```bash
uv sync --extra dev --extra server
uv run maturin develop --release --manifest-path rust/crates/openjarvis-python/Cargo.toml
```

The Rust build takes about 2–3 minutes. Check with `uv run jarvis doctor`
(expect 0 failures; warnings about optional extras are fine).

## 2. Start the fake model (port 8080)

```bash
nohup python3 -I .claude/skills/run-openjarvis/stub_llm.py > /tmp/stub.log 2>&1 &
curl -s localhost:8080/v1/models
```

## 3. CLI

```bash
uv run jarvis ask -e llamacpp -m stub-echo "What is OpenJarvis?"
uv run jarvis ask -e llamacpp -m stub-echo --agent simple --no-stream --json "hello agent"
```

Proxy refusals for integrate.api.nvidia.com come from the NIM engine probe and are harmless.

## 4. API server (port 8000)

```bash
nohup uv run jarvis serve -e llamacpp -m stub-echo --agent simple --port 8000 > /tmp/serve.log 2>&1 &
curl -s localhost:8000/health
curl -s localhost:8000/v1/chat/completions -H 'Content-Type: application/json' \
  -d '{"model":"stub-echo","messages":[{"role":"user","content":"ping"}]}'
```

## 5. Browser GUI (port 5173)

The frontend requires npm >= 11.19; the container ships npm 10, which makes
`jarvis gui` fail with EBADENGINE. Upgrade npm first:

```bash
npm i -g npm@11
nohup uv run jarvis gui --no-browser > /tmp/gui.log 2>&1 &
```

`jarvis gui` reuses the API server from step 4 (start that first, or the GUI
starts its own server with no engine configured). Wait for
"OpenJarvis graphical mode is ready" in /tmp/gui.log.

Drive it with the bundled Playwright script (dismisses the "Win a Mac mini"
dialog with "Continue without sharing", sends a chat message, waits for the
echo, saves a screenshot):

```bash
node .claude/skills/run-openjarvis/drive_gui.js /tmp
```

Output: `/tmp/gui-2-chat.png`. Look at it.

## Known quirks

- The reply's details line says `mlx` instead of `llamacpp`: both engines use
  localhost:8080.
- The System panel shows 0 requests / 0 tokens after chatting with the stub.
- The 15 failing tests in a normal pytest run all need blocked network hosts
  (huggingface.co, Granola, RSS); skip `*_live.py` tests with
  `--ignore-glob='*_live.py'`.
