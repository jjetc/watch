# watch — my own open-source AI

Runs 100% on my PC, free, no account needed. Built on an open-source model through [Ollama](https://ollama.com).

## Setup (Windows, about 10 minutes)
1. **Update the NVIDIA driver** (GeForce app or nvidia.com). RTX 50-series needs a recent driver.
2. **Install Ollama:** download it from https://ollama.com/download and run the installer.
3. **Download this repo** (green "Code" button → Download ZIP, or `git clone`), then open Terminal in the folder.
4. **Download the brain** (pick the one that matches your VRAM; see `MY_SETUP.md`):
   ```powershell
   ollama pull qwen3:14b    # 16 GB card
   ollama pull qwen3:8b     # 8 GB card (then change FROM in Modelfile to qwen3:8b)
   ```
5. **Give it its name and personality:** edit `Modelfile` (replace `NAME_ME`, rewrite the personality).
6. **Build your AI and talk to it:**
   ```powershell
   ollama create my-ai -f Modelfile
   ollama run my-ai
   ```
   Every time you change `Modelfile`, run `ollama create` again.

## Roadmap
- [ ] Pick a name and personality
- [ ] Chat app with a nice window (Open WebUI) instead of the terminal
- [ ] Long-term memory (it remembers things between chats)
- [ ] Feed it my own documents/notes (RAG)
- [ ] Fine-tune it on my own data so the personality is baked in
- [ ] Voice (talk to it out loud)
