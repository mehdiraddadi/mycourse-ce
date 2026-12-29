// Programme de grande section (5 ans, enfant qui ne lit pas encore) : une base fixe d'exercices,
// tirés au hasard dans des listes relues à la main (pas d'IA : tout marche hors ligne et sans erreur).
//
// Une question :
//   { key, game: 'pick' | 'order' | 'clap', say, reveal, ... }
//   say    : la consigne, lue par Piou (l'enfant ne lit pas). Ou ask : la consigne en étapes [{ say, lit }],
//            lit = le wagon ou le mot qui s'allume pendant que Piou parle.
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
  ALPHABET, ANIMAUX, HISTOIRES, LETTRES_PROCHES, MOTS, MOTS_LETTRE, NOMS_LETTRES, OBJETS, PRENOMS, REPERES, RIMES_DITES,
  marquerDebut, morceaux, wagonsDebut, wagonsRime,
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

// Indice pour les sons : le mot écouté est redit avec chaque image, le wagon à écouter allumé, pour comparer à l'oreille.
const pairHint = (say, side, wagons, target, options) => {
  const row = (m) => ({ emoji: m.emoji, wagons: wagons(m) });
  return {
    view: 'trains',
    side,
    rows: [row(target)],
    steps: [{ say }, ...options.map((o) => ({ say: `${target.mot}… ${o.m.mot}.`, slow: true, pause: 400, rows: [row(target), row(o.m)] }))],
  };
};
const pairExplain = (side, wagons, a, b, end) => ({
  view: 'trains',
  side,
  rows: [a, b].map((m) => ({ emoji: m.emoji, wagons: wagons(m) })),
  steps: [{ say: a.mot, slow: true, on: 0 }, { say: b.mot, slow: true, on: 1 }, { say: end, mark: true }],
});

// Le mot dit morceau par morceau, chaque wagon s'allume à son tour. Un mot d'un seul morceau est dit une fois.
const sayWagons = (m) => morceaux(m.mot).dits.map((say, i) => ({ say, lit: i, slow: true, pause: 300 }));

const soundCard = (m) => ({ emoji: m.emoji, word: m.mot, m });

function qSonDebut(stage) {
  const avecSon = MOTS.filter((m) => m.son);
  // Seulement un son qui a au moins deux images (une à écouter, une à trouver).
  const target = pick(avecSon.filter((m) => avecSon.some((x) => x.son === m.son && x.mot !== m.mot)));
  const right = pick(avecSon.filter((m) => m.son === target.son && m.mot !== target.mot));
  const wrongs = sample(avecSon.filter((m) => m.son !== target.son), stage > 0 ? 2 : 1);
  const c = cards(right, wrongs, soundCard);
  return {
    key: `son-${target.mot}-${right.mot}`,
    game: 'pick',
    ask: [
      { say: `Écoute le début du mot ${target.mot}.`, lit: 0 },
      ...sayWagons(target),
      { say: `Quelle image commence comme ${target.mot} ?`, lit: 0 },
      { say: `${listWords(c.options)}.` },
    ],
    reveal: `${right.mot} commence comme ${target.mot}.`,
    notion: 'son',
    good: `${target.mot}, ${right.mot} : ça commence pareil.`,
    hint: pairHint('Le début, c’est le premier wagon.', 'debut', wagonsDebut, target, c.options),
    explain: pairExplain('debut', wagonsDebut, target, right, `${target.mot}, ${right.mot} : ça commence pareil !`),
    show: { emoji: target.emoji, word: target.mot, ear: true, wagons: wagonsDebut(target), mark: true },
    ...c,
  };
}

