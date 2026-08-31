<?php

namespace DevSchool\Platform;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;

final class Auth
{
    private function key(): string
    {
        $s = $_ENV['JWT_SECRET'] ?? '';
        if (strlen($s) < 32) {
            throw new \RuntimeException('JWT_SECRET too short');
        }

        return $s;
    }

    public function issue(array $user): string
    {
        return JWT::encode(['iss' => 'devschool-identity', 'aud' => 'devschool', 'sub' => $user['id'], 'email' => $user['email'], 'role' => $user['role'], 'iat' => time(), 'nbf' => time(), 'exp' => time() + 3600], $this->key(), 'HS256');
    }

    public function user(Request $request, bool $admin = false): array
    {
        $token = $request->headers->get('Authorization', '');
        if (!str_starts_with($token, 'Bearer ')) {
            throw new UnauthorizedHttpException('Bearer', 'Connexion requise.');
        }
        try {
            $u = (array) JWT::decode(substr($token, 7), new Key($this->key(), 'HS256'));
        } catch (\Throwable) {
            throw new UnauthorizedHttpException('Bearer', 'Session invalide ou expirée.');
        }
        if (($u['iss'] ?? null) !== 'devschool-identity' || ($u['aud'] ?? null) !== 'devschool' || !is_string($u['sub'] ?? null) || !in_array($u['role'] ?? '', ['student', 'admin'], true)) {
            throw new UnauthorizedHttpException('Bearer', 'Session invalide.');
        }
        if ($admin && $u['role'] !== 'admin') {
            throw new AccessDeniedHttpException('Accès administrateur requis.');
        }

        return $u;
    }
}
