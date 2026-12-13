<?php

namespace Tests\Feature;

use App\Http\Middleware\ResolveClientIp;
use Illuminate\Http\Request;
use Tests\TestCase;

class ClientIpResolutionTest extends TestCase
{
    private function resolve(Request $request): string
    {
        (new ResolveClientIp())->handle($request, fn () => response('ok'));

        return (string) $request->ip();
    }

    public function test_only_the_last_forwarded_for_entry_is_trusted(): void
    {
        $request = Request::create('/api/contact', 'POST');
        $request->server->set('REMOTE_ADDR', '10.0.0.9');
        $request->headers->set('X-Forwarded-For', '1.2.3.4, 203.0.113.7');

        // La première valeur est fournie par le client : elle est ignorée.
        $this->assertSame('203.0.113.7', $this->resolve($request));
    }

    public function test_missing_forwarded_for_keeps_the_connection_ip(): void
    {
        $request = Request::create('/api/contact', 'POST');
        $request->server->set('REMOTE_ADDR', '198.51.100.4');

        $this->assertSame('198.51.100.4', $this->resolve($request));
    }

    public function test_invalid_forwarded_for_values_are_discarded(): void
    {
        $request = Request::create('/api/contact', 'POST');
        $request->server->set('REMOTE_ADDR', '198.51.100.4');
        $request->headers->set('X-Forwarded-For', 'pas-une-ip');

        $this->assertSame('198.51.100.4', $this->resolve($request));
    }
}
