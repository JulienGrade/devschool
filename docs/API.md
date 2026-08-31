# Contrats HTTP
Base : `http://localhost:8080`. JSON UTF-8. Les API privées attendent `Authorization: Bearer <JWT>`. Les fronts passent par leur propre `/api` Next.js qui conserve ce jeton dans un cookie HttpOnly.

| Méthode | Route | Accès | Comportement |
|---|---|---|---|
| POST | /api/auth/register | Public | `{name,email,password}` → 201 `{token,user}` ; rôle forcé à student |
| POST | /api/auth/login | Public | `{email,password}` → `{token,user}` |
| GET | /api/auth/me | Connecté | Profil sans hash |
| GET | /api/courses | Public | Filtres `q`, `category`, `level`, `page` ; 12 résultats par page |
| GET | /api/courses/{slug} | Public | Formation publiée |
| GET, POST | /api/admin/courses | Admin | Liste complète / création |
| PUT | /api/admin/courses/{id} | Admin | Remplacement des champs éditables |
| GET, POST | /api/orders | Connecté | Commandes personnelles / création |
| GET | /api/orders/{id} | Propriétaire | Détail personnel |
| POST | /api/orders/{id}/pay | Propriétaire | `{outcome:"success" ou "declined"}` ; paiement fictif |
| GET | /api/admin/orders | Admin | 200 dernières commandes |
| GET | /api/learning/courses | Connecté | Accès et compteurs de progression |
| GET | /api/learning/courses/{id} | Inscrit | Contenu des leçons |
| POST | /api/learning/lessons/{id}/complete | Inscrit | `{completed:true ou false}` |
| GET | /api/learning/admin/lessons?courseId={id} | Admin | Liste des contenus |
| POST | /api/learning/admin/lessons | Admin | Nouvelle leçon |
| PUT | /api/learning/admin/lessons/{id} | Admin | Mise à jour sans déplacement vers un autre cours |
| GET | /health | Public | Santé du gateway ; chaque API a aussi son /health interne |

Le BFF fournit en plus `POST /api/auth/logout`, local à chaque application. Les jetons renvoyés par login/register sont retirés de la réponse du BFF. Les mutations exigent une origine égale à `APP_ORIGIN`.

## Commandes
Envoyer `Idempotency-Key` : 16 à 80 caractères alphanumériques ou tirets. Corps : `{ "courseIds": ["identifiant hexadécimal de 32 caractères"] }`, de 1 à 20 formations distinctes. Les prix et titres sont obtenus auprès du catalogue et figés dans la commande. Même clé et même sélection → même commande. Même clé avec une autre sélection → 409. Un parcours déjà payé ne peut pas être acheté une deuxième fois par le même compte. Une commande en attente conserve le prix confirmé à sa création ; aucun mécanisme d’expiration de devis n’est implémenté.

## Formation administrable
Champs requis : `slug`, `title`, `summary`, `category`, `level`, `price_cents`, `duration_hours`, `published`. Niveaux : Débutant, Intermédiaire, Avancé. Prix entier 0–1 000 000 centimes ; durée entière 1–500 heures. `published` est un booléen. La dépublication retire le cours des futurs achats et ne révoque pas les accès déjà acquis.

## Leçon administrable
`course_id`, `position` entier 1–1000, `title` 2–180 caractères, `content` 10–50 000 caractères. La position est unique dans un parcours. Le texte est rendu comme texte brut par React ; aucun HTML fourni par un administrateur n’est exécuté.

## Événement v1
```json
{"id":"hex32","type":"order.paid","version":1,"occurredAt":"date ISO8601","orderId":"hex32","userId":"hex32","items":[{"id":"hex32","title":"Titre acheté","price_cents":7900}]}
```
Topic `devschool.order.paid`, trois partitions, clé = `orderId`, groupe `devschool-learning-v1`. Outbox SQL atomique avec le paiement ; publication idempotente et `acks=all`. Le marquage de l’outbox attend la confirmation Kafka. Le consommateur insère l’identifiant traité et les inscriptions dans une transaction unique, puis valide explicitement l’offset. Livraison au moins une fois : la déduplication reste nécessaire. JSON invalide ou contrat rejeté : enveloppe de diagnostic publiée et confirmée dans `devschool.learning.dead`, puis offset source validé. Rétention locale : sept jours, même après lecture ; les topics sont créés avant les workers.

## Erreurs
`{ "error": "Message", "requestId": "identifiant" }` pour Symfony. 400 saisie invalide, 401 session absente/invalide, 403 rôle insuffisant, 404 ressource inconnue ou non possédée, 409 conflit, 503 dépendance indisponible. Les erreurs Kong et Next peuvent avoir un format différent ; le client traduit les erreurs non JSON. Les endpoints `/internal/*` exigent une clé et ne sont pas routés publiquement.
