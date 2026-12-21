<?php
// POST api/register.php   body: {"name": "...", "email": "...", "password": "..."}
// Creates the account and logs the person in.
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/validation.php';

require_method('POST');
require_ajax();
$body = read_json();

$name     = str_field($body, 'name');
$email    = strtolower(str_field($body, 'email'));
$password = (isset($body['password']) && is_string($body['password'])) ? $body['password'] : '';

// server-side validation (regular expressions are in validation.php)
$errors = array_filter([
    'name'     => validate_name($name),
    'email'    => validate_email($email),
    'password' => validate_password($password),
]);
if ($errors) {
    fail(422, 'Please correct the highlighted fields.', $errors);
}

$pdo = db();
$check = $pdo->prepare('SELECT id FROM users WHERE email = ?');
$check->execute([$email]);
if ($check->fetch()) {
    fail(422, 'Please correct the highlighted fields.', ['email' => 'An account with this email already exists. Log in instead.']);
}

try {
    $insert = $pdo->prepare('INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)');
    $insert->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT), gmdate('Y-m-d H:i:s')]);
} catch (PDOException $e) {
    // two sign-ups with the same email at the same moment hit the UNIQUE rule
    if ((string) $e->getCode() === '23000') {
        fail(422, 'Please correct the highlighted fields.', ['email' => 'An account with this email already exists. Log in instead.']);
    }
    throw $e;
}

$userId = (int) $pdo->lastInsertId();
session_regenerate_id(true);   // a new session id after logging in blocks session fixation
$_SESSION['user_id'] = $userId;

json_out(['user' => user_payload($userId), 'saved' => []], 201);
