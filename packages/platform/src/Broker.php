<?php

namespace DevSchool\Platform;

use PhpAmqpLib\Channel\AMQPChannel;
use PhpAmqpLib\Connection\AMQPStreamConnection;

final class Broker
{
    public static function connect(): AMQPStreamConnection
    {
        $u = parse_url($_ENV['AMQP_DSN']);
        if (!$u) {
            throw new \RuntimeException('AMQP_DSN invalid');
        }

        return new AMQPStreamConnection($u['host'], $u['port'] ?? 5672, rawurldecode($u['user']), rawurldecode($u['pass']), rawurldecode(ltrim($u['path'] ?? '/%2f', '/')), false, 'AMQPLAIN', null, 'en_US', 5, 65, null, false, 30);
    }

    public static function topology(AMQPChannel $ch): void
    {
        $ch->exchange_declare('devschool.events', 'topic', false, true, false);
        $ch->exchange_declare('devschool.dead', 'direct', false, true, false);
        $ch->queue_declare('learning.dead', false, true, false, false);
        $ch->queue_bind('learning.dead', 'devschool.dead', 'learning.failed');
        $args = new \PhpAmqpLib\Wire\AMQPTable(['x-dead-letter-exchange' => 'devschool.dead', 'x-dead-letter-routing-key' => 'learning.failed']);
        $ch->queue_declare('learning.orders', false, true, false, false, false, $args);
        $ch->queue_bind('learning.orders', 'devschool.events', 'order.paid');
    }
}
