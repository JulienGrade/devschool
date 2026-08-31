# Validation de livraison

Vérifications effectuées lors de la création effective du livrable le 2 décembre 2026. Les dates Git de juin à août 2026 sont reconstituées et indépendantes de cette recette.

| Contrôle | Résultat observé |
|---|---|
| API HTTP via Nginx et quatre services Symfony | **170 / 170 scénarios passent** |
| PostgreSQL réel | 17.12 ; migrations et seeds appliqués aux quatre bases |
| RabbitMQ réel | 4.0.5 ; publication, attente en queue, consommation et rejeu vérifiés |
| Livraison différée, refus, progression et DLQ | **7 / 7 contrôles passent** |
| Construction boutique Next.js | Réussie, compilation et vérification TypeScript |
| Construction administration Next.js | Réussie, compilation et vérification TypeScript |
| Navigateur Chromium headless | Parcours complet réussi |
| Boutique mobile | Contrôlée à 390 × 844, sans débordement horizontal |
| Boutique desktop / administration | Contrôlées à 1440 × 1000 ; captures dans previews |
| Cookie HttpOnly / rejet d’origine étrangère | Vérifiés dans le navigateur |
| Syntaxe PHP | 32 fichiers PHP vérifiés, configuration de formatage comprise |
| Syntaxe Python et données JSON | Valides |
| Formatage TypeScript / TSX / CSS | Prettier valide |
| Conventions PHP | PHP CS Fixer, règles Symfony non risquées |
| Scripts Bash | `bash -n` réussi |
| Configuration Compose | `compose config -q` réussi avec Compose 2.26.1 |
| Composer | Résolution des quatre services réussie ; aucune alerte rapportée lors de la résolution |
| npm production, boutique | Aucune vulnérabilité rapportée au moment de la vérification |

Le test navigateur couvre la recherche, l’ajout au panier, l’inscription, la session, un paiement refusé puis accepté, l’ouverture automatique de l’accès, une leçon terminée conservée après rechargement, le mobile, la connexion administrateur, son tableau de bord et la protection des mutations contre une origine étrangère. Aucune erreur JavaScript non gérée n’a été relevée sur ce parcours. Les formulaires d’administration sont couverts via leurs API ; toutes leurs interactions ne font pas l’objet de tests navigateur.

## Portée de la recette
Le moteur Docker n’est pas disponible dans l’environnement de création. Les services ont donc été exécutés nativement avec PHP 8.4.28, PostgreSQL 17.12, RabbitMQ 4.0.5, Nginx 1.26 et les builds Next.js de production. La recette vérifie les vrais échanges HTTP et AMQP. Elle ne constitue pas un lancement réussi des images Docker livrées. La configuration Compose a été analysée, mais la construction des images et les scripts PowerShell devront être confirmés sur la machine Windows/macOS cible avec Docker Desktop.

Aucune facturation ou transaction bancaire réelle n’a été effectuée. Les tests ajoutent leurs propres comptes et commandes dans des bases de recette non incluses dans l’archive. Les données livrées sont les fixtures du dépôt, initialisées au premier lancement.

## Défauts corrigés pendant la recette
- Conservation des événements lorsque le broker refuse ou ne route pas une publication.
- Heartbeats effectués sur la connexion AMQP et reconnexion SQL du publisher après erreur.
- Isolation des leçons de test afin de rendre les scénarios relançables.
- Débordement horizontal de la bande éditoriale sur mobile.
- Remplacement des flèches textuelles par des tracés SVG.

Un résultat positif ne couvre pas la charge, un cluster multibroker, une longue durée d’exploitation ou une mise en production.
