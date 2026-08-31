<?php

namespace App\Command;

use App\EnrollmentHandler;
use DevSchool\Platform\Broker;
use PhpAmqpLib\Exception\AMQPTimeoutException;
use PhpAmqpLib\Message\AMQPMessage;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand(name: 'app:consume', description: 'Grant course access from paid orders')]
final class ConsumeCommand extends Command
{
    public function __construct(private EnrollmentHandler $handler)
    {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('once', null, InputOption::VALUE_NONE, 'Consume one message, or exit after idle timeout');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $connection = Broker::connect();
        $ch = $connection->channel();
        Broker::topology($ch);
        $ch->basic_qos(0, 1, false);
        $received = 0;
        $ch->basic_consume('learning.orders', '', false, false, false, false, function (AMQPMessage $message) use (&$received, $output) {
            try {
                $event = json_decode($message->getBody(), true, 32, JSON_THROW_ON_ERROR);
                if (!is_array($event)) {
                    throw new \InvalidArgumentException('Object expected');
                }
                $this->handler->handle($event);
                $message->ack();
                ++$received;
            } catch (\JsonException|\InvalidArgumentException $e) {
                $output->writeln('Rejected to learning.dead: ' . $e->getMessage());
                $message->nack(false, false);
                ++$received;
            }
            // Infrastructure errors escape: connection closes without ack, RabbitMQ requeues.
        });
        try {
            while ($ch->is_consuming()) {
                try {
                    $ch->wait(null, false, 3);
                } catch (AMQPTimeoutException) {
                    if ($input->getOption('once')) {
                        break;
                    }
                }
                if ($input->getOption('once') && $received > 0) {
                    break;
                }
            }
        } finally {
            $ch->close();
            $connection->close();
        }

        return Command::SUCCESS;
    }
}