function qRime(stage) {
  const avecRime = MOTS.filter((m) => m.rime);
  const rimes = [...new Set(avecRime.map((m) => m.rime))].filter((r) => avecRime.filter((m) => m.rime === r).length >= 2);
  const rime = pick(rimes);
  const [target, right] = sample(avecRime.filter((m) => m.rime === rime), 2);
  const wrongs = sample(avecRime.filter((m) => m.rime !== rime), stage > 0 ? 2 : 1);
  const c = cards(right, wrongs, soundCard);
  const last = morceaux(target.mot).ecrits.length - 1;
  return {
    key: `rime-${target.mot}-${right.mot}`,
    game: 'pick',
    ask: [
      { say: `Écoute la fin du mot ${target.mot}.`, lit: last },
      ...sayWagons(target),
      { say: `Quelle image finit aussi par ${RIMES_DITES[rime] ?? rime} ?`, lit: last },
      { say: `${listWords(c.options)}.` },
    ],
    reveal: `${target.mot}, ${right.mot} : ça rime !`,
    notion: 'rime',
    good: `${target.mot}, ${right.mot} : ça rime !`,
    hint: pairHint('La fin, c’est le dernier wagon.', 'fin', wagonsRime, target, c.options),
    explain: pairExplain('fin', wagonsRime, target, right, `${target.mot}, ${right.mot} : ça finit pareil, ça rime !`),
    show: { emoji: target.emoji, word: target.mot, ear: true, wagons: wagonsRime(target), mark: true },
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
// Avant et après, début et fin : à comprendre avant les rimes et le son du début.
// Le petit train sert partout : d'abord des animaux, puis une histoire, puis les morceaux d'un mot.
// ---------------------------------------------------------------------------

const capital = (t) => t[0].toLocaleUpperCase('fr-FR') + t.slice(1);

function qTrain(stage) {
  const animals = sample(ANIMAUX, stage > 0 ? 4 : 3);
  const type = pick(['premier', 'dernier', 'avant', 'apres']);
  const end = animals.length - 1;
  const base = { game: 'pick', train: true, notion: `train-${type}`, options: animals.map((a) => ({ emoji: a.emoji, word: a.nom })) };
  const key = `train-${type}-${animals.map((a) => a.emoji).join('')}`;
  if (type === 'premier' || type === 'dernier') {
    const first = type === 'premier';
    const answer = first ? 0 : end;
    const good = first ? `Tout devant, au début du train : ${animals[0].nom}.` : `Tout au bout, à la fin du train : ${animals[end].nom}.`;
    return {
      ...base,
      key,
      answer,
      ask: [{ say: first ? 'Qui est le premier, au début du train ?' : 'Qui est le dernier, à la fin du train ?' }],
      reveal: good,
      good,
      hint: { steps: [{ say: first ? 'Le premier est juste derrière la locomotive.' : 'Le dernier est tout au bout, loin de la locomotive.' }] },
      explain: {
        view: 'train',
        wagons: base.options,
        steps: [{ say: 'On part de la locomotive.' }, ...animals.map((a, i) => ({ say: a.nom, lit: i })), { say: good, lit: answer }],
      },
    };
  }
  const after = type === 'apres';
  const ref = after ? randInt(0, end - 1) : randInt(1, end);
  const answer = after ? ref + 1 : ref - 1;
  const word = after ? 'après' : 'avant';
  const good = `Juste ${word} ${animals[ref].nom}, il y a ${animals[answer].nom}.`;
  return {
    ...base,
    key: `${key}-${ref}`,
    answer,
    ask: [{ say: `Regarde ${animals[ref].nom}.`, lit: ref }, { say: `Qui est juste ${word} ${animals[ref].nom} ?`, lit: ref }],
    reveal: good,
    good,
    hint: {
      steps: [
        { say: `Voilà ${animals[ref].nom}.`, lit: ref },
        { say: after ? 'Après, c’est du côté de la fin du train.' : 'Avant, c’est du côté de la locomotive.', lit: ref },
      ],
    },
    explain: {
      view: 'train',
      wagons: base.options,
      steps: [{ say: 'On part de la locomotive.' }, { say: `Voilà ${animals[ref].nom}.`, lit: ref }, { say: good, lit: answer }],
    },
  };
}

// On montre l'image du milieu ; les deux autres sont proposées : il faut comprendre « avant » et « après » pour choisir.
function qHistoire() {
  const story = pick(HISTOIRES);
  const after = Math.random() < 0.5;
  const [start, middle, end] = story;
  const right = after ? end : start;
  const c = cards(right, [after ? start : end], (x) => ({ emoji: x.emoji, word: x.nom }));
  const word = after ? 'après' : 'avant';
  const good = `${capital(right.nom)}, c’est ${word} ${middle.nom}.`;
  const wagons = after ? [{ emoji: middle.emoji }, { emoji: '❓' }] : [{ emoji: '❓' }, { emoji: middle.emoji }];
  const hole = after ? 1 : 0;
  return {
    key: `histoire-${middle.nom}-${word}`,
    game: 'pick',
    ask: [
      { say: `Voilà ${middle.nom}.`, lit: 1 - hole },
      { say: `Qu’est-ce qui vient ${word} ${middle.nom} ?`, lit: hole },
      { say: `${listWords(c.options)}.` },
    ],
    reveal: good,
    notion: `histoire-${word}`,
    good,
    hint: {
      view: 'train',
      wagons,
      steps: [{ say: after ? 'Après, c’est ce qui arrive ensuite, plus tard.' : 'Avant, c’est ce qui arrive d’abord, plus tôt.', lit: hole }],
    },
    explain: {
      view: 'train',
      wagons: story.map((x) => ({ emoji: x.emoji })),
      steps: [
        { say: `D’abord, ${start.nom}.`, lit: 0 },
        { say: `Ensuite, ${middle.nom}.`, lit: 1 },
        { say: `Et à la fin, ${end.nom}.`, lit: 2 },
        { say: good, lit: after ? 2 : 0 },
      ],
    },
    show: { wagons },
    ...c,
  };
}

function qDebutFin(stage) {
  const m = pick(MOTS.filter((x) => x.mot !== 'arc-en-ciel' && x.syl >= 2 && x.syl <= (stage > 0 ? 3 : 2)));
  const { ecrits, dits } = morceaux(m.mot);
  const start = Math.random() < 0.5;
  const answer = start ? 0 : ecrits.length - 1;
  const wagons = ecrits.map((t) => ({ text: t.toLocaleUpperCase('fr-FR') }));
  const part = start ? 'le début' : 'la fin';
  const good = `${dits[answer]}, c’est ${part} du mot ${m.mot}.`;
  return {
    key: `debutfin-${m.mot}-${start}`,
    game: 'pick',
    train: true,
    ask: [{ say: `${m.mot}.` }, ...sayWagons(m), { say: `Touche ${part} du mot ${m.mot}.` }],
    reveal: good,
    notion: `debutfin-${start}`,
    good,
    hint: {
      steps: [
        { say: start ? 'Le début, c’est ce que je dis en premier.' : 'La fin, c’est ce que je dis en dernier.' },
        ...sayWagons(m),
      ],
    },
    explain: { view: 'train', wagons, steps: [...sayWagons(m), { say: good, lit: answer }] },
    show: { emoji: m.emoji, word: m.mot },
    options: wagons,
    answer,
  };
}

const premierMorceau = (m) => morceaux(m.mot).ecrits[0];

function qPareil(stage) {
  // D'abord la fin seulement ; le début ensuite, avec un premier morceau entier en commun (bateau, ballon).
  const fin = stage === 0 || Math.random() < 0.5;
  const same = Math.random() < 0.5;
  const pool = MOTS.filter((m) => (fin ? m.rime : m.son && m.syl > 1));
  const sound = fin ? (m) => m.rime : premierMorceau;
  const a = pick(pool.filter((m) => pool.some((x) => x !== m && sound(x) === sound(m))));
  // « on » et « in » se ressemblent beaucoup : pas ensemble au début.
  const near = (x) => stage === 0 && ['on', 'in'].includes(x.rime) && ['on', 'in'].includes(a.rime);
  const b = pick(pool.filter((x) => x !== a && (same ? sound(x) === sound(a) : fin ? x.rime !== a.rime && !near(x) : x.son !== a.son)));
  const verb = fin ? 'finit' : 'commence';
  const good = `${a.mot}, ${b.mot} : ${same ? `ça ${verb} pareil` : `ça ne ${verb} pas pareil`}.`;
  const side = fin ? 'fin' : 'debut';
  const wagons = fin ? wagonsRime : (m) => wagonsDebut(m, premierMorceau(m).length);
  return {
    key: `pareil-${side}-${[a.mot, b.mot].sort().join('-')}`,
    game: 'pick',
    ask: [
      { say: `${a.mot}.`, slow: true, lit: 0, pause: 300 },
      { say: `${b.mot}.`, slow: true, lit: 1, pause: 300 },
      { say: `Est-ce que ça ${verb} pareil ? Oui, ou non ?` },
    ],
    reveal: good,
    notion: `pareil-${side}`,
    good,
    hint: pairHint(fin ? 'La fin, c’est le dernier wagon.' : 'Le début, c’est le premier wagon.', side, wagons, a, [{ m: b }]),
    explain: pairExplain(side, wagons, a, b, good),
    show: { pair: [a, b] },
    options: [{ emoji: '👍', word: 'oui' }, { emoji: '👎', word: 'non' }],
    answer: same ? 0 : 1,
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

function qCompter(stage, ctx, { min, maxes }) {
  const max = maxFor(stage, maxes);
  const n = ctx.number ?? randInt(min, max);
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
    ...cards(n, ctx.number ? wrongsFrom(n, ctx.pool) : nearNumbers(n, 2, Math.max(1, min - 2), max + 2, 2), (x) => ({ text: String(x) })),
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

// ---------------------------------------------------------------------------
// De 10 à 20 : l'enfant sait déjà compter jusqu'à 10. Trois paliers : jusqu'à 13, puis 16, puis 20.
// L'idée à comprendre : une boîte de 10, et encore quelques-uns.
// ---------------------------------------------------------------------------

const PALIERS = [[11, 13], [14, 16], [17, 20]];
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
// Les nombres choisis par le parent (espace parent, NumbersPicker), ou null : Piou suit alors les paliers.
export const NOMBRES_20 = range(11, 20);
export const chosenNumbers = (saved) => {
  const list = NOMBRES_20.filter((n) => saved?.includes(n));
  return list.length ? list : null;
};
// Deux mauvaises réponses proches : des nombres plus petits (déjà vus) ou choisis par le parent, jamais un plus grand pas encore appris.
function wrongsFrom(n, pool) {
  const near = [...range(10, n - 1), ...pool.filter((x) => x > n)].sort((a, b) => Math.abs(a - n) - Math.abs(b - n)).slice(0, 3);
  return sample(near.length < 2 ? [...near, 9] : near, 2);
}
const teen = (stage, ctx) => ctx.number ?? randInt(11, PALIERS[stage][1]);
const stripMax = (n, pool) => (pool ? Math.max(n, ...pool) : 20);
const numberCards = (n, stage, ctx) => cards(n, ctx.number ? wrongsFrom(n, ctx.pool) : nearNumbers(n, stage > 0 ? 2 : 1, 10, 20, 2), (x) => ({ text: String(x) }));
const listNumbers = (options) => `${options.map((o) => o.text).join('… ')}.`;
const numberWagons = (from, to, hidden) => range(from, to).map((x) => (x === hidden ? { emoji: '❓' } : { text: String(x) }));
// La file des nombres, de « from » à « to » : chaque nombre dit s'allume.
const stripSteps = (from, to, pause = 200) => range(from, to).map((x) => ({ say: String(x), marks: range(1, x), pause }));
const dixSteps = (n) => [{ say: 'Dans la boîte, il y en a 10.', lit: 10 }, ...range(11, n).map((x) => ({ say: String(x), lit: x }))];

function qSuite(stage, ctx) {
  const n = teen(stage, ctx);
  const c = numberCards(n, stage, ctx);
  const good = `Après ${n - 1}, c'est ${n}.`;
  return {
    key: `suite-${n}`,
    game: 'pick',
    ask: [
      ...range(n - 3, n - 1).map((x, i) => ({ say: String(x), lit: i, pause: 200 })),
      { say: `Quel nombre vient après ${n - 1} ?`, lit: 3 },
      { say: listNumbers(c.options) },
    ],
    reveal: good,
    notion: 'suite',
    good,
    hint: { view: 'strip', max: stripMax(n, ctx.pool), steps: [{ say: 'On compte ensemble.' }, ...stripSteps(n - 5, n - 1), { say: 'Et ensuite ?', marks: range(1, n - 1) }] },
    explain: { view: 'strip', max: stripMax(n, ctx.pool), steps: [{ say: 'Écoute, je compte.' }, ...stripSteps(n - 5, n), { say: good, marks: [n - 1, n] }] },
    show: { wagons: numberWagons(n - 3, n, n) },
    ...c,
  };
}

function qDixEt(stage, ctx) {
  const n = teen(stage, ctx);
  const units = n - 10;
  const emoji = pick(OBJETS);
  const c = numberCards(n, stage, ctx);
  const good = `10, et encore ${units}, ça fait ${n}.`;
  return {
    key: `dixet-${n}`,
    game: 'pick',
    ask: [{ say: `Une boîte de 10, et encore ${units}. Ça fait combien ?` }, { say: listNumbers(c.options) }],
    reveal: good,
    notion: 'dixet',
    good,
    hint: { view: 'dix', emoji, units, steps: [...dixSteps(n), { say: 'Alors, combien ?', lit: n }] },
    explain: { view: 'dix', emoji, units, steps: [...dixSteps(n), { say: good, lit: n, big: n }] },
    show: { dix: { emoji, units } },
    ...c,
  };
}

function qLire20(stage, ctx) {
  const n = teen(stage, ctx);
  return {
    key: `nombre20-${n}`,
    game: 'pick',
    say: `Touche le nombre ${n}.`,
    reveal: `${n}, c'est celui-ci.`,
    ...numberHelp(n),
    ...cards(n, ctx.number ? wrongsFrom(n, ctx.pool) : nearNumbers(n, 2, 10, 20, stage > 0 ? 2 : 4), (x) => ({ text: String(x) })),
  };
}

function qCache(stage, ctx) {
  const n = Math.min(teen(stage, ctx), 19);
  const c = numberCards(n, stage, ctx);
  const good = `${n - 1}, ${n}, ${n + 1} : c'est le ${n} qui était caché.`;
  return {
    key: `cache-${n}`,
    game: 'pick',
    ask: [
      { say: 'Un nombre s’est caché !', lit: 1 },
      { say: `Après ${n - 1},`, lit: 0 },
      { say: `et avant ${n + 1}.`, lit: 2 },
      { say: `Lequel ? ${listNumbers(c.options)}`, lit: 1 },
    ],
    reveal: good,
    notion: 'cache',
    good,
    hint: { view: 'strip', max: stripMax(n, ctx.pool), steps: [{ say: 'Regarde la file des nombres.' }, { say: `Le nombre caché est juste après ${n - 1}.`, marks: [n - 1] }] },
    explain: { view: 'train', wagons: numberWagons(n - 1, n + 1), steps: [...range(n - 1, n + 1).map((x, i) => ({ say: String(x), lit: i, pause: 300 })), { say: good, lit: 1 }] },
    show: { wagons: numberWagons(n - 1, n + 1, n) },
    ...c,
  };
}

// Les leçons de 10 à 20 : chaque palier montre seulement les nouveaux nombres, ou ceux choisis par le parent (pool).
const toLearn = (stage, pool) => pool ?? range(...PALIERS[stage]);
const topOf = (stage, pool) => toLearn(stage, pool).at(-1);
const LECONS_20 = {
  suite: (stage, pool) => {
    const max = topOf(stage, pool);
    const from = pool ? pool[0] - 1 : 10;
    return {
      view: 'strip',
      max: stripMax(max, pool),
      steps: [
        { say: `Tu sais compter jusqu'à 10. Aujourd'hui, on va jusqu'à ${max} !` },
        ...stripSteps(1, max, 100),
        // La deuxième fois, une pause après chaque nombre pour que l'enfant répète.
        { say: 'Maintenant, répète après moi.', marks: range(1, from) },
        ...stripSteps(from, max, 1400),
        { say: 'Bravo ! À toi de jouer.', marks: range(1, max) },
      ],
    };
  },
  dix: (stage, pool) => ({
    view: 'dix',
    emoji: '🍎',
    steps: [
      { say: 'Voilà une boîte de 10. Elle est pleine.', lit: 10 },
      ...toLearn(stage, pool).map((n) => ({ say: `10, et encore ${n - 10}, ça fait ${n}.`, units: n - 10, lit: n, big: n, pause: 700 })),
      { say: 'À toi de jouer !', units: topOf(stage, pool) - 10, lit: topOf(stage, pool) },
    ],
  }),
  lire: (stage, pool) => ({
    view: 'dix',
    emoji: '🔵',
    steps: [
      { say: 'Regarde comment on écrit les nombres.', lit: 10, big: 10 },
      ...toLearn(stage, pool).map((n) => ({ say: `${n} : un ${String(n)[0]}, puis un ${String(n)[1]}.`, units: n - 10, lit: n, big: n, pause: 700 })),
    ],
  }),
  compter: (stage, pool) => {
    const n = topOf(stage, pool);
    return {
      view: 'count',
      emoji: '🍓',
      n,
      digits: true,
      steps: [
        { say: 'Pour bien compter, je montre chaque fraise une seule fois.' },
        ...range(1, n).map((x) => ({ say: String(x), lit: x })),
        { say: `Le dernier nombre que je dis, c'est la réponse : ${n} !`, lit: n, big: n },
      ],
    };
  },
  cache: (_stage, pool) => {
    const n = pool ? pool[Math.floor(pool.length / 2)] : 12;
    const wagons = numberWagons(n - 1, n + 1);
    return {
      view: 'train',
      wagons: numberWagons(n - 1, n + 1, n),
      steps: [
        { say: 'Oh ! Un nombre s’est caché.', lit: 1 },
        { say: `Je compte : ${n - 1}`, lit: 0 },
        { say: String(n), lit: 1, wagons },
        { say: String(n + 1), lit: 2, wagons },
        { say: `C’était le ${n} !`, lit: 1, wagons },
      ],
    };
  },
};

// Les leçons du petit train.
const mot = (m) => MOTS.find((x) => x.mot === m);
const LECONS_REPERES = {
  train: () => ({
    view: 'train',
    wagons: [{ emoji: '🐱' }, { emoji: '🐰' }, { emoji: '🐮' }],
    steps: [
      { say: 'Voilà le petit train. La locomotive est devant.' },
      { say: 'Le chat est le premier. C’est le début du train.', lit: 0, pause: 500 },
      { say: 'La vache est la dernière. C’est la fin du train.', lit: 2, pause: 500 },
      { say: 'Le chat est avant le lapin.', lit: 0, pause: 500 },
      { say: 'La vache est après le lapin.', lit: 2 },
    ],
  }),
  histoire: () => ({
    view: 'train',
    wagons: HISTOIRES[0].map((x) => ({ emoji: x.emoji })),
    steps: [
      { say: 'D’abord, il y a l’œuf.', lit: 0 },
      { say: 'Ensuite, le poussin sort.', lit: 1 },
      { say: 'Et à la fin, il devient une poule.', lit: 2, pause: 500 },
      { say: 'L’œuf, c’est avant le poussin.', lit: 0, pause: 500 },
      { say: 'La poule, c’est après le poussin.', lit: 2 },
    ],
  }),
  debutFin: () => ({
    view: 'train',
    wagons: [{ text: 'LA' }, { text: 'PIN' }],
    steps: [
      { say: 'Un mot, c’est comme un petit train. Écoute : lapin.' },
      { say: 'la', lit: 0, slow: true, pause: 300 },
      { say: 'pin', lit: 1, slow: true, pause: 500 },
      { say: 'Je dis « la » en premier : c’est le début du mot.', lit: 0, pause: 500 },
      { say: 'Je dis « pin » en dernier : c’est la fin du mot.', lit: 1 },
    ],
  }),
  pareil: (stage) => {
    const [side, wagons, a, b, c] = stage === 0
      ? ['fin', wagonsRime, mot('lapin'), mot('sapin'), mot('vélo')]
      : ['debut', (m) => wagonsDebut(m, premierMorceau(m).length), mot('bateau'), mot('ballon'), mot('lapin')];
    const rows = (...ms) => ms.map((m) => ({ emoji: m.emoji, wagons: wagons(m) }));
    const verb = side === 'fin' ? 'finit' : 'commence';
    return {
      view: 'trains',
      side,
      rows: rows(a, b),
      steps: [
        { say: a.mot, slow: true, on: 0 },
        { say: b.mot, slow: true, on: 1 },
        { say: `${a.mot}, ${b.mot} : ça ${verb} pareil !`, mark: true, pause: 600 },
        { say: `${a.mot}, ${c.mot} : ça ne ${verb} pas pareil.`, mark: true, rows: rows(a, c) },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// Le programme
// ---------------------------------------------------------------------------

const mod = (id, title, emoji, make, more) => ({ id, title, emoji, make, ...more });

const nombresChoisis = (ctx) => chosenNumbers(ctx?.numbers);
// Le 20 ne peut pas être caché : il faudrait montrer le 21.
const nombresACacher = (ctx) => chosenNumbers(ctx?.numbers?.filter((n) => n < 20));

const GS_DOMAINS = [
  {
    id: 'reperes',
    title: 'Avant, après, début, fin',
    emoji: '🚂',
    color: 'vert',
    modules: [
      mod('gs-train', 'Le petit train', '🚂', qTrain, { lesson: LECONS_REPERES.train }),
      mod('gs-histoire', 'L’histoire dans l’ordre', '🐣', qHistoire, { lesson: LECONS_REPERES.histoire }),
      mod('gs-debut-fin', 'Le début et la fin du mot', '🚃', qDebutFin, { lesson: LECONS_REPERES.debutFin }),
      mod('gs-pareil', 'Pareil ou pas pareil ?', '👍', qPareil, { lesson: LECONS_REPERES.pareil, after: 'gs-debut-fin' }),
    ],
  },
  {
    id: 'langage',
    title: 'Les lettres et les sons',
    emoji: '🔤',
    color: 'orange',
    modules: [
      mod('gs-prenom', 'Mon prénom', '🧒', qPrenom),
      mod('gs-lettres', 'Les lettres', '🔠', qLettre),
      mod('gs-premiere-lettre', 'La première lettre', '🅰️', qPremiereLettre),
      mod('gs-son-debut', 'Le son du début', '👂', qSonDebut, { after: 'gs-debut-fin' }),
      mod('gs-rimes', 'Les rimes', '🎵', qRime, { after: 'gs-pareil' }),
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
    ],
  },
  {
    id: 'vingt',
    title: 'Compter jusqu’à 20',
    emoji: '🌟',
    color: 'bleu',
    modules: [
      mod('gs-suite-20', 'La suite des nombres', '🎶', qSuite, { pool: nombresChoisis, lesson: LECONS_20.suite, after: 'gs-compter-10' }),
      mod('gs-dix-et', 'Dix et encore…', '📦', qDixEt, { pool: nombresChoisis, lesson: LECONS_20.dix, after: 'gs-suite-20' }),
      mod('gs-lire-20', 'Je reconnais les nombres', '👀', qLire20, { pool: nombresChoisis, lesson: LECONS_20.lire, after: 'gs-dix-et' }),
      mod('gs-compter-20', 'Je compte jusqu’à 20', '🍓', (s, c) => qCompter(s, c, { min: 11, maxes: PALIERS.map((p) => p[1]) }), { pool: nombresChoisis, lesson: LECONS_20.compter, after: 'gs-suite-20' }),
      mod('gs-cache-20', 'Le nombre caché', '🙈', qCache, { pool: nombresACacher, ready: (ctx) => !nombresChoisis(ctx) || Boolean(nombresACacher(ctx)), lesson: LECONS_20.cache, after: 'gs-lire-20' }),
    ],
  },
];

export const GS = createParcours({ key: 'gs', name: 'Grande section', domains: GS_DOMAINS, sessionLength: 6, retryMax: 3 });
