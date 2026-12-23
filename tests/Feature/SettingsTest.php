<?php

use App\Models\MarketRate;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Arr;

beforeEach(fn () => $this->seed());

it('opens the free calculator for anyone', fn () => $this->get('/quick')->assertOk()->assertInertia(fn ($page) => $page->component('quick')->has('market', count(MarketRate::keys()))));

it('keeps a customer\'s own prices', function () {
    $user = User::factory()->create();
    $rates = ['cement' => ['rate' => 555.5, 'on' => '2026-12-20', 'from' => 'own']];
    $this->actingAs($user)->put('/rates', ['rates' => $rates])->assertSessionHasNoErrors();
    expect($user->fresh()->rates)->toEqual($rates);
    $this->put('/rates', ['rates' => ['gold' => $rates['cement']]])->assertSessionHasErrors('rates');
    $this->put('/rates', ['rates' => ['cement' => ['rate' => -1] + $rates['cement']]])->assertSessionHasErrors('rates.cement.rate');
});

it('keeps the business, with a picture and nothing else as the logo', function () {
    $user = User::factory()->create();
    $business = ['name' => 'Rahman Builders', 'trade' => 'contractor', 'logo' => 'data:image/png;base64,iVBORw0KGgo='];
    $this->actingAs($user)->put('/settings', $business)->assertSessionHasNoErrors();
    expect($user->fresh()->business['name'])->toBe('Rahman Builders');
    $this->put('/settings', ['logo' => 'data:image/svg+xml;base64,AAAA'] + $business)->assertSessionHasErrors('logo');
    $this->put('/settings', ['logo' => 'https://example.com/a.png'] + $business)->assertSessionHasErrors('logo');
});

it('lets only an administrator publish market prices', function () {
    $row = ['rate' => 600, 'source' => 'Shop', 'url' => null, 'on' => now()->format('Y-m-d'), 'estimated' => false];
    $this->actingAs(User::factory()->create())->get('/admin/rates')->assertForbidden();
    $this->put('/admin/rates', ['rates' => ['cement' => $row]])->assertForbidden();
    $this->actingAs(User::factory()->create(['is_admin' => true]))->put('/admin/rates', ['rates' => ['cement' => $row]])->assertSessionHasNoErrors();
    expect(MarketRate::list()['cement']['rate'])->toBe(600.0);
    // An update of the app must not bring the starting price back.
    $this->seed(DatabaseSeeder::class);
    expect(MarketRate::list()['cement']['rate'])->toBe(600.0);
    $this->put('/admin/rates', ['rates' => ['cement' => ['url' => 'javascript:alert(1)'] + $row]])->assertSessionHasErrors('rates.cement.url');
});

it('changes the language', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->post('/language', ['locale' => 'en']);
    expect($user->fresh()->only(['locale', 'digits']))->toBe(['locale' => 'en', 'digits' => 'en']);
});

it('has the same texts in both languages', function () {
    expect(array_keys(Arr::dot(require lang_path('bn/app.php'))))->toBe(array_keys(Arr::dot(require lang_path('en/app.php'))));
});
