// Programme du CP : une base fixe d'exercices tirés au hasard (pas d'IA, tout marche hors ligne).
// Mêmes questions et mêmes jeux qu'en grande section (voir gs/programme.js), avec en plus :
//   text : la consigne écrite, quand elle est différente de ce que dit Piou ;
//   good : ce que Piou dit quand c'est juste (le mot lu, le calcul complet).
// En lecture, on n'utilise que des mots faits de sons déjà appris (ctx.sounds, cochés par le parent).
import { cards, nearNumbers } from '../gs/programme.js';
import { createParcours } from '../lib/parcours.js';
import { pick, randInt, sample, shuffle } from '../lib/random.js';
import { CONFUSIONS, MOTS, MOTS_OUTILS, OUTILS_PROCHES, SYLLABES_EXCLUES, readableWords } from './lexique.js';
import { SON, knownSounds } from './sons.js';

const known = (ctx) => knownSounds(ctx?.sounds);
const wordsFor = (ctx) => readableWords(known(ctx));
const asWord = (m) => ({ parts: m.parts, word: m.mot });
const asImage = (m) => ({ emoji: m.emoji, word: m.mot });

// Un seul élément par clé (ex. : un seul son « o » parmi o, au, eau).
function uniqueBy(list, key) {
  const seen = new Set();
  return list.filter((x) => !seen.has(key(x)) && seen.add(key(x)));
}

// ---------------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------------

const VOYELLES = ['a', 'i', 'o', 'u', 'é', 'e', 'ou', 'on', 'an', 'in', 'oi', 'au', 'eau', 'eu'];
// Sons qu'on ne sait pas dire seuls sans se tromper : le jeu des sons ne les utilise pas.
const CONTEXTUELS = new Set(['ette', 'c-doux', 'g-doux', 's-z', 'ien', 'eil', 'gn', 'gu', 'e', 'è']);
const sonsSimples = (ctx) => [...known(ctx)].filter((id) => SON[id] && !CONTEXTUELS.has(id));

function qSon(stage, ctx) {
  const pool = sonsSimples(ctx);
  const id = pick(pool);
  const son = SON[id];
  const vowel = VOYELLES.includes(id) || id === 'ai' || id === 'ain';
  // Consonne : un mot qui commence par elle, écrite pareil. Voyelle : son mot repère.
  const starts = vowel ? [] : MOTS.filter((m) => m.parts[0].son === id && m.parts[0].text === id);
  const mot = starts.length ? pick(starts) : MOTS.find((m) => m.mot === son.ex);
  const first = !vowel && mot?.parts[0].son === id;
  // Les autres choix ne s'entendent pas dans le mot : une seule bonne réponse.
  const heard = new Set((mot?.parts ?? []).filter((p) => !p.silent).map((p) => SON[p.son].phon));
  const wrongs = uniqueBy(shuffle(pool.filter((x) => SON[x].phon !== son.phon && !heard.has(SON[x].phon))), (x) => SON[x].phon).slice(0, stage > 0 ? 3 : 2);
  const word = mot?.mot ?? son.ex;
  const c = cards(id, wrongs, (x) => ({ text: x }));
  return {
    key: `son-${id}-${word}`,
    game: 'pick',
    say: first ? `${word}. Quel son entends-tu au début de ${word} ?` : `${word}. Quel son entends-tu dans ${word} ?`,
    text: first ? 'Quel son entends-tu au début du mot ?' : 'Quel son entends-tu dans le mot ?',
    reveal: `Dans ${word}, on entend ce son-là.`,
    show: { emoji: mot?.emoji ?? '👂', word, ear: true },
    ...c,
  };
}

const CONSONNES = ['l', 'r', 'm', 's', 'p', 't', 'n', 'd', 'v', 'f', 'ch', 'j', 'b', 'c', 'g', 'z'];
const VOYELLES_SYLLABE = ['a', 'i', 'o', 'u', 'é', 'ou', 'on', 'an', 'in', 'oi'];
// « c » et « g » changent de son devant e et i.
const okPair = (c, v) => !((c === 'c' || c === 'g') && ['i', 'é', 'in'].includes(v)) && !SYLLABES_EXCLUES.has(c + v);

