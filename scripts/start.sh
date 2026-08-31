#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
command -v docker >/dev/null || { echo 'Installez et démarrez Docker Desktop.'; exit 1; }
docker compose version >/dev/null
if [ ! -f .env ]; then cp .env.example .env; fi
docker compose config -q
docker compose build
docker compose up -d --wait identity-db catalog-db orders-db learning-db kafka
docker compose run --rm --no-deps kafka-init
for service in identity catalog orders learning; do
  docker compose run --rm --no-deps "$service" php bin/console app:migrate
  docker compose run --rm --no-deps "$service" php bin/console app:seed
done
docker compose up -d --wait
printf '\nDevSchool prêt. Consultez .env pour les ports : boutique 3000, administration 3001, API 8080.\n'
