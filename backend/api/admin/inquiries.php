<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
requireSectionAccess($admin, 'inquiries');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $type = $_GET['type'] ?? 'whitelabel';
    if ($type === 'contact') {
        $stmt = $pdo->query("SELECT * FROM contact_messages ORDER BY id DESC");
        $data = $stmt->fetchAll();
    } else {
        // admin_notes aliased to `notes` — that's the field name the admin
        // dashboard's inquiry form already reads/writes.
        $stmt = $pdo->query("SELECT *, admin_notes AS notes FROM white_label_inquiries ORDER BY id DESC");
        $data = $stmt->fetchAll();
    }
    sendJsonResponse(true, "Inquiries list ({$type})", $data);
}

if ($method === 'PUT' || $method === 'POST') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);
    $status = trim($input['status'] ?? '');
    $type = trim($input['type'] ?? 'whitelabel');
    $notes = array_key_exists('notes', $input) ? trim($input['notes']) : null;

    if (!$id || empty($status)) {
        sendJsonResponse(false, 'Inquiry ID and new status required', null, 400);
    }

    if ($type === 'contact') {
        $stmt = $pdo->prepare("UPDATE contact_messages SET status = ? WHERE id = ?");
        $success = $stmt->execute([$status, $id]);
    } elseif ($notes !== null) {
        $stmt = $pdo->prepare("UPDATE white_label_inquiries SET status = ?, admin_notes = ? WHERE id = ?");
        $success = $stmt->execute([$status, $notes, $id]);
    } else {
        $stmt = $pdo->prepare("UPDATE white_label_inquiries SET status = ? WHERE id = ?");
        $success = $stmt->execute([$status, $id]);
    }

    sendJsonResponse($success, $success ? "Inquiry status updated to '{$status}'" : 'Failed to update status');
}
