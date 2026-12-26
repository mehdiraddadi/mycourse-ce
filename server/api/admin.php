<?php
// Espace admin (#/admin) : comptes parents, liens parents ↔ enfants, inscriptions, durée d'essai et accès.
// Connexion avec le mot de passe admin de la configuration (ADMIN_PASSWORD dans Docker).
declare(strict_types=1);

function require_admin(?array $session): void
{
    if (!$session) fail(401, 'Session admin expirée. Reconnecte-toi.');
    if ($session['role'] !== 'admin') fail(403, 'Action non autorisée.');
}

function admin_parent(PDO $db, mixed $parentId): array
{
    $q = $db->prepare("SELECT * FROM pe_parents WHERE id = ?");
    $q->execute([(int) $parentId]);
    return $q->fetch() ?: fail(404, 'Parent introuvable.');
}

function admin_child(PDO $db, mixed $childId): array
{
    $q = $db->prepare("SELECT * FROM pe_children WHERE id = ?");
    $q->execute([(int) $childId]);
    return $q->fetch() ?: fail(404, 'Enfant introuvable.');
}

function email_taken(PDO $db, string $email, int $exceptId = 0): bool
{
    $q = $db->prepare("SELECT 1 FROM pe_parents WHERE email = ? AND id <> ?");
    $q->execute([$email, $exceptId]);
    return (bool) $q->fetch();
}

// Le parent principal d'un enfant (pe_children.parent_id) doit rester un de ses parents liés :
// sinon la suppression de ce compte effacerait l'enfant de l'autre parent.
function move_main_parent(PDO $db, int $childId, int $leavingParentId): bool
{
    $q = $db->prepare("SELECT parent_id FROM pe_parent_children WHERE child_id = ? AND parent_id <> ? ORDER BY parent_id LIMIT 1");
    $q->execute([$childId, $leavingParentId]);
    $other = $q->fetchColumn();
    if ($other === false) return false;
    $db->prepare("UPDATE pe_children SET parent_id = ? WHERE id = ? AND parent_id = ?")
        ->execute([(int) $other, $childId, $leavingParentId]);
    return true;
}

function admin_overview(PDO $db): array
{
    $links = $db->query("SELECT parent_id, child_id FROM pe_parent_children")->fetchAll();
    $childrenOf = [];
    $parentsOf = [];
    foreach ($links as $l) {
        $childrenOf[(int) $l['parent_id']][] = (int) $l['child_id'];
        $parentsOf[(int) $l['child_id']][] = (int) $l['parent_id'];
    }
    $usage = ai_usage($db);
    return [
        'signupOpen' => signup_open($db),
        'trialDays' => trial_days($db),
        'trialExams' => trial_exams($db),
        'trialWeeks' => trial_weeks($db),
        'parents' => array_map(fn ($p) => [
            'id' => (int) $p['id'],
            'email' => $p['email'],
            'createdAt' => $p['created_at'],
            'access' => public_access($p),
            'usage' => $usage[(int) $p['id']] ?? NO_USAGE,
            'childIds' => $childrenOf[(int) $p['id']] ?? [],
        ], $db->query("SELECT id, email, created_at, " . ACCESS_COLUMNS . " FROM pe_parents ORDER BY email")->fetchAll()),
        'children' => array_map(fn ($c) => [
            'id' => (int) $c['id'],
            'firstName' => $c['first_name'],
            'username' => $c['username'],
            'parentIds' => $parentsOf[(int) $c['id']] ?? [],
        ], $db->query("SELECT id, first_name, username FROM pe_children ORDER BY first_name, id")->fetchAll()),
    ];
}

