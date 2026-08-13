<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

$pdo = getDBConnection();

$id = $_GET['id'] ?? null;
$slug = $_GET['slug'] ?? null;

if (!$id && !$slug) {
    sendJsonResponse(false, 'Product ID or slug is required', null, 400);
}

if ($id) {
    $stmt = $pdo->prepare("
        SELECT p.*, c.name AS category_name, c.slug AS category_slug 
        FROM products p 
        JOIN categories c ON p.category_id = c.id 
        WHERE p.id = ? AND p.is_active = 1
    ");
    $stmt->execute([$id]);
} else {
    $stmt = $pdo->prepare("
        SELECT p.*, c.name AS category_name, c.slug AS category_slug 
        FROM products p 
        JOIN categories c ON p.category_id = c.id 
        WHERE p.slug = ? AND p.is_active = 1
    ");
    $stmt->execute([$slug]);
}

$product = $stmt->fetch();

if (!$product) {
    sendJsonResponse(false, 'Product not found', null, 404);
}

// Fetch specs
$specStmt = $pdo->prepare("SELECT spec_key, spec_value FROM product_specifications WHERE product_id = ?");
$specStmt->execute([$product['id']]);
$specRows = $specStmt->fetchAll();

$specs = [];
foreach ($specRows as $r) {
    $specs[$r['spec_key']] = $r['spec_value'];
}

// Fetch approved reviews
$reviewStmt = $pdo->prepare("SELECT customer_name, rating, comment, created_at FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY id DESC");
$reviewStmt->execute([$product['id']]);
$reviews = $reviewStmt->fetchAll();

$variants = null;
if (!empty($product['variants_json'])) {
    $decoded = json_decode($product['variants_json'], true);
    if (is_array($decoded)) $variants = $decoded;
}
$galleryImages = null;
if (!empty($product['gallery_json'])) {
    $decodedGallery = json_decode($product['gallery_json'], true);
    if (is_array($decodedGallery)) $galleryImages = $decodedGallery;
}
$comboItems = null;
if (!empty($product['combo_items_json'])) {
    $decodedCombo = json_decode($product['combo_items_json'], true);
    if (is_array($decodedCombo)) $comboItems = $decodedCombo;
}

$formattedProduct = [
    'id' => $product['id'],
    'sku' => $product['sku'],
    'name' => $product['name'],
    'slug' => $product['slug'],
    'category_id' => $product['category_id'],
    'category' => $product['category_name'],
    'category_slug' => $product['category_slug'],
    'description' => $product['description'],
    'mrp' => floatval($product['mrp']),
    'sale_price' => floatval($product['sale_price']),
    'price' => floatval($product['sale_price']),
    'points_value' => intval($product['points_value'] ?? 0),
    'discount_percent' => intval($product['discount_percent']),
    'stock_quantity' => intval($product['stock_quantity']),
    'sold_quantity' => intval($product['sold_quantity']),
    'rating' => floatval($product['rating']),
    'reviews_count' => intval($product['reviews_count']),
    'badge' => $product['badge'],
    'image' => $product['image'],
    'galleryImages' => $galleryImages,
    'video_url' => $product['video_url'] ?? null,
    'variants' => $variants,
    'comboItems' => $comboItems,
    'is_hot_selling' => (bool)$product['is_hot_selling'],
    'isCombo' => (bool)($product['is_combo'] ?? false),
    'specifications' => $specs,
    'reviews' => $reviews
];

sendJsonResponse(true, 'Product detail retrieved', $formattedProduct);
