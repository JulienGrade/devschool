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
use Symfony\Component\Routing\Attribute\Route;

final class LearningController
{
    public function __construct(private Database $db, private Auth $auth, private \Symfony\Contracts\HttpClient\HttpClientInterface $http)
    {
    }

    #[Route('/api/learning/courses', methods: ['GET'])]
    public function courses(Request $r): JsonResponse
    {
        $u = $this->auth->user($r);
        $items = $this->db->all('SELECT e.*, (SELECT count(*) FROM lessons l WHERE l.course_id=e.course_id) AS lesson_count, (SELECT count(*) FROM completions c JOIN lessons l ON l.id=c.lesson_id WHERE c.user_id=e.user_id AND l.course_id=e.course_id) AS completed_count FROM enrollments e WHERE e.user_id=? ORDER BY granted_at DESC', [$u['sub']]);

        return new JsonResponse(['items' => $items]);
    }

    #[Route('/api/learning/courses/{id}', methods: ['GET'])]
    public function content(Request $r, string $id): JsonResponse
    {
        $u = $this->auth->user($r);
        $e = $this->db->one('SELECT * FROM enrollments WHERE user_id=? AND course_id=?', [$u['sub'], $id]);
        if (!$e) {
            throw new NotFoundHttpException('Accès à cette formation introuvable.');
        }
        $lessons = $this->db->all('SELECT l.*, EXISTS(SELECT 1 FROM completions c WHERE c.lesson_id=l.id AND c.user_id=?) AS completed FROM lessons l WHERE course_id=? ORDER BY position', [$u['sub'], $id]);

        return new JsonResponse(['course' => $e, 'lessons' => $lessons]);
    }

    #[Route('/api/learning/lessons/{id}/complete', methods: ['POST'])]
    public function complete(Request $r, string $id): JsonResponse
    {
        $u = $this->auth->user($r);
        $completed = Input::json($r)['completed'] ?? true;
        if (!is_bool($completed)) {
            throw new BadRequestHttpException('Booléen attendu.');
        }
        $lesson = $this->db->one('SELECT l.id FROM lessons l JOIN enrollments e ON e.course_id=l.course_id WHERE l.id=? AND e.user_id=?', [$id, $u['sub']]);
        if (!$lesson) {
            throw new NotFoundHttpException('Leçon inaccessible.');
        }
        if ($completed) {
            $this->db->run('INSERT INTO completions(user_id,lesson_id) VALUES (?,?) ON CONFLICT DO NOTHING', [$u['sub'], $id]);
        } else {
            $this->db->run('DELETE FROM completions WHERE user_id=? AND lesson_id=?', [$u['sub'], $id]);
        }

        return new JsonResponse(['completed' => $completed]);
    }

    #[Route('/api/learning/admin/lessons', methods: ['GET'])]
    public function adminLessons(Request $r): JsonResponse
    {
        $this->auth->user($r, true);

        return new JsonResponse(['items' => $this->db->all('SELECT * FROM lessons WHERE course_id=? ORDER BY position', [$r->query->get('courseId', '')])]);
    }

    private function fields(Request $r): array
    {
        $d = Input::json($r);
        $course = Input::text($d, 'course_id', 32, 32);
        $position = $d['position'] ?? null;
        if (!preg_match('/^[a-f0-9]{32}$/D', $course) || !is_int($position) || $position < 1 || $position > 1000) {
            throw new BadRequestHttpException('Formation ou position invalide.');
        }
        try {
            $response = $this->http->request('GET', $_ENV['CATALOG_URL'] . '/internal/courses/' . $course, ['headers' => ['X-Internal-Key' => $_ENV['INTERNAL_API_KEY']], 'timeout' => 5]);
            $status = $response->getStatusCode();
        } catch (\Throwable) {
            throw new \Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException(5, 'Catalogue indisponible.');
        }
        if ($status === 404) {
            throw new BadRequestHttpException('Formation inexistante.');
        }
        if ($status !== 200) {
            throw new \Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException(5, 'Catalogue indisponible.');
        }

        return [$course, $position, Input::text($d, 'title', 2, 180), Input::text($d, 'content', 10, 50000)];
    }

    #[Route('/api/learning/admin/lessons', methods: ['POST'])]
    public function create(Request $r): JsonResponse
    {
        $this->auth->user($r, true);
        $f = $this->fields($r);
        $id = Input::id();
        try {
            $this->db->run('INSERT INTO lessons(id,course_id,position,title,content) VALUES (?,?,?,?,?)', [$id, ...$f]);
        } catch (\PDOException $e) {
            if ($e->getCode() === '23505') {
                throw new ConflictHttpException('Position déjà utilisée.');
            }throw $e;
        }

        return new JsonResponse(['id' => $id], 201);
    }

    #[Route('/api/learning/admin/lessons/{id}', methods: ['PUT'])]
    public function update(Request $r, string $id): JsonResponse
    {
        $this->auth->user($r, true);
        $f = $this->fields($r);
        $existing = $this->db->one('SELECT course_id FROM lessons WHERE id=?', [$id]);
        if (!$existing) {
            throw new NotFoundHttpException('Leçon introuvable.');
        }
        if ($existing['course_id'] !== $f[0]) {
            throw new ConflictHttpException('Une leçon ne peut pas changer de formation.');
        }
        try {
            $n = $this->db->run('UPDATE lessons SET course_id=?,position=?,title=?,content=? WHERE id=?', [...$f, $id]);
        } catch (\PDOException $e) {
            if ($e->getCode() === '23505') {
                throw new ConflictHttpException('Position déjà utilisée.');
            }throw $e;
        }
        if (!$n) {
            throw new NotFoundHttpException('Leçon introuvable.');
        }

        return new JsonResponse(['id' => $id]);
    }
}
