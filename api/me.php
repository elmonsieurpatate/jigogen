<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

respond(200, ['email' => requireUser()['email']]);
