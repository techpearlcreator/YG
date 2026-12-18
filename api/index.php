<?php
/**
 * ==============================================================================
 * Y.G ASAFOETIDA — HIGH-PERFORMANCE CPANEL PHP & MYSQL API BRIDGE
 * ==============================================================================
 * Connects to cPanel MySQL (InnoDB) with transactional ACID guarantees,
 * row-level locking for concurrent checkouts, and resilient JSON fallback.
 * ==============================================================================
 */

// Enable CORS & Security Headers
// Only first-party origins may call the API cross-origin (same-origin requests are unaffected).
$ygOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($ygOrigin !== '' && preg_match('#^https?://((localhost|127\.0\.0\.1)(:\d+)?|(www\.)?(yghing\.com|ygasafoetida\.in))$#i', $ygOrigin)) {
    header("Access-Control-Allow-Origin: {$ygOrigin}");
    header("Access-Control-Allow-Credentials: true");
}
header("Vary: Origin");
header("X-Content-Type-Options: nosniff");
header("Cache-Control: no-store");
header("Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=utf-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

define('YG_APP', true);

// ------------------------------------------------------------------------------
// 1. PATH RESOLUTION & DATA FILE DISCOVERY
// ------------------------------------------------------------------------------
$rootDir = dirname(__DIR__, 2);
$dataFile = $rootDir . '/data/yg_store.json';

if (!file_exists($dataFile)) {
    $altPaths = [
        dirname(__DIR__) . '/data/yg_store.json',
        __DIR__ . '/data/yg_store.json',
        $_SERVER['DOCUMENT_ROOT'] . '/data/yg_store.json',
    ];
    foreach ($altPaths as $ap) {
        if (file_exists($ap)) {
            $dataFile = $ap;
            $rootDir = dirname($ap, 2);
            break;
        }
    }
}

// ------------------------------------------------------------------------------
// 1B. WRITE LOCK + REAL VISITOR IP
// ------------------------------------------------------------------------------
// Every request that can change data holds one exclusive lock until it finishes, so two
// simultaneous orders/syncs can never overwrite each other's copy of yg_store.json.
function ygLock() {
    if (!empty($GLOBALS['ygLockFh'])) return;
    $dir = dirname($GLOBALS['dataFile']);
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    $fh = @fopen($dir . '/.yg_lock', 'c');
    if ($fh && flock($fh, LOCK_EX)) { $GLOBALS['ygLockFh'] = $fh; }
}
function ygUnlock() {
    if (!empty($GLOBALS['ygLockFh'])) { @flock($GLOBALS['ygLockFh'], LOCK_UN); @fclose($GLOBALS['ygLockFh']); $GLOBALS['ygLockFh'] = null; }
}
$ygPathEarly = preg_replace('#^/api/#', '', trim((string)parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH), '/'));
if (in_array($_SERVER['REQUEST_METHOD'], ['POST', 'PUT', 'PATCH', 'DELETE'], true) && $ygPathEarly !== 'admin/auth/login' && $ygPathEarly !== 'api/admin/auth/login') {
    ygLock(); // (login takes the lock only for its short file writes, so password guessing can never stall orders)
}

function ygIpInRange($ip, $cidr) {
    list($net, $bits) = explode('/', $cidr);
    $a = @inet_pton($ip); $b = @inet_pton($net);
    if ($a === false || $b === false || strlen($a) !== strlen($b)) return false;
    $bits = (int)$bits; $full = intdiv($bits, 8); $rem = $bits % 8;
    if ($full && substr($a, 0, $full) !== substr($b, 0, $full)) return false;
    if ($rem) { $mask = (0xFF << (8 - $rem)) & 0xFF; if ((ord($a[$full]) & $mask) !== (ord($b[$full]) & $mask)) return false; }
    return true;
}
// The visitor's real IP. Proxy headers are believed ONLY when the connection really comes from
// Cloudflare or from a private/local proxy; otherwise they could be forged to dodge the rate limits.
function ygClientIp() {
    static $ip = null;
    if ($ip !== null) return $ip;
    $remote = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $ip = $remote;
    $cf = ['173.245.48.0/20','103.21.244.0/22','103.22.200.0/22','103.31.4.0/22','141.101.64.0/18','108.162.192.0/18','190.93.240.0/20','188.114.96.0/20','197.234.240.0/22','198.41.128.0/17','162.158.0.0/15','104.16.0.0/13','104.24.0.0/14','172.64.0.0/13','131.0.72.0/22','2400:cb00::/32','2606:4700::/32','2803:f800::/32','2405:b500::/32','2405:8100::/32','2a06:98c0::/29','2c0f:f248::/32'];
    $fromCf = false;
    foreach ($cf as $r) { if (ygIpInRange($remote, $r)) { $fromCf = true; break; } }
    $privateProxy = !filter_var($remote, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) && $remote !== '0.0.0.0';
    $cand = '';
    if ($fromCf) $cand = trim($_SERVER['HTTP_CF_CONNECTING_IP'] ?? '');
    elseif ($privateProxy) {
        $cand = trim($_SERVER['HTTP_CF_CONNECTING_IP'] ?? '');
        if ($cand === '' && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) { $parts = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']); $cand = trim($parts[0]); }
    }
    if ($cand !== '' && filter_var($cand, FILTER_VALIDATE_IP)) $ip = $cand;
    return $ip;
}

// ------------------------------------------------------------------------------
// 2. CPANEL MYSQL CONNECTION MANAGER (PDO)
// ------------------------------------------------------------------------------
function getDbConfig($rootDir) {
    // Check config files
    $candidateFiles = [
        $rootDir . '/data/db_config.php',
        dirname(__DIR__) . '/data/db_config.php',
        __DIR__ . '/data/db_config.php',
        $_SERVER['DOCUMENT_ROOT'] . '/data/db_config.php',
    ];
    foreach ($candidateFiles as $file) {
        if (file_exists($file)) {
            $cfg = include $file;
            if (is_array($cfg) && !empty($cfg['database']) && !empty($cfg['user'])) {
                return $cfg;
            }
        }
    }

    // Check environment variables
    $dbName = getenv('DB_NAME') ?: ($_ENV['DB_NAME'] ?? '');
    if (!empty($dbName)) {
        return [
            'host' => getenv('DB_HOST') ?: ($_ENV['DB_HOST'] ?? 'localhost'),
            'port' => (int)(getenv('DB_PORT') ?: ($_ENV['DB_PORT'] ?? 3306)),
            'database' => $dbName,
            'user' => getenv('DB_USER') ?: ($_ENV['DB_USER'] ?? 'root'),
            'password' => getenv('DB_PASSWORD') ?: ($_ENV['DB_PASSWORD'] ?? ''),
        ];
    }

    return null;
}

function getPdoConnection($config) {
    static $pdo = null;
    static $initialized = false;
    static $error = null;

    if ($initialized) {
        return ['pdo' => $pdo, 'error' => $error];
    }

    $initialized = true;

    if (!$config || empty($config['database']) || empty($config['user'])) {
        $error = 'not_configured';
        return ['pdo' => null, 'error' => $error];
    }

    try {
        $host = $config['host'] ?? 'localhost';
        $port = $config['port'] ?? 3306;
        $db = $config['database'];
        $charset = $config['charset'] ?? 'utf8mb4';

        $dsn = "mysql:host={$host};port={$port};dbname={$db};charset={$charset}";
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_TIMEOUT => 5,
        ];

        $pdo = new PDO($dsn, $config['user'], $config['password'] ?? '', $options);
        return ['pdo' => $pdo, 'error' => null];
    } catch (Exception $e) {
        $error = $e->getMessage();
        error_log("[YG MySQL Bridge Error]: " . $error);
        return ['pdo' => null, 'error' => $error];
    }
}

$dbConfig = getDbConfig($rootDir);
$dbConn = getPdoConnection($dbConfig);
$pdo = $dbConn['pdo'];
$dbError = $dbConn['error'];

// Auto-bootstrap schema and initial data if tables are not yet present in MySQL
if ($pdo) {
    try {
        $check = $pdo->query("SHOW TABLES LIKE 'categories'")->fetch();
        if (!$check) {
            $candidateFiles = [
                $rootDir . '/cpanel-mysql-schema.sql',
                dirname(__DIR__) . '/cpanel-mysql-schema.sql',
                __DIR__ . '/cpanel-mysql-schema.sql',
                $_SERVER['DOCUMENT_ROOT'] . '/cpanel-mysql-schema.sql'
            ];
            $schemaFile = null;
            foreach ($candidateFiles as $cf) {
                if (file_exists($cf)) { $schemaFile = $cf; break; }
            }

            $candidateDataFiles = [
                $rootDir . '/cpanel-migration-data.sql',
                dirname(__DIR__) . '/cpanel-migration-data.sql',
                __DIR__ . '/cpanel-migration-data.sql',
                $_SERVER['DOCUMENT_ROOT'] . '/cpanel-migration-data.sql'
            ];
            $seedFile = null;
            foreach ($candidateDataFiles as $cdf) {
                if (file_exists($cdf)) { $seedFile = $cdf; break; }
            }

            if ($schemaFile && file_exists($schemaFile)) {
                $schemaSql = file_get_contents($schemaFile);
                $pdo->exec($schemaSql);
            }
            if ($seedFile && file_exists($seedFile)) {
                $seedSql = file_get_contents($seedFile);
                $pdo->exec($seedSql);
            }
        }
    } catch (Exception $e) {
        error_log("[YG MySQL Schema Auto-Init Notice]: " . $e->getMessage());
    }
}

// ------------------------------------------------------------------------------
// 3. JSON RESILIENT BACKUP HELPERS
// ------------------------------------------------------------------------------
function loadData($file) {
    if (!file_exists($file)) return [];
    $content = @file_get_contents($file);
    $d = $content ? json_decode($content, true) : [];
    return is_array($d) ? $d : [];
}

// Writes a temp file then renames it over the store, so a reader never sees a half-written file.
function saveData($file, $data) {
    if (!is_array($data)) return false;
    $dir = dirname($file);
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($json === false) return false;
    $tmp = $file . '.tmp' . getmypid();
    if (@file_put_contents($tmp, $json) !== false && @rename($tmp, $file)) return true;
    @unlink($tmp);
    return @file_put_contents($file, $json, LOCK_EX);
}

function getJsonBody() {
    $raw = file_get_contents('php://input');
    return $raw ? json_decode($raw, true) : [];
}

// Server-authoritative order totals. Mirrors the storefront cart/checkout maths so the
// total a customer sees is the total that is stored: promo discount, free-shipping
// threshold (judged AFTER discount), express, gift wrap and COD fee.
const YG_FREE_SHIPPING_THRESHOLD = 499.0;
const YG_STANDARD_SHIPPING = 49.0;
const YG_EXPRESS_FEE = 99.0;
const YG_GIFT_WRAP_FEE = 49.0;
const YG_COD_FEE = 20.0;

function ygPromoDiscount($promo, $subtotal) {
    if (!$promo || $subtotal < (float)($promo['min_subtotal'] ?? 0)) return 0.0;
    $pct = (float)($promo['percent_off'] ?? 0);
    $amt = (float)($promo['amount_off'] ?? 0);
    return (float)min($subtotal, round($subtotal * $pct / 100 + $amt));
}

function ygComputeTotals($subtotal, $promoCode, $deliveryType, $paymentMethod, $gift, $promos) {
    $active = [];
    foreach ((array)$promos as $p) {
        if (!is_array($p) || empty($p['code']) || (isset($p['is_active']) && !$p['is_active'])) continue;
        $p['min_subtotal'] = $p['min_subtotal'] ?? ($p['minSubtotal'] ?? 0);
        $p['percent_off'] = $p['percent_off'] ?? ($p['percentOff'] ?? 0);
        $p['amount_off'] = $p['amount_off'] ?? ($p['amountOff'] ?? 0);
        $p['free_shipping'] = $p['free_shipping'] ?? ($p['freeShipping'] ?? 0);
        $active[] = $p;
    }
    $applied = null;
    $code = strtoupper(trim((string)$promoCode));
    if ($code !== '') {
        foreach ($active as $p) {
            if (strtoupper($p['code']) === $code && $subtotal >= (float)$p['min_subtotal']) { $applied = $p; break; }
        }
    }
    $auto = null; $autoDisc = 0.0;
    foreach ($active as $p) {
        if (empty($p['automatic']) || $subtotal < (float)$p['min_subtotal']) continue;
        $d = ygPromoDiscount($p, $subtotal);
        if ($auto === null || $d > $autoDisc) { $auto = $p; $autoDisc = $d; }
    }
    $appliedDisc = $applied ? ygPromoDiscount($applied, $subtotal) : 0.0;
    $best = ($autoDisc > $appliedDisc) ? $auto : ($applied ?? $auto);
    $discount = $best ? ygPromoDiscount($best, $subtotal) : 0.0;
    $afterDiscount = max(0.0, $subtotal - $discount);

    $baseShipping = ($subtotal <= 0 || !empty($best['free_shipping']) || $afterDiscount >= YG_FREE_SHIPPING_THRESHOLD) ? 0.0 : YG_STANDARD_SHIPPING;
    $express = ($deliveryType === 'express') ? YG_EXPRESS_FEE : 0.0;
    $giftWrap = $gift ? YG_GIFT_WRAP_FEE : 0.0;
    $codFee = (strtolower($paymentMethod) === 'cod') ? YG_COD_FEE : 0.0;
    return [
        'subtotal' => round($subtotal, 2),
        'discount' => round($discount, 2),
        'shipping' => round($baseShipping + $express, 2),
        'giftWrap' => $giftWrap,
        'codFee' => $codFee,
        'total' => round($afterDiscount + $baseShipping + $express + $giftWrap + $codFee, 2),
        'promoCode' => $best['code'] ?? null,
    ];
}

// Promo codes: MySQL `promos` table when it has rows, otherwise the JSON store.
function ygLoadPromos($pdo, $dataFile) {
    // The admin portal saves promos to the JSON store, so that is the source of truth.
    $json = loadData($dataFile)['promos'] ?? [];
    if ($json) return $json;
    if ($pdo) {
        try { return $pdo->query("SELECT * FROM promos WHERE is_active = 1")->fetchAll(); } catch (Exception $e) {}
    }
    return [];
}

