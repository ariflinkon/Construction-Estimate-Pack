<?php

use App\Http\Middleware\Customer;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SecurityHeaders;
use App\Http\Middleware\SetLocale;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        using: fn () => Route::middleware('web')->prefix(config('estimate.base_path'))->group(base_path('routes/web.php')),
        commands: __DIR__.'/../routes/console.php',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance']);
        $middleware->web(append: [SecurityHeaders::class, SetLocale::class, HandleAppearance::class, HandleInertiaRequests::class]);
        $middleware->alias(['customer' => Customer::class]);
        // An estimate comes back exactly as it was sent, empty names included.
        $middleware->convertEmptyStringsToNull(except: [fn (Request $request): bool => $request->is('projects*', '*/projects*')]);
        // geckox.net signs these calls instead.
        $middleware->validateCsrfTokens(except: ['*site/face', '*site/admin/*', '*site/setup', '*site/setup/save', '*site/access-changed']);
        $middleware->redirectGuestsTo(fn (): string => route('login'));
        $middleware->redirectUsersTo(fn (): string => route('projects.index'));
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request): Response {
            $status = $response->getStatusCode();
            if ($request->expectsJson()) {
                return $response;
            }
            if ($status === 419) {
                return back()->with('error', __('app.page_expired'));
            }
            if ((config('app.debug') && $status === 500) || ! in_array($status, [403, 404, 429, 500, 503], true)) {
                return $response;
            }

            return Inertia::render('error', ['status' => $status])->toResponse($request)->setStatusCode($status);
        });
    })->create();
