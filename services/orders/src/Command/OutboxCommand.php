<?php

namespace App\Command;

use DevSchool\Platform\Broker;
use DevSchool\Platform\Database;
use PhpAmqpLib\Message\AMQPMessage;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand(name: 'app:outbox', description: 'Publish pending events with broker confirmations')]
final class OutboxCommand extends Command
{
    public function __construct(private Database $db)
    {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('once', null, InputOption::VALUE_NONE, 'Drain then exit');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $connection = null;
        $channel = null;
        $backoff = 1;
        while (true) {
            try {
                if (!$connection) {
                    $connection = Broker::connect();
                    $channel = $connection->channel();
                    Broker::topology($channel);
                    $channel->confirm_select();
                    $channel->set_nack_handler(static function () {throw new \RuntimeException('Broker rejected event'); });
                    $channel->set_return_listener(static function () {throw new \RuntimeException('Event is unroutable'); });
                }
                $published = $this->db->transaction(function () use ($channel) {
                    $e = $this->db->one('SELECT id,payload FROM outbox WHERE published_at IS NULL ORDER BY created_at,id FOR UPDATE SKIP LOCKED LIMIT 1');
                    if (!$e) {
                        return false;
                    }
                    $message = new AMQPMessage($e['payload'], ['content_type' => 'application/json', 'delivery_mode' => AMQPMessage::DELIVERY_MODE_PERSISTENT, 'message_id' => $e['id']]);
                    $channel->basic_publish($message, 'devschool.events', 'order.paid', true);
                    // A nack or confirmation timeout throws; the SQL transaction rolls back.
                    $channel->wait_for_pending_acks_returns(10);
                    $this->db->run('UPDATE outbox SET published_at=now() WHERE id=?', [$e['id']]);

                    return true;
                });
                $backoff = 1;
                if (!$published) {
                    if ($input->getOption('once')) {
                        $connection->close();

                        return Command::SUCCESS;
                    } usleep(500000);
                    $connection->checkHeartBeat();
                }
            } catch (\Throwable $e) {
                $this->db->reset();
                $output->writeln('Outbox retry: ' . $e->getMessage());
                try {
                    $connection?->close();
                } catch (\Throwable) {
                } $connection = null;
                if ($input->getOption('once')) {
                    return Command::FAILURE;
                }
                sleep($backoff);
                $backoff = min(8, $backoff * 2);
            }
        }
    }
}