function syllables(ctx) {
  const k = known(ctx);
  const cs = CONSONNES.filter((x) => k.has(x));
  const vs = VOYELLES_SYLLABE.filter((x) => k.has(x));
  return cs.flatMap((c) => vs.filter((v) => okPair(c, v)).map((v) => ({ c, v, text: c + v })));
}

function qSyllabe(stage, ctx) {
  const all = syllables(ctx);
  const right = pick(all);
  // D'abord des syllabes bien différentes, puis des voisines (ma / mi / na).
  const close = shuffle(all.filter((x) => x.text !== right.text && (x.c === right.c || x.v === right.v)));
  const far = shuffle(all.filter((x) => x.c !== right.c && x.v !== right.v));
  const wrongs = (stage > 0 ? [...close, ...far] : [...far, ...close]).slice(0, stage > 1 ? 3 : 2);
  return {
    key: `syllabe-${right.text}`,
    game: 'pick',
    say: `Touche la syllabe : ${right.text}.`,
    text: 'Écoute, puis touche la bonne syllabe.',
    reveal: `${right.text}, c'est celle-ci.`,
    show: { emoji: '👂', word: right.text },
    ...cards(right, wrongs, (x) => ({ text: x.text })),
  };
}

// Les mots où une des deux lettres manque : « _ateau », b ou d ?
function confusionItems(ctx) {
  const k = known(ctx);
  return CONFUSIONS.filter(([a, b]) => k.has(a) && k.has(b)).flatMap((pair) =>
    pair.flatMap((id) => MOTS.filter((m) => m.parts.some((p) => p.son === id && p.text === id)).map((m) => ({ m, id, pair }))),
  );
}

function qConfusion(_stage, ctx) {
  const { m, id, pair } = pick(confusionItems(ctx));
  const at = m.parts.findIndex((p) => p.son === id && p.text === id);
  const other = pair.find((x) => x !== id);
  return {
    key: `confusion-${m.mot}-${at}`,
    game: 'pick',
    say: `${m.mot}. Qu’est-ce qui manque pour écrire ${m.mot} ?`,
    text: 'Qu’est-ce qui manque dans le mot ?',
    good: m.mot,
    reveal: `Voilà ce qu'il faut pour écrire ${m.mot}.`,
    show: { emoji: m.emoji, word: m.mot, parts: m.parts.map((p, i) => (i === at ? { gap: true } : p)) },
    ...cards(id, [other], (x) => ({ text: x })),
  };
}

// Des mots qui se ressemblent (même première lettre) quand l'enfant progresse.
function otherWords(words, right, count, close) {
  const pool = shuffle(words.filter((x) => x.mot !== right.mot));
  if (close) pool.sort((a, b) => (b.mot[0] === right.mot[0]) - (a.mot[0] === right.mot[0]));
  return pool.slice(0, count);
}

function qMotImage(stage, ctx) {
  const words = wordsFor(ctx);
  const m = pick(words);
  return {
    key: `mot-image-${m.mot}`,
    game: 'pick',
    say: 'Lis le mot, puis touche la bonne image.',
    good: m.mot,
    reveal: `C'est écrit : ${m.mot}.`,
    show: { parts: m.parts },
    ...cards(m, otherWords(words, m, stage > 1 ? 3 : 2, stage > 0), asImage),
  };
}

function qImageMot(stage, ctx) {
  const words = wordsFor(ctx);
  const m = pick(words);
  return {
    key: `image-mot-${m.mot}`,
    game: 'pick',
    say: `${m.mot}. Où est écrit le mot ${m.mot} ?`,
    text: 'Touche le mot qui va avec l’image.',
    good: m.mot,
    reveal: `${m.mot}, c'est écrit ici.`,
    show: { emoji: m.emoji, word: m.mot },
    ...cards(m, otherWords(words, m, 2, stage > 0), asWord),
  };
}

