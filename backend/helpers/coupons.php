<?php
/**
 * Single-use, fixed-amount promo/coupon codes. Mirrors the same
 * "server always recomputes, client value is only a preview" convention
 * used for points redemption (helpers/rewards.php) — a client-claimed
 * discount is never trusted or applied directly.
 */

// Looks up a code and returns how much it's actually worth right now,
// capped so it can never discount more than what's left to pay. Returns
// ['code' => null, 'discount' => 0.0] for any invalid/unknown/already-used
// code — never throws, so a bad code just means "no discount" rather than
// blocking checkout.
function validateCoupon($pdo, $rawCode, $remainingAmount) {
    $code = strtoupper(trim((string)$rawCode));
    if ($code === '' || $remainingAmount <= 0) {
        return ['code' => null, 'discount' => 0.0];
    }

    $stmt = $pdo->prepare("SELECT discount_amount FROM coupons WHERE code = ? AND status = 'active'");
    $stmt->execute([$code]);
    $coupon = $stmt->fetch();
    if (!$coupon) {
        return ['code' => null, 'discount' => 0.0];
    }

    $discount = min(floatval($coupon['discount_amount']), $remainingAmount);
    return ['code' => $code, 'discount' => round($discount, 2)];
}

// Permanently consumes a coupon — called only once payment is actually
// confirmed (never at order creation for the async PhonePe flow, where the
// order starts "pending" and might never be paid). The `status = 'active'`
// guard makes this safe to call more than once for the same order (a
// repeat payment callback) without double-processing.
function markCouponUsed($pdo, $code, $orderId) {
    if (empty($code)) return;
    $pdo->prepare("UPDATE coupons SET status = 'used', used_at = NOW(), used_by_order_id = ? WHERE code = ? AND status = 'active'")
        ->execute([$orderId, $code]);
}
