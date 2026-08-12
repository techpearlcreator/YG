<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

$query = trim($_GET['query'] ?? $_GET['order_id'] ?? $_GET['phone'] ?? '');

if (empty($query)) {
    sendJsonResponse(false, 'Order ID or Mobile Number is required for tracking', null, 400);
}

$pdo = getDBConnection();

// Search by Order ID or SKU or Phone Number or Email
$sql = "
    SELECT * FROM orders 
    WHERE id = ? 
       OR order_number = ? 
       OR customer_phone LIKE ? 
       OR customer_email = ? 
    ORDER BY id DESC
";

$cleanPhone = preg_replace('/\D/', '', $query);
$phoneQuery = "%{$cleanPhone}%";

$stmt = $pdo->prepare($sql);
$stmt->execute([$query, $query, $phoneQuery, $query]);
$orders = $stmt->fetchAll();

if (empty($orders)) {
    sendJsonResponse(false, 'No orders found matching your search', [], 404);
}

foreach ($orders as &$ord) {
    $itemStmt = $pdo->prepare("SELECT * FROM order_items WHERE order_id = ?");
    $itemStmt->execute([$ord['id']]);
    $ord['items'] = $itemStmt->fetchAll();
}

sendJsonResponse(true, 'Order tracking details retrieved successfully', $orders);
