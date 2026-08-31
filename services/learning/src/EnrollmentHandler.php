<?php

namespace App;

use DevSchool\Platform\Database;

final class EnrollmentHandler
{
    public function __construct(private Database $db)
    {
    }

    public function handle(array $event): void
    {
        foreach (['id', 'orderId', 'userId'] as $key) {
            if (!is_string($event[$key] ?? null) || !preg_match('/^[a-f0-9]{32}$/D', $event[$key])) {
                throw new \InvalidArgumentException('Malformed event identifier');
            }
        }
        if (($event['type'] ?? '') !== 'order.paid' || ($event['version'] ?? 0) !== 1 || !is_array($event['items'] ?? null) || count($event['items']) < 1 || count($event['items']) > 20) {
            throw new \InvalidArgumentException('Unsupported event');
        }
        foreach ($event['items'] as $item) {
            if (!is_array($item) || !is_string($item['id'] ?? null) || !preg_match('/^[a-f0-9]{32}$/D', $item['id']) || !is_string($item['title'] ?? null) || mb_strlen($item['title']) > 180) {
                throw new \InvalidArgumentException('Malformed course');
            }
        }
        $this->db->transaction(function () use ($event) {
            // Insert + grants commit together: a redelivery is harmless.
            $new = $this->db->run('INSERT INTO processed_events(id) VALUES (?) ON CONFLICT DO NOTHING', [$event['id']]);
            if (!$new) {
                return;
            }
            foreach ($event['items'] as $item) {
                $this->db->run('INSERT INTO enrollments(user_id,course_id,course_title,order_id) VALUES (?,?,?,?) ON CONFLICT(user_id,course_id) DO NOTHING', [$event['userId'], $item['id'], $item['title'], $event['orderId']]);
            }
        });
    }
}
