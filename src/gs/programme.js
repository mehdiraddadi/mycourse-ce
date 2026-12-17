// Programme de grande section (5 ans, enfant qui ne lit pas encore) : une base fixe d'exercices,
// tirés au hasard dans des listes relues à la main (pas d'IA : tout marche hors ligne et sans erreur).
//
// Une question :
//   { key, game: 'pick' | 'order' | 'clap', say, reveal, ... }
//   say    : la consigne, lue par Piou (l'enfant ne lit pas).
//   reveal : ce que Piou dit pour montrer la bonne réponse après deux erreurs.
//   pick   : show (ce qu'on regarde) + options (2 à 4 grosses cartes) + answer (indice de la bonne carte).
//   order  : tiles (nombres à toucher dans l'ordre) ; la bonne suite est l'ordre croissant.
//   clap   : show (l'image) + answer (nombre de syllabes : l'enfant tape dans les mains).
import { pick, randInt, sample, shuffle } from '../lib/random.js';
import { ALPHABET, LETTRES_PROCHES, MOTS, MOTS_LETTRE, NOMS_LETTRES, OBJETS, PRENOMS } from './lexique.js';

export const SESSION_LENGTH = 6;

// Une carte avec la bonne réponse et des distracteurs, mélangées.
function cards(right, wrongs, toCard) {
  const all = shuffle([right, ...wrongs]);
  return { options: all.map(toCard), answer: all.indexOf(right) };
}

// Des nombres proches de n, différents, entre min et max.
function nearNumbers(n, count, min, max, spread = 3) {
  const pool = [];
  for (let x = Math.max(min, n - spread); x <= Math.min(max, n + spread); x++) if (x !== n) pool.push(x);
  if (pool.length < count) for (let x = min; x <= max; x++) if (x !== n && !pool.includes(x)) pool.push(x);
  return sample(pool, count);
}

const sayLetter = (l) => NOMS_LETTRES[l] ?? l.toLowerCase();

// ---------------------------------------------------------------------------
// Langage : lettres, prénom, sons
// ---------------------------------------------------------------------------

function qPrenom(stage, { firstName }) {
  const name = (firstName || '').toLocaleUpperCase('fr-FR').trim();
  const first = name[0];
  const asLetter = Math.random() < (stage > 0 ? 0.5 : 0.3);
  if (asLetter && first && NOMS_LETTRES[first]) {
    const wrongs = sample(ALPHABET.filter((l) => l !== first), 2);
    return {
      key: `prenom-lettre-${first}`,
      game: 'pick',
      say: 'Par quelle lettre commence ton prénom ?',
      reveal: `Ton prénom commence par ${sayLetter(first)}.`,
      show: { text: '🧒' },
      ...cards(first, wrongs, (l) => ({ text: l })),
    };
  }
  // Les autres prénoms ne commencent pas par la même lettre (sinon c'est trop dur à 5 ans).
  const others = sample(PRENOMS.filter((p) => p[0] !== first && p !== name), stage > 1 ? 3 : 2);
  return {
    key: `prenom-${others.join('-')}`,
    game: 'pick',
    say: 'Trouve ton prénom !',
    reveal: `Voilà ton prénom : ${firstName}.`,
    ...cards(name, others, (p) => ({ text: p, small: true })),
  };
}

function qLettre(stage) {
  const target = pick(ALPHABET);
  let wrongs = sample(ALPHABET.filter((l) => l !== target && l !== LETTRES_PROCHES[target]), stage > 1 ? 3 : 2);
  // Quand l'enfant a progressé, la lettre qui ressemble est parfois proposée.
  if (stage > 0 && LETTRES_PROCHES[target] && Math.random() < 0.5) wrongs = [LETTRES_PROCHES[target], ...wrongs.slice(1)];
  return {
    key: `lettre-${target}`,
    game: 'pick',
    say: `Touche la lettre ${sayLetter(target)}.`,
    reveal: `La lettre ${sayLetter(target)}, c'est celle-ci.`,
    ...cards(target, wrongs, (l) => ({ text: l })),
  };
}