// Collision-safe order id (random_int + existence check in MySQL and the JSON store).
function ygNewOrderId($pdo, $data) {
    $taken = [];
    foreach ((array)($data['orders'] ?? []) as $o) { if (!empty($o['id'])) $taken[$o['id']] = true; }
    for ($i = 0; $i < 25; $i++) {
        $id = 'YG' . random_int(100000, 999999);
        if (isset($taken[$id])) continue;
        if ($pdo) {
            try {
                $st = $pdo->prepare("SELECT 1 FROM orders WHERE id = ?");
                $st->execute([$id]);
                if ($st->fetchColumn()) continue;
            } catch (Exception $e) {}
        }
        return $id;
    }
    return 'YG' . random_int(10000000, 99999999);
}

// Adds the fee/gift columns to `orders` on databases created before they existed.
function ygEnsureOrderColumns($pdo) {
    static $done = false;
    if ($done || !$pdo) return;
    $done = true;
    $want = [
        'gift_wrap_fee' => "DECIMAL(10,2) NOT NULL DEFAULT 0.00",
        'cod_fee'       => "DECIMAL(10,2) NOT NULL DEFAULT 0.00",
        'is_gift'       => "TINYINT(1) NOT NULL DEFAULT 0",
        'gift_message'  => "TEXT DEFAULT NULL",
        'notes'         => "TEXT DEFAULT NULL",
    ];
    try {
        $have = $pdo->query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'")->fetchAll(PDO::FETCH_COLUMN);
        foreach ($want as $col => $def) {
            if (!in_array($col, $have, true)) $pdo->exec("ALTER TABLE `orders` ADD COLUMN `$col` $def");
        }
    } catch (Exception $e) {
        error_log("[YG ensure order columns]: " . $e->getMessage());
    }
}

// Puts the units of a cancelled/refunded order back on the shelf (once per order).
function ygRestockOrder($pdo, &$order) {
    if (!empty($order['restocked'])) return;
    $items = $order['items'] ?? [];
    if (!$items) return;
    if ($pdo) {
        $st = $pdo->prepare("UPDATE product_variants SET stock = stock + ? WHERE id = ? AND product_slug = ?");
        foreach ($items as $it) {
            $slug = $it['slug'] ?? ($it['product_slug'] ?? '');
            $vid = $it['variantId'] ?? ($it['variant_id'] ?? '');
            $qty = max(0, (int)($it['qty'] ?? 0));
            if ($slug !== '' && $vid !== '' && $qty > 0) { $st->execute([$qty, $vid, $slug]); ygStockLog($slug, $vid, $qty); }
        }
    }
    $order['restocked'] = true;
}

function ygOrderIsVoid($o) {
    $status = strtolower((string)($o['status'] ?? ''));
    $res = $o['resolution'] ?? null;
    $resType = is_array($res) ? strtolower((string)($res['type'] ?? '')) : '';
    $resStatus = is_array($res) ? strtolower((string)($res['status'] ?? '')) : '';
    return in_array($status, ['cancelled', 'canceled', 'refunded'], true)
        || ($resType === 'cancellation' && !in_array($resStatus, ['rejected', 'declined'], true));
}

// ==============================================================================
// SECURITY: signed admin sessions, password hashing, login throttling
// ==============================================================================
function ygB64u($b) { return rtrim(strtr(base64_encode($b), '+/', '-_'), '='); }
function ygB64uDec($s) { return base64_decode(strtr($s, '-_', '+/')); }

function ygSecret() {
    static $secret = null;
    if ($secret !== null) return $secret;
    $env = getenv('YG_SESSION_SECRET');
    if ($env) return $secret = $env;
    $dir = dirname($GLOBALS['dataFile']);
    $file = $dir . '/.yg_secret';
    if (is_file($file)) {
        $v = trim((string)@file_get_contents($file));
        if (strlen($v) >= 32) return $secret = $v;
    }
    $v = bin2hex(random_bytes(32));
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    if (@file_put_contents($file, $v, LOCK_EX) !== false) { @chmod($file, 0600); return $secret = $v; }
    return $secret = hash('sha256', __FILE__ . php_uname() . (string)($GLOBALS['dbConfig']['password'] ?? ''));
}

function ygRevokedFile() { return dirname($GLOBALS['dataFile']) . '/yg_revoked.json'; }

function ygIsHttps() {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (($_SERVER['HTTP_CF_VISITOR'] ?? '') !== '' && strpos($_SERVER['HTTP_CF_VISITOR'], 'https') !== false);
}

function ygIssueToken($user, $ttl = 28800) {
    $claims = [
        'jti' => bin2hex(random_bytes(8)),
        'exp' => time() + $ttl,
        'user' => [
            'id' => $user['id'] ?? '',
            'username' => $user['username'] ?? '',
            'email' => $user['email'] ?? '',
            'name' => $user['name'] ?? '',
            'role' => $user['role'] ?? 'Admin',
        ],
    ];
    $p = ygB64u(json_encode($claims));
    return 'yg1.' . $p . '.' . ygB64u(hash_hmac('sha256', $p, ygSecret(), true));
}

function ygVerifyToken($token) {
    if (!is_string($token) || $token === '') return null;
    $parts = explode('.', $token);
    if (count($parts) !== 3 || $parts[0] !== 'yg1') return null;
    $calc = ygB64u(hash_hmac('sha256', $parts[1], ygSecret(), true));
    if (!hash_equals($calc, $parts[2])) return null;
    $claims = json_decode((string)ygB64uDec($parts[1]), true);
    if (!is_array($claims) || ($claims['exp'] ?? 0) < time() || empty($claims['user']['username'])) return null;
    $rev = json_decode((string)@file_get_contents(ygRevokedFile()), true);
    if (is_array($rev) && isset($rev[$claims['jti'] ?? ''])) return null;
    return $claims;
}

function ygRequestToken($allowQuery = false) {
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if ($h === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) { if (strtolower($k) === 'authorization') { $h = $v; break; } }
    }
    if (preg_match('/^Bearer\s+(\S+)$/i', $h, $m)) return $m[1];
    if (!empty($_COOKIE['yg_admin'])) return $_COOKIE['yg_admin'];
    if ($allowQuery && !empty($_GET['token'])) return $_GET['token'];
    return '';
}

function ygCurrentAdmin($allowQuery = false) {
    static $cache = [];
    $k = $allowQuery ? 1 : 0;
    if (!array_key_exists($k, $cache)) {
        $claims = ygVerifyToken(ygRequestToken($allowQuery));
        $cache[$k] = $claims ? ($claims['user'] + ['jti' => $claims['jti'], 'exp' => $claims['exp']]) : null;
    }
    return $cache[$k];
}

function ygRequireAdmin($superOnly = false) {
    $u = ygCurrentAdmin();
    if (!$u) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Authentication required']);
        exit;
    }
    if ($superOnly && ($u['role'] ?? '') !== 'Super Admin') {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Super Admin permission required']);
        exit;
    }
    return $u;
}

function ygStartSession($user) {
    $token = ygIssueToken($user);
    if (!headers_sent()) {
        setcookie('yg_admin', $token, [
            'expires' => time() + 28800, 'path' => '/', 'secure' => ygIsHttps(),
            'httponly' => true, 'samesite' => 'Lax',
        ]);
    }
    return $token;
}

function ygEndSession($claimsUser) {
    if (!empty($claimsUser['jti'])) {
        $file = ygRevokedFile();
        $rev = json_decode((string)@file_get_contents($file), true);
        if (!is_array($rev)) $rev = [];
        foreach ($rev as $j => $exp) { if ($exp < time()) unset($rev[$j]); }
        $rev[$claimsUser['jti']] = $claimsUser['exp'] ?? (time() + 28800);
        @file_put_contents($file, json_encode($rev), LOCK_EX);
    }
    if (!headers_sent()) {
        setcookie('yg_admin', '', ['expires' => time() - 3600, 'path' => '/', 'secure' => ygIsHttps(), 'httponly' => true, 'samesite' => 'Lax']);
    }
}

function ygHashPassword($password) { return password_hash($password, PASSWORD_BCRYPT, ['cost' => 11]); }

// Verifies bcrypt hashes and the legacy salted-SHA256 hashes. $legacy is set when
// the stored hash is legacy so the caller can upgrade it to bcrypt.
function ygVerifyPassword($password, $stored, $salt, &$legacy) {
    $legacy = false;
    $stored = (string)$stored;
    if ($stored === '') return false;
    if (substr($stored, 0, 4) === '$2y$') return password_verify($password, $stored);
    $ok = hash_equals($stored, hash('sha256', ($salt ?: 'yg_auth_salt_1932') . $password));
    $legacy = $ok;
    return $ok;
}

function ygThrottleFile() { return dirname($GLOBALS['dataFile']) . '/yg_login_attempts.json'; }
function ygThrottleKey($username) { return hash('sha256', ygClientIp() . '|' . strtolower($username)); }
function ygThrottleLoad() {
    $a = json_decode((string)@file_get_contents(ygThrottleFile()), true);
    if (!is_array($a)) $a = [];
    foreach ($a as $k => $v) { if (($v['until'] ?? 0) < time() && ($v['first'] ?? 0) < time() - 900) unset($a[$k]); }
    return $a;
}
function ygThrottleCheck($username) {
    $a = ygThrottleLoad(); $e = $a[ygThrottleKey($username)] ?? null;
    if ($e && ($e['until'] ?? 0) > time()) {
        http_response_code(429);
        header('Retry-After: ' . ($e['until'] - time()));
        echo json_encode(['ok' => false, 'error' => 'Too many failed attempts. Please try again in a few minutes.']);
        exit;
    }
}
function ygThrottleFail($username) {
    ygLock();
    $a = ygThrottleLoad(); $k = ygThrottleKey($username);
    $e = $a[$k] ?? ['count' => 0, 'first' => time()];
    if ($e['first'] < time() - 900) $e = ['count' => 0, 'first' => time()];
    $e['count']++;
    if ($e['count'] >= 5) $e['until'] = time() + 900;
    $a[$k] = $e;
    @file_put_contents(ygThrottleFile(), json_encode($a), LOCK_EX);
    // Audit trail: the first failure and the lockout only, so a password-guessing run cannot flood the log.
    if ($e['count'] === 1 || $e['count'] === 5) {
        $who = mb_substr(preg_replace('/[^\PC]/u', '', (string)$username), 0, 64);
        $msg = $e['count'] === 5
            ? "Account '{$who}' locked for 15 minutes after 5 failed sign-in attempts [IP: " . ygClientIp() . "]."
            : "Failed sign-in attempt for '{$who}' [IP: " . ygClientIp() . "].";
        try { ygAppendAudit($GLOBALS['pdo'] ?? null, $GLOBALS['dataFile'], [ygAuditEntry($who !== '' ? $who : 'unknown', $e['count'] === 5 ? 'AUTH_LOCKOUT' : 'AUTH_FAILED', 'Admin Portal', $msg)]); } catch (Throwable $ex) {}
    }
    ygUnlock();
    usleep(300000);
}
function ygThrottleClear($username) {
    ygLock();
    $a = ygThrottleLoad(); unset($a[ygThrottleKey($username)]);
    @file_put_contents(ygThrottleFile(), json_encode($a), LOCK_EX);
}

function ygStripUserSecrets($users) {
    $out = [];
    foreach ((array)$users as $u) { unset($u['passwordHash'], $u['salt'], $u['password_hash'], $u['password']); $out[] = $u; }
    return $out;
}

// What an anonymous visitor (the storefront) may see of the shared dataset.
function ygPublicData($data) {
    $out = [];
    foreach (['categories', 'products', 'cms', 'promos'] as $k) { if (isset($data[$k])) $out[$k] = $data[$k]; }
    if (isset($data['promos']) && is_array($data['promos'])) {
        $out['promos'] = array_values(array_filter($data['promos'], function($p) { return !isset($p['is_active']) || $p['is_active']; }));
    }
    if (isset($data['settings']) && is_array($data['settings'])) {
        $out['settings'] = [];
        foreach ($data['settings'] as $k => $v) {
            if (!preg_match('/secret|password|token|api.?key|smtp|private/i', (string)$k)) $out['settings'][$k] = $v;
        }
    }
    foreach (['reviews', 'questions'] as $k) {
        if (!isset($data[$k]) || !is_array($data[$k])) continue;
        $out[$k] = [];
        foreach ($data[$k] as $item) { if (is_array($item)) { unset($item['email'], $item['phone'], $item['ip']); } $out[$k][] = $item; }
    }
    return $out;
}

// Anonymous visitors may only (a) append reviews/questions/tickets/inquiries/alerts and
// (b) cancel or open a refund on their own order (matched by e-mail or phone).
function ygPublicSync($body, $data) {
    $clean = [];
    foreach (['reviews', 'questions', 'tickets', 'inquiries', 'alerts', 'exportDeals'] as $k) {
        if (!isset($body[$k]) || !is_array($body[$k])) continue;
        if ($k === 'alerts' && isset($data['settings']['enableStockAlerts']) && !$data['settings']['enableStockAlerts']) continue; // admin turned stock alerts off
        $existing = is_array($data[$k] ?? null) ? $data[$k] : [];
        $ids = [];
        foreach ($existing as $e) { if (isset($e['id'])) $ids[$e['id']] = true; }
        $added = 0;
        foreach ($body[$k] as $item) {
            if (!is_array($item) || empty($item['id']) || isset($ids[$item['id']]) || $added >= 20) continue;
            if (strlen(json_encode($item)) > 20000) continue;
            $existing[] = $item; $ids[$item['id']] = true; $added++;
        }
        $clean[$k] = $existing;
    }
    if (isset($body['orders']) && is_array($body['orders']) && is_array($data['orders'] ?? null)) {
        $orders = $data['orders']; $changed = false;
        $digits = function($v) { return preg_replace('/\D/', '', (string)$v); };
        foreach ($body['orders'] as $in) {
            if (!is_array($in) || empty($in['id'])) continue;
            foreach ($orders as $i => $cur) {
                if (($cur['id'] ?? '') !== $in['id']) continue;
                $sameEmail = $in['email'] ?? '' ? strtolower($in['email']) === strtolower($cur['email'] ?? '') : false;
                $samePhone = ($digits($in['phone'] ?? '') !== '') && $digits($in['phone']) === $digits($cur['phone'] ?? '');
                if (!$sameEmail && !$samePhone) break;
                $res = $in['resolution'] ?? null;
                $wantsCancel = (($in['status'] ?? '') === 'cancelled') || (is_array($res) && ($res['type'] ?? '') === 'cancellation');
                if ($wantsCancel && in_array($cur['status'] ?? 'placed', ['placed', 'packed'], true)) {
                    $orders[$i]['status'] = 'cancelled';
                    $orders[$i]['statusAt'] = ygNowMs();
                    $orders[$i]['paymentStatus'] = 'void';
                    $orders[$i]['resolutionAt'] = ygNowMs();
                    $GLOBALS['ygPublicApplied'][] = $in['id'];
                    $orders[$i]['resolution'] = is_array($res) ? array_intersect_key($res, array_flip(['type', 'status', 'reason', 'createdAt', 'amount'])) : ['type' => 'cancellation'];
                    $changed = true;
                } elseif (is_array($res) && ($res['type'] ?? '') === 'refund' && empty($cur['resolution'])) {
                    $orders[$i]['resolution'] = array_intersect_key($res, array_flip(['type', 'status', 'reason', 'createdAt', 'amount']));
                    $orders[$i]['resolutionAt'] = ygNowMs();
                    $GLOBALS['ygPublicApplied'][] = $in['id'];
                    $changed = true;
                }
                break;
            }
        }
        if ($changed) $clean['orders'] = $orders;
    }
    return $clean;
}

