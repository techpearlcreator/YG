<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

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
$name = trim($input['name'] ?? '');
// Normalized to a bare 10-digit form so a later login lookup (also
// normalized) always matches regardless of how the number was typed here.
$phone = normalizePhone($input['phone'] ?? '');
$email = trim($input['email'] ?? '');
$password = trim($input['password'] ?? '');
$address = trim($input['address'] ?? '');
$referralCode = trim($input['referral_code'] ?? '');

if (empty($name) || empty($phone)) {
    sendJsonResponse(false, 'Name and phone number are required', null, 400);
}

$pdo = getDBConnection();

// Check if phone or email already exists
$stmt = $pdo->prepare("SELECT id, password_hash FROM users WHERE phone = ? OR (email IS NOT NULL AND email = ? AND email != '')");
$stmt->execute([$phone, $email]);
$existing = $stmt->fetch();

$passwordHash = !empty($password) ? password_hash($password, PASSWORD_BCRYPT) : null;

if ($existing) {
    // A record with no password yet (e.g. an admin manually added this
    // customer from an offline order) has no account to "already exist" —
    // sign-up claims it by setting a real password, rather than leaving it
    // permanently unreachable (register always rejecting) while also being
    // impersonable by anyone who knew the phone number (login always
    // accepting) — see login.php.
    if (!empty($existing['password_hash'])) {
        sendJsonResponse(false, 'User with this phone number or email already exists.', null, 409);
    }

    $stmt = $pdo->prepare("UPDATE users SET name = ?, email = ?, password_hash = ?, address = ? WHERE id = ?");
    $success = $stmt->execute([$name, $email ?: null, $passwordHash, $address, $existing['id']]);
    $userId = $existing['id'];
} else {
    // A referral only counts for a genuinely new signup — resolve the
    // referrer up front so a bad/unknown code just gets silently ignored
    // rather than blocking account creation.
    $referrerId = null;
    if (!empty($referralCode)) {
        $refStmt = $pdo->prepare("SELECT id FROM users WHERE referral_code = ?");
        $refStmt->execute([$referralCode]);
        $referrer = $refStmt->fetch();
        if ($referrer) $referrerId = $referrer['id'];
    }

    $stmt = $pdo->prepare("INSERT INTO users (name, email, phone, password_hash, address, role, referred_by_code) VALUES (?, ?, ?, ?, ?, 'customer', ?)");
    $success = $stmt->execute([$name, $email ?: null, $phone, $passwordHash, $address, $referrerId ? $referralCode : null]);
    $userId = $success ? $pdo->lastInsertId() : null;

    if ($success && $referrerId && $referrerId != $userId) {
        $pdo->prepare("INSERT INTO referrals (referrer_user_id, referred_user_id, status) VALUES (?, ?, 'pending')")
            ->execute([$referrerId, $userId]);
    }
}

if ($success) {
    $userData = [
        'id' => $userId,
        'name' => $name,
        'phone' => $phone,
        'email' => $email,
        'address' => $address,
        'role' => 'customer',
        'token' => issueCustomerToken($pdo, $userId)
    ];
    sendJsonResponse(true, 'Account created successfully!', $userData, 201);
} else {
    sendJsonResponse(false, 'Failed to create account. Please try again.', null, 500);
}
