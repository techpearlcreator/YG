<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../middleware/auth.php';

$admin = verifyAdminSession();
if (!$admin) {
    sendJsonResponse(false, 'Unauthorized admin access', null, 401);
}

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
        $activeFilter = $includeInactive ? '' : 'WHERE p.is_active = 1';
        $stmt = $pdo->query("
            SELECT p.*, c.name AS category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            {$activeFilter}
            ORDER BY p.id DESC
        ");
        $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Decode JSON fields for structured frontend consumption
        foreach ($products as &$p) {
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
    $discountPercent = intval($input['discount'] ?? $input['discount_percent'] ?? 0);
    $stockQuantity = intval($input['available'] ?? $input['stock_quantity'] ?? 100);
    $soldQuantity = intval($input['sold'] ?? $input['sold_quantity'] ?? 0);
    $badge = trim($input['badge'] ?? '');
    $image = trim($input['image'] ?? '/images/asafoetida_cake.webp');
    $isHotSelling = !empty($input['is_hot_selling']) ? 1 : 0;
    $isCombo = !empty($input['isCombo']) || !empty($input['is_combo']) ? 1 : 0;
    $isActive = isset($input['is_active']) ? intval($input['is_active']) : 1;
    $variantsJson = isset($input['variants']) ? json_encode($input['variants']) : null;
    $galleryJson = isset($input['galleryImages']) ? json_encode($input['galleryImages']) : null;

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
            (sku, name, slug, category_id, description, mrp, sale_price, discount_percent, stock_quantity, sold_quantity, badge, image, gallery_json, variants_json, is_hot_selling, is_combo, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $success = $stmt->execute([
            $sku, $name, $slug, $categoryId, $description, $mrp, $salePrice,
            $discountPercent, $stockQuantity, $soldQuantity, $badge, $image, $galleryJson, $variantsJson, $isHotSelling, $isCombo, $isActive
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

// PUT: Update existing product
if ($method === 'PUT') {
    $input = getJsonInput();
    $rawId = trim($input['id'] ?? $input['sku'] ?? '');
    if (empty($rawId)) {
        sendJsonResponse(false, 'Product ID or SKU required', null, 400);
    }

    $name = trim($input['name'] ?? '');
    $categoryId = intval($input['category_id'] ?? 2);
    $description = trim($input['description'] ?? '');
    $mrp = floatval($input['mrp'] ?? 0);
    $salePrice = floatval($input['sale_price'] ?? $input['price'] ?? 0);
    $discountPercent = intval($input['discount'] ?? $input['discount_percent'] ?? 0);
    $stockQuantity = intval($input['available'] ?? $input['stock_quantity'] ?? 100);
    $soldQuantity = intval($input['sold'] ?? $input['sold_quantity'] ?? 0);
    $badge = trim($input['badge'] ?? '');
    $image = trim($input['image'] ?? '/images/asafoetida_cake.webp');
    $isHotSelling = !empty($input['is_hot_selling']) ? 1 : 0;
    $isCombo = !empty($input['isCombo']) || !empty($input['is_combo']) ? 1 : 0;
    $isActive = isset($input['is_active']) ? intval($input['is_active']) : 1;
    $variantsJson = isset($input['variants']) ? json_encode($input['variants']) : null;
    $galleryJson = isset($input['galleryImages']) ? json_encode($input['galleryImages']) : null;

    if (empty($name) || $salePrice <= 0) {
        sendJsonResponse(false, 'Product name and valid sale price are required', null, 400);
    }
    if ($mrp < 0 || $salePrice < 0 || hasNegativeVariantPrice($input['variants'] ?? null)) {
        sendJsonResponse(false, 'Price cannot be negative', null, 400);
    }

    try {
        // Resolve the real row up front instead of trusting id-or-sku blindly:
        // an admin who edits the "SKU / ID" text field to a value that matches
        // no row would otherwise silently update zero rows while still getting
        // a "success" response.
        $lookup = $pdo->prepare("SELECT id FROM products WHERE id = ? OR sku = ? LIMIT 1");
        $lookup->execute([$rawId, $rawId]);
        $existing = $lookup->fetch();
        if (!$existing) {
            sendJsonResponse(false, "No product matches SKU/ID '{$rawId}' — nothing was updated. Did you edit the SKU/ID field?", null, 404);
        }
        $productId = $existing['id'];

        $stmt = $pdo->prepare("
            UPDATE products
            SET name = ?, category_id = ?, description = ?, mrp = ?, sale_price = ?,
                discount_percent = ?, stock_quantity = ?, sold_quantity = ?, badge = ?, image = ?,
                gallery_json = ?, variants_json = ?, is_hot_selling = ?, is_combo = ?, is_active = ?
            WHERE id = ?
        ");
        $stmt->execute([
            $name, $categoryId, $description, $mrp, $salePrice,
            $discountPercent, $stockQuantity, $soldQuantity, $badge, $image,
            $galleryJson, $variantsJson, $isHotSelling, $isCombo, $isActive, $productId
        ]);

        saveProductSpecifications($pdo, $productId, $input['specifications'] ?? []);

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
        $stmt = $pdo->prepare("UPDATE products SET is_active = 0 WHERE id = ? OR sku = ?");
        $success = $stmt->execute([$rawId, $rawId]);

        sendJsonResponse($success, $success ? 'Product deactivated' : 'Failed to delete product');
    } catch (Exception $e) {
        sendJsonResponse(false, 'Database error deactivating product: ' . $e->getMessage(), null, 500);
    }
}
