<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<User> */
class UserFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'geckox_id' => fake()->unique()->numberBetween(1, 999999), 'name' => fake()->name(), 'email' => fake()->unique()->safeEmail(), 'locale' => 'bn', 'digits' => 'bn',
            'business' => ['name' => fake()->company(), 'trade' => 'contractor'], 'access_checked_at' => now(),
            'access' => ['license' => 'LIC-1', 'plan' => 'pro', 'plan_name' => 'Pro', 'trial' => false, 'status' => 'active', 'active' => true, 'ends_at' => time() + 86400 * 30,
                'entitlements' => ['max_projects' => 30, 'own_brand' => true, 'client_links' => true]],
        ];
    }

    /** @param array<string, mixed> $access */
    public function access(array $access): static
    {
        return $this->state(fn (array $all) => ['access' => array_replace_recursive($all['access'], $access)]);
    }
}
