<?php

namespace App\Command;

use DevSchool\Platform\Broker;
use DevSchool\Platform\Database;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand(name: 'app:outbox', description: 'Publish pending events to Kafka with delivery acknowledgements')]
final class OutboxCommand extends Command
{
    public function __construct(private Database $db)
    {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('once', null, InputOption::VALUE_NONE, 'Drain the current outbox, then exit');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $producer = null;
        $backoff = 1;
        while (true) {
            try {
                $producer ??= Broker::producer();
                $published = $this->db->transaction(function () use ($producer): bool {
                    $event = $this->db->one('SELECT id,payload FROM outbox WHERE published_at IS NULL ORDER BY created_at,id FOR UPDATE SKIP LOCKED LIMIT 1');
                    if (!$event) {
                        return false;
                    }
                    $payload = json_decode($event['payload'], true, 32, JSON_THROW_ON_ERROR);
                    // A fixed key keeps one order's events in the same Kafka partition.
                    // A delivery timeout throws: the SQL transaction rolls back for retry.
                    $producer->publish(Broker::ORDERS_TOPIC, $event['payload'], $payload['orderId']);
                    $this->db->run('UPDATE outbox SET published_at=now() WHERE id=?', [$event['id']]);

                    return true;
                });
                $backoff = 1;
                if (!$published) {
                    if ($input->getOption('once')) {
                        return Command::SUCCESS;
                    }
                    usleep(500000);
                }
            } catch (\Throwable $error) {
                $this->db->reset();
                $producer = null;
                $output->writeln('Outbox retry: ' . $error->getMessage());
                if ($input->getOption('once')) {
                    return Command::FAILURE;
                }
                sleep($backoff);
                $backoff = min(8, $backoff * 2);
            }
        }
    }
}
