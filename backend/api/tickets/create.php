<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Only POST method is allowed', null, 405);
}

$input = getJsonInput();
$ticketId = trim($input['id'] ?? ('TKT-' . rand(800000, 999999)));
$orderId = trim($input['order_id'] ?? '');
$customerName = trim($input['customer_name'] ?? '');
$customerPhone = trim($input['customer_phone'] ?? '');
$category = trim($input['category'] ?? 'General Dispute');
$description = trim($input['description'] ?? '');
$raisedVia = trim($input['raised_via'] ?? 'Chatbot (Yogi)');

if (empty($orderId) || empty($customerName) || empty($customerPhone)) {
    sendJsonResponse(false, 'Order ID, Name, and Phone number are required', null, 400);
}

try {
    $pdo = getDBConnection();
    $stmt = $pdo->prepare("INSERT INTO support_tickets (id, order_id, customer_name, customer_phone, category, status, description, raised_via) VALUES (?, ?, ?, ?, ?, 'Pending Manual Verification', ?, ?)");
    $stmt->execute([$ticketId, $orderId, $customerName, $customerPhone, $category, $description, $raisedVia]);

    sendJsonResponse(true, 'Support ticket created successfully', [
        'id' => $ticketId,
        'order_id' => $orderId,
        'status' => 'Pending Manual Verification'
    ], 201);
} catch (Exception $e) {
    sendJsonResponse(false, 'Database error: ' . $e->getMessage(), null, 500);
}
