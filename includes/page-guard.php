<?php
declare(strict_types=1);

require_once __DIR__ . '/../api/session.php';

if (empty($_SESSION['user_id'])) {
    header('Location: access-portal.php');
    exit;
}

$pageUserQuery = database()->prepare(
    'SELECT p.role FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
);
$pageUserQuery->execute([(int) $_SESSION['user_id']]);
$pageUserRole = $pageUserQuery->fetchColumn();

if ($pageUserRole === false) {
    $_SESSION = [];
    session_destroy();
    header('Location: access-portal.php');
    exit;
}

$allowedPages = [
    'Admin' => ['dashboard', 'leads', 'deals', 'profile', 'team'],
    'Manager' => ['dashboard', 'contacts', 'leads', 'deals', 'profile'],
    'SalesRep' => ['contacts', 'deals', 'profile'],
];

if (!in_array($currentPage ?? '', $allowedPages[$pageUserRole] ?? [], true)) {
    $landingPages = [
        'Admin' => 'dashboard.php',
        'Manager' => 'dashboard.php',
        'SalesRep' => 'contacts.php',
    ];
    header('Location: ' . ($landingPages[$pageUserRole] ?? 'access-portal.php'));
    exit;
}
