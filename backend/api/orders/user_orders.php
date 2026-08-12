<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

$userId = intval($_GET['user_id'] ?? 0);
$phone = trim($_GET['phone'] ?? '');

if (!$userId && empty($phone)) {
    sendJsonResponse(false, 'User ID or phone number required to fetch order history', null, 400);
}

$pdo = getDBConnection();

if ($userId) {
    $stmt = $pdo->prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC");
    $stmt->execute([$userId]);
} else {
    $stmt = $pdo->prepare("SELECT * FROM orders WHERE customer_phone = ? ORDER BY id DESC");
    $stmt->execute([$phone]);
}

$orders = $stmt->fetchAll();

foreach ($orders as &$ord) {
    $itemStmt = $pdo->prepare("SELECT * FROM order_items WHERE order_id = ?");
    $itemStmt->execute([$ord['id']]);
    $ord['items'] = $itemStmt->fetchAll();
}

sendJsonResponse(true, 'Customer order history retrieved', $orders);
