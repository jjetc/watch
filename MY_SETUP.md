# My Setup (memory file — read this first)

Hardware facts about the owner's PC, so nobody has to ask again.

| Part | Spec |
|---|---|
| OS | Windows |
| GPU | NVIDIA Gigabyte RTX 5060 Ti (Blackwell / 50-series) — **VRAM: 8 GB or 16 GB? (TODO: confirm)** |
| RAM | 32 GB |
| Storage | 1 TB SSD |

## Goal
Build my own AI on an **open-source model**, running locally and free, as customizable as possible.

## What this hardware can do
| VRAM | Daily model to run | Fine-tuning (QLoRA with Unsloth) |
|---|---|---|
| 16 GB | `qwen3:14b` (fast, smart). `qwen3:30b` also runs (spills into RAM; slower but stronger) | 7–8B models comfortably |
| 8 GB | `qwen3:8b` | 3–4B comfortably; 7–8B is tight |

## Notes
- RTX 50-series needs recent software: NVIDIA driver ≥ 570, CUDA 12.8+, PyTorch built for cu128 or newer.
- Ollama runs the model; personality lives in `Modelfile`.
