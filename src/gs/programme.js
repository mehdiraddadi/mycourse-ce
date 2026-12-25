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
//
// Pour comprendre la réponse (facultatif ; seulement en grande section) :
//   good    : la phrase courte dite quand c'est juste du premier coup.
//   hint    : l'indice (première erreur, ou bouton 💡). Il aide à chercher sans donner la réponse.
//   explain : l'explication complète, après une erreur.
//   notion  : ce qui est travaillé ; une question ratée revient en fin de séance avec la même notion.
// hint et explain : { view, ..., steps: [{ say, ... }] }, dessinés étape par étape par Explain.jsx.
import { createParcours } from '../lib/parcours.js';
import { pick, randInt, sample, shuffle } from '../lib/random.js';
import {
  ALPHABET, LETTRES_PROCHES, MOTS, MOTS_LETTRE, NOMS_LETTRES, OBJETS, PRENOMS, REPERES, marquerDebut, marquerRime, morceaux,
} from './lexique.js';

// Une carte avec la bonne réponse et des distracteurs, mélangées.
export function cards(right, wrongs, toCard) {
  const all = shuffle([right, ...wrongs]);
  return { options: all.map(toCard), answer: all.indexOf(right) };
}

// Des nombres proches de n, différents, entre min et max.
export function nearNumbers(n, count, min, max, spread = 3) {
  const pool = [];
  for (let x = Math.max(min, n - spread); x <= Math.min(max, n + spread); x++) if (x !== n) pool.push(x);
  if (pool.length < count) for (let x = min; x <= max; x++) if (x !== n && !pool.includes(x)) pool.push(x);
  return sample(pool, count);
}

const sayLetter = (l) => NOMS_LETTRES[l] ?? l.toLowerCase();

// Compter un par un ; au-delà de 10, on part de la dizaine déjà comptée (sinon c'est trop long).
function countSteps(n) {
  const from = n > 10 ? 10 : 1;
  return Array.from({ length: n - from + 1 }, (_, i) => ({ say: String(from + i), lit: from + i }));
}

// Pour reconnaître un nombre écrit : l'indice montre la quantité, l'explication ajoute l'écriture.
function numberHelp(n) {
  const units = n - 10;
  const steps = n > 10 ? [{ say: '10', lit: 10 }, { say: `et encore ${units}`, lit: n }] : countSteps(n);
  const written = n >= 10 ? `${n} s'écrit avec un ${String(n)[0]}, puis un ${String(n)[1]}.` : `Le ${n} s'écrit comme ça.`;
  return {
    notion: `nombre-${n}`,
    good: `C'est le ${n}.`,
    hint: { view: 'count', emoji: '🔵', n, steps: [{ say: `${n}, c'est tout ça.` }, ...steps] },
    explain: { view: 'count', emoji: '🔵', n, steps: [...steps, { say: written, lit: n, big: n }] },
  };
}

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
      notion: 'prenom-lettre',
      good: `Ton prénom commence par ${sayLetter(first)}.`,
      hint: { steps: [{ say: 'Écoute bien le début de ton prénom.' }, { say: firstName, slow: true }] },
      explain: {
        view: 'words',
        words: [{ mark: first, after: name.slice(1) }],
        steps: [{ say: firstName, slow: true }, { say: `Ton prénom commence par ${sayLetter(first)}.`, mark: true }],
      },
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
    notion: 'prenom',
    good: `C'est ton prénom, ${firstName}.`,
    hint: {
      view: 'words',
      words: [{ mark: first }],
      steps: [{ say: `Ton prénom commence par cette lettre : ${sayLetter(first ?? '')}.`, mark: true }],
    },
    explain: {
      view: 'words',
      words: [{ mark: first, after: name.slice(1) }],
      steps: [
        { say: `Ton prénom commence par ${sayLetter(first ?? '')}.`, mark: true },
        { say: `Et ici, c'est écrit ${firstName}.`, mark: true },
      ],
    },
    ...cards(name, others, (p) => ({ text: p, small: true })),
  };
}

