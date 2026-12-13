# My Setup (memory file — read this first)

Hardware facts about the owner's PC, so nobody has to ask again.

| Part | Spec |
|---|---|
| OS | Windows |
| GPU | NVIDIA Gigabyte RTX 5060 Ti (Blackwell / 50-series) — **8 GB VRAM** (confirmed) |
| RAM | 32 GB |
| Storage | 1 TB SSD |

## Goal
The AI is named **Icarus**. Personality: funny, chill, blunt, hype, calm, smart-mouth, mentor (reads the room). Use: a little bit of everything. Top priority: **as useful and reliable as possible**.

Build my own AI on an **open-source model**, running locally and free, as customizable as possible.

## What this hardware can do
| VRAM | Daily model to run | Fine-tuning (QLoRA with Unsloth) |
|---|---|---|
| **8 GB (this PC)** | **`qwen3:8b`** — fits fully on the GPU, fast | 3–4B comfortably; 7–8B possible with Unsloth 4-bit, short context |
| (bigger option) | `qwen3:14b` runs by spilling into the 32 GB RAM — smarter but noticeably slower | Rent a cloud GPU (~$0.50/hr) for bigger training jobs |

## Notes
- RTX 50-series needs recent software: NVIDIA driver ≥ 570, CUDA 12.8+, PyTorch built for cu128 or newer.
- Ollama runs the model; personality lives in `Modelfile`.
