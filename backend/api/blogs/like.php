<?php
/**
 * Toggle a like on a blog post. Requires a verified customer session — the
 * UNIQUE(blog_id, user_id) constraint on blog_likes is the real guarantee
 * against double-likes/races, this is just the app-level toggle logic.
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
    sendJsonResponse(false, 'Please log in to like a post.', null, 401);
}

$input = getJsonInput();
$blogId = intval($input['blog_id'] ?? 0);
if (!$blogId) {
    sendJsonResponse(false, 'blog_id is required.', null, 400);
}

$pdo = getDBConnection();

$check = $pdo->prepare("SELECT id FROM blog_likes WHERE blog_id = ? AND user_id = ?");
$check->execute([$blogId, $user['id']]);
$existing = $check->fetch();

if ($existing) {
    $pdo->prepare("DELETE FROM blog_likes WHERE id = ?")->execute([$existing['id']]);
    $liked = false;
} else {
    try {
        $pdo->prepare("INSERT INTO blog_likes (blog_id, user_id) VALUES (?, ?)")->execute([$blogId, $user['id']]);
        $liked = true;
    } catch (PDOException $e) {
        // Unique constraint race (double-click) — treat as already liked.
        $liked = true;
    }
}

$countStmt = $pdo->prepare("SELECT COUNT(*) AS c FROM blog_likes WHERE blog_id = ?");
$countStmt->execute([$blogId]);
$count = intval($countStmt->fetch()['c']);

sendJsonResponse(true, $liked ? 'Liked!' : 'Like removed', ['liked' => $liked, 'likes_count' => $count]);