function qOutil(stage) {
  // Les mots nouveaux surtout, et quelques anciens pour réviser.
  const list = stage > 0 && Math.random() < 0.25 ? MOTS_OUTILS.slice(0, stage).flat() : MOTS_OUTILS[stage];
  const right = pick(list);
  const near = OUTILS_PROCHES.find((g) => g.includes(right.mot)) ?? [];
  const wrongs = sample(MOTS_OUTILS.slice(0, stage + 1).flat().filter((x) => x.mot !== right.mot && !near.includes(x.mot)), stage > 0 ? 3 : 2);
  return {
    key: `outil-${right.mot}`,
    game: 'pick',
    say: `Touche le mot : ${right.dire}. Comme dans : ${right.phrase}.`,
    text: 'Écoute, puis touche le bon mot.',
    reveal: `${right.dire}. C'est ce mot-là.`,
    show: { emoji: '👂', word: right.phrase },
    ...cards(right, wrongs, (x) => ({ text: x.mot, word: x.mot })),
  };
}

const phraseWords = (ctx) => wordsFor(ctx).filter((m) => m.art !== 'du');

// Lire une petite phrase : les mauvaises images ont un des deux mots, il faut donc tout lire.
function qPhrase(stage, ctx) {
  const words = phraseWords(ctx);
  const [a, b, c, d] = sample(words, 4);
  const pair = (x, y) => ({ emoji: `${x.emoji}${y.emoji}`, pair: true, word: `${x.mot}, ${y.mot}` });
  const couple = `${a.art} ${a.mot} et ${b.art} ${b.mot}`;
  const phrase = stage === 0 ? `${couple}.` : `Il y a ${couple}.`;
  return {
    key: `phrase-${a.mot}-${b.mot}`,
    game: 'pick',
    say: 'Lis la phrase, puis touche la bonne image.',
    good: phrase,
    reveal: `C'est écrit : ${phrase}`,
    show: { text: phrase[0].toUpperCase() + phrase.slice(1), long: true },
    ...cards([a, b], stage > 1 ? [[a, c], [d, b], [c, d]] : [[a, c], [d, b]], ([x, y]) => pair(x, y)),
  };
}

// ---------------------------------------------------------------------------
// Nombres
// ---------------------------------------------------------------------------

const byStage = (stage, list) => list[Math.min(stage, list.length - 1)];
const asNumber = (x) => ({ text: String(x) });

function qLireNombre(stage) {
  const [min, max] = byStage(stage, [[10, 30], [20, 69], [60, 99]]);
  const n = randInt(min, max);
  const swapped = (n % 10) * 10 + Math.floor(n / 10);
  // Pièges : les chiffres à l'envers (24 et 42), une dizaine de plus ou de moins (65 et 75).
  const traps = [swapped, n + 10, n - 10].filter((x) => x >= 10 && x <= 99 && x !== n);
  const wrongs = [...new Set([...shuffle(traps), ...nearNumbers(n, 3, min, max)])].slice(0, stage > 0 ? 3 : 2);
  return {
    key: `nombre-${n}`,
    game: 'pick',
    say: `Touche le nombre ${n}.`,
    text: 'Écoute, puis touche le bon nombre.',
    reveal: `${n}, c'est celui-ci.`,
    show: { emoji: '👂', word: String(n) },
    ...cards(n, wrongs, asNumber),
  };
}

function qDizaines(stage) {
  const tens = randInt(1, byStage(stage, [3, 6, 9]));
  const units = randInt(0, 9);
  const n = tens * 10 + units;
  const traps = [units * 10 + tens, n + 10, n - 10, n + 1, n - 1].filter((x) => x > 0 && x !== n && x < 100);
  return {
    key: `dizaines-${n}`,
    game: 'pick',
    say: 'Une barre, c’est dix. Combien y a-t-il de carrés en tout ?',
    good: `${n}`,
    reveal: `${tens} ${tens > 1 ? 'dizaines' : 'dizaine'} et ${units} ${units > 1 ? 'unités' : 'unité'}, ça fait ${n}.`,
    show: { base10: { tens, units } },
    ...cards(n, sample([...new Set(traps)], 2), asNumber),
  };
}

