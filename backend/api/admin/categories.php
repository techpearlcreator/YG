<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
requireSectionAccess($admin, 'categories');
$ownOnly = isOwnOnlyRestricted($admin, 'categories');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

// GET: Fetch all categories (used to populate the product form's category
// dropdown, including any categories created straight from that form)
if ($method === 'GET') {
    try {
        $whereClause = $ownOnly ? ('WHERE c.created_by_admin_id = ' . intval($admin['id'])) : '';
        $stmt = $pdo->query("
            SELECT c.*, COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p ON c.id = p.category_id AND p.is_active = 1
            {$whereClause}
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
            INSERT INTO categories (name, slug, description, created_by_admin_id, image)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([$name, $slug, $description ?: null, $admin['id'], $image ?: null]);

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

// PUT: Update an existing category
if ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);

    if (!$id) {
        sendJsonResponse(false, 'Category id is required', null, 400);
    }

    try {
        $lookup = $pdo->prepare("SELECT * FROM categories WHERE id = ?");
        $lookup->execute([$id]);
        $existing = $lookup->fetch();
        if (!$existing) {
            sendJsonResponse(false, 'Category not found', null, 404);
        }
        if ($ownOnly && intval($existing['created_by_admin_id']) !== intval($admin['id'])) {
            sendJsonResponse(false, 'You can only edit categories you created.', null, 403);
        }

        // Genuine partial update — a field left out of the request keeps its
        // existing value instead of being blanked, same fix already applied
        // to products.php after an omitted-field PUT wiped product #17.
        $name = isset($input['name']) ? trim($input['name']) : $existing['name'];
        $description = isset($input['description']) ? trim($input['description']) : $existing['description'];
        $image = isset($input['image']) ? trim($input['image']) : $existing['image'];

        if (empty($name)) {
            sendJsonResponse(false, 'Category name is required', null, 400);
        }

        $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $name), '-'));
        if (empty($slug)) {
            sendJsonResponse(false, 'Category name must contain at least one letter or number', null, 400);
        }

        $slugClash = $pdo->prepare("SELECT id FROM categories WHERE slug = ? AND id != ?");
        $slugClash->execute([$slug, $id]);
        if ($slugClash->fetch()) {
            sendJsonResponse(false, 'A different category already uses that name', null, 409);
        }

        $stmt = $pdo->prepare("UPDATE categories SET name = ?, slug = ?, description = ?, image = ? WHERE id = ?");
        $stmt->execute([$name, $slug, $description ?: null, $image ?: null, $id]);

        sendJsonResponse(true, 'Category updated successfully!');
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error updating category: ' . $e->getMessage(), null, 500);
    }
}

// DELETE: Remove a category — blocked if any active product still uses it,
// so deleting a category can never silently orphan real products.
if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? $_GET['id'] ?? 0);
    if (!$id) {
        sendJsonResponse(false, 'Category id is required', null, 400);
    }

    try {
        $lookup = $pdo->prepare("SELECT created_by_admin_id FROM categories WHERE id = ?");
        $lookup->execute([$id]);
        $existing = $lookup->fetch();
        if (!$existing) {
            sendJsonResponse(false, 'Category not found', null, 404);
        }
        if ($ownOnly && intval($existing['created_by_admin_id']) !== intval($admin['id'])) {
            sendJsonResponse(false, 'You can only delete categories you created.', null, 403);
        }

        $countStmt = $pdo->prepare("SELECT COUNT(*) AS c FROM products WHERE category_id = ? AND is_active = 1");
        $countStmt->execute([$id]);
        $productCount = intval($countStmt->fetch()['c']);
        if ($productCount > 0) {
            sendJsonResponse(false, "Cannot delete — {$productCount} active product(s) still use this category. Reassign or deactivate them first.", null, 409);
        }

        $pdo->prepare("DELETE FROM categories WHERE id = ?")->execute([$id]);
        sendJsonResponse(true, 'Category deleted successfully!');
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error deleting category: ' . $e->getMessage(), null, 500);
    }
}
