<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Modules\Site\Accounts;
use App\Modules\Site\Entitlements;
use App\Modules\Site\MainSite;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** What a new customer must answer first. geckox.net shows the page, the same for every tool (docs/online-tools.md there). */
class SiteSetupController extends Controller
{
    public const TRADES = ['contractor', 'engineer', 'owner', 'developer'];

    public function __construct(private MainSite $site, private Accounts $accounts, private Entitlements $entitlements) {}

    public function show(Request $request): JsonResponse
    {
        if ($this->person($request)->business !== null) {
            return response()->json(['ready' => true]);
        }

        return response()->json(['ready' => false, 'member' => false, 'fields' => [[
            'name' => 'trade', 'type' => 'choice', 'label' => __('app.setup.trade'), 'value' => 'contractor',
            'options' => array_map(fn (string $trade): array => ['value' => $trade, 'label' => __("app.trades.$trade")], self::TRADES),
        ]]]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->person($request);
        abort_unless($user->canWrite(), 403);
        $answers = $request->validate(['answers.company' => 'required|string|max:160', 'answers.trade' => ['required', Rule::in(self::TRADES)]],
            attributes: ['answers.company' => __('app.setup.company'), 'answers.trade' => __('app.setup.trade')])['answers'];
        if ($user->business === null) {
            $user->update(['business' => ['name' => $answers['company'], 'trade' => $answers['trade'], 'phone' => $user->phone]]);
        }

        return response()->json(['ok' => true]);
    }

    /** geckox.net says that a licence changed. */
    public function changed(Request $request): JsonResponse
    {
        abort_unless($this->site->sent($request), 401);
        $this->entitlements->forget((int) $request->json('user'));

        return response()->json(['ok' => true]);
    }

    /** The customer this call is about, as geckox.net knows them now. */
    private function person(Request $request): User
    {
        abort_unless($this->site->sent($request), 401);
        $data = $request->validate(['locale' => 'required|in:bn,en', 'user' => 'required|array', 'user.id' => 'required|integer', 'user.email' => 'required|string', 'user.name' => 'required|string', 'access' => 'present|nullable|array']);
        app()->setLocale($data['locale']);
        $user = $this->accounts->sync($request->input('user'));
        $this->entitlements->store($user, $request->input('access'));

        return $user;
    }
}
