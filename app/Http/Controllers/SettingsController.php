<?php

namespace App\Http\Controllers;

use App\Models\MarketRate;
use App\Modules\Site\MainSite;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** The customer's own prices and business, and the price list GeckoX publishes. */
class SettingsController extends Controller
{
    public function rates(Request $request): Response
    {
        return Inertia::render('rates', ['market' => MarketRate::list(), 'own' => $request->user()->rates]);
    }

    public function saveRates(Request $request): RedirectResponse
    {
        abort_unless($request->user()->canWrite(), 403, __('app.read_only'));
        $rates = $request->validate([
            'rates' => 'required|array:'.implode(',', MarketRate::keys()), 'rates.*' => 'array:rate,on,from',
            'rates.*.rate' => 'required|numeric|min:0|max:99999999', 'rates.*.on' => 'required|date_format:Y-m-d', 'rates.*.from' => 'required|in:own,market',
        ])['rates'];
        $request->user()->update(['rates' => $rates]);

        return back()->with('success', __('app.saved'));
    }

    public function business(): Response
    {
        return Inertia::render('settings');
    }

    public function saveBusiness(Request $request): RedirectResponse
    {
        abort_unless($request->user()->canWrite(), 403, __('app.read_only'));
        $data = $request->validate([
            'name' => 'required|string|max:160', 'address' => 'nullable|string|max:250', 'phone' => 'nullable|string|max:40', 'email' => 'nullable|email|max:160',
            'trade' => ['required', Rule::in(SiteSetupController::TRADES)], 'terms' => 'nullable|string|max:3000',
            // A small picture kept with the account, so no file is ever served from a customer's upload.
            'logo' => ['nullable', 'string', 'max:400000', 'regex:~^data:image/(png|jpeg);base64,[A-Za-z0-9+/]+=*$~'],
        ]);
        $request->user()->update(['business' => $data]);

        return back()->with('success', __('app.saved'));
    }

    public function admin(Request $request): Response
    {
        abort_unless($request->user()->is_admin, 403);

        return Inertia::render('admin-rates', ['market' => MarketRate::list(), 'packagePrices' => MainSite::url(config('estimate.package_prices_page'))]);
    }

    /** Publishes the prices that changed. Nobody's own list or saved estimate is touched. */
    public function publish(Request $request): RedirectResponse
    {
        abort_unless($request->user()->is_admin, 403);
        $rates = $request->validate([
            'rates' => 'required|array:'.implode(',', MarketRate::keys()), 'rates.*.rate' => 'required|numeric|min:0|max:99999999', 'rates.*.source' => 'nullable|string|max:200',
            'rates.*.url' => 'nullable|url:http,https|max:500', 'rates.*.on' => 'required|date_format:Y-m-d|before_or_equal:tomorrow', 'rates.*.estimated' => 'required|boolean',
        ])['rates'];
        DB::transaction(function () use ($rates): void {
            foreach ($rates as $key => $row) {
                MarketRate::query()->updateOrCreate(['key' => $key], ['rate' => $row['rate'], 'source' => $row['source'] ?? null, 'url' => $row['url'] ?? null, 'checked_on' => $row['on'], 'estimated' => $row['estimated']]);
            }
        });

        return back()->with('success', __('app.published'));
    }
}
