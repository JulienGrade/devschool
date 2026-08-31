<?php

namespace App\Command;

use DevSchool\Platform\Database;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand(name: 'app:outbox:replay', description: 'Re-publish a paid order event with its original event id')]
final class ReplayCommand extends Command
{
    public function __construct(private Database $db)
    {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addArgument('orderId', InputArgument::REQUIRED);
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $id = $input->getArgument('orderId');
        if (!preg_match('/^[a-f0-9]{32}$/D', $id)) {
            $output->writeln('Invalid order id');

            return Command::INVALID;
        }
        $count = $this->db->run("UPDATE outbox SET published_at=NULL WHERE payload->>'orderId'=?", [$id]);
        $output->writeln('Events scheduled for replay: ' . $count);

        return $count ? Command::SUCCESS : Command::FAILURE;
    }
}
