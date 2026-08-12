<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$name = trim($input['name'] ?? '');
$phone = trim($input['phone'] ?? '');
$email = trim($input['email'] ?? '');
$password = trim($input['password'] ?? '');
$address = trim($input['address'] ?? '');

if (empty($name) || empty($phone)) {
    sendJsonResponse(false, 'Name and phone number are required', null, 400);
}

$pdo = getDBConnection();

// Check if phone or email already exists
$stmt = $pdo->prepare("SELECT id FROM users WHERE phone = ? OR (email IS NOT NULL AND email = ? AND email != '')");
$stmt->execute([$phone, $email]);
if ($stmt->fetch()) {
    sendJsonResponse(false, 'User with this phone number or email already exists.', null, 409);
}

$passwordHash = !empty($password) ? password_hash($password, PASSWORD_BCRYPT) : null;

$stmt = $pdo->prepare("INSERT INTO users (name, email, phone, password_hash, address, role) VALUES (?, ?, ?, ?, ?, 'customer')");
$success = $stmt->execute([$name, $email ?: null, $phone, $passwordHash, $address]);

if ($success) {
    $userId = $pdo->lastInsertId();
    $userData = [
        'id' => $userId,
        'name' => $name,
        'phone' => $phone,
        'email' => $email,
        'address' => $address,
        'role' => 'customer'
    ];
    sendJsonResponse(true, 'Account created successfully!', $userData, 201);
} else {
    sendJsonResponse(false, 'Failed to create account. Please try again.', null, 500);
}
