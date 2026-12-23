<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

pest()->extend(TestCase::class)->use(RefreshDatabase::class)->in('Feature');

/** @return array<string, mixed> */
function estimateFields(array $changes = []): array
{
    return $changes + ['name' => 'রহিম সাহেবের বাড়ি', 'client' => 'Rahim', 'place' => 'Savar', 'total' => 1500000.5, 'area' => 1200, 'data' => [
        'items' => [['id' => 'a', 'kind' => 'concrete', 'title' => 'Slab', 'lines' => [['id' => 'l', 'label' => '', 'n' => 1, 'l' => 40, 'w' => 30, 'h' => 0.417]]]],
        'rates' => ['cement' => ['rate' => 540, 'on' => '2026-12-06', 'from' => 'market']], 'settings' => ['profit' => 10],
    ]];
}

/** @return array<string, mixed> */
function siteAccess(array $access = []): array
{
    return $access + ['license' => 'LIC-1', 'plan' => 'pro', 'plan_name' => 'Pro', 'trial' => true, 'status' => 'active', 'active' => true, 'ends_at' => time() + 7 * 86400,
        'entitlements' => ['max_projects' => 30, 'own_brand' => true, 'client_links' => true]];
}

/** @return array<string, mixed> */
function siteUser(array $user = []): array
{
    return $user + ['id' => 12, 'name' => 'Test Person', 'email' => 'person@example.com', 'phone' => '01700000000', 'locale' => 'bn', 'admin' => false];
}

/** A call signed by geckox.net. */
function fromSite(string $path, array $data, string $secret = 'shared-secret', int $age = 0, string $direction = 'site-to-tool'): TestResponse
{
    $body = json_encode((object) $data);
    $time = (string) (time() - $age);

    return test()->call('POST', $path, [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json', 'HTTP_X_GX_TIMESTAMP' => $time,
        'HTTP_X_GX_SIGNATURE' => hash_hmac('sha256', "$direction\n$path\n$time\n".hash('sha256', $body), $secret)], $body);
}
