<?php
/**
 * Admin promo/coupon code management. Each code is single-use globally —
 * see helpers/coupons.php for how it's validated and consumed at checkout.
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

// GET: list every coupon, newest first, with the order number it was used
// on (if any) for quick reference.
if ($method === 'GET') {
    $stmt = $pdo->query("
        SELECT c.*, o.order_number AS used_by_order_number
        FROM coupons c
        LEFT JOIN orders o ON o.id = c.used_by_order_id
        ORDER BY c.id DESC
    ");
    sendJsonResponse(true, 'Coupons fetched successfully', $stmt->fetchAll(PDO::FETCH_ASSOC));
}

// POST: create a new coupon. Admin can supply their own code, or leave it
// blank for a random one to be generated.
if ($method === 'POST') {
    $input = getJsonInput();
    $code = strtoupper(trim($input['code'] ?? ''));
    $discountAmount = floatval($input['discount_amount'] ?? 0);

    if ($discountAmount <= 0) {
        sendJsonResponse(false, 'Discount amount must be greater than 0', null, 400);
    }

    if ($code === '') {
        $code = 'YG' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6));
    }
    if (!preg_match('/^[A-Z0-9_-]{3,50}$/', $code)) {
        sendJsonResponse(false, 'Coupon code may only contain letters, numbers, hyphens, and underscores (3-50 characters)', null, 400);
    }

    $dupStmt = $pdo->prepare("SELECT id FROM coupons WHERE code = ?");
    $dupStmt->execute([$code]);
    if ($dupStmt->fetch()) {
        sendJsonResponse(false, "Coupon code '{$code}' already exists.", null, 409);
    }

    $stmt = $pdo->prepare("INSERT INTO coupons (code, discount_amount, created_by_admin_id) VALUES (?, ?, ?)");
    $stmt->execute([$code, $discountAmount, $admin['id']]);

    sendJsonResponse(true, 'Coupon created successfully!', [
        'id' => $pdo->lastInsertId(),
        'code' => $code,
        'discount_amount' => $discountAmount,
        'status' => 'active'
    ], 201);
}

// PUT: disable an active, not-yet-used coupon (e.g. created by mistake).
// A coupon that's already been used stays used — this is not a way to
// reactivate/reuse a single-use code.
if ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);
    if (!$id) {
        sendJsonResponse(false, 'Coupon id is required', null, 400);
    }

    $stmt = $pdo->prepare("UPDATE coupons SET status = 'disabled' WHERE id = ? AND status = 'active'");
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) {
        sendJsonResponse(false, 'Coupon not found, or it has already been used/disabled.', null, 404);
    }

    sendJsonResponse(true, 'Coupon disabled successfully!');
}

// DELETE: remove a coupon record entirely.
if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? $_GET['id'] ?? 0);
    if (!$id) {
        sendJsonResponse(false, 'Coupon id is required', null, 400);
    }

    $pdo->prepare("DELETE FROM coupons WHERE id = ?")->execute([$id]);
    sendJsonResponse(true, 'Coupon deleted successfully!');
}
