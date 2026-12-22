# Standalone launcher for UnwrittenBrain on Voqalize Cortex.
# Run this in your own PowerShell window so IDE/agent restarts never kill your brain.
$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$python = Join-Path $root ".venv\Scripts\python.exe"
$script = Join-Path $PSScriptRoot "unwritten_brain.py"

Write-Host "Starting UnwrittenBrain (auto-restart enabled). Press Ctrl+C to stop." -ForegroundColor Cyan
while ($true) {
  & $python $script
  $code = $LASTEXITCODE
  Write-Host ("UnwrittenBrain exited (code={0}). Restarting in 2s..." -f $code) -ForegroundColor Yellow
  Start-Sleep -Seconds 2
}