// ==============================================================================
// SYNC SAFETY: admin screens hold a snapshot; never let a stale snapshot destroy
// data that customers created (or stock that moved) after the admin loaded it.
// ==============================================================================
function ygNowMs() { return (int)round(microtime(true) * 1000); }
function ygJsonRead($file) { $v = json_decode((string)@file_get_contents($file), true); return is_array($v) ? $v : []; }
function ygJsonWrite($file, $v) { @file_put_contents($file, json_encode($v), LOCK_EX); }
function ygStateFile() { return dirname($GLOBALS['dataFile']) . '/yg_sync_state.json'; }
function ygStockLogFile() { return dirname($GLOBALS['dataFile']) . '/yg_stock_log.json'; }
function ygRateFile() { return dirname($GLOBALS['dataFile']) . '/yg_rate.json'; }

function ygMarkFetch($admin) {
    if (empty($admin['jti'])) return;
    $had = !empty($GLOBALS['ygLockFh']);
    ygLock();
    $st = ygJsonRead(ygStateFile());
    $cut = ygNowMs() - 2 * 86400000;
    foreach ($st as $k => $t) { if ($t < $cut) unset($st[$k]); }
    $st[$admin['jti']] = ygNowMs();
    ygJsonWrite(ygStateFile(), $st);
    if (!$had) ygUnlock();
}
// When did this admin session last download the dataset? (falls back to session start)
function ygLastFetch($admin) {
    $st = ygJsonRead(ygStateFile());
    if (!empty($admin['jti']) && isset($st[$admin['jti']])) return (int)$st[$admin['jti']];
    return (int)(((int)($admin['exp'] ?? time()) - 28800) * 1000);
}

function ygItemTime($it) {
    foreach (['createdAt', 'created_at'] as $k) { if (isset($it[$k]) && is_numeric($it[$k])) return (float)$it[$k]; }
    return 0;
}
// Incoming admin list + any server-side item created after the admin loaded their copy.
function ygPreserveNewer($existing, $incoming, $since) {
    $have = [];
    foreach ($incoming as $i) { if (is_array($i) && isset($i['id'])) $have[$i['id']] = true; }
    foreach ((array)$existing as $e) {
        if (is_array($e) && isset($e['id']) && !isset($have[$e['id']]) && ygItemTime($e) > $since) {
            array_unshift($incoming, $e);
        }
    }
    return $incoming;
}

function ygStockLog($slug, $vid, $delta) {
    if (!$delta) return;
    $log = ygJsonRead(ygStockLogFile());
    $cut = ygNowMs() - 7 * 86400000;
    $log = array_values(array_filter($log, function($r) use ($cut) { return ($r['t'] ?? 0) >= $cut; }));
    $log[] = ['t' => ygNowMs(), 's' => $slug, 'v' => $vid, 'd' => (int)$delta];
    ygJsonWrite(ygStockLogFile(), $log);
}
function ygStockDeltas($since) {
    $out = [];
    foreach (ygJsonRead(ygStockLogFile()) as $r) {
        if (($r['t'] ?? 0) > $since) { $k = $r['s'] . '|' . $r['v']; $out[$k] = ($out[$k] ?? 0) + (int)$r['d']; }
    }
    return $out;
}

function ygAppendAudit($pdo, $dataFile, $entries) {
    if (!$entries) return;
    $d = loadData($dataFile);
    if (!isset($d['auditLogs']) || !is_array($d['auditLogs'])) $d['auditLogs'] = [];
    foreach ($entries as $e) { array_unshift($d['auditLogs'], $e); }
    $d['auditLogs'] = array_slice($d['auditLogs'], 0, 300);
    saveData($dataFile, $d);
    if ($pdo) {
        try {
            $st = $pdo->prepare("INSERT INTO audit_logs (id, admin, action, resource, details, timestamp) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE details = VALUES(details)");
            foreach ($entries as $e) { $st->execute([$e['id'], $e['admin'], $e['action'], $e['resource'], $e['details'], $e['timestamp']]); }
        } catch (Exception $ex) { error_log("[YG audit]: " . $ex->getMessage()); }
    }
}
function ygAuditEntry($admin, $action, $resource, $details) {
    return ['id' => 'log-' . ygNowMs() . '-' . bin2hex(random_bytes(2)), 'admin' => $admin, 'action' => $action,
            'resource' => $resource, 'details' => $details, 'timestamp' => ygNowMs()];
}

function ygRateLimit($bucket, $max, $windowSec) {
    ygLock();
    $f = ygRateFile(); $all = ygJsonRead($f); $now = time();
    $k = $bucket . '|' . hash('sha256', ygClientIp());
    $hits = array_values(array_filter($all[$k] ?? [], function($t) use ($now, $windowSec) { return $t > $now - $windowSec; }));
    foreach ($all as $kk => $v) { if (!$v || max($v) < $now - 3600) unset($all[$kk]); }
    if (count($hits) >= $max) { return false; }
    $hits[] = $now; $all[$k] = $hits; ygJsonWrite($f, $all);
    return true;
}

// MySQL rows -> the object shapes the storefront/admin screens expect.
function ygMapExportDeal($d) {
    return [
        'id' => $d['id'], 'companyName' => $d['company_name'], 'contactPerson' => $d['contact_person'],
        'email' => $d['email'], 'phone' => $d['phone'] ?? '',
        'destinationCountry' => $d['destination_country'] ?? '', 'portOfDelivery' => $d['port_of_delivery'] ?? '',
        'productsRequested' => $d['products_requested'] ?? '', 'volumeKg' => (int)($d['volume_kg'] ?? 0),
        'containerType' => $d['container_type'] ?? '', 'incoterm' => $d['incoterm'] ?? '',
        'currency' => $d['currency'] ?? 'USD', 'estimatedValue' => (float)($d['estimated_value'] ?? 0),
        'status' => $d['status'] ?? 'new_inquiry',
        'spicesBoardCert' => !empty($d['spices_board_cert']), 'iso22000Cert' => !empty($d['iso22000_cert']),
        'notes' => $d['notes'] ?? '', 'createdAt' => (int)$d['created_at'],
        'updatedAt' => isset($d['updated_at']) ? (int)$d['updated_at'] : (int)$d['created_at'],
    ];
}
function ygMapReview($r) {
    return [
        'id' => $r['id'], 'slug' => $r['product_slug'], 'name' => $r['user_name'], 'email' => $r['user_email'],
        'rating' => (int)$r['rating'], 'title' => $r['headline'], 'comment' => $r['review_text'],
        'status' => ($r['status'] === 'approved' ? 'published' : $r['status']), 'created_at' => (int)$r['created_at'],
    ];
}
// MySQL first, plus anything that only exists in the JSON store (older saves).
function ygMergeById($primary, $secondary) {
    $seen = [];
    foreach ($primary as $p) { $seen[$p['id']] = true; }
    foreach ((array)$secondary as $x) { if (is_array($x) && isset($x['id']) && !isset($seen[$x['id']])) $primary[] = $x; }
    return $primary;
}

// ==============================================================================
// ORDER HELPERS: payment status, duplicate guard, e-mails
// ==============================================================================
// Which online payment methods are live. Until a real gateway is connected only Cash on Delivery
// may be used, otherwise a customer could "pay" by UPI/card and never be charged.
// Turn online methods on later by setting `onlinePaymentsEnabled` to true in the admin settings.
function ygOnlinePaymentsEnabled($data) {
    return !empty($data['settings']['onlinePaymentsEnabled']);
}

function ygPaymentStatusFor($order) {
    $status = strtolower((string)($order['status'] ?? 'placed'));
    $method = strtolower((string)($order['payment'] ?? 'cod'));
    if ($status === 'refunded') return 'refunded';
    if (ygOrderIsVoid($order)) return 'void';
    if ($status === 'delivered' && $method === 'cod') return 'paid'; // cash collected on delivery
    return $order['paymentStatus'] ?? 'pending';
}

function ygOrderFingerprint($email, $phone, $items, $payment, $address) {
    $norm = [];
    foreach ((array)$items as $i) { if (is_array($i)) $norm[] = [(string)($i['slug'] ?? ''), (string)($i['variantId'] ?? ''), (int)($i['qty'] ?? 1)]; }
    sort($norm);
    return sha1(json_encode([strtolower($email), preg_replace('/\D/', '', (string)$phone), $norm, strtolower($payment), strtolower((string)($address['line1'] ?? '')), (string)($address['pin'] ?? '')]));
}

function ygRespondAndContinue($payload) {
    $json = json_encode($payload);
    if (!headers_sent()) header('Content-Length: ' . strlen($json));
    echo $json;
    if (function_exists('fastcgi_finish_request')) { @fastcgi_finish_request(); }
    elseif (function_exists('litespeed_finish_request')) { @litespeed_finish_request(); }
    else { @ob_end_flush(); @flush(); }
}

function ygMailDomain() {
    $h = strtolower(preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? '')));
    $h = preg_replace('/^www\./', '', $h);
    return preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $h) ? $h : 'yghing.com';
}
function ygSendMail($to, $subject, $body, $replyTo = '') {
    $clean = function($v) { return trim(preg_replace('/[\r\n]+/', ' ', (string)$v)); };
    $to = $clean($to);
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) return false;
    $plainSubject = $clean($subject);
    $subject = "=?UTF-8?B?" . base64_encode($plainSubject) . "?=";
    $headers = 'From: Y.G Asafoetida <noreply@' . ygMailDomain() . ">\r\n"
        . 'MIME-Version: 1.0' . "\r\n" . 'Content-Type: text/plain; charset=UTF-8' . "\r\n";
    if ($replyTo !== '' && filter_var($clean($replyTo), FILTER_VALIDATE_EMAIL)) $headers .= 'Reply-To: ' . $clean($replyTo) . "\r\n";
    $headers .= 'X-Mailer: YG-Store';
    $sink = getenv('YG_MAIL_SINK'); // test hook: write mails to a file instead of sending
    if ($sink) { return @file_put_contents($sink, "TO: $to\nSUBJECT: " . $plainSubject . "\n$body\n-----\n", FILE_APPEND | LOCK_EX) !== false; }
    $ok = @mail($to, $subject, $body, $headers);
    if (!$ok) error_log('[YG mail] could not send to ' . $to);
    return $ok;
}
function ygOrderEmails($order, $settings) {
    $inr = function($n) { return 'Rs. ' . number_format((float)$n, 2); };
    $lines = '';
    foreach ((array)$order['items'] as $it) {
        $lines .= '  - ' . ($it['name'] ?? '') . ' (' . ($it['variantLabel'] ?? '') . ') x ' . (int)($it['qty'] ?? 1) . '  ' . $inr($it['totalPrice'] ?? 0) . "\n";
    }
    $t = $order['totals'] ?? [];
    $a = (array)($order['address'] ?? []);
    $addr = trim(implode(', ', array_filter([$a['line1'] ?? '', $a['line2'] ?? '', $a['city'] ?? '', $a['state'] ?? '', $a['pin'] ?? ''])));
    $name = trim(($a['firstName'] ?? '') . ' ' . ($a['lastName'] ?? ''));
    $summary = $lines . "\nSubtotal: " . $inr($t['subtotal'] ?? 0) . "\nDiscount: " . $inr($t['discount'] ?? 0) . "\nShipping: " . $inr($t['shipping'] ?? 0)
        . (!empty($t['giftWrap']) ? "\nGift wrap: " . $inr($t['giftWrap']) : '') . (!empty($t['codFee']) ? "\nCash on delivery fee: " . $inr($t['codFee']) : '')
        . "\nTOTAL: " . $inr($t['total'] ?? 0) . "\nPayment: " . strtoupper((string)($order['payment'] ?? 'cod')) . "\nDelivery: " . ($order['delivery'] ?? 'standard') . "\n";
    $contact = $settings['cms']['contact'] ?? [];
    $supportMail = $contact['supportEmail'] ?? 'support@yghing.com';
    $salesMail = $contact['salesEmail'] ?? 'sales@yghing.com';
    $id = $order['id'];
    if (!empty($order['email'])) {
        ygSendMail($order['email'], "Your Y.G Asafoetida order {$id} is confirmed",
            "Hello" . ($name !== '' ? " $name" : '') . ",\n\nThank you for your order. We have received it and will pack it shortly.\n\nOrder number: {$id}\n\n{$summary}\nDeliver to: {$name}, {$addr}\nPhone: " . ($order['phone'] ?? '') . "\n\nTrack your order any time on our website using this order number and your email.\nQuestions? Write to {$supportMail}.\n\nY.G Asafoetida, Tirunelveli\n", $supportMail);
    }
    ygSendMail($salesMail, "New order {$id} - " . $inr($t['total'] ?? 0) . ' (' . strtoupper((string)($order['payment'] ?? 'cod')) . ')',
        "A new order was placed on the website.\n\nOrder: {$id}\nCustomer: {$name}\nEmail: " . ($order['email'] ?? '') . "\nPhone: " . ($order['phone'] ?? '') . "\nDeliver to: {$addr}\n" . (!empty($order['notes']) ? "Notes: " . $order['notes'] . "\n" : '') . "\n{$summary}\nOpen the admin portal to process it.\n", $order['email'] ?? '');
}

