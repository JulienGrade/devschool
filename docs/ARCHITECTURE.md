# Décisions d’architecture

## ADR-001 — Monorepo et services autonomes
Quatre API Symfony avec leur bootstrap, configuration, migration, fixtures et lock Composer. Une base par service, ici hébergée par un conteneur PostgreSQL distinct pour rendre l’isolation visible. Le monorepo facilite la découverte et les changements coordonnés. Le coût local est une consommation mémoire supérieure à une instance PostgreSQL regroupant plusieurs bases.

## ADR-002 — Gateway Nginx et BFF Next.js
Nginx route selon le préfixe et applique une limite de fréquence et de taille. Le BFF de chaque front fournit des cookies HttpOnly et contrôle les origines. Il transmet un Bearer token au gateway ; les API vérifient les droits. Pas de Keycloak dans cette version : les comptes et rôles sont gérés par le service identité. Le point d’entrée API ne remplace jamais l’autorisation des services.

## ADR-003 — Snapshots de commande
La commande conserve titre et prix au moment de sa création. Modifier le catalogue ne change pas les commandes passées. Le devis est obtenu synchroniquement auprès du catalogue avec un délai de cinq secondes ; en cas d’échec, aucune commande n’est créée. Un devis n’expire pas dans cette démonstration : reprendre une ancienne commande conserve son prix initial.

## ADR-004 — Outbox et cohérence éventuelle
Paiement et enregistrement de l’événement dans la même transaction PostgreSQL. Publication avec message persistant, destination obligatoire et confirmations RabbitMQ. La queue et son binding sont déclarés aussi par le publisher : elle existe même si le consommateur n’a pas encore démarré. Marquage SQL après confirmation. Un arrêt après publication mais avant commit produit une redélivraison possible. Le consommateur associe l’identifiant traité et les inscriptions dans sa propre transaction. Une contrainte composite empêche deux accès identiques.

## ADR-005 — Contenus textuels
Les leçons sont des textes rendus par React sans interprétation HTML. Pas d’hébergement vidéo, de DRM ou de téléchargement de fichiers. L’administrateur peut préparer des brouillons avant publication. Le catalogue et les contenus sont deux responsabilités distinctes ; la création d’un catalogue n’engendre pas de leçons automatiquement.

## ADR-006 — Politique d’erreur et reprise
Messages invalides en DLQ. Erreur d’infrastructure du consommateur : sortie sans ack, remise en queue par RabbitMQ et redémarrage du worker. Publisher : backoff 1/2/4/8 secondes, connexion AMQP et connexion PDO réinitialisées après erreur. Préfetch consommateur à 1 pour borner les messages en vol. L’outbox et les identifiants traités n’ont pas encore de politique de purge ; leurs volumes doivent être surveillés avant une utilisation durable.
