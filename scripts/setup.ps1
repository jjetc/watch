# One-time setup for Icarus on Windows.
# Installs Ollama + uv (if missing), downloads the model, builds Icarus.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Refresh-Path {
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" +
                [Environment]::GetEnvironmentVariable("Path", "User")
}

function Have($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }

Write-Host "=== Icarus setup ===" -ForegroundColor Cyan

# 1. Ollama (runs the AI model)
if (-not (Have "ollama")) {
    Write-Host "Installing Ollama..." -ForegroundColor Yellow
    winget install --id Ollama.Ollama -e --accept-source-agreements --accept-package-agreements
    Refresh-Path
}
if (-not (Have "ollama")) {
    $default = Join-Path $env:LOCALAPPDATA "Programs\Ollama"
    if (Test-Path $default) { $env:Path += ";$default" }
}
if (-not (Have "ollama")) { throw "Ollama didn't install. Get it from https://ollama.com/download, then run this again." }

# Make sure the Ollama background service is up
Write-Host "Waiting for Ollama to start..."
$ok = $false
for ($i = 0; $i -lt 30; $i++) {
    try { Invoke-RestMethod "http://localhost:11434/api/version" -TimeoutSec 2 | Out-Null; $ok = $true; break }
    catch {
        if ($i -eq 0) { Start-Process "ollama" -ArgumentList "serve" -WindowStyle Hidden }
        Start-Sleep -Seconds 2
    }
}
if (-not $ok) { throw "Ollama isn't responding. Open the Ollama app from the Start menu, then run this again." }

# 2. Download the brain and build Icarus
Write-Host "Downloading the model (about 5 GB, one time)..." -ForegroundColor Yellow
ollama pull qwen3:8b
Write-Host "Building Icarus from Modelfile..." -ForegroundColor Yellow
ollama create icarus -f Modelfile

# 3. uv (runs the chat window app)
if (-not (Have "uv")) {
    Write-Host "Installing uv..." -ForegroundColor Yellow
    winget install --id astral-sh.uv -e --accept-source-agreements --accept-package-agreements
    Refresh-Path
}
if (-not (Have "uv")) { throw "uv didn't install. Restart the PC and run this again." }

Write-Host ""
Write-Host "Done! Icarus is built." -ForegroundColor Green
Write-Host "Quick test in the terminal:  ollama run icarus"
Write-Host "Chat window: double-click start-icarus.bat"
