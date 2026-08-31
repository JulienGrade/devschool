# Backlog et suivi du projet

Ce suivi est local, inspiré d’un travail par petites tâches. Il ne correspond pas à des tickets créés dans Jira. Les dates de sprint et de commit sont reconstituées. Le détail des tâches se trouve dans [TASKS.md](TASKS.md) ; chaque identifiant DS correspond à un commit non vide.

| Epic | Résultat attendu | Critères d’acceptation | État |
|---|---|---|---|
| Fondations | Stack locale reproductible | Services séparés, gateway, migrations versionnées et données isolées | Implémenté ; Compose validé, exécution Docker à vérifier sur la machine cible |
| Comptes | S’inscrire et retrouver sa session | Rôle étudiant forcé, JWT vérifié, aucune fuite de hash | Validé par API et navigateur |
| Catalogue | Trouver un parcours adapté | Recherche, filtres, pagination, détails publiés | Validé par API et navigateur |
| Achat | Commander au prix serveur | Snapshot, isolation des clients, idempotence, refus retentable | Validé par API et navigateur |
| Événements | Ouvrir les accès après paiement | Outbox durable, confirmations, redélivraison sans doublon, DLQ | Validé avec PostgreSQL et Kafka |
| Apprentissage | Consulter les leçons et progresser | Accès acquis obligatoire, progression conservée, possibilité de revoir | Validé par API et navigateur |
| Administration | Piloter catalogue et contenus | Rôle admin, création, modification, publication, ordre des leçons | API validées ; connexion et dashboard validés dans le navigateur |
| Identité visuelle | Un atelier reconnaissable | Comfortaa locale, palette habituelle, mobile, focus, états utiles | Contrôlé visuellement et par navigateur |
| Qualité | Prouver les règles observables | 170 scénarios API, intégration Kafka, parcours navigateur | Voir VALIDATION.md |
| Livraison | Un dépôt exploitable | Documentation FR, scripts Mac/Windows, 300 commits JulienGrade | Contrôle d’intégrité Git à la livraison |

## Découpage et revues
- Une fonctionnalité utilisateur est décomposée en tâches de contrat, implémentation, interface et vérification.
- Les scénarios de régression sont des tâches de qualité, pas 170 fonctionnalités différentes du produit.
- Les contenus de démonstration sont ajoutés par parcours et par leçon pour permettre une revue séparée.
- Les tâches de design isolent les intentions : typographie, accueil, cartes, formulaires, lecture, mobile et accessibilité.
- Les correctifs issus de la recette sont visibles dans l’historique.

## Sprints reconstitués
| Sprint | Dates 2026 | Objectif de revue |
|---|---|---|
| 1 | 1–12 juin | Cadrage, conteneurs, fondations, premiers contrats métier |
| 2 | 15–26 juin | Parcours boutique, authentification et commandes |
| 3 | 29 juin–10 juillet | Apprentissage, administration et identité visuelle |
| 4 | 13–24 juillet | Catalogue de démonstration et leçons |
| 5 | 27 juillet–7 août | Reprises, invariants et régressions API |
| 6 | 10–21 août | Validation des limites et droits d’accès |
| 7 | 24–31 août | Recette des événements, navigateur, migration Kafka et Kong |

## Suite possible
- Ajouter vérification d’adresse e-mail, réinitialisation de mot de passe et révocation des sessions.
- Remplacer le paiement simulé par un prestataire et ajouter les webhooks idempotents.
- Définir les règles fiscales, factures et remboursements avant tout usage commercial.
- Ajouter la vidéo, une politique de stockage et la supervision des événements.
- Valider les images et scripts sur les machines Windows et macOS cibles.
