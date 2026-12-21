<?php
// Shared helpers used by every endpoint in the api/ folder.
declare(strict_types=1);

require __DIR__ . '/config.php';

// Session cookie: not readable by JavaScript, not sent from other sites' forms.
session_set_cookie_params([
    'lifetime' => 0,
    'path'     => '/',
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_name('archlibrary');
session_start();

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

// Any error that is not handled becomes a clean JSON message instead of a PHP error page.
set_exception_handler(function ($e) {
    error_log('ArchLibrary: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Server error. Check that the database is set up (run setup.php).', 'errors' => new stdClass()]);
});

// One shared database connection (PDO). Every query in the project uses prepared statements.
function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(DB_DSN, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') {
            $pdo->exec('PRAGMA foreign_keys = ON');
        }
    }
    return $pdo;
}

// Send a JSON answer and stop.
function json_out($data, int $status = 200)
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// Send a JSON error and stop. $fields holds one message per form field, for example ['email' => '...'].
function fail(int $status, string $message, array $fields = [])
{
    json_out(['error' => $message, 'errors' => (object) $fields], $status);
}

function require_method(string $method)
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        header('Allow: ' . $method);
        fail(405, 'Method not allowed.');
    }
}

// Requests that change data must come from our own JavaScript (fetch adds this header).
// A form on another website cannot add it, which blocks cross-site request forgery.
function require_ajax()
{
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') {
        fail(403, 'Forbidden.');
    }
}

// Read the JSON body of a POST request.
function read_json(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw === false ? '' : $raw, true);
    if (!is_array($data)) {
        fail(400, 'Send the data as JSON.');
    }
    return $data;
}

// Get a text field from the request, trimmed. Anything that is not text becomes an empty string.
function str_field(array $body, string $key): string
{
    return (isset($body[$key]) && is_string($body[$key])) ? trim($body[$key]) : '';
}

function current_user_id(): ?int
{
    return isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;
}

function require_login(): int
{
    $id = current_user_id();
    if ($id === null) {
        fail(401, 'Please log in.');
    }
    return $id;
}

// The public facts about a user (never the password hash). Returns null if the user no longer exists.
function user_payload(int $id): ?array
{
    $stmt = db()->prepare('SELECT name, email, created_at FROM users WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    return [
        'name'      => $row['name'],
        'email'     => $row['email'],
        'createdAt' => str_replace(' ', 'T', $row['created_at']) . 'Z',
    ];
}

// The ids of the buildings a user has saved.
function saved_ids(int $userId): array
{
    $stmt = db()->prepare('SELECT building_id FROM saved_buildings WHERE user_id = ? ORDER BY saved_at, building_id');
    $stmt->execute([$userId]);
    return $stmt->fetchAll(PDO::FETCH_COLUMN);
}
