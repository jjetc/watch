# Icarus — my own open-source AI

Runs 100% on my PC, free, no account needed. Built on an open-source model through [Ollama](https://ollama.com).

## Setup (Windows, about 10 minutes)
1. **Update the NVIDIA driver** (GeForce app or nvidia.com). RTX 50-series needs a recent driver.
2. **Install Ollama:** download it from https://ollama.com/download and run the installer.
3. **Download this repo** (green "Code" button → Download ZIP, or `git clone`), then open Terminal in the folder.
4. **Download the brain** (about 5 GB download):
   ```powershell
   ollama pull qwen3:8b     # main model, fits my 8 GB card
   # optional, smarter but slower: ollama pull qwen3:14b  (then change FROM in Modelfile)
   ```
5. **(Optional) Tweak Icarus's personality:** edit the `SYSTEM` part of `Modelfile`.
6. **Build Icarus and talk to him:**
   ```powershell
   ollama create icarus -f Modelfile
   ollama run icarus
   ```
   Every time you change `Modelfile`, run `ollama create icarus -f Modelfile` again. Type `/bye` to exit.

## Roadmap
- [x] Name and personality: **Icarus**
- [ ] Chat app with a nice window (Open WebUI) instead of the terminal
- [ ] Long-term memory (it remembers things between chats)
- [ ] Feed it my own documents/notes (RAG)
- [ ] Fine-tune it on my own data so the personality is baked in
- [ ] Voice (talk to it out loud)
