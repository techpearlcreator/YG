<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

$pdo = getDBConnection();

$category = $_GET['category'] ?? '';
$search = trim($_GET['search'] ?? '');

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
$blogs = $stmt->fetchAll();

sendJsonResponse(true, 'Blogs fetched successfully', $blogs);
