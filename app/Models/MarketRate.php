<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** A price GeckoX publishes for everyone, with where it came from and when it was checked. */
#[Fillable(['key', 'rate', 'source', 'url', 'checked_on', 'estimated'])]
class MarketRate extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['rate' => 'float', 'checked_on' => 'date:Y-m-d', 'estimated' => 'boolean'];
    }

    /** @return array<string, array{rate: float, source: ?string, url: ?string, on: string, estimated: bool}> */
    public static function list(): array
    {
        return self::query()->get()->mapWithKeys(fn (self $row): array => [$row->key => [
            'rate' => $row->rate, 'source' => $row->source, 'url' => $row->url, 'on' => $row->checked_on->format('Y-m-d'), 'estimated' => $row->estimated,
        ]])->all();
    }

    /** @return list<string> every price the tool knows */
    public static function keys(): array
    {
        return array_column(self::starting(), 'key');
    }

    /** @return list<array<string, mixed>> */
    public static function starting(): array
    {
        return json_decode((string) file_get_contents(resource_path('data/rates.json')), true, flags: JSON_THROW_ON_ERROR);
    }
}
