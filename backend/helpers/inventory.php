<?php
/**
 * Stock adjustment for orders moving into or out of a "not actually sold"
 * state. Order/payment creation (orders/create.php, phonepe_initiate.php)
 * decrements stock immediately on placing the order — so failing or
 * cancelling that order must give the stock back, and reviving a
 * cancelled order must take it away again, or inventory drifts
 * permanently in one direction with every abandoned/cancelled checkout.
 */

// $direction: 1 to restore stock (order failed/cancelled), -1 to
// re-reserve it (a cancelled order was reactivated). Same formula covers
// both: stock_quantity moves by (qty * direction), sold_quantity by the
// opposite.
function adjustOrderStock($pdo, $orderId, $direction) {
    $stmt = $pdo->prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?");
    $stmt->execute([$orderId]);
    $items = $stmt->fetchAll();
    if (!$items) return;

    $update = $pdo->prepare("
        UPDATE products
        SET stock_quantity = GREATEST(0, stock_quantity + ?),
            sold_quantity = GREATEST(0, sold_quantity - ?)
        WHERE id = ?
    ");
    foreach ($items as $item) {
        $delta = intval($item['quantity']) * $direction;
        $update->execute([$delta, $delta, $item['product_id']]);
    }
}