function qLettre(stage) {
  const target = pick(ALPHABET);
  let wrongs = sample(ALPHABET.filter((l) => l !== target && l !== LETTRES_PROCHES[target]), stage > 1 ? 3 : 2);
  // Quand l'enfant a progressé, la lettre qui ressemble est parfois proposée.
  if (stage > 0 && LETTRES_PROCHES[target] && Math.random() < 0.5) wrongs = [LETTRES_PROCHES[target], ...wrongs.slice(1)];
  const [emoji, mot] = REPERES[target] ?? [];
  const like = mot ? `${sayLetter(target)}, comme ${mot}.` : `${sayLetter(target)}.`;
  return {
    key: `lettre-${target}`,
    game: 'pick',
    say: `Touche la lettre ${sayLetter(target)}.`,
    reveal: `La lettre ${sayLetter(target)}, c'est celle-ci.`,
    notion: `lettre-${target}`,
    good: like,
    hint: mot ? { view: 'words', words: [{ emoji }], steps: [{ say: `Écoute encore : ${like}` }] } : { steps: [{ say: `Écoute encore : ${like}`, slow: true }] },
    explain: {
      view: 'words',
      words: [{ mark: target }],
      steps: [
        { say: `Voilà la lettre ${sayLetter(target)}.`, mark: true },
        ...(mot ? [{ say: like, mark: true, words: [marquerDebut({ emoji, mot }, 1)] }] : []),
      ],
    },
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
    notion: 'premiere',
    good: `${m.mot} commence par ${sayLetter(first)}.`,
    hint: { steps: [{ say: 'Écoute bien le début du mot.' }, { say: m.mot, slow: true }] },
    explain: {
      view: 'words',
      words: [marquerDebut(m, 1)],
      steps: [{ say: m.mot, slow: true }, { say: `${m.mot} commence par la lettre ${sayLetter(first)}.`, mark: true }],
    },
    show: { emoji: m.emoji },
    ...cards(first, wrongs, (l) => ({ text: l })),
  };
}

// Les options sont dites dans la consigne : l'enfant ne peut pas lire le nom des images.
const listWords = (options) => options.map((o) => o.word).join('… ');

// Indice pour les sons : le mot écouté est redit à côté de chaque image, pour comparer à l'oreille.
const pairHint = (say, target, options) => ({
  view: 'words',
  words: [{ emoji: target.emoji }],
  steps: [{ say }, ...options.map((o) => ({ say: `${target.mot}… ${o.word}.`, slow: true, pause: 400, words: [{ emoji: target.emoji }, { emoji: o.emoji }] }))],
});
const pairExplain = (words, a, b, end) => ({
  view: 'words',
  words,
  steps: [{ say: a.mot, slow: true, on: 0 }, { say: b.mot, slow: true, on: 1 }, { say: end, mark: true }],
});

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
    notion: 'son',
    good: `${target.mot}, ${right.mot} : ça commence pareil.`,
    hint: pairHint('Écoute bien le début des mots.', target, c.options),
    explain: pairExplain([marquerDebut(target), marquerDebut(right)], target, right, `${target.mot}, ${right.mot} : ça commence pareil !`),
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
    notion: 'rime',
    good: `${target.mot}, ${right.mot} : ça rime !`,
    hint: pairHint('Écoute bien la fin des mots.', target, c.options),
    explain: pairExplain([marquerRime(target), marquerRime(right)], target, right, `${target.mot}, ${right.mot} : ça finit pareil, ça rime !`),
    show: { emoji: target.emoji, ear: true },
    ...c,
  };
}

function qSyllabes(stage) {
  const max = stage > 0 ? 3 : 2;
  const m = pick(MOTS.filter((x) => x.syl >= 1 && x.syl <= max));
  const { ecrits, dits } = morceaux(m.mot);
  const total = `${m.syl} ${m.syl > 1 ? 'morceaux' : 'morceau'}`;
  return {
    key: `syl-${m.mot}`,
    game: 'clap',
    say: `${m.mot}. Tape dans tes mains pour chaque morceau du mot ${m.mot}.`,
    reveal: `${m.mot} : ${total}.`,
    notion: 'syl',
    good: `${m.mot} : ${total}.`,
    hint: { steps: [{ say: 'Écoute, je le dis doucement.' }, { say: `${dits.join('… ')}.`, slow: true }, { say: 'À toi de taper !' }] },
    explain: {
      view: 'clap',
      emoji: m.emoji,
      parts: ecrits.map((t) => t.toLocaleUpperCase('fr-FR')),
      steps: [{ say: 'On tape ensemble.' }, ...dits.map((say, i) => ({ say, lit: i + 1, pause: 300 })), { say: `${m.mot} : ${total}.`, lit: m.syl, big: m.syl }],
    },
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
    ...numberHelp(n),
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
    notion: 'compter',
    good: `Il y en a ${n}.`,
    hint: { view: 'count', emoji, n, steps: [{ say: 'On compte ensemble.' }, ...countSteps(n), { say: 'Alors, combien ?', lit: n }] },
    explain: { view: 'count', emoji, n, digits: true, steps: [{ say: 'Regarde, on compte.' }, ...countSteps(n), { say: `Il y en a ${n} !`, lit: n, big: n }] },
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
    notion: 'quantite',
    good: `Il y en a ${n}.`,
    hint: { view: 'count', emoji: '🔵', n, digits: true, steps: [{ say: `Il en faut ${n}, comme ça.` }, ...countSteps(n), { say: 'Compte dans chaque boîte.', lit: n }] },
    explain: { view: 'count', emoji, n, digits: true, steps: [{ say: 'On compte la bonne boîte.' }, ...countSteps(n), { say: `Il y en a ${n} !`, lit: n, big: n }] },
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
    notion: `comparer-${plus}`,
    good: plus ? `${b}, c'est plus que ${a}.` : `${a}, c'est moins que ${b}.`,
    hint: {
      view: 'compare',
      emoji,
      rows: c.options.map((o) => o.group.n),
      steps: [{ say: 'On les met face à face.' }, { say: plus ? 'Regarde quelle ligne est la plus longue.' : 'Regarde quelle ligne est la plus courte.' }],
    },
    explain: {
      view: 'compare',
      emoji,
      rows: c.options.map((o) => o.group.n),
      steps: [
        { say: 'On les met face à face.' },
        { say: `Ici, ça dépasse : il y en a ${b}. Là, il y en a ${a}.`, extra: true, digits: true },
        { say: plus ? `${b}, c'est le plus !` : `${a}, c'est le moins !`, extra: true, digits: true, win: right },
      ],
    },
    ...c,
  };
}