function qPremiereLettre(stage) {
  const m = pick(MOTS_LETTRE);
  const first = m.mot[0].toUpperCase();
  const wrongs = sample(ALPHABET.filter((l) => l !== first && l !== LETTRES_PROCHES[first]), stage > 1 ? 3 : 2);
  return {
    key: `premiere-${m.mot}`,
    game: 'pick',
    say: `${m.mot}. Par quelle lettre commence le mot ${m.mot} ?`,
    reveal: `${m.mot} commence par la lettre ${sayLetter(first)}.`,
    show: { emoji: m.emoji },
    ...cards(first, wrongs, (l) => ({ text: l })),
  };
}

// Les options sont dites dans la consigne : l'enfant ne peut pas lire le nom des images.
const listWords = (options) => options.map((o) => o.word).join('… ');

function qSonDebut(stage) {
  const avecSon = MOTS.filter((m) => m.son);
  // Seulement un son qui a au moins deux images (une à écouter, une à trouver).
  const target = pick(avecSon.filter((m) => avecSon.some((x) => x.son === m.son && x.mot !== m.mot)));
  const right = pick(avecSon.filter((m) => m.son === target.son && m.mot !== target.mot));
  const wrongs = sample(avecSon.filter((m) => m.son !== target.son), stage > 0 ? 2 : 1);
  const c = cards(right, wrongs, (m) => ({ emoji: m.emoji, word: m.mot }));
  return {
    key: `son-${target.mot}-${right.mot}`,
    game: 'pick',
    say: `Écoute bien : ${target.mot}. Quelle image commence comme ${target.mot} ? ${listWords(c.options)}.`,
    reveal: `${right.mot} commence comme ${target.mot}.`,
    show: { emoji: target.emoji, ear: true },
    ...c,
  };
}

function qRime(stage) {
  const avecRime = MOTS.filter((m) => m.rime);
  const rimes = [...new Set(avecRime.map((m) => m.rime))].filter((r) => avecRime.filter((m) => m.rime === r).length >= 2);
  const rime = pick(rimes);
  const [target, right] = sample(avecRime.filter((m) => m.rime === rime), 2);
  const wrongs = sample(avecRime.filter((m) => m.rime !== rime), stage > 0 ? 2 : 1);
  const c = cards(right, wrongs, (m) => ({ emoji: m.emoji, word: m.mot }));
  return {
    key: `rime-${target.mot}-${right.mot}`,
    game: 'pick',
    say: `Quelle image finit comme ${target.mot} ? ${listWords(c.options)}.`,
    reveal: `${target.mot}, ${right.mot} : ça rime !`,
    show: { emoji: target.emoji, ear: true },
    ...c,
  };
}

function qSyllabes(stage) {
  const max = stage > 0 ? 3 : 2;
  const m = pick(MOTS.filter((x) => x.syl >= 1 && x.syl <= max));
  return {
    key: `syl-${m.mot}`,
    game: 'clap',
    say: `${m.mot}. Tape dans tes mains pour chaque morceau du mot ${m.mot}.`,
    reveal: `${m.mot} : ${m.syl} ${m.syl > 1 ? 'morceaux' : 'morceau'}.`,
    show: { emoji: m.emoji, word: m.mot },
    answer: m.syl,
  };
}

// ---------------------------------------------------------------------------
// Nombres
// ---------------------------------------------------------------------------

const maxFor = (stage, ranges) => ranges[Math.min(stage, ranges.length - 1)];

function qChiffre(stage) {
  const max = maxFor(stage, [5, 8, 10]);
  const n = randInt(1, max);
  return {
    key: `chiffre-${n}`,
    game: 'pick',
    say: `Touche le chiffre ${n}.`,
    reveal: `Le ${n}, c'est celui-ci.`,
    ...cards(n, nearNumbers(n, stage > 1 ? 3 : 2, 1, Math.max(max, 4), 4), (x) => ({ text: String(x) })),
  };
}

function qCompter(stage, _ctx, { min, maxes }) {
  const max = maxFor(stage, maxes);
  const n = randInt(min, max);
  const emoji = pick(OBJETS);
  return {
    key: `compter-${n}-${emoji}`,
    game: 'pick',
    say: 'Combien y en a-t-il ? Compte bien, puis touche le bon nombre.',
    reveal: `Il y en a ${n}.`,
    show: { group: { emoji, n } },
    ...cards(n, nearNumbers(n, 2, Math.max(1, min - 2), max + 2, 2), (x) => ({ text: String(x) })),
  };
}

