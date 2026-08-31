# Lancer DevSchool

1. Extraire toute l’archive, y compris le dossier `.git`.
2. Démarrer Docker Desktop (conteneurs Linux sous Windows).
3. Ouvrir un terminal dans le dossier `devschool`.

## macOS
```sh
bash scripts/start.sh
```

## Windows PowerShell
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1
```

Attendre la fin de la construction et de l’initialisation. Premier lancement : plusieurs téléchargements d’images et dépendances sont nécessaires.

- Boutique : http://localhost:3000
- Administration : http://localhost:3001
- Compte administrateur : `admin@devschool.local` / `AdminDevSchool2026!`
- Compte apprenant : `alice@devschool.local` / `AliceDevSchool2026!`

Pour arrêter en conservant les données : `docker compose stop`.
Pour reprendre sans reconstruire : `docker compose start`.

L’historique Git contient 300 commits JulienGrade, reconstitués du 1er juin au 31 août 2026. Vérification facultative : `python scripts/check_history.py`.

Voir README.md pour le parcours complet, les comptes supplémentaires et les limites de validation. Les 170 scénarios API et le parcours navigateur ont été exécutés nativement avec les vrais services. Les images Docker devront être construites sur votre machine.
