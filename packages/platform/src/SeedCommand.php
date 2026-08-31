<?php

namespace DevSchool\Platform;

use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand(name: 'app:seed', description: 'Insert missing demo records, preserving existing edits')]
final class SeedCommand extends Command
{
    public function __construct(private Database $db, private string $projectDir)
    {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $files = glob($this->projectDir . '/fixtures/*.json');
        sort($files);
        $this->db->transaction(function () use ($files, $output) {
            foreach ($files as $file) {
                $data = json_decode(file_get_contents($file), true, 32, JSON_THROW_ON_ERROR);
                $table = $data['table'];
                if (!in_array($table, ['users', 'courses', 'lessons'], true)) {
                    throw new \RuntimeException('Unsupported fixture table');
                }
                foreach ($data['rows'] as $row) {
                    if ($table === 'users') {
                        $row['password_hash'] = password_hash($row['password'], PASSWORD_DEFAULT);
                        unset($row['password']);
                    }
                    foreach ($row as $k => &$v) {
                        if (!preg_match('/^[a-z_]+$/D', $k)) {
                            throw new \RuntimeException('Invalid fixture field');
                        }if (is_bool($v)) {
                            $v = $v ? 'true' : 'false';
                        }
                    }unset($v);
                    $columns = implode(',', array_keys($row));
                    $placeholders = implode(',', array_fill(0, count($row), '?'));
                    $this->db->run("INSERT INTO $table ($columns) VALUES ($placeholders) ON CONFLICT DO NOTHING", array_values($row));
                }
                $output->writeln('Seeded ' . basename($file));
            }
        });

        return Command::SUCCESS;
    }
}
