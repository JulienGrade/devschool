<?php

namespace DevSchool\Platform;

use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand(name: 'app:migrate', description: 'Apply versioned SQL migrations')]
final class MigrateCommand extends Command
{
    public function __construct(private Database $db, private string $projectDir)
    {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        // Transaction-level advisory lock serializes concurrent deploys for this database.
        $this->db->transaction(function () use ($output) {
            $this->db->run('SELECT pg_advisory_xact_lock(681264)');
            $this->db->run('CREATE TABLE IF NOT EXISTS schema_migrations(version VARCHAR(255) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
            $files = glob($this->projectDir . '/migrations/*.sql');
            sort($files);
            foreach ($files as $file) {
                $v = basename($file);
                if ($this->db->one('SELECT version FROM schema_migrations WHERE version=?', [$v])) {
                    continue;
                }
                $this->db->get()->exec(file_get_contents($file));
                $this->db->run('INSERT INTO schema_migrations(version) VALUES (?)', [$v]);
                $output->writeln('Applied ' . $v);
            }
        });

        return Command::SUCCESS;
    }
}
