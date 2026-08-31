<?php

namespace App\Controller;

use DevSchool\Platform\Database;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

final class HealthController
{
    #[Route('/health', methods: ['GET'])]
    public function __invoke(Database $db): JsonResponse
    {
        $db->one('SELECT 1');

        return new JsonResponse(['status' => 'ok']);
    }
}
