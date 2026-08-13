<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
requireSectionAccess($admin, 'tickets');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

// GET: Fetch all support tickets (chatbot-raised order disputes/escalations)
if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM support_tickets ORDER BY created_at DESC");
    sendJsonResponse(true, 'Admin tickets list', $stmt->fetchAll());
}

// PUT: Update a ticket's verification status and admin notes
if ($method === 'PUT') {
    $input = getJsonInput();
    $id = trim($input['id'] ?? '');
    $status = trim($input['status'] ?? '');
    $adminNotes = array_key_exists('admin_notes', $input) ? trim($input['admin_notes']) : null;

    if (empty($id) || empty($status)) {
        sendJsonResponse(false, 'Ticket ID and status are required', null, 400);
    }

    if ($adminNotes !== null) {
        $stmt = $pdo->prepare("UPDATE support_tickets SET status = ?, admin_notes = ? WHERE id = ?");
        $success = $stmt->execute([$status, $adminNotes, $id]);
    } else {
        $stmt = $pdo->prepare("UPDATE support_tickets SET status = ? WHERE id = ?");
        $success = $stmt->execute([$status, $id]);
    }

    sendJsonResponse($success, $success ? 'Ticket updated successfully' : 'Failed to update ticket');
}
