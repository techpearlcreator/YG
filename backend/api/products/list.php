<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';

$pdo = getDBConnection();

$category = $_GET['category'] ?? '';
$search = trim($_GET['search'] ?? '');
$minPrice = isset($_GET['min_price']) ? floatval($_GET['min_price']) : 0;
$maxPrice = isset($_GET['max_price']) ? floatval($_GET['max_price']) : 10000;
$sort = $_GET['sort'] ?? 'latest';
$isHotSelling = isset($_GET['is_hot_selling']) ? intval($_GET['is_hot_selling']) : null;

$whereClause = ["p.is_active = 1"];
$params = [];

if (!empty($category) && $category !== 'all') {
    if (is_numeric($category)) {
        $whereClause[] = "p.category_id = ?";
        $params[] = intval($category);
    } else {
        $whereClause[] = "c.slug = ?";
        $params[] = $category;
    }
}

if (!empty($search)) {
    $whereClause[] = "(p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)";
    $searchWildcard = "%{$search}%";
    $params[] = $searchWildcard;
    $params[] = $searchWildcard;
    $params[] = $searchWildcard;
}

if ($minPrice > 0) {
    $whereClause[] = "p.sale_price >= ?";
    $params[] = $minPrice;
}

if ($maxPrice < 10000) {
    $whereClause[] = "p.sale_price <= ?";
    $params[] = $maxPrice;
}

if ($isHotSelling !== null) {
    $whereClause[] = "p.is_hot_selling = ?";
    $params[] = $isHotSelling;
}

$orderBy = "p.id DESC";
switch ($sort) {
    case 'price_low':
    case 'price_asc':
        $orderBy = "p.sale_price ASC";
        break;
    case 'price_high':
    case 'price_desc':
        $orderBy = "p.sale_price DESC";
        break;
    case 'rating':
        $orderBy = "p.rating DESC";
        break;
    case 'popularity':
        $orderBy = "p.sold_quantity DESC";
        break;
    case 'latest':
    default:
        $orderBy = "p.id DESC";
        break;
}

$sql = "
    SELECT p.*, c.name AS category_name, c.slug AS category_slug 
    FROM products p 
    JOIN categories c ON p.category_id = c.id 
    WHERE " . implode(" AND ", $whereClause) . " 
    ORDER BY {$orderBy}
";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$products = $stmt->fetchAll();

// Format numbers and image URLs
$formattedProducts = array_map(function($item) {
    $variants = null;
    if (!empty($item['variants_json'])) {
        $decoded = json_decode($item['variants_json'], true);
        if (is_array($decoded)) $variants = $decoded;
    }
    $galleryImages = null;
    if (!empty($item['gallery_json'])) {
        $decodedGallery = json_decode($item['gallery_json'], true);
        if (is_array($decodedGallery)) $galleryImages = $decodedGallery;
    }

    return [
        'id' => $item['id'],
        'sku' => $item['sku'],
        'name' => $item['name'],
        'slug' => $item['slug'],
        'category_id' => $item['category_id'],
        'category' => $item['category_name'],
        'category_slug' => $item['category_slug'],
        'description' => $item['description'],
        'mrp' => floatval($item['mrp']),
        'sale_price' => floatval($item['sale_price']),
        'price' => floatval($item['sale_price']), // fallback alias for frontend compatibility
        'discount_percent' => intval($item['discount_percent']),
        'stock_quantity' => intval($item['stock_quantity']),
        'sold_quantity' => intval($item['sold_quantity']),
        'rating' => floatval($item['rating']),
        'reviews_count' => intval($item['reviews_count']),
        'badge' => $item['badge'],
        'image' => $item['image'],
        'galleryImages' => $galleryImages,
        'variants' => $variants,
        'is_hot_selling' => (bool)$item['is_hot_selling'],
        'isCombo' => (bool)($item['is_combo'] ?? false)
    ];
}, $products);

sendJsonResponse(true, 'Products fetched successfully', $formattedProducts);
