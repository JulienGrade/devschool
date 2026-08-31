$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
function Invoke-Docker { & docker @args; if ($LASTEXITCODE -ne 0) { throw "Docker a échoué ($LASTEXITCODE)." } }
if (!(Get-Command docker -ErrorAction SilentlyContinue)) { throw "Installez et démarrez Docker Desktop (conteneurs Linux)." }
Invoke-Docker compose version
if (!(Test-Path .env)) { Copy-Item .env.example .env }
Invoke-Docker compose config -q
Invoke-Docker compose build
Invoke-Docker compose up -d --wait identity-db catalog-db orders-db learning-db kafka
Invoke-Docker compose run --rm --no-deps kafka-init
foreach ($service in @("identity", "catalog", "orders", "learning")) {
    Invoke-Docker compose run --rm --no-deps $service php bin/console app:migrate
    Invoke-Docker compose run --rm --no-deps $service php bin/console app:seed
}
Invoke-Docker compose up -d --wait
Write-Host "DevSchool prêt : boutique 3000, administration 3001, API 8080 (ports modifiables dans .env)."
