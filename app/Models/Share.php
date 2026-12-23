<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** A copy of a quotation as it was sent. Later changes to the estimate do not reach it. */
#[Fillable(['token', 'quote', 'total', 'opened_at'])]
class Share extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['quote' => 'array', 'total' => 'float', 'opened_at' => 'datetime'];
    }
}
