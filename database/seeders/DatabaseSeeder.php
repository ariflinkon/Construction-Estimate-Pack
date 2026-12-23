<?php

namespace Database\Seeders;

use App\Models\MarketRate;
use Illuminate\Database\Seeder;

/** Adds the starting prices that are missing. A price an administrator changed is never touched, so this is safe on every update. */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        foreach (MarketRate::starting() as $row) {
            MarketRate::query()->firstOrCreate(['key' => $row['key']], [
                'rate' => $row['rate'], 'source' => $row['source'] ?? null, 'url' => $row['url'] ?? null, 'checked_on' => $row['on'], 'estimated' => $row['estimated'] ?? false,
            ]);
        }
    }
}
