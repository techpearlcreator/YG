<?php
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

if ($method === 'GET') {
    $stmt = $pdo->prepare("SELECT setting_key, setting_value FROM site_settings WHERE setting_key LIKE 'phonepe_%'");
    $stmt->execute();
    $rows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

    $settings = [
        'phonepe_merchant_id' => $rows['phonepe_merchant_id'] ?? 'PGTESTPAYUAT',
        'phonepe_salt_key' => $rows['phonepe_salt_key'] ?? '099eb0cd-02fe-4e5b-b05d-12ab0d804533',
        'phonepe_salt_index' => $rows['phonepe_salt_index'] ?? '1',
        'phonepe_env' => $rows['phonepe_env'] ?? 'SANDBOX'
    ];

    sendJsonResponse(true, 'PhonePe settings fetched', $settings);
}

if ($method === 'POST' || $method === 'PUT') {
    $input = getJsonInput();
    $merchantId = trim($input['phonepe_merchant_id'] ?? 'PGTESTPAYUAT');
    $saltKey = trim($input['phonepe_salt_key'] ?? '');
    $saltIndex = trim($input['phonepe_salt_index'] ?? '1');
    $env = strtoupper(trim($input['phonepe_env'] ?? 'SANDBOX'));

    if (empty($merchantId)) {
        sendJsonResponse(false, 'PhonePe Merchant ID is required', null, 400);
    }

    $settingsToUpdate = [
        'phonepe_merchant_id' => $merchantId,
        'phonepe_salt_key' => $saltKey,
        'phonepe_salt_index' => $saltIndex,
        'phonepe_env' => $env
    ];

    $stmt = $pdo->prepare("
        INSERT INTO site_settings (setting_key, setting_value) 
        VALUES (?, ?) 
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = NOW()
    ");

    foreach ($settingsToUpdate as $key => $val) {
        $stmt->execute([$key, $val]);
    }

    sendJsonResponse(true, 'PhonePe Gateway settings saved successfully!', $settingsToUpdate);
}
