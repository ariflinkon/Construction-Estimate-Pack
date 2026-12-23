<?php

namespace App\Modules\Site;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** The local copy of a main site account. Its id there never changes; the name and email may. */
final class Accounts
{
    /** @param array<string, mixed> $account */
    public function sync(array $account): User
    {
        return DB::transaction(function () use ($account): User {
            $email = Str::lower((string) $account['email']);
            $user = User::query()->where('geckox_id', $account['id'])->first();
            // The main site gave this email to another account since, so the old copy lets it go.
            User::query()->where('email', $email)->where('id', '!=', $user->id ?? 0)->get()
                ->each(fn (User $other) => $other->forceFill(['email' => 'moved-'.$other->id.'@invalid.invalid'])->save());
            $locale = ($account['locale'] ?? 'bn') === 'en' ? 'en' : 'bn';
            $user ??= new User(['locale' => $locale, 'digits' => $locale]);
            $user->forceFill([
                'geckox_id' => $account['id'], 'name' => mb_substr((string) $account['name'], 0, 250), 'email' => $email,
                'phone' => ($account['phone'] ?? null) === null ? null : mb_substr((string) $account['phone'], 0, 20),
                'is_admin' => (bool) ($account['admin'] ?? false),
            ])->save();

            return $user;
        });
    }
}
