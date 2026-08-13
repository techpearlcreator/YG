<?php
/**
 * API Response & Input Sanitization Helper Functions
 */

function sendJsonResponse($success, $message, $data = null, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode([
        'success' => (bool)$success,
        'message' => $message,
        'data' => $data
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit();
}

function sanitizeInput($data) {
    if (is_array($data)) {
        return array_map('sanitizeInput', $data);
    }
    if (is_string($data)) {
        return trim($data);
    }
    return $data;
}

function getJsonInput() {
    $rawInput = file_get_contents('php://input');
    $decoded = json_decode($rawInput, true);
    if (is_array($decoded)) {
        return sanitizeInput($decoded);
    }
    return sanitizeInput($_POST);
}

// Reduces a phone number to a bare 10-digit form so login/register never
// depend on the caller typing it identically both times. Without this,
// "+91 98765 43210" at signup and "9876543210" at login are different
// strings to an exact `WHERE phone = ?` match, so a real account looks
// like it "doesn't exist" purely because of formatting, not because it's
// actually missing.
function normalizePhone($raw) {
    $digits = preg_replace('/\D+/', '', (string)$raw);
    if (strlen($digits) === 12 && substr($digits, 0, 2) === '91') {
        $digits = substr($digits, 2);
    } elseif (strlen($digits) === 11 && substr($digits, 0, 1) === '0') {
        $digits = substr($digits, 1);
    }
    return $digits;
}
