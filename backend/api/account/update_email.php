<?php
/**
 * Lets a logged-in customer set/update the email on their account — used
 * specifically so admin has a way to reach a top referrer with a manual
 * bonus gift/coupon when they don't already have one on file (phone-only
 * signup is otherwise allowed everywhere else in this app).
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$user = verifyCustomerSession();
if (!$user) {
    sendJsonResponse(false, 'Please log in to update your email.', null, 401);
}

$input = getJsonInput();
$email = trim($input['email'] ?? '');

if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJsonResponse(false, 'Please enter a valid email address.', null, 400);
}

$pdo = getDBConnection();

$dupStmt = $pdo->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
$dupStmt->execute([$email, $user['id']]);
if ($dupStmt->fetch()) {
    sendJsonResponse(false, 'That email is already used by another account.', null, 409);
}

$pdo->prepare("UPDATE users SET email = ? WHERE id = ?")->execute([$email, $user['id']]);

sendJsonResponse(true, 'Email updated successfully!', ['email' => $email]);
