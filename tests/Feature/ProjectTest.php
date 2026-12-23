<?php

use App\Models\Project;
use App\Models\User;

beforeEach(fn () => $this->seed());

it('keeps an estimate and gives it back as it was', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->post('/projects', estimateFields())->assertRedirect();
    $project = $user->projects()->sole();
    $this->get("/projects/$project->id")->assertOk()->assertInertia(fn ($page) => $page->component('projects/show')
        ->where('project.data', estimateFields()['data'])->where('project.revision', $project->revision)->has('market.cement'));
    $this->get('/projects')->assertInertia(fn ($page) => $page->component('projects/index')->has('projects', 1)->missing('projects.0.data'));
    $this->get("/projects/$project->id/report?type=boq")->assertInertia(fn ($page) => $page->component('projects/report'));
});

it('saves changes, and refuses one made on an old copy', function () {
    $user = User::factory()->create();
    $project = $user->projects()->create(estimateFields());
    $revision = $project->fresh()->revision;
    $this->actingAs($user)->putJson("/projects/$project->id", ['revision' => $revision] + estimateFields(['name' => 'New name']))->assertOk()->assertJson(['revision' => $revision + 1]);
    $this->putJson("/projects/$project->id", ['revision' => $revision] + estimateFields(['name' => 'Old tab']))->assertConflict();
    expect($project->fresh()->name)->toBe('New name');
});

it('shows nobody an estimate of somebody else', function (string $method, string $path) {
    $project = User::factory()->create()->projects()->create(estimateFields());
    $share = $project->shares()->create(['token' => str_repeat('a', 32), 'quote' => ['title' => 'x'], 'total' => 1]);
    $path = strtr($path, ['{project}' => $project->id, '{share}' => $share->id]);
    $this->actingAs(User::factory()->create())->json($method, $path, ['revision' => 1, 'quote' => ['title' => 'x', 'sections' => [[]], 'total' => 1]] + estimateFields())->assertNotFound();
    expect(Project::query()->count())->toBe(1)->and($project->shares()->count())->toBe(1);
})->with([
    ['GET', '/projects/{project}'], ['GET', '/projects/{project}/report'], ['PUT', '/projects/{project}'], ['DELETE', '/projects/{project}'],
    ['POST', '/projects/{project}/copy'], ['POST', '/projects/{project}/links'], ['DELETE', '/projects/{project}/links/{share}'],
]);

it('stops at the number of estimates the package allows', function () {
    $user = User::factory()->access(['entitlements' => ['max_projects' => 1]])->create();
    $project = $user->projects()->create(estimateFields());
    $this->actingAs($user)->post('/projects', estimateFields())->assertSessionHasErrors('name');
    $this->post("/projects/$project->id/copy")->assertSessionHasErrors('name');
    $free = User::factory()->access(['entitlements' => ['max_projects' => null]])->create();
    $this->actingAs($free)->post('/projects', estimateFields())->assertSessionHasNoErrors();
});

it('keeps everything readable after the package ends, and lets nothing change', function () {
    $user = User::factory()->access(['status' => 'expired'])->create();
    $project = $user->projects()->create(estimateFields());
    $this->actingAs($user)->get("/projects/$project->id")->assertOk()->assertInertia(fn ($page) => $page->where('access.state', 'read_only'));
    $this->get("/projects/$project->id/report")->assertOk();
    $this->putJson("/projects/$project->id", ['revision' => 1] + estimateFields())->assertForbidden();
    $this->post('/projects', estimateFields())->assertForbidden();
    $this->post("/projects/$project->id/links", ['quote' => []])->assertForbidden();
    $this->put('/settings', ['name' => 'x', 'trade' => 'owner'])->assertForbidden();
});

it('refuses an estimate that is too large or not one', function () {
    $this->actingAs(User::factory()->create())->post('/projects', ['data' => 'x'] + estimateFields())->assertSessionHasErrors('data');
    config(['estimate.max_project_bytes' => 100]);
    $this->post('/projects', estimateFields())->assertSessionHasErrors('data');
});

it('copies and deletes', function () {
    $user = User::factory()->create();
    $project = $user->projects()->create(estimateFields());
    $this->actingAs($user)->post("/projects/$project->id/copy")->assertRedirect();
    expect($user->projects()->count())->toBe(2);
    $this->delete("/projects/$project->id")->assertRedirect('/projects');
    expect($user->projects()->sole()->data)->toBe(estimateFields()['data']);
});

it('gives a client a link that opens without an account and can be closed', function () {
    $user = User::factory()->create();
    $project = $user->projects()->create(estimateFields());
    $quote = ['title' => 'House', 'sections' => [['key' => 'structure', 'rows' => [], 'amount' => 5]], 'total' => 5, 'client' => 'Rahim'];
    $this->actingAs($user)->post("/projects/$project->id/links", ['quote' => $quote])->assertSessionHasNoErrors();
    $share = $project->shares()->sole();
    auth()->logout();
    $this->get("/q/$share->token")->assertOk()->assertInertia(fn ($page) => $page->component('shared')->where('quote.client', 'Rahim')->missing('project'));
    expect($share->fresh()->opened_at)->not->toBeNull();
    $this->actingAs($user)->delete("/projects/$project->id/links/$share->id");
    $this->get("/q/$share->token")->assertNotFound();
});

it('keeps client links for the packages that have them', function () {
    $user = User::factory()->access(['entitlements' => ['client_links' => false]])->create();
    $project = $user->projects()->create(estimateFields());
    $this->actingAs($user)->post("/projects/$project->id/links", ['quote' => ['title' => 'x', 'sections' => [[]], 'total' => 1]])->assertForbidden();
});

it('needs a sign-in', fn (string $path) => $this->get($path)->assertRedirect('/login'))->with(['/projects', '/projects/new', '/rates', '/settings', '/admin/rates']);
