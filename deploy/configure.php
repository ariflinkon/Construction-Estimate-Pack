<?php

/*
 * Writes the first .env on the server. Every secret is made here and never printed.
 * Usage: ESTIMATE_DB=name ESTIMATE_DB_USER=user ESTIMATE_DB_PASS=temporary php deploy/configure.php
 * The database password it is given works once: a new random one replaces it straight away.
 */

$target = dirname(__DIR__).'/.env';
if (file_exists($target)) {
    exit("The .env file is there already. Nothing changed.\n");
}
[$name, $user, $temporary] = [getenv('ESTIMATE_DB'), getenv('ESTIMATE_DB_USER'), getenv('ESTIMATE_DB_PASS')];
if (! $name || ! $user || ! $temporary) {
    fwrite(STDERR, "ESTIMATE_DB, ESTIMATE_DB_USER and ESTIMATE_DB_PASS are needed.\n");
    exit(1);
}

$password = 'Aa1'.bin2hex(random_bytes(20));
$options = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION];
$database = new PDO("mysql:host=127.0.0.1;dbname=$name", $user, $temporary, $options);

// Written before the password changes, so the new one can never be lost.
$values = [
    'APP_NAME' => '"Construction Estimate Pack"',
    'APP_ENV' => 'production',
    'APP_KEY' => 'base64:'.base64_encode(random_bytes(32)),
    'APP_DEBUG' => 'false',
    'APP_URL' => 'https://geckox.net',
    'ASSET_URL' => 'https://geckox.net/estimate',
    'APP_BASE_PATH' => 'estimate',
    'APP_LOCALE' => 'bn',
    'APP_FALLBACK_LOCALE' => 'en',
    'BCRYPT_ROUNDS' => '12',
    'LOG_CHANNEL' => 'daily',
    'LOG_LEVEL' => 'warning',
    'DB_CONNECTION' => 'mariadb',
    'DB_HOST' => '127.0.0.1',
    'DB_PORT' => '3306',
    'DB_DATABASE' => $name,
    'DB_USERNAME' => $user,
    'DB_PASSWORD' => $password,
    'SESSION_DRIVER' => 'database',
    'SESSION_PATH' => '/estimate',
    'SESSION_COOKIE' => 'estimate_session',
    'SESSION_SECURE_COOKIE' => 'true',
    'CACHE_STORE' => 'database',
    'QUEUE_CONNECTION' => 'database',
    'FILESYSTEM_DISK' => 'local',
    'MAIL_MAILER' => 'log',
    'SUPPORT_EMAIL' => 'support@geckox.net',
    '# The main site. The secret is ESTIMATE_TOOL_SECRET in its own .env, and both must be the same.' => null,
    'GECKOX_URL' => 'https://geckox.net',
    'GECKOX_TOOL_SECRET' => '',
];
$lines = '';
foreach ($values as $setting => $value) {
    $lines .= $value === null ? "\n$setting\n" : "$setting=$value\n";
}
umask(0077);
file_put_contents($target, $lines);

try {
    $database->exec('SET PASSWORD = PASSWORD('.$database->quote($password).')');
    new PDO("mysql:host=127.0.0.1;dbname=$name", $user, $password, $options);
} catch (PDOException $error) {
    unlink($target);
    fwrite(STDERR, 'The database password could not be changed: '.$error->getCode()."\n");
    exit(1);
}
echo "The .env file is ready, with a new database password.\n";
