<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

$email = requireUser()['email'];
respond(200, ['email' => $email, 'admin' => isAdmin($email)]);
