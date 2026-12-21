<?php
// GET api/me.php -> who is logged in, and which buildings they saved.
// Answer when nobody is logged in: {"user": null, "saved": []}
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

require_method('GET');

$id = current_user_id();
if ($id === null) {
    json_out(['user' => null, 'saved' => []]);
}

$user = user_payload($id);
if ($user === null) {          // the account was deleted: end the session
    $_SESSION = [];
    json_out(['user' => null, 'saved' => []]);
}

json_out(['user' => $user, 'saved' => saved_ids($id)]);
