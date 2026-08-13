<?php
/**
 * Lets a logged-in admin/officer change their own password — requires
 * their current password to be re-entered (not just a valid session token)
 * so a stolen/left-open session alone can't be used to lock out the real
 * owner by silently changing it.
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}

$input = getJsonInput();
$currentPassword = trim($input['current_password'] ?? '');
$newPassword = trim($input['new_password'] ?? '');

if (empty($currentPassword) || empty($newPassword)) {
    sendJsonResponse(false, 'Current password and new password are both required.', null, 400);
}
if (strlen($newPassword) < 8) {
    sendJsonResponse(false, 'New password must be at least 8 characters.', null, 400);
}

$pdo = getDBConnection();

$stmt = $pdo->prepare("SELECT password_hash FROM admin_users WHERE id = ?");
$stmt->execute([$admin['id']]);
$row = $stmt->fetch();

if (!$row || !password_verify($currentPassword, $row['password_hash'])) {
    sendJsonResponse(false, 'Current password is incorrect.', null, 401);
}

$newHash = password_hash($newPassword, PASSWORD_BCRYPT);
$pdo->prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?")->execute([$newHash, $admin['id']]);

// Invalidate every other active session for this account (any other
// browser/device currently logged in) so a changed password actually
// forces re-authentication everywhere, not just here. The session making
// this request is deliberately left alone — no need to log the admin out
// of the account they're actively using right after they just proved they
// know both the old and new password.
$currentToken = getBearerToken();
$pdo->prepare("DELETE FROM admin_sessions WHERE admin_id = ? AND token != ?")->execute([$admin['id'], $currentToken]);

sendJsonResponse(true, 'Password changed successfully!');
