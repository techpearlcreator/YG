<?php
/**
 * Admin view of referral activity — one row per referral code, showing how
 * many people signed up with it and how many orders those people placed in
 * total. Referrals carry no automatic reward; this is purely so admin can
 * see real referral volume and decide manually who (if anyone) gets a
 * bonus gift/coupon.
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$pdo = getDBConnection();

// A referral code belongs to one user (the referrer); any number of other
// users can sign up with it (users.referred_by_code). This counts every
// order placed by every one of those referred users, not just whichever
// one first triggered a "completed" referral row.
$stmt = $pdo->query("
    SELECT
        referrer.id AS referrer_id,
        referrer.name AS referrer_name,
        referrer.phone AS referrer_phone,
        referrer.email AS referrer_email,
        referrer.referral_code,
        COUNT(DISTINCT friend.id) AS referred_users_count,
        COUNT(o.id) AS total_orders,
        COALESCE(SUM(o.total_amount), 0) AS total_revenue
    FROM users referrer
    LEFT JOIN users friend ON friend.referred_by_code = referrer.referral_code
    LEFT JOIN orders o ON o.user_id = friend.id
    WHERE referrer.referral_code IS NOT NULL
    GROUP BY referrer.id
    HAVING referred_users_count > 0
    ORDER BY total_orders DESC, referred_users_count DESC
");
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

sendJsonResponse(true, 'Referral code order counts', $rows);
