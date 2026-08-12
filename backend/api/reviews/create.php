<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../helpers/response.php';
require_once '../../helpers/rating.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed', null, 405);
}

$input = getJsonInput();
$productId = intval($input['product_id'] ?? 0);
$userId = !empty($input['user_id']) ? intval($input['user_id']) : null;
$customerName = trim($input['customer_name'] ?? 'Verified Buyer');
$ratingProvided = isset($input['rating']);
$rating = intval($input['rating'] ?? 5);
$comment = trim($input['comment'] ?? '');
// Reviews flagged as containing sensitive words are submitted for admin
// moderation instead of auto-publishing — default stays 1 (auto-approved)
// for the normal path.
$isApproved = isset($input['is_approved']) ? (intval($input['is_approved']) ? 1 : 0) : 1;

if (!$productId || empty($comment)) {
    sendJsonResponse(false, 'Product ID and review message are required.', null, 400);
}

// A garbage rating (0, -5, 999, non-numeric) is rejected rather than
// silently recorded as a perfect 5 stars, which would artificially inflate
// the product's average. Only reject when a rating was actually supplied —
// omitting it entirely still falls back to the default above.
if ($ratingProvided && ($rating < 1 || $rating > 5)) {
    sendJsonResponse(false, 'Rating must be between 1 and 5', null, 400);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare("
    INSERT INTO reviews (product_id, user_id, customer_name, rating, comment, is_approved)
    VALUES (?, ?, ?, ?, ?, ?)
");

$success = $stmt->execute([$productId, $userId, $customerName, $rating, $comment, $isApproved]);

if ($success) {
    // Capture this before running the UPDATE below — a later statement resets
    // lastInsertId() to 0 even though it doesn't insert anything itself.
    $newReviewId = $pdo->lastInsertId();

    if ($isApproved) {
        // Only recalculate the public rating/count once the review is actually
        // visible — a pending review shouldn't move the storefront average yet.
        recalculateProductRating($pdo, $productId);
    }

    sendJsonResponse(true, $isApproved
        ? 'Thank you! Your product review has been submitted.'
        : 'Your review contains flagged wording and has been sent for admin approval before it appears publicly.', [
        'review_id' => $newReviewId
    ], 201);
} else {
    sendJsonResponse(false, 'Failed to submit review.', null, 500);
}
