# Exploitation locale

## Arrêter et reprendre
`docker compose stop` conserve les conteneurs et volumes. `docker compose start` reprend les services existants. `docker compose down` retire les conteneurs et conserve les volumes. L’option `-v` efface les bases et les données RabbitMQ : elle n’est utile que pour une remise à zéro volontaire.

## Diagnostiquer
- `docker compose ps`
- `docker compose logs --tail=100 gateway orders outbox-worker learning-worker`
- `docker compose exec identity php bin/console debug:router`
- `python scripts/doctor.py` (ports par défaut)

Le gateway ajoute `X-Request-Id`. Les erreurs Symfony contiennent `requestId`, et les erreurs serveur sont écrites sur stderr. Les réponses privées du BFF portent `Cache-Control: no-store`.

## Sauvegarder une base
Sur macOS ou dans Git Bash :
```sh
docker compose exec -T orders-db pg_dump -U orders -d orders -Fc > orders.dump
docker compose exec -T orders-db pg_restore -U orders -d orders --clean --if-exists < orders.dump
```
Sous PowerShell, évitez la redirection binaire sur les anciennes versions : créez le dump dans le conteneur puis copiez-le.
```powershell
docker compose exec orders-db pg_dump -U orders -d orders -Fc -f /tmp/orders.dump
docker compose cp orders-db:/tmp/orders.dump ./orders.dump
# Pour restaurer ce dump dans la base choisie :
docker compose cp ./orders.dump orders-db:/tmp/orders.dump
docker compose exec orders-db pg_restore -U orders -d orders --clean --if-exists /tmp/orders.dump
```
Répéter pour identity, catalog et learning en adaptant les noms et utilisateurs. Une restauration remplace les données ciblées : faire d’abord une sauvegarde. Ces bases et le broker forment un ensemble métier ; une restauration partielle nécessite une réconciliation des événements et accès.

## Tester une panne RabbitMQ
1. `docker compose stop rabbitmq`.
2. Acheter une formation : la commande passe à payée ; l’accès attend.
3. `docker compose exec orders-db psql -U orders -d orders -c "SELECT id,published_at FROM outbox ORDER BY created_at DESC LIMIT 10"`.
4. `docker compose start rabbitmq`. Les workers reprennent. Rafraîchir l’atelier.
5. En cas d’arrêt prolongé : vérifier les logs et `docker compose restart learning-worker outbox-worker`.

## DLQ
Le broker déclare `learning.orders`, liée à `order.paid`, même si le consommateur n’a pas encore démarré. Les événements invalides vont dans `learning.dead`. Dans l’interface RabbitMQ, inspecter un message avec **ack_requeue_true** pour ne pas le supprimer. Après correction, republier son JSON vers `devschool.events` avec la routing key `order.paid`, puis supprimer l’original seulement après vérification. Le même identifiant rend un rejeu sans effet supplémentaire. Le projet ne purge pas automatiquement l’outbox ni les identifiants traités : prévoir une politique de rétention avant une utilisation durable.

## Mise à jour
Après un changement de code : relancer le script start. Les images sont reconstruites ; les migrations ne sont appliquées qu’une fois et les fixtures n’écrasent pas les données existantes. Il n’y a pas de hot reload dans le lancement Compose livré. Sans déploiement externe, les ports restent liés à 127.0.0.1.
