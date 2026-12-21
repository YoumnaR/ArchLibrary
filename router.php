<?php
// Router for PHP's built-in web server:   php -S localhost:8000 router.php
// It blocks the database folder (Apache gets the same protection from database/.htaccess).
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($path === null || $path === false) {
    $path = '/';
}
if (preg_match('#^/database(/|$)#', $path)) {
    http_response_code(403);
    echo 'Forbidden';
    return true;
}
return false; // let the server serve the file normally
