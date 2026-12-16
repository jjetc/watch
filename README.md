# Studio

Three creative tools that run entirely in the browser. They're plain HTML/JS, with no build step and no install.

| Tool | What it does | Needs |
|---|---|---|
| **Image Generator** (`generate/`) | Text → 1–4 images, with style presets, aspect ratios and history. Can send a result straight to the enhancer. | Nothing (free Pollinations/Flux engine), or your OpenAI API key for best quality |
| **Portrait Enhancer** (`enhance/`) | Auto Portrait: light/color fix, edge-aware skin smoothing, clarity, sharpening, vignette, 2× upscale. Presets, fine-tune sliders, before/after slider. Optional AI retouch. | Nothing for local mode; OpenAI API key for AI retouch |
| **PDF Maker** (`pdf/`) | Images and text pages → one PDF. Drag to reorder; page size, margins and quality settings. | Nothing (uses its own small PDF writer) |

## Run it

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Or turn on GitHub Pages for the repo (Settings → Pages → deploy from branch) to use it on your phone.

API keys are stored only in your browser's localStorage and sent only to OpenAI.
