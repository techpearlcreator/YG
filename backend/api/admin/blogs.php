<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
requireSectionAccess($admin, 'blogs');
$ownOnly = isOwnOnlyRestricted($admin, 'blogs');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

// GET: Fetch all blog posts for admin
if ($method === 'GET') {
    $whereClause = $ownOnly ? ('WHERE created_by_admin_id = ' . intval($admin['id'])) : '';
    $stmt = $pdo->query("SELECT * FROM blogs {$whereClause} ORDER BY id DESC");
    $blogs = $stmt->fetchAll();
    sendJsonResponse(true, 'Admin blogs list', $blogs);
}

// POST: Add new blog article
if ($method === 'POST') {
    $input = getJsonInput();
    $title = trim($input['title'] ?? '');
    $category = trim($input['category'] ?? 'Recipes & Wellness');
    $author = trim($input['author'] ?? 'Mayil Agro Culinary Team');
    $excerpt = trim($input['excerpt'] ?? '');
    $content = trim($input['content'] ?? '');
    $image = trim($input['image'] ?? '/images/asafoetida_cake.webp');
    $isPublished = !empty($input['is_published']) ? 1 : 0;

    if (empty($title) || empty($content)) {
        sendJsonResponse(false, 'Blog title and content are required', null, 400);
    }

    $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $title), '-')) . '-' . rand(100, 999);

    $stmt = $pdo->prepare("
        INSERT INTO blogs (title, slug, author, category, created_by_admin_id, excerpt, content, image, is_published)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $success = $stmt->execute([$title, $slug, $author, $category, $admin['id'], $excerpt, $content, $image, $isPublished]);

    if ($success) {
        sendJsonResponse(true, 'Blog article created successfully', ['id' => $pdo->lastInsertId()], 201);
    } else {
        sendJsonResponse(false, 'Failed to create blog article', null, 500);
    }
}

// PUT: Update existing blog article — or, if `moderate` is set, approve/
// reject a customer-submitted post instead of doing a full field edit.
if ($method === 'PUT') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? 0);

    if (!$id) {
        sendJsonResponse(false, 'Blog ID required', null, 400);
    }
    if ($ownOnly) {
        $lookup = $pdo->prepare("SELECT created_by_admin_id FROM blogs WHERE id = ?");
        $lookup->execute([$id]);
        $existing = $lookup->fetch();
        if (!$existing || intval($existing['created_by_admin_id']) !== intval($admin['id'])) {
            sendJsonResponse(false, "You can only edit blog posts you created.", null, 403);
        }
    }

    if (isset($input['moderate'])) {
        $decision = $input['moderate'] === 'approve' ? 'approved' : 'rejected';
        $blogStmt = $pdo->prepare("SELECT submitted_by_user_id, status FROM blogs WHERE id = ?");
        $blogStmt->execute([$id]);
        $blog = $blogStmt->fetch();
        if (!$blog) {
            sendJsonResponse(false, 'Blog post not found', null, 404);
        }

        $pdo->beginTransaction();
        try {
            $isPublished = $decision === 'approved' ? 1 : 0;
            $pdo->prepare("UPDATE blogs SET status = ?, is_published = ? WHERE id = ?")
                ->execute([$decision, $isPublished, $id]);

            // Award points once, only on approval of a real customer
            // submission — re-approving an already-approved post (or
            // approving an admin-authored one with no submitter) is a no-op.
            if ($decision === 'approved' && $blog['submitted_by_user_id'] && $blog['status'] !== 'approved') {
                $settingStmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = 'points_per_blog'");
                $settingStmt->execute();
                $points = intval(($settingStmt->fetch()['setting_value']) ?? 50);

                $pdo->prepare("INSERT INTO points_ledger (user_id, delta, reason, reference_id) VALUES (?, ?, 'blog_approved', ?)")
                    ->execute([$blog['submitted_by_user_id'], $points, $id]);
                $pdo->prepare("UPDATE users SET points_balance = points_balance + ? WHERE id = ?")
                    ->execute([$points, $blog['submitted_by_user_id']]);
            }

            $pdo->commit();
            sendJsonResponse(true, $decision === 'approved' ? 'Blog post approved and published.' : 'Blog post rejected.');
        } catch (Exception $e) {
            $pdo->rollBack();
            sendJsonResponse(false, 'Failed to moderate blog post: ' . $e->getMessage(), null, 500);
        }
    }

    $title = trim($input['title'] ?? '');
    $category = trim($input['category'] ?? 'Recipes & Wellness');
    $author = trim($input['author'] ?? 'Mayil Agro Culinary Team');
    $excerpt = trim($input['excerpt'] ?? '');
    $content = trim($input['content'] ?? '');
    $image = trim($input['image'] ?? '');
    $isPublished = isset($input['is_published']) ? intval($input['is_published']) : 1;

    $stmt = $pdo->prepare("
        UPDATE blogs 
        SET title = ?, category = ?, author = ?, excerpt = ?, content = ?, image = ?, is_published = ? 
        WHERE id = ?
    ");

    $success = $stmt->execute([$title, $category, $author, $excerpt, $content, $image, $isPublished, $id]);

    sendJsonResponse($success, $success ? 'Blog post updated successfully' : 'Failed to update blog post');
}

// DELETE: Delete blog article
if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = intval($input['id'] ?? $_GET['id'] ?? 0);

    if (!$id) {
        sendJsonResponse(false, 'Blog ID required', null, 400);
    }
    if ($ownOnly) {
        $lookup = $pdo->prepare("SELECT created_by_admin_id FROM blogs WHERE id = ?");
        $lookup->execute([$id]);
        $existing = $lookup->fetch();
        if (!$existing || intval($existing['created_by_admin_id']) !== intval($admin['id'])) {
            sendJsonResponse(false, "You can only delete blog posts you created.", null, 403);
        }
    }

    $stmt = $pdo->prepare("DELETE FROM blogs WHERE id = ?");
    $success = $stmt->execute([$id]);

    sendJsonResponse($success, $success ? 'Blog article deleted' : 'Failed to delete blog article');
}
