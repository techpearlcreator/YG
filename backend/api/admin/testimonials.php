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

// GET: Fetch all homepage testimonials (including inactive, for admin management)
if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM home_testimonials ORDER BY id DESC");
    sendJsonResponse(true, 'Admin testimonials list', $stmt->fetchAll());
}

// POST: Add new testimonial
if ($method === 'POST') {
    $input = getJsonInput();
    $name = trim($input['name'] ?? '');
    $location = trim($input['location'] ?? '') ?: 'Verified Customer';
    $rating = intval($input['rating'] ?? 5);
    $comment = trim($input['comment'] ?? '');
    $isActive = isset($input['is_active']) ? (intval($input['is_active']) ? 1 : 0) : 1;

    if (empty($name) || empty($comment)) {
        sendJsonResponse(false, 'Name and comment are required', null, 400);
    }
    if ($rating < 1 || $rating > 5) {
        sendJsonResponse(false, 'Rating must be between 1 and 5', null, 400);
    }

    $stmt = $pdo->prepare("INSERT INTO home_testimonials (name, location, rating, comment, is_active) VALUES (?, ?, ?, ?, ?)");
    $success = $stmt->execute([$name, $location, $rating, $comment, $isActive]);

    if ($success) {
        sendJsonResponse(true, 'Testimonial created successfully!', ['id' => $pdo->lastInsertId()], 201);
    } else {
        sendJsonResponse(false, 'Failed to create testimonial', null, 500);
    }
}

// PUT: Update existing testimonial
if ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);
    $name = trim($input['name'] ?? '');
    $location = trim($input['location'] ?? '') ?: 'Verified Customer';
    $rating = intval($input['rating'] ?? 5);
    $comment = trim($input['comment'] ?? '');
    $isActive = isset($input['is_active']) ? (intval($input['is_active']) ? 1 : 0) : 1;

    if (!$id || empty($name) || empty($comment)) {
        sendJsonResponse(false, 'Testimonial ID, name, and comment are required', null, 400);
    }
    if ($rating < 1 || $rating > 5) {
        sendJsonResponse(false, 'Rating must be between 1 and 5', null, 400);
    }

    $stmt = $pdo->prepare("UPDATE home_testimonials SET name = ?, location = ?, rating = ?, comment = ?, is_active = ? WHERE id = ?");
    $success = $stmt->execute([$name, $location, $rating, $comment, $isActive, $id]);

    sendJsonResponse($success, $success ? 'Testimonial updated successfully' : 'Failed to update testimonial');
}

// DELETE: Remove a testimonial
if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? $_GET['id'] ?? 0);
    if (!$id) {
        sendJsonResponse(false, 'Testimonial ID required', null, 400);
    }

    $stmt = $pdo->prepare("DELETE FROM home_testimonials WHERE id = ?");
    $success = $stmt->execute([$id]);

    sendJsonResponse($success, $success ? 'Testimonial deleted' : 'Failed to delete testimonial');
}
