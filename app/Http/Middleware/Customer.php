<?php

namespace App\Http\Middleware;

use App\Modules\Site\Entitlements;
use App\Modules\Site\MainSite;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/** A signed-in customer, with what they may use as geckox.net last said. The first setup is there too. */
class Customer
{
    public function __construct(private Entitlements $entitlements) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $this->entitlements->refresh($user);
        if ($user->business === null) {
            return Inertia::location(MainSite::url(MainSite::tool('start')));
        }

        return $next($request);
    }
}
