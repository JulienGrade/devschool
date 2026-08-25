$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
docker compose stop
if ($LASTEXITCODE -ne 0) { throw "Échec de l’arrêt." }
