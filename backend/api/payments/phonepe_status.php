<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../config/phonepe.php';
require_once '../../helpers/response.php';

$transactionId = trim($_GET['transaction_id'] ?? $_GET['merchant_transaction_id'] ?? '');

if (empty($transactionId)) {
    sendJsonResponse(false, 'Transaction ID is required', null, 400);
}

$pdo = getDBConnection();

try {
    $stmt = $pdo->prepare("SELECT * FROM orders WHERE transaction_id = ? OR order_number = ?");
    $stmt->execute([$transactionId, $transactionId]);
    $order = $stmt->fetch();

    if (!$order) {
        sendJsonResponse(false, 'Order not found for transaction ID: ' . $transactionId, null, 404);
    }

    sendJsonResponse(true, 'Payment status fetched', [
        'order_number' => $order['order_number'],
        'transaction_id' => $order['transaction_id'],
        'payment_method' => $order['payment_method'],
        'payment_status' => $order['payment_status'],
        'order_status' => $order['order_status'],
        'total_amount' => $order['total_amount']
    ]);
} catch (Exception $e) {
    sendJsonResponse(false, 'Failed to fetch status: ' . $e->getMessage(), null, 500);
}