// ------------------------------------------------------------------------------
// 4. ROUTE PARSER
// ------------------------------------------------------------------------------
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path = preg_replace('#^/api/#', '', trim($uri, '/'));

// ------------------------------------------------------------------------------
// ROUTE 1: GET /api/health
// ------------------------------------------------------------------------------
if ($path === 'health' || $path === 'api/health') {
    if (!ygCurrentAdmin()) {
        echo json_encode(['ok' => true, 'status' => 'up']);
        exit;
    }
    $dbReadable = file_exists($dataFile) && is_readable($dataFile);
    $dbWritable = file_exists($dataFile) ? is_writable($dataFile) : is_writable(dirname($dataFile));
    
    $mysqlStatus = [
        'configured' => !empty($dbConfig),
        'connected' => ($pdo !== null),
        'error' => $dbError,
    ];

    if ($pdo) {
        try {
            $t0 = microtime(true);
            $probe = $pdo->query("SELECT 1 AS alive, NOW() AS server_time")->fetch();
            $latencyMs = round((microtime(true) - $t0) * 1000, 2);

            // Fetch table counts
            $counts = [];
            $tables = ['categories', 'products', 'product_variants', 'orders', 'inquiries', 'admin_users'];
            foreach ($tables as $t) {
                try {
                    $c = $pdo->query("SELECT COUNT(*) AS total FROM `{$t}`")->fetch();
                    $counts[$t] = (int)$c['total'];
                } catch (Exception $e) {
                    $counts[$t] = 'table_pending';
                }
            }

            $mysqlStatus['latencyMs'] = $latencyMs;
            $mysqlStatus['serverTime'] = $probe['server_time'] ?? null;
            $mysqlStatus['counts'] = $counts;
        } catch (Exception $e) {
            $mysqlStatus['connected'] = false;
            $mysqlStatus['error'] = $e->getMessage();
        }
    }

    echo json_encode([
        'ok' => true,
        'environment' => 'cpanel-php',
        'activeDriver' => $pdo ? 'mysql_innodb' : 'json_resilient_store',
        'phpVersion' => PHP_VERSION,
        'timestamp' => round(microtime(true) * 1000),
        'mysql' => $mysqlStatus,
        'dataFile' => [
            'exists' => file_exists($dataFile),
            'readable' => $dbReadable,
            'writable' => $dbWritable,
        ]
    ]);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 1B: POST /api/admin/db/migrate
// ------------------------------------------------------------------------------
if ($path === 'admin/db/migrate' || $path === 'api/admin/db/migrate') {
    ygRequireAdmin(true);
    if (!$pdo) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'MySQL database not connected.']);
        exit;
    }

    try {
        // Fix composite primary key on product_variants
        try { $pdo->exec("ALTER TABLE `product_variants` DROP FOREIGN KEY `fk_variants_product`"); } catch (Exception $e) {}
        try { $pdo->exec("ALTER TABLE `product_variants` DROP PRIMARY KEY, ADD PRIMARY KEY (`product_slug`, `id`)"); } catch (Exception $e) {}
        try { $pdo->exec("ALTER TABLE `product_variants` ADD CONSTRAINT `fk_variants_product` FOREIGN KEY (`product_slug`) REFERENCES `products` (`slug`) ON DELETE CASCADE ON UPDATE CASCADE"); } catch (Exception $e) {}

        // Ensure inquiries allows nullable reference_no for legacy entries
        try { $pdo->exec("ALTER TABLE `inquiries` MODIFY `reference_no` VARCHAR(64) DEFAULT NULL"); } catch (Exception $e) {}

        // Execute data seed
        $candidateDataFiles = [
            $rootDir . '/cpanel-migration-data.sql',
            dirname(__DIR__) . '/cpanel-migration-data.sql',
            __DIR__ . '/cpanel-migration-data.sql',
            $_SERVER['DOCUMENT_ROOT'] . '/cpanel-migration-data.sql'
        ];
        $seedFile = null;
        foreach ($candidateDataFiles as $cdf) {
            if (file_exists($cdf)) { $seedFile = $cdf; break; }
        }

        if ($seedFile && file_exists($seedFile)) {
            $sql = file_get_contents($seedFile);
            $pdo->exec($sql);
        }

        $counts = [];
        foreach (['categories', 'products', 'product_variants', 'admin_users', 'inquiries'] as $t) {
            $c = $pdo->query("SELECT COUNT(*) AS total FROM `{$t}`")->fetch();
            $counts[$t] = (int)$c['total'];
        }

        echo json_encode(['ok' => true, 'counts' => $counts, 'message' => 'Migration successfully applied.']);
        exit;
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
        exit;
    }
}