function qPlusGrand(stage) {
  const max = byStage(stage, [30, 69, 99]);
  const values = sample(Array.from({ length: max - 9 }, (_, i) => i + 10), stage > 0 ? 3 : 2);
  const big = Math.random() < 0.6;
  const right = big ? Math.max(...values) : Math.min(...values);
  return {
    key: `grand-${[...values].sort().join('-')}-${big}`,
    game: 'pick',
    say: big ? 'Touche le nombre le plus grand.' : 'Touche le nombre le plus petit.',
    reveal: `Le plus ${big ? 'grand' : 'petit'}, c'est ${right}.`,
    ...cards(right, values.filter((x) => x !== right), asNumber),
  };
}

function qAvantApres(stage) {
  const max = byStage(stage, [20, 60, 98]);
  const n = randInt(2, max);
  const after = Math.random() < 0.6;
  const right = after ? n + 1 : n - 1;
  return {
    key: `voisin-${n}-${after}`,
    game: 'pick',
    say: after ? `Quel nombre vient juste après ${n} ?` : `Quel nombre vient juste avant ${n} ?`,
    reveal: after ? `Après ${n}, il y a ${right}.` : `Avant ${n}, il y a ${right}.`,
    show: { text: after ? `${n}  ▸ ?` : `?  ▸ ${n}` },
    ...cards(right, [after ? n - 1 : n + 1, ...nearNumbers(right, 4, Math.max(0, right - 4), right + 4, 4).filter((x) => Math.abs(x - n) > 1)].slice(0, 2), asNumber),
  };
}

function qRanger(stage) {
  const max = byStage(stage, [30, 69, 99]);
  const tiles = sample(Array.from({ length: max }, (_, i) => i + 1), stage > 0 ? 4 : 3);
  const sorted = [...tiles].sort((a, b) => a - b);
  return {
    key: `ranger-${sorted.join('-')}`,
    game: 'order',
    say: 'Touche les nombres dans l’ordre, du plus petit au plus grand.',
    reveal: `Dans l'ordre : ${sorted.join(', ')}.`,
    tiles,
  };
}

// ---------------------------------------------------------------------------
// Calcul
// ---------------------------------------------------------------------------

function calc(kind, shown, said, result, traps, said2) {
  const near = nearNumbers(result, 3, 0, result + 4, 3);
  const wrongs = [...new Set([...traps.filter((x) => x >= 0 && x !== result), ...near])].slice(0, 2);
  return {
    key: `${kind}-${shown}`,
    game: 'pick',
    say: said,
    good: said2,
    reveal: said2,
    show: { text: shown },
    ...cards(result, wrongs, asNumber),
  };
}

function qAddition(stage) {
  let a;
  let b;
  if (stage === 0) {
    a = randInt(1, 8);
    b = randInt(1, 9 - a);
  } else if (stage === 1) {
    a = randInt(3, 10);
    b = randInt(2, 9);
  } else {
    // Dizaines entières, ou un nombre à deux chiffres plus un petit nombre sans retenue.
    const tens = randInt(1, 8) * 10;
    if (Math.random() < 0.4) {
      a = tens;
      b = randInt(1, 9 - tens / 10) * 10;
    } else {
      a = tens + randInt(1, 6);
      b = randInt(1, 9 - (a % 10));
    }
  }
  const r = a + b;
  return calc('add', `${a} + ${b}`, `Combien font ${a} plus ${b} ?`, r, [stage > 1 ? r + 10 : r + 1], `${a} plus ${b} égale ${r}.`);
}

