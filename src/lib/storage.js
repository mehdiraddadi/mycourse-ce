// Progression d'un enfant. Elle est enregistrée sur le serveur ; une copie reste sur la
// tablette pour continuer sans internet (elle est envoyée au retour de la connexion).
import { isUpper } from './classes.js';

export const DEFAULT_SETTINGS = { autoRead: true, slowVoice: false };

// Au CM, l'enfant lit seul : pas de lecture automatique tant que le parent ne l'a pas demandée.
export const settingsOf = (child) => ({ ...DEFAULT_SETTINGS, autoRead: !isUpper(child.level), ...child.settings });

// La progression est rangée par semaine : { weeks: { [weekId]: { sessions, skills, missed, lessonsSeen } } }
const EMPTY_WEEK = { sessions: {}, skills: {}, missed: {}, lessonsSeen: {} };

export function normalizeProgress(saved) {
  if (!saved) return { weeks: {} };
  // Ancien format (une seule semaine, avant les semaines créées par l'IA).
  if (!saved.weeks) return { weeks: saved.sessions ? { exemple: saved } : {} };
  return saved;
}

export function weekProgress(progress, weekId) {
  return { ...structuredClone(EMPTY_WEEK), ...(progress.weeks[weekId] ?? {}) };
}

export function withWeekProgress(progress, weekId, fn) {
  return { ...progress, weeks: { ...progress.weeks, [weekId]: fn(weekProgress(progress, weekId)) } };
}

// Copie locale : { progress, version (du serveur), dirty (pas encore envoyée) }
const cacheKey = (childId) => `premier-envol-child-${childId}`;

export function loadLocal(childId) {
  try {
    const raw = localStorage.getItem(cacheKey(childId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocal(childId, entry) {
  try {
    localStorage.setItem(cacheKey(childId), JSON.stringify(entry));
  } catch {
    // Stockage indisponible (navigation privée) : l'appli marche quand même.
  }
}

export function starsFor(ok, total) {
  const rate = total ? ok / total : 0;
  if (rate >= 0.9) return 3;
  if (rate >= 0.6) return 2;
  return 1;
}

export function recordSession(progress, step, answers) {
  const next = {
    ...progress,
    sessions: { ...progress.sessions },
    skills: { ...progress.skills },
    missed: { ...progress.missed },
  };
  const ok = answers.filter((a) => a.ok).length;
  const prev = next.sessions[step.id];
  next.sessions[step.id] = {
    done: true,
    stars: Math.max(starsFor(ok, answers.length), prev?.stars ?? 0),
    lastScore: ok,
    lastTotal: answers.length,
    attempts: (prev?.attempts ?? 0) + 1,
    date: new Date().toISOString(),
  };
  for (const { item, ok: right } of answers) {
    const s = next.skills[item.skill] ?? { ok: 0, ko: 0 };
    next.skills[item.skill] = right ? { ...s, ok: s.ok + 1 } : { ...s, ko: s.ko + 1 };
    // Une question ratée revient dans les séances suivantes jusqu'à ce qu'elle soit réussie.
    if (right) delete next.missed[item.key];
    else next.missed[item.key] = item;
  }
  return next;
}

export function markLessonSeen(progress, chapterId, allChapterIds) {
  const lessonsSeen = { ...progress.lessonsSeen, [chapterId]: true };
  const sessions = { ...progress.sessions };
  if (allChapterIds.every((id) => lessonsSeen[id])) {
    sessions.decouverte = { done: true, stars: 3, date: new Date().toISOString() };
  }
  return { ...progress, lessonsSeen, sessions };
}

export function skillLevel(stat) {
  const total = (stat?.ok ?? 0) + (stat?.ko ?? 0);
  if (!total) return 'new';
  const rate = stat.ok / total;
  if (rate >= 0.8) return 'ok';
  if (rate >= 0.5) return 'mid';
  return 'ko';
}
