<?php

namespace App\Controller;

use DevSchool\Platform\Auth;
use DevSchool\Platform\Database;
use DevSchool\Platform\Input;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

final class CourseController
{
    public function __construct(private Database $db, private Auth $auth)
    {
    }

    #[Route('/api/courses', methods: ['GET'])]
    public function list(Request $r): JsonResponse
    {
        $q = mb_substr($r->query->get('q', ''), 0, 100);
        $category = mb_substr($r->query->get('category', ''), 0, 60);
        $level = mb_substr($r->query->get('level', ''), 0, 30);
        $page = max(1, min(1000, (int) $r->query->get('page', 1)));
        $where = 'published=true';
        $p = [];
        if ($q !== '') {
            $where .= ' AND (title ILIKE ? OR summary ILIKE ?)';
            $p[] = '%' . $q . '%';
            $p[] = '%' . $q . '%';
        }
        if ($category !== '') {
            $where .= ' AND category=?';
            $p[] = $category;
        }
        if ($level !== '') {
            $where .= ' AND level=?';
            $p[] = $level;
        }
        $total = (int) $this->db->one('SELECT count(*) AS count FROM courses WHERE ' . $where, $p)['count'];
        $items = $this->db->all('SELECT * FROM courses WHERE ' . $where . ' ORDER BY created_at,id LIMIT 12 OFFSET ' . (($page - 1) * 12), $p);

        return new JsonResponse(['items' => $items, 'total' => $total, 'page' => $page, 'pageSize' => 12]);
    }

    #[Route('/api/courses/{slug}', methods: ['GET'])]
    public function detail(string $slug): JsonResponse
    {
        $c = $this->db->one('SELECT * FROM courses WHERE slug=? AND published=true', [$slug]);
        if (!$c) {
            throw new NotFoundHttpException('Formation introuvable.');
        }

        return new JsonResponse($c);
    }

    #[Route('/internal/courses/{id}', methods: ['GET'])]
    public function internalCourse(Request $r, string $id): JsonResponse
    {
        if (!hash_equals($_ENV['INTERNAL_API_KEY'], $r->headers->get('X-Internal-Key', ''))) {
            throw new AccessDeniedHttpException('Clé interne invalide.');
        }
        $c = $this->db->one('SELECT id,title,published FROM courses WHERE id=?', [$id]);
        if (!$c) {
            throw new NotFoundHttpException('Formation introuvable.');
        }

        return new JsonResponse($c);
    }

    #[Route('/internal/courses/quote', methods: ['POST'])]
    public function quote(Request $r): JsonResponse
    {
        if (!hash_equals($_ENV['INTERNAL_API_KEY'], $r->headers->get('X-Internal-Key', ''))) {
            throw new AccessDeniedHttpException('Clé interne invalide.');
        }
        $ids = Input::json($r)['courseIds'] ?? [];
        if (!is_array($ids) || count($ids) < 1 || count($ids) > 20 || count(array_unique($ids)) !== count($ids)) {
            throw new BadRequestHttpException('Sélection invalide.');
        }
        $items = [];
        foreach ($ids as $id) {
            if (!is_string($id)) {
                throw new BadRequestHttpException('Identifiant invalide.');
            }
            $c = $this->db->one('SELECT id,title,price_cents FROM courses WHERE id=? AND published=true', [$id]);
            if (!$c) {
                throw new BadRequestHttpException('Une formation est indisponible.');
            } $items[] = $c;
        }

        return new JsonResponse(['items' => $items]);
    }

    #[Route('/api/admin/courses', methods: ['GET'])]
    public function adminList(Request $r): JsonResponse
    {
        $this->auth->user($r, true);

        return new JsonResponse(['items' => $this->db->all('SELECT * FROM courses ORDER BY created_at,id')]);
    }

    private function fields(Request $r): array
    {
        $d = Input::json($r);
        $slug = Input::text($d, 'slug', 2, 120);
        if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $slug)) {
            throw new BadRequestHttpException('Slug invalide.');
        }
        $level = Input::text($d, 'level');
        if (!in_array($level, ['Débutant', 'Intermédiaire', 'Avancé'])) {
            throw new BadRequestHttpException('Niveau invalide.');
        }
        $price = $d['price_cents'] ?? null;
        $hours = $d['duration_hours'] ?? null;
        $published = $d['published'] ?? null;
        if (!is_int($price) || $price < 0 || $price > 1000000 || !is_int($hours) || $hours < 1 || $hours > 500 || !is_bool($published)) {
            throw new BadRequestHttpException('Prix, durée ou publication invalide.');
        }

        return [$slug, Input::text($d, 'title', 3, 180), Input::text($d, 'summary', 10, 5000), Input::text($d, 'category', 2, 60), $level, $price, $hours, $published ? 'true' : 'false'];
    }

    #[Route('/api/admin/courses', methods: ['POST'])]
    public function create(Request $r): JsonResponse
    {
        $this->auth->user($r, true);
        $fields = $this->fields($r);
        $id = Input::id();
        try {
            $this->db->run('INSERT INTO courses(id,slug,title,summary,category,level,price_cents,duration_hours,published) VALUES (?,?,?,?,?,?,?,?,?)', [$id, ...$fields]);
        } catch (\PDOException $e) {
            if ($e->getCode() === '23505') {
                throw new ConflictHttpException('Slug déjà utilisé.');
            }throw $e;
        }

        return new JsonResponse(['id' => $id], 201);
    }

    #[Route('/api/admin/courses/{id}', methods: ['PUT'])]
    public function update(Request $r, string $id): JsonResponse
    {
        $this->auth->user($r, true);
        $fields = $this->fields($r);
        try {
            $n = $this->db->run('UPDATE courses SET slug=?,title=?,summary=?,category=?,level=?,price_cents=?,duration_hours=?,published=? WHERE id=?', [...$fields, $id]);
        } catch (\PDOException $e) {
            if ($e->getCode() === '23505') {
                throw new ConflictHttpException('Slug déjà utilisé.');
            }throw $e;
        }
        if (!$n) {
            throw new NotFoundHttpException('Formation introuvable.');
        }

        return new JsonResponse(['id' => $id]);
    }
}
