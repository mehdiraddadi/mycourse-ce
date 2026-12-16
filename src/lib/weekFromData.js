// Transforme une semaine créée par l'IA (données JSON) en semaine jouable :
// compétences qui fabriquent des questions, et les 5 étapes de la semaine.
import { generators } from './generators.js';
import { shuffle } from './random.js';

export const SUBJECTS = {
  fr: 'Français',
  maths: 'Maths',
  monde: 'Questionner le monde',
  anglais: 'Anglais',
  autre: 'Autre',
};

const PRACTICE_SIZE = 8;
const EXAM_MAX = 16;
const DAYS = ['Mardi', 'Mercredi', 'Jeudi'];
const EMOJIS = ['✏️', '🧩', '🚀'];

const storySentences = (chapter) =>
  chapter?.pages.flat().find((b) => b.t === 'story')?.sentences;

// Une question de la banque, mise au format des exercices.
function fromBank(item, index, chapter) {
  const key = String(index);
  switch (item.type) {
    case 'choice':
      return {
        type: 'choice', key, prompt: item.prompt,
        listen: item.listen || undefined, show: item.show || undefined,
        story: item.useStory ? storySentences(chapter) : undefined,
        options: shuffle(item.options), answer: item.answer, explain: item.explain || undefined,
        layout: item.options.some((o) => o.length > 14) ? 'column' : undefined,
      };
    case 'fill':
      return {
        type: 'fill', key, prompt: 'Écoute le mot et complète-le.', listen: item.word,
        word: item.word, before: item.before, after: item.after,
        options: shuffle(item.options), answer: item.answer, explain: item.explain || undefined,
      };
    case 'dictee':
      return {
        type: 'dictee', key, text: item.text, sentence: item.sentence,
        prompt: item.sentence ? 'Écoute et écris la phrase.' : 'Écoute et écris le mot.',
        accept: item.sentence ? [item.text] : [item.text, item.text.replace(/^(un|une|le|la|les|des|l’|l')\s*/i, '')],
      };
    case 'sort':
      return { type: 'sort', key, prompt: item.prompt, columns: item.columns, chips: shuffle(item.chips) };
    case 'number':
      return {
        type: 'number', key, prompt: item.prompt, answer: item.answer, explain: item.explain || undefined,
        visual: item.show ? { kind: 'expr', text: item.show } : undefined,
      };
    default:
      return null;
  }
}

function makeSkill(skill, chaptersById) {
  const base = { subject: skill.subject, label: skill.label, chapterId: skill.chapterId };
  if (skill.source === 'generator') {
    const gen = generators[skill.generator?.name];
    if (!gen) return null;
    return { ...base, isDictee: false, make: () => gen(skill.generator) };
  }
  const chapter = chaptersById[skill.chapterId];
  const items = skill.items ?? [];
  if (!items.length) return null;
  return {
    ...base,
    isDictee: items.every((it) => it.type === 'dictee'),
    make: () => {
      const index = Math.floor(Math.random() * items.length);
      return fromBank(items[index], index, chapter);
    },
  };
}

// Répartit les compétences sur 3 entraînements, puis une évaluation blanche qui couvre tout.
function makeSteps(skillIds, skills) {
  const groups = [[], [], []];
  skillIds.forEach((id, i) => groups[i % 3].push(id));
  const practice = groups.map((group, g) => {
    const ids = group.length ? group : skillIds;
    const plan = ids.map((id) => [id, 0]);
    for (let n = 0; n < Math.min(PRACTICE_SIZE, ids.length * 3); n++) plan[n % plan.length][1] += 1;
    return { id: `e${g + 1}`, day: DAYS[g], title: `Entraînement ${g + 1}`, emoji: EMOJIS[g], kind: 'practice', plan };
  });

  const examPlan = skillIds.map((id) => [id, skills[id].isDictee ? 2 : 1]);
  let total = examPlan.reduce((sum, [, n]) => sum + n, 0);
  for (let i = examPlan.length - 1; total > EXAM_MAX && i >= 0; i--) {
    if (examPlan[i][1] > 1) { examPlan[i][1] -= 1; total -= 1; }
  }

  return [
    { id: 'decouverte', day: 'Lundi', title: 'Je découvre les leçons', emoji: '📖', kind: 'lessons' },
    ...practice,
    { id: 'blanche', day: 'Avant l’évaluation', title: 'Évaluation blanche', emoji: '🏆', kind: 'exam', plan: examPlan.slice(0, EXAM_MAX) },
  ];
}

export function weekFromData(record) {
  const { data } = record;
  const chaptersById = Object.fromEntries(data.chapters.map((c) => [c.id, c]));
  const skills = {};
  for (const s of data.skills) {
    const skill = makeSkill(s, chaptersById);
    if (skill) skills[s.id] = skill;
  }
  // Ordre de l'évaluation : français d'abord, puis les autres matières.
  const order = Object.keys(SUBJECTS);
  const skillIds = Object.keys(skills).sort((a, b) => order.indexOf(skills[a].subject) - order.indexOf(skills[b].subject));
  return {
    id: record.id,
    title: record.title,
    evaluationDate: record.evaluationDate,
    evaluationLabel: record.evaluationLabel,
    summary: data.summary,
    chapters: data.chapters,
    skills,
    steps: makeSteps(skillIds, skills),
  };
}
