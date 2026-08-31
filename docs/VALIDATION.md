# Validation de livraison

La recette de migration Kafka/Kong a été effectuée le 9 décembre 2026. Les dates Git de juin à août 2026 sont reconstituées et indépendantes de cette recette.

| Contrôle | Résultat observé |
|---|---|
| API HTTP, quatre services Symfony | **170 / 170 scénarios passent** |
| PostgreSQL réel | 17.12 ; migrations et fixtures appliquées aux quatre bases |
| Kafka réel | 4.1.1 en KRaft ; trois partitions pour les commandes, une pour la DLQ |
| Transport PHP réel | php-rdkafka 6.0.5 / librdkafka 2.8.0 |
| Livraison différée, refus, progression, rejeu et DLQ | **7 / 7 contrôles passent** |
| Configuration Kong 3.9.3 | `kong config parse` réussi, routes et schémas des plugins valides |
| Exécution complète Kong | Non validée : sockets Unix interdits dans l’environnement de recette |
| Navigateur Chromium headless | Recherche, inscription, cookie HttpOnly, refus puis paiement accepté, accès et progression : réussi |
| Affichage mobile | Parcours à 390 × 844 sans débordement horizontal |
| Administration et protection d’origine | Connexion et dashboard, mutation d’origine étrangère rejetée |
| Builds Next.js de production | Builds existants réutilisés ; sources des deux fronts inchangées |
| Syntaxe PHP et Python, données JSON | Vérifiées |
| Conventions PHP | PHP CS Fixer, règles Symfony non risquées |
| Script Bash | `bash -n` réussi |
| Configuration Compose | `compose config -q` réussi avec Compose 2.26.1 |
| Composer | Résolution des quatre services réussie |
| Git | 300 commits non vides JulienGrade, dates conservées, intégrité contrôlée après extraction |

## Portée de la recette
Le moteur Docker n’est pas disponible dans l’environnement de création. PHP 8.4.28, PostgreSQL, Kafka et les builds Next.js de production ont fonctionné nativement. Un répartiteur HTTP réservé à la recette, extérieur au dépôt livré, a envoyé les requêtes vers les vrais services. Il ne simule pas les plugins Kong : la réussite des tests API et navigateur ne valide donc pas le comportement du gateway en exécution. Le parseur officiel Kong 3.9.3 a validé sa configuration déclarative ; son démarrage natif échoue sur la création des sockets Unix autorisées normalement dans les conteneurs Docker.

Les images livrées n’ont pas été construites ni démarrées ici. Le lancement complet Compose, la disponibilité des images et le script PowerShell restent à confirmer sur Windows/macOS avec Docker Desktop. Les captures déjà présentes dans `previews` correspondent à l’interface conservée, validée lors de la recette initiale du 2 décembre.

Les contrôles Kafka utilisent de vrais topics : publication indisponible sans perte de l’outbox, événement conservé sans consommateur actif, création d’accès, progression conservée, consommation explicite d’un rejeu et publication d’un JSON invalide en DLQ. Les offsets sont validés après le traitement PostgreSQL ou la confirmation de la DLQ.

Aucune facturation ou transaction bancaire réelle n’a été effectuée. Les tests ajoutent leurs propres comptes et commandes dans des bases jetables non incluses dans l’archive. Les données livrées sont les fixtures du dépôt, initialisées au premier lancement. La recette ne couvre pas la charge, un cluster multibroker, une longue durée d’exploitation ou une mise en production.
