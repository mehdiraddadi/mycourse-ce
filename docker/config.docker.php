<?php
// Configuration de l'API dans Docker : tout vient des variables d'environnement (fichier .env).
$env = fn(string $k, $d = '') => ($v = getenv($k)) === false || $v === '' ? $d : $v;
return [
    'db_host' => $env('DB_HOST', 'db'),
    'db_port' => (int) $env('DB_PORT', 3306),
    'db_name' => $env('DB_NAME', 'pe'),
    'db_user' => $env('DB_USER', 'pe'),
    'db_pass' => $env('DB_PASSWORD'),
    'anthropic_api_key' => $env('ANTHROPIC_API_KEY'),
    'signup_open' => filter_var($env('SIGNUP_OPEN', 'true'), FILTER_VALIDATE_BOOLEAN),
    'admin_password' => $env('ADMIN_PASSWORD'),
    'smtp_host' => $env('SMTP_HOST'),
    'smtp_port' => (int) $env('SMTP_PORT', 587),
    'smtp_user' => $env('SMTP_USER'),
    'smtp_pass' => $env('SMTP_PASSWORD'),
    'mail_from' => $env('MAIL_FROM', $env('SMTP_USER')),
];
