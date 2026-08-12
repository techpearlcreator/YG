<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$name = trim($input['name'] ?? '');
$email = trim($input['email'] ?? '');
$phone = trim($input['phone'] ?? '');
$subject = trim($input['subject'] ?? 'General Inquiry');
$message = trim($input['message'] ?? '');

if (empty($name) || empty($email) || empty($message)) {
    sendJsonResponse(false, 'Name, email, and message are required.', null, 400);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare("
    INSERT INTO contact_messages (name, email, phone, subject, message, status) 
    VALUES (?, ?, ?, ?, ?, 'unread')
");

$success = $stmt->execute([$name, $email, $phone, $subject, $message]);

if ($success) {
    sendJsonResponse(true, 'Thank you! Your message has been sent to Mayil Agro Foods support team.', [
        'message_id' => $pdo->lastInsertId()
    ], 201);
} else {
    sendJsonResponse(false, 'Failed to send message. Please try again.', null, 500);
}
