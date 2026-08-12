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

// GET: Fetch all blog posts for admin
if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM blogs ORDER BY id DESC");
    $blogs = $stmt->fetchAll();
    sendJsonResponse(true, 'Admin blogs list', $blogs);
}

// POST: Add new blog article
if ($method === 'POST') {
    $input = getJsonInput();
    $title = trim($input['title'] ?? '');
    $category = trim($input['category'] ?? 'Recipes & Wellness');
    $author = trim($input['author'] ?? 'Mayil Agro Culinary Team');
    $excerpt = trim($input['excerpt'] ?? '');
    $content = trim($input['content'] ?? '');
    $image = trim($input['image'] ?? '/images/asafoetida_cake.webp');
    $isPublished = !empty($input['is_published']) ? 1 : 0;

    if (empty($title) || empty($content)) {
        sendJsonResponse(false, 'Blog title and content are required', null, 400);
    }

    $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $title), '-')) . '-' . rand(100, 999);

    $stmt = $pdo->prepare("
        INSERT INTO blogs (title, slug, author, category, excerpt, content, image, is_published) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $success = $stmt->execute([$title, $slug, $author, $category, $excerpt, $content, $image, $isPublished]);

    if ($success) {
        sendJsonResponse(true, 'Blog article created successfully', ['id' => $pdo->lastInsertId()], 201);
    } else {
        sendJsonResponse(false, 'Failed to create blog article', null, 500);
    }
}

// PUT: Update existing blog article
if ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);

    if (!$id) {
        sendJsonResponse(false, 'Blog ID required', null, 400);
    }

    $title = trim($input['title'] ?? '');
    $category = trim($input['category'] ?? 'Recipes & Wellness');
    $author = trim($input['author'] ?? 'Mayil Agro Culinary Team');
    $excerpt = trim($input['excerpt'] ?? '');
    $content = trim($input['content'] ?? '');
    $image = trim($input['image'] ?? '');
    $isPublished = isset($input['is_published']) ? intval($input['is_published']) : 1;

    $stmt = $pdo->prepare("
        UPDATE blogs 
        SET title = ?, category = ?, author = ?, excerpt = ?, content = ?, image = ?, is_published = ? 
        WHERE id = ?
    ");

    $success = $stmt->execute([$title, $category, $author, $excerpt, $content, $image, $isPublished, $id]);

    sendJsonResponse($success, $success ? 'Blog post updated successfully' : 'Failed to update blog post');
}

// DELETE: Delete blog article
if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? $_GET['id'] ?? 0);

    if (!$id) {
        sendJsonResponse(false, 'Blog ID required', null, 400);
    }

    $stmt = $pdo->prepare("DELETE FROM blogs WHERE id = ?");
    $success = $stmt->execute([$id]);

    sendJsonResponse($success, $success ? 'Blog article deleted' : 'Failed to delete blog article');
}
