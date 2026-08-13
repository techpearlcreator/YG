<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

// Issues a customer session token — required for the money-relevant surfaces
// (likes, blog submission, points, referral, redemption) that shouldn't
// trust a client-sent user_id the way older features (reviews, orders) do.
function issueCustomerToken($pdo, $userId) {
    $token = bin2hex(random_bytes(32));
    $stmt = $pdo->prepare("INSERT INTO customer_sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))");
    $stmt->execute([$token, $userId]);
    return $token;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$rawPhoneOrEmail = trim($input['phone'] ?? $input['email'] ?? '');
// Only normalize as a phone number if it doesn't look like an email —
// normalizePhone() would otherwise strip an email down to just its digits.
$phoneOrEmail = strpos($rawPhoneOrEmail, '@') !== false ? $rawPhoneOrEmail : normalizePhone($rawPhoneOrEmail);
$password = trim($input['password'] ?? '');
$isGuest = !empty($input['is_guest']);

$pdo = getDBConnection();

if ($isGuest) {
    // Guest Instant Auth
    $name = trim($input['name'] ?? 'Guest Customer');
    $phone = normalizePhone($input['phone'] ?? '9999999999');
    $address = trim($input['address'] ?? '');

    $stmt = $pdo->prepare("INSERT INTO users (name, phone, address, role) VALUES (?, ?, ?, 'guest')");
    $stmt->execute([$name, $phone, $address]);
    $userId = $pdo->lastInsertId();

    $guestUser = [
        'id' => $userId,
        'name' => $name,
        'phone' => $phone,
        'address' => $address,
        'role' => 'guest',
        'token' => issueCustomerToken($pdo, $userId)
    ];
    sendJsonResponse(true, 'Proceeding as Guest', $guestUser);
}

if (empty($phoneOrEmail)) {
    sendJsonResponse(false, 'Mobile number or email is required', null, 400);
}

$stmt = $pdo->prepare("SELECT * FROM users WHERE phone = ? OR email = ?");
$stmt->execute([$phoneOrEmail, $phoneOrEmail]);
$user = $stmt->fetch();

if (!$user) {
    sendJsonResponse(false, 'Account not found. Please sign up.', null, 440);
}

if ($user['status'] === 'suspended') {
    sendJsonResponse(false, 'This account has been suspended. Please contact support.', null, 403);
}

// An empty password_hash means this account was created without ever
// setting a password (e.g. an admin manually added the customer record
// from an offline order) — it must never be treated as "no password
// required," or anyone who knows the phone number could log in as them
// with any input at all. register.php lets an account in this state be
// claimed with a real password instead.
if (empty($user['password_hash'])) {
    sendJsonResponse(false, 'This account doesn\'t have a password set yet. Please sign up with this phone number to set one.', null, 401);
}
if (empty($password) || !password_verify($password, $user['password_hash'])) {
    sendJsonResponse(false, 'Invalid password. Please check your credentials.', null, 401);
}

$userData = [
    'id' => $user['id'],
    'name' => $user['name'],
    'phone' => $user['phone'],
    'email' => $user['email'],
    'address' => $user['address'],
    'city' => $user['city'],
    'state' => $user['state'],
    'pincode' => $user['pincode'],
    'role' => $user['role'],
    'token' => issueCustomerToken($pdo, $user['id'])
];

sendJsonResponse(true, 'Login successful!', $userData);
