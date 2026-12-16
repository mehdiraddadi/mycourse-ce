import { shuffle } from './random.js';
import { skillLevel } from './storage.js';

const MISSED_PER_SESSION = { practice: 1, exam: 3, free: 3 };

function makeItem(week, skillId, used) {
  const skill = week.skills[skillId];
  for (let attempt = 0; attempt < 12; attempt++) {
    const item = skill.make();
    const key = `${skillId}:${item.key}`;
    if (!used.has(key)) return { ...item, key, skill: skillId, subject: skill.subject };
  }
  return null;
}

// Fabrique la liste des questions d'une séance.
// Les questions ratées les fois précédentes reviennent (plus souvent dans l'évaluation blanche).
export function buildSession(week, step, progress) {
  const used = new Set();
  const items = [];

  const missed = shuffle(Object.values(progress.missed ?? {}).filter((it) => week.skills[it.skill]));
  for (const item of missed.slice(0, MISSED_PER_SESSION[step.kind] ?? 0)) {
    used.add(item.key);
    items.push({ ...item, retry: true });
  }

  for (const [skillId, count] of step.plan) {
    for (let i = 0; i < count; i++) {
      const item = makeItem(week, skillId, used);
      if (item) {
        used.add(item.key);
        items.push(item);
      }
    }
  }

  // Évaluation blanche : français puis maths, comme une vraie évaluation.
  if (step.kind === 'exam') {
    const order = Object.keys(week.skills);
    return items.sort((a, b) =>
      (a.subject === b.subject ? 0 : a.subject === 'fr' ? -1 : 1) || order.indexOf(a.skill) - order.indexOf(b.skill),
    );
  }
  return shuffle(items);
}

// Séance libre : les compétences les moins réussies (ou pas encore vues).
export function freePracticeStep(week, progress) {
  const rank = { ko: 0, new: 1, mid: 2, ok: 3 };
  const weakest = shuffle(Object.keys(week.skills))
    .sort((a, b) => rank[skillLevel(progress.skills[a])] - rank[skillLevel(progress.skills[b])])
    .slice(0, 4);
  return {
    id: 'libre',
    title: 'Je m’entraîne encore',
    emoji: '⭐',
    kind: 'free',
    plan: weakest.map((id) => [id, 2]),
  };
}
