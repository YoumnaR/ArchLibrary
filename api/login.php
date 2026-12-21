<?php
// POST api/login.php   body: {"email": "...", "password": "..."}
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/validation.php';

require_method('POST');
require_ajax();
$body = read_json();

$email    = strtolower(str_field($body, 'email'));
$password = (isset($body['password']) && is_string($body['password'])) ? $body['password'] : '';

$errors = array_filter([
    'email'    => validate_email($email),
    'password' => $password === '' ? 'Enter your password.' : '',
]);
if ($errors) {
    fail(422, 'Please correct the highlighted fields.', $errors);
}

$stmt = db()->prepare('SELECT id, password_hash FROM users WHERE email = ?');
$stmt->execute([$email]);
$row = $stmt->fetch();

// The same message for "no such email" and "wrong password", so the form cannot be used to find out which emails have accounts.
if (strlen($password) > 200 || !$row || !password_verify($password, $row['password_hash'])) {
    fail(401, 'Email or password is incorrect.');
}

session_regenerate_id(true);
$_SESSION['user_id'] = (int) $row['id'];

json_out(['user' => user_payload((int) $row['id']), 'saved' => saved_ids((int) $row['id'])]);
