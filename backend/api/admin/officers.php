<?php
/**
 * Officer account management — super_admin only. Officers are a restricted
 * admin role: a super_admin grants per-section access (and optionally
 * "own items only" within that section) via admin_permissions rows.
 */
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
if ($admin['role'] !== 'super_admin') {
    sendJsonResponse(false, 'Only the super admin can manage officer accounts.', null, 403);
}

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

const SECTIONS = ['products', 'categories', 'blogs', 'testimonials', 'pincodes', 'reviews', 'tickets', 'inquiries'];

function loadPermissions($pdo, $adminId) {
    $stmt = $pdo->prepare("SELECT section, can_access, own_only FROM admin_permissions WHERE admin_id = ?");
    $stmt->execute([$adminId]);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function savePermissions($pdo, $adminId, $permissions) {
    $pdo->prepare("DELETE FROM admin_permissions WHERE admin_id = ?")->execute([$adminId]);
    if (!is_array($permissions)) return;
    $stmt = $pdo->prepare("INSERT INTO admin_permissions (admin_id, section, can_access, own_only) VALUES (?, ?, ?, ?)");
    foreach ($permissions as $p) {
        $section = trim($p['section'] ?? '');
        if (!in_array($section, SECTIONS, true)) continue;
        $canAccess = !empty($p['can_access']) ? 1 : 0;
        $ownOnly = !empty($p['own_only']) ? 1 : 0;
        $stmt->execute([$adminId, $section, $canAccess, $ownOnly]);
    }
}

if ($method === 'GET') {
    $stmt = $pdo->query("SELECT id, username, email, name, role, is_active, last_login, created_at FROM admin_users WHERE role = 'officer' ORDER BY id DESC");
    $officers = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($officers as &$o) {
        $o['permissions'] = loadPermissions($pdo, $o['id']);
    }
    sendJsonResponse(true, 'Officers fetched', $officers);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $username = trim($input['username'] ?? '');
    $email = trim($input['email'] ?? '');
    $password = trim($input['password'] ?? '');
    $name = trim($input['name'] ?? '');
    $permissions = $input['permissions'] ?? [];

    if (empty($username) || empty($email) || empty($password) || empty($name)) {
        sendJsonResponse(false, 'Username, email, password, and name are required.', null, 400);
    }
    if (strlen($password) < 6) {
        sendJsonResponse(false, 'Password must be at least 6 characters.', null, 400);
    }

    try {
        $hash = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $pdo->prepare("INSERT INTO admin_users (username, email, password_hash, name, role, is_active) VALUES (?, ?, ?, ?, 'officer', 1)");
        $stmt->execute([$username, $email, $hash, $name]);
        $newId = $pdo->lastInsertId();
        savePermissions($pdo, $newId, $permissions);
        sendJsonResponse(true, 'Officer account created.', ['id' => $newId], 201);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            sendJsonResponse(false, 'That username or email is already in use.', null, 409);
        }
        sendJsonResponse(false, 'Database error creating officer: ' . $e->getMessage(), null, 500);
    }
}

if ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);
    if (!$id) {
        sendJsonResponse(false, 'Officer id is required.', null, 400);
    }

    $lookup = $pdo->prepare("SELECT * FROM admin_users WHERE id = ? AND role = 'officer'");
    $lookup->execute([$id]);
    $existing = $lookup->fetch();
    if (!$existing) {
        sendJsonResponse(false, 'Officer not found.', null, 404);
    }

    // Genuine partial update — a field left out of the request keeps its
    // existing value instead of resetting to blank, so a minimal
    // activate/deactivate toggle doesn't wipe (or fail on) name/email.
    $name = isset($input['name']) ? trim($input['name']) : $existing['name'];
    $email = isset($input['email']) ? trim($input['email']) : $existing['email'];
    $isActive = isset($input['is_active']) ? (intval($input['is_active']) ? 1 : 0) : intval($existing['is_active']);

    if (empty($name) || empty($email)) {
        sendJsonResponse(false, 'Name and email are required.', null, 400);
    }

    try {
        if (!empty($input['password'])) {
            if (strlen($input['password']) < 6) {
                sendJsonResponse(false, 'Password must be at least 6 characters.', null, 400);
            }
            $hash = password_hash($input['password'], PASSWORD_BCRYPT);
            $pdo->prepare("UPDATE admin_users SET name = ?, email = ?, is_active = ?, password_hash = ? WHERE id = ?")
                ->execute([$name, $email, $isActive, $hash, $id]);
        } else {
            $pdo->prepare("UPDATE admin_users SET name = ?, email = ?, is_active = ? WHERE id = ?")
                ->execute([$name, $email, $isActive, $id]);
        }

        if (isset($input['permissions'])) {
            savePermissions($pdo, $id, $input['permissions']);
        }

        // Deactivating an officer also kills their active sessions immediately
        // rather than waiting for token expiry.
        if (!$isActive) {
            $pdo->prepare("DELETE FROM admin_sessions WHERE admin_id = ?")->execute([$id]);
        }

        sendJsonResponse(true, 'Officer account updated.');
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            sendJsonResponse(false, 'That email is already in use.', null, 409);
        }
        sendJsonResponse(false, 'Database error updating officer: ' . $e->getMessage(), null, 500);
    }
}

if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? $_GET['id'] ?? 0);
    if (!$id) {
        sendJsonResponse(false, 'Officer id is required.', null, 400);
    }
    $lookup = $pdo->prepare("SELECT id FROM admin_users WHERE id = ? AND role = 'officer'");
    $lookup->execute([$id]);
    if (!$lookup->fetch()) {
        sendJsonResponse(false, 'Officer not found.', null, 404);
    }
    $pdo->prepare("DELETE FROM admin_users WHERE id = ?")->execute([$id]);
    sendJsonResponse(true, 'Officer account deleted.');
}
