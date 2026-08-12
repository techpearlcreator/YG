<?php
/**
 * Auth Middleware & Session Validator
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function getBearerToken() {
    $headers = null;
    if (isset($_SERVER['Authorization'])) {
        $headers = trim($_SERVER["Authorization"]);
    } else if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $headers = trim($_SERVER["HTTP_AUTHORIZATION"]);
    } elseif (function_exists('apache_request_headers')) {
        $requestHeaders = apache_request_headers();
        if (isset($requestHeaders['Authorization'])) {
            $headers = trim($requestHeaders['Authorization']);
        }
    }
    if (!empty($headers)) {
        if (preg_match('/Bearer\s(\S+)/', $headers, $matches)) {
            return $matches[1];
        }
    }
    return null;
}

function verifyAdminSession() {
    // Bearer token first: the frontend always sends one, and this works
    // regardless of whether the browser kept the PHP session cookie (cross-origin
    // fetch requests between the Vite dev server and the PHP server routinely drop it).
    $token = getBearerToken();
    if ($token) {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("
            SELECT a.id, a.username, a.name, a.email, a.role, s.token
            FROM admin_sessions s
            JOIN admin_users a ON a.id = s.admin_id
            WHERE s.token = ? AND s.expires_at > NOW()
        ");
        $stmt->execute([$token]);
        $admin = $stmt->fetch();
        if ($admin) {
            return $admin;
        }
    }

    if (isset($_SESSION['admin_user'])) {
        return $_SESSION['admin_user'];
    }

    return null;
}
