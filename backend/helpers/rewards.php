<?php
/**
 * Points/referral helpers shared by the checkout flow (phonepe_initiate.php,
 * orders/create.php) and the payment confirmation callback
 * (phonepe_callback.php). Mirrors this codebase's existing "totals are
 * always resolved server-side, never trusted from the client" convention
 * (see helpers/pricing.php) — a client-sent redeem_points value is only ever
 * a preview; the real amount is recomputed and validated here.
 */

// Validates a requested points redemption against the user's real balance
// and the admin-configured cap. Returns ['points' => int, 'discount' => float].
// Never trusts the client's math — only how many points they'd LIKE to redeem.
function calculatePointsRedemption($pdo, $userId, $requestedPoints, $subtotal) {
    $requestedPoints = max(0, intval($requestedPoints));
    if (!$userId || $requestedPoints <= 0 || $subtotal <= 0) {
        return ['points' => 0, 'discount' => 0.0];
    }

    $userStmt = $pdo->prepare("SELECT points_balance FROM users WHERE id = ?");
    $userStmt->execute([$userId]);
    $user = $userStmt->fetch();
    $balance = $user ? intval($user['points_balance']) : 0;

    $settings = getRewardSettings($pdo);

    // Admin-controlled minimum: a customer must have saved up at least this
    // many points before they're allowed to redeem any at all.
    if ($balance < $settings['points_min_redeem_threshold']) {
        return ['points' => 0, 'discount' => 0.0];
    }

    $points = min($requestedPoints, $balance);
    $discount = $points * $settings['points_redeem_rate'];

    $maxDiscount = $subtotal * ($settings['points_max_redeem_percent'] / 100);
    if ($discount > $maxDiscount) {
        $discount = $maxDiscount;
        $points = $settings['points_redeem_rate'] > 0 ? intval(floor($discount / $settings['points_redeem_rate'])) : 0;
        $discount = $points * $settings['points_redeem_rate'];
    }

    return ['points' => $points, 'discount' => round($discount, 2)];
}

function getRewardSettings($pdo) {
    $stmt = $pdo->query("SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('points_per_blog', 'points_redeem_rate', 'points_max_redeem_percent', 'points_min_redeem_threshold')");
    $rows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
    return [
        'points_per_blog' => intval($rows['points_per_blog'] ?? 50),
        'points_redeem_rate' => floatval($rows['points_redeem_rate'] ?? 1),
        'points_max_redeem_percent' => floatval($rows['points_max_redeem_percent'] ?? 20),
        'points_min_redeem_threshold' => intval($rows['points_min_redeem_threshold'] ?? 100),
    ];
}

// Deducts the points an order recorded as redeemed (set at checkout time by
// phonepe_initiate.php/orders/create.php) once — and only once — payment is
// confirmed. Guarded by the order's payment_status still being 'pending' at
// call time, so a repeat callback firing for the same transaction can't
// double-deduct.
function applyRedeemedPointsDeduction($pdo, $order) {
    $points = intval($order['points_redeemed'] ?? 0);
    if ($points <= 0 || empty($order['user_id']) || $order['payment_status'] !== 'pending') {
        return;
    }
    $pdo->prepare("INSERT INTO points_ledger (user_id, delta, reason, reference_id) VALUES (?, ?, 'redeemed', ?)")
        ->execute([$order['user_id'], -$points, $order['id']]);
    $pdo->prepare("UPDATE users SET points_balance = GREATEST(0, points_balance - ?) WHERE id = ?")
        ->execute([$points, $order['user_id']]);
}

// Marks a pending referral completed the first time (and only the first
// time) the referred user's order is confirmed paid. A user with no
// pending referral, or who already has a completed one, is a silent no-op.
//
// No points are awarded here — referrals are a pure tracking/counting
// feature now (see admin/referrals.php for the order-count-per-code view
// admin actually uses), not an automatic rewards trigger. Any bonus for a
// high-volume referrer is a manual decision admin makes by hand.
function completeReferralIfEligible($pdo, $userId) {
    if (!$userId) return;

    $refStmt = $pdo->prepare("SELECT id FROM referrals WHERE referred_user_id = ? AND status = 'pending'");
    $refStmt->execute([$userId]);
    $referral = $refStmt->fetch();
    if (!$referral) return;

    $pdo->prepare("UPDATE referrals SET status = 'completed', completed_at = NOW() WHERE id = ?")
        ->execute([$referral['id']]);
}
