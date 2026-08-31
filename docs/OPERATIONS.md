# Exploitation locale

## Arrêter et reprendre
`docker compose stop` conserve les conteneurs et volumes. `docker compose start` reprend les services existants. `docker compose down` retire les conteneurs et conserve les volumes. L’option `-v` efface les bases et les données Kafka : elle n’est utile que pour une remise à zéro volontaire.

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

## Tester une panne Kafka
1. `docker compose stop kafka`.
2. Acheter une formation : la commande passe à payée ; l’accès attend.
3. `docker compose exec orders-db psql -U orders -d orders -c "SELECT id,published_at FROM outbox ORDER BY created_at DESC LIMIT 10"`.
4. `docker compose start kafka`. Les workers reprennent. Rafraîchir l’atelier.
5. En cas d’arrêt prolongé : vérifier les logs et `docker compose restart learning-worker outbox-worker`.

## Topics, offsets et DLQ
Les topics sont initialisés automatiquement par le script start. Pour les recréer s’ils manquent :
```sh
docker compose run --rm --no-deps kafka-init
docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --list
docker compose exec kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:9092 --describe --group devschool-learning-v1
```
Le dernier affichage montre les offsets et le retard du groupe. Consommer un topic ne supprime pas ses données. La rétention locale est de sept jours ; arrêter le consommateur plus longtemps peut dépasser la fenêtre de reprise.

Lire la DLQ sans modifier les offsets du groupe d’apprentissage :
```sh
docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:9092 --topic devschool.learning.dead --from-beginning --timeout-ms 10000
```
Chaque enveloppe conserve `sourceTopic`, partition, offset, clé, payload brut, erreur et date. Une sortie par timeout en absence de message est normale. Pour rejouer une commande payée depuis son outbox :
```sh
docker compose exec orders php bin/console app:outbox:replay ID_COMMANDE
```
Le worker la republie ; le même identifiant d’événement préserve la progression et empêche un second accès. Un payload invalide doit être analysé et corrigé à sa source avant republication ; ne pas réinjecter l’enveloppe DLQ comme événement métier. Kafka ne fournit pas de suppression unitaire du message. Le projet ne purge pas automatiquement l’outbox ni les identifiants traités.

## Routes Kong
Modifier `infra/gateway/kong.yml`, puis `docker compose restart gateway` pour recharger la configuration déclarative. L’Admin API est désactivée. Le proxy est disponible sur localhost:8080 ; le port de statut 8100 reste interne au réseau Docker. Les autorisations sont toujours vérifiées dans chaque service Symfony.

## Mise à jour
Après un changement de code : relancer le script start. Les images sont reconstruites ; les migrations ne sont appliquées qu’une fois et les fixtures n’écrasent pas les données existantes. Il n’y a pas de hot reload dans le lancement Compose livré. Sans déploiement externe, les ports restent liés à 127.0.0.1.
