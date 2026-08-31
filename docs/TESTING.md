# Vérifier le projet

Lancer d’abord la stack avec l’un des scripts start. Les tests ajoutent des comptes, commandes, cours et leçons de test : utiliser un environnement de démonstration isolé. Les scénarios API n’effacent pas vos données ; leurs identifiants sont propres à chaque exécution.

## API
```sh
python3 tests/api/run.py
```
Sous Windows : `python tests/api/run.py`. Bibliothèque standard Python 3.10+ uniquement. Variables optionnelles : `API_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Les 170 scénarios couvrent les saisies, contrats, rôles, propriétaires, prix, idempotence et contenus. Les scénarios sont indépendants sauf deux étapes successives explicites de la séquence de paiement refusé puis accepté.

## Événements
```sh
python3 tests/messaging/run.py
```
Ce test suspend les deux workers via Compose et les redémarre dans un bloc finally. Il confirme l’absence d’accès après refus, la conservation de la commande après une erreur de connexion AMQP, la présence du message avant démarrage du consommateur, la création de l’accès, la progression, le rejeu sans doublon et le routage d’un message invalide en DLQ. La simulation d’indisponibilité utilise volontairement une destination AMQP injoignable pour le publisher ; elle ne prétend pas simuler tous les types de panne d’un cluster RabbitMQ.

## Navigateur
```sh
cd tests/browser
npm ci
npx playwright install chromium
npm test
```
Le parcours vérifie l’accueil desktop, la recherche, le panier, l’inscription, le cookie HttpOnly, le refus puis l’acceptation d’un paiement, l’ouverture du cours, la progression après rechargement, le mobile, la connexion administrateur et le refus d’une mutation d’une mauvaise origine. Les workers doivent fonctionner. Les captures sont créées dans `tests/browser/test-results`. Variables : `STOREFRONT_URL`, `ADMIN_URL`, `CHROMIUM_PATH`.

## Constructions et syntaxe
Les constructions des fronts sont réalisées dans les images Docker. Pour un travail natif : `npm ci && npm run build` depuis chaque application. PHP : `composer install` puis `php -l chemin/fichier.php`. Les versions exactes des bibliothèques sont dans les fichiers lock.

## CI optionnelle
`.gitlab-ci.yml` cible un runner local **shell** portant le tag `devschool-local`, avec Docker Compose, Git, Python 3 et Node 22+. Installer les dépendances système de Chromium sur le runner. Aucun runner ni dépôt distant n’est créé. La ressource partagée sérialise l’utilisation des ports 3000/3001/8080. Le nom de projet `devschool-ci-$CI_PIPELINE_ID` isole les volumes ; la CI les supprime à la fin. Ne pas exécuter ce job en parallèle de votre stack de travail sur les mêmes ports.

Les résultats réellement obtenus à la livraison sont décrits dans `VALIDATION.md`. La réussite d’un test n’est pas une certification de production.


## Mise en forme du code
À la racine : `npm ci` puis `npm run format:check` ; `npm run format` applique Prettier au TypeScript, TSX et CSS. Les conventions PHP sont définies dans `.php-cs-fixer.dist.php` (Symfony, sans règles risquées) et peuvent être appliquées avec PHP CS Fixer 3.95 ou supérieur. Cet outillage est facultatif pour lancer la stack.

## Intégrité de la livraison Git
`python3 scripts/check_history.py` contrôle l’historique initial livré : 300 commits non vides, auteur/committer JulienGrade, ordre chronologique et bornes juin–août 2026. Après l’ajout de vos propres commits, le contrôle du nombre échouera normalement ; il est conçu pour la livraison initiale.
