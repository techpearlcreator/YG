<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

$pdo = getDBConnection();

$stmt = $pdo->query("
    SELECT c.*, COUNT(p.id) AS product_count 
    FROM categories c 
    LEFT JOIN products p ON c.id = p.category_id AND p.is_active = 1 
    GROUP BY c.id 
    ORDER BY c.id ASC
");
$categories = $stmt->fetchAll();

sendJsonResponse(true, 'Categories fetched successfully', $categories);
