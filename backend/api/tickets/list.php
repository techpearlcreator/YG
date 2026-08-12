<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

try {
    $pdo = getDBConnection();
    $stmt = $pdo->query("SELECT * FROM support_tickets ORDER BY created_at DESC");
    $tickets = $stmt->fetchAll();
    sendJsonResponse(true, 'Tickets retrieved successfully', $tickets);
} catch (Exception $e) {
    sendJsonResponse(false, 'Database error: ' . $e->getMessage(), null, 500);
}