function qSoustraction(stage) {
  let a;
  let b;
  if (stage === 0) {
    a = randInt(2, 6);
    b = randInt(1, a - 1);
  } else if (stage === 1) {
    a = randInt(5, 10);
    b = randInt(1, a - 1);
  } else {
    a = randInt(11, 20);
    b = randInt(1, 9);
  }
  const r = a - b;
  return calc('sub', `${a} − ${b}`, `Combien font ${a} moins ${b} ?`, r, [r + 1], `${a} moins ${b} égale ${r}.`);
}

function qComplement(stage) {
  const target = stage > 1 ? pick([10, 20]) : 10;
  const a = target === 20 ? randInt(10, 19) : randInt(1, 9);
  const r = target - a;
  return calc('compl', `${a} + ? = ${target}`, `${a} plus combien, pour faire ${target} ?`, r, [r + 1], `${a} plus ${r} égale ${target}.`);
}

function qDouble(stage) {
  if (stage > 1 && Math.random() < 0.4) {
    const half = randInt(1, 10);
    return calc('moitie', `${half * 2} = ? + ?`, `Quelle est la moitié de ${half * 2} ?`, half, [half + 1], `La moitié de ${half * 2}, c'est ${half}.`);
  }
  const n = randInt(1, stage > 0 ? 10 : 6);
  return calc('double', `${n} + ${n}`, `Quel est le double de ${n} ?`, n * 2, [n + 2, n * 2 + 1], `Le double de ${n}, c'est ${n * 2}.`);
}

// ---------------------------------------------------------------------------
// Le programme
// ---------------------------------------------------------------------------

const mod = (id, title, emoji, make, ready) => ({ id, title, emoji, make, ready });

const CP_DOMAINS = [
  {
    id: 'lecture',
    title: 'La lecture',
    emoji: '📖',
    color: 'orange',
    modules: [
      mod('cp-sons', 'Le son entendu', '👂', qSon, (c) => uniqueBy(sonsSimples(c), (x) => SON[x].phon).length >= 8),
      mod('cp-syllabes', 'Les syllabes', '🧩', qSyllabe, (c) => syllables(c).length >= 8),
      mod('cp-mot-image', 'Je lis un mot', '🖼️', qMotImage, (c) => wordsFor(c).length >= 8),
      mod('cp-image-mot', 'Trouve le mot', '🔎', qImageMot, (c) => wordsFor(c).length >= 8),
      mod('cp-confusions', 'La lettre qui manque', '✏️', qConfusion, (c) => confusionItems(c).length >= 8),
      mod('cp-outils', 'Les petits mots', '💬', qOutil),
      mod('cp-phrases', 'Je lis une phrase', '📜', qPhrase, (c) => phraseWords(c).length >= 8),
    ],
  },
  {
    id: 'nombres',
    title: 'Les nombres',
    emoji: '🔢',
    color: 'violet',
    modules: [
      mod('cp-lire-nombre', 'Le nombre entendu', '👂', qLireNombre),
      mod('cp-dizaines', 'Dizaines et unités', '🧱', qDizaines),
      mod('cp-plus-grand', 'Plus grand, plus petit', '⚖️', qPlusGrand),
      mod('cp-avant-apres', 'Juste avant, juste après', '👣', qAvantApres),
      mod('cp-ranger', 'Ranger les nombres', '🪜', qRanger),
    ],
  },
  {
    id: 'calcul',
    title: 'Le calcul',
    emoji: '➕',
    color: 'vert',
    modules: [
      mod('cp-additions', 'Les additions', '➕', qAddition),
      mod('cp-soustractions', 'Les soustractions', '➖', qSoustraction),
      mod('cp-complements', 'Pour faire 10', '🔟', qComplement),
      mod('cp-doubles', 'Les doubles', '👯', qDouble),
    ],
  },
];

export const CP = createParcours({ key: 'cp', name: 'CP', domains: CP_DOMAINS, sessionLength: 8, written: true });
