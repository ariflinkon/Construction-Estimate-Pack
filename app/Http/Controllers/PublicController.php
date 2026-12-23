<?php

namespace App\Http\Controllers;

use App\Models\MarketRate;
use App\Models\Share;
use App\Modules\Site\MainSite;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PublicController extends Controller
{
    /** The product page and packages are on the main site. */
    public function home(Request $request): RedirectResponse
    {
        return $request->user() === null ? redirect()->away(MainSite::url(config('estimate.product_page'))) : redirect()->route('projects.index');
    }

    /** The free calculators. Nothing is saved, so no account is needed. */
    public function quick(): Response
    {
        return Inertia::render('quick', ['market' => MarketRate::list()]);
    }

    /** A quotation the customer sent to their client. It holds no costs or profit. */
    public function shared(Request $request, string $token): Response
    {
        $share = Share::query()->where('token', $token)->firstOrFail();
        if ($share->opened_at === null && $request->user() === null) {
            $share->update(['opened_at' => now()]);
        }

        return Inertia::render('shared', ['quote' => $share->quote]);
    }

    public function language(Request $request): RedirectResponse
    {
        $data = $request->validate(['locale' => 'required|in:bn,en', 'digits' => 'nullable|in:bn,en']);
        $data['digits'] ??= $data['locale'];
        $request->session()->put($data);
        $request->user()?->update($data);

        return back();
    }

    public function manifest(): JsonResponse
    {
        return response()->json([
            'name' => 'GeckoX Construction Estimate Pack', 'short_name' => 'Estimate Pack', 'lang' => 'bn', 'start_url' => route('projects.index'), 'scope' => route('home'), 'display' => 'standalone',
            'background_color' => '#F3F5F8', 'theme_color' => '#0D2138', 'icons' => [['src' => asset('icon-192.png'), 'sizes' => '192x192', 'type' => 'image/png'], ['src' => asset('icon-512.png'), 'sizes' => '512x512', 'type' => 'image/png']],
        ], 200, ['Content-Type' => 'application/manifest+json'], JSON_UNESCAPED_SLASHES);
    }

    public function health(): JsonResponse
    {
        return response()->json(['ok' => true]);
    }
}
