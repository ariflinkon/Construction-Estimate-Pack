<?php

namespace App\Modules\Site;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Throwable;

/** Keeps what a customer bought on the main site in step here. */
final class Entitlements
{
    /** Minutes an answer is trusted. Someone without a running plan may be back from paying, so that is asked sooner. */
    private const RUNNING = 15;

    private const NOT_RUNNING = 1;

    public function __construct(private MainSite $site) {}

    /** Asks again when the last answer is old. The last answer stays when the main site is silent. */
    public function refresh(User $user): void
    {
        $minutes = $user->canWrite() ? self::RUNNING : self::NOT_RUNNING;
        if (! $this->site->ready() || $user->access_checked_at?->gt(now()->subMinutes($minutes))) {
            return;
        }
        // One question at a time, and a pause after a silent one, so pages stay quick.
        if (! Cache::add("access-question:{$user->id}", true, 60)) {
            return;
        }
        try {
            $answer = $this->site->access($user->geckox_id);
        } catch (Throwable $error) {
            logger()->warning('Access was not refreshed: '.$error->getMessage());

            return;
        }
        $user->forceFill(['is_admin' => (bool) $answer['admin']]);
        $this->store($user, $answer['access']);
    }

    /** @param array<string, mixed>|null $access */
    public function store(User $user, ?array $access): void
    {
        $user->forceFill(['access' => $access, 'access_checked_at' => now()])->save();
    }

    /** The main site says that a licence changed. The next page asks what it is now. */
    public function forget(int $geckoxId): void
    {
        $user = User::query()->where('geckox_id', $geckoxId)->first();
        if ($user !== null) {
            $user->forceFill(['access_checked_at' => null])->save();
            Cache::forget("access-question:{$user->id}");
        }
    }
}
