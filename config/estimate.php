<?php

return [
    // The app lives under this path of the domain, such as "estimate" for geckox.net/estimate. Empty means the root.
    'base_path' => trim((string) env('APP_BASE_PATH', ''), '/'),

    // geckox.net holds the account, the packages and the payments. The secret is ESTIMATE_TOOL_SECRET there.
    'site' => ['url' => env('GECKOX_URL', 'https://geckox.net'), 'tool' => 'geckox-estimate', 'secret' => env('GECKOX_TOOL_SECRET')],
    // The product page there. It must not have the name of the folder this app is served from.
    'product_page' => 'construction-estimate',
    // Where an administrator changes the price of the packages there (Products, then Plans & pricing).
    'package_prices_page' => env('GECKOX_ADMIN_PATH', 'panel').'/products',

    'support_email' => env('SUPPORT_EMAIL', 'support@geckox.net'),

    // Largest saved estimate, in bytes of JSON.
    'max_project_bytes' => 1_500_000,
];
