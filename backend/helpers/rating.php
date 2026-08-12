<?php
/**
 * products.rating / products.reviews_count are denormalized caches the
 * storefront reads directly (no live aggregation on the read path) — so
 * anything that changes which reviews count as "approved" for a product
 * (a new review, an admin approving/rejecting one, a deletion) must
 * recompute both from the reviews table, or the public rating drifts out
 * of sync with what's actually in that table.
 */
function recalculateProductRating($pdo, $productId) {
    $stmt = $pdo->prepare("
        UPDATE products
        SET reviews_count = (SELECT COUNT(*) FROM reviews WHERE product_id = ? AND is_approved = 1),
            rating = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews WHERE product_id = ? AND is_approved = 1), 5.00)
        WHERE id = ?
    ");
    $stmt->execute([$productId, $productId, $productId]);
}