function qQuantite(stage) {
  const max = maxFor(stage, [5, 7, 10]);
  const n = randInt(1, max);
  const emoji = pick(OBJETS);
  return {
    key: `quantite-${n}`,
    game: 'pick',
    say: `Touche la boîte où il y a ${n} ${n > 1 ? 'objets' : 'objet'}.`,
    reveal: `Ici, il y en a ${n}.`,
    show: { text: String(n) },
    ...cards(n, nearNumbers(n, stage > 1 ? 2 : 1, 1, max, 3), (x) => ({ group: { emoji, n: x } })),
  };
}

function qComparer(stage) {
  const max = maxFor(stage, [6, 8, 10]);
  const gap = stage > 1 ? 1 : 2;
  const a = randInt(1, max - gap);
  const b = randInt(a + gap, max);
  const plus = Math.random() < (stage > 0 ? 0.5 : 0.75);
  const emoji = pick(OBJETS);
  const right = plus ? b : a;
  const c = cards(right, [plus ? a : b], (x) => ({ group: { emoji, n: x } }));
  return {
    key: `comparer-${a}-${b}-${plus}`,
    game: 'pick',
    say: plus ? 'Où y en a-t-il le plus ?' : 'Où y en a-t-il le moins ?',
    reveal: plus ? `Ici, il y en a ${b} : c'est le plus.` : `Ici, il y en a ${a} : c'est le moins.`,
    ...c,
  };
}

function qPlusMoins(stage) {
  const max = maxFor(stage, [5, 8, 9]);
  const minus = stage > 0 && Math.random() < 0.5;
  const n = minus ? randInt(2, max + 1) : randInt(1, max);
  const result = minus ? n - 1 : n + 1;
  const emoji = pick(OBJETS);
  return {
    key: `plusmoins-${n}-${minus}`,
    game: 'pick',
    say: minus
      ? `Il y en a ${n}. Piou en prend 1. Combien en reste-t-il ?`
      : `Il y en a ${n}. Piou en ajoute 1. Combien y en a-t-il maintenant ?`,
    reveal: minus ? `${n} moins 1, ça fait ${result}.` : `${n} et encore 1, ça fait ${result}.`,
    show: { group: { emoji, n }, change: minus ? -1 : 1 },
    // Piège fréquent : répondre le nombre de départ. Il fait partie des choix.
    ...cards(result, [n, nearNumbers(result, 2, minus ? 0 : 1, max + 2, 2).find((x) => x !== n)], (x) => ({ text: String(x) })),
  };
}

function qRanger(stage) {
  const count = stage > 0 ? 4 : 3;
  const max = maxFor(stage, [5, 10, 20]);
  const values = sample(Array.from({ length: max }, (_, i) => i + 1), count);
  return {
    key: `ranger-${[...values].sort((x, y) => x - y).join('-')}`,
    game: 'order',
    say: 'Touche les nombres dans l’ordre, du plus petit au plus grand.',
    reveal: `Dans l'ordre : ${[...values].sort((x, y) => x - y).join(', ')}.`,
    tiles: values,
  };
}

function qNombre20(stage) {
  // Mélange « compte » et « touche le nombre » entre 11 et 20.
  if (Math.random() < 0.5) return qCompter(stage, null, { min: 10, maxes: [14, 17, 20] });
  const n = randInt(10, 20);
  return {
    key: `nombre20-${n}`,
    game: 'pick',
    say: `Touche le nombre ${n}.`,
    reveal: `${n}, c'est celui-ci.`,
    ...cards(n, nearNumbers(n, 2, 10, 20, 4), (x) => ({ text: String(x) })),
  };
}

// ---------------------------------------------------------------------------
// Le programme
// ---------------------------------------------------------------------------

const mod = (id, title, emoji, make) => ({ id, title, emoji, make });

