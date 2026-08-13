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
$items = $input['items'] ?? [];
$frontendRedirectUrl = trim($input['redirect_url'] ?? '');
$requestedRedeemPoints = intval($input['redeem_points'] ?? 0);
$requestedCouponCode = trim($input['coupon_code'] ?? '');

if (empty($customerName) || empty($customerPhone) || empty($shippingAddress)) {
    sendJsonResponse(false, 'Customer name, phone number, and delivery address are required', null, 400);
}

if (empty($items) || !is_array($items)) {
    sendJsonResponse(false, 'Order cart is empty', null, 400);
}

$pdo = getDBConnection();

// Resolve every cart line against the real catalog BEFORE creating the
// order or talking to PhonePe — the amount actually charged must come
// from here, never from the client. An item that doesn't resolve to a
// real product (stale cart, deleted product, tampered id) rejects the
// whole checkout instead of silently charging for whatever it could match.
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

    // Total amount in INR, from catalog-resolved prices only.
    $totalAmount = 0;
    foreach ($resolvedItems as $r) {
        $totalAmount += ($r['price'] * $r['quantity']);
    }

    // Free shipping on all orders.
    $shippingFee = 0;

    // Points redemption is validated against the user's real balance here,
    // server-side — the client's requested amount is only ever a preview.
    // Recorded on the order now; actually deducted from the user's balance
    // only once phonepe_callback.php confirms payment (applyRedeemedPointsDeduction).
    $redemption = calculatePointsRedemption($pdo, $userId, $requestedRedeemPoints, $totalAmount);
    $remainingAfterPoints = max(0, $totalAmount - $redemption['discount']);

    // Same rule for the coupon: looked up here for its real discount value,
    // but not actually consumed (marked 'used') until payment is confirmed
    // in phonepe_callback.php — this order is still 'pending' at this point
    // and may never be paid.
    $coupon = validateCoupon($pdo, $requestedCouponCode, $remainingAfterPoints);
    $grandTotal = max(0, $remainingAfterPoints - $coupon['discount']) + $shippingFee;

    // Unique IDs for Merchant & Order
    $merchantTransactionId = 'MT' . time() . rand(1000, 9999);
    $orderNumber = 'YG-ORD-' . strtoupper(substr(md5(uniqid(mt_rand(), true)), 0, 8));

    // Save pending order to Database
    $stmt = $pdo->prepare("
        INSERT INTO orders
        (order_number, user_id, customer_name, customer_email, customer_phone, shipping_address, city, state, pincode, total_amount, points_redeemed, points_discount, coupon_code, coupon_discount, payment_method, payment_status, transaction_id, order_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PhonePe', 'pending', ?, 'pending')
    ");
    $stmt->execute([
        $orderNumber, $userId, $customerName, $customerEmail, $customerPhone,
        $shippingAddress, $city, $state, $pincode, $grandTotal, $redemption['points'], $redemption['discount'],
        $coupon['code'], $coupon['discount'], $merchantTransactionId
    ]);

    $orderId = $pdo->lastInsertId();

    // Save order items & update product stock, using the catalog-resolved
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

    // PhonePe Payload Construction (Standard Checkout v2)
    // Amount in PhonePe is in paise (1 INR = 100 Paise)
    $amountInPaise = intval(round($grandTotal * 100));

    // Redirect URL: derived from how THIS script was actually reached
    // (SCRIPT_NAME) rather than a hardcoded "/yg-api" prefix, so it works
    // whether the backend is mounted at the WAMP "/yg-api" alias, at "/api"
    // behind the Vite dev proxy, or at the site root in production. The
    // browser lands here after paying; the actual payment result is always
    // re-verified server-side via the Order Status API, never trusted from
    // the redirect alone.
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $scheme = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? 'https' : 'http';
    $scriptDir = rtrim(str_replace('/api/payments/phonepe_initiate.php', '', $_SERVER['SCRIPT_NAME'] ?? ''), '/');
    $redirectUrl = "{$scheme}://{$host}{$scriptDir}/api/payments/phonepe_callback.php?merchantOrderId=" . $merchantTransactionId;

    $accessToken = getPhonePeAccessToken();
    if (!$accessToken) {
        sendJsonResponse(true, "Order saved, but could not reach PhonePe (auth failed)", [
            'order_id' => $orderId,
            'order_number' => $orderNumber,
            'merchant_transaction_id' => $merchantTransactionId,
            'amount' => $grandTotal,
            'points_redeemed' => $redemption['points'],
            'points_discount' => $redemption['discount'],
            'coupon_code' => $coupon['code'],
            'coupon_discount' => $coupon['discount'],
            'redirect_url' => null,
            'is_live_api' => false,
            'merchant_id' => PHONEPE_CLIENT_ID,
            'environment' => PHONEPE_ENV
        ], 201);
    }

    $paymentPayload = [
        'merchantOrderId' => $merchantTransactionId,
        'amount' => $amountInPaise,
        'paymentFlow' => [
            'type' => 'PG_CHECKOUT',
            'merchantUrls' => [
                'redirectUrl' => $redirectUrl
            ]
        ]
    ];

    // Call Real PhonePe Standard Checkout v2 Pay API via cURL
    $payApiUrl = PHONEPE_BASE_URL . '/checkout/v2/pay';
    $ch = curl_init($payApiUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($paymentPayload));
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Authorization: O-Bearer ' . $accessToken
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_setopt($ch, CURLOPT_CAINFO, PHONEPE_CA_BUNDLE);

    $phonepeRawResponse = curl_exec($ch);
    curl_close($ch);

    $officialRedirectUrl = null;
    $phonepeData = null;

    if ($phonepeRawResponse) {
        $phonepeData = json_decode($phonepeRawResponse, true);
        if (!empty($phonepeData['redirectUrl'])) {
            $officialRedirectUrl = $phonepeData['redirectUrl'];
        }
    }

    sendJsonResponse(true, "PhonePe Payment Session Created", [
        'order_id' => $orderId,
        'order_number' => $orderNumber,
        'merchant_transaction_id' => $merchantTransactionId,
        'amount' => $grandTotal,
        'points_redeemed' => $redemption['points'],
        'points_discount' => $redemption['discount'],
        'redirect_url' => $officialRedirectUrl,
        'is_live_api' => !empty($officialRedirectUrl),
        'phonepe_api_response' => $phonepeData,
        'merchant_id' => PHONEPE_CLIENT_ID,
        'environment' => PHONEPE_ENV
    ], 201);

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendJsonResponse(false, 'Failed to initiate PhonePe payment: ' . $e->getMessage(), null, 500);
}
