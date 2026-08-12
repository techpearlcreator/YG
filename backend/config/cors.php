<?php
/**
 * Global CORS & HTTP Header Configuration
 *
 * Reflecting whatever Origin a request claims (with credentials enabled,
 * which admin auth needs for its session-cookie fallback) let any site on
 * the internet issue a `credentials: 'include'` request and have the
 * browser attach a logged-in admin's session cookie — the server would
 * happily allow it. Only origins this site actually runs on are trusted.
 */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

$isAllowedOrigin = $origin !== '' && (
    // Local dev: Vite's dev server, the PHP built-in server, and the WAMP
    // alias all run on localhost/127.0.0.1 under varying ports.
    preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#i', $origin) ||
    // Production domain (with or without the www subdomain).
    preg_match('#^https?://(www\.)?yghing\.com$#i', $origin)
);

if ($isAllowedOrigin) {
    header("Access-Control-Allow-Origin: {$origin}");
    header("Access-Control-Allow-Credentials: true");
}
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS requests immediately
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}
