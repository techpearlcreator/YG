<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$pdo = getDBConnection();

$category = $_GET['category'] ?? '';
$search = trim($_GET['search'] ?? '');
$mineOnly = isset($_GET['mine']) && $_GET['mine'] === '1';

$currentUser = verifyCustomerSession();

if ($mineOnly) {
    // "My Submissions" — a customer checking the status of posts they wrote,
    // including pending/rejected ones a public visitor should never see.
    if (!$currentUser) {
        sendJsonResponse(false, 'Please log in to view your submissions.', null, 401);
    }
    $stmt = $pdo->prepare("SELECT * FROM blogs WHERE submitted_by_user_id = ? ORDER BY id DESC");
    $stmt->execute([$currentUser['id']]);
    $blogs = $stmt->fetchAll(PDO::FETCH_ASSOC);
} else {
    $whereClause = ["is_published = 1"];
    $params = [];

    if (!empty($category) && $category !== 'All') {
        $whereClause[] = "category = ?";
        $params[] = $category;
    }

    if (!empty($search)) {
        $whereClause[] = "(title LIKE ? OR content LIKE ? OR excerpt LIKE ?)";
        $wildcard = "%{$search}%";
        $params[] = $wildcard;
        $params[] = $wildcard;
        $params[] = $wildcard;
    }

    $sql = "SELECT * FROM blogs WHERE " . implode(" AND ", $whereClause) . " ORDER BY id DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $blogs = $stmt->fetchAll(PDO::FETCH_ASSOC);
}

// Like counts are always public; "liked_by_me" only resolves when the
// caller sends a valid customer bearer token — anonymous requests just
// don't get that flag, the rest of the response is unaffected.
$likeCountStmt = $pdo->prepare("SELECT COUNT(*) AS c FROM blog_likes WHERE blog_id = ?");
$likedStmt = $currentUser ? $pdo->prepare("SELECT 1 FROM blog_likes WHERE blog_id = ? AND user_id = ?") : null;

foreach ($blogs as &$b) {
    $likeCountStmt->execute([$b['id']]);
    $b['likes_count'] = intval($likeCountStmt->fetch()['c']);
    $b['liked_by_me'] = false;
    if ($likedStmt) {
        $likedStmt->execute([$b['id'], $currentUser['id']]);
        $b['liked_by_me'] = (bool)$likedStmt->fetch();
    }
}

sendJsonResponse(true, 'Blogs fetched successfully', $blogs);
