<?php
/**
 * Server-side cart line resolution — order totals and PhonePe charge
 * amounts must never be trusted from the client. Looks each line item up
 * against the real products table (and its variants_json, if a variant
 * was selected) and returns the authoritative id/name/price, or null if
 * the item doesn't resolve to a real product (stale cart, deleted
 * product, or a tampered id) so the caller can reject the order instead
 * of silently attributing it to whatever product happens to have id 1.
 */

function resolveCartItem($pdo, $item) {
    $rawKey = trim((string)($item['id'] ?? $item['product_id'] ?? ''));
    if ($rawKey === '') return null;

    $stmt = $pdo->prepare("SELECT id, name, sale_price, variants_json FROM products WHERE id = ? OR sku = ? LIMIT 1");
    $stmt->execute([$rawKey, $rawKey]);
    $product = $stmt->fetch();
    if (!$product) return null;

    $price = floatval($product['sale_price']);

    $variantName = trim((string)($item['variant'] ?? ($item['selectedVariant']['name'] ?? '')));
    if ($variantName !== '' && strcasecmp($variantName, 'Standard') !== 0 && !empty($product['variants_json'])) {
        $variants = json_decode($product['variants_json'], true);
        if (is_array($variants)) {
            foreach ($variants as $v) {
                if (isset($v['name']) && strcasecmp($v['name'], $variantName) === 0) {
                    $price = floatval($v['price'] ?? $v['sale_price'] ?? $price);
                    break;
                }
            }
        }
    }

    return [
        'product_id' => intval($product['id']),
        'name' => $product['name'],
        'price' => $price
    ];
}