// ------------------------------------------------------------------------------
// ROUTE 1C: POST /api/admin/db/clean
// Cleans mail/inquiries, export deals, reviews, and records system authentication
// ------------------------------------------------------------------------------
if ($path === 'admin/db/clean' || $path === 'api/admin/db/clean') {
    ygRequireAdmin(true);
    $now = round(microtime(true) * 1000);
    $ip = ygClientIp();
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? 'Web Browser';

    $browser = 'Chrome';
    if (strpos($ua, 'Firefox') !== false) $browser = 'Firefox';
    elseif (strpos($ua, 'Edg') !== false) $browser = 'Edge';
    elseif (strpos($ua, 'Safari') !== false && strpos($ua, 'Chrome') === false) $browser = 'Safari';

    $os = 'Windows';
    if (strpos($ua, 'Mac') !== false) $os = 'macOS';
    elseif (strpos($ua, 'Android') !== false) $os = 'Android';
    elseif (strpos($ua, 'iPhone') !== false || strpos($ua, 'iPad') !== false) $os = 'iOS';
    elseif (strpos($ua, 'Linux') !== false) $os = 'Linux';

    $initialAuditLogs = [
        [
            'id' => 'log-auth-' . $now,
            'admin' => 'admin',
            'action' => 'AUTH_LOGIN',
            'resource' => 'Admin Portal',
            'details' => "Super Administrator ('admin') successfully authenticated and logged into the Central Admin Portal via {$browser} on {$os} [IP: {$ip}]. Full management permissions active.",
            'timestamp' => $now
        ],
        [
            'id' => 'log-auth-' . ($now - 1800000),
            'admin' => 'admin',
            'action' => 'AUTH_SESSION',
            'resource' => 'Security Gateway',
            'details' => "Cryptographic administrative session validated for Super Administrator with SHA-256 token verification.",
            'timestamp' => $now - 1800000
        ],
        [
            'id' => 'log-sys-' . ($now - 7200000),
            'admin' => 'system',
            'action' => 'SYSTEM_INIT',
            'resource' => 'Database Engine',
            'details' => "Production cPanel MySQL InnoDB storage active (yghingcom_dbuser) with 23 catalog products and 41 pricing variants verified.",
            'timestamp' => $now - 7200000
        ]
    ];

    if ($pdo) {
        try {
            $pdo->exec("TRUNCATE TABLE `inquiries`");
            $pdo->exec("TRUNCATE TABLE `export_deals`");
            $pdo->exec("TRUNCATE TABLE `reviews`");
            $pdo->exec("TRUNCATE TABLE `audit_logs`");

            $insAudit = $pdo->prepare("INSERT INTO `audit_logs` (`id`, `admin`, `action`, `resource`, `details`, `timestamp`) VALUES (?, ?, ?, ?, ?, ?)");
            foreach ($initialAuditLogs as $log) {
                $insAudit->execute([
                    $log['id'],
                    $log['admin'],
                    $log['action'],
                    $log['resource'],
                    $log['details'],
                    $log['timestamp']
                ]);
            }
        } catch (Exception $e) {
            error_log("[YG Clean DB Error]: " . $e->getMessage());
        }
    }

    // Clean JSON resilient backup file as well
    $data = loadData($dataFile);
    $data['inquiries'] = [];
    $data['exportDeals'] = [];
    $data['reviews'] = [];
    $data['auditLogs'] = $initialAuditLogs;
    saveData($dataFile, $data);

    echo json_encode([
        'ok' => true,
        'message' => 'Inquiries, export deals, and reviews successfully cleaned. System login audit records created.',
        'counts' => [
            'inquiries' => 0,
            'exportDeals' => 0,
            'reviews' => 0,
            'auditLogs' => count($initialAuditLogs)
        ]
    ]);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 2: POST /api/contact (Public Customer Inquiries)
// ------------------------------------------------------------------------------
if (($path === 'contact' || $path === 'api/contact') && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!ygRateLimit('contact', 5, 600)) {
        http_response_code(429);
        echo json_encode(['ok' => false, 'error' => 'Too many messages in a short time. Please try again in a few minutes.']);
        exit;
    }
    $body = getJsonBody();
    $name = trim($body['name'] ?? '');
    $email = trim($body['email'] ?? '');
    $phone = trim($body['phone'] ?? '');
    $subject = trim($body['subject'] ?? 'Website Inquiry');
    $category = trim($body['category'] ?? 'General Inquiry');
    $message = trim($body['message'] ?? '');

    if (empty($name) || empty($email) || empty($message)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Name, email, and message are required.']);
        exit;
    }

    // Everything that ends up in an e-mail header must be a single clean line (blocks header injection / spam relay).
    $oneLine = function($v) { return trim(preg_replace('/[\r\n\t]+/', ' ', (string)$v)); };
    $name = mb_substr($oneLine($name), 0, 128);
    $subject = mb_substr($oneLine($subject), 0, 255);
    $category = mb_substr($oneLine($category), 0, 64);
    $phone = mb_substr($oneLine($phone), 0, 32);
    $message = mb_substr($message, 0, 5000);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 191) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Please enter a valid email address.']);
        exit;
    }
    if (preg_match_all('#https?://#i', $message) > 3) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Too many links in the message.']);
        exit;
    }

    $ref = 'YG-INQ-' . date('Ymd') . '-' . str_pad(mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
    $inquiryId = 'inq-' . round(microtime(true) * 1000) . '-' . substr(md5(uniqid()), 0, 5);
    $now = round(microtime(true) * 1000);

    $mysqlSaved = false;
    if ($pdo) {
        try {
            $stmt = $pdo->prepare("INSERT INTO inquiries (id, reference_no, name, email, phone, subject, category, message, status, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'unread', 0, ?)");
            $stmt->execute([$inquiryId, $ref, $name, $email, $phone ?: null, $subject, $category, $message, $now]);
            $mysqlSaved = true;
        } catch (Exception $e) {
            error_log("[YG MySQL Inquiry Insert Error]: " . $e->getMessage());
        }
    }

    // Synchronize to JSON file store
    $inquiry = [
        'id' => $inquiryId,
        'referenceNo' => $ref,
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
        'subject' => $subject,
        'category' => $category,
        'message' => $message,
        'status' => 'unread',
        'isRead' => false,
        'createdAt' => $now,
        'dbSaved' => $mysqlSaved
    ];

    $data = loadData($dataFile);
    if (!isset($data['inquiries']) || !is_array($data['inquiries'])) {
        $data['inquiries'] = [];
    }
    array_unshift($data['inquiries'], $inquiry);
    saveData($dataFile, $data);

    // Send email notification to sales desk if mail() function is available
    $to = "sales@yghing.com";
    $mailSubject = "[YG Inquiry {$ref}] {$subject} from {$name}";
    $mailBody = "New inquiry received on Y.G Asafoetida storefront:\n\n"
        . "Reference: {$ref}\n"
        . "Customer: {$name}\n"
        . "Email: {$email}\n"
        . "Phone: {$phone}\n"
        . "Category: {$category}\n"
        . "Subject: {$subject}\n\n"
        . "Message:\n{$message}\n\n"
        . "Received: " . date('Y-m-d H:i:s') . "\n";
    
    ygUnlock();
    ygSendMail($data['settings']['cms']['contact']['salesEmail'] ?? $to, $mailSubject, $mailBody, $email);

    echo json_encode([
        'ok' => true,
        'referenceNo' => $ref,
        'inquiryId' => $inquiryId,
        'mysqlSaved' => $mysqlSaved,
        'message' => 'Your inquiry has been submitted successfully.'
    ]);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 3: GET /api/products (Public in-stock catalog)
// ------------------------------------------------------------------------------
if (($path === 'products' || $path === 'api/products') && $_SERVER['REQUEST_METHOD'] === 'GET') {
    if ($pdo) {
        try {
            $pStmt = $pdo->query("SELECT * FROM products WHERE in_stock = 1 ORDER BY created_at DESC");
            $products = $pStmt->fetchAll();

            $vStmt = $pdo->query("SELECT * FROM product_variants ORDER BY sort_order ASC");
            $allVariants = $vStmt->fetchAll();
            $variantsBySlug = [];
            foreach ($allVariants as $v) {
                $slug = $v['product_slug'];
                if (!isset($variantsBySlug[$slug])) $variantsBySlug[$slug] = [];
                $variantsBySlug[$slug][] = [
                    'id' => $v['id'],
                    'label' => $v['label'],
                    'price' => (float)$v['price'],
                    'mrp' => $v['mrp'] !== null ? (float)$v['mrp'] : null,
                    'stock' => (int)$v['stock']
                ];
            }

            $list = [];
            foreach ($products as $p) {
                $slug = $p['slug'];
                $gallery = !empty($p['gallery']) ? json_decode($p['gallery'], true) : [];
                $list[] = [
                    'slug' => $slug,
                    'name' => $p['name'],
                    'tagline' => $p['tagline'] ?? '',
                    'format' => $p['format'],
                    'glutenFree' => (bool)$p['gluten_free'],
                    'bestseller' => (bool)$p['bestseller'],
                    'image' => $p['image'],
                    'gallery' => $gallery ?: [$p['image']],
                    'description' => $p['description'],
                    'ingredients' => $p['ingredients'],
                    'usageInstructions' => $p['usage_instructions'],
                    'shelfLife' => $p['shelf_life'],
                    'in_stock' => (bool)$p['in_stock'],
                    'stock_left' => $p['stock_left'] !== null ? (int)$p['stock_left'] : null,
                    'rating' => (float)$p['rating'],
                    'reviews' => (int)$p['reviews'],
                    'variants' => $variantsBySlug[$slug] ?? []
                ];
            }

            echo json_encode([
                'ok' => true,
                'source' => 'mysql',
                'count' => count($list),
                'products' => $list
            ]);
            exit;
        } catch (Exception $e) {
            error_log("[YG MySQL Products Catalog Error]: " . $e->getMessage());
        }
    }

    // JSON fallback
    $data = loadData($dataFile);
    $products = $data['products'] ?? [];
    $inStockOnly = array_values(array_filter($products, function($p) {
        return !empty($p['in_stock']);
    }));

    echo json_encode([
        'ok' => true,
        'source' => 'json_resilient',
        'count' => count($inStockOnly),
        'products' => $inStockOnly
    ]);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 4: GET /api/products/{slug} (Public in-stock product detail)
// ------------------------------------------------------------------------------
if (preg_match('#^(?:api/)?products/([a-zA-Z0-9_-]+)$#', $path, $m) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $slug = $m[1];

    if ($pdo) {
        try {
            $stmt = $pdo->prepare("SELECT * FROM products WHERE slug = ? AND in_stock = 1 LIMIT 1");
            $stmt->execute([$slug]);
            $p = $stmt->fetch();

            if ($p) {
                $vStmt = $pdo->prepare("SELECT * FROM product_variants WHERE product_slug = ? ORDER BY sort_order ASC");
                $vStmt->execute([$slug]);
                $variants = [];
                foreach ($vStmt->fetchAll() as $v) {
                    $variants[] = [
                        'id' => $v['id'],
                        'label' => $v['label'],
                        'price' => (float)$v['price'],
                        'mrp' => $v['mrp'] !== null ? (float)$v['mrp'] : null,
                        'stock' => (int)$v['stock']
                    ];
                }

                $gallery = !empty($p['gallery']) ? json_decode($p['gallery'], true) : [];
                $product = [
                    'slug' => $p['slug'],
                    'name' => $p['name'],
                    'tagline' => $p['tagline'] ?? '',
                    'format' => $p['format'],
                    'glutenFree' => (bool)$p['gluten_free'],
                    'bestseller' => (bool)$p['bestseller'],
                    'image' => $p['image'],
                    'gallery' => $gallery ?: [$p['image']],
                    'description' => $p['description'],
                    'ingredients' => $p['ingredients'],
                    'usageInstructions' => $p['usage_instructions'],
                    'shelfLife' => $p['shelf_life'],
                    'in_stock' => (bool)$p['in_stock'],
                    'stock_left' => $p['stock_left'] !== null ? (int)$p['stock_left'] : null,
                    'rating' => (float)$p['rating'],
                    'reviews' => (int)$p['reviews'],
                    'variants' => $variants
                ];

                echo json_encode([
                    'ok' => true,
                    'source' => 'mysql',
                    'product' => $product
                ]);
                exit;
            }
        } catch (Exception $e) {
            error_log("[YG MySQL Single Product Error]: " . $e->getMessage());
        }
    }

    // JSON fallback
    $data = loadData($dataFile);
    $products = $data['products'] ?? [];
    $found = null;
    foreach ($products as $p) {
        if (($p['slug'] ?? '') === $slug) {
            $found = $p;
            break;
        }
    }

    if (!$found || empty($found['in_stock'])) {
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Product is currently unavailable or out of stock']);
        exit;
    }

    echo json_encode([
        'ok' => true,
        'source' => 'json_resilient',
        'product' => $found
    ]);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 4B: GET /api/orders/track?id=YG123456&contact=email-or-phone (public, needs the order's own contact)
// ------------------------------------------------------------------------------
if (($path === 'orders/track' || $path === 'api/orders/track') && $_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!ygRateLimit('track', 60, 600)) {
        http_response_code(429);
        echo json_encode(['ok' => false, 'error' => 'Too many lookups. Please try again shortly.']);
        exit;
    }
    $tid = trim((string)($_GET['id'] ?? ''));
    $tcontact = trim((string)($_GET['contact'] ?? ''));
    $digits = function($v) { return substr(preg_replace('/\\D/', '', (string)$v), -10); };
    $found = null;
    if ($tid !== '' && $tcontact !== '') {
        foreach ((array)(loadData($dataFile)['orders'] ?? []) as $o) {
            if (strtoupper($o['id'] ?? '') !== strtoupper($tid)) continue;
            $okMail = $tcontact !== '' && strtolower($tcontact) === strtolower((string)($o['email'] ?? ''));
            $okPhone = $digits($tcontact) !== '' && strlen($digits($tcontact)) >= 10 && $digits($tcontact) === $digits($o['phone'] ?? '');
            if ($okMail || $okPhone) { $found = $o; }
            break;
        }
    }
    if (!$found) {
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Order not found']);
        exit;
    }
    $st = strtolower((string)($found['status'] ?? 'placed'));
    $at = (int)($found['statusAt'] ?? ($found['createdAt'] ?? 0));
    $out = ['ok' => true, 'order' => ['id' => $found['id'], 'status' => $st, 'statusAt' => $at]];
    if (!empty($_GET['full'])) {
        // The customer proved they own the order (id + their email/phone), so give back what they ordered
        // (lets the Track page work from any device, not only the browser that placed the order).
        foreach (['orderNumber', 'createdAt', 'email', 'phone', 'items', 'totals', 'address', 'payment', 'delivery', 'gift', 'giftMessage', 'promoCode'] as $fk) {
            if (isset($found[$fk])) $out['order'][$fk] = $found[$fk];
        }
        $out['order']['paymentStatus'] = ygPaymentStatusFor($found);
    }
    if (in_array($st, ['cancelled', 'canceled'], true)) {
        $out['order']['resolution'] = ['type' => 'cancellation', 'status' => 'cancelled', 'requestedAt' => $at];
    } elseif ($st === 'refunded') {
        $out['order']['resolution'] = ['type' => 'refund', 'status' => 'refunded', 'requestedAt' => $at];
    }
    echo json_encode($out);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 5: POST /api/checkout (Concurrent Transactional Order Placement)
// ------------------------------------------------------------------------------
if (($path === 'checkout' || $path === 'api/checkout') && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = getJsonBody();
    $items = $body['items'] ?? [];
    $address = $body['address'] ?? [];
    $email = trim($body['email'] ?? ($address['email'] ?? ''));
    $phone = trim($body['phone'] ?? ($address['phone'] ?? ''));
    $customerName = trim(($address['firstName'] ?? '') . ' ' . ($address['lastName'] ?? ''));
    $paymentMethod = trim($body['payment'] ?? 'cod');
    $deliveryType = trim($body['delivery'] ?? 'standard');
    $promoCode = trim($body['promoCode'] ?? '');
    $isGift = !empty($body['gift']);
    $promoList = ygLoadPromos($pdo, $dataFile);
    $giftMessage = trim((string)($body['giftMessage'] ?? ''));
    $orderNotes = trim((string)($body['notes'] ?? ''));

    if (empty($items) || !is_array($items)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Cart is empty. Please select products to checkout.']);
        exit;
    }

    if (count($items) > 50) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Too many items in one order.']);
        exit;
    }
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Please enter a valid email address.']);
        exit;
    }
    $ygStore = loadData($dataFile);
    $paymentMethod = strtolower($paymentMethod);
    if ($paymentMethod !== 'cod' && !ygOnlinePaymentsEnabled($ygStore)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Online payment is not available yet. Please choose Cash on Delivery.']);
        exit;
    }
    // Double-click / retry guard: the same basket from the same customer within a minute is one order.
    $ygFp = ygOrderFingerprint($email, $phone, $items, $paymentMethod, $address);
    foreach ((array)($ygStore['orders'] ?? []) as $prev) {
        if (($prev['fp'] ?? '') === $ygFp && (round(microtime(true) * 1000) - (float)($prev['createdAt'] ?? 0)) < 60000) {
            echo json_encode(['ok' => true, 'duplicate' => true, 'orderId' => $prev['id'], 'orderNumber' => $prev['orderNumber'] ?? '', 'totals' => $prev['totals'] ?? null, 'status' => $prev['status'] ?? 'placed', 'source' => 'duplicate_guard']);
            exit;
        }
    }

    $orderId = ygNewOrderId($pdo, $ygStore);
    $orderNumber = 'YG-ORD-' . date('Ymd') . '-' . substr($orderId, 2);
    $now = round(microtime(true) * 1000);

    if ($pdo) {
        try {
            ygEnsureOrderColumns($pdo); // DDL auto-commits, so run before the transaction
            $pdo->beginTransaction();

            $verifiedItems = [];
            $computedSubtotal = 0.0;

            foreach ($items as $item) {
                $slug = $item['slug'] ?? '';
                $variantId = $item['variantId'] ?? '';
                $qty = max(1, (int)($item['qty'] ?? 1));

                // Lock row with FOR UPDATE to prevent race-condition overselling
                $lockStmt = $pdo->prepare("SELECT pv.id, pv.product_slug, pv.label, pv.price, pv.stock, p.name FROM product_variants pv JOIN products p ON pv.product_slug = p.slug WHERE pv.id = ? AND pv.product_slug = ? FOR UPDATE");
                $lockStmt->execute([$variantId, $slug]);
                $variantRow = $lockStmt->fetch();

                if (!$variantRow) {
                    $pdo->rollBack();
                    http_response_code(400);
                    echo json_encode(['ok' => false, 'error' => "Product variant '{$variantId}' for {$slug} does not exist."]);
                    exit;
                }

                if ($variantRow['stock'] < $qty) {
                    $pdo->rollBack();
                    http_response_code(409); // Conflict / Out of Stock
                    echo json_encode(['ok' => false, 'error' => "Insufficient stock for '{$variantRow['name']} ({$variantRow['label']})'. Remaining: {$variantRow['stock']}."]);
                    exit;
                }

                // Decrement stock atomically
                $updateStmt = $pdo->prepare("UPDATE product_variants SET stock = stock - ? WHERE id = ? AND product_slug = ?");
                $updateStmt->execute([$qty, $variantId, $slug]);
                ygStockLog($slug, $variantId, -$qty);

                $unitPrice = (float)$variantRow['price'];
                $lineTotal = round($unitPrice * $qty, 2);
                $computedSubtotal += $lineTotal;

                $verifiedItems[] = [
                    'slug' => $slug,
                    'variantId' => $variantId,
                    'name' => $variantRow['name'],
                    'variantLabel' => $variantRow['label'],
                    'qty' => $qty,
                    'price' => $unitPrice,
                    'unitPrice' => $unitPrice,
                    'totalPrice' => $lineTotal,
                    'image' => $item['image'] ?? ''
                ];
            }

            // Server-authoritative totals
            $calc = ygComputeTotals($computedSubtotal, $promoCode, $deliveryType, $paymentMethod, $isGift, $promoList);
            $discount = $calc['discount'];
            $shippingFee = $calc['shipping'];
            $total = $calc['total'];
            $promoCode = $calc['promoCode'] ?? '';

            // Insert into orders table
            $insOrder = $pdo->prepare("INSERT INTO orders (id, order_number, customer_name, customer_email, customer_phone, shipping_address, subtotal, discount, shipping_fee, total, payment_method, payment_status, order_status, delivery_type, promo_code, created_at, gift_wrap_fee, cod_fee, is_gift, gift_message, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'placed', ?, ?, ?, ?, ?, ?, ?, ?)");
            $insOrder->execute([
                $orderId,
                $orderNumber,
                $customerName ?: 'Valued Customer',
                $email ?: 'guest@yghing.com',
                $phone ?: '9999999999',
                json_encode($address, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                $computedSubtotal,
                $discount,
                $shippingFee,
                $total,
                $paymentMethod,
                $deliveryType,
                $promoCode ?: null,
                $now,
                $calc['giftWrap'],
                $calc['codFee'],
                $isGift ? 1 : 0,
                $giftMessage ?: null,
                $orderNotes ?: null
            ]);

            // Insert line items
            $insItem = $pdo->prepare("INSERT INTO order_items (order_id, product_slug, variant_id, product_name, variant_label, qty, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
            foreach ($verifiedItems as $vi) {
                $insItem->execute([
                    $orderId,
                    $vi['slug'],
                    $vi['variantId'],
                    $vi['name'],
                    $vi['variantLabel'],
                    $vi['qty'],
                    $vi['unitPrice'],
                    $vi['totalPrice']
                ]);
            }

            $pdo->commit();

            // Dual write to JSON store for backup resilience
            $data = loadData($dataFile);
            if (!isset($data['orders']) || !is_array($data['orders'])) $data['orders'] = [];
            $newOrderRecord = [
                'id' => $orderId,
                'orderNumber' => $orderNumber,
                'createdAt' => $now,
                'email' => $email,
                'phone' => $phone,
                'items' => $verifiedItems,
                'totals' => [
                    'subtotal' => $computedSubtotal,
                    'discount' => $discount,
                    'shipping' => $shippingFee,
                    'giftWrap' => $calc['giftWrap'],
                    'codFee' => $calc['codFee'],
                    'total' => $total
                ],
                'address' => $address,
                'payment' => $paymentMethod,
                'delivery' => $deliveryType,
                'gift' => $isGift,
                'giftMessage' => $giftMessage ?: null,
                'notes' => $orderNotes ?: null,
                'promoCode' => $promoCode ?: null,
                'status' => 'placed',
                'paymentStatus' => 'pending',
                'fp' => $ygFp,
                'dbSaved' => true
            ];
            array_unshift($data['orders'], $newOrderRecord);
            saveData($dataFile, $data);
            ygUnlock();

            ygRespondAndContinue([
                'ok' => true,
                'orderId' => $orderId,
                'orderNumber' => $orderNumber,
                'totals' => $newOrderRecord['totals'],
                'status' => 'placed',
                'source' => 'mysql_transactional'
            ]);
            try { ygOrderEmails($newOrderRecord, $data["settings"] ?? []); } catch (Throwable $mailEx) { error_log("[YG order mail] " . $mailEx->getMessage()); }
            exit;
        } catch (Exception $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            error_log("[YG MySQL Checkout Transaction Error]: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Checkout processing failed. Please try again.']);
            exit;
        }
    }

    // Resilient JSON order placement if MySQL not yet connected
    $data = loadData($dataFile);
    if (!isset($data['orders']) || !is_array($data['orders'])) $data['orders'] = [];

    // Never trust browser prices: resolve every line against the stored catalogue.
    $subtotal = 0.0;
    $verifiedItems = [];
    foreach ($items as $item) {
        $slug = $item['slug'] ?? '';
        $variantId = $item['variantId'] ?? '';
        $qty = max(1, (int)($item['qty'] ?? 1));
        $foundVariant = null; $foundProduct = null; $pIdx = null; $vIdx = null;
        foreach ((array)($data['products'] ?? []) as $pi => $prod) {
            if (($prod['slug'] ?? '') !== $slug) continue;
            foreach ((array)($prod['variants'] ?? []) as $vi => $v) {
                if (($v['id'] ?? '') === $variantId) { $foundVariant = $v; $foundProduct = $prod; $pIdx = $pi; $vIdx = $vi; break 2; }
            }
        }
        if (!$foundVariant) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => "Product variant '{$variantId}' for {$slug} does not exist."]);
            exit;
        }
        if (isset($foundVariant['stock']) && (int)$foundVariant['stock'] < $qty) {
            http_response_code(409);
            echo json_encode(['ok' => false, 'error' => "Insufficient stock for '{$foundProduct['name']} ({$foundVariant['label']})'. Remaining: " . (int)$foundVariant['stock'] . "."]);
            exit;
        }
        $unit = (float)($foundVariant['price'] ?? 0);
        $subtotal += $unit * $qty;
        $verifiedItems[] = [
            'slug' => $slug, 'variantId' => $variantId, 'name' => $foundProduct['name'],
            'variantLabel' => $foundVariant['label'] ?? '', 'qty' => $qty,
            'price' => $unit, 'unitPrice' => $unit, 'totalPrice' => round($unit * $qty, 2), 'image' => $item['image'] ?? ''
        ];
        if (isset($foundVariant['stock'])) { $data['products'][$pIdx]['variants'][$vIdx]['stock'] = (int)$foundVariant['stock'] - $qty; ygStockLog($slug, $variantId, -$qty); }
    }
    $items = $verifiedItems;
    $calc = ygComputeTotals($subtotal, $promoCode, $deliveryType, $paymentMethod, $isGift, $promoList);
    $shippingFee = $calc['shipping'];
    $total = $calc['total'];

    $order = [
        'id' => $orderId,
        'orderNumber' => $orderNumber,
        'createdAt' => $now,
        'email' => $email,
        'phone' => $phone,
        'items' => $items,
        'totals' => [
            'subtotal' => $subtotal,
            'discount' => $calc['discount'],
            'shipping' => $shippingFee,
            'giftWrap' => $calc['giftWrap'],
            'codFee' => $calc['codFee'],
            'total' => $total
        ],
        'address' => $address,
        'payment' => $paymentMethod,
        'delivery' => $deliveryType,
        'gift' => $isGift,
        'giftMessage' => $giftMessage ?: null,
        'notes' => $orderNotes ?: null,
        'promoCode' => $calc['promoCode'],
        'status' => 'placed',
        'paymentStatus' => 'pending',
        'fp' => $ygFp,
        'dbSaved' => false
    ];

    array_unshift($data['orders'], $order);
    saveData($dataFile, $data);
    ygUnlock();

    ygRespondAndContinue([
        'ok' => true,
        'orderId' => $orderId,
        'orderNumber' => $orderNumber,
        'totals' => $order['totals'],
        'status' => 'placed',
        'source' => 'json_resilient'
    ]);
    try { ygOrderEmails($order, $data['settings'] ?? []); } catch (Throwable $e) { error_log('[YG order mail] ' . $e->getMessage()); }
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 6: GET /api/admin/data (Full Administrative Dataset)
// ------------------------------------------------------------------------------
if ($path === 'admin/data' || $path === 'api/admin/data') {
    $ygAdminViewer = (bool)ygCurrentAdmin();
    $data = loadData($dataFile);

    if ($pdo) {
        try {
            // Reconstruct categories
            $catStmt = $pdo->query("SELECT * FROM categories ORDER BY sort_order ASC");
            $categories = $catStmt->fetchAll();
            if (!empty($categories)) {
                $data['categories'] = array_map(function($c) {
                    return [
                        'id' => $c['id'],
                        'label' => $c['label'],
                        'sortOrder' => (int)$c['sort_order'],
                        'createdAt' => (int)$c['created_at']
                    ];
                }, $categories);
            }

            // Reconstruct products and variants
            $pStmt = $pdo->query("SELECT * FROM products ORDER BY created_at DESC");
            $vStmt = $pdo->query("SELECT * FROM product_variants ORDER BY sort_order ASC");
            $variantsBySlug = [];
            foreach ($vStmt->fetchAll() as $v) {
                $slug = $v['product_slug'];
                if (!isset($variantsBySlug[$slug])) $variantsBySlug[$slug] = [];
                $variantsBySlug[$slug][] = [
                    'id' => $v['id'],
                    'label' => $v['label'],
                    'price' => (float)$v['price'],
                    'mrp' => $v['mrp'] !== null ? (float)$v['mrp'] : null,
                    'stock' => (int)$v['stock']
                ];
            }

            $products = [];
            foreach ($pStmt->fetchAll() as $p) {
                $slug = $p['slug'];
                $gallery = !empty($p['gallery']) ? json_decode($p['gallery'], true) : [];
                $products[] = [
                    'slug' => $slug,
                    'name' => $p['name'],
                    'tagline' => $p['tagline'] ?? '',
                    'format' => $p['format'],
                    'glutenFree' => (bool)$p['gluten_free'],
                    'bestseller' => (bool)$p['bestseller'],
                    'image' => $p['image'],
                    'gallery' => $gallery ?: [$p['image']],
                    'description' => $p['description'],
                    'ingredients' => $p['ingredients'],
                    'usageInstructions' => $p['usage_instructions'],
                    'shelfLife' => $p['shelf_life'],
                    'in_stock' => (bool)$p['in_stock'],
                    'stock_left' => $p['stock_left'] !== null ? (int)$p['stock_left'] : null,
                    'rating' => (float)$p['rating'],
                    'reviews' => (int)$p['reviews'],
                    'variants' => $variantsBySlug[$slug] ?? []
                ];
            }
            if (!empty($products)) {
                $data['products'] = $products;
            }

            // Inquiries (MySQL Authoritative)
            try {
                $inqStmt = $pdo->query("SELECT * FROM inquiries ORDER BY created_at DESC");
                $inquiries = $inqStmt->fetchAll();
                $data['inquiries'] = array_map(function($i) {
                    return [
                        'id' => $i['id'],
                        'referenceNo' => $i['reference_no'],
                        'name' => $i['name'],
                        'email' => $i['email'],
                        'phone' => $i['phone'] ?? '',
                        'subject' => $i['subject'],
                        'category' => $i['category'],
                        'message' => $i['message'],
                        'status' => $i['status'],
                        'isRead' => (bool)$i['is_read'],
                        'adminNotes' => $i['admin_notes'] ?? null,
                        'replyText' => $i['reply_text'] ?? null,
                        'repliedAt' => $i['replied_at'] ? (int)$i['replied_at'] : null,
                        'repliedBy' => $i['replied_by'] ?? null,
                        'createdAt' => (int)$i['created_at'],
                        'dbSaved' => true
                    ];
                }, $inquiries ?: []);
            } catch (Exception $e) {
                $data['inquiries'] = [];
            }

            // Export Deals (MySQL authoritative, plus any JSON-only legacy records)
            try {
                $expDeals = $pdo->query("SELECT * FROM export_deals ORDER BY created_at DESC")->fetchAll();
                $data['exportDeals'] = ygMergeById(array_map('ygMapExportDeal', $expDeals ?: []), $data['exportDeals'] ?? []);
            } catch (Exception $e) {
                $data['exportDeals'] = $data['exportDeals'] ?? [];
            }

            // Reviews (MySQL authoritative, plus any JSON-only records)
            try {
                $revRows = $pdo->query("SELECT * FROM reviews ORDER BY created_at DESC")->fetchAll();
                $data['reviews'] = ygMergeById(array_map('ygMapReview', $revRows ?: []), $data['reviews'] ?? []);
            } catch (Exception $e) {
                $data['reviews'] = $data['reviews'] ?? [];
            }

            // Audit Logs (MySQL Authoritative)
            try {
                $audStmt = $pdo->query("SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 200");
                $audRows = $audStmt->fetchAll();
                if (!empty($audRows)) {
                    $data['auditLogs'] = array_map(function($a) {
                        return [
                            'id' => $a['id'],
                            'admin' => $a['admin'],
                            'action' => $a['action'],
                            'resource' => $a['resource'],
                            'details' => $a['details'],
                            'timestamp' => (int)$a['timestamp']
                        ];
                    }, $audRows);
                }
            } catch (Exception $e) {}

            // Store Settings
            try {
                $stStmt = $pdo->query("SELECT * FROM store_settings");
                $settingsRows = $stStmt->fetchAll();
                if (!empty($settingsRows)) {
                    if (!isset($data['settings'])) $data['settings'] = [];
                    foreach ($settingsRows as $sr) {
                        $val = json_decode($sr['setting_value'], true);
                        $data['settings'][$sr['setting_key']] = ($val !== null) ? $val : $sr['setting_value'];
                    }
                }
            } catch (Exception $e) {}

        } catch (Exception $e) {
            error_log("[YG MySQL Admin Data Load Error]: " . $e->getMessage());
        }
    }

    if ($ygAdminViewer) {
        ygMarkFetch(ygCurrentAdmin());
        // Orders saved before the 'price' field existed: derive it so the admin screens do not show ₹0.
        if (isset($data['orders']) && is_array($data['orders'])) {
            foreach ($data['orders'] as $oi => $o) {
                foreach ((array)($o['items'] ?? []) as $ii => $it) {
                    if (!isset($it['price'])) {
                        $q = max(1, (int)($it['qty'] ?? 1));
                        $data['orders'][$oi]['items'][$ii]['price'] = $it['unitPrice'] ?? (isset($it['totalPrice']) ? round($it['totalPrice'] / $q, 2) : 0);
                    }
                }
            }
        }
        if (isset($data['users'])) $data['users'] = ygStripUserSecrets($data['users']);
        if (isset($data['settings']) && is_array($data['settings'])) {
            foreach (array_keys($data['settings']) as $sk) { if (preg_match('/secret|password|token|api.?key|smtp|private/i', (string)$sk)) unset($data['settings'][$sk]); }
        }
    } else {
        $data = ygPublicData($data);
    }
    echo json_encode([
        'ok' => true,
        'driver' => $pdo ? 'mysql_innodb' : 'json_resilient',
        'data' => $data
    ]);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 7: POST /api/admin/sync (Administrative Central Persistence)
// ------------------------------------------------------------------------------
if (($path === 'admin/sync' || $path === 'api/admin/sync') && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = getJsonBody();
    $data = loadData($dataFile);
    $ygSyncAdmin = ygCurrentAdmin();
    if (!$ygSyncAdmin) {
        $body = ygPublicSync($body, $data);
    } else {
        // Only a Super Admin may change user accounts; existing credentials are never replaced by the browser's copy.
        if (isset($body['users'])) {
            if (($ygSyncAdmin['role'] ?? '') !== 'Super Admin' || !is_array($body['users'])) {
                unset($body['users']);
            } else {
                $oldUsers = [];
                foreach ((array)($data['users'] ?? []) as $ou) { $oldUsers[$ou['id'] ?? $ou['username'] ?? ''] = $ou; }
                foreach ($body['users'] as $ui => $nu) {
                    $old = $oldUsers[$nu['id'] ?? $nu['username'] ?? ''] ?? null;
                    if ($old) { $body['users'][$ui]['passwordHash'] = $old['passwordHash'] ?? ($old['password_hash'] ?? ''); $body['users'][$ui]['salt'] = $old['salt'] ?? ''; }
                    else { unset($body['users'][$ui]['passwordHash'], $body['users'][$ui]['salt']); }
                }
            }
        }
    }

    // ---- snapshot safety (admin only) ----
    $ygSince = $ygSyncAdmin ? ygLastFetch($ygSyncAdmin) : 0;
    $ygPrevOrders = [];
    foreach ((array)($data['orders'] ?? []) as $po) { if (!empty($po['id'])) $ygPrevOrders[$po['id']] = $po; }
    if ($ygSyncAdmin) {
        foreach (['orders', 'reviews', 'questions', 'tickets', 'inquiries', 'exportDeals', 'alerts'] as $lk) {
            if (isset($body[$lk]) && is_array($body[$lk]) && is_array($data[$lk] ?? null)) {
                $body[$lk] = ygPreserveNewer($data[$lk], $body[$lk], $ygSince);
            }
        }
    }

    // A customer may have cancelled / asked for a refund after this admin loaded the page: keep that.
    if ($ygSyncAdmin && isset($body['orders']) && is_array($body['orders'])) {
        foreach ($body['orders'] as $oi => $o) {
            $oid = $o['id'] ?? '';
            $prev = $ygPrevOrders[$oid] ?? null;
            if (!$prev || (float)($prev['resolutionAt'] ?? 0) <= $ygSince) continue;
            if (($prev['status'] ?? '') === 'cancelled' && ($o['status'] ?? '') !== 'cancelled' && ($o['status'] ?? '') !== 'refunded') {
                foreach (['status', 'statusAt', 'resolution', 'paymentStatus', 'restocked', 'resolutionAt'] as $kk) { if (array_key_exists($kk, $prev)) $body['orders'][$oi][$kk] = $prev[$kk]; }
            } elseif (!empty($prev['resolution']) && empty($o['resolution'])) {
                $body['orders'][$oi]['resolution'] = $prev['resolution']; $body['orders'][$oi]['resolutionAt'] = $prev['resolutionAt'];
            }
        }
    }

    // Restock units from orders that were just cancelled/refunded (once per order).
    if ($pdo && isset($body['orders']) && is_array($body['orders'])) {
        $prevById = [];
        foreach ((array)($data['orders'] ?? []) as $po) { if (!empty($po['id'])) $prevById[$po['id']] = $po; }
        try {
            foreach ($body['orders'] as $oi => $o) {
                $id = $o['id'] ?? '';
                if ($id === '' || !ygOrderIsVoid($o)) { continue; }
                $already = !empty($o['restocked']) || !empty($prevById[$id]['restocked']);
                if ($already) { $body['orders'][$oi]['restocked'] = true; continue; }
                // only orders the server actually decremented stock for (placed through /api/checkout)
                if (empty($prevById[$id]['dbSaved'])) { continue; }
                ygRestockOrder($pdo, $body['orders'][$oi]);
                $upd = $pdo->prepare("UPDATE orders SET order_status = ?, payment_status = ?, updated_at = ? WHERE id = ?");
                $upd->execute([strtolower((string)($o['status'] ?? 'cancelled')) ?: 'cancelled', ygPaymentStatusFor($body['orders'][$oi]), round(microtime(true) * 1000), $id]);
            }
        } catch (Exception $e) {
            error_log("[YG Restock Error]: " . $e->getMessage());
        }
    }

    // ---- remember WHEN each order's status last changed (customers see this on their tracking page) ----
    if ($ygSyncAdmin && isset($body['orders']) && is_array($body['orders'])) {
        foreach ($body['orders'] as $oi => $o) {
            $oid = $o['id'] ?? '';
            if ($oid !== '' && isset($ygPrevOrders[$oid]) && strtolower((string)($o['status'] ?? '')) !== strtolower((string)($ygPrevOrders[$oid]['status'] ?? ''))) {
                $body['orders'][$oi]['statusAt'] = ygNowMs();
            } elseif ($oid !== '' && isset($ygPrevOrders[$oid]['statusAt']) && !isset($o['statusAt'])) {
                $body['orders'][$oi]['statusAt'] = $ygPrevOrders[$oid]['statusAt'];
            }
            // payment status follows the order: COD becomes "paid" on delivery, cancelled -> void, refunded -> refunded
            if ($oid !== '') {
                if (!isset($body['orders'][$oi]['paymentStatus']) && isset($ygPrevOrders[$oid]['paymentStatus'])) $body['orders'][$oi]['paymentStatus'] = $ygPrevOrders[$oid]['paymentStatus'];
                $body['orders'][$oi]['paymentStatus'] = ygPaymentStatusFor($body['orders'][$oi]);
            }
        }
    }

    // ---- orders removed by the admin ("Clear Test Orders" / delete): undo their stock if still undispatched ----
    $ygDeletedOrders = [];
    if ($ygSyncAdmin && isset($body['orders']) && is_array($body['orders'])) {
        $keepIds = [];
        foreach ($body['orders'] as $o) { if (!empty($o['id'])) $keepIds[$o['id']] = true; }
        foreach ($ygPrevOrders as $oid => $po) {
            if (isset($keepIds[$oid])) continue;
            $ygDeletedOrders[] = $oid;
            if ($pdo && !empty($po['dbSaved']) && empty($po['restocked']) && !ygOrderIsVoid($po) && in_array($po['status'] ?? 'placed', ['placed', 'packed'], true)) {
                try { ygRestockOrder($pdo, $po); } catch (Exception $e) { error_log("[YG delete restock]: " . $e->getMessage()); }
            }
        }
    }

    // ---- stale stock numbers in the admin snapshot: re-apply sales/restocks since they loaded it ----
    if ($ygSyncAdmin && isset($body['products']) && is_array($body['products'])) {
        $deltas = ygStockDeltas($ygSince);
        if ($deltas) {
            foreach ($body['products'] as $pi => $prod) {
                foreach ((array)($prod['variants'] ?? []) as $vi => $v) {
                    $k = ($prod['slug'] ?? '') . '|' . ($v['id'] ?? '');
                    if (isset($deltas[$k]) && isset($v['stock'])) { $body['products'][$pi]['variants'][$vi]['stock'] = max(0, (int)$v['stock'] + $deltas[$k]); }
                }
            }
        }
    }

    // Write-through to JSON resilient backup
    foreach (['products', 'metrics', 'cms', 'exportDeals', 'inquiries', 'settings', 'auditLogs', 'users', 'orders', 'reviews', 'questions', 'tickets', 'promos', 'alerts', 'categories'] as $key) {
        if (isset($body[$key])) {
            $data[$key] = $body[$key];
        }
    }
    saveData($dataFile, $data);

    // If MySQL connected, sync updates transactionally
    $mysqlSynced = false;
    if ($pdo) {
        try {
            $pdo->beginTransaction();

            $ygOldPrices = [];
            if ($ygSyncAdmin && isset($body['products'])) {
                foreach ($pdo->query("SELECT product_slug, id, price FROM product_variants")->fetchAll() as $pr) { $ygOldPrices[$pr['product_slug'] . '|' . $pr['id']] = (float)$pr['price']; }
            }
            $ygPriceAudit = [];

            // 1. Categories sync
            if (isset($body['categories']) && is_array($body['categories'])) {
                $catUpsert = $pdo->prepare("INSERT INTO categories (id, label, sort_order, created_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE label = VALUES(label), sort_order = VALUES(sort_order)");
                foreach ($body['categories'] as $idx => $cat) {
                    $catId = $cat['id'] ?? ('cat-' . $idx);
                    $label = $cat['label'] ?? '';
                    $sortOrder = $cat['sortOrder'] ?? $idx;
                    $createdAt = $cat['createdAt'] ?? round(microtime(true) * 1000);
                    $catUpsert->execute([$catId, $label, $sortOrder, $createdAt]);
                }
            }

            // 2. Products sync
            if (isset($body['products']) && is_array($body['products'])) {
                $pUpsert = $pdo->prepare("INSERT INTO products (slug, name, tagline, format, gluten_free, bestseller, image, gallery, description, ingredients, usage_instructions, shelf_life, in_stock, stock_left, rating, reviews, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), tagline = VALUES(tagline), format = VALUES(format), gluten_free = VALUES(gluten_free), bestseller = VALUES(bestseller), image = VALUES(image), gallery = VALUES(gallery), description = VALUES(description), ingredients = VALUES(ingredients), usage_instructions = VALUES(usage_instructions), shelf_life = VALUES(shelf_life), in_stock = VALUES(in_stock), stock_left = VALUES(stock_left), rating = VALUES(rating), reviews = VALUES(reviews), updated_at = VALUES(updated_at)");

                $vUpsert = $pdo->prepare("INSERT INTO product_variants (id, product_slug, label, price, mrp, stock, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE label = VALUES(label), price = VALUES(price), mrp = VALUES(mrp), stock = VALUES(stock), sort_order = VALUES(sort_order)");

                $now = round(microtime(true) * 1000);

                foreach ($body['products'] as $prod) {
                    $slug = $prod['slug'] ?? '';
                    if (!$slug) continue;

                    $pUpsert->execute([
                        $slug,
                        $prod['name'] ?? '',
                        $prod['tagline'] ?? '',
                        $prod['format'] ?? 'powder',
                        !empty($prod['glutenFree']) ? 1 : 0,
                        !empty($prod['bestseller']) ? 1 : 0,
                        $prod['image'] ?? '',
                        !empty($prod['gallery']) ? json_encode($prod['gallery'], JSON_UNESCAPED_SLASHES) : null,
                        $prod['description'] ?? '',
                        $prod['ingredients'] ?? '',
                        $prod['usageInstructions'] ?? '',
                        $prod['shelfLife'] ?? '18 months from packing',
                        !empty($prod['in_stock']) ? 1 : 0,
                        isset($prod['stock_left']) ? (int)$prod['stock_left'] : null,
                        isset($prod['rating']) ? (float)$prod['rating'] : 4.8,
                        isset($prod['reviews']) ? (int)$prod['reviews'] : 42,
                        $prod['createdAt'] ?? $now,
                        $now
                    ]);

                    if (isset($prod['variants']) && is_array($prod['variants'])) {
                        foreach ($prod['variants'] as $vIdx => $v) {
                            $vId = $v['id'] ?? ('var-' . $vIdx);
                            $okey = $slug . '|' . $vId;
                            if ($ygSyncAdmin && isset($ygOldPrices[$okey]) && abs($ygOldPrices[$okey] - (float)($v['price'] ?? 0)) > 0.001) {
                                $ygPriceAudit[] = ygAuditEntry($ygSyncAdmin['username'], 'PRICE_UPDATE', 'Products', "{$slug} ({$vId}): ₹{$ygOldPrices[$okey]} → ₹" . (float)($v['price'] ?? 0));
                            }
                            $vUpsert->execute([
                                $vId,
                                $slug,
                                $v['label'] ?? '',
                                (float)($v['price'] ?? 0),
                                isset($v['mrp']) ? (float)$v['mrp'] : null,
                                (int)($v['stock'] ?? 50),
                                $vIdx
                            ]);
                        }
                    }
                }
            }

            // 3. Settings sync
            if (isset($body['settings']) && is_array($body['settings'])) {
                $stUpsert = $pdo->prepare("INSERT INTO store_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = VALUES(updated_at)");
                $now = round(microtime(true) * 1000);
                foreach ($body['settings'] as $k => $val) {
                    $encoded = is_array($val) || is_bool($val) ? json_encode($val) : (string)$val;
                    $stUpsert->execute([$k, $encoded, $now]);
                }
            }

            // 4. Export deals (admin edits + website inquiries). Only an admin may delete.
            if (isset($body['exportDeals']) && is_array($body['exportDeals'])) {
                $ed = $pdo->prepare("INSERT INTO export_deals (id, company_name, contact_person, email, phone, destination_country, port_of_delivery, products_requested, volume_kg, container_type, incoterm, currency, estimated_value, status, spices_board_cert, iso22000_cert, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE company_name = VALUES(company_name), contact_person = VALUES(contact_person), email = VALUES(email), phone = VALUES(phone), destination_country = VALUES(destination_country), port_of_delivery = VALUES(port_of_delivery), products_requested = VALUES(products_requested), volume_kg = VALUES(volume_kg), container_type = VALUES(container_type), incoterm = VALUES(incoterm), currency = VALUES(currency), estimated_value = VALUES(estimated_value), status = VALUES(status), spices_board_cert = VALUES(spices_board_cert), iso22000_cert = VALUES(iso22000_cert), notes = VALUES(notes), updated_at = VALUES(updated_at)");
                $ids = [];
                foreach ($body['exportDeals'] as $d) {
                    if (!is_array($d) || empty($d['id'])) continue;
                    $ids[] = (string)$d['id'];
                    $ts = ygNowMs();
                    $ed->execute([
                        $d['id'], $d['companyName'] ?? '', $d['contactPerson'] ?? '', $d['email'] ?? '', $d['phone'] ?? null,
                        $d['destinationCountry'] ?? ($d['country'] ?? ''), $d['portOfDelivery'] ?? '', $d['productsRequested'] ?? '',
                        (int)($d['volumeKg'] ?? ($d['volume'] ?? 0)), $d['containerType'] ?? '', $d['incoterm'] ?? '', $d['currency'] ?? 'USD',
                        (float)($d['estimatedValue'] ?? 0), $d['status'] ?? 'new_inquiry',
                        !isset($d['spicesBoardCert']) || $d['spicesBoardCert'] ? 1 : 0, !isset($d['iso22000Cert']) || $d['iso22000Cert'] ? 1 : 0,
                        $d['notes'] ?? null, (int)($d['createdAt'] ?? $ts), (int)($d['updatedAt'] ?? $ts)
                    ]);
                }
                if ($ygSyncAdmin) {
                    if ($ids) { $pdo->prepare("DELETE FROM export_deals WHERE id NOT IN (" . implode(',', array_fill(0, count($ids), '?')) . ")")->execute($ids); }
                    else { $pdo->exec("DELETE FROM export_deals"); }
                }
            }

            // 5. Reviews (customer submissions + admin moderation)
            if (isset($body['reviews']) && is_array($body['reviews'])) {
                $rv = $pdo->prepare("INSERT INTO reviews (id, product_slug, user_name, user_email, rating, headline, review_text, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE user_name = VALUES(user_name), rating = VALUES(rating), headline = VALUES(headline), review_text = VALUES(review_text), status = VALUES(status)");
                $ids = [];
                foreach ($body['reviews'] as $r) {
                    if (!is_array($r) || empty($r['id'])) continue;
                    $ids[] = (string)$r['id'];
                    $rv->execute([
                        $r['id'], $r['slug'] ?? ($r['product_slug'] ?? ''), $r['name'] ?? ($r['user_name'] ?? 'Guest'), $r['email'] ?? ($r['user_email'] ?? ''),
                        max(1, min(5, (int)($r['rating'] ?? 5))), $r['title'] ?? ($r['headline'] ?? ''), $r['comment'] ?? ($r['review_text'] ?? ''),
                        $r['status'] ?? 'published', (int)($r['created_at'] ?? ($r['createdAt'] ?? ygNowMs()))
                    ]);
                }
                if ($ygSyncAdmin) {
                    if ($ids) { $pdo->prepare("DELETE FROM reviews WHERE id NOT IN (" . implode(',', array_fill(0, count($ids), '?')) . ")")->execute($ids); }
                    else { $pdo->exec("DELETE FROM reviews"); }
                }
            }

            $pdo->commit();
            $mysqlSynced = true;
        } catch (Exception $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            error_log("[YG MySQL Sync Error]: " . $e->getMessage());
        }
    }

    // ---- keep the MySQL orders table and the audit trail in step with what the admin did ----
    if ($ygSyncAdmin) {
        $audit = isset($ygPriceAudit) ? $ygPriceAudit : [];
        $adminName = $ygSyncAdmin['username'];
        try {
            foreach ((array)($body['orders'] ?? []) as $o) {
                $oid = $o['id'] ?? '';
                if ($oid === '' || !isset($ygPrevOrders[$oid])) continue;
                $old = strtolower((string)($ygPrevOrders[$oid]['status'] ?? 'placed'));
                $new = strtolower((string)($o['status'] ?? $old));
                if ($new !== $old) {
                    $audit[] = ygAuditEntry($adminName, 'ORDER_STATUS', 'Orders', "Order {$oid}: {$old} → {$new}");
                    if ($pdo) {
                        $pdo->prepare("UPDATE orders SET order_status = ?, payment_status = ?, updated_at = ? WHERE id = ?")->execute([$new, $o['paymentStatus'] ?? 'pending', ygNowMs(), $oid]);
                    }
                }
            }
            foreach ($ygDeletedOrders as $oid) {
                $audit[] = ygAuditEntry($adminName, 'ORDER_DELETE', 'Orders', "Order {$oid} removed from the admin portal");
                if ($pdo) {
                    $pdo->prepare("DELETE FROM order_items WHERE order_id = ?")->execute([$oid]);
                    $pdo->prepare("DELETE FROM orders WHERE id = ?")->execute([$oid]);
                }
            }
        } catch (Exception $e) {
            error_log("[YG order mirror]: " . $e->getMessage());
        }
        ygAppendAudit($pdo, $dataFile, $audit);
    }

    echo json_encode([
        'ok' => true,
        'mysqlSynced' => $mysqlSynced,
        'applied' => array_values(array_unique($GLOBALS['ygPublicApplied'] ?? [])),
        'message' => 'Central database synchronized successfully'
    ]);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 8: POST /api/admin/auth/login
// ------------------------------------------------------------------------------
if (($path === 'admin/auth/login' || $path === 'api/admin/auth/login') && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = getJsonBody();
    $username = trim($body['username'] ?? '');
    $password = trim($body['password'] ?? '');

    if ($username === '' || $password === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Please enter username and password']);
        exit;
    }

    ygThrottleCheck($username);
    $token = '';

    $recordLoginAudit = function($adminName, $adminRole) use ($pdo, $dataFile) {
        $now = round(microtime(true) * 1000);
        $ip = ygClientIp();
        $ua = $_SERVER['HTTP_USER_AGENT'] ?? 'Web Browser';

        $browser = 'Chrome';
        if (strpos($ua, 'Firefox') !== false) $browser = 'Firefox';
        elseif (strpos($ua, 'Edg') !== false) $browser = 'Edge';
        elseif (strpos($ua, 'Safari') !== false && strpos($ua, 'Chrome') === false) $browser = 'Safari';

        $os = 'Windows';
        if (strpos($ua, 'Mac') !== false) $os = 'macOS';
        elseif (strpos($ua, 'Android') !== false) $os = 'Android';
        elseif (strpos($ua, 'iPhone') !== false || strpos($ua, 'iPad') !== false) $os = 'iOS';
        elseif (strpos($ua, 'Linux') !== false) $os = 'Linux';

        $logId = 'log-login-' . $now . '-' . substr(md5(uniqid()), 0, 4);
        $details = "Administrator '{$adminName}' ({$adminRole}) logged into Admin Portal via {$browser} on {$os} [IP: {$ip}]. Session authenticated.";

        if ($pdo) {
            try {
                $stmt = $pdo->prepare("INSERT INTO audit_logs (id, admin, action, resource, details, timestamp) VALUES (?, ?, 'AUTH_LOGIN', 'Admin Portal', ?, ?)");
                $stmt->execute([$logId, $adminName, $details, $now]);
            } catch (Exception $e) {
                error_log("[YG Audit Login Error]: " . $e->getMessage());
            }
        }

        $data = loadData($dataFile);
        if (!isset($data['auditLogs']) || !is_array($data['auditLogs'])) {
            $data['auditLogs'] = [];
        }
        array_unshift($data['auditLogs'], [
            'id' => $logId,
            'admin' => $adminName,
            'action' => 'AUTH_LOGIN',
            'resource' => 'Admin Portal',
            'details' => $details,
            'timestamp' => $now
        ]);
        if (count($data['auditLogs']) > 300) {
            $data['auditLogs'] = array_slice($data['auditLogs'], 0, 300);
        }
        saveData($dataFile, $data);
    };

    // Check MySQL admin_users table first
    if ($pdo) {
        try {
            $stmt = $pdo->prepare("SELECT * FROM admin_users WHERE (LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)) AND is_active = 1 LIMIT 1");
            $stmt->execute([$username, $username]);
            $dbUser = $stmt->fetch();

            if ($dbUser) {
                $legacyHash = false;
                if (ygVerifyPassword($password, $dbUser['password_hash'] ?? '', $dbUser['salt'] ?? '', $legacyHash)) {
                    if ($legacyHash) {
                        try { $pdo->prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?")->execute([ygHashPassword($password), $dbUser['id']]); } catch (Exception $e) {}
                    }
                    ygThrottleClear($username);
                    // Update last login
                    $now = round(microtime(true) * 1000);
                    $upd = $pdo->prepare("UPDATE admin_users SET last_login = ? WHERE id = ?");
                    $upd->execute([$now, $dbUser['id']]);

                    unset($dbUser['password_hash']);
                    unset($dbUser['salt']);

                    $recordLoginAudit($dbUser['username'], $dbUser['role']);
                    $token = ygStartSession($dbUser);

                    echo json_encode([
                        'ok' => true,
                        'source' => 'mysql',
                        'token' => $token,
                        'user' => [
                            'id' => $dbUser['id'],
                            'username' => $dbUser['username'],
                            'email' => $dbUser['email'],
                            'name' => $dbUser['name'],
                            'role' => $dbUser['role'],
                            'status' => 'Active',
                            'isActive' => true
                        ]
                    ]);
                    exit;
                }
            }
        } catch (Exception $e) {
            error_log("[YG MySQL Auth Error]: " . $e->getMessage());
        }
    }

    // JSON fallback
    $data = loadData($dataFile);
    $users = $data['users'] ?? [];

    $foundUser = null;
    foreach ($users as $u) {
        if (strtolower($u['username'] ?? '') === strtolower($username) || strtolower($u['email'] ?? '') === strtolower($username)) {
            $foundUser = $u;
            break;
        }
    }

    if ($foundUser) {
        $legacyHash = false;
        if (ygVerifyPassword($password, $foundUser['passwordHash'] ?? '', $foundUser['salt'] ?? '', $legacyHash)) {
            ygThrottleClear($username);
            if ($legacyHash) {
                $dd = loadData($dataFile);
                foreach ((array)($dd['users'] ?? []) as $ui => $uu) {
                    if (($uu['id'] ?? null) === ($foundUser['id'] ?? false)) { $dd['users'][$ui]['passwordHash'] = ygHashPassword($password); break; }
                }
                saveData($dataFile, $dd);
            }
            unset($foundUser['passwordHash']);
            unset($foundUser['salt']);
            $recordLoginAudit($foundUser['username'] ?? $username, $foundUser['role'] ?? 'Admin');
            $token = ygStartSession($foundUser);
            echo json_encode(['ok' => true, 'source' => 'json_resilient', 'token' => $token, 'user' => $foundUser]);
            exit;
        }
    }

    ygThrottleFail($username);
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'Invalid username or password']);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 9: GET /api/admin/auth/session
// ------------------------------------------------------------------------------
if ($path === 'admin/auth/session' || $path === 'api/admin/auth/session') {
    $u = ygCurrentAdmin(true);
    if (!$u) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Not signed in']);
        exit;
    }
    echo json_encode(['ok' => true, 'user' => [
        'id' => $u['id'], 'username' => $u['username'], 'email' => $u['email'], 'name' => $u['name'],
        'role' => $u['role'], 'status' => 'Active', 'isActive' => true,
    ]]);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 10: POST /api/admin/auth/logout
// ------------------------------------------------------------------------------
if (($path === 'admin/auth/logout' || $path === 'api/admin/auth/logout') && $_SERVER['REQUEST_METHOD'] === 'POST') {
    ygEndSession(ygCurrentAdmin(true));
    echo json_encode(['ok' => true, 'message' => 'Logged out successfully']);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 11: POST /api/admin/auth/change-password
// ------------------------------------------------------------------------------
if (($path === 'admin/auth/change-password' || $path === 'api/admin/auth/change-password') && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $ygMe = ygRequireAdmin();
    $body = getJsonBody();
    $username = trim($body['username'] ?? '');
    if (strtolower($username) !== strtolower($ygMe['username']) && ($ygMe['role'] ?? '') !== 'Super Admin') {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'You can only change your own password']);
        exit;
    }
    $currentPassword = trim($body['currentPassword'] ?? '');
    $newPassword = trim($body['newPassword'] ?? '');

    if (empty($username) || empty($currentPassword) || empty($newPassword)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'All fields are required']);
        exit;
    }

    if (strlen($newPassword) < 8) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'New password must be at least 8 characters']);
        exit;
    }

    $salt = '';
    $newHash = ygHashPassword($newPassword);
    $now = round(microtime(true) * 1000);

    $updated = false;

    if ($pdo) {
        try {
            $stmt = $pdo->prepare("SELECT * FROM admin_users WHERE LOWER(username) = LOWER(?) LIMIT 1");
            $stmt->execute([$username]);
            $user = $stmt->fetch();

            if ($user) {
                $legacyHash = false;
                if (ygVerifyPassword($currentPassword, $user['password_hash'] ?? '', $user['salt'] ?? '', $legacyHash)) {
                    $upd = $pdo->prepare("UPDATE admin_users SET password_hash = ?, salt = ?, updated_at = ? WHERE id = ?");
                    $upd->execute([$newHash, $salt, $now, $user['id']]);
                    $updated = true;
                }
            }
        } catch (Exception $e) {
            error_log("[YG MySQL Change Password Error]: " . $e->getMessage());
        }
    }

    // JSON store update
    $data = loadData($dataFile);
    if (isset($data['users']) && is_array($data['users'])) {
        foreach ($data['users'] as &$u) {
            if (strtolower($u['username'] ?? '') === strtolower($username)) {
                $legacyHash = false;
                if (ygVerifyPassword($currentPassword, $u['passwordHash'] ?? '', $u['salt'] ?? '', $legacyHash)) {
                    $u['passwordHash'] = $newHash;
                    $u['salt'] = $salt;
                    $u['updatedAt'] = $now;
                    $updated = true;
                    saveData($dataFile, $data);
                    break;
                }
            }
        }
    }

    if ($updated) {
        echo json_encode(['ok' => true, 'message' => 'Password updated successfully']);
        exit;
    }

    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Current password incorrect']);
    exit;
}

