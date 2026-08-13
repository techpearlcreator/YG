<?php
/**
 * Customer blog submission — requires a verified customer session (not a
 * client-trusted user_id) since an approved submission earns real points.
 * Inserts as status='pending', is_published=0; only admin approval
 * (backend/api/admin/blogs.php) makes it publicly visible.
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$user = verifyCustomerSession();
if (!$user) {
    sendJsonResponse(false, 'Please log in to submit a blog post.', null, 401);
}

$input = getJsonInput();
$title = trim($input['title'] ?? '');
$excerpt = trim($input['excerpt'] ?? '');
$content = trim($input['content'] ?? '');
$image = trim($input['image'] ?? '');
$category = trim($input['category'] ?? 'Recipes & Wellness');

if (empty($title) || empty($excerpt) || empty($content)) {
    sendJsonResponse(false, 'Title, excerpt, and content are required.', null, 400);
}

$pdo = getDBConnection();
$slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $title), '-')) . '-' . rand(100, 999);

$stmt = $pdo->prepare("
    INSERT INTO blogs (title, slug, author, category, submitted_by_user_id, status, excerpt, content, image, is_published)
    VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, 0)
");
$success = $stmt->execute([$title, $slug, $user['name'], $category, $user['id'], $excerpt, $content, $image ?: null]);

if ($success) {
    sendJsonResponse(true, 'Thanks! Your blog post has been submitted and will appear after admin approval.', ['id' => $pdo->lastInsertId()], 201);
} else {
    sendJsonResponse(false, 'Failed to submit blog post.', null, 500);
}
