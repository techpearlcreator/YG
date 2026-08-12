<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$name = trim($input['name'] ?? '');
$company = trim($input['company_name'] ?? $input['company'] ?? '');
$email = trim($input['email'] ?? '');
$phone = trim($input['phone'] ?? '');
$productInterest = trim($input['product_interest'] ?? '');
$estimatedQty = trim($input['estimated_quantity'] ?? '');
$message = trim($input['message'] ?? '');

if (empty($name) || empty($email) || empty($phone) || empty($message)) {
    sendJsonResponse(false, 'Name, email, phone, and requirements message are required.', null, 400);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare("
    INSERT INTO white_label_inquiries 
    (name, company_name, email, phone, product_interest, estimated_quantity, message, status) 
    VALUES (?, ?, ?, ?, ?, ?, ?, 'new')
");

$success = $stmt->execute([$name, $company, $email, $phone, $productInterest, $estimatedQty, $message]);

if ($success) {
    sendJsonResponse(true, 'Your White Labeling / B2B inquiry has been submitted! Our team will contact you within 24 hours.', [
        'inquiry_id' => $pdo->lastInsertId()
    ], 201);
} else {
    sendJsonResponse(false, 'Failed to submit inquiry. Please try again.', null, 500);
}
