<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$productId = isset($_GET['product_id']) ? trim($_GET['product_id']) : '';

$pdo = getDBConnection();
if ($productId) {
    $stmt = $pdo->prepare("SELECT * FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY id DESC");
    $stmt->execute([$productId]);
} else {
    $stmt = $pdo->query("SELECT * FROM reviews WHERE is_approved = 1 ORDER BY id DESC");
}

$reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
sendJsonResponse(true, 'Reviews retrieved', $reviews);
