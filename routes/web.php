<?php

use App\Http\Controllers\BrandController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\PublicController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\SignInController;
use App\Http\Controllers\SiteSetupController;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Support\Facades\Route;

Route::get('/', [PublicController::class, 'home'])->name('home');
Route::get('quick', [PublicController::class, 'quick'])->name('quick');
Route::get('q/{token}', [PublicController::class, 'shared'])->where('token', '[A-Za-z0-9]{32}')->middleware('throttle:60,1,shared')->name('shared');
Route::post('language', [PublicController::class, 'language'])->name('language');
Route::get('app.webmanifest', [PublicController::class, 'manifest'])->name('manifest');
Route::get('up', [PublicController::class, 'health'])->name('health');

Route::get('login', [SignInController::class, 'start'])->middleware('throttle:30,1,login')->name('login');
Route::get('sso', [SignInController::class, 'finish'])->middleware('throttle:30,1,sign-in.finish')->name('sign-in.finish');
Route::get('sign-in-problem', [SignInController::class, 'showProblem'])->name('sign-in.problem');
Route::post('logout', [SignInController::class, 'signOut'])->name('logout');

// geckox.net calls these. Each call is signed.
Route::withoutMiddleware(HandleInertiaRequests::class)->middleware('throttle:600,1,site')->group(function (): void {
    Route::post('site/setup', [SiteSetupController::class, 'show'])->name('site.setup');
    Route::post('site/setup/save', [SiteSetupController::class, 'store'])->name('site.setup.save');
    Route::post('site/access-changed', [SiteSetupController::class, 'changed'])->name('site.access-changed');
});

// The sign and the pictures of the software, for everybody and without a session (App\Support\Brand).
Route::withoutMiddleware('web')->group(function (): void {
    Route::get('brand/{file}', [BrandController::class, 'picture'])->where('file', '[a-f0-9]{40}\.(png|svg)')->name('brand.picture');
    Route::get('brand-mark/{main}-{accent}.svg', [BrandController::class, 'mark'])->where(['main' => '[a-fA-F0-9]{6}', 'accent' => '[a-fA-F0-9]{6}'])->name('brand.mark');
});
// What an administrator of geckox.net chooses on the Branding page. Each call is signed.
Route::withoutMiddleware(HandleInertiaRequests::class)->middleware('throttle:300,1,site.brand')->controller(BrandController::class)->prefix('site')->group(function (): void {
    Route::post('face', 'face')->name('site.face');
    Route::post('admin/branding', 'show')->name('site.branding');
    Route::post('admin/branding/save', 'save')->name('site.branding.save');
    Route::post('admin/branding/back', 'back')->name('site.branding.back');
});

Route::middleware(['auth', 'customer'])->group(function (): void {
    Route::get('projects', [ProjectController::class, 'index'])->name('projects.index');
    Route::get('projects/new', [ProjectController::class, 'create'])->name('projects.create');
    Route::post('projects', [ProjectController::class, 'store'])->middleware('throttle:60,1,projects.store')->name('projects.store');
    Route::whereNumber(['project', 'share'])->group(function (): void {
        Route::get('projects/{project}', [ProjectController::class, 'show'])->name('projects.show');
        Route::put('projects/{project}', [ProjectController::class, 'update'])->middleware('throttle:240,1,projects.update')->name('projects.update');
        Route::delete('projects/{project}', [ProjectController::class, 'destroy'])->name('projects.destroy');
        Route::get('projects/{project}/report', [ProjectController::class, 'report'])->name('projects.report');
        Route::post('projects/{project}/copy', [ProjectController::class, 'copy'])->middleware('throttle:60,1,projects.copy')->name('projects.copy');
        Route::post('projects/{project}/links', [ProjectController::class, 'share'])->middleware('throttle:30,1,projects.share')->name('projects.share');
        Route::delete('projects/{project}/links/{share}', [ProjectController::class, 'unshare'])->name('projects.unshare');
    });
    Route::get('rates', [SettingsController::class, 'rates'])->name('rates');
    Route::put('rates', [SettingsController::class, 'saveRates'])->name('rates.save');
    Route::get('settings', [SettingsController::class, 'business'])->name('settings');
    Route::put('settings', [SettingsController::class, 'saveBusiness'])->name('settings.save');
    Route::get('admin/rates', [SettingsController::class, 'admin'])->name('admin.rates');
    Route::put('admin/rates', [SettingsController::class, 'publish'])->name('admin.rates.save');
});
