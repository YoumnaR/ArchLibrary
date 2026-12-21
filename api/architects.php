<?php
// GET api/architects.php           -> JSON list of every architect
// GET api/architects.php?id=slug   -> JSON for one architect
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

require_method('GET');

$architects = [];
foreach (db()->query('SELECT * FROM architects ORDER BY sort_order')->fetchAll() as $r) {
    $architects[] = [
        'id'      => $r['id'],
        'name'    => $r['name'],
        'lived'   => $r['lived'],
        'origin'  => $r['origin'],
        'role'    => $r['role'],
        'summary' => json_decode($r['summary_json'], true),
        'style'   => $r['style'],
        'works'   => json_decode($r['works_json'], true),
    ];
}

if (isset($_GET['id'])) {
    foreach ($architects as $a) {
        if ($a['id'] === $_GET['id']) {
            json_out($a);
        }
    }
    fail(404, 'That architect does not exist.');
}

json_out($architects);
