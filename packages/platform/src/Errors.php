<?php

namespace DevSchool\Platform;

use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

final class Errors implements EventSubscriberInterface
{
    public static function getSubscribedEvents(): array
    {
        return ['kernel.exception' => 'handle'];
    }

    public function handle(ExceptionEvent $event): void
    {
        $e = $event->getThrowable();
        $status = $e instanceof HttpExceptionInterface ? $e->getStatusCode() : 500;
        $id = $event->getRequest()->headers->get('X-Request-Id') ?: Input::id();
        if ($status >= 500) {
            error_log(json_encode(['requestId' => $id, 'error' => $e->getMessage()]));
        }
        $event->setResponse(new JsonResponse(['error' => $status >= 500 ? 'Service temporairement indisponible.' : $e->getMessage(), 'requestId' => $id], $status, $e instanceof HttpExceptionInterface ? $e->getHeaders() : []));
    }
}
