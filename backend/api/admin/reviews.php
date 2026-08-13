<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../helpers/rating.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
requireSectionAccess($admin, 'reviews');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM reviews ORDER BY id DESC");
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    sendJsonResponse(true, 'Admin reviews list', $reviews);
} elseif ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);
    $isApproved = intval($input['is_approved'] ?? 0);

    if (!$id) {
        sendJsonResponse(false, 'Invalid review ID', null, 400);
    }

    $productStmt = $pdo->prepare("SELECT product_id FROM reviews WHERE id = ?");
    $productStmt->execute([$id]);
    $review = $productStmt->fetch();

    $stmt = $pdo->prepare("UPDATE reviews SET is_approved = ? WHERE id = ?");
    $stmt->execute([$isApproved, $id]);

    if ($review) {
        recalculateProductRating($pdo, $review['product_id']);
    }

    sendJsonResponse(true, 'Review status updated');
} elseif ($method === 'DELETE') {
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    if (!$id) {
        sendJsonResponse(false, 'Invalid review ID', null, 400);
    }

    $productStmt = $pdo->prepare("SELECT product_id FROM reviews WHERE id = ?");
    $productStmt->execute([$id]);
    $review = $productStmt->fetch();

    $stmt = $pdo->prepare("DELETE FROM reviews WHERE id = ?");
    $stmt->execute([$id]);

    if ($review) {
        recalculateProductRating($pdo, $review['product_id']);
    }

    sendJsonResponse(true, 'Review deleted');
} else {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}
