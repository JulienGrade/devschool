<?php

namespace App\Controller;

use DevSchool\Platform\Auth;
use DevSchool\Platform\Database;
use DevSchool\Platform\Input;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Routing\Attribute\Route;

final class AuthController
{
    public function __construct(private Database $db, private Auth $auth)
    {
    }

    #[Route('/api/auth/register', methods: ['POST'])]
    public function register(Request $r): JsonResponse
    {
        $d = Input::json($r);
        $email = strtolower(Input::text($d, 'email', 3, 254));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new BadRequestHttpException('Adresse e-mail invalide.');
        }
        $name = Input::text($d, 'name', 2, 100);
        $password = Input::text($d, 'password', 12, 128);
        if (!preg_match('/[A-Za-z]/', $password) || !preg_match('/[0-9]/', $password)) {
            throw new BadRequestHttpException('Le mot de passe doit contenir des lettres et des chiffres.');
        }
        $u = ['id' => Input::id(), 'email' => $email, 'name' => $name, 'role' => 'student'];
        try {
            $this->db->run('INSERT INTO users(id,email,name,password_hash,role) VALUES (?,?,?,?,?)', [$u['id'], $email, $name, password_hash($password, PASSWORD_DEFAULT), 'student']);
        } catch (\PDOException $e) {
            if ($e->getCode() === '23505') {
                throw new ConflictHttpException('Cette adresse e-mail est déjà utilisée.');
            } throw $e;
        }

        return new JsonResponse(['token' => $this->auth->issue($u), 'user' => $u], 201);
    }

    #[Route('/api/auth/login', methods: ['POST'])]
    public function login(Request $r): JsonResponse
    {
        $d = Input::json($r);
        $email = strtolower(Input::text($d, 'email', 3, 254));
        $password = Input::text($d, 'password', 1, 128);
        $u = $this->db->one('SELECT * FROM users WHERE email=?', [$email]);
        if (!$u || !password_verify($password, $u['password_hash'])) {
            throw new UnauthorizedHttpException('Bearer', 'Identifiants incorrects.');
        }
        unset($u['password_hash']);

        return new JsonResponse(['token' => $this->auth->issue($u), 'user' => $u]);
    }

    #[Route('/api/auth/me', methods: ['GET'])]
    public function me(Request $r): JsonResponse
    {
        $u = $this->auth->user($r);

        return new JsonResponse($this->db->one('SELECT id,email,name,role FROM users WHERE id=?', [$u['sub']]));
    }
}
