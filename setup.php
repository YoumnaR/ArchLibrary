<?php
/*
 * ArchLibrary database setup.
 *
 * Creates the five tables and loads the content of data/architects.json and data/buildings.json.
 * It is safe to run again: content tables are updated, users and saved buildings are kept.
 * Run it again whenever you edit the two JSON files.
 *
 *   From a terminal:    php setup.php
 *   Or in a browser:    http://localhost/setup.php   (allowed from localhost only)
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) {
        http_response_code(403);
        exit('Run setup from the command line or from localhost.');
    }
    header('Content-Type: text/plain; charset=utf-8');
}

require __DIR__ . '/api/config.php';

try {
    $pdo = new PDO(DB_DSN, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    if ($driver === 'sqlite') {
        $pdo->exec('PRAGMA foreign_keys = ON');
    }

    // 1. create the tables
    $schemaFile = __DIR__ . '/database/schema_' . ($driver === 'mysql' ? 'mysql' : 'sqlite') . '.sql';
    foreach (array_filter(array_map('trim', explode(';', file_get_contents($schemaFile)))) as $sql) {
        $pdo->exec($sql);
    }
    echo "Tables are ready.\n";

    // 2. read the JSON files
    $architects = json_decode(file_get_contents(__DIR__ . '/data/architects.json'), true);
    $buildings  = json_decode(file_get_contents(__DIR__ . '/data/buildings.json'), true);
    if (!is_array($architects) || !is_array($buildings)) {
        throw new RuntimeException('Could not read data/architects.json and data/buildings.json. Check them for a missing comma or quotation mark.');
    }
    $json = function ($value) {
        return json_encode($value, JSON_UNESCAPED_UNICODE);
    };

    $pdo->beginTransaction();

    // 3. architects (update the row if it exists, otherwise insert it)
    $find   = $pdo->prepare('SELECT 1 FROM architects WHERE id = ?');
    $insert = $pdo->prepare('INSERT INTO architects (id, name, lived, origin, role, style, summary_json, works_json, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $update = $pdo->prepare('UPDATE architects SET name = ?, lived = ?, origin = ?, role = ?, style = ?, summary_json = ?, works_json = ?, sort_order = ? WHERE id = ?');
    $idByName = [];
    foreach ($architects as $i => $a) {
        $idByName[$a['name']] = $a['id'];
        $values = [$a['name'], $a['lived'], $a['origin'], $a['role'], $a['style'], $json($a['summary']), $json($a['works']), $i];
        $find->execute([$a['id']]);
        $found = $find->fetchColumn();
        $find->closeCursor();
        if ($found) {
            $update->execute(array_merge($values, [$a['id']]));
        } else {
            $insert->execute(array_merge([$a['id']], $values));
        }
    }

    // 4. buildings and their links to architects
    $find   = $pdo->prepare('SELECT 1 FROM buildings WHERE id = ?');
    $insert = $pdo->prepare('INSERT INTO buildings (id, name, city, country, century, built, style, theory, image, image_credit, summary, about_json, facts_json, blueprints_json, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $update = $pdo->prepare('UPDATE buildings SET name = ?, city = ?, country = ?, century = ?, built = ?, style = ?, theory = ?, image = ?, image_credit = ?, summary = ?, about_json = ?, facts_json = ?, blueprints_json = ?, sort_order = ? WHERE id = ?');
    $clearLinks = $pdo->prepare('DELETE FROM building_architects WHERE building_id = ?');
    $addLink    = $pdo->prepare('INSERT INTO building_architects (building_id, architect_id, arch_order) VALUES (?, ?, ?)');
    foreach ($buildings as $i => $b) {
        $values = [
            $b['name'], $b['city'], $b['country'], (int) $b['century'], $b['built'], $b['style'], $b['theory'],
            $b['image'] ?? '', $b['imageCredit'] ?? '', $b['summary'],
            $json($b['about']), $json($b['facts']), $json($b['blueprints'] ?? []), $i,
        ];
        $find->execute([$b['id']]);
        $found = $find->fetchColumn();
        $find->closeCursor();
        if ($found) {
            $update->execute(array_merge($values, [$b['id']]));
        } else {
            $insert->execute(array_merge([$b['id']], $values));
        }
        $clearLinks->execute([$b['id']]);
        foreach ($b['architects'] as $position => $name) {
            if (!isset($idByName[$name])) {
                throw new RuntimeException("Building '{$b['id']}' lists the architect '{$name}', who is missing from data/architects.json.");
            }
            $addLink->execute([$b['id'], $idByName[$name], $position]);
        }
    }

    // 5. remove rows that are no longer in the JSON files (links and saved cards for them go too)
    $keep = function (string $table, array $ids) use ($pdo) {
        $marks = implode(', ', array_fill(0, count($ids), '?'));
        $pdo->prepare("DELETE FROM $table WHERE id NOT IN ($marks)")->execute($ids);
    };
    $keep('buildings', array_column($buildings, 'id'));
    $keep('architects', array_column($architects, 'id'));

    $pdo->commit();

    foreach (['architects', 'buildings', 'building_architects', 'users', 'saved_buildings'] as $table) {
        echo str_pad($table, 22) . $pdo->query("SELECT COUNT(*) FROM $table")->fetchColumn() . " rows\n";
    }
    echo "Done. Open index.html in your browser.\n";
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo 'Setup failed: ' . $e->getMessage() . "\n";
    exit(1);
}
