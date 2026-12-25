<?php

namespace App\Http\Middleware;

use App\Modules\Site\MainSite;
use App\Support\Brand;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    /** @return array<string, mixed> */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'locale' => fn () => app()->getLocale(),
            'digits' => $user?->digits ?? $request->session()->get('digits', app()->getLocale()),
            'brand' => Brand::shown(...),
            'site' => rtrim(MainSite::url(), '/'),
            'productPage' => MainSite::url(config('estimate.product_page')),
            'plansPage' => MainSite::url(MainSite::tool('plans')),
            'supportEmail' => config('estimate.support_email'),
            'flash' => fn () => ['success' => $request->session()->get('success'), 'error' => $request->session()->get('error')],
            'user' => $user?->only(['id', 'name', 'email', 'is_admin', 'business']),
            'access' => fn () => $user?->fresh()?->accessSummary(),
        ];
    }
}
