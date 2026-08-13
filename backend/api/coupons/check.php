<?php
/**
 * Public checkout-preview lookup — lets the cart page show "Coupon applied,
 * ₹X off" immediately without waiting for order creation. This is ONLY a
 * preview: it does not consume the coupon (see helpers/coupons.php,
 * markCouponUsed — that only runs once an order using this code is
 * actually confirmed paid). Never trust this response's discount for the
 * real charge; orders/create.php and phonepe_initiate.php always
 * re-validate and recompute it themselves.
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../helpers/coupons.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$code = trim($input['code'] ?? '');
$subtotal = floatval($input['subtotal'] ?? 0);

$pdo = getDBConnection();
$coupon = validateCoupon($pdo, $code, $subtotal);

if (!$coupon['code']) {
    sendJsonResponse(false, 'Invalid or already-used coupon code.', null, 404);
}

sendJsonResponse(true, 'Coupon is valid', $coupon);
