<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}
requireSectionAccess($admin, 'products');
$ownOnly = isOwnOnlyRestricted($admin, 'products');

$pdo = getDBConnection();
$method = $_SERVER['REQUEST_METHOD'];

function hasNegativeVariantPrice($variants) {
    if (!is_array($variants)) return false;
    foreach ($variants as $v) {
        if (floatval($v['mrp'] ?? 0) < 0 || floatval($v['price'] ?? $v['sale_price'] ?? 0) < 0) {
            return true;
        }
    }
    return false;
}

// Replaces a product's specification rows wholesale. Keys are stored as-is
// (the frontend's camelCase spec names: speciality, weight, ingredientType,
// brand, form, ageRange, netQuantity, countryOfOrigin) so detail.php's
// spec_key => spec_value read-back matches what the storefront expects.
function saveProductSpecifications($pdo, $productId, $specs) {
    $pdo->prepare("DELETE FROM product_specifications WHERE product_id = ?")->execute([$productId]);
    if (!is_array($specs) || empty($specs)) return;
    $stmt = $pdo->prepare("INSERT INTO product_specifications (product_id, spec_key, spec_value) VALUES (?, ?, ?)");
    foreach ($specs as $key => $value) {
        $value = trim((string)$value);
        if ($value === '') continue;
        $stmt->execute([$productId, $key, $value]);
    }
}

