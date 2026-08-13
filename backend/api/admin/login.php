<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$username = trim($input['username'] ?? '');
$password = trim($input['password'] ?? '');

if (empty($username) || empty($password)) {
    sendJsonResponse(false, 'Username and password are required', null, 400);
}

$pdo = getDBConnection();

$stmt = $pdo->prepare("SELECT * FROM admin_users WHERE username = ? OR email = ?");
$stmt->execute([$username, $username]);
$admin = $stmt->fetch();

if (!$admin) {
    sendJsonResponse(false, 'Invalid admin username or credentials', null, 401);
}

if (!password_verify($password, $admin['password_hash'])) {
    sendJsonResponse(false, 'Invalid admin password', null, 401);
}

if (isset($admin['is_active']) && !intval($admin['is_active'])) {
    sendJsonResponse(false, 'This admin account has been deactivated.', null, 403);
}

// Update last login timestamp
$updateStmt = $pdo->prepare("UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = ?");
$updateStmt->execute([$admin['id']]);

$token = bin2hex(random_bytes(32));

// Officers get their permission grants bundled into the login response so
// the dashboard can hide inaccessible tabs immediately, no extra round trip.
$permissions = [];
if ($admin['role'] === 'officer') {
    $permStmt = $pdo->prepare("SELECT section, can_access, own_only FROM admin_permissions WHERE admin_id = ?");
    $permStmt->execute([$admin['id']]);
    $permissions = $permStmt->fetchAll();
}

$adminSession = [
    'id' => $admin['id'],
    'username' => $admin['username'],
    'name' => $admin['name'],
    'email' => $admin['email'],
    'role' => $admin['role'],
    'permissions' => $permissions,
    'token' => $token
];

$sessionStmt = $pdo->prepare("INSERT INTO admin_sessions (token, admin_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))");
$sessionStmt->execute([$token, $admin['id']]);

$_SESSION['admin_user'] = $adminSession;

sendJsonResponse(true, 'Admin authentication successful!', $adminSession);
