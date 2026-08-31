# Décisions d’architecture

## ADR-001 — Monorepo et services autonomes
Quatre API Symfony avec leur bootstrap, configuration, migration, fixtures et lock Composer. Une base par service, ici hébergée par un conteneur PostgreSQL distinct pour rendre l’isolation visible. Le monorepo facilite la découverte et les changements coordonnés. Le coût local est une consommation mémoire supérieure à une instance PostgreSQL regroupant plusieurs bases.

## ADR-002 — Gateway Kong DB-less et BFF Next.js
Kong 3.9.3 charge `infra/gateway/kong.yml` en mode DB-less. Les routes conservent le chemin complet, les nouvelles tentatives HTTP sont désactivées pour ne pas rejouer implicitement les mutations. Les plugins ajoutent un identifiant de requête, limitent la taille et la fréquence, et ajoutent `nosniff`. L’Admin API est désactivée. Le BFF de chaque front fournit des cookies HttpOnly et contrôle les origines. Il transmet un Bearer token au gateway ; les API vérifient les droits. Pas de Keycloak dans cette version : les comptes et rôles sont gérés par le service identité. Le point d’entrée API ne remplace jamais l’autorisation des services.

## ADR-003 — Snapshots de commande
La commande conserve titre et prix au moment de sa création. Modifier le catalogue ne change pas les commandes passées. Le devis est obtenu synchroniquement auprès du catalogue avec un délai de cinq secondes ; en cas d’échec, aucune commande n’est créée. Un devis n’expire pas dans cette démonstration : reprendre une ancienne commande conserve son prix initial.

## ADR-004 — Outbox et cohérence éventuelle
Paiement et enregistrement de l’événement dans la même transaction PostgreSQL. Le publisher utilise php-rdkafka 6.0.5, la clé de commande et `acks=all` avec producteur idempotent. Il attend le rapport de livraison avant de marquer l’outbox publiée. Un arrêt après publication mais avant commit SQL peut republier l’événement : l’idempotence du producteur ne remplace pas la déduplication métier entre redémarrages.

Kafka 4.1.1 fonctionne en KRaft, sans ZooKeeper. Le service `kafka-init` crée les topics avant le démarrage des workers : les événements restent disponibles même sans consommateur actif. `devschool.order.paid` a trois partitions ; `devschool.learning.dead` en a une. Le groupe `devschool-learning-v1` commence au premier offset disponible s’il n’en a pas encore validé. Les offsets sont validés manuellement après le commit PostgreSQL. Le consommateur associe l’identifiant traité et les inscriptions dans sa propre transaction ; une contrainte composite empêche deux accès identiques. La lecture ne supprime pas les événements. La rétention de sept jours borne la fenêtre de reprise : un arrêt plus long demande une réconciliation depuis l’outbox.

## ADR-005 — Contenus textuels
Les leçons sont des textes rendus par React sans interprétation HTML. Pas d’hébergement vidéo, de DRM ou de téléchargement de fichiers. L’administrateur peut préparer des brouillons avant publication. Le catalogue et les contenus sont deux responsabilités distinctes ; la création d’un catalogue n’engendre pas de leçons automatiquement.

## ADR-006 — Politique d’erreur et reprise
Messages invalides : publication confirmée dans le topic DLQ avant validation de l’offset source. Une panne entre ces opérations peut dupliquer une entrée de diagnostic. Erreur d’infrastructure : sortie du consommateur sans validation de cet offset, puis redémarrage du worker et reprise à l’offset validé du groupe. Le publisher applique un backoff de 1/2/4/8 secondes et réinitialise son producteur et sa connexion PDO après erreur. L’outbox et les identifiants traités n’ont pas encore de politique de purge ; leurs volumes doivent être surveillés avant une utilisation durable.
