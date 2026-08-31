<?php

namespace DevSchool\Platform;

final class Database
{
    private ?\PDO $connection = null;

    public function get(): \PDO
    {
        return $this->connection ??= new \PDO($_ENV['DATABASE_URL'], $_ENV['DATABASE_USER'], $_ENV['DATABASE_PASSWORD'], [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION, \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC, \PDO::ATTR_EMULATE_PREPARES => false]);
    }

    public function reset(): void
    {
        $this->connection = null;
    }

    public function all(string $sql, array $params = []): array
    {
        $s = $this->get()->prepare($sql);
        $s->execute($params);

        return $s->fetchAll();
    }

    public function one(string $sql, array $params = []): ?array
    {
        return $this->all($sql, $params)[0] ?? null;
    }

    public function run(string $sql, array $params = []): int
    {
        $s = $this->get()->prepare($sql);
        $s->execute($params);

        return $s->rowCount();
    }

    public function transaction(callable $fn): mixed
    {
        $pdo = $this->get();
        $pdo->beginTransaction();
        try {
            $r = $fn();
            $pdo->commit();

            return $r;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            } throw $e;
        }
    }
}
