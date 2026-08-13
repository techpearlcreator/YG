<?php
/**
 * Points/referral economy config — super_admin only, since it's a
 * money-equivalent lever. Reuses site_settings the same way phonepe_settings.php does.
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
if ($admin['role'] !== 'super_admin') {
    sendJsonResponse(false, 'Only the super admin can configure the points/referral economy.', null, 403);
}

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $pdo->query("SELECT setting_key, setting_value FROM site_settings WHERE setting_key LIKE 'points_%'");
    $rows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

    $settings = [
        'points_per_blog' => intval($rows['points_per_blog'] ?? 50),
        'points_redeem_rate' => floatval($rows['points_redeem_rate'] ?? 1),
        'points_max_redeem_percent' => floatval($rows['points_max_redeem_percent'] ?? 20),
        'points_min_redeem_threshold' => intval($rows['points_min_redeem_threshold'] ?? 100)
    ];

    sendJsonResponse(true, 'Rewards settings fetched', $settings);
}

if ($method === 'POST' || $method === 'PUT') {
    $input = getJsonInput();
    $pointsPerBlog = max(0, intval($input['points_per_blog'] ?? 50));
    $redeemRate = max(0, floatval($input['points_redeem_rate'] ?? 1));
    $maxRedeemPercent = min(100, max(0, floatval($input['points_max_redeem_percent'] ?? 20)));
    $minRedeemThreshold = max(0, intval($input['points_min_redeem_threshold'] ?? 100));

    $settingsToUpdate = [
        'points_per_blog' => $pointsPerBlog,
        'points_redeem_rate' => $redeemRate,
        'points_max_redeem_percent' => $maxRedeemPercent,
        'points_min_redeem_threshold' => $minRedeemThreshold
    ];

    $stmt = $pdo->prepare("
        INSERT INTO site_settings (setting_key, setting_value)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = NOW()
    ");
    foreach ($settingsToUpdate as $key => $val) {
        $stmt->execute([$key, $val]);
    }

    sendJsonResponse(true, 'Rewards settings saved successfully!', $settingsToUpdate);
}
