<?php
declare(strict_types=1);

require_once __DIR__ . '/session.php';
require_once __DIR__ . '/jwt.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}

function request_data(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw === false ? '' : $raw, true);
    if (!is_array($data)) {
        respond(400, ['ok' => false, 'message' => 'Invalid JSON request.']);
    }
    return $data;
}

function user_by_id(PDO $pdo, int $id): ?array
{
    $statement = $pdo->prepare(
        'SELECT u.id, u.first_name, u.last_name, u.email, u.position_id, u.manager_id, p.title AS position_title, p.role, u.age, u.phone, u.address, u.work_history, u.bio, u.created_at
         FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
    );
    $statement->execute([$id]);
    $user = $statement->fetch();
    if (!$user) {
        return null;
    }

    return [
        'userId' => (int) $user['id'],
        'firstName' => $user['first_name'],
        'lastName' => $user['last_name'],
        'email' => $user['email'],
        'positionId' => (int) $user['position_id'],
        'managerId' => $user['manager_id'] === null ? null : (int) $user['manager_id'],
        'positionTitle' => $user['position_title'],
        'role' => $user['role'],
        'age' => $user['age'] === null ? null : (int) $user['age'],
        'phone' => $user['phone'],
        'address' => $user['address'],
        'workHistory' => $user['work_history'] ?? '',
        'bio' => $user['bio'],
        'createdAt' => $user['created_at'],
    ];
}

function csrf_token(): string
{
    if (!isset($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function require_csrf(): void
{
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $expected = $_SESSION['csrf_token'] ?? '';
    if (!is_string($provided) || !is_string($expected) || $expected === '' || !hash_equals($expected, $provided)) {
        respond(403, ['ok' => false, 'message' => 'Your session token expired. Refresh the page and try again.']);
    }
}

function require_bearer_token(string $secret): int
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp((string) $name, 'Authorization') === 0) {
                $header = $value;
                break;
            }
        }
    }
    if (!is_string($header) || !preg_match('/^Bearer\s+([A-Za-z0-9._-]+)$/i', trim($header), $matches)) {
        respond(401, ['ok' => false, 'message' => 'A valid bearer token is required.']);
    }

    $userId = verify_access_token($matches[1], $secret);
    if ($userId === null) {
        respond(401, ['ok' => false, 'message' => 'The authentication token is invalid or expired.']);
    }

    return $userId;
}

function product_output(array $product): array
{
    $quantity = (int) $product['quantity'];
    $preRelease = (bool) $product['is_pre_release'];
    $comingSoon = (bool) $product['is_coming_soon'];

    return [
        'productId' => (int) $product['id'],
        'itemName' => $product['item_name'],
        'quantity' => $quantity,
        'price' => number_format((float) $product['price'], 2, '.', ''),
        'preRelease' => $preRelease,
        'comingSoon' => $comingSoon,
        'isActive' => (bool) $product['is_active'],
        'availability' => $preRelease
            ? 'Pre-release'
            : ($comingSoon ? 'Coming soon' : ($quantity > 0 ? 'Available' : 'Out of stock')),
        'updatedAt' => $product['updated_at'],
    ];
}

function product_input(array $data): array
{
    $itemName = trim((string) ($data['itemName'] ?? ''));
    $quantity = filter_var($data['quantity'] ?? null, FILTER_VALIDATE_INT);
    $priceValue = $data['price'] ?? null;
    $price = is_scalar($priceValue) ? trim((string) $priceValue) : '';
    $preRelease = $data['preRelease'] ?? null;
    $comingSoon = $data['comingSoon'] ?? false;

    if ($itemName === '' || mb_strlen($itemName) > 150
        || $quantity === false || $quantity < 0 || $quantity > 1000000
        || !preg_match('/^\d{1,10}(?:\.\d{1,2})?$/D', $price)
        || !is_bool($preRelease) || !is_bool($comingSoon) || ($preRelease && $comingSoon)) {
        respond(422, ['ok' => false, 'message' => 'Enter a valid item name, non-negative quantity, price, and release status.']);
    }

    return [$itemName, $quantity, $price, $preRelease, $comingSoon];
}

function manager_goal_output(array $goal): array
{
    return [
        'goalId' => (int) $goal['id'],
        'adminName' => $goal['admin_name'],
        'title' => $goal['title'],
        'description' => $goal['description'],
        'targetMetric' => $goal['target_metric'],
        'targetValue' => number_format((float) $goal['target_value'], 2, '.', ''),
        'dueDate' => $goal['due_date'],
        'createdAt' => $goal['created_at'],
    ];
}

function customer_phone_national(string $phone): ?string
{
    $digits = preg_replace('/\D/', '', $phone);
    if (!is_string($digits)) {
        return null;
    }
    if (preg_match('/^09\d{9}$/D', $digits)) {
        return substr($digits, 1);
    }
    if (preg_match('/^9\d{9}$/D', $digits)) {
        return $digits;
    }
    if (preg_match('/^639\d{9}$/D', $digits)) {
        return substr($digits, 2);
    }
    return null;
}

function customer_output(array $customer): array
{
    $phone = (string) $customer['phone'];
    $nationalPhone = customer_phone_national($phone);
    return [
        'contactId' => (int) $customer['id'],
        'firstName' => $customer['first_name'],
        'lastName' => $customer['last_name'],
        'email' => $customer['email'],
        'phone' => $nationalPhone ?? $phone,
        'birthday' => $customer['birthday'] ?? '',
        'gender' => $customer['gender'],
        'address' => $customer['address'],
        'createdAt' => $customer['created_at'],
    ];
}

function customer_input(array $data): array
{
    $firstName = trim((string) ($data['firstName'] ?? ''));
    $lastName = trim((string) ($data['lastName'] ?? ''));
    $email = strtolower(trim((string) ($data['email'] ?? '')));
    $phone = trim((string) ($data['phone'] ?? ''));
    $birthday = trim((string) ($data['birthday'] ?? ''));
    $gender = trim((string) ($data['gender'] ?? ''));
    $address = trim((string) ($data['address'] ?? ''));
    $phoneNational = customer_phone_national($phone);

    $birthdayDate = $birthday === '' ? null : DateTimeImmutable::createFromFormat('!Y-m-d', $birthday);
    if ($firstName === '' || mb_strlen($firstName) > 80 || $lastName === '' || mb_strlen($lastName) > 80
        || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254
        || $phoneNational === null
        || $address === '' || mb_strlen($address) < 8 || mb_strlen($address) > 255
        || !preg_match('/[A-Za-z]{2,}/', $address) || preg_match('/(.)\1{5,}/', $address)
        || ($birthday !== '' && (
            !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $birthday)
            || !$birthdayDate
            || $birthdayDate->format('Y-m-d') !== $birthday
            || $birthday > (new DateTimeImmutable('today'))->format('Y-m-d')
        ))
        || !in_array($gender, ['', 'Female', 'Male', 'Non-binary', 'Other', 'Prefer not to say'], true)) {
        respond(422, ['ok' => false, 'message' => 'Enter valid customer details. Phone numbers must use +63 followed by 10 digits beginning with 9.']);
    }

    return [$firstName, $lastName, $email, '+63' . $phoneNational, $birthday !== '' ? $birthday : null, $gender, $address];
}

function validate_manager_assignment(PDO $pdo, int $positionId, mixed $rawManagerId): ?int
{
    $position = $pdo->prepare('SELECT role FROM positions WHERE id = ?');
    $position->execute([$positionId]);
    $role = $position->fetchColumn();
    if (!is_string($role)) {
        respond(422, ['ok' => false, 'message' => 'That position is not available in the database yet.']);
    }

    if ($role !== 'SalesRep') {
        if ($rawManagerId !== null && $rawManagerId !== '') {
            respond(422, ['ok' => false, 'message' => 'Only Sales Representatives can be assigned to a Manager.']);
        }
        return null;
    }

    $managerId = filter_var($rawManagerId, FILTER_VALIDATE_INT);
    if ($managerId === false || $managerId < 1) {
        respond(422, ['ok' => false, 'message' => 'Choose the Manager responsible for this Sales Representative.']);
    }
    $manager = $pdo->prepare(
        "SELECT u.id FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ? AND p.role = 'Manager'"
    );
    $manager->execute([$managerId]);
    if (!$manager->fetchColumn()) {
        respond(422, ['ok' => false, 'message' => 'Choose a valid Manager account.']);
    }
    return (int) $managerId;
}

function actor_can_access_rep(PDO $pdo, array $actor, int $repId): bool
{
    if ($actor['role'] === 'Admin') {
        $statement = $pdo->prepare(
            "SELECT u.id FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ? AND p.role = 'SalesRep'"
        );
        $statement->execute([$repId]);
        return (bool) $statement->fetchColumn();
    }
    if ($actor['role'] === 'SalesRep') {
        return (int) $actor['userId'] === $repId;
    }
    if ($actor['role'] === 'Manager') {
        $statement = $pdo->prepare(
            "SELECT u.id FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ? AND p.role = 'SalesRep' AND u.manager_id = ?"
        );
        $statement->execute([$repId, (int) $actor['userId']]);
        return (bool) $statement->fetchColumn();
    }
    return false;
}

function crm_id(mixed $value, string $label): int
{
    $id = filter_var($value, FILTER_VALIDATE_INT);
    if ($id === false || $id < 1) {
        respond(422, ['ok' => false, 'message' => 'Choose a valid ' . $label . '.']);
    }
    return (int) $id;
}

function require_local_setup_request(): void
{
    $host = strtolower((string) parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST));
    $remoteAddress = $_SERVER['REMOTE_ADDR'] ?? '';
    if (!in_array($host, ['localhost', '127.0.0.1', '::1'], true)
        || !in_array($remoteAddress, ['127.0.0.1', '::1'], true)) {
        respond(403, ['ok' => false, 'message' => 'Initial account setup is only available from this computer.']);
    }
}

