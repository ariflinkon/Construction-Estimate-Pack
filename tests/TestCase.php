<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Http;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        // No test may reach geckox.net.
        Http::preventStrayRequests();
        config(['estimate.site.secret' => 'shared-secret', 'estimate.site.url' => 'https://main.test']);
    }
}
