<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
requireSectionAccess($admin, 'pincodes');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

// GET: Fetch all pincodes
if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM pincodes ORDER BY id DESC");
    $pincodes = $stmt->fetchAll();
    sendJsonResponse(true, 'Pincodes fetched successfully', $pincodes);
}

// POST: Add new pincode
if ($method === 'POST') {
    $input = getJsonInput();
    $pincode = trim($input['pincode'] ?? '');
    $city = trim($input['city'] ?? '');
    $state = trim($input['state'] ?? 'Tamil Nadu');
    $isServiceable = isset($input['is_serviceable']) ? intval($input['is_serviceable']) : 1;
    $deliveryDays = intval($input['delivery_days'] ?? 3);
    $shippingFee = floatval($input['shipping_fee'] ?? 0);

    if (empty($pincode) || empty($city)) {
        sendJsonResponse(false, 'Pincode and city are required', null, 400);
    }

    $stmt = $pdo->prepare("
        INSERT INTO pincodes (pincode, city, state, is_serviceable, delivery_days, shipping_fee) 
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
            city = VALUES(city), 
            state = VALUES(state), 
            is_serviceable = VALUES(is_serviceable), 
            delivery_days = VALUES(delivery_days), 
            shipping_fee = VALUES(shipping_fee)
    ");

    $success = $stmt->execute([$pincode, $city, $state, $isServiceable, $deliveryDays, $shippingFee]);

    if ($success) {
        sendJsonResponse(true, 'Pincode saved successfully', ['id' => $pdo->lastInsertId()], 201);
    } else {
        sendJsonResponse(false, 'Failed to save pincode', null, 500);
    }
}

// PUT: Update an existing pincode by its real DB id — POST's
// INSERT...ON DUPLICATE KEY UPDATE is keyed on the `pincode` column, so
// editing the digits of an existing row there would silently INSERT a new
// row for the new number and leave the original row untouched instead of
// updating it.
if ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);
    $pincode = trim($input['pincode'] ?? '');
    $city = trim($input['city'] ?? '');
    $state = trim($input['state'] ?? 'Tamil Nadu');
    $isServiceable = isset($input['is_serviceable']) ? intval($input['is_serviceable']) : 1;
    $deliveryDays = intval($input['delivery_days'] ?? 3);
    $shippingFee = floatval($input['shipping_fee'] ?? 0);

    if (!$id || empty($pincode) || empty($city)) {
        sendJsonResponse(false, 'Pincode ID, pincode, and city are required', null, 400);
    }

    $existsStmt = $pdo->prepare("SELECT id FROM pincodes WHERE id = ?");
    $existsStmt->execute([$id]);
    if (!$existsStmt->fetch()) {
        sendJsonResponse(false, 'Pincode rule not found', null, 404);
    }

    $collisionStmt = $pdo->prepare("SELECT id FROM pincodes WHERE pincode = ? AND id != ?");
    $collisionStmt->execute([$pincode, $id]);
    if ($collisionStmt->fetch()) {
        sendJsonResponse(false, "Pincode {$pincode} is already used by another rule", null, 409);
    }

    $stmt = $pdo->prepare("
        UPDATE pincodes
        SET pincode = ?, city = ?, state = ?, is_serviceable = ?, delivery_days = ?, shipping_fee = ?
        WHERE id = ?
    ");
    $success = $stmt->execute([$pincode, $city, $state, $isServiceable, $deliveryDays, $shippingFee, $id]);

    sendJsonResponse($success, $success ? 'Pincode updated successfully' : 'Failed to update pincode');
}

// DELETE: Remove pincode entry
if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? $_GET['id'] ?? 0);

    if (!$id) {
        sendJsonResponse(false, 'Pincode ID required', null, 400);
    }

    $stmt = $pdo->prepare("DELETE FROM pincodes WHERE id = ?");
    $success = $stmt->execute([$id]);

    sendJsonResponse($success, $success ? 'Pincode deleted' : 'Failed to delete pincode');
}
