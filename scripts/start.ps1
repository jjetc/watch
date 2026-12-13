# Starts the Icarus chat window (Open WebUI) at http://localhost:8080
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

# Keep all chats, memories and settings inside this folder (data/), not scattered around the PC
$env:DATA_DIR = Join-Path $Root "data"
New-Item -ItemType Directory -Force -Path $env:DATA_DIR | Out-Null
$env:OLLAMA_BASE_URL = "http://localhost:11434"
$env:WEBUI_NAME = "Icarus"
# Voice: speech-to-text runs locally with Whisper ("small" = good accuracy, fine on CPU).
# Text-to-speech uses the voices built into Windows/your browser (free, offline).
# These apply on first launch; after that, change them in Admin Panel -> Settings -> Audio.
$env:WHISPER_MODEL = "small"
$env:AUDIO_TTS_ENGINE = ""
# Only reachable from this PC
$env:HOST = "127.0.0.1"

Write-Host "Starting Icarus... (first launch downloads the app and can take a few minutes)" -ForegroundColor Cyan
Write-Host "When it says it's running, open http://localhost:8080 . Keep this window open; close it to stop Icarus."

# Open the browser once the server answers
Start-Job -ScriptBlock {
    for ($i = 0; $i -lt 300; $i++) {
        try { Invoke-WebRequest "http://localhost:8080" -UseBasicParsing -TimeoutSec 2 | Out-Null; Start-Process "http://localhost:8080"; break }
        catch { Start-Sleep -Seconds 2 }
    }
} | Out-Null

uvx --python 3.11 open-webui@latest serve --host 127.0.0.1 --port 8080
