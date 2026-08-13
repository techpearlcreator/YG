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

// Verifies a customer's Bearer token against customer_sessions, mirroring
// verifyAdminSession(). Returns the user row (id, name, phone, email, ...)
// or null. Only required on the new money-relevant surfaces (likes, blog
// submission, points, referral, redemption) — existing features keep
// trusting a client-sent user_id, unchanged.
function verifyCustomerSession() {
    $token = getBearerToken();
    if (!$token) {
        return null;
    }
    $pdo = getDBConnection();
    $stmt = $pdo->prepare("
        SELECT u.id, u.name, u.phone, u.email, u.role
        FROM customer_sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ? AND s.expires_at > NOW()
    ");
    $stmt->execute([$token]);
    $user = $stmt->fetch();
    return $user ?: null;
}

// Officer-role permission gate. super_admin/manager always pass — this is
// purely additive for the new 'officer' role, so existing accounts see zero
// behavior change. Call right after verifyAdminSession() in any admin
// endpoint that should be restricted; it sends a 403 and exits on denial,
// matching the existing verifyAdminSession() failure pattern.
function requireSectionAccess($admin, $section) {
    if (!$admin) {
        sendJsonResponse(false, 'Unauthorized admin access', null, 401);
    }
    if ($admin['role'] !== 'officer') {
        return true;
    }
    $pdo = getDBConnection();
    $stmt = $pdo->prepare("SELECT can_access FROM admin_permissions WHERE admin_id = ? AND section = ?");
    $stmt->execute([$admin['id'], $section]);
    $row = $stmt->fetch();
    if (!$row || !intval($row['can_access'])) {
        sendJsonResponse(false, "You don't have access to this section.", null, 403);
    }
    return true;
}

// Whether the given officer is restricted to only rows they created for this
// section. Always false for super_admin/manager (they see everything).
function isOwnOnlyRestricted($admin, $section) {
    if (!$admin || $admin['role'] !== 'officer') {
        return false;
    }
    $pdo = getDBConnection();
    $stmt = $pdo->prepare("SELECT own_only FROM admin_permissions WHERE admin_id = ? AND section = ?");
    $stmt->execute([$admin['id'], $section]);
    $row = $stmt->fetch();
    return $row ? (bool)intval($row['own_only']) : false;
}
