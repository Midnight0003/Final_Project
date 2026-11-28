<?php
declare(strict_types=1);

const DB_HOST = '127.0.0.1';
const DB_NAME = 'midnight_enterprises_crm';
const DB_USER = 'root';
const DB_PASSWORD = '';

function jwt_signing_secret(): string
{
    // Keep this secret in the PHP process environment, never in the application source.
    $secret = getenv('CRM_JWT_SECRET');
    if (!is_string($secret) || strlen($secret) < 32) {
        throw new RuntimeException('CRM_JWT_SECRET must be configured with at least 32 characters.');
    }

    return $secret;
}

function database(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    $pdo = new PDO($dsn, DB_USER, DB_PASSWORD, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}
