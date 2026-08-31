<?php

namespace DevSchool\Platform;

/** Kafka transport; business idempotence remains in the consuming service. */
final class Broker
{
    public const ORDERS_TOPIC = 'devschool.order.paid';
    public const DEAD_TOPIC = 'devschool.learning.dead';

    private \RdKafka\Producer $producer;
    private ?int $deliveryError = null;

    private function __construct()
    {
        $conf = new \RdKafka\Conf();
        $conf->set('bootstrap.servers', self::servers());
        $conf->set('enable.idempotence', 'true');
        $conf->set('acks', 'all');
        $conf->set('message.timeout.ms', '8000');
        $conf->set('socket.timeout.ms', '5000');
        $conf->set('queue.buffering.max.messages', '1000');
        $conf->set('allow.auto.create.topics', 'false');
        $conf->setDrMsgCb(function (\RdKafka\Producer $producer, \RdKafka\Message $message): void {
            $this->deliveryError = $message->err;
        });
        $this->producer = new \RdKafka\Producer($conf);
    }

    private static function servers(): string
    {
        return $_ENV['KAFKA_BOOTSTRAP_SERVERS'] ?? 'kafka:9092';
    }

    public static function producer(): self
    {
        return new self();
    }

    public function publish(string $topic, string $payload, string $key): void
    {
        $this->deliveryError = null;
        $this->producer->newTopic($topic)->produce(RD_KAFKA_PARTITION_UA, 0, $payload, $key);
        $status = $this->producer->flush(10000);
        if ($status !== RD_KAFKA_RESP_ERR_NO_ERROR || $this->deliveryError !== RD_KAFKA_RESP_ERR_NO_ERROR) {
            throw new \RuntimeException('Kafka did not acknowledge the event: ' . rd_kafka_err2str($this->deliveryError ?? $status));
        }
    }

    public static function consumer(?string $group = null): \RdKafka\KafkaConsumer
    {
        $conf = new \RdKafka\Conf();
        $conf->set('bootstrap.servers', self::servers());
        $conf->set('group.id', $group ?? ($_ENV['KAFKA_CONSUMER_GROUP'] ?? 'devschool-learning-v1'));
        $conf->set('auto.offset.reset', 'earliest');
        $conf->set('enable.auto.commit', 'false');
        $conf->set('enable.auto.offset.store', 'false');
        $conf->set('allow.auto.create.topics', 'false');
        $conf->set('isolation.level', 'read_committed');
        $conf->set('session.timeout.ms', '10000');
        $conf->set('max.poll.interval.ms', '300000');

        return new \RdKafka\KafkaConsumer($conf);
    }
}
