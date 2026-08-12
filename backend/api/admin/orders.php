<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../helpers/inventory.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $statusFilter = $_GET['status'] ?? '';
    $where = "";
    $params = [];
    if (!empty($statusFilter) && $statusFilter !== 'all') {
        $where = "WHERE order_status = ?";
        $params[] = $statusFilter;
    }

    $stmt = $pdo->prepare("SELECT * FROM orders {$where} ORDER BY id DESC");
    $stmt->execute($params);
    $orders = $stmt->fetchAll();

    // Attach items to each order
    foreach ($orders as &$ord) {
        $itemStmt = $pdo->prepare("SELECT * FROM order_items WHERE order_id = ?");
        $itemStmt->execute([$ord['id']]);
        $ord['items'] = $itemStmt->fetchAll();
    }

    sendJsonResponse(true, 'Admin orders list', $orders);
}

if ($method === 'PUT' || $method === 'POST') {
    $input = getJsonInput();
    $orderId = intval($input['id'] ?? $input['order_id'] ?? 0);
    $newStatus = trim($input['order_status'] ?? $input['status'] ?? '');

    if (!$orderId || empty($newStatus)) {
        sendJsonResponse(false, 'Order ID and valid status required', null, 400);
    }

    $allowedStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!in_array($newStatus, $allowedStatuses)) {
        sendJsonResponse(false, 'Invalid order status', null, 400);
    }

    $currentStmt = $pdo->prepare("SELECT order_status FROM orders WHERE id = ?");
    $currentStmt->execute([$orderId]);
    $current = $currentStmt->fetch();
    if (!$current) {
        sendJsonResponse(false, 'Order not found', null, 404);
    }
    $wasCancelled = $current['order_status'] === 'cancelled';
    $nowCancelled = $newStatus === 'cancelled';

    $stmt = $pdo->prepare("UPDATE orders SET order_status = ? WHERE id = ?");
    $success = $stmt->execute([$newStatus, $orderId]);

    // Cancelling releases the stock that was reserved when the order was
    // placed; reviving a previously-cancelled order re-reserves it — same
    // adjustment either way, just opposite direction.
    if ($success && $nowCancelled && !$wasCancelled) {
        adjustOrderStock($pdo, $orderId, 1);
    } elseif ($success && !$nowCancelled && $wasCancelled) {
        adjustOrderStock($pdo, $orderId, -1);
    }

    sendJsonResponse($success, $success ? "Order #{$orderId} status updated to '{$newStatus}'" : 'Failed to update order status');
}
