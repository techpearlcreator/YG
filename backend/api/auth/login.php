<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$phoneOrEmail = trim($input['phone'] ?? $input['email'] ?? '');
$password = trim($input['password'] ?? '');
$isGuest = !empty($input['is_guest']);

$pdo = getDBConnection();

if ($isGuest) {
    // Guest Instant Auth
    $name = trim($input['name'] ?? 'Guest Customer');
    $phone = trim($input['phone'] ?? '9999999999');
    $address = trim($input['address'] ?? '');

    $stmt = $pdo->prepare("INSERT INTO users (name, phone, address, role) VALUES (?, ?, ?, 'guest')");
    $stmt->execute([$name, $phone, $address]);
    $userId = $pdo->lastInsertId();

    $guestUser = [
        'id' => $userId,
        'name' => $name,
        'phone' => $phone,
        'address' => $address,
        'role' => 'guest'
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

if (!empty($user['password_hash']) && !empty($password)) {
    if (!password_verify($password, $user['password_hash'])) {
        sendJsonResponse(false, 'Invalid password. Please check your credentials.', null, 401);
    }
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
    'role' => $user['role']
];

sendJsonResponse(true, 'Login successful!', $userData);