$requestData = $_SERVER['REQUEST_METHOD'] === 'POST' ? request_data() : [];
$action = $_SERVER['REQUEST_METHOD'] === 'GET'
    ? (string) ($_GET['action'] ?? '')
    : (string) ($requestData['action'] ?? '');

try {
    $jwtSecret = jwt_signing_secret();

    if ($action === 'setup_admin' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_local_setup_request();
        $pdo = database();
        $firstName = trim((string) ($requestData['firstName'] ?? ''));
        $lastName = trim((string) ($requestData['lastName'] ?? ''));
        $email = strtolower(trim((string) ($requestData['email'] ?? '')));
        $password = (string) ($requestData['password'] ?? '');

        if ($firstName === '' || mb_strlen($firstName) > 80 || $lastName === '' || mb_strlen($lastName) > 80
            || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid name and email address.']);
        }
        if (!valid_password($password)) {
            respond(422, ['ok' => false, 'message' => 'Password must be 8 to 1024 characters and include uppercase, lowercase, a number, and a symbol.']);
        }

        $pdo->beginTransaction();
        $hasUsers = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0;
        if ($hasUsers) {
            $pdo->rollBack();
            respond(409, ['ok' => false, 'message' => 'An account already exists. Initial setup is closed.']);
        }

        $statement = $pdo->prepare(
            "INSERT INTO users (first_name, last_name, email, password_hash, position_id, phone, address, bio)
             VALUES (?, ?, ?, ?, 1, '', '', '')"
        );
        $statement->execute([$firstName, $lastName, $email, password_hash($password, PASSWORD_DEFAULT)]);
        $userId = (int) $pdo->lastInsertId();
        $pdo->commit();

        session_regenerate_id(true);
        $_SESSION['user_id'] = $userId;
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        respond(201, [
            'ok' => true,
            'message' => 'Admin account created.',
            'data' => [
                'user' => user_by_id($pdo, $userId),
                'csrfToken' => $_SESSION['csrf_token'],
                'token' => create_access_token($userId, $jwtSecret),
                'tokenType' => 'Bearer',
                'expiresIn' => ACCESS_TOKEN_TTL,
            ],
        ]);
    }

    if ($action === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $email = strtolower(trim((string) ($requestData['email'] ?? '')));
        $password = (string) ($requestData['password'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254
            || $password === '' || strlen($password) > 1024) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid email address and password.']);
        }

        $pdo = database();
        $statement = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = ?');
        $statement->execute([$email]);
        $account = $statement->fetch();

        if (!$account || !password_verify($password, $account['password_hash'])) {
            respond(401, ['ok' => false, 'message' => 'Email or password is incorrect.']);
        }

        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $account['id'];
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        respond(200, [
            'ok' => true,
            'message' => 'Signed in successfully.',
            'data' => [
                'user' => user_by_id($pdo, (int) $account['id']),
                'csrfToken' => $_SESSION['csrf_token'],
                'token' => create_access_token((int) $account['id'], $jwtSecret),
                'tokenType' => 'Bearer',
                'expiresIn' => ACCESS_TOKEN_TTL,
            ],
        ]);
    }

    $authenticatedUserId = require_bearer_token($jwtSecret);
    $pdo = database();
    $authenticatedUser = user_by_id($pdo, $authenticatedUserId);
    if (!$authenticatedUser) {
        unset($_SESSION['user_id']);
        respond(401, ['ok' => false, 'message' => 'Sign in required.']);
    }

    if ($action === 'me' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        respond(200, ['ok' => true, 'data' => ['user' => $authenticatedUser, 'csrfToken' => csrf_token()]]);
    }

    if ($action === 'customer_list' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $customers = $pdo->query(
            'SELECT id, first_name, last_name, email, phone, birthday, gender, address, created_at
             FROM customers ORDER BY last_name, first_name, id'
        )->fetchAll();
        respond(200, ['ok' => true, 'data' => ['customers' => array_map('customer_output', $customers)]]);
    }

    if ($action === 'crm_workspace' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $where = '';
        $parameters = [];
        if ($authenticatedUser['role'] === 'Manager') {
            $where = ' WHERE assigned_user_id IN (SELECT id FROM users WHERE manager_id = ?)';
            $parameters[] = $authenticatedUserId;
        } elseif ($authenticatedUser['role'] === 'SalesRep') {
            $where = ' WHERE assigned_user_id = ?';
            $parameters[] = $authenticatedUserId;
        }

        $statement = $pdo->prepare(
            'SELECT id, customer_id, assigned_user_id, status, lead_source, created_at FROM leads' . $where . ' ORDER BY id'
        );
        $statement->execute($parameters);
        $leads = array_map(static fn (array $lead): array => [
            'leadId' => (int) $lead['id'],
            'contactId' => $lead['customer_id'] === null ? null : (int) $lead['customer_id'],
            'assignedUserId' => (int) $lead['assigned_user_id'],
            'status' => $lead['status'],
            'leadSource' => $lead['lead_source'],
            'createdAt' => $lead['created_at'],
        ], $statement->fetchAll());

        $statement = $pdo->prepare(
            'SELECT id, lead_id, assigned_user_id, deal_name, amount, stage, closing_date FROM deals' . $where . ' ORDER BY id'
        );
        $statement->execute($parameters);
        $deals = array_map(static fn (array $deal): array => [
            'dealId' => (int) $deal['id'],
            'leadId' => (int) $deal['lead_id'],
            'assignedUserId' => (int) $deal['assigned_user_id'],
            'dealName' => $deal['deal_name'],
            'amount' => number_format((float) $deal['amount'], 2, '.', ''),
            'stage' => $deal['stage'],
            'closingDate' => $deal['closing_date'],
        ], $statement->fetchAll());

        $activityWhere = '';
        $activityParameters = [];
        if ($authenticatedUser['role'] === 'Manager') {
            $activityWhere = ' WHERE d.assigned_user_id IN (SELECT id FROM users WHERE manager_id = ?)';
            $activityParameters[] = $authenticatedUserId;
        } elseif ($authenticatedUser['role'] === 'SalesRep') {
            $activityWhere = ' WHERE d.assigned_user_id = ?';
            $activityParameters[] = $authenticatedUserId;
        }
        $statement = $pdo->prepare(
            'SELECT a.id, a.deal_id, a.user_id, a.activity_type, a.description, a.is_done, a.logged_at
             FROM activities a JOIN deals d ON d.id = a.deal_id' . $activityWhere . ' ORDER BY a.logged_at DESC, a.id DESC'
        );
        $statement->execute($activityParameters);
        $activities = array_map(static fn (array $activity): array => [
            'activityId' => (int) $activity['id'],
            'dealId' => (int) $activity['deal_id'],
            'userId' => $activity['user_id'] === null ? null : (int) $activity['user_id'],
            'activityType' => $activity['activity_type'],
            'description' => $activity['description'],
            'isDone' => (bool) $activity['is_done'],
            'loggedAt' => $activity['logged_at'],
        ], $statement->fetchAll());

        respond(200, ['ok' => true, 'data' => ['leads' => $leads, 'deals' => $deals, 'activities' => $activities]]);
    }

    if ($action === 'crm_legacy_import' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        $clientId = strtolower(trim((string) ($requestData['clientId'] ?? '')));
        $recordSets = [
            'lead' => $requestData['leads'] ?? [],
            'deal' => $requestData['deals'] ?? [],
            'activity' => $requestData['activities'] ?? [],
        ];
        if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/D', $clientId)
            || array_filter($recordSets, static fn ($records): bool => !is_array($records))
            || count($recordSets['lead']) > 5000 || count($recordSets['deal']) > 5000 || count($recordSets['activity']) > 10000) {
            respond(422, ['ok' => false, 'message' => 'The saved CRM data could not be migrated. Refresh the page and try again.']);
        }

        $counts = ['leadsImported' => 0, 'dealsImported' => 0, 'activitiesImported' => 0, 'notInTeam' => 0, 'skippedInvalid' => 0];
        $leadMap = [];
        $dealMap = [];
        $lookup = $pdo->prepare(
            'SELECT server_id FROM crm_legacy_record_map WHERE client_id = ? AND record_type = ? AND local_id = ?'
        );
        $saveMap = $pdo->prepare(
            'INSERT INTO crm_legacy_record_map (client_id, record_type, local_id, server_id) VALUES (?, ?, ?, ?)'
        );
        $pdo->beginTransaction();
        try {
            foreach ($recordSets['lead'] as $lead) {
                if (!is_array($lead)) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $localId = filter_var($lead['leadId'] ?? null, FILTER_VALIDATE_INT);
                if ($localId === false || $localId < 1) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $lookup->execute([$clientId, 'lead', $localId]);
                $existingId = $lookup->fetchColumn();
                if ($existingId) {
                    $leadMap[$localId] = (int) $existingId;
                    continue;
                }

                $assignedUserId = filter_var($lead['assignedUserId'] ?? null, FILTER_VALIDATE_INT);
                $customerId = filter_var($lead['contactId'] ?? null, FILTER_VALIDATE_INT);
                if ($assignedUserId === false || $customerId === false
                    || !actor_can_access_rep($pdo, $authenticatedUser, (int) $assignedUserId)) {
                    $counts['notInTeam']++;
                    continue;
                }
                $status = (string) ($lead['status'] ?? 'New');
                $source = trim((string) ($lead['leadSource'] ?? 'Website'));
                if (!in_array($status, ['New', 'Contacted', 'Qualified', 'Unqualified'], true)
                    || $source === '' || mb_strlen($source) > 150) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $customerCheck = $pdo->prepare('SELECT id FROM customers WHERE id = ?');
                $customerCheck->execute([$customerId]);
                if (!$customerCheck->fetchColumn()) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $createdAt = strtotime((string) ($lead['createdAt'] ?? '')) ?: time();
                $insert = $pdo->prepare(
                    'INSERT INTO leads (customer_id, assigned_user_id, status, lead_source, created_at)
                     VALUES (?, ?, ?, ?, ?)'
                );
                $insert->execute([(int) $customerId, (int) $assignedUserId, $status, $source, date('Y-m-d H:i:s', $createdAt)]);
                $serverId = (int) $pdo->lastInsertId();
                $saveMap->execute([$clientId, 'lead', $localId, $serverId]);
                $leadMap[$localId] = $serverId;
                $counts['leadsImported']++;
            }

            foreach ($recordSets['deal'] as $deal) {
                if (!is_array($deal)) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $localId = filter_var($deal['dealId'] ?? null, FILTER_VALIDATE_INT);
                if ($localId === false || $localId < 1) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $lookup->execute([$clientId, 'deal', $localId]);
                $existingId = $lookup->fetchColumn();
                if ($existingId) {
                    $dealMap[$localId] = (int) $existingId;
                    continue;
                }
                $assignedUserId = filter_var($deal['assignedUserId'] ?? null, FILTER_VALIDATE_INT);
                $localLeadId = filter_var($deal['leadId'] ?? null, FILTER_VALIDATE_INT);
                if ($assignedUserId === false || $localLeadId === false
                    || !isset($leadMap[$localLeadId])
                    || !actor_can_access_rep($pdo, $authenticatedUser, (int) $assignedUserId)) {
                    $counts['notInTeam']++;
                    continue;
                }
                $name = trim((string) ($deal['dealName'] ?? ''));
                $amount = is_scalar($deal['amount'] ?? null) ? trim((string) $deal['amount']) : '';
                $stage = (string) ($deal['stage'] ?? 'Proposal');
                $closingDate = trim((string) ($deal['closingDate'] ?? ''));
                $parsedDate = DateTimeImmutable::createFromFormat('!Y-m-d', $closingDate);
                if ($name === '' || mb_strlen($name) > 160
                    || !preg_match('/^\d{1,10}(?:\.\d{1,2})?$/D', $amount)
                    || !in_array($stage, ['Proposal', 'Negotiation', 'Closed-Won', 'Closed-Lost'], true)
                    || !$parsedDate || $parsedDate->format('Y-m-d') !== $closingDate) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $insert = $pdo->prepare(
                    'INSERT INTO deals (lead_id, assigned_user_id, deal_name, amount, stage, closing_date)
                     VALUES (?, ?, ?, ?, ?, ?)'
                );
                $insert->execute([$leadMap[$localLeadId], (int) $assignedUserId, $name, $amount, $stage, $closingDate]);
                $serverId = (int) $pdo->lastInsertId();
                $saveMap->execute([$clientId, 'deal', $localId, $serverId]);
                $dealMap[$localId] = $serverId;
                $counts['dealsImported']++;
            }

            foreach ($recordSets['activity'] as $activity) {
                if (!is_array($activity)) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $localId = filter_var($activity['activityId'] ?? null, FILTER_VALIDATE_INT);
                if ($localId === false || $localId < 1) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $lookup->execute([$clientId, 'activity', $localId]);
                if ($lookup->fetchColumn()) {
                    continue;
                }
                $localDealId = filter_var($activity['dealId'] ?? null, FILTER_VALIDATE_INT);
                if ($localDealId === false || !isset($dealMap[$localDealId])) {
                    $counts['notInTeam']++;
                    continue;
                }
                $type = (string) ($activity['activityType'] ?? 'Note');
                $description = trim((string) ($activity['description'] ?? ''));
                if (!in_array($type, ['Call', 'Email', 'Meeting', 'Note'], true)
                    || $description === '' || mb_strlen($description) > 10000) {
                    $counts['skippedInvalid']++;
                    continue;
                }
                $userId = filter_var($activity['userId'] ?? null, FILTER_VALIDATE_INT);
                $userCheck = $pdo->prepare('SELECT id FROM users WHERE id = ?');
                $userCheck->execute([$userId === false ? 0 : $userId]);
                $authorExists = (bool) $userCheck->fetchColumn();
                $authorIsInScope = $userId !== false
                    && ((int) $userId === $authenticatedUserId
                        || $authenticatedUser['role'] === 'Admin'
                        || actor_can_access_rep($pdo, $authenticatedUser, (int) $userId));
                $authorId = $authorExists && $authorIsInScope ? (int) $userId : $authenticatedUserId;
                $loggedAt = strtotime((string) ($activity['loggedAt'] ?? '')) ?: time();
                $insert = $pdo->prepare(
                    'INSERT INTO activities (deal_id, user_id, activity_type, description, logged_at)
                     VALUES (?, ?, ?, ?, ?)'
                );
                $insert->execute([$dealMap[$localDealId], $authorId, $type, $description, date('Y-m-d H:i:s', $loggedAt)]);
                $serverId = (int) $pdo->lastInsertId();
                $saveMap->execute([$clientId, 'activity', $localId, $serverId]);
                $counts['activitiesImported']++;
            }
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $error;
        }
        respond(200, ['ok' => true, 'message' => 'Saved leads and deals synchronized.', 'data' => $counts]);
    }

    if ($action === 'crm_mutation' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        $operation = (string) ($requestData['operation'] ?? '');
        $leadStatuses = ['New', 'Contacted', 'Qualified', 'Unqualified'];
        $dealStages = ['Proposal', 'Negotiation', 'Closed-Won', 'Closed-Lost'];
        $activityTypes = ['Call', 'Email', 'Meeting', 'Note'];

        if ($operation === 'LEAD_CREATE' || $operation === 'LEAD_UPDATE') {
            if (!in_array($authenticatedUser['role'], ['Admin', 'Manager'], true)) {
                respond(403, ['ok' => false, 'message' => 'Only Admins and Managers can manage leads.']);
            }
            $leadId = $operation === 'LEAD_UPDATE' ? crm_id($requestData['leadId'] ?? null, 'lead') : null;
            $currentLead = null;
            if ($leadId !== null) {
                $currentLeadStatement = $pdo->prepare('SELECT customer_id, assigned_user_id FROM leads WHERE id = ?');
                $currentLeadStatement->execute([$leadId]);
                $currentLead = $currentLeadStatement->fetch();
                if (!$currentLead) {
                    respond(404, ['ok' => false, 'message' => 'Lead not found.']);
                }
                if (!actor_can_access_rep($pdo, $authenticatedUser, (int) $currentLead['assigned_user_id'])) {
                    respond(403, ['ok' => false, 'message' => 'You can only manage leads assigned to your Sales Representatives.']);
                }
            }
            $contactId = $leadId !== null && !array_key_exists('contactId', $requestData)
                ? ($currentLead['customer_id'] === null ? null : (int) $currentLead['customer_id'])
                : crm_id($requestData['contactId'] ?? null, 'contact');
            $assignedUserId = crm_id($requestData['assignedUserId'] ?? null, 'Sales Representative');
            if (!actor_can_access_rep($pdo, $authenticatedUser, $assignedUserId)) {
                respond(403, ['ok' => false, 'message' => 'Assign this lead to a Sales Representative on your team.']);
            }
            $status = (string) ($requestData['status'] ?? 'New');
            $source = trim((string) ($requestData['leadSource'] ?? 'Website'));
            if (!in_array($status, $leadStatuses, true) || $source === '' || mb_strlen($source) > 150) {
                respond(422, ['ok' => false, 'message' => 'Enter a valid lead status and source.']);
            }
            if ($contactId !== null) {
                $contactCheck = $pdo->prepare('SELECT id FROM customers WHERE id = ?');
                $contactCheck->execute([$contactId]);
                if (!$contactCheck->fetchColumn()) {
                    respond(422, ['ok' => false, 'message' => 'Choose a valid contact.']);
                }
            }
            if ($leadId !== null) {
                $statement = $pdo->prepare('UPDATE leads SET customer_id = ?, assigned_user_id = ?, status = ?, lead_source = ? WHERE id = ?');
                $statement->execute([$contactId, $assignedUserId, $status, $source, $leadId]);
                if ($statement->rowCount() === 0) {
                    $exists = $pdo->prepare('SELECT id FROM leads WHERE id = ?');
                    $exists->execute([$leadId]);
                    if (!$exists->fetchColumn()) {
                        respond(404, ['ok' => false, 'message' => 'Lead not found.']);
                    }
                }
                respond(200, ['ok' => true, 'message' => 'Lead updated.']);
            }
            $statement = $pdo->prepare(
                'INSERT INTO leads (customer_id, assigned_user_id, status, lead_source) VALUES (?, ?, ?, ?)'
            );
            $statement->execute([$contactId, $assignedUserId, $status, $source]);
            respond(201, ['ok' => true, 'message' => 'Lead added.']);
        }

        if ($operation === 'LEAD_DELETE') {
            if ($authenticatedUser['role'] !== 'Admin') {
                respond(403, ['ok' => false, 'message' => 'Only Admins can delete leads.']);
            }
            $statement = $pdo->prepare('DELETE FROM leads WHERE id = ?');
            $statement->execute([crm_id($requestData['leadId'] ?? null, 'lead')]);
            if ($statement->rowCount() === 0) {
                respond(404, ['ok' => false, 'message' => 'Lead not found.']);
            }
            respond(200, ['ok' => true, 'message' => 'Lead deleted.']);
        }

        if ($operation === 'DEAL_CLOSE') {
            if ($authenticatedUser['role'] !== 'Admin') {
                respond(403, ['ok' => false, 'message' => 'Only Admins can close deals as won.']);
            }
            $dealId = crm_id($requestData['dealId'] ?? null, 'deal');
            $check = $pdo->prepare('SELECT stage FROM deals WHERE id = ?');
            $check->execute([$dealId]);
            $stage = $check->fetchColumn();
            if ($stage === false) {
                respond(404, ['ok' => false, 'message' => 'Deal not found.']);
            }
            if (in_array($stage, ['Closed-Won', 'Closed-Lost'], true)) {
                respond(409, ['ok' => false, 'message' => 'This deal is already closed.']);
            }
            $pdo->beginTransaction();
            try {
                $statement = $pdo->prepare(
                    "UPDATE deals SET stage = 'Closed-Won' WHERE id = ? AND stage NOT IN ('Closed-Won', 'Closed-Lost')"
                );
                $statement->execute([$dealId]);
                if ($statement->rowCount() !== 1) {
                    $pdo->rollBack();
                    respond(409, ['ok' => false, 'message' => 'This deal is already closed.']);
                }
                $statement = $pdo->prepare(
                    'INSERT INTO activities (deal_id, user_id, activity_type, description) VALUES (?, ?, ?, ?)'
                );
                $statement->execute([
                    $dealId,
                    $authenticatedUserId,
                    'Note',
                    'Deal closed as Closed-Won after confirming the target was reached.',
                ]);
                $pdo->commit();
            } catch (Throwable $error) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                throw $error;
            }
            respond(200, ['ok' => true, 'message' => 'Deal closed as Closed-Won.']);
        }

        if ($operation === 'DEAL_CREATE' || $operation === 'DEAL_UPDATE') {
            if (!in_array($authenticatedUser['role'], ['Admin', 'Manager'], true)) {
                respond(403, ['ok' => false, 'message' => 'Only Admins and Managers can manage deals.']);
            }
            $dealId = $operation === 'DEAL_UPDATE' ? crm_id($requestData['dealId'] ?? null, 'deal') : null;
            $name = trim((string) ($requestData['dealName'] ?? ''));
            $amountValue = $requestData['amount'] ?? null;
            $amount = is_scalar($amountValue) ? trim((string) $amountValue) : '';
            $stage = (string) ($requestData['stage'] ?? 'Proposal');
            if ($name === '' || mb_strlen($name) > 160
                || !preg_match('/^\d{1,10}(?:\.\d{1,2})?$/D', $amount)
                || !in_array($stage, $dealStages, true)) {
                respond(422, ['ok' => false, 'message' => 'Enter a valid deal name, non-negative amount, and stage.']);
            }
            if ($dealId !== null) {
                $check = $pdo->prepare('SELECT assigned_user_id, stage FROM deals WHERE id = ?');
                $check->execute([$dealId]);
                $currentDeal = $check->fetch();
                if (!$currentDeal) {
                    respond(404, ['ok' => false, 'message' => 'Deal not found.']);
                }
                if (!actor_can_access_rep($pdo, $authenticatedUser, (int) $currentDeal['assigned_user_id'])) {
                    respond(403, ['ok' => false, 'message' => 'You can only manage deals assigned to your team.']);
                }
                if ($authenticatedUser['role'] === 'Manager'
                    && $stage !== $currentDeal['stage']
                    && in_array($stage, ['Closed-Won', 'Closed-Lost'], true)) {
                    respond(403, ['ok' => false, 'message' => 'Only Admins can close deals.']);
                }
                $statement = $pdo->prepare('UPDATE deals SET deal_name = ?, amount = ?, stage = ? WHERE id = ?');
                $statement->execute([$name, $amount, $stage, $dealId]);
                respond(200, ['ok' => true, 'message' => 'Deal updated.']);
            }
            $leadId = crm_id($requestData['leadId'] ?? null, 'lead');
            $assignedUserId = crm_id($requestData['assignedUserId'] ?? null, 'Sales Representative');
            if (!actor_can_access_rep($pdo, $authenticatedUser, $assignedUserId)) {
                respond(403, ['ok' => false, 'message' => 'Assign this deal to a Sales Representative on your team.']);
            }
            $closingDate = trim((string) ($requestData['closingDate'] ?? ''));
            $parsedDate = DateTimeImmutable::createFromFormat('!Y-m-d', $closingDate);
            if (!$parsedDate || $parsedDate->format('Y-m-d') !== $closingDate) {
                respond(422, ['ok' => false, 'message' => 'Choose a valid closing date.']);
            }
            $leadCheck = $pdo->prepare('SELECT assigned_user_id FROM leads WHERE id = ?');
            $leadCheck->execute([$leadId]);
            $leadAssignee = $leadCheck->fetchColumn();
            if ($leadAssignee === false) {
                respond(422, ['ok' => false, 'message' => 'Choose a valid lead.']);
            }
            if (!actor_can_access_rep($pdo, $authenticatedUser, (int) $leadAssignee)) {
                respond(403, ['ok' => false, 'message' => 'Choose a lead assigned to your team.']);
            }
            $statement = $pdo->prepare(
                'INSERT INTO deals (lead_id, assigned_user_id, deal_name, amount, stage, closing_date) VALUES (?, ?, ?, ?, ?, ?)'
            );
            $statement->execute([$leadId, $assignedUserId, $name, $amount, $stage, $closingDate]);
            respond(201, ['ok' => true, 'message' => 'Deal added.', 'data' => ['dealId' => (int) $pdo->lastInsertId()]]);
        }

        if ($operation === 'DEAL_DELETE') {
            if (!in_array($authenticatedUser['role'], ['Admin', 'Manager'], true)) {
                respond(403, ['ok' => false, 'message' => 'Only Admins and Managers can delete deals.']);
            }
            $dealId = crm_id($requestData['dealId'] ?? null, 'deal');
            $check = $pdo->prepare('SELECT assigned_user_id FROM deals WHERE id = ?');
            $check->execute([$dealId]);
            $repId = $check->fetchColumn();
            if ($repId === false) {
                respond(404, ['ok' => false, 'message' => 'Deal not found.']);
            }
            if (!actor_can_access_rep($pdo, $authenticatedUser, (int) $repId)) {
                respond(403, ['ok' => false, 'message' => 'You can only delete deals assigned to your team.']);
            }
            $statement = $pdo->prepare('DELETE FROM deals WHERE id = ?');
            $statement->execute([$dealId]);
            respond(200, ['ok' => true, 'message' => 'Deal deleted.']);
        }

        if ($operation === 'ACTIVITY_SET_DONE') {
            if ($authenticatedUser['role'] !== 'Admin') {
                respond(403, ['ok' => false, 'message' => 'Only Admins can update activity completion.']);
            }
            $activityId = crm_id($requestData['activityId'] ?? null, 'activity');
            $isDone = filter_var(
                $requestData['isDone'] ?? null,
                FILTER_VALIDATE_BOOLEAN,
                FILTER_NULL_ON_FAILURE
            );
            if ($isDone === null) {
                respond(422, ['ok' => false, 'message' => 'Choose a valid activity completion status.']);
            }
            $check = $pdo->prepare('SELECT id FROM activities WHERE id = ?');
            $check->execute([$activityId]);
            if (!$check->fetchColumn()) {
                respond(404, ['ok' => false, 'message' => 'Activity log not found.']);
            }
            $statement = $pdo->prepare('UPDATE activities SET is_done = ? WHERE id = ?');
            $statement->execute([$isDone ? 1 : 0, $activityId]);
            respond(200, [
                'ok' => true,
                'message' => $isDone ? 'Activity marked as done.' : 'Activity reopened.',
            ]);
        }

        if (in_array($operation, ['ACTIVITY_CREATE', 'ACTIVITY_UPDATE', 'ACTIVITY_DELETE'], true)) {
            if ($operation === 'ACTIVITY_CREATE') {
                $dealId = crm_id($requestData['dealId'] ?? null, 'deal');
                $dealCheck = $pdo->prepare('SELECT assigned_user_id FROM deals WHERE id = ?');
                $dealCheck->execute([$dealId]);
                $repId = $dealCheck->fetchColumn();
                if ($repId === false) {
                    respond(404, ['ok' => false, 'message' => 'Deal not found.']);
                }
                if (!actor_can_access_rep($pdo, $authenticatedUser, (int) $repId)) {
                    respond(403, ['ok' => false, 'message' => 'You cannot add activity to a deal outside your team.']);
                }
                $type = (string) ($requestData['activityType'] ?? 'Note');
                $description = trim((string) ($requestData['description'] ?? ''));
                if (!in_array($type, $activityTypes, true) || $description === '' || mb_strlen($description) > 10000) {
                    respond(422, ['ok' => false, 'message' => 'Enter a valid activity type and description.']);
                }
                $statement = $pdo->prepare(
                    'INSERT INTO activities (deal_id, user_id, activity_type, description) VALUES (?, ?, ?, ?)'
                );
                $statement->execute([$dealId, $authenticatedUserId, $type, $description]);
                respond(201, ['ok' => true, 'message' => 'Activity log added.']);
            }

            $activityId = crm_id($requestData['activityId'] ?? null, 'activity');
            $check = $pdo->prepare(
                'SELECT d.assigned_user_id FROM activities a JOIN deals d ON d.id = a.deal_id WHERE a.id = ?'
            );
            $check->execute([$activityId]);
            $repId = $check->fetchColumn();
            if ($repId === false) {
                respond(404, ['ok' => false, 'message' => 'Activity log not found.']);
            }
            if (!actor_can_access_rep($pdo, $authenticatedUser, (int) $repId)) {
                respond(403, ['ok' => false, 'message' => 'You cannot change activity outside your team.']);
            }
            if ($operation === 'ACTIVITY_DELETE') {
                $statement = $pdo->prepare('DELETE FROM activities WHERE id = ?');
                $statement->execute([$activityId]);
                respond(200, ['ok' => true, 'message' => 'Activity log deleted.']);
            }
            $type = (string) ($requestData['activityType'] ?? 'Note');
            $description = trim((string) ($requestData['description'] ?? ''));
            if (!in_array($type, $activityTypes, true) || $description === '' || mb_strlen($description) > 10000) {
                respond(422, ['ok' => false, 'message' => 'Enter a valid activity type and description.']);
            }
            $statement = $pdo->prepare('UPDATE activities SET activity_type = ?, description = ? WHERE id = ?');
            $statement->execute([$type, $description, $activityId]);
            respond(200, ['ok' => true, 'message' => 'Activity updated.']);
        }

        respond(422, ['ok' => false, 'message' => 'That CRM action is not available.']);
    }

    if ($action === 'customer_create' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        [$firstName, $lastName, $email, $phone, $birthday, $gender, $address] = customer_input($requestData);
        $duplicateCheck = $pdo->prepare('SELECT id FROM customers WHERE email = ?');
        $duplicateCheck->execute([$email]);
        if ($duplicateCheck->fetchColumn()) {
            respond(409, ['ok' => false, 'message' => 'A customer with this email already exists.']);
        }

        $statement = $pdo->prepare(
            'INSERT INTO customers (first_name, last_name, email, phone, birthday, gender, address)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        try {
            $statement->execute([$firstName, $lastName, $email, $phone, $birthday, $gender, $address]);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                respond(409, ['ok' => false, 'message' => 'A customer with this email already exists.']);
            }
            throw $error;
        }
        $statement = $pdo->prepare(
            'SELECT id, first_name, last_name, email, phone, birthday, gender, address, created_at
             FROM customers WHERE id = ?'
        );
        $statement->execute([(int) $pdo->lastInsertId()]);
        respond(201, [
            'ok' => true,
            'message' => 'Customer added.',
            'data' => ['customer' => customer_output($statement->fetch())],
        ]);
    }

    if ($action === 'customer_update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        $customerId = filter_var($requestData['contactId'] ?? null, FILTER_VALIDATE_INT);
        if ($customerId === false || $customerId < 1) {
            respond(422, ['ok' => false, 'message' => 'Choose a valid customer.']);
        }
        [$firstName, $lastName, $email, $phone, $birthday, $gender, $address] = customer_input($requestData);
        $duplicateCheck = $pdo->prepare('SELECT id FROM customers WHERE email = ? AND id <> ?');
        $duplicateCheck->execute([$email, $customerId]);
        if ($duplicateCheck->fetchColumn()) {
            respond(409, ['ok' => false, 'message' => 'Another customer already uses this email.']);
        }
        $statement = $pdo->prepare(
            'UPDATE customers
             SET first_name = ?, last_name = ?, email = ?, phone = ?, birthday = ?, gender = ?, address = ?
             WHERE id = ?'
        );
        try {
            $statement->execute([$firstName, $lastName, $email, $phone, $birthday, $gender, $address, $customerId]);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                respond(409, ['ok' => false, 'message' => 'Another customer already uses this email.']);
            }
            throw $error;
        }
        $statement = $pdo->prepare(
            'SELECT id, first_name, last_name, email, phone, birthday, gender, address, created_at
             FROM customers WHERE id = ?'
        );
        $statement->execute([$customerId]);
        $customer = $statement->fetch();
        if (!$customer) {
            respond(404, ['ok' => false, 'message' => 'Customer not found.']);
        }
        respond(200, [
            'ok' => true,
            'message' => 'Customer information updated.',
            'data' => ['customer' => customer_output($customer)],
        ]);
    }

    if ($action === 'customer_delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        if ($authenticatedUser['role'] !== 'Admin') {
            respond(403, ['ok' => false, 'message' => 'Only Admins can delete customers.']);
        }
        $customerId = filter_var($requestData['contactId'] ?? null, FILTER_VALIDATE_INT);
        if ($customerId === false || $customerId < 1) {
            respond(422, ['ok' => false, 'message' => 'Choose a valid customer.']);
        }
        $statement = $pdo->prepare('DELETE FROM customers WHERE id = ?');
        $statement->execute([$customerId]);
        if ($statement->rowCount() === 0) {
            respond(404, ['ok' => false, 'message' => 'Customer not found.']);
        }
        respond(200, ['ok' => true, 'message' => 'Customer deleted.']);
    }

    if ($action === 'product_list' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $where = $authenticatedUser['role'] === 'SalesRep' ? ' WHERE is_active = 1' : '';
        $products = $pdo->query(
            'SELECT id, item_name, quantity, price, is_pre_release, is_coming_soon, is_active, updated_at
             FROM products' . $where . ' ORDER BY item_name, id'
        )->fetchAll();
        respond(200, ['ok' => true, 'data' => ['products' => array_map('product_output', $products)]]);
    }

    if ($action === 'sales_rep_product_sales' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if ($authenticatedUser['role'] !== 'SalesRep') {
            respond(403, ['ok' => false, 'message' => 'Only Sales Representatives can view their personal sales summary.']);
        }

        $statement = $pdo->prepare(
            "SELECT COUNT(*) AS sales_count, COALESCE(SUM(quantity), 0) AS units_sold,
                    COALESCE(SUM(quantity * unit_price), 0) AS sales_revenue
             FROM product_transactions
             WHERE user_id = ? AND action = 'sale'"
        );
        $statement->execute([$authenticatedUserId]);
        $sales = $statement->fetch();
        respond(200, [
            'ok' => true,
            'data' => [
                'salesCount' => (int) $sales['sales_count'],
                'unitsSold' => (int) $sales['units_sold'],
                'salesRevenue' => number_format((float) $sales['sales_revenue'], 2, '.', ''),
            ],
        ]);
    }

    if ($action === 'product_transactions' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if (!in_array($authenticatedUser['role'], ['Admin', 'Manager'], true)) {
            respond(403, ['ok' => false, 'message' => 'Only Admins and Managers can view the product transaction record.']);
        }

        $transactions = $pdo->query(
            'SELECT t.id, t.product_id, t.action, t.customer_name, t.customer_email, t.quantity, t.unit_price, t.created_at,
                    t.sales_rep_name, p.item_name
             FROM product_transactions t
             JOIN products p ON p.id = t.product_id
             ORDER BY t.created_at DESC, t.id DESC
             LIMIT 100'
        )->fetchAll();
        $transactions = array_map(static fn (array $transaction): array => [
            'transactionId' => (int) $transaction['id'],
            'productId' => (int) $transaction['product_id'],
            'action' => $transaction['action'],
            'customerName' => $transaction['customer_name'],
            'customerEmail' => $transaction['customer_email'],
            'quantity' => (int) $transaction['quantity'],
            'unitPrice' => number_format((float) $transaction['unit_price'], 2, '.', ''),
            'createdAt' => $transaction['created_at'],
            'itemName' => $transaction['item_name'],
            'salesRep' => $transaction['sales_rep_name'],
        ], $transactions);
        respond(200, ['ok' => true, 'data' => ['transactions' => $transactions]]);
    }

    if ($action === 'product_create' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        if (!in_array($authenticatedUser['role'], ['Admin', 'Manager'], true)) {
            respond(403, ['ok' => false, 'message' => 'Only Admins and Managers can add products.']);
        }

        [$itemName, $quantity, $price, $preRelease, $comingSoon] = product_input($requestData);
        $statement = $pdo->prepare(
            'INSERT INTO products (item_name, quantity, price, is_pre_release, is_coming_soon, created_by)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $statement->execute([$itemName, $quantity, $price, $preRelease ? 1 : 0, $comingSoon ? 1 : 0, $authenticatedUserId]);
        $productId = (int) $pdo->lastInsertId();
        $statement = $pdo->prepare(
            'SELECT id, item_name, quantity, price, is_pre_release, is_coming_soon, is_active, updated_at FROM products WHERE id = ?'
        );
        $statement->execute([$productId]);
        respond(201, [
            'ok' => true,
            'message' => 'Product added.',
            'data' => ['product' => product_output($statement->fetch())],
        ]);
    }

    if ($action === 'product_update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        if (!in_array($authenticatedUser['role'], ['Admin', 'Manager'], true)) {
            respond(403, ['ok' => false, 'message' => 'Only Admins and Managers can update products.']);
        }

        $productId = filter_var($requestData['productId'] ?? null, FILTER_VALIDATE_INT);
        if ($productId === false || $productId < 1) {
            respond(422, ['ok' => false, 'message' => 'Choose a valid product.']);
        }
        [$itemName, $quantity, $price, $preRelease, $comingSoon] = product_input($requestData);
        $statement = $pdo->prepare(
            'UPDATE products SET item_name = ?, quantity = ?, price = ?, is_pre_release = ?, is_coming_soon = ? WHERE id = ?'
        );
        $statement->execute([$itemName, $quantity, $price, $preRelease ? 1 : 0, $comingSoon ? 1 : 0, $productId]);
        $statement = $pdo->prepare(
            'SELECT id, item_name, quantity, price, is_pre_release, is_coming_soon, is_active, updated_at FROM products WHERE id = ?'
        );
        $statement->execute([$productId]);
        $product = $statement->fetch();
        if (!$product) {
            respond(404, ['ok' => false, 'message' => 'Product not found.']);
        }
        respond(200, [
            'ok' => true,
            'message' => 'Product updated.',
            'data' => ['product' => product_output($product)],
        ]);
    }

    if ($action === 'product_set_active' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        if (!in_array($authenticatedUser['role'], ['Admin', 'Manager'], true)) {
            respond(403, ['ok' => false, 'message' => 'Only Admins and Managers can change product availability.']);
        }

        $productId = filter_var($requestData['productId'] ?? null, FILTER_VALIDATE_INT);
        $isActive = $requestData['isActive'] ?? null;
        if ($productId === false || $productId < 1 || !is_bool($isActive)) {
            respond(422, ['ok' => false, 'message' => 'Choose a valid product and availability setting.']);
        }
        $statement = $pdo->prepare('UPDATE products SET is_active = ? WHERE id = ?');
        $statement->execute([$isActive ? 1 : 0, $productId]);
        if ($statement->rowCount() === 0) {
            $statement = $pdo->prepare('SELECT id FROM products WHERE id = ?');
            $statement->execute([$productId]);
            if (!$statement->fetchColumn()) {
                respond(404, ['ok' => false, 'message' => 'Product not found.']);
            }
        }
        respond(200, ['ok' => true, 'message' => $isActive ? 'Product restored.' : 'Product archived.']);
    }

    if ($action === 'product_transaction' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        if ($authenticatedUser['role'] !== 'SalesRep') {
            respond(403, ['ok' => false, 'message' => 'Only Sales Representatives can record reservations and sales.']);
        }

        $productId = filter_var($requestData['productId'] ?? null, FILTER_VALIDATE_INT);
        $quantity = filter_var($requestData['quantity'] ?? null, FILTER_VALIDATE_INT);
        $transactionType = (string) ($requestData['transactionType'] ?? '');
        $customerName = trim((string) ($requestData['customerName'] ?? ''));
        $customerEmail = strtolower(trim((string) ($requestData['customerEmail'] ?? '')));
        if ($productId === false || $productId < 1 || $quantity === false || $quantity < 1 || $quantity > 1000000
            || !in_array($transactionType, ['reservation', 'sale'], true)
            || mb_strlen($customerName) < 2 || mb_strlen($customerName) > 160) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid customer and transaction quantity.']);
        }
        if ($transactionType === 'sale'
            && (!filter_var($customerEmail, FILTER_VALIDATE_EMAIL) || strlen($customerEmail) > 254)) {
            respond(422, ['ok' => false, 'message' => 'Choose a customer with a valid email address.']);
        }
        if ($transactionType === 'sale') {
            $customerStatement = $pdo->prepare(
                'SELECT first_name, last_name, email FROM customers WHERE email = ?'
            );
            $customerStatement->execute([$customerEmail]);
            $customer = $customerStatement->fetch();
            if (!$customer) {
                respond(422, ['ok' => false, 'message' => 'Choose a customer from Contacts.']);
            }
            $customerName = $customer['first_name'] . ' ' . $customer['last_name'];
            $customerEmail = $customer['email'];
        }

        $pdo->beginTransaction();
        try {
            $statement = $pdo->prepare(
                'SELECT id, item_name, quantity, price, is_pre_release, is_coming_soon, is_active, updated_at
                 FROM products WHERE id = ? FOR UPDATE'
            );
            $statement->execute([$productId]);
            $product = $statement->fetch();
            if (!$product || !(bool) $product['is_active']) {
                $pdo->rollBack();
                respond(404, ['ok' => false, 'message' => 'This product is no longer available.']);
            }
            if ((bool) $product['is_pre_release'] || (bool) $product['is_coming_soon']) {
                $pdo->rollBack();
                respond(409, ['ok' => false, 'message' => 'Pre-release and coming soon products cannot be reserved or sold yet.']);
            }
            if ((int) $product['quantity'] < $quantity) {
                $pdo->rollBack();
                respond(409, ['ok' => false, 'message' => 'There is not enough stock for that quantity. Refresh the page and try again.']);
            }

            $newQuantity = (int) $product['quantity'] - $quantity;
            $statement = $pdo->prepare('UPDATE products SET quantity = ? WHERE id = ?');
            $statement->execute([$newQuantity, $productId]);
            $statement = $pdo->prepare(
                'INSERT INTO product_transactions (product_id, user_id, action, sales_rep_name, customer_name, customer_email, quantity, unit_price)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $statement->execute([
                $productId,
                $authenticatedUserId,
                $transactionType,
                $authenticatedUser['firstName'] . ' ' . $authenticatedUser['lastName'],
                $customerName,
                $customerEmail !== '' ? $customerEmail : null,
                $quantity,
                $product['price'],
            ]);
            $pdo->commit();
            $product['quantity'] = $newQuantity;
            respond(201, [
                'ok' => true,
                'message' => $transactionType === 'sale' ? 'Sale recorded and stock updated.' : 'Reservation recorded and stock updated.',
                'data' => ['product' => product_output($product)],
            ]);
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $error;
        }
    }

    if ($action === 'team_directory' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $adminId = $authenticatedUserId;
        $roleStatement = $pdo->prepare(
            'SELECT p.role FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
        );
        $roleStatement->execute([$adminId]);
        if ($roleStatement->fetchColumn() !== 'Admin') {
            respond(403, ['ok' => false, 'message' => 'Only Admin accounts can view the team directory.']);
        }

        $users = $pdo->query(
            'SELECT u.id, u.first_name, u.last_name, u.email, u.position_id, u.manager_id, p.title AS position_title, p.role,
                    u.age, u.phone, u.address, u.work_history, u.bio, u.created_at
             FROM users u JOIN positions p ON p.id = u.position_id
             ORDER BY u.first_name, u.last_name, u.id'
        )->fetchAll();
        $users = array_map(static fn (array $user): array => [
            'userId' => (int) $user['id'],
            'firstName' => $user['first_name'],
            'lastName' => $user['last_name'],
            'email' => $user['email'],
            'positionId' => (int) $user['position_id'],
            'managerId' => $user['manager_id'] === null ? null : (int) $user['manager_id'],
            'positionTitle' => $user['position_title'],
            'role' => $user['role'],
            'age' => $user['age'] === null ? null : (int) $user['age'],
            'phone' => $user['phone'],
            'address' => $user['address'],
            'workHistory' => $user['work_history'] ?? '',
            'bio' => $user['bio'],
            'createdAt' => $user['created_at'],
        ], $users);

        $positions = $pdo->query(
            'SELECT id, title, role, department FROM positions ORDER BY title, id'
        )->fetchAll();
        $positions = array_map(static fn (array $position): array => [
            'positionId' => (int) $position['id'],
            'title' => $position['title'],
            'role' => $position['role'],
            'department' => $position['department'],
        ], $positions);

        respond(200, ['ok' => true, 'data' => ['users' => $users, 'positions' => $positions]]);
    }

    if ($action === 'manager_team' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $managerId = $authenticatedUserId;
        $roleStatement = $pdo->prepare(
            'SELECT p.role FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
        );
        $roleStatement->execute([$managerId]);
        if ($roleStatement->fetchColumn() !== 'Manager') {
            respond(403, ['ok' => false, 'message' => 'Only Manager accounts can view the Sales Representative roster.']);
        }

        $repStatement = $pdo->prepare(
            "SELECT u.id FROM users u JOIN positions p ON p.id = u.position_id
             WHERE p.role = 'SalesRep' AND u.manager_id = ? ORDER BY u.first_name, u.last_name"
        );
        $repStatement->execute([$managerId]);
        $repIds = $repStatement->fetchAll(PDO::FETCH_COLUMN);
        $team = [];
        foreach ($repIds as $repId) {
            $rep = user_by_id($pdo, (int) $repId);
            if ($rep !== null) {
                $team[] = $rep;
            }
        }
        $salesStatement = $pdo->prepare(
            "SELECT user_id, SUM(quantity) AS units_sold, SUM(quantity * unit_price) AS sales_revenue
             FROM product_transactions
             WHERE action = 'sale' AND user_id IN (SELECT id FROM users WHERE manager_id = ?)
             GROUP BY user_id"
        );
        $salesStatement->execute([$managerId]);
        $productSales = $salesStatement->fetchAll();
        $productSales = array_map(static fn (array $sales): array => [
            'salesRepId' => (int) $sales['user_id'],
            'unitsSold' => (int) $sales['units_sold'],
            'salesRevenue' => number_format((float) $sales['sales_revenue'], 2, '.', ''),
        ], $productSales);
        respond(200, ['ok' => true, 'data' => ['team' => $team, 'productSales' => $productSales]]);
    }

    if ($action === 'admin_team_overview' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if ($authenticatedUser['role'] !== 'Admin') {
            respond(403, ['ok' => false, 'message' => 'Only Admin accounts can view team performance.']);
        }
        $rows = $pdo->query(
            "SELECT m.id AS manager_id, m.first_name AS manager_first_name, m.last_name AS manager_last_name,
                    r.id AS rep_id, r.first_name AS rep_first_name, r.last_name AS rep_last_name,
                    (SELECT COUNT(*) FROM leads l WHERE l.assigned_user_id = r.id) AS lead_count,
                    (SELECT COUNT(*) FROM deals d WHERE d.assigned_user_id = r.id AND d.stage IN ('Proposal', 'Negotiation')) AS open_deal_count,
                    (SELECT COALESCE(SUM(t.quantity), 0) FROM product_transactions t WHERE t.user_id = r.id AND t.action = 'sale') AS units_sold,
                    (SELECT COALESCE(SUM(t.quantity * t.unit_price), 0) FROM product_transactions t WHERE t.user_id = r.id AND t.action = 'sale') AS sales_revenue
             FROM users m
             JOIN positions mp ON mp.id = m.position_id AND mp.role = 'Manager'
             LEFT JOIN users r ON r.manager_id = m.id
             LEFT JOIN positions rp ON rp.id = r.position_id AND rp.role = 'SalesRep'
             WHERE r.id IS NULL OR rp.id IS NOT NULL
             ORDER BY m.first_name, m.last_name, r.first_name, r.last_name"
        )->fetchAll();
        $groups = [];
        foreach ($rows as $row) {
            $managerId = (int) $row['manager_id'];
            if (!isset($groups[$managerId])) {
                $groups[$managerId] = [
                    'managerId' => $managerId,
                    'managerName' => $row['manager_first_name'] . ' ' . $row['manager_last_name'],
                    'reps' => [],
                ];
            }
            if ($row['rep_id'] !== null) {
                $groups[$managerId]['reps'][] = [
                    'userId' => (int) $row['rep_id'],
                    'name' => $row['rep_first_name'] . ' ' . $row['rep_last_name'],
                    'leadCount' => (int) $row['lead_count'],
                    'openDealCount' => (int) $row['open_deal_count'],
                    'unitsSold' => (int) $row['units_sold'],
                    'salesRevenue' => number_format((float) $row['sales_revenue'], 2, '.', ''),
                ];
            }
        }
        $unassigned = $pdo->query(
            "SELECT r.id, r.first_name, r.last_name,
                    (SELECT COUNT(*) FROM leads l WHERE l.assigned_user_id = r.id) AS lead_count,
                    (SELECT COUNT(*) FROM deals d WHERE d.assigned_user_id = r.id AND d.stage IN ('Proposal', 'Negotiation')) AS open_deal_count,
                    (SELECT COALESCE(SUM(t.quantity), 0) FROM product_transactions t WHERE t.user_id = r.id AND t.action = 'sale') AS units_sold,
                    (SELECT COALESCE(SUM(t.quantity * t.unit_price), 0) FROM product_transactions t WHERE t.user_id = r.id AND t.action = 'sale') AS sales_revenue
             FROM users r JOIN positions rp ON rp.id = r.position_id
             WHERE rp.role = 'SalesRep' AND r.manager_id IS NULL ORDER BY r.first_name, r.last_name"
        )->fetchAll();
        if ($unassigned !== []) {
            $groups['unassigned'] = [
                'managerId' => null,
                'managerName' => 'Unassigned',
                'reps' => array_map(static fn (array $rep): array => [
                    'userId' => (int) $rep['id'],
                    'name' => $rep['first_name'] . ' ' . $rep['last_name'],
                    'leadCount' => (int) $rep['lead_count'],
                    'openDealCount' => (int) $rep['open_deal_count'],
                    'unitsSold' => (int) $rep['units_sold'],
                    'salesRevenue' => number_format((float) $rep['sales_revenue'], 2, '.', ''),
                ], $unassigned),
            ];
        }
        respond(200, ['ok' => true, 'data' => ['teams' => array_values($groups)]]);
    }

    if ($action === 'manager_goals' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if (!in_array($authenticatedUser['role'], ['Admin', 'Manager'], true)) {
            respond(403, ['ok' => false, 'message' => 'Only Admins and Managers can view manager goals.']);
        }
        $goals = $pdo->query(
            'SELECT id, admin_name, title, description, target_metric, target_value, due_date, created_at
             FROM manager_goals ORDER BY due_date, id'
        )->fetchAll();
        respond(200, ['ok' => true, 'data' => ['goals' => array_map('manager_goal_output', $goals)]]);
    }

    if ($action === 'manager_goal_create' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        if ($authenticatedUser['role'] !== 'Admin') {
            respond(403, ['ok' => false, 'message' => 'Only Admins can create manager goals.']);
        }

        $title = trim((string) ($requestData['title'] ?? ''));
        $description = trim((string) ($requestData['description'] ?? ''));
        $targetMetric = trim((string) ($requestData['targetMetric'] ?? ''));
        $targetValueInput = $requestData['targetValue'] ?? null;
        $targetValue = is_scalar($targetValueInput) ? trim((string) $targetValueInput) : '';
        $dueDate = trim((string) ($requestData['dueDate'] ?? ''));
        $parsedDueDate = DateTimeImmutable::createFromFormat('!Y-m-d', $dueDate);
        if ($title === '' || mb_strlen($title) > 160 || $description === '' || mb_strlen($description) > 5000
            || $targetMetric === '' || mb_strlen($targetMetric) > 100
            || !preg_match('/^\d{1,12}(?:\.\d{1,2})?$/D', $targetValue)
            || !$parsedDueDate || $parsedDueDate->format('Y-m-d') !== $dueDate
            || $dueDate < (new DateTimeImmutable('today'))->format('Y-m-d')) {
            respond(422, ['ok' => false, 'message' => 'Enter a title, description, target metric/value, and valid due date.']);
        }

        $adminName = $authenticatedUser['firstName'] . ' ' . $authenticatedUser['lastName'];
        $statement = $pdo->prepare(
            'INSERT INTO manager_goals
              (admin_id, admin_name, title, description, target_metric, target_value, due_date)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $statement->execute([$authenticatedUserId, $adminName, $title, $description, $targetMetric, $targetValue, $dueDate]);
        $statement = $pdo->prepare(
            'SELECT id, admin_name, title, description, target_metric, target_value, due_date, created_at
             FROM manager_goals WHERE id = ?'
        );
        $statement->execute([(int) $pdo->lastInsertId()]);
        respond(201, [
            'ok' => true,
            'message' => 'Goal assigned to the Managers.',
            'data' => ['goal' => manager_goal_output($statement->fetch())],
        ]);
    }

    if ($action === 'create_position' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        $adminId = $authenticatedUserId;
        $adminStatement = $pdo->prepare(
            'SELECT p.role FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
        );
        $adminStatement->execute([$adminId]);
        if ($adminStatement->fetchColumn() !== 'Admin') {
            respond(403, ['ok' => false, 'message' => 'Only an admin can create positions.']);
        }

        $title = trim((string) ($requestData['title'] ?? ''));
        $department = trim((string) ($requestData['department'] ?? 'General'));
        $role = (string) ($requestData['role'] ?? 'SalesRep');
        if ($title === '' || mb_strlen($title) > 120 || $department === '' || mb_strlen($department) > 100
            || !in_array($role, ['Admin', 'Manager', 'SalesRep'], true)) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid title, department, and access role.']);
        }

        $statement = $pdo->prepare('INSERT INTO positions (title, role, department) VALUES (?, ?, ?)');
        try {
            $statement->execute([$title, $role, $department]);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                respond(409, ['ok' => false, 'message' => 'That position title already exists.']);
            }
            throw $error;
        }

        $position = [
            'positionId' => (int) $pdo->lastInsertId(),
            'title' => $title,
            'role' => $role,
            'department' => $department,
        ];
        respond(201, ['ok' => true, 'message' => 'Position added.', 'data' => ['position' => $position]]);
    }

    if ($action === 'create_user' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        $adminId = $authenticatedUserId;
        $adminStatement = $pdo->prepare(
            'SELECT p.role FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
        );
        $adminStatement->execute([$adminId]);
        if ($adminStatement->fetchColumn() !== 'Admin') {
            respond(403, ['ok' => false, 'message' => 'Only an admin can create team accounts.']);
        }

        $firstName = trim((string) ($requestData['firstName'] ?? ''));
        $lastName = trim((string) ($requestData['lastName'] ?? ''));
        $email = strtolower(trim((string) ($requestData['email'] ?? '')));
        $password = (string) ($requestData['password'] ?? '');
        $positionId = filter_var($requestData['positionId'] ?? null, FILTER_VALIDATE_INT);
        $age = filter_var($requestData['age'] ?? null, FILTER_VALIDATE_INT);
        $phone = trim((string) ($requestData['phone'] ?? ''));
        $address = trim((string) ($requestData['address'] ?? ''));
        $workHistory = trim((string) ($requestData['workHistory'] ?? ''));

        if ($firstName === '' || mb_strlen($firstName) > 80 || $lastName === '' || mb_strlen($lastName) > 80
            || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid name and email address.']);
        }
        if (!valid_password($password)) {
            respond(422, ['ok' => false, 'message' => 'Password must be 8 to 1024 characters and include uppercase, lowercase, a number, and a symbol.']);
        }
        if (!preg_match('/^\+?[\d\s\-()]+$/', $phone) || strlen(preg_replace('/\D/', '', $phone)) < 7
            || strlen(preg_replace('/\D/', '', $phone)) > 15) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid phone number with 7 to 15 digits.']);
        }
        if (mb_strlen($address) < 8 || mb_strlen($address) > 255) {
            respond(422, ['ok' => false, 'message' => 'Enter a complete address between 8 and 255 characters.']);
        }
        if ($positionId === false) {
            respond(422, ['ok' => false, 'message' => 'Choose a valid team position.']);
        }
        $managerId = validate_manager_assignment($pdo, (int) $positionId, $requestData['managerId'] ?? null);
        if ($age === false || $age < 16 || $age > 120) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid age between 16 and 120.']);
        }
        if (mb_strlen($workHistory) > 10000) {
            respond(422, ['ok' => false, 'message' => 'Work history must be 10000 characters or fewer.']);
        }

        $statement = $pdo->prepare(
            'INSERT INTO users (first_name, last_name, email, password_hash, position_id, manager_id, age, phone, address, work_history, bio)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        try {
            $statement->execute([
                $firstName,
                $lastName,
                $email,
                password_hash($password, PASSWORD_DEFAULT),
                $positionId,
                $managerId,
                $age,
                $phone,
                $address,
                $workHistory,
                '',
            ]);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                respond(409, ['ok' => false, 'message' => 'An account with that email already exists, or the selected position is unavailable.']);
            }
            throw $error;
        }

        respond(201, [
            'ok' => true,
            'message' => 'User added.',
            'data' => ['user' => user_by_id($pdo, (int) $pdo->lastInsertId())],
        ]);
    }

    if ($action === 'update_user' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        $adminId = $authenticatedUserId;
        $adminStatement = $pdo->prepare(
            'SELECT p.role FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
        );
        $adminStatement->execute([$adminId]);
        if ($adminStatement->fetchColumn() !== 'Admin') {
            respond(403, ['ok' => false, 'message' => 'Only an admin can update team accounts.']);
        }

        $userId = filter_var($requestData['userId'] ?? null, FILTER_VALIDATE_INT);
        $firstName = trim((string) ($requestData['firstName'] ?? ''));
        $lastName = trim((string) ($requestData['lastName'] ?? ''));
        $email = strtolower(trim((string) ($requestData['email'] ?? '')));
        $positionId = filter_var($requestData['positionId'] ?? null, FILTER_VALIDATE_INT);
        $age = filter_var($requestData['age'] ?? null, FILTER_VALIDATE_INT);
        $phone = trim((string) ($requestData['phone'] ?? ''));
        $address = trim((string) ($requestData['address'] ?? ''));
        $workHistory = trim((string) ($requestData['workHistory'] ?? ''));
        $newPassword = (string) ($requestData['password'] ?? '');
        if ($userId === false || $userId < 1 || $firstName === '' || mb_strlen($firstName) > 80
            || $lastName === '' || mb_strlen($lastName) > 80 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($email) > 254 || $positionId === false || $age === false || $age < 16 || $age > 120) {
            respond(422, ['ok' => false, 'message' => 'Enter valid user details and choose a position.']);
        }
        if (!preg_match('/^\+?[\d\s\-()]+$/', $phone) || strlen(preg_replace('/\D/', '', $phone)) < 7
            || strlen(preg_replace('/\D/', '', $phone)) > 15) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid phone number with 7 to 15 digits.']);
        }
        if (mb_strlen($address) < 8 || mb_strlen($address) > 255 || mb_strlen($workHistory) > 10000) {
            respond(422, ['ok' => false, 'message' => 'Enter a complete address and work history under 10000 characters.']);
        }
        if ($newPassword !== '' && !valid_password($newPassword)) {
            respond(422, ['ok' => false, 'message' => 'Password must be 8 to 1024 characters and include uppercase, lowercase, a number, and a symbol.']);
        }

        $positionStatement = $pdo->prepare('SELECT id FROM positions WHERE id = ?');
        $positionStatement->execute([$positionId]);
        if (!$positionStatement->fetchColumn()) {
            respond(422, ['ok' => false, 'message' => 'That position is not available in the database yet.']);
        }
        $managerId = validate_manager_assignment($pdo, (int) $positionId, $requestData['managerId'] ?? null);
        $roleStatement = $pdo->prepare(
            'SELECT p.role FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
        );
        $roleStatement->execute([$userId]);
        $currentRole = $roleStatement->fetchColumn();
        $roleStatement->execute([$positionId]);
        $newRole = $roleStatement->fetchColumn();
        if ($currentRole === 'Manager' && $newRole !== 'Manager') {
            $teamCount = $pdo->prepare('SELECT COUNT(*) FROM users WHERE manager_id = ?');
            $teamCount->execute([$userId]);
            if ((int) $teamCount->fetchColumn() > 0) {
                respond(409, ['ok' => false, 'message' => "Reassign this Manager's Sales Representatives before changing their role."]);
            }
        }

        try {
            if ($newPassword !== '') {
                $statement = $pdo->prepare(
                    'UPDATE users SET first_name = ?, last_name = ?, email = ?, position_id = ?, manager_id = ?, age = ?, phone = ?, address = ?, work_history = ?, password_hash = ? WHERE id = ?'
                );
                $statement->execute([$firstName, $lastName, $email, $positionId, $managerId, $age, $phone, $address, $workHistory, password_hash($newPassword, PASSWORD_DEFAULT), $userId]);
            } else {
                $statement = $pdo->prepare(
                    'UPDATE users SET first_name = ?, last_name = ?, email = ?, position_id = ?, manager_id = ?, age = ?, phone = ?, address = ?, work_history = ? WHERE id = ?'
                );
                $statement->execute([$firstName, $lastName, $email, $positionId, $managerId, $age, $phone, $address, $workHistory, $userId]);
            }
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                respond(409, ['ok' => false, 'message' => 'That email address is already in use.']);
            }
            throw $error;
        }
        if (user_by_id($pdo, $userId) === null) {
            respond(404, ['ok' => false, 'message' => 'User not found.']);
        }
        respond(200, ['ok' => true, 'message' => 'User information updated.', 'data' => ['user' => user_by_id($pdo, $userId)]]);
    }

    if ($action === 'delete_user' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        $adminId = $authenticatedUserId;
        $adminStatement = $pdo->prepare(
            'SELECT p.role FROM users u JOIN positions p ON p.id = u.position_id WHERE u.id = ?'
        );
        $adminStatement->execute([$adminId]);
        if ($adminStatement->fetchColumn() !== 'Admin') {
            respond(403, ['ok' => false, 'message' => 'Only an admin can remove team accounts.']);
        }

        $userId = filter_var($requestData['userId'] ?? null, FILTER_VALIDATE_INT);
        if ($userId === false || $userId < 1) {
            respond(422, ['ok' => false, 'message' => 'Choose a valid user account.']);
        }
        if ($userId === $adminId) {
            respond(409, ['ok' => false, 'message' => 'You cannot remove your own active account.']);
        }
        $recordCheck = $pdo->prepare(
            'SELECT (SELECT COUNT(*) FROM leads WHERE assigned_user_id = ?)
                  + (SELECT COUNT(*) FROM deals WHERE assigned_user_id = ?)'
        );
        $recordCheck->execute([$userId, $userId]);
        if ((int) $recordCheck->fetchColumn() > 0) {
            respond(409, ['ok' => false, 'message' => "Reassign or delete this user's CRM leads and deals before removing the account."]);
        }

        $statement = $pdo->prepare('DELETE FROM users WHERE id = ?');
        $statement->execute([$userId]);
        if ($statement->rowCount() === 0) {
            respond(404, ['ok' => false, 'message' => 'User not found.']);
        }
        respond(200, ['ok' => true, 'message' => 'User removed.']);
    }

    if ($action === 'update_profile' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        $userId = $authenticatedUserId;
        if ($userId < 1) {
            respond(401, ['ok' => false, 'message' => 'Sign in required.']);
        }

        $firstName = trim((string) ($requestData['firstName'] ?? ''));
        $lastName = trim((string) ($requestData['lastName'] ?? ''));
        $email = strtolower(trim((string) ($requestData['email'] ?? '')));
        $age = filter_var($requestData['age'] ?? null, FILTER_VALIDATE_INT);
        $phone = trim((string) ($requestData['phone'] ?? ''));
        $address = trim((string) ($requestData['address'] ?? ''));
        $workHistory = trim((string) ($requestData['workHistory'] ?? ''));
        $bio = trim((string) ($requestData['bio'] ?? ''));
        $newPassword = (string) ($requestData['newPassword'] ?? '');

        if ($firstName === '' || mb_strlen($firstName) > 80 || $lastName === '' || mb_strlen($lastName) > 80
            || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid name and email address.']);
        }
        if ($age !== false && ($age < 16 || $age > 120)) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid age between 16 and 120, or leave it blank.']);
        }
        if (!preg_match('/^\+?[\d\s\-()]+$/', $phone) || strlen(preg_replace('/\D/', '', $phone)) < 7
            || strlen(preg_replace('/\D/', '', $phone)) > 15) {
            respond(422, ['ok' => false, 'message' => 'Enter a valid phone number with 7 to 15 digits.']);
        }
        if (mb_strlen($address) < 8 || mb_strlen($address) > 255) {
            respond(422, ['ok' => false, 'message' => 'Enter a complete address between 8 and 255 characters.']);
        }
        if (mb_strlen($bio) > 2000) {
            respond(422, ['ok' => false, 'message' => 'Bio must be 2000 characters or fewer.']);
        }
        if (mb_strlen($workHistory) > 10000) {
            respond(422, ['ok' => false, 'message' => 'Work history must be 10000 characters or fewer.']);
        }
        if ($newPassword !== '' && !valid_password($newPassword)) {
            respond(422, ['ok' => false, 'message' => 'Password must be 8 to 1024 characters and include uppercase, lowercase, a number, and a symbol.']);
        }

        try {
            if ($newPassword !== '') {
                $statement = $pdo->prepare(
                    'UPDATE users SET first_name = ?, last_name = ?, email = ?, age = ?, phone = ?, address = ?, work_history = ?, bio = ?, password_hash = ? WHERE id = ?'
                );
                $statement->execute([$firstName, $lastName, $email, $age === false ? null : $age, $phone, $address, $workHistory, $bio, password_hash($newPassword, PASSWORD_DEFAULT), $userId]);
            } else {
                $statement = $pdo->prepare(
                    'UPDATE users SET first_name = ?, last_name = ?, email = ?, age = ?, phone = ?, address = ?, work_history = ?, bio = ? WHERE id = ?'
                );
                $statement->execute([$firstName, $lastName, $email, $age === false ? null : $age, $phone, $address, $workHistory, $bio, $userId]);
            }
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                respond(409, ['ok' => false, 'message' => 'That email address is already in use.']);
            }
            throw $error;
        }

        respond(200, ['ok' => true, 'message' => 'Profile saved.', 'data' => ['user' => user_by_id($pdo, $userId)]]);
    }

    if ($action === 'logout' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        require_csrf();
        if ((int) ($_SESSION['user_id'] ?? 0) !== $authenticatedUserId) {
            respond(401, ['ok' => false, 'message' => 'Sign in required.']);
        }
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $cookie = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $cookie['path'],
                'domain' => $cookie['domain'],
                'secure' => $cookie['secure'],
                'httponly' => $cookie['httponly'],
                'samesite' => 'Lax',
            ]);
        }
        session_destroy();
        respond(200, ['ok' => true, 'message' => 'Signed out.']);
    }

    respond(404, ['ok' => false, 'message' => 'Unknown API action.']);
} catch (PDOException $error) {
    error_log('Midnight CRM database error: ' . $error->getMessage());
    respond(500, ['ok' => false, 'message' => 'Database request failed. Check MySQL and api/config.php.']);
} catch (RuntimeException $error) {
    error_log('Midnight CRM authentication configuration error: ' . $error->getMessage());
    respond(500, ['ok' => false, 'message' => 'Authentication is not configured. Set CRM_JWT_SECRET to a random value of at least 32 characters.']);
}

function valid_password(string $password): bool
{
    return strlen($password) >= 8
        && strlen($password) <= 1024
        && preg_match('/[A-Z]/', $password) === 1
        && preg_match('/[a-z]/', $password) === 1
        && preg_match('/[0-9]/', $password) === 1
        && preg_match('/[^A-Za-z0-9]/', $password) === 1;
}
