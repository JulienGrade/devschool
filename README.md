# devschool.
## Du code. Des idées. Du concret.

Boutique locale de formations au développement : 4 microservices Symfony, 2 applications Next.js, API Gateway Kong, 4 bases PostgreSQL et Apache Kafka. Code en anglais, interface et documentation en français. Comfortaa et la palette bleu/orange sont embarquées ; aucune police distante n’est nécessaire.

## Démarrer sur macOS
Prérequis : Git et Docker Desktop démarré, avec Docker Compose v2 récent. Prévoir environ 8 Go de mémoire disponibles et plusieurs Go de disque pour les images. Les dépendances nécessitent Internet lors de la première construction.
```sh
cd devschool
bash scripts/start.sh
```
## Démarrer sur Windows
Docker Desktop avec le moteur Linux/WSL2, Git et PowerShell.
```powershell
cd devschool
powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1
```
Le script crée `.env` à partir de `.env.example`, construit les images, attend PostgreSQL et Apache Kafka, crée les topics, applique les migrations, charge les données manquantes puis démarre les applications. Il peut être relancé sans écraser les modifications du catalogue ou les progressions. Aucune installation locale de PHP, Composer, Node ou PostgreSQL n’est nécessaire pour ce lancement.

| Espace | Adresse par défaut |
|---|---|
| Boutique et espace apprenant | http://localhost:3000 |
| Administration | http://localhost:3001 |
| API Gateway | http://localhost:8080 |

Utiliser **localhost** pour les interfaces, car c’est l’origine attendue par leur protection des mutations. Les ports de la boutique, de l’administration et du gateway sont modifiables dans `.env`. Pour changer aussi le nom d’hôte, adapter `APP_ORIGIN` dans Compose. Les bases et Kafka restent sur le réseau Docker interne ; aucune interface de gestion Kafka ou Kong n’est exposée.

## Comptes de démonstration
| Rôle | Adresse | Mot de passe |
|---|---|---|
| Administrateur | admin@devschool.local | AdminDevSchool2026! |
| Apprenante | alice@devschool.local | AliceDevSchool2026! |
| Apprenant | bob@devschool.local | BobDevSchool2026! |

Ces identifiants sont publics et réservés au développement local. Les seeds n’écrasent pas un compte existant : changer un mot de passe déjà créé demande une mise à jour explicite de la base ou une remise à zéro volontaire.

## Premier parcours complet
1. Ouvrir la boutique, rechercher « Symfony » et explorer un parcours.
2. Ajouter la formation au panier, se connecter ou créer un compte.
3. Confirmer le panier : le serveur vérifie les formations et fixe le prix de la commande.
4. Simuler un refus, puis un paiement accepté sur la même commande.
5. Ouvrir « Mon atelier ». L’accès apparaît après traitement de l’événement ; l’écran se rafraîchit toutes les cinq secondes.
6. Lire une leçon, la marquer terminée et recharger : la progression est conservée.
7. Ouvrir l’administration avec le compte dédié pour modifier un parcours ou ses leçons.

12 parcours et 48 leçons textuelles de démonstration sont fournis. Les leçons montrent les fonctionnalités du produit : elles ne constituent pas douze formations vidéo intégrales.

## Architecture
```mermaid
flowchart TD
  Store["Boutique Next.js :3000"] --> Gateway["API Gateway Kong :8080"]
  Admin["Administration Next.js :3001"] --> Gateway
  Gateway --> Identity["Identité Symfony"]
  Gateway --> Catalog["Catalogue Symfony"]
  Gateway --> Orders["Commandes Symfony"]
  Gateway --> Learning["Apprentissage Symfony"]
  Orders -->|"devis HTTP interne"| Catalog
  Learning -->|"vérification de référence"| Catalog
  Orders --> Outbox["Outbox SQL"]
  Outbox --> Kafka["Kafka : order.paid"]
  Kafka --> Learning
  Identity --> IDB["PostgreSQL identité"]
  Catalog --> CDB["PostgreSQL catalogue"]
  Orders --> ODB["PostgreSQL commandes"]
  Learning --> LDB["PostgreSQL apprentissage"]
```
Les fronts ont chacun un BFF Next.js qui conserve la session dans un cookie HttpOnly et appelle le gateway. Chaque API vérifie elle-même le JWT et les droits. Les données appartiennent à leur service, sans accès SQL partagé. L’outbox et le paiement sont atomiques. Le consommateur traite les redélivraisons sans doublons. Le paiement peut être confirmé avant que l’accès ne soit visible : c’est la cohérence éventuelle.

Le dépôt est un monorepo. `packages/platform` partage des primitives techniques ; les règles métier restent dans `services`. Une bibliothèque commune implique de coordonner ses évolutions, mais pas de partager une base de données.

Kafka 4.1.1 fonctionne en KRaft avec un broker local. Le topic `devschool.order.paid` comporte trois partitions ; le groupe `devschool-learning-v1` ouvre les accès. Les messages invalides sont conservés dans `devschool.learning.dead`. Kong 3.9.3 charge ses routes et plugins depuis `infra/gateway/kong.yml`, sans base de données dédiée.

## Arborescence
- `apps/storefront`, `apps/admin` : App Router Next.js, TypeScript, CSS, BFF et cookies.
- `services/identity`, `catalog`, `orders`, `learning` : API Symfony 7.4 LTS et commandes console.
- `packages/platform` : PDO, JWT, erreurs, migrations, seeds et transport Kafka (php-rdkafka).
- `infra` : images PHP 8.4 / Node 22 et gateway Kong DB-less.
- `tests` : 170 scénarios API, intégration Kafka et parcours navigateur.
- `docs/project` : cadrage, sprints, tâches et historique.

## Arrêter et reprendre
```sh
docker compose stop
docker compose start
```
`docker compose down` conserve les données. `docker compose down -v` les efface. Après une modification de code, relancer le script start pour reconstruire les images. Pour le diagnostic, les sauvegardes et les pannes : [OPERATIONS](docs/OPERATIONS.md).

## Historique Git
Le dossier livré inclut son répertoire `.git`, pas seulement une copie des sources. Auteur et committer : **JulienGrade**, adresse locale conventionnelle `JulienGrade@users.noreply.github.com`. L’historique est volontairement reconstitué du **1er juin au 31 août 2026** ; il ne témoigne pas d’un travail réellement réalisé à ces dates. Les versions des dépendances reflètent la création effective du projet.
```sh
git status
git log --reverse --format='%h %aI %an %s'
git rev-list --count HEAD
```
Avant de créer vos propres commits sur votre machine :
```sh
git config user.name JulienGrade
git config user.email JulienGrade@users.noreply.github.com
```
L’adresse pourra être remplacée par votre adresse Git vérifiée pour les futurs commits. Aucun dépôt distant, projet Jira ou runner n’a été créé.

## Documentation
- [Contrats API](docs/API.md)
- [Sécurité et limites](docs/SECURITY.md)
- [Exploitation](docs/OPERATIONS.md)
- [Tests et CI](docs/TESTING.md)
- [Résultats de validation](docs/VALIDATION.md)
- [Gestion du projet](docs/project/BACKLOG.md)

Références : [Symfony 7.4](https://symfony.com/doc/7.4/index.html), [Next.js](https://nextjs.org/docs), [Apache Kafka](https://kafka.apache.org/documentation/), [Kong DB-less](https://developer.konghq.com/gateway/db-less-mode/). Le projet vise une utilisation locale ; les limites et prérequis d’une mise en production sont décrits dans SECURITY.md.
