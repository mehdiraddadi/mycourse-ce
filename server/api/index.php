<?php
// API de Piou : une seule adresse, l'action est dans le corps JSON.
declare(strict_types=1);
require __DIR__ . '/../vendor/autoload.php';
require __DIR__ . '/lib.php';
require __DIR__ . '/mail.php';
require __DIR__ . '/quota.php';
require __DIR__ . '/generate.php';
require __DIR__ . '/catalogue.php';
require __DIR__ . '/themes.php';
require __DIR__ . '/admin.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'Méthode non autorisée.');
$body = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($body)) fail(400, 'Requête invalide.');

try {
    $db = db();
    ensure_schema($db);
    $session = current_session($db, $body);
    require_access($db, $session, (string) ($body['action'] ?? ''));

    switch ($body['action'] ?? '') {
        // ----- Parent -----
        case 'parent_signup': {
            if (!signup_open($db)) fail(403, 'Les inscriptions sont fermées.');
            check_rate_limit($db);
            $email = valid_parent_email(str_param($body, 'email', 190));
            $password = str_param($body, 'password', 200);
            valid_parent_password($password);
            $q = $db->prepare("SELECT 1 FROM pe_parents WHERE email = ?");
            $q->execute([$email]);
            if ($q->fetch()) fail(409, 'Un compte existe déjà avec cette adresse.');
            $id = insert_parent($db, $email, $password);
            respond(['token' => create_session($db, 'parent', $id)]);
        }

        case 'signup_status':
            respond(['signupOpen' => signup_open($db)]);

        case 'parent_login': {
            check_rate_limit($db);
            $email = strtolower(str_param($body, 'email', 190));
            $password = str_param($body, 'password', 200);
            $q = $db->prepare("SELECT id, password_hash FROM pe_parents WHERE email = ?");
            $q->execute([$email]);
            $parent = $q->fetch();
            if (!$parent || !password_verify($password, $parent['password_hash'])) {
                record_failed_login($db);
                fail(401, 'E-mail ou mot de passe incorrect.');
            }
            respond(['token' => create_session($db, 'parent', (int) $parent['id'])]);
        }

        // Mot de passe oublié : un code à 6 chiffres est envoyé par e-mail, puis échangé contre un nouveau mot de passe.
        case 'password_forgot': {
            check_rate_limit($db);
            $email = valid_parent_email(str_param($body, 'email', 190));
            if (!mail_ready()) fail(503, 'L’envoi d’e-mails n’est pas encore configuré. Contactez-nous pour changer votre mot de passe.');
            $q = $db->prepare("SELECT id FROM pe_parents WHERE email = ?");
            $q->execute([$email]);
            $parentId = (int) $q->fetchColumn();
            // Même réponse si l'adresse est inconnue, pour ne pas révéler qui a un compte.
            if ($parentId && !send_reset_code($db, $parentId, $email)) {
                fail(502, 'L’e-mail n’a pas pu être envoyé. Réessaie dans un moment.');
            }
            respond(['ok' => true]);
        }

        case 'password_reset': {
            check_rate_limit($db);
            $email = valid_parent_email(str_param($body, 'email', 190));
            $code = str_param($body, 'code', 20);
            $password = str_param($body, 'password', 200);
            valid_parent_password($password);
            $q = $db->prepare("SELECT id FROM pe_parents WHERE email = ?");
            $q->execute([$email]);
            $parentId = (int) $q->fetchColumn();
            if (!$parentId || !use_reset_code($db, $parentId, $code)) {
                record_failed_login($db);
                fail(400, 'Code incorrect ou expiré. Vérifie-le ou demande un nouveau code.');
            }
            $db->prepare("UPDATE pe_parents SET password_hash = ? WHERE id = ?")
                ->execute([password_hash($password, PASSWORD_DEFAULT), $parentId]);
            // Les autres appareils du parent doivent se reconnecter avec le nouveau mot de passe.
            $db->prepare("DELETE FROM pe_sessions WHERE role = 'parent' AND user_id = ?")->execute([$parentId]);
            respond(['token' => create_session($db, 'parent', $parentId)]);
        }

        // ----- Enfant -----
        case 'child_login': {
            check_rate_limit($db);
            $username = strtolower(str_param($body, 'username', 40));
            $password = str_param($body, 'password', 200);
            $q = $db->prepare("SELECT id, password_hash FROM pe_children WHERE username = ?");
            $q->execute([$username]);
            $child = $q->fetch();
            if (!$child || !password_verify($password, $child['password_hash'])) {
                record_failed_login($db);
                fail(401, 'Identifiant ou mot de passe incorrect.');
            }
            respond(['token' => create_session($db, 'child', (int) $child['id'])]);
        }

        case 'logout': {
            if ($session) {
                $db->prepare("DELETE FROM pe_sessions WHERE token_hash = ?")->execute([hash('sha256', (string) $body['token'])]);
            }
            respond(['ok' => true]);
        }

        case 'me': {
            if (!$session) fail(401, 'Tu n’es plus connecté. Reconnecte-toi.');
            $id = (int) $session['user_id'];
            if ($session['role'] === 'admin') respond(['role' => 'admin']);
            if ($session['role'] === 'child') {
                $q = $db->prepare("SELECT * FROM pe_children WHERE id = ?");
                $q->execute([$id]);
                $child = $q->fetch() ?: fail(401, 'Ce compte n’existe plus.');
                // Toutes les semaines (la plus récente d'abord) : l'enfant peut revoir les précédentes.
                respond(['role' => 'child', 'child' => public_child($child, true), 'week' => current_week($db, $id), 'weeks' => child_weeks($db, $id)]);
            }
            $q = $db->prepare("SELECT email, " . ACCESS_COLUMNS . " FROM pe_parents WHERE id = ?");
            $q->execute([$id]);
            $parent = $q->fetch() ?: fail(401, 'Ce compte n’existe plus.');
            $access = public_access($parent);
            if ($access['expired']) respond(['role' => 'parent', 'parent' => ['email' => $parent['email']], 'access' => $access, 'children' => []]);
            $q = $db->prepare("SELECT c.* FROM pe_children c JOIN pe_parent_children pc ON pc.child_id = c.id WHERE pc.parent_id = ? ORDER BY c.id");
            $q->execute([$id]);
            respond([
                'role' => 'parent',
                'parent' => ['email' => $parent['email']],
                'access' => $access,
                'quota' => public_quota($db, $id, $access),
                'children' => array_map(fn ($c) => public_child($c, true) + [
                    'weeks' => child_weeks($db, (int) $c['id']),
                    'themes' => child_themes($db, (int) $c['id'], true),
                ], $q->fetchAll()),
                'aiReady' => (config()['anthropic_api_key'] ?? '') !== '',
            ]);
        }

        // ----- Gestion des enfants (parent) -----
        case 'child_create': {
            $parentId = require_role($session, 'parent');
            $firstName = str_param($body, 'firstName', 60);
            $password = str_param($body, 'password', 200);
            $level = valid_level($body['level'] ?? 'ce1');
            if ($firstName === '') fail(400, 'Écris le prénom de ton enfant.');
            valid_child_password($password);
            $q = $db->prepare("SELECT COUNT(*) FROM pe_parent_children WHERE parent_id = ?");
            $q->execute([$parentId]);
            if ((int) $q->fetchColumn() >= MAX_CHILDREN) fail(400, 'Nombre maximum d’enfants atteint.');
            $username = make_username($db, $firstName);
            $db->prepare("INSERT INTO pe_children (parent_id, first_name, level, username, password_hash) VALUES (?, ?, ?, ?, ?)")
                ->execute([$parentId, $firstName, $level, $username, password_hash($password, PASSWORD_DEFAULT)]);
            $db->prepare("INSERT INTO pe_parent_children (parent_id, child_id) VALUES (?, ?)")
                ->execute([$parentId, (int) $db->lastInsertId()]);
            respond(['username' => $username]);
        }

        case 'child_password': {
            $parentId = require_role($session, 'parent');
            $child = child_of_parent($db, $parentId, $body['childId'] ?? 0);
            $password = str_param($body, 'password', 200);
            valid_child_password($password);
            $db->prepare("UPDATE pe_children SET password_hash = ? WHERE id = ?")
                ->execute([password_hash($password, PASSWORD_DEFAULT), $child['id']]);
            respond(['ok' => true]);
        }

        case 'child_level': {
            // Grande section, CP, CE1, CE2, CM1 ou CM2 : change le programme et les écrans de l'enfant (sa progression est gardée).
            $parentId = require_role($session, 'parent');
            $child = child_of_parent($db, $parentId, $body['childId'] ?? 0);
            $db->prepare("UPDATE pe_children SET level = ? WHERE id = ?")
                ->execute([valid_level($body['level'] ?? null), $child['id']]);
            respond(['ok' => true]);
        }

        case 'child_settings': {
            $parentId = require_role($session, 'parent');
            $child = child_of_parent($db, $parentId, $body['childId'] ?? 0);
            $settings = $body['settings'] ?? null;
            if (!is_array($settings)) fail(400, 'Réglages invalides.');
            $clean = [];
            foreach (['autoRead', 'slowVoice'] as $key) {
                if (array_key_exists($key, $settings)) $clean[$key] = (bool) $settings[$key];
            }
            // CP : les sons appris en classe (voir src/cp/sons.js). Absents de la demande : on garde ceux d'avant.
            $sounds = $settings['cpSounds'] ?? json_decode($child['settings'] ?? 'null', true)['cpSounds'] ?? null;
            if ($sounds !== null) {
                if (!is_array($sounds) || count($sounds) > 80) fail(400, 'Réglages invalides.');
                foreach ($sounds as $id) {
                    if (!is_string($id) || !preg_match('/^[a-zéè-]{1,12}$/u', $id)) fail(400, 'Réglages invalides.');
                }
                $clean['cpSounds'] = array_values(array_unique($sounds));
            }
            // Grande section : les nombres de 11 à 20 choisis par le parent (liste vide : Piou choisit). Même règle.
            $numbers = $settings['gsNumbers'] ?? json_decode($child['settings'] ?? 'null', true)['gsNumbers'] ?? null;
            if ($numbers !== null) {
                if (!is_array($numbers) || count($numbers) > 10) fail(400, 'Réglages invalides.');
                foreach ($numbers as $n) {
                    if (!is_int($n) || $n < 11 || $n > 20) fail(400, 'Réglages invalides.');
                }
                $clean['gsNumbers'] = array_values(array_unique($numbers));
            }
            $db->prepare("UPDATE pe_children SET settings = ? WHERE id = ?")
                ->execute([json_encode($clean, JSON_UNESCAPED_UNICODE), $child['id']]);
            respond(['ok' => true]);
        }

        case 'child_reset': {
            $parentId = require_role($session, 'parent');
            $child = child_of_parent($db, $parentId, $body['childId'] ?? 0);
            // La date permet à la tablette de savoir que la version du serveur est la plus récente.
            $db->prepare("UPDATE pe_children SET progress = NULL, progress_updated_at = ? WHERE id = ?")
                ->execute([(int) round(microtime(true) * 1000), $child['id']]);
            respond(['ok' => true]);
        }

        case 'child_delete': {
            $parentId = require_role($session, 'parent');
            $child = child_of_parent($db, $parentId, $body['childId'] ?? 0);
            $db->prepare("DELETE FROM pe_sessions WHERE role = 'child' AND user_id = ?")->execute([$child['id']]);
            $db->prepare("DELETE FROM pe_children WHERE id = ?")->execute([$child['id']]);
            respond(['ok' => true]);
        }

        // ----- Semaines (parent) -----
        case 'week_create': {
            $parentId = require_role($session, 'parent');
            $child = child_of_parent($db, $parentId, $body['childId'] ?? 0);
            $date = valid_date($body['evaluationDate'] ?? null);
            $notes = str_param($body, 'notes', 1000);
            $clean = clean_photos($body['photos'] ?? null);
            ai_reserve($db, [$parentId], ['week']);
            set_time_limit(900);
            $week = generate_week($clean, date_label($date), $notes, '', course_class($child['level'] ?? null));
            $db->prepare("INSERT INTO pe_weeks (child_id, evaluation_date, data) VALUES (?, ?, ?)")
                ->execute([$child['id'], $date, json_encode($week, JSON_UNESCAPED_UNICODE)]);
            $weekId = (int) $db->lastInsertId();
            ai_keep();
            $q = $db->prepare("SELECT * FROM pe_weeks WHERE id = ?");
            $q->execute([$weekId]);
            respond(['week' => public_week($q->fetch())]);
        }

        case 'week_save': {
            // Le parent a relu la semaine : il a pu retirer des questions ou changer la date.
            $parentId = require_role($session, 'parent');
            $week = week_of_parent($db, $parentId, $body['weekId'] ?? 0);
            $date = valid_date($body['evaluationDate'] ?? null);
            $data = $body['data'] ?? null;
            if (!is_array($data)) fail(400, 'Semaine invalide.');
            $clean = clean_week($data);
            $db->prepare("UPDATE pe_weeks SET evaluation_date = ?, data = ? WHERE id = ?")
                ->execute([$date, json_encode($clean, JSON_UNESCAPED_UNICODE), $week['id']]);
            respond(['ok' => true]);
        }

        case 'week_delete': {
            $parentId = require_role($session, 'parent');
            $week = week_of_parent($db, $parentId, $body['weekId'] ?? 0);
            $db->prepare("DELETE FROM pe_weeks WHERE id = ?")->execute([$week['id']]);
            respond(['ok' => true]);
        }

        // ----- Progression (enfant) -----
        case 'progress_save': {
            $childId = require_role($session, 'child');
            $progress = $body['progress'] ?? null;
            $baseVersion = (int) ($body['baseVersion'] ?? 0);
            if (!is_array($progress)) fail(400, 'Progression invalide.');
            $json = json_encode($progress, JSON_UNESCAPED_UNICODE);
            if (strlen($json) > MAX_PROGRESS_BYTES) fail(413, 'Progression trop volumineuse.');
            // La tablette n'enregistre que si elle partait de la dernière version du serveur.
            // Sinon (remise à zéro par le parent, autre appareil), elle reçoit la version du serveur.
            $version = max((int) round(microtime(true) * 1000), $baseVersion + 1);
            $q = $db->prepare("UPDATE pe_children SET progress = ?, progress_updated_at = ?
                WHERE id = ? AND COALESCE(progress_updated_at, 0) = ?");
            $q->execute([$json, $version, $childId, $baseVersion]);
            if ($q->rowCount() === 1) respond(['version' => $version]);
            $q = $db->prepare("SELECT * FROM pe_children WHERE id = ?");
            $q->execute([$childId]);
            $child = public_child($q->fetch(), true);
            respond(['conflict' => true, 'version' => $child['progressUpdatedAt'] ?? 0, 'progress' => $child['progress']]);
        }

        // ----- Programme (CE1, CE2, CM1, CM2) : matières, cours, examens -----
        case 'home':
        case 'module_get':
        case 'course_get':
        case 'exam_create':
        case 'exam_get':
        case 'exam_submit':
            handle_catalogue($db, $session, $body['action'], $body);

        // ----- Évaluations sur un thème (texte libre ou photos) -----
        case 'theme_create':
        case 'theme_get':
        case 'theme_delete':
        case 'theme_exam_create':
        case 'exam_publish':
        case 'exam_regenerate':
        case 'exam_delete':
            handle_themes($db, $session, $body['action'], $body);

        default:
            if (str_starts_with((string) ($body['action'] ?? ''), 'admin_')) handle_admin($db, $session, $body['action'], $body);
            fail(400, 'Action inconnue.');
    }
} catch (Throwable $e) {
    error_log('[premier-envol] ' . $e->getMessage());
    fail(500, 'Le serveur ne répond pas correctement. Réessaie dans un moment.');
}
