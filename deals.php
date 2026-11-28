<?php
$currentPage = 'deals';
require __DIR__ . '/includes/page-guard.php';
$pageTitle = $pageUserRole === 'SalesRep' ? 'Products & Offers' : 'Deals & Activity Logs';
require __DIR__ . '/includes/page-header.php';
require __DIR__ . '/includes/app-shell-top.php';
require __DIR__ . '/pages/deals.php';
require __DIR__ . '/includes/app-shell-bottom.php';