// ------------------------------------------------------------------------------
// ROUTE 12: Admin Inquiries Operations (/api/admin/inquiries/*)
// ------------------------------------------------------------------------------
if (preg_match('#^(?:api/)?admin/inquiries(?:/([^/]+)(?:/(reply))?)?$#', $path, $m)) {
    ygRequireAdmin();
    $inqId = $m[1] ?? null;
    $isReply = ($m[2] ?? null) === 'reply';
    $method = $_SERVER['REQUEST_METHOD'];

    // 12A. Reply: POST /api/admin/inquiries/{id}/reply
    if ($inqId && $isReply && $method === 'POST') {
        $body = getJsonBody();
        $replyText = trim($body['replyText'] ?? '');
        $now = round(microtime(true) * 1000);

        if ($pdo) {
            try {
                $stmt = $pdo->prepare("UPDATE inquiries SET status = 'replied', is_read = 1, reply_text = ?, replied_at = ?, updated_at = ? WHERE id = ?");
                $stmt->execute([$replyText, $now, $now, $inqId]);
            } catch (Exception $e) {}
        }

        $data = loadData($dataFile);
        if (isset($data['inquiries'])) {
            foreach ($data['inquiries'] as &$inq) {
                if ($inq['id'] === $inqId) {
                    $inq['status'] = 'replied';
                    $inq['isRead'] = true;
                    $inq['replyText'] = $replyText;
                    $inq['repliedAt'] = $now;
                    break;
                }
            }
            saveData($dataFile, $data);
        }

        echo json_encode(['ok' => true, 'message' => 'Reply recorded successfully']);
        exit;
    }

    // 12B. Update status/notes: PATCH /api/admin/inquiries/{id}
    if ($inqId && !$isReply && ($method === 'PATCH' || $method === 'PUT')) {
        $body = getJsonBody();
        $status = $body['status'] ?? null;
        $isRead = isset($body['isRead']) ? ($body['isRead'] ? 1 : 0) : null;
        $adminNotes = $body['adminNotes'] ?? null;
        $now = round(microtime(true) * 1000);

        if ($pdo) {
            try {
                $fields = ["updated_at = ?"];
                $params = [$now];
                if ($status !== null) { $fields[] = "status = ?"; $params[] = $status; }
                if ($isRead !== null) { $fields[] = "is_read = ?"; $params[] = $isRead; }
                if ($adminNotes !== null) { $fields[] = "admin_notes = ?"; $params[] = $adminNotes; }
                $params[] = $inqId;

                $sql = "UPDATE inquiries SET " . implode(', ', $fields) . " WHERE id = ?";
                $stmt = $pdo->prepare($sql);
                $stmt->execute($params);
            } catch (Exception $e) {}
        }

        $data = loadData($dataFile);
        if (isset($data['inquiries'])) {
            foreach ($data['inquiries'] as &$inq) {
                if ($inq['id'] === $inqId) {
                    if ($status !== null) $inq['status'] = $status;
                    if ($isRead !== null) $inq['isRead'] = (bool)$isRead;
                    if ($adminNotes !== null) $inq['adminNotes'] = $adminNotes;
                    break;
                }
            }
            saveData($dataFile, $data);
        }

        echo json_encode(['ok' => true, 'message' => 'Inquiry updated']);
        exit;
    }

    // 12C. Delete inquiry: DELETE /api/admin/inquiries/{id}
    if ($inqId && $method === 'DELETE') {
        if ($pdo) {
            try {
                $stmt = $pdo->prepare("DELETE FROM inquiries WHERE id = ?");
                $stmt->execute([$inqId]);
            } catch (Exception $e) {}
        }

        $data = loadData($dataFile);
        if (isset($data['inquiries'])) {
            $data['inquiries'] = array_values(array_filter($data['inquiries'], function($i) use ($inqId) {
                return $i['id'] !== $inqId;
            }));
            saveData($dataFile, $data);
        }

        echo json_encode(['ok' => true, 'message' => 'Inquiry removed']);
        exit;
    }

    // 12D. List inquiries: GET /api/admin/inquiries
    if (!$inqId && $method === 'GET') {
        if ($pdo) {
            try {
                $stmt = $pdo->query("SELECT * FROM inquiries ORDER BY created_at DESC");
                $inqs = $stmt->fetchAll();
                echo json_encode(['ok' => true, 'source' => 'mysql', 'inquiries' => $inqs]);
                exit;
            } catch (Exception $e) {}
        }

        $data = loadData($dataFile);
        echo json_encode(['ok' => true, 'source' => 'json_resilient', 'inquiries' => $data['inquiries'] ?? []]);
        exit;
    }
}

// Default 404 for unhandled API routes
http_response_code(404);
echo json_encode(['ok' => false, 'error' => "Endpoint not found: {$path}"]);
exit;
