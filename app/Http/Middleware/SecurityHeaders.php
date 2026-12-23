<?php

namespace App\Http\Middleware;

use App\Modules\Site\MainSite;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $nonce = Vite::useCspNonce();
        $response = $next($request);
        $response->headers->add([
            'X-Content-Type-Options' => 'nosniff',
            'X-Frame-Options' => 'DENY',
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            'Permissions-Policy' => 'camera=(), microphone=(), geolocation=()',
        ]);
        if (! Vite::isRunningHot()) {
            // The guide video and its picture come from geckox.net.
            $site = MainSite::url();
            $response->headers->set('Content-Security-Policy', implode('; ', [
                "default-src 'self'", "script-src 'self' 'nonce-$nonce'", "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob: $site", "media-src 'self' $site", "font-src 'self' data:", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
            ]));
        }
        if ($request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000');
        }

        return $response;
    }
}
