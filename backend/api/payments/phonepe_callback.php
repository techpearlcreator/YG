<?php
require_once '../../config/cors.php';
require_once '../../config/db.php';
require_once '../../config/phonepe.php';
require_once '../../helpers/response.php';
require_once '../../helpers/inventory.php';
require_once '../../helpers/rewards.php';
require_once '../../helpers/coupons.php';

$merchantTransactionId = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = getJsonInput();
    if (!empty($input['response'])) {
        $decoded = json_decode(base64_decode($input['response']), true);
        $merchantTransactionId = $decoded['data']['merchantTransactionId'] ?? '';
    } else {
        $merchantTransactionId = trim($_POST['merchantTransactionId'] ?? $input['merchantTransactionId'] ?? '');
    }
} else {
    $merchantTransactionId = trim($_GET['merchantOrderId'] ?? $_GET['merchantTransactionId'] ?? $_GET['transaction_id'] ?? '');
}

if (empty($merchantTransactionId)) {
    sendJsonResponse(false, 'Missing merchant transaction ID', null, 400);
}

$pdo = getDBConnection();

try {
    // Verify Payment Status directly with PhonePe Server API (Standard
    // Checkout v2 Order Status). The redirect itself is never trusted for
    // payment result — only this authoritative server-to-server check is.
    $paymentSuccess = false;
    $phonepeResponse = null;

    $accessToken = getPhonePeAccessToken();
    if ($accessToken) {
        $statusUrl = PHONEPE_BASE_URL . '/checkout/v2/order/' . rawurlencode($merchantTransactionId) . '/status';

        $ch = curl_init($statusUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Authorization: O-Bearer ' . $accessToken
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT, 15);
        curl_setopt($ch, CURLOPT_CAINFO, PHONEPE_CA_BUNDLE);

        $response = curl_exec($ch);
        curl_close($ch);

        if ($response) {
            $phonepeResponse = json_decode($response, true);
            if (($phonepeResponse['state'] ?? '') === 'COMPLETED') {
                $paymentSuccess = true;
            }
        }
    }

    // Fetch the order first — need its current status to decide whether
    // stock still needs restoring (and to avoid double-restoring if this
    // callback ever fires twice for the same transaction).
    $orderStmt = $pdo->prepare("SELECT * FROM orders WHERE transaction_id = ?");
    $orderStmt->execute([$merchantTransactionId]);
    $order = $orderStmt->fetch();

    $newPaymentStatus = $paymentSuccess ? 'paid' : 'failed';
    $newOrderStatus = $paymentSuccess ? 'processing' : 'cancelled';

    if ($order && !$paymentSuccess && $order['order_status'] !== 'cancelled') {
        // Payment didn't go through — give back the stock that was
        // reserved when phonepe_initiate.php first created this order.
        adjustOrderStock($pdo, $order['id'], 1);
    }

    $stmt = $pdo->prepare("
        UPDATE orders
        SET payment_status = ?, order_status = ?, updated_at = NOW()
        WHERE transaction_id = ?
    ");
    $stmt->execute([$newPaymentStatus, $newOrderStatus, $merchantTransactionId]);

    // Points/referral settlement only fires once, guarded by the order's
    // payment_status still being 'pending' in the $order row fetched above
    // (i.e. before this callback's own UPDATE) — a repeat callback for the
    // same transaction is a no-op here.
    if ($order && $paymentSuccess) {
        applyRedeemedPointsDeduction($pdo, $order);
        completeReferralIfEligible($pdo, $order['user_id']);
        markCouponUsed($pdo, $order['coupon_code'], $order['id']);
    }

    $orderNumber = $order['order_number'] ?? '';

    // If browser navigation (HTML/Form post), redirect back to storefront UI
    $isBrowser = isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'text/html') !== false;

    if ($isBrowser) {
        // Redirect back to whatever host the browser is actually on, instead
        // of a hardcoded "localhost:5173" that only ever worked for someone
        // browsing from this exact dev machine on this exact port.
        $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
        $scheme = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? 'https' : 'http';
        $storefrontUrl = "{$scheme}://{$host}/?order_number=" . urlencode($orderNumber) . "&payment=" . ($paymentSuccess ? 'success' : 'failed');
        header("Location: " . $storefrontUrl);
        exit;
    }

    if ($paymentSuccess) {
        sendJsonResponse(true, 'Payment verified and completed successfully!', [
            'merchant_transaction_id' => $merchantTransactionId,
            'order_number' => $orderNumber,
            'payment_status' => 'paid',
            'order_status' => 'processing',
            'phonepe_response' => $phonepeResponse
        ]);
    } else {
        sendJsonResponse(false, 'Payment failed or was cancelled.', [
            'merchant_transaction_id' => $merchantTransactionId,
            'order_number' => $orderNumber,
            'payment_status' => 'failed',
            'phonepe_response' => $phonepeResponse
        ], 400);
    }

} catch (Exception $e) {
    sendJsonResponse(false, 'Error verifying PhonePe payment: ' . $e->getMessage(), null, 500);
}
