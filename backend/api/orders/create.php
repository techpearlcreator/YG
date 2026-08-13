<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../config/phonepe.php';
require_once '../../helpers/response.php';
require_once '../../helpers/pricing.php';
require_once '../../helpers/rewards.php';
require_once '../../helpers/coupons.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$userId = !empty($input['user_id']) ? intval($input['user_id']) : null;
$customerName = trim($input['customer_name'] ?? '');
$customerEmail = trim($input['customer_email'] ?? '');
$customerPhone = trim($input['customer_phone'] ?? '');
$shippingAddress = trim($input['shipping_address'] ?? '');
$city = trim($input['city'] ?? '');
$state = trim($input['state'] ?? 'Tamil Nadu');
$pincode = trim($input['pincode'] ?? '');
$paymentMethod = trim($input['payment_method'] ?? 'PhonePe');
$transactionId = trim($input['transaction_id'] ?? '') ?: null;
$items = $input['items'] ?? [];
$requestedRedeemPoints = intval($input['redeem_points'] ?? 0);
$requestedCouponCode = trim($input['coupon_code'] ?? '');

// This endpoint is public/unauthenticated, so a client claiming
// payment_status=paid is never taken at face value — it's only accepted
// once independently confirmed against PhonePe's own order-status API
// (the same server-to-server check phonepe_callback.php uses). No
// verifiable transaction, no "paid" status, full stop.
$requestedPaymentStatus = strtolower(trim($input['payment_status'] ?? ''));
$paymentStatus = 'pending';
if ($requestedPaymentStatus === 'paid' && $transactionId) {
    $verifiedState = getPhonePeOrderState($transactionId);
    if ($verifiedState === 'COMPLETED') {
        $paymentStatus = 'paid';
    }
} elseif ($requestedPaymentStatus === 'failed') {
    $paymentStatus = 'failed';
}

// order_status is always derived from the verified payment result, never
// taken directly from the client (a crafted request could otherwise mark
// a brand-new, unpaid order as "delivered").
$orderStatus = $paymentStatus === 'paid' ? 'processing' : 'pending';

if (strtoupper($paymentMethod) === 'COD') {
    sendJsonResponse(false, 'Cash on Delivery (COD) is not supported. Delivery is only processed after online payment.', null, 400);
}

if (empty($customerName) || empty($customerPhone) || empty($shippingAddress)) {
    sendJsonResponse(false, 'Customer name, phone number, and delivery address are required', null, 400);
}

if (empty($items) || !is_array($items)) {
    sendJsonResponse(false, 'Order cart is empty', null, 400);
}

$pdo = getDBConnection();

// Resolve every cart line against the real catalog BEFORE touching the
// database — price and product identity always come from here, never from
// the client, and an item that doesn't resolve to a real product (stale
// cart, deleted product, tampered id) rejects the whole order instead of
// being silently attributed to whatever product happens to have id 1.
$resolvedItems = [];
foreach ($items as $item) {
    $resolved = resolveCartItem($pdo, $item);
    if (!$resolved) {
        sendJsonResponse(false, 'One or more items in your cart are no longer available. Please refresh your cart and try again.', null, 400);
    }
    $resolved['quantity'] = max(1, intval($item['quantity'] ?? 1));
    $resolvedItems[] = $resolved;
}

try {
    $pdo->beginTransaction();

    $subtotal = 0;
    foreach ($resolvedItems as $r) {
        $subtotal += ($r['price'] * $r['quantity']);
    }

    // Same server-side-only redemption validation as phonepe_initiate.php —
    // never trust a client-sent discount.
    $redemption = calculatePointsRedemption($pdo, $userId, $requestedRedeemPoints, $subtotal);
    $remainingAfterPoints = max(0, $subtotal - $redemption['discount']);

    // Same principle for the coupon — the client's code is just looked up,
    // the discount amount always comes from the coupons table itself.
    $coupon = validateCoupon($pdo, $requestedCouponCode, $remainingAfterPoints);
    $totalAmount = max(0, $remainingAfterPoints - $coupon['discount']);

    // Generate unique order number
    $orderNumber = 'YG-ORD-' . strtoupper(substr(md5(uniqid(mt_rand(), true)), 0, 8));

    $stmt = $pdo->prepare("
        INSERT INTO orders
        (order_number, user_id, customer_name, customer_email, customer_phone, shipping_address, city, state, pincode, total_amount, points_redeemed, points_discount, coupon_code, coupon_discount, payment_method, transaction_id, payment_status, order_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $orderNumber, $userId, $customerName, $customerEmail, $customerPhone,
        $shippingAddress, $city, $state, $pincode, $totalAmount, $redemption['points'], $redemption['discount'],
        $coupon['code'], $coupon['discount'], $paymentMethod,
        $transactionId, $paymentStatus, $orderStatus
    ]);

    $orderId = $pdo->lastInsertId();

    // If this order was created already-paid (payment verified above before
    // any DB writes), settle points/referral/coupon immediately — mirrors
    // the deferred settlement phonepe_callback.php does for the async flow.
    if ($paymentStatus === 'paid') {
        applyRedeemedPointsDeduction($pdo, ['id' => $orderId, 'user_id' => $userId, 'payment_status' => 'pending', 'points_redeemed' => $redemption['points']]);
        completeReferralIfEligible($pdo, $userId);
        markCouponUsed($pdo, $coupon['code'], $orderId);
    }

    // Insert order items & update product stock, using the catalog-resolved
    // id/name/price from $resolvedItems — never the client's raw item data.
    $itemStmt = $pdo->prepare("
        INSERT INTO order_items (order_id, product_id, product_name, price, quantity, total)
        VALUES (?, ?, ?, ?, ?, ?)
    ");

    $updateStockStmt = $pdo->prepare("
        UPDATE products
        SET stock_quantity = GREATEST(0, stock_quantity - ?),
            sold_quantity = sold_quantity + ?
        WHERE id = ?
    ");

    foreach ($resolvedItems as $r) {
        $itemTotal = $r['price'] * $r['quantity'];
        $itemStmt->execute([$orderId, $r['product_id'], $r['name'], $r['price'], $r['quantity'], $itemTotal]);
        $updateStockStmt->execute([$r['quantity'], $r['quantity'], $r['product_id']]);
    }

    $pdo->commit();

    sendJsonResponse(true, "Order placed successfully! Order Number: {$orderNumber}", [
        'order_id' => $orderId,
        'order_number' => $orderNumber,
        'total_amount' => $totalAmount,
        'points_redeemed' => $redemption['points'],
        'points_discount' => $redemption['discount'],
        'coupon_code' => $coupon['code'],
        'coupon_discount' => $coupon['discount']
    ], 201);

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendJsonResponse(false, 'Failed to create order: ' . $e->getMessage(), null, 500);
}
