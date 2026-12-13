# Icarus — my own open-source AI

Runs 100% on my PC, free, no account needed. Built on an open-source model through [Ollama](https://ollama.com).

## Setup (Windows)
Easy way: follow **[FIRST_RUN.md](FIRST_RUN.md)**. Double-click `setup.bat` once, then `start-icarus.bat` every time.

Manual way:
```powershell
ollama pull qwen3:8b
ollama create icarus -f Modelfile
ollama run icarus            # terminal chat; type /bye to exit
```
Every time you change `Modelfile`, run `ollama create icarus -f Modelfile` again (or re-run `setup.bat`).

## What's in here
| File | What it is |
|---|---|
| `Modelfile` | Icarus's personality, rules and settings |
| `MY_SETUP.md` | PC specs and goals (memory for future sessions) |
| `FIRST_RUN.md` | Step-by-step first launch |
| `setup.bat` | One-time install |
| `start-icarus.bat` | Opens the Icarus chat window (Open WebUI) |
| `data/` | Created on first launch: chats, memories, settings. Private; never uploaded |

## Roadmap
- [x] Name and personality: **Icarus**
- [x] Chat window (Open WebUI): `start-icarus.bat`
- [x] Long-term memory (Open WebUI Memory, turn it on in Settings)
- [x] Feed it my own documents (drag into chat / Workspace → Knowledge)
- [x] Web search (DuckDuckGo, free)
- [ ] Fine-tune it on my own data so the personality is baked in
- [x] Voice: talk to him and he talks back (local Whisper + Windows voices)