// GET: Fetch all products for admin (deleted/deactivated products are hidden
// by default, matching the storefront — pass ?include_inactive=1 to see them)
if ($method === 'GET') {
    try {
        $includeInactive = isset($_GET['include_inactive']) && $_GET['include_inactive'] === '1';
        $filters = $includeInactive ? [] : ['p.is_active = 1'];
        if ($ownOnly) {
            $filters[] = 'p.created_by_admin_id = ' . intval($admin['id']);
        }
        $whereClause = $filters ? ('WHERE ' . implode(' AND ', $filters)) : '';
        $stmt = $pdo->query("
            SELECT p.*, c.name AS category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            {$whereClause}
            ORDER BY p.id DESC
        ");
        $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Decode JSON fields for structured frontend consumption
        $specStmt = $pdo->prepare("SELECT spec_key, spec_value FROM product_specifications WHERE product_id = ?");
        foreach ($products as &$p) {
            // The joined column is `category_name`, but every consumer of this
            // response (the admin product table, and the edit form's category
            // dropdown pre-fill) reads `category` — the same field name the
            // public list.php already exposes. Without this, `category` was
            // always undefined here, so the table silently showed "Asafoetida"
            // for every product, and — worse — the edit form's dropdown
            // pre-filled to "Asafoetida" too, meaning re-saving any product
            // without manually re-picking its real category would have
            // actually overwritten it in the database.
            $p['category'] = $p['category_name'];
            if (!empty($p['variants_json'])) {
                $decoded = json_decode($p['variants_json'], true);
                if (is_array($decoded)) {
                    $p['variants'] = $decoded;
                }
            }
            if (!empty($p['gallery_json'])) {
                $decodedGallery = json_decode($p['gallery_json'], true);
                if (is_array($decodedGallery)) {
                    $p['galleryImages'] = $decodedGallery;
                }
            }
            if (!empty($p['combo_items_json'])) {
                $decodedCombo = json_decode($p['combo_items_json'], true);
                if (is_array($decodedCombo)) {
                    $p['comboItems'] = $decodedCombo;
                }
            }
            // Read back product_specifications so the edit form (Brand,
            // Speciality, etc.) is pre-filled with what was actually saved
            // instead of resetting to hardcoded defaults on every edit.
            $specStmt->execute([$p['id']]);
            $specs = [];
            foreach ($specStmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
                $specs[$row['spec_key']] = $row['spec_value'];
            }
            $p['specifications'] = $specs;
            // Standardize price fields for frontend compatibility
            $p['price'] = floatval($p['sale_price'] ?? $p['price'] ?? 0);
            $p['mrp'] = floatval($p['mrp'] ?? 0);
            $p['available'] = intval($p['stock_quantity'] ?? $p['available'] ?? 100);
            $p['sold'] = intval($p['sold_quantity'] ?? $p['sold'] ?? 0);
            $p['isCombo'] = (bool)($p['is_combo'] ?? false);
        }

        sendJsonResponse(true, 'Admin product list', $products);
    } catch (Exception $e) {
        sendJsonResponse(false, 'Failed to fetch products: ' . $e->getMessage(), null, 500);
    }
}

// POST: Add new product
if ($method === 'POST') {
    $input = getJsonInput();
    $sku = trim($input['sku'] ?? $input['id'] ?? ('yg-sku-' . rand(100, 999)));
    $name = trim($input['name'] ?? '');
    $categoryId = intval($input['category_id'] ?? 2);
    $description = trim($input['description'] ?? '');
    $mrp = floatval($input['mrp'] ?? 0);
    $salePrice = floatval($input['sale_price'] ?? $input['price'] ?? 0);
    $pointsValue = max(0, intval($input['points_value'] ?? 0));
    $discountPercent = intval($input['discount'] ?? $input['discount_percent'] ?? 0);
    $stockQuantity = intval($input['available'] ?? $input['stock_quantity'] ?? 100);
    $soldQuantity = intval($input['sold'] ?? $input['sold_quantity'] ?? 0);
    $badge = trim($input['badge'] ?? '');
    $image = trim($input['image'] ?? '/images/asafoetida_cake.webp');
    $videoUrl = trim($input['video_url'] ?? '') ?: null;
    $isHotSelling = !empty($input['is_hot_selling']) ? 1 : 0;
    $isCombo = !empty($input['isCombo']) || !empty($input['is_combo']) ? 1 : 0;
    $isActive = isset($input['is_active']) ? intval($input['is_active']) : 1;
    $variantsJson = isset($input['variants']) ? json_encode($input['variants']) : null;
    $galleryJson = isset($input['galleryImages']) ? json_encode($input['galleryImages']) : null;
    $comboItemsJson = ($isCombo && !empty($input['comboItems'])) ? json_encode($input['comboItems']) : null;

    if (empty($name) || $salePrice <= 0) {
        sendJsonResponse(false, 'Product name and valid sale price are required', null, 400);
    }
    if ($mrp < 0 || $salePrice < 0 || hasNegativeVariantPrice($input['variants'] ?? null)) {
        sendJsonResponse(false, 'Price cannot be negative', null, 400);
    }

    $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $name), '-'));

    try {
        $stmt = $pdo->prepare("
            INSERT INTO products
            (sku, name, slug, category_id, created_by_admin_id, description, mrp, sale_price, points_value, discount_percent, stock_quantity, sold_quantity, badge, image, gallery_json, video_url, variants_json, combo_items_json, is_hot_selling, is_combo, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $success = $stmt->execute([
            $sku, $name, $slug, $categoryId, $admin['id'], $description, $mrp, $salePrice, $pointsValue,
            $discountPercent, $stockQuantity, $soldQuantity, $badge, $image, $galleryJson, $videoUrl, $variantsJson, $comboItemsJson, $isHotSelling, $isCombo, $isActive
        ]);

        if ($success) {
            $newId = $pdo->lastInsertId();
            saveProductSpecifications($pdo, $newId, $input['specifications'] ?? []);
            sendJsonResponse(true, 'Product created successfully!', ['id' => $newId, 'sku' => $sku], 201);
        } else {
            sendJsonResponse(false, 'Failed to create product', null, 500);
        }
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error creating product: ' . $e->getMessage(), null, 500);
    }
}

// PUT: Update existing product — a genuine partial update. Any field the
// caller doesn't include keeps its current database value rather than
// resetting to a hardcoded default; the previous behavior silently blanked
// out image/description/stock/etc. on any request that didn't happen to
// include every single field (e.g. a minimal {id, points_value} call),
// which is exactly the kind of accident this must never allow again.
if ($method === 'PUT') {
    $input = getJsonInput();
    $rawId = trim($input['id'] ?? $input['sku'] ?? '');
    if (empty($rawId)) {
        sendJsonResponse(false, 'Product ID or SKU required', null, 400);
    }

    try {
        // Resolve the real row up front instead of trusting id-or-sku blindly:
        // an admin who edits the "SKU / ID" text field to a value that matches
        // no row would otherwise silently update zero rows while still getting
        // a "success" response. Fetching the full row (not just id) is also
        // what makes the omitted-field-preserves-existing-value logic below possible.
        $lookup = $pdo->prepare("SELECT * FROM products WHERE id = ? OR sku = ? LIMIT 1");
        $lookup->execute([$rawId, $rawId]);
        $existing = $lookup->fetch();
        if (!$existing) {
            sendJsonResponse(false, "No product matches SKU/ID '{$rawId}' — nothing was updated. Did you edit the SKU/ID field?", null, 404);
        }
        if ($ownOnly && intval($existing['created_by_admin_id']) !== intval($admin['id'])) {
            sendJsonResponse(false, "You can only edit products you created.", null, 403);
        }
        $productId = $existing['id'];

        $name = isset($input['name']) ? trim($input['name']) : $existing['name'];
        $categoryId = isset($input['category_id']) ? intval($input['category_id']) : intval($existing['category_id']);
        $description = isset($input['description']) ? trim($input['description']) : $existing['description'];
        $mrp = isset($input['mrp']) ? floatval($input['mrp']) : floatval($existing['mrp']);
        $salePrice = isset($input['sale_price']) ? floatval($input['sale_price']) : (isset($input['price']) ? floatval($input['price']) : floatval($existing['sale_price']));
        $pointsValue = isset($input['points_value']) ? max(0, intval($input['points_value'])) : intval($existing['points_value']);
        $discountPercent = isset($input['discount']) ? intval($input['discount']) : (isset($input['discount_percent']) ? intval($input['discount_percent']) : intval($existing['discount_percent']));
        $stockQuantity = isset($input['available']) ? intval($input['available']) : (isset($input['stock_quantity']) ? intval($input['stock_quantity']) : intval($existing['stock_quantity']));
        $soldQuantity = isset($input['sold']) ? intval($input['sold']) : (isset($input['sold_quantity']) ? intval($input['sold_quantity']) : intval($existing['sold_quantity']));
        $badge = isset($input['badge']) ? trim($input['badge']) : $existing['badge'];
        $image = isset($input['image']) ? trim($input['image']) : $existing['image'];
        $videoUrl = isset($input['video_url']) ? (trim($input['video_url']) ?: null) : $existing['video_url'];
        $isHotSelling = isset($input['is_hot_selling']) ? (!empty($input['is_hot_selling']) ? 1 : 0) : intval($existing['is_hot_selling']);
        $isCombo = (isset($input['isCombo']) || isset($input['is_combo']))
            ? ((!empty($input['isCombo']) || !empty($input['is_combo'])) ? 1 : 0)
            : intval($existing['is_combo']);
        $isActive = isset($input['is_active']) ? intval($input['is_active']) : intval($existing['is_active']);
        $variantsJson = isset($input['variants']) ? json_encode($input['variants']) : $existing['variants_json'];
        $galleryJson = isset($input['galleryImages']) ? json_encode($input['galleryImages']) : $existing['gallery_json'];
        $comboItemsJson = isset($input['comboItems'])
            ? ($isCombo && !empty($input['comboItems']) ? json_encode($input['comboItems']) : null)
            : $existing['combo_items_json'];

        if (empty($name) || $salePrice <= 0) {
            sendJsonResponse(false, 'Product name and valid sale price are required', null, 400);
        }
        if ($mrp < 0 || $salePrice < 0 || hasNegativeVariantPrice($input['variants'] ?? null)) {
            sendJsonResponse(false, 'Price cannot be negative', null, 400);
        }

        $stmt = $pdo->prepare("
            UPDATE products
            SET name = ?, category_id = ?, description = ?, mrp = ?, sale_price = ?, points_value = ?,
                discount_percent = ?, stock_quantity = ?, sold_quantity = ?, badge = ?, image = ?,
                gallery_json = ?, video_url = ?, variants_json = ?, combo_items_json = ?, is_hot_selling = ?, is_combo = ?, is_active = ?
            WHERE id = ?
        ");
        $stmt->execute([
            $name, $categoryId, $description, $mrp, $salePrice, $pointsValue,
            $discountPercent, $stockQuantity, $soldQuantity, $badge, $image,
            $galleryJson, $videoUrl, $variantsJson, $comboItemsJson, $isHotSelling, $isCombo, $isActive, $productId
        ]);

        // Same partial-update principle as the fields above: only touch
        // specifications if the caller actually sent some — this used to
        // wholesale-wipe Brand/Speciality/etc. on any PUT that omitted them.
        if (isset($input['specifications'])) {
            saveProductSpecifications($pdo, $productId, $input['specifications']);
        }

        sendJsonResponse(true, 'Product updated successfully');
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error updating product: ' . $e->getMessage(), null, 500);
    }
}

// DELETE: Deactivate/Delete product
if ($method === 'DELETE') {
    $input = getJsonInput();
    $rawId = trim($input['id'] ?? $_GET['id'] ?? '');
    if (empty($rawId)) {
        sendJsonResponse(false, 'Product ID or SKU required', null, 400);
    }

    try {
        if ($ownOnly) {
            $lookup = $pdo->prepare("SELECT created_by_admin_id FROM products WHERE id = ? OR sku = ? LIMIT 1");
            $lookup->execute([$rawId, $rawId]);
            $existing = $lookup->fetch();
            if ($existing && intval($existing['created_by_admin_id']) !== intval($admin['id'])) {
                sendJsonResponse(false, "You can only delete products you created.", null, 403);
            }
        }

        $stmt = $pdo->prepare("UPDATE products SET is_active = 0 WHERE id = ? OR sku = ?");
        $success = $stmt->execute([$rawId, $rawId]);

        sendJsonResponse($success, $success ? 'Product deactivated' : 'Failed to delete product');
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error deactivating product: ' . $e->getMessage(), null, 500);
    }
}
