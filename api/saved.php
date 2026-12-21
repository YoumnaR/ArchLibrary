<?php
// GET  api/saved.php                          -> {"saved": ["pantheon", ...]}
// POST api/saved.php  {"building_id": "..."}  -> saves the building, or removes it if it was already saved
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$userId = require_login();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    json_out(['saved' => saved_ids($userId)]);
}

require_method('POST');
require_ajax();
$body = read_json();

$buildingId = str_field($body, 'building_id');
if (!preg_match('/^[a-z0-9-]{1,60}$/', $buildingId)) {
    fail(422, 'That is not a valid building.');
}

$pdo = db();
$exists = $pdo->prepare('SELECT 1 FROM buildings WHERE id = ?');
$exists->execute([$buildingId]);
if (!$exists->fetchColumn()) {
    fail(404, 'That building does not exist.');
}

$check = $pdo->prepare('SELECT 1 FROM saved_buildings WHERE user_id = ? AND building_id = ?');
$check->execute([$userId, $buildingId]);
if ($check->fetchColumn()) {
    $pdo->prepare('DELETE FROM saved_buildings WHERE user_id = ? AND building_id = ?')->execute([$userId, $buildingId]);
    $nowSaved = false;
} else {
    $pdo->prepare('INSERT INTO saved_buildings (user_id, building_id, saved_at) VALUES (?, ?, ?)')
        ->execute([$userId, $buildingId, gmdate('Y-m-d H:i:s')]);
    $nowSaved = true;
}

json_out(['saved' => $nowSaved, 'ids' => saved_ids($userId)]);
