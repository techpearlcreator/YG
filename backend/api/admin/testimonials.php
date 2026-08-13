<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
requireSectionAccess($admin, 'testimonials');
$ownOnly = isOwnOnlyRestricted($admin, 'testimonials');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

// GET: Fetch all homepage testimonials (including inactive, for admin management)
if ($method === 'GET') {
    $whereClause = $ownOnly ? ('WHERE created_by_admin_id = ' . intval($admin['id'])) : '';
    $stmt = $pdo->query("SELECT * FROM home_testimonials {$whereClause} ORDER BY id DESC");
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

    $stmt = $pdo->prepare("INSERT INTO home_testimonials (name, location, rating, comment, is_active, created_by_admin_id) VALUES (?, ?, ?, ?, ?, ?)");
    $success = $stmt->execute([$name, $location, $rating, $comment, $isActive, $admin['id']]);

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

    if (!$id) {
        sendJsonResponse(false, 'Testimonial ID is required', null, 400);
    }

    $lookup = $pdo->prepare("SELECT * FROM home_testimonials WHERE id = ?");
    $lookup->execute([$id]);
    $existing = $lookup->fetch();
    if (!$existing) {
        sendJsonResponse(false, 'Testimonial not found', null, 404);
    }
    if ($ownOnly && intval($existing['created_by_admin_id']) !== intval($admin['id'])) {
        sendJsonResponse(false, "You can only edit testimonials you created.", null, 403);
    }

    // Genuine partial update — a field left out of the request keeps its
    // existing value instead of resetting to a hardcoded default, same fix
    // already applied to products.php after an omitted-field PUT wiped
    // product #17's real data.
    $name = isset($input['name']) ? trim($input['name']) : $existing['name'];
    $location = isset($input['location']) ? (trim($input['location']) ?: 'Verified Customer') : $existing['location'];
    $rating = isset($input['rating']) ? intval($input['rating']) : intval($existing['rating']);
    $comment = isset($input['comment']) ? trim($input['comment']) : $existing['comment'];
    $isActive = isset($input['is_active']) ? (intval($input['is_active']) ? 1 : 0) : intval($existing['is_active']);

    if (empty($name) || empty($comment)) {
        sendJsonResponse(false, 'Name and comment are required', null, 400);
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
    if ($ownOnly) {
        $lookup = $pdo->prepare("SELECT created_by_admin_id FROM home_testimonials WHERE id = ?");
        $lookup->execute([$id]);
        $existing = $lookup->fetch();
        if (!$existing || intval($existing['created_by_admin_id']) !== intval($admin['id'])) {
            sendJsonResponse(false, "You can only delete testimonials you created.", null, 403);
        }
    }

    $stmt = $pdo->prepare("DELETE FROM home_testimonials WHERE id = ?");
    $success = $stmt->execute([$id]);

    sendJsonResponse($success, $success ? 'Testimonial deleted' : 'Failed to delete testimonial');
}
