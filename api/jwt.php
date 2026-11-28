<?php
declare(strict_types=1);

const ACCESS_TOKEN_ISSUER = 'midnight-enterprises-crm';
const ACCESS_TOKEN_TTL = 3600;

function jwt_base64url_encode(string $value): string
{
    return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
}

function jwt_base64url_decode(string $value): string|false
{
    if ($value === '' || !preg_match('/^[A-Za-z0-9_-]+$/D', $value)) {
        return false;
    }

    $padded = strtr($value, '-_', '+/');
    $padding = strlen($padded) % 4;
    if ($padding !== 0) {
        $padded .= str_repeat('=', 4 - $padding);
    }

    return base64_decode($padded, true);
}

function create_access_token(int $userId, string $secret): string
{
    $issuedAt = time();
    $header = json_encode(['alg' => 'HS256', 'typ' => 'JWT']);
    $payload = json_encode([
        'iss' => ACCESS_TOKEN_ISSUER,
        'aud' => ACCESS_TOKEN_ISSUER,
        'sub' => (string) $userId,
        'iat' => $issuedAt,
        'exp' => $issuedAt + ACCESS_TOKEN_TTL,
    ]);

    if ($header === false || $payload === false) {
        throw new RuntimeException('Could not create an authentication token.');
    }

    $unsignedToken = jwt_base64url_encode($header) . '.' . jwt_base64url_encode($payload);
    $signature = hash_hmac('sha256', $unsignedToken, $secret, true);

    return $unsignedToken . '.' . jwt_base64url_encode($signature);
}

function verify_access_token(string $token, string $secret): ?int
{
    if (strlen($token) > 8192) {
        return null;
    }

    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }

    [$encodedHeader, $encodedPayload, $encodedSignature] = $parts;
    $headerJson = jwt_base64url_decode($encodedHeader);
    $payloadJson = jwt_base64url_decode($encodedPayload);
    $signature = jwt_base64url_decode($encodedSignature);
    if ($headerJson === false || $payloadJson === false || $signature === false) {
        return null;
    }

    $header = json_decode($headerJson, true);
    $claims = json_decode($payloadJson, true);
    if (!is_array($header) || !is_array($claims)
        || ($header['alg'] ?? null) !== 'HS256'
        || ($header['typ'] ?? null) !== 'JWT') {
        return null;
    }

    $unsignedToken = $encodedHeader . '.' . $encodedPayload;
    $expectedSignature = hash_hmac('sha256', $unsignedToken, $secret, true);
    if (!hash_equals($expectedSignature, $signature)) {
        return null;
    }

    $now = time();
    $subject = filter_var($claims['sub'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $issuedAt = $claims['iat'] ?? null;
    $expiresAt = $claims['exp'] ?? null;
    if (($claims['iss'] ?? null) !== ACCESS_TOKEN_ISSUER
        || ($claims['aud'] ?? null) !== ACCESS_TOKEN_ISSUER
        || $subject === false
        || !is_int($issuedAt)
        || !is_int($expiresAt)
        || $issuedAt > $now + 60
        || $expiresAt <= $now
        || $expiresAt <= $issuedAt
        || $expiresAt - $issuedAt > ACCESS_TOKEN_TTL) {
        return null;
    }

    return (int) $subject;
}
