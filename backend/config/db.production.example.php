<?php
/**
 * Database Connection Configuration (PDO) — PRODUCTION TEMPLATE
 *
 * On the cPanel server, rename/copy this file to `db.php` (replacing the
 * local-dev version — do NOT upload your local db.php, it points at WAMP's
 * root/no-password MySQL, which won't exist on the live server) and fill in
 * the four values below from cPanel → MySQL Databases.
 *
 * cPanel prefixes both the database name and the database user with your
 * cPanel account username, e.g. a database called `yg_ecom_db` created
 * under account `yghingco` becomes `yghingco_yg_ecom_db`, and a user
 * `dbadmin` becomes `yghingco_dbadmin`. Copy the exact names cPanel shows
 * you after creating them — don't guess.
 */

define('DB_HOST', 'localhost'); // Correct as-is for the vast majority of cPanel hosts — MySQL runs on the same server.
define('DB_PORT', '3306');
define('DB_NAME', 'CPANELUSER_yg_ecom_db');   // <-- replace with your real prefixed DB name
define('DB_USER', 'CPANELUSER_dbuser');       // <-- replace with your real prefixed DB user
define('DB_PASS', 'REPLACE_WITH_REAL_PASSWORD'); // <-- the password you set when creating this DB user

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
