<?php
$currentPage = 'dashboard';
$pageTitle = 'Dashboard';
require __DIR__ . '/includes/page-guard.php';
require __DIR__ . '/includes/page-header.php';
require __DIR__ . '/includes/app-shell-top.php';
require __DIR__ . '/pages/dashboard.php';
require __DIR__ . '/includes/app-shell-bottom.php';
