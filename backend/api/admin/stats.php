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

// KPI stats
$totalOrders = $pdo->query("SELECT COUNT(*) FROM orders")->fetchColumn();
$totalSales = $pdo->query("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE order_status != 'cancelled'")->fetchColumn();
$totalProducts = $pdo->query("SELECT COUNT(*) FROM products WHERE is_active = 1")->fetchColumn();
$totalCustomers = $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
$totalInquiries = $pdo->query("SELECT (SELECT COUNT(*) FROM white_label_inquiries) + (SELECT COUNT(*) FROM contact_messages)")->fetchColumn();
$pendingOrders = $pdo->query("SELECT COUNT(*) FROM orders WHERE order_status = 'pending'")->fetchColumn();
$newInquiries = $pdo->query("SELECT COUNT(*) FROM white_label_inquiries WHERE status = 'new'")->fetchColumn();

// Recent 5 Orders
$recentOrders = $pdo->query("SELECT id, order_number, customer_name, customer_phone, total_amount, order_status, created_at FROM orders ORDER BY id DESC LIMIT 5")->fetchAll();

// Recent 5 Inquiries
$recentInquiries = $pdo->query("SELECT id, name, company_name, phone, product_interest, status, created_at FROM white_label_inquiries ORDER BY id DESC LIMIT 5")->fetchAll();

$stats = [
    'total_orders' => intval($totalOrders),
    'total_sales' => floatval($totalSales),
    'total_products' => intval($totalProducts),
    'total_customers' => intval($totalCustomers),
    'total_inquiries' => intval($totalInquiries),
    'pending_orders' => intval($pendingOrders),
    'new_inquiries' => intval($newInquiries),
    'recent_orders' => $recentOrders,
    'recent_inquiries' => $recentInquiries
];

sendJsonResponse(true, 'Admin dashboard stats retrieved', $stats);
