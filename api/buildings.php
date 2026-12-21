<?php
// GET api/buildings.php           -> JSON list of every building
// GET api/buildings.php?id=slug   -> JSON for one building
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

require_method('GET');
$pdo = db();

// architect names for every building, in the right order
$architects = [];
$stmt = $pdo->query(
    'SELECT ba.building_id, a.name
       FROM building_architects ba
       JOIN architects a ON a.id = ba.architect_id
      ORDER BY ba.building_id, ba.arch_order'
);
foreach ($stmt as $row) {
    $architects[$row['building_id']][] = $row['name'];
}

$buildings = [];
foreach ($pdo->query('SELECT * FROM buildings ORDER BY sort_order')->fetchAll() as $r) {
    $buildings[] = [
        'id'          => $r['id'],
        'name'        => $r['name'],
        'city'        => $r['city'],
        'country'     => $r['country'],
        'century'     => (int) $r['century'],
        'built'       => $r['built'],
        'architects'  => $architects[$r['id']] ?? [],
        'style'       => $r['style'],
        'theory'      => $r['theory'],
        'image'       => $r['image'],
        'imageCredit' => $r['image_credit'],
        'blueprints'  => json_decode($r['blueprints_json'], true),
        'summary'     => $r['summary'],
        'about'       => json_decode($r['about_json'], true),
        'facts'       => json_decode($r['facts_json'], true),
    ];
}

if (isset($_GET['id'])) {
    foreach ($buildings as $b) {
        if ($b['id'] === $_GET['id']) {
            json_out($b);
        }
    }
    fail(404, 'That building does not exist.');
}

json_out($buildings);
