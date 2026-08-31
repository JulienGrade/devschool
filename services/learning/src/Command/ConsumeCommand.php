<?php

namespace App\Command;

use App\EnrollmentHandler;
use DevSchool\Platform\Broker;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand(name: 'app:consume', description: 'Grant course access from Kafka paid-order events')]
final class ConsumeCommand extends Command
{
    public function __construct(private EnrollmentHandler $handler)
    {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('once', null, InputOption::VALUE_NONE, 'Process one record, or exit after ten idle seconds');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $consumer = Broker::consumer();
        $consumer->subscribe([Broker::ORDERS_TOPIC]);
        $producer = null;
        $deadline = microtime(true) + 10;
        try {
            while (true) {
                $message = $consumer->consume(1000);
                if (in_array($message->err, [RD_KAFKA_RESP_ERR__TIMED_OUT, RD_KAFKA_RESP_ERR__PARTITION_EOF], true)) {
                    if ($input->getOption('once') && microtime(true) >= $deadline) {
                        return Command::SUCCESS;
                    }
                    continue;
                }
                if ($message->err !== RD_KAFKA_RESP_ERR_NO_ERROR) {
                    throw new \RuntimeException($message->errstr());
                }
                $handledOrder = null;
                try {
                    $event = json_decode($message->payload, true, 32, JSON_THROW_ON_ERROR);
                    if (!is_array($event)) {
                        throw new \InvalidArgumentException('Object expected');
                    }
                    // Processed-event id and grants commit together in PostgreSQL.
                    $this->handler->handle($event);
                    $handledOrder = $event['orderId'];
                } catch (\JsonException|\InvalidArgumentException $error) {
                    $producer ??= Broker::producer();
                    $deadLetter = json_encode([
                        'sourceTopic' => $message->topic_name,
                        'partition' => $message->partition,
                        'offset' => $message->offset,
                        'key' => $message->key,
                        'payload' => $message->payload,
                        'error' => $error->getMessage(),
                        'failedAt' => gmdate(DATE_ATOM),
                    ], JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE);
                    // Commit the source offset only after Kafka acknowledges the DLQ record.
                    $producer->publish(Broker::DEAD_TOPIC, $deadLetter, $message->key ?? hash('sha256', $message->payload));
                    $output->writeln('Rejected to ' . Broker::DEAD_TOPIC . ': ' . $error->getMessage());
                }
                // Database/network failures escape without committing this offset.
                $consumer->commit($message);
                if ($handledOrder !== null) {
                    $output->writeln('Handled order: ' . $handledOrder);
                }
                $deadline = microtime(true) + 10;
                if ($input->getOption('once')) {
                    return Command::SUCCESS;
                }
            }
        } finally {
            $consumer->close();
        }
    }
}
