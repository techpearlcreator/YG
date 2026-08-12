<?php
/**
 * PhonePe Payment Gateway Configuration & Helper Functions
 * Standard Checkout (PG v2) — OAuth client-credentials flow.
 * Dynamically loads settings from database `site_settings` or environment defaults.
 */

require_once __DIR__ . '/db.php';

function getPhonePeSettings() {
    static $cachedSettings = null;
    if ($cachedSettings !== null) {
        return $cachedSettings;
    }

    $defaults = [
        // Field names kept as merchant_id/salt_key/salt_index for backward
        // compatibility with existing saved settings and the admin UI —
        // they now hold the v2 client_id/client_secret/client_version values.
        'merchant_id' => getenv('PHONEPE_MERCHANT_ID') ?: 'PGTESTPAYUAT',
        'salt_key' => getenv('PHONEPE_SALT_KEY') ?: '099eb0cd-02fe-4e5b-b05d-12ab0d804533',
        'salt_index' => getenv('PHONEPE_SALT_INDEX') ?: '1',
        'env' => getenv('PHONEPE_ENV') ?: 'SANDBOX' // 'SANDBOX' or 'PRODUCTION'
    ];

    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("SELECT setting_key, setting_value FROM site_settings WHERE setting_key LIKE 'phonepe_%'");
        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

        if (!empty($rows['phonepe_merchant_id'])) $defaults['merchant_id'] = trim($rows['phonepe_merchant_id']);
        if (!empty($rows['phonepe_salt_key'])) $defaults['salt_key'] = trim($rows['phonepe_salt_key']);
        if (!empty($rows['phonepe_salt_index'])) $defaults['salt_index'] = trim($rows['phonepe_salt_index']);
        if (!empty($rows['phonepe_env'])) $defaults['env'] = strtoupper(trim($rows['phonepe_env']));
    } catch (Exception $e) {}

    $cachedSettings = $defaults;
    return $cachedSettings;
}

$phonepeConfig = getPhonePeSettings();

define('PHONEPE_CLIENT_ID', $phonepeConfig['merchant_id']);
define('PHONEPE_CLIENT_SECRET', $phonepeConfig['salt_key']);
define('PHONEPE_CLIENT_VERSION', $phonepeConfig['salt_index']);
define('PHONEPE_ENV', $phonepeConfig['env']);

// Kept as aliases so any other code still referencing the old constant names
// (e.g. for display purposes) doesn't break.
define('PHONEPE_MERCHANT_ID', PHONEPE_CLIENT_ID);

// Base Endpoints (Standard Checkout v2)
if (PHONEPE_ENV === 'PRODUCTION') {
    define('PHONEPE_AUTH_URL', 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token');
    define('PHONEPE_BASE_URL', 'https://api.phonepe.com/apis/pg');
} else {
    define('PHONEPE_AUTH_URL', 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token');
    define('PHONEPE_BASE_URL', 'https://api-preprod.phonepe.com/apis/pg-sandbox');
}

// Bundled CA certificate for outbound HTTPS calls to PhonePe. Some local PHP
// installs (WAMP/XAMPP included) don't ship a curl.cainfo path, so any
// cURL request to a real external HTTPS API fails with "SSL certificate
// problem: unable to get local issuer certificate" — this makes the check
// explicit and portable instead of depending on server-wide php.ini config.
define('PHONEPE_CA_BUNDLE', __DIR__ . '/certs/cacert.pem');

// Where the cached OAuth access token is persisted between requests. PHP's
// built-in dev server and typical Apache/mod_php setups don't reliably
// share in-memory state across requests, so a short-lived file cache is
// used instead of a static/global variable.
define('PHONEPE_TOKEN_CACHE_FILE', __DIR__ . '/certs/.phonepe_token_cache_' . md5(PHONEPE_CLIENT_ID . PHONEPE_ENV) . '.json');

/**
 * Get a valid PhonePe OAuth access token (Standard Checkout v2), caching it
 * to disk and refreshing automatically ~2 minutes before it actually expires.
 * Returns null on failure (network error, invalid credentials, etc.).
 */
function getPhonePeAccessToken() {
    if (file_exists(PHONEPE_TOKEN_CACHE_FILE)) {
        $cached = json_decode(file_get_contents(PHONEPE_TOKEN_CACHE_FILE), true);
        if (!empty($cached['access_token']) && !empty($cached['expires_at']) && $cached['expires_at'] > (time() + 120)) {
            return $cached['access_token'];
        }
    }

    $ch = curl_init(PHONEPE_AUTH_URL);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
        'client_id' => PHONEPE_CLIENT_ID,
        'client_version' => PHONEPE_CLIENT_VERSION,
        'client_secret' => PHONEPE_CLIENT_SECRET,
        'grant_type' => 'client_credentials'
    ]));
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/x-www-form-urlencoded']);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_setopt($ch, CURLOPT_CAINFO, PHONEPE_CA_BUNDLE);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if (!$response || $httpCode < 200 || $httpCode >= 300) {
        return null;
    }

    $data = json_decode($response, true);
    if (empty($data['access_token'])) {
        return null;
    }

    @file_put_contents(PHONEPE_TOKEN_CACHE_FILE, json_encode([
        'access_token' => $data['access_token'],
        'expires_at' => $data['expires_at'] ?? (time() + 3000)
    ]));

    return $data['access_token'];
}

/**
 * Server-to-server order status check (Standard Checkout v2), same call
 * phonepe_callback.php uses to verify a redirect. Returns the PhonePe
 * `state` string (e.g. 'COMPLETED', 'FAILED', 'PENDING') or null if the
 * check couldn't be performed (no reachable PhonePe, bad/sandbox creds,
 * network error) — callers must treat null as "unverified", never as
 * success.
 */
function getPhonePeOrderState($merchantTransactionId) {
    $accessToken = getPhonePeAccessToken();
    if (!$accessToken) return null;

    $statusUrl = PHONEPE_BASE_URL . '/checkout/v2/order/' . rawurlencode($merchantTransactionId) . '/status';
    $ch = curl_init($statusUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Authorization: O-Bearer ' . $accessToken
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_setopt($ch, CURLOPT_CAINFO, PHONEPE_CA_BUNDLE);

    $response = curl_exec($ch);
    curl_close($ch);
    if (!$response) return null;

    $data = json_decode($response, true);
    return $data['state'] ?? null;
}
