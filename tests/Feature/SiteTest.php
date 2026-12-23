<?php

use App\Models\User;
use Illuminate\Support\Facades\Http;

it('signs in through geckox.net and comes back to the page that was asked for', function () {
    $this->get('/projects/new?length=50')->assertRedirect('/login');
    $to = $this->get('/login')->assertRedirect()->headers->get('Location');
    expect($to)->toStartWith('https://main.test/tools/geckox-estimate/open?');
    parse_str((string) parse_url($to, PHP_URL_QUERY), $query);
    Http::fake(['main.test/api/tools/geckox-estimate/session' => Http::response(['ok' => true, 'area' => 'app', 'user' => siteUser(), 'access' => siteAccess()])]);
    $this->get('/sso?code=abc&state='.$query['state'])->assertRedirect('/projects/new?length=50');
    $this->assertAuthenticated();
    expect(User::query()->sole()->access['plan'])->toBe('pro');
    // The state works once.
    $this->get('/sso?code=abc&state='.$query['state'])->assertRedirect('/sign-in-problem');
});

it('takes a wanted page only from this app', function (string $to) {
    $this->get('/login?to='.urlencode($to));
    expect(session('url.intended'))->toBeNull();
})->with(['https://evil.test', '//evil.test', '/\\evil.test']);

it('refuses calls that geckox.net did not sign', function (string $path) {
    $data = ['locale' => 'bn', 'user' => siteUser(), 'access' => siteAccess()];
    $this->postJson($path, $data)->assertUnauthorized();
    fromSite($path, $data, secret: 'other')->assertUnauthorized();
    fromSite($path, $data, age: 120)->assertUnauthorized();
    fromSite($path, $data, direction: 'tool-to-site')->assertUnauthorized();
    expect(User::query()->count())->toBe(0);
})->with(['/site/setup', '/site/setup/save', '/site/access-changed']);

it('asks a new customer for the business once', function () {
    $person = ['locale' => 'en', 'user' => siteUser(), 'access' => siteAccess()];
    fromSite('/site/setup', $person)->assertOk()->assertJson(['ready' => false, 'fields' => [['name' => 'trade', 'type' => 'choice']]]);
    fromSite('/site/setup/save', $person + ['answers' => ['company' => '', 'trade' => 'x']])->assertUnprocessable()->assertJsonValidationErrors(['answers.company', 'answers.trade']);
    fromSite('/site/setup/save', $person + ['answers' => ['company' => 'Rahman Builders', 'trade' => 'engineer']])->assertOk();
    fromSite('/site/setup', $person)->assertExactJson(['ready' => true]);
    expect(User::query()->sole()->business)->toMatchArray(['name' => 'Rahman Builders', 'trade' => 'engineer']);
});

it('sends someone without the first answers to the setup page', function () {
    $this->actingAs(User::factory()->create(['business' => null]))->get('/projects')->assertRedirect('https://main.test/tools/geckox-estimate/start');
});

it('asks geckox.net again when a licence changed, and keeps the last answer when it is silent', function () {
    $user = User::factory()->create(['geckox_id' => 12]);
    fromSite('/site/access-changed', ['user' => 12])->assertOk();
    Http::fake(['main.test/*' => Http::sequence()->push(['ok' => true, 'exists' => true, 'admin' => false, 'access' => siteAccess(['status' => 'expired'])])->pushStatus(500)]);
    $this->actingAs($user->fresh())->get('/projects')->assertInertia(fn ($page) => $page->where('access.state', 'read_only'));
    $this->travel(5)->minutes();
    $this->get('/projects')->assertOk();
    Http::assertSentCount(2);
});

it('works under the folder it lives in, and sends safe headers', function () {
    $this->get('/quick')->assertHeader('X-Frame-Options', 'DENY')->assertHeader('Content-Security-Policy');
    $this->get('/up')->assertExactJson(['ok' => true]);
    $this->get('/nothing-here')->assertNotFound();
});
