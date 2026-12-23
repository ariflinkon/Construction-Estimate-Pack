<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

/** A geckox.net account that has opened this tool. There is no password here. */
#[Fillable(['name', 'email', 'phone', 'locale', 'digits', 'business', 'rates'])]
#[Hidden(['remember_token', 'access'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['access' => 'array', 'access_checked_at' => 'datetime', 'is_admin' => 'boolean', 'business' => 'array', 'rates' => 'array'];
    }

    /** @return HasMany<Project, $this> */
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }

    /** `status` is active or grace while the package runs. Everything saved stays readable after it ends. */
    public function canWrite(): bool
    {
        return in_array($this->access['status'] ?? null, ['active', 'grace'], true);
    }

    /** What the package allows. A missing key means not allowed; null means without a limit. */
    public function may(string $key): bool
    {
        return $this->canWrite() && ($this->access['entitlements'][$key] ?? false) === true;
    }

    public function roomForProject(): bool
    {
        $entitlements = $this->access['entitlements'] ?? [];
        if (! $this->canWrite() || ! array_key_exists('max_projects', $entitlements)) {
            return false;
        }

        return $entitlements['max_projects'] === null || $this->projects()->count() < (int) $entitlements['max_projects'];
    }

    /** @return array<string, mixed> */
    public function accessSummary(): array
    {
        $access = $this->access ?? [];

        return [
            'state' => ! $this->canWrite() ? 'read_only' : ($access['status'] === 'grace' ? 'grace' : (($access['trial'] ?? false) ? 'trial' : 'active')),
            'plan' => $access['plan_name'] ?? null, 'ends_at' => isset($access['ends_at']) ? date(DATE_ATOM, (int) $access['ends_at']) : null,
            'max_projects' => $access['entitlements']['max_projects'] ?? null, 'room' => $this->roomForProject(),
            'own_brand' => $this->may('own_brand'), 'client_links' => $this->may('client_links'),
        ];
    }
}