function handle_admin(PDO $db, ?array $session, string $action, array $body): void
{
    switch ($action) {
        case 'admin_login': {
            check_rate_limit($db);
            $expected = (string) (config()['admin_password'] ?? '');
            if ($expected === '') fail(403, 'Espace admin désactivé : définis ADMIN_PASSWORD dans la configuration du serveur.');
            $password = str_param($body, 'password', 200);
            if (!hash_equals($expected, $password)) {
                record_failed_login($db);
                fail(401, 'Mot de passe admin incorrect.');
            }
            respond(['token' => create_session($db, 'admin', 0)]);
        }

        case 'admin_overview':
            require_admin($session);
            respond(admin_overview($db));

        case 'admin_settings': {
            require_admin($session);
            if (!array_intersect_key($body, array_flip(['signupOpen', 'trialDays', 'trialExams', 'trialWeeks']))) fail(400, 'Réglage invalide.');
            if (array_key_exists('signupOpen', $body)) set_setting($db, 'signup_open', $body['signupOpen'] ? '1' : '0');
            if (array_key_exists('trialDays', $body)) {
                $days = $body['trialDays'];
                if (!is_int($days) || $days < 1 || $days > 365) fail(400, 'Durée d’essai invalide : entre 1 et 365 jours.');
                set_setting($db, 'trial_days', (string) $days);
            }
            $limits = array_intersect_key(['trialExams' => 'trial_exams', 'trialWeeks' => 'trial_weeks'], $body);
            foreach ($limits as $key => $name) {
                if (!is_int($body[$key]) || $body[$key] < 0 || $body[$key] > 100) fail(400, 'Limite invalide : entre 0 et 100.');
            }
            foreach ($limits as $key => $name) set_setting($db, $name, (string) $body[$key]);
            respond(admin_overview($db));
        }

        case 'admin_parent_access': {
            // « Sans limite », « +7 jours » ou « Remettre l'essai » sur un compte parent.
            require_admin($session);
            $parent = admin_parent($db, $body['parentId'] ?? 0);
            $id = (int) $parent['id'];
            switch ($body['mode'] ?? '') {
                case 'unlimited':
                    $db->prepare("UPDATE pe_parents SET access_until = NULL WHERE id = ?")->execute([$id]);
                    break;
                case 'extend':
                    // À partir de la fin actuelle si elle est à venir, sinon à partir de maintenant.
                    $db->prepare("UPDATE pe_parents SET access_until = GREATEST(COALESCE(access_until, NOW()), NOW()) + INTERVAL 7 DAY WHERE id = ?")
                        ->execute([$id]);
                    break;
                case 'trial':
                    $db->prepare("UPDATE pe_parents SET access_until = NOW() + INTERVAL ? DAY WHERE id = ?")->execute([trial_days($db), $id]);
                    // Un essai remis à zéro repart avec toutes ses semaines et tous ses examens.
                    $db->prepare("DELETE FROM pe_ai_usage WHERE parent_id = ?")->execute([$id]);
                    break;
                case 'end':
                    $db->prepare("UPDATE pe_parents SET access_until = NOW() WHERE id = ?")->execute([$id]);
                    break;
                default:
                    fail(400, 'Réglage d’accès invalide.');
            }
            respond(admin_overview($db));
        }

        case 'admin_parent_create': {
            require_admin($session);
            $email = valid_parent_email(str_param($body, 'email', 190));
            $password = str_param($body, 'password', 200);
            valid_parent_password($password);
            if (email_taken($db, $email)) fail(409, 'Un compte existe déjà avec cette adresse.');
            insert_parent($db, $email, $password);
            respond(admin_overview($db));
        }

        case 'admin_parent_update': {
            require_admin($session);
            $parent = admin_parent($db, $body['parentId'] ?? 0);
            $id = (int) $parent['id'];
            $email = str_param($body, 'email', 190);
            $password = str_param($body, 'password', 200);
            if ($email !== '') {
                $email = valid_parent_email($email);
                if (email_taken($db, $email, $id)) fail(409, 'Un autre compte utilise déjà cette adresse.');
                $db->prepare("UPDATE pe_parents SET email = ? WHERE id = ?")->execute([$email, $id]);
            }
            if ($password !== '') {
                valid_parent_password($password);
                $db->prepare("UPDATE pe_parents SET password_hash = ? WHERE id = ?")
                    ->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
                // Nouveau mot de passe : les appareils déjà connectés doivent se reconnecter.
                $db->prepare("DELETE FROM pe_sessions WHERE role = 'parent' AND user_id = ?")->execute([$id]);
            }
            respond(admin_overview($db));
        }

        case 'admin_parent_delete': {
            require_admin($session);
            $parent = admin_parent($db, $body['parentId'] ?? 0);
            $id = (int) $parent['id'];
            $db->beginTransaction();
            // Les enfants partagés passent à l'autre parent ; les autres sont supprimés avec le compte.
            $q = $db->prepare("SELECT id FROM pe_children WHERE parent_id = ?");
            $q->execute([$id]);
            foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $childId) {
                if (!move_main_parent($db, (int) $childId, $id)) {
                    $db->prepare("DELETE FROM pe_sessions WHERE role = 'child' AND user_id = ?")->execute([(int) $childId]);
                }
            }
            $db->prepare("DELETE FROM pe_sessions WHERE role = 'parent' AND user_id = ?")->execute([$id]);
            $db->prepare("DELETE FROM pe_parents WHERE id = ?")->execute([$id]);
            $db->commit();
            respond(admin_overview($db));
        }

        case 'admin_link': {
            require_admin($session);
            $parent = admin_parent($db, $body['parentId'] ?? 0);
            $child = admin_child($db, $body['childId'] ?? 0);
            $q = $db->prepare("SELECT COUNT(*) FROM pe_parent_children WHERE parent_id = ?");
            $q->execute([$parent['id']]);
            if ((int) $q->fetchColumn() >= MAX_CHILDREN) fail(400, 'Ce parent a déjà le nombre maximum d’enfants.');
            $db->prepare("INSERT IGNORE INTO pe_parent_children (parent_id, child_id) VALUES (?, ?)")
                ->execute([$parent['id'], $child['id']]);
            respond(admin_overview($db));
        }

        case 'admin_unlink': {
            require_admin($session);
            $parent = admin_parent($db, $body['parentId'] ?? 0);
            $child = admin_child($db, $body['childId'] ?? 0);
            $parentId = (int) $parent['id'];
            $childId = (int) $child['id'];
            if (!parent_has_child($db, $parentId, $childId)) respond(admin_overview($db));
            $db->beginTransaction();
            if ((int) $child['parent_id'] === $parentId && !move_main_parent($db, $childId, $parentId)) {
                $db->rollBack();
                fail(400, 'C’est le seul parent de cet enfant : associe d’abord un autre parent.');
            }
            $db->prepare("DELETE FROM pe_parent_children WHERE parent_id = ? AND child_id = ?")->execute([$parentId, $childId]);
            $db->commit();
            respond(admin_overview($db));
        }

        // Le programme : voir programme_admin.php.
        case 'admin_programme':
        case 'admin_programme_save':
        case 'admin_programme_hide':
        case 'admin_programme_move':
        case 'admin_programme_restore':
        case 'admin_programme_order':
        case 'admin_course_redo':
            require_admin($session);
            handle_admin_programme($db, $action, $body);

        default:
            fail(400, 'Action inconnue.');
    }
}
