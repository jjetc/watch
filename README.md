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


# Sorted

A separate app in [`sorted/`](sorted/) for everyday problems. It works on phones and computers, and offline after the first visit.

| Section | What it does |
|---|---|
| **Today** | Tasks, habits and bills due now, plus what's left until payday |
| **Plan** | Type "call mom tomorrow 3pm" and it sets the date. Repeats, breaking big things into steps, and calendar export for phone alerts |
| **Money** | Bills, subscriptions, spending, and how much is left once bills are paid |
| **Habits** | Daily or several-times-a-day habits, streaks, sleep, mood and notes |
| **Figure out** | Repair and paperwork guides, message drafts, decision comparison, and a handoff to Claude |

Open `http://localhost:8000/sorted/` using the same server as above. Offline use and adding it to your home screen need HTTPS (such as GitHub Pages) or localhost.

Data stays in the browser on that device; there is no account or syncing. Use **Backup** on the Today screen to save a copy or move it to another device.

Tests: `node --test sorted/test/core.test.js`
