<?php

use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

Artisan::command('app:status', function (): void {
    $this->table(['', ''], [
        ['Site', config('app.url').'/'.config('estimate.base_path').' ('.app()->environment().', debug '.(config('app.debug') ? 'ON' : 'off').')'],
        ['PHP, database', PHP_VERSION.', '.DB::connection()->getServerVersion()],
        ['Customers, estimates', User::query()->count().', '.Project::query()->count()],
        ['geckox.net', config('estimate.site.url').', secret '.(filled(config('estimate.site.secret')) ? 'set' : 'MISSING: nobody can sign in')],
    ]);
})->purpose('One look at how the live app is doing');
