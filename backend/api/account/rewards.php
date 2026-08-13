<?php
/**
 * Customer rewards summary — referral code (generated on first request),
 * points balance, and ledger history. Requires a verified customer session.
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';
require_once '../../helpers/rewards.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$user = verifyCustomerSession();
if (!$user) {
    sendJsonResponse(false, 'Please log in to view your rewards.', null, 401);
}

$pdo = getDBConnection();

$stmt = $pdo->prepare("SELECT referral_code, points_balance, email FROM users WHERE id = ?");
$stmt->execute([$user['id']]);
$row = $stmt->fetch();

$referralCode = $row['referral_code'];
if (empty($referralCode)) {
    // Generate once, retrying on the rare unique-constraint collision.
    for ($attempt = 0; $attempt < 5; $attempt++) {
        $candidate = 'YG' . strtoupper(base_convert($user['id'], 10, 36)) . strtoupper(substr(bin2hex(random_bytes(2)), 0, 3));
        try {
            $pdo->prepare("UPDATE users SET referral_code = ? WHERE id = ?")->execute([$candidate, $user['id']]);
            $referralCode = $candidate;
            break;
        } catch (PDOException $e) {
            continue; // collision, try again
        }
    }
}

$ledgerStmt = $pdo->prepare("SELECT delta, reason, created_at FROM points_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 50");
$ledgerStmt->execute([$user['id']]);
$ledger = $ledgerStmt->fetchAll(PDO::FETCH_ASSOC);

$referralStmt = $pdo->prepare("SELECT status, COUNT(*) AS c FROM referrals WHERE referrer_user_id = ? GROUP BY status");
$referralStmt->execute([$user['id']]);
$referralCounts = ['pending' => 0, 'completed' => 0];
foreach ($referralStmt->fetchAll(PDO::FETCH_ASSOC) as $r) {
    $referralCounts[$r['status']] = intval($r['c']);
}

// Referred friends, each with every order they've placed — not just
// whether their referral has been marked "completed" (which only ever
// fires once, on their first order). A friend who keeps ordering after
// that first purchase should still show up here, so the referrer can see
// the real activity behind their referral code, not just a one-time flag.
$referredUsersStmt = $pdo->prepare("
    SELECT r.status AS referral_status, r.created_at AS referred_at, u.id AS user_id, u.name
    FROM referrals r
    JOIN users u ON u.id = r.referred_user_id
    WHERE r.referrer_user_id = ?
    ORDER BY r.created_at DESC
");
$referredUsersStmt->execute([$user['id']]);
$referredUsersRaw = $referredUsersStmt->fetchAll(PDO::FETCH_ASSOC);

$ordersStmt = $pdo->prepare("SELECT order_number, order_status, total_amount, created_at FROM orders WHERE user_id = ? ORDER BY id DESC");
$referredUsers = [];
foreach ($referredUsersRaw as $ru) {
    $ordersStmt->execute([$ru['user_id']]);
    $referredUsers[] = [
        'name' => $ru['name'],
        'status' => $ru['referral_status'],
        'referred_at' => $ru['referred_at'],
        'orders' => $ordersStmt->fetchAll(PDO::FETCH_ASSOC)
    ];
}

$settings = getRewardSettings($pdo);

sendJsonResponse(true, 'Rewards summary', [
    'referral_code' => $referralCode,
    'email' => $row['email'],
    'points_balance' => intval($row['points_balance']),
    'ledger' => $ledger,
    'referrals' => $referralCounts,
    'referred_users' => $referredUsers,
    'min_redeem_threshold' => $settings['points_min_redeem_threshold']
]);
