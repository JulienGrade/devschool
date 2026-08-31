<?php

namespace DevSchool\Platform;

use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

final class Input
{
    public static function json(Request $request): array
    {
        try {
            $data = json_decode($request->getContent(), true, 32, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new BadRequestHttpException('JSON invalide.');
        }
        if (!is_array($data) || array_is_list($data) && $data !== []) {
            throw new BadRequestHttpException('Objet JSON attendu.');
        }

        return $data;
    }

    public static function text(array $data, string $key, int $min = 1, int $max = 255): string
    {
        $v = $data[$key] ?? null;
        if (!is_string($v) || mb_strlen(trim($v)) < $min || mb_strlen(trim($v)) > $max) {
            throw new BadRequestHttpException("Champ $key invalide ($min–$max caractères).");
        }

        return trim($v);
    }

    public static function id(): string
    {
        return bin2hex(random_bytes(16));
    }
}
