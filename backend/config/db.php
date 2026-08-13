<?php
/**
 * Database Connection Configuration (PDO)
 * Target DB: yg_ecom_db on WAMP MySQL Server
 */

define('DB_HOST', 'localhost');
define('DB_PORT', '3306');
define('DB_NAME', 'yg_ecom_db');
define('DB_USER', 'root');
define('DB_PASS', '');

function getDBConnection() {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME . ";charset=utf8mb4";
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ];
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            // The raw exception message can include the DB host/name/user in
            // some drivers — logging it server-side (visible to us in the
            // hosting control panel's error log) instead of echoing it to
            // the client avoids handing that detail to whoever hit this
            // endpoint, while still leaving it discoverable when debugging.
            error_log('[db.php] Database connection failed: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Database connection error. Please try again shortly.',
                'data' => null
            ]);
            exit();
        }
    }
    return $pdo;
}