export const GS_DOMAINS = [
  {
    id: 'langage',
    title: 'Les lettres et les sons',
    emoji: '🔤',
    color: 'orange',
    modules: [
      mod('gs-prenom', 'Mon prénom', '🧒', qPrenom),
      mod('gs-lettres', 'Les lettres', '🔠', qLettre),
      mod('gs-premiere-lettre', 'La première lettre', '🅰️', qPremiereLettre),
      mod('gs-son-debut', 'Le son du début', '👂', qSonDebut),
      mod('gs-rimes', 'Les rimes', '🎵', qRime),
      mod('gs-syllabes', 'Les syllabes', '👏', qSyllabes),
    ],
  },
  {
    id: 'nombres',
    title: 'Les nombres',
    emoji: '🔢',
    color: 'violet',
    modules: [
      mod('gs-chiffres', 'Les chiffres', '🔢', qChiffre),
      mod('gs-compter-10', 'Compter jusqu’à 10', '🍎', (s, c) => qCompter(s, c, { min: 1, maxes: [5, 8, 10] })),
      mod('gs-quantites', 'Autant que le nombre', '🧺', qQuantite),
      mod('gs-comparer', 'Le plus, le moins', '⚖️', qComparer),
      mod('gs-plus-moins', 'Un de plus, un de moins', '➕', qPlusMoins),
      mod('gs-ranger', 'Ranger les nombres', '🪜', qRanger),
      mod('gs-compter-20', 'Jusqu’à 20', '🌟', qNombre20),
    ],
  },
];

export const GS_MODULES = GS_DOMAINS.flatMap((d) => d.modules.map((m) => ({ ...m, domain: d.id, color: d.color })));
export const findGsModule = (id) => GS_MODULES.find((m) => m.id === id) ?? null;

// Résultats GS rangés dans la progression de l'enfant : progress.gs[moduleId].
export const gsResult = (progress, moduleId) => progress?.gs?.[moduleId] ?? null;

// Le niveau monte quand l'enfant réussit : 0 au début, 1 après une séance à 3 étoiles, 2 après trois.
export function stageFor(result) {
  const wins = result?.wins ?? 0;
  return wins >= 3 ? 2 : wins >= 1 ? 1 : 0;
}

export function buildGsSession(module, result, ctx) {
  const stage = stageFor(result);
  const items = [];
  const keys = new Set();
  for (let tries = 0; items.length < SESSION_LENGTH && tries < 60; tries++) {
    const q = module.make(stage, ctx);
    if (keys.has(q.key)) continue;
    keys.add(q.key);
    items.push({ ...q, skill: module.id });
  }
  // Peu de questions possibles au début (ex. chiffres de 1 à 5) : on complète, sans répéter la précédente.
  for (let tries = 0; items.length < SESSION_LENGTH && tries < 60; tries++) {
    const q = module.make(stage, ctx);
    if (q.key !== items[items.length - 1]?.key) items.push({ ...q, key: `${q.key}-${items.length}`, skill: module.id });
  }
  return items;
}

export function recordGsSession(progress, moduleId, answers) {
  const ok = answers.filter((a) => a.ok).length;
  const total = answers.length;
  const rate = total ? ok / total : 0;
  const stars = rate >= 0.9 ? 3 : rate >= 0.6 ? 2 : 1;
  const prev = progress.gs?.[moduleId] ?? {};
  return {
    ...progress,
    gs: {
      ...(progress.gs ?? {}),
      [moduleId]: {
        stars: Math.max(stars, prev.stars ?? 0),
        lastStars: stars,
        lastScore: ok,
        lastTotal: total,
        attempts: (prev.attempts ?? 0) + 1,
        wins: (prev.wins ?? 0) + (stars === 3 ? 1 : 0),
        date: new Date().toISOString(),
      },
    },
  };
}

// « Mon travail du jour » : on alterne lettres et nombres, en commençant par ce qui n'est pas encore réussi.
export function dailyModule(progress) {
  const results = GS_MODULES.map((m) => ({ m, r: gsResult(progress, m.id) }));
  const last = results.filter((x) => x.r?.date).sort((a, b) => b.r.date.localeCompare(a.r.date))[0];
  const otherDomain = last ? GS_DOMAINS.find((d) => d.id !== last.m.domain).id : 'langage';
  const score = ({ m, r }) => (r?.stars ?? 0) * 10 + (r?.attempts ?? 0) + (m.domain === otherDomain ? 0 : 100) + (last && m.id === last.m.id ? 1000 : 0);
  return results.sort((a, b) => score(a) - score(b) || GS_MODULES.indexOf(a.m) - GS_MODULES.indexOf(b.m))[0].m;
}

export function doneToday(progress) {
  const today = new Date().toDateString();
  return Object.values(progress?.gs ?? {}).some((r) => r?.date && new Date(r.date).toDateString() === today);
}
