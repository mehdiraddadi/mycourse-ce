<?php
// Limite d'utilisation de l'IA pendant l'essai gratuit (chaque création est payée par la clé API du site).
// On compte par compte parent, dans une table à part : supprimer un examen ou un enfant ne remet rien à zéro.
// Un compte « sans limite » est compté aussi (visible dans l'admin), mais jamais bloqué.
declare(strict_types=1);

const DEFAULT_TRIAL_EXAMS = 5;   // examens par jour (réglable dans l'admin)
const DEFAULT_TRIAL_WEEKS = 2;   // semaines ou leçons à partir de fiches, pour tout l'essai (réglable aussi)
const MAX_FAILED_AI = 10;        // créations ratées par jour : elles ne comptent pas, mais coûtent quand même

function ensure_usage_table(PDO $db): void
{
    if ($db->query("SHOW TABLES LIKE 'pe_ai_usage'")->fetch()) return;
    $db->exec("CREATE TABLE IF NOT EXISTS pe_ai_usage (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        parent_id INT UNSIGNED NOT NULL,
        kind ENUM('exam','week','failed') NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (parent_id, kind, created_at),
        FOREIGN KEY (parent_id) REFERENCES pe_parents(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

function trial_exams(PDO $db): int
{
    $v = setting($db, 'trial_exams');
    return $v === null ? DEFAULT_TRIAL_EXAMS : max(0, (int) $v);
}

function trial_weeks(PDO $db): int
{
    $v = setting($db, 'trial_weeks');
    return $v === null ? DEFAULT_TRIAL_WEEKS : max(0, (int) $v);
}

/** Examens et échecs du jour, semaines depuis le début de l'essai, pour chaque parent demandé (tous si null). */
function ai_usage(PDO $db, ?int $parentId = null): array
{
    $q = $db->prepare("SELECT parent_id,
            SUM(kind = 'exam' AND created_at >= CURDATE()) AS exams,
            SUM(kind = 'week') AS weeks,
            SUM(kind = 'failed' AND created_at >= CURDATE()) AS failed
        FROM pe_ai_usage " . ($parentId === null ? '' : 'WHERE parent_id = ? ') . "GROUP BY parent_id");
    $q->execute($parentId === null ? [] : [$parentId]);
    $out = [];
    foreach ($q->fetchAll() as $r) {
        $out[(int) $r['parent_id']] = ['exams' => (int) $r['exams'], 'weeks' => (int) $r['weeks'], 'failed' => (int) $r['failed']];
    }
    return $out;
}

const NO_USAGE = ['exams' => 0, 'weeks' => 0, 'failed' => 0];

/** Ce qu'il reste à un parent en essai ; null pour un compte sans limite. */
function public_quota(PDO $db, int $parentId, array $access): ?array
{
    if ($access['unlimited']) return null;
    $used = ai_usage($db, $parentId)[$parentId] ?? NO_USAGE;
    $exams = trial_exams($db);
    $weeks = trial_weeks($db);
    return ['exams' => $exams, 'examsLeft' => max(0, $exams - $used['exams']), 'weeks' => $weeks, 'weeksLeft' => max(0, $weeks - $used['weeks'])];
}

/** Pourquoi ce parent ne peut pas créer ces contenus (null s'il le peut). */
function ai_blocked(PDO $db, int $parentId, array $kinds, bool $forChild): ?string
{
    if (parent_access($db, $parentId)['unlimited']) return null;
    $used = ai_usage($db, $parentId)[$parentId] ?? NO_USAGE;
    if (in_array('week', $kinds, true) && $used['weeks'] >= ($max = trial_weeks($db))) {
        return "L’essai gratuit permet de préparer $max semaine" . ($max > 1 ? 's' : '') . ' ou série' . ($max > 1 ? 's' : '')
            . ' de leçons : la limite est atteinte. Contacte-nous pour continuer.';
    }
    if (in_array('exam', $kinds, true) && $used['exams'] >= ($max = trial_exams($db))) {
        return $forChild
            ? 'Tu as fait tous les nouveaux examens d’aujourd’hui, bravo ! Reviens demain. En attendant, tu peux relire les cours.'
            : "L’essai gratuit permet de préparer $max examen" . ($max > 1 ? 's' : '') . ' par jour, tous enfants compris : la limite est atteinte. Réessaie demain.';
    }
    if ($used['failed'] >= MAX_FAILED_AI) return $forChild ? 'Piou est fatigué pour aujourd’hui. Reviens demain !' : 'Trop de préparations ont échoué aujourd’hui. Réessaie demain.';
    return null;
}

/**
 * Réserve des créations avant d'appeler l'IA, ou répond 429 si la limite est atteinte.
 * Tant que ai_keep() n'a pas été appelé, la fin du script rend la réservation (échec de l'IA, erreur…).
 */
function ai_reserve(PDO $db, array $parentIds, array $kinds, bool $forChild = false): void
{
    $reason = null;
    foreach ($parentIds as $parentId) {
        // Une seule réservation à la fois par compte : deux demandes en même temps ne passent pas toutes les deux.
        $lock = $db->quote('pe_ai_' . $parentId);
        $db->query("SELECT GET_LOCK($lock, 10)")->fetch();
        $blocked = ai_blocked($db, $parentId, $kinds, $forChild);
        $ids = [];
        if ($blocked === null) {
            $insert = $db->prepare("INSERT INTO pe_ai_usage (parent_id, kind) VALUES (?, ?)");
            foreach ($kinds as $kind) {
                $insert->execute([$parentId, $kind]);
                $ids[] = (int) $db->lastInsertId();
            }
        }
        $db->query("SELECT RELEASE_LOCK($lock)")->fetch();
        if ($ids) {
            $GLOBALS['ai_reserved'] = $ids;
            register_shutdown_function('ai_release', $db);
            return;
        }
        $reason ??= $blocked;
    }
    fail(429, $reason ?? 'Création impossible.');
}

/** Pour une demande de l'enfant : le compte d'un de ses parents, d'abord un compte sans limite. */
function ai_reserve_child(PDO $db, int $childId, array $kinds): void
{
    $q = $db->prepare("SELECT p.id FROM pe_parent_children pc JOIN pe_parents p ON p.id = pc.parent_id
        WHERE pc.child_id = ? AND (p.access_until IS NULL OR p.access_until > NOW()) ORDER BY p.access_until IS NULL DESC, p.id");
    $q->execute([$childId]);
    ai_reserve($db, array_map('intval', $q->fetchAll(PDO::FETCH_COLUMN)), $kinds, true);
}

/** Le contenu est créé et enregistré : la réservation est définitive. */
function ai_keep(): void
{
    $GLOBALS['ai_reserved'] = [];
}

function ai_release(PDO $db): void
{
    $ids = $GLOBALS['ai_reserved'] ?? [];
    if (!$ids) return;
    $GLOBALS['ai_reserved'] = [];
    try {
        $db->prepare("UPDATE pe_ai_usage SET kind = 'failed' WHERE id = ?")->execute([array_shift($ids)]);
        foreach ($ids as $id) $db->prepare("DELETE FROM pe_ai_usage WHERE id = ?")->execute([$id]);
    } catch (Throwable $e) {
        error_log('[premier-envol] quota non rendu : ' . $e->getMessage());
    }
}
