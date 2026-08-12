<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

$pdo = getDBConnection();
$stmt = $pdo->query("SELECT * FROM home_testimonials WHERE is_active = 1 ORDER BY id DESC");
sendJsonResponse(true, 'Homepage testimonials fetched successfully', $stmt->fetchAll());
