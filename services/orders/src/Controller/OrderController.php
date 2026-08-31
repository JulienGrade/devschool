<?php

namespace App\Controller;

use DevSchool\Platform\Auth;
use DevSchool\Platform\Database;
use DevSchool\Platform\Input;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Contracts\HttpClient\HttpClientInterface;

final class OrderController
{
    public function __construct(private Database $db, private Auth $auth, private HttpClientInterface $http)
    {
    }

    private function present(array $o): array
    {
        $o['items'] = is_string($o['items']) ? json_decode($o['items'], true) : $o['items'];
        unset($o['idempotency_key'],$o['request_hash']);

        return $o;
    }

    #[Route('/api/orders', methods: ['GET'])]
    public function list(Request $r): JsonResponse
    {
        $u = $this->auth->user($r);

        return new JsonResponse(['items' => array_map($this->present(...), $this->db->all('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC', [$u['sub']]))]);
    }

    #[Route('/api/admin/orders', methods: ['GET'])]
    public function all(Request $r): JsonResponse
    {
        $this->auth->user($r, true);

        return new JsonResponse(['items' => array_map($this->present(...), $this->db->all('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200'))]);
    }

    #[Route('/api/orders/{id}', methods: ['GET'])]
    public function detail(Request $r, string $id): JsonResponse
    {
        $u = $this->auth->user($r);
        $o = $this->db->one('SELECT * FROM orders WHERE id=? AND user_id=?', [$id, $u['sub']]);
        if (!$o) {
            throw new NotFoundHttpException('Commande introuvable.');
        }

        return new JsonResponse($this->present($o));
    }

    #[Route('/api/orders', methods: ['POST'])]
    public function create(Request $r): JsonResponse
    {
        $u = $this->auth->user($r);
        $d = Input::json($r);
        $ids = $d['courseIds'] ?? null;
        $key = $r->headers->get('Idempotency-Key', '');
        if (!preg_match('/^[A-Za-z0-9-]{16,80}$/D', $key) || !is_array($ids) || count($ids) < 1 || count($ids) > 20) {
            throw new BadRequestHttpException('Panier ou clé d’idempotence invalide.');
        }
        foreach ($ids as $id) {
            if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/D', $id)) {
                throw new BadRequestHttpException('Identifiant invalide.');
            }
        }
        if (count(array_unique($ids)) !== count($ids)) {
            throw new BadRequestHttpException('Formation en double.');
        }sort($ids);
        $hash = hash('sha256', json_encode($ids));
        $existing = $this->db->one('SELECT * FROM orders WHERE user_id=? AND idempotency_key=?', [$u['sub'], $key]);
        if ($existing) {
            if ($existing['request_hash'] !== $hash) {
                throw new ConflictHttpException('Clé réutilisée pour un autre panier.');
            }

            return new JsonResponse($this->present($existing));
        }
        try {
            $response = $this->http->request('POST', $_ENV['CATALOG_URL'] . '/internal/courses/quote', ['headers' => ['X-Internal-Key' => $_ENV['INTERNAL_API_KEY']], 'json' => ['courseIds' => $ids], 'timeout' => 5]);
            $status = $response->getStatusCode();
            $quote = $response->toArray(false);
        } catch (\Throwable) {
            throw new ServiceUnavailableHttpException(5, 'Catalogue indisponible. Réessayez.');
        }
        if ($status === 400) {
            throw new BadRequestHttpException($quote['error'] ?? 'Panier indisponible.');
        }
        if ($status !== 200 || !isset($quote['items'])) {
            throw new ServiceUnavailableHttpException(5, 'Catalogue indisponible.');
        }
        $items = $quote['items'];
        $total = array_sum(array_column($items, 'price_cents'));
        $orderId = Input::id();
        $o = $this->db->transaction(function () use ($u, $key, $hash, $items, $total, $orderId) {
            // Serialize basket validation for one customer, including concurrent retries.
            $this->db->run('SELECT pg_advisory_xact_lock(hashtext(?))', [$u['sub']]);
            $existing = $this->db->one('SELECT * FROM orders WHERE user_id=? AND idempotency_key=?', [$u['sub'], $key]);
            if ($existing) {
                if ($existing['request_hash'] !== $hash) {
                    throw new ConflictHttpException('Clé réutilisée pour un autre panier.');
                }

                return $existing;
            }
            foreach ($items as $item) {
                $owned = $this->db->one("SELECT id FROM orders WHERE user_id=? AND status='paid' AND items @> ?::jsonb", [$u['sub'], json_encode([['id' => $item['id']]])]);
                if ($owned) {
                    throw new ConflictHttpException('Vous possédez déjà une formation de ce panier.');
                }
            }
            $this->db->run('INSERT INTO orders(id,user_id,items,total_cents,idempotency_key,request_hash) VALUES (?,?,?::jsonb,?,?,?)', [$orderId, $u['sub'], json_encode($items), $total, $key, $hash]);

            return $this->db->one('SELECT * FROM orders WHERE id=?', [$orderId]);
        });

        return new JsonResponse($this->present($o), 201);
    }

    #[Route('/api/orders/{id}/pay', methods: ['POST'])]
    public function pay(Request $r, string $id): JsonResponse
    {
        $u = $this->auth->user($r);
        $outcome = Input::json($r)['outcome'] ?? 'success';
        if (!in_array($outcome, ['success', 'declined'], true)) {
            throw new BadRequestHttpException('Résultat de simulation invalide.');
        }
        $order = $this->db->transaction(function () use ($u, $id, $outcome) {
            $this->db->run('SELECT pg_advisory_xact_lock(hashtext(?))', [$u['sub']]);
            $o = $this->db->one('SELECT * FROM orders WHERE id=? AND user_id=? FOR UPDATE', [$id, $u['sub']]);
            if (!$o) {
                throw new NotFoundHttpException('Commande introuvable.');
            }
            if ($o['status'] === 'paid') {
                return $o;
            }
            $items = json_decode($o['items'], true);
            foreach ($items as $item) {
                $duplicate = $this->db->one("SELECT id FROM orders WHERE user_id=? AND status='paid' AND items @> ?::jsonb", [$u['sub'], json_encode([['id' => $item['id']]])]);
                if ($duplicate) {
                    throw new ConflictHttpException('Formation déjà achetée dans une autre commande.');
                }
            }
            $status = $outcome === 'success' ? 'paid' : 'declined';
            $this->db->run("UPDATE orders SET status=?,paid_at=CASE WHEN ?='paid' THEN now() ELSE NULL END WHERE id=?", [$status, $status, $id]);
            if ($status === 'paid') {
                $eid = Input::id();
                $event = ['id' => $eid, 'type' => 'order.paid', 'version' => 1, 'occurredAt' => gmdate(DATE_ATOM), 'orderId' => $id, 'userId' => $u['sub'], 'items' => $items];
                $this->db->run('INSERT INTO outbox(id,payload) VALUES (?,?::jsonb)', [$eid, json_encode($event)]);
            }

            return $this->db->one('SELECT * FROM orders WHERE id=?', [$id]);
        });

        return new JsonResponse($this->present($order));
    }
}