function qPlusMoins(stage) {
  const max = maxFor(stage, [5, 8, 9]);
  const minus = stage > 0 && Math.random() < 0.5;
  const n = minus ? randInt(2, max + 1) : randInt(1, max);
  const result = minus ? n - 1 : n + 1;
  const emoji = pick(OBJETS);
  const change = [
    { say: `Il y en a ${n}.`, shown: n },
    { say: minus ? 'J’en enlève 1.' : 'J’en ajoute 1.', shown: minus ? n : n + 1, gone: minus, added: !minus },
  ];
  const after = (step) => ({ ...step, gone: minus });
  return {
    key: `plusmoins-${n}-${minus}`,
    game: 'pick',
    say: minus
      ? `Il y en a ${n}. Piou en prend 1. Combien en reste-t-il ?`
      : `Il y en a ${n}. Piou en ajoute 1. Combien y en a-t-il maintenant ?`,
    reveal: minus ? `${n} moins 1, ça fait ${result}.` : `${n} et encore 1, ça fait ${result}.`,
    notion: `plusmoins-${minus}`,
    good: minus ? `${n} moins 1, ça fait ${result}.` : `${n} et encore 1, ça fait ${result}.`,
    hint: { view: 'count', emoji, n: Math.max(n, result), steps: [...change, after({ say: 'Compte-les maintenant.' })] },
    explain: {
      view: 'count',
      emoji,
      n: Math.max(n, result),
      digits: true,
      steps: [
        ...change,
        ...countSteps(result).map(after),
        after({ say: minus ? `Il en reste ${result} !` : `Ça fait ${result} !`, lit: result, big: result }),
      ],
    },
    show: { group: { emoji, n }, change: minus ? -1 : 1 },
    // Piège fréquent : répondre le nombre de départ. Il fait partie des choix.
    ...cards(result, [n, nearNumbers(result, 2, minus ? 0 : 1, max + 2, 2).find((x) => x !== n)], (x) => ({ text: String(x) })),
  };
}

function qRanger(stage) {
  const count = stage > 0 ? 4 : 3;
  const max = maxFor(stage, [5, 10, 20]);
  const values = sample(Array.from({ length: max }, (_, i) => i + 1), count);
  const sorted = [...values].sort((x, y) => x - y);
  return {
    key: `ranger-${sorted.join('-')}`,
    game: 'order',
    say: 'Touche les nombres dans l’ordre, du plus petit au plus grand.',
    reveal: `Dans l'ordre : ${sorted.join(', ')}.`,
    notion: 'ranger',
    good: `${sorted.join(', ')}.`,
    hint: { view: 'strip', max, steps: [{ say: 'Regarde la file des nombres.' }, { say: 'Cherche le plus petit parmi ceux qui restent.' }] },
    explain: {
      view: 'strip',
      max,
      steps: [
        { say: 'On suit la file des nombres.' },
        ...sorted.map((v, i) => ({ say: String(v), marks: sorted.slice(0, i + 1), pause: 300 })),
        { say: `${sorted[0]} est le plus petit, ${sorted.at(-1)} est le plus grand.`, marks: sorted },
      ],
    },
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
    ...numberHelp(n),
    ...cards(n, nearNumbers(n, 2, 10, 20, 4), (x) => ({ text: String(x) })),
  };
}

// ---------------------------------------------------------------------------
// Le programme
// ---------------------------------------------------------------------------

const mod = (id, title, emoji, make) => ({ id, title, emoji, make });

const GS_DOMAINS = [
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

export const GS = createParcours({ key: 'gs', name: 'Grande section', domains: GS_DOMAINS, sessionLength: 6, retryMax: 3 });
