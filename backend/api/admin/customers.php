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

// GET: Fetch all customers with aggregate order stats
if ($method === 'GET') {
    $stmt = $pdo->query("
        SELECT u.id, u.name, u.phone, u.email, u.address, u.city, u.state, u.pincode,
               u.role, u.status, u.created_at,
               COUNT(o.id) AS total_orders,
               COALESCE(SUM(o.total_amount), 0) AS total_spent
        FROM users u
        LEFT JOIN orders o ON o.user_id = u.id
        WHERE u.role = 'customer'
        GROUP BY u.id
        ORDER BY u.id DESC
    ");
    $customers = $stmt->fetchAll();
    sendJsonResponse(true, 'Admin customers list', $customers);
}

// POST: Add new customer record
if ($method === 'POST') {
    $input = getJsonInput();
    $name = trim($input['name'] ?? '');
    $phone = trim($input['phone'] ?? '');
    $email = trim($input['email'] ?? '');
    $address = trim($input['address'] ?? '');
    $status = trim($input['status'] ?? 'active');

    if (empty($name) || empty($phone)) {
        sendJsonResponse(false, 'Customer name and phone are required', null, 400);
    }

    try {
        $stmt = $pdo->prepare("
            INSERT INTO users (name, phone, email, address, role, status)
            VALUES (?, ?, ?, ?, 'customer', ?)
        ");
        $success = $stmt->execute([$name, $phone, $email ?: null, $address, $status]);

        if ($success) {
            sendJsonResponse(true, 'Customer created successfully!', ['id' => $pdo->lastInsertId()], 201);
        } else {
            sendJsonResponse(false, 'Failed to create customer', null, 500);
        }
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error creating customer: ' . $e->getMessage(), null, 500);
    }
}

// PUT: Update existing customer (details or status toggle)
if ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);
    if (!$id) {
        sendJsonResponse(false, 'Customer ID required', null, 400);
    }

    $name = trim($input['name'] ?? '');
    $phone = trim($input['phone'] ?? '');
    $email = trim($input['email'] ?? '');
    $address = trim($input['address'] ?? '');
    $status = trim($input['status'] ?? 'active');

    try {
        $stmt = $pdo->prepare("
            UPDATE users
            SET name = ?, phone = ?, email = ?, address = ?, status = ?
            WHERE id = ?
        ");
        $success = $stmt->execute([$name, $phone, $email ?: null, $address, $status, $id]);

        sendJsonResponse($success, $success ? 'Customer updated successfully' : 'Failed to update customer');
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error updating customer: ' . $e->getMessage(), null, 500);
    }
}

// DELETE: Remove customer record
if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? $_GET['id'] ?? 0);
    if (!$id) {
        sendJsonResponse(false, 'Customer ID required', null, 400);
    }

    $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
    $success = $stmt->execute([$id]);

    sendJsonResponse($success, $success ? 'Customer deleted' : 'Failed to delete customer');
}
