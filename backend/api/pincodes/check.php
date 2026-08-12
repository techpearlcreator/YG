<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

$pdo = getDBConnection();

$pincode = trim($_GET['pincode'] ?? '');

if (empty($pincode)) {
    sendJsonResponse(false, 'Pincode parameter is required', null, 400);
}

$stmt = $pdo->prepare("SELECT * FROM pincodes WHERE pincode = ?");
$stmt->execute([$pincode]);
$data = $stmt->fetch();

if ($data) {
    sendJsonResponse(true, 'Pincode details fetched successfully', [
        'pincode' => $data['pincode'],
        'city' => $data['city'],
        'state' => $data['state'],
        'is_serviceable' => (bool)$data['is_serviceable'],
        'delivery_days' => intval($data['delivery_days']),
        'shipping_fee' => floatval($data['shipping_fee'])
    ]);
} else {
    // Default fallback calculation if pincode is not explicitly blacklisted
    sendJsonResponse(true, 'Standard delivery available', [
        'pincode' => $pincode,
        'city' => 'India Standard Zone',
        'state' => 'India',
        'is_serviceable' => true,
        'delivery_days' => 5,
        'shipping_fee' => 0.00
    ]);
}
