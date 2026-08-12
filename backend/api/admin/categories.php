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

// GET: Fetch all categories (used to populate the product form's category
// dropdown, including any categories created straight from that form)
if ($method === 'GET') {
    try {
        $stmt = $pdo->query("
            SELECT c.*, COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p ON c.id = p.category_id AND p.is_active = 1
            GROUP BY c.id
            ORDER BY c.name ASC
        ");
        sendJsonResponse(true, 'Categories fetched successfully', $stmt->fetchAll());
    } catch (Exception $e) {
        sendJsonResponse(false, 'Failed to fetch categories: ' . $e->getMessage(), null, 500);
    }
}

// POST: Create a new category (the "+ Add New Category" option in the
// product form's category select posts here)
if ($method === 'POST') {
    $input = getJsonInput();
    $name = trim($input['name'] ?? '');
    $description = trim($input['description'] ?? '');
    $image = trim($input['image'] ?? '');

    if (empty($name)) {
        sendJsonResponse(false, 'Category name is required', null, 400);
    }

    $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $name), '-'));
    if (empty($slug)) {
        sendJsonResponse(false, 'Category name must contain at least one letter or number', null, 400);
    }

    try {
        $existing = $pdo->prepare("SELECT id FROM categories WHERE slug = ?");
        $existing->execute([$slug]);
        if ($existing->fetch()) {
            sendJsonResponse(false, 'A category with that name already exists', null, 409);
        }

        $stmt = $pdo->prepare("
            INSERT INTO categories (name, slug, description, image)
            VALUES (?, ?, ?, ?)
        ");
        $stmt->execute([$name, $slug, $description ?: null, $image ?: null]);

        sendJsonResponse(true, 'Category created successfully!', [
            'id' => $pdo->lastInsertId(),
            'name' => $name,
            'slug' => $slug,
            'description' => $description,
            'image' => $image,
            'product_count' => 0
        ], 201);
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error creating category: ' . $e->getMessage(), null, 500);
    }
}
