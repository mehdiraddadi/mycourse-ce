// Semaine type, écrite à la main à partir des fiches de classe (étape 1).
// À l'étape 4, ce fichier sera produit par l'IA à partir des photos du lundi.
import { generators } from '../lib/generators.js';
import { numberToWords } from '../lib/numbers.js';
import { pick, sample, shuffle } from '../lib/random.js';

// ---------------------------------------------------------------------------
// Contenus des fiches
// ---------------------------------------------------------------------------

const B_SYLLABLES = [
  ['ba'], ['bar'], ['bi'], ['bir', 'bire'], ['be', 'beu'], ['rub', 'rube'], ['bur', 'bure'], ['bor', 'bore'],
  ['rob', 'robe'], ['bri'], ['bre', 'breu'], ['bra'], ['bla'], ['bli'], ['ble', 'bleu'], ['bé'], ['bac'],
].map(([text, say]) => ({ text, say }));

const B_WORDS = [
  'un bébé', 'une bête', 'une branche', 'blanche', 'blanc', 'une biche',
  'un hibou', 'une cabane', 'un cube', 'une robe', 'un arbre', 'tomber',
];

const HIBOU_TEXT = [
  'Le hibou est un oiseau qui chasse la nuit.',
  'Il a un bec crochu et des yeux brillants.',
  "Il se perche sur la branche basse d'un arbre pour observer ses proies : des souris, des insectes et des petits oiseaux.",
  'Le hibou a de belles plumes brunes.',
  'Il vole sans bruit.',
  "C'est chouette !",
];

const SHOPS = [
  { shop: 'la boulangerie', m: 'le boulanger', f: 'la boulangère', product: 'le pain', buy: 'du pain' },
  { shop: 'la pâtisserie', m: 'le pâtissier', f: 'la pâtissière', product: 'le gâteau', buy: 'un gâteau' },
  { shop: 'la boucherie', m: 'le boucher', f: 'la bouchère', product: 'la viande', buy: 'de la viande' },
  { shop: "l'épicerie", m: "l'épicier", f: "l'épicière", product: "l'alimentation", buy: 'des pâtes et du riz' },
  { shop: 'la fromagerie', m: 'le fromager', f: 'la fromagère', product: 'le fromage', buy: 'du fromage' },
  { shop: 'la poissonnerie', m: 'le poissonnier', f: 'la poissonnière', product: 'le poisson', buy: 'du poisson' },
  { shop: 'le magasin de fleurs', m: 'le fleuriste', f: 'la fleuriste', product: 'la fleur', buy: 'des fleurs' },
  { shop: 'la bijouterie', m: 'le bijoutier', f: 'la bijoutière', product: 'le bijou', buy: 'un bijou' },
  { shop: 'la librairie', m: 'le libraire', f: 'la libraire', product: 'le livre', buy: 'un livre' },
];

const at = (place) =>
  place.startsWith('le ') ? 'au ' + place.slice(3) : 'à ' + place;

// ---------------------------------------------------------------------------
// Leçons (écran « Je découvre »)
// ---------------------------------------------------------------------------

export const chapters = [
  {
    id: 'lettre-b',
    subject: 'fr',
    emoji: '🦉',
    title: 'Dictée 4 : la lettre b',
    pages: [
      [
        { t: 'big', text: 'b  B' },
        { t: 'say', text: 'La lettre b fait le son [b], comme dans « bébé » et « hibou ».', speech: 'La lettre b fait le son b, comme dans bébé et hibou.' },
      ],
      [
        { t: 'say', text: 'Lis les syllabes. Touche une syllabe pour l’entendre.' },
        { t: 'chips', items: B_SYLLABLES },
      ],
      [
        { t: 'say', text: 'Ces mots ont un b qu’on entend :' },
        { t: 'chips', items: B_WORDS.map((text) => ({ text })) },
        { t: 'say', text: 'Attention ! Dans « le plomb », le b ne s’entend pas, mais il s’écrit.', speech: 'Attention ! Dans le plomb, le b ne s’entend pas, mais il s’écrit.' },
        { t: 'chips', items: [{ text: 'le plomb' }], tone: 'warn' },
      ],
      [
        { t: 'say', text: 'Écoute le texte de la dictée. Touche une phrase pour la réentendre.' },
        { t: 'story', title: 'Le hibou', sentences: HIBOU_TEXT },
      ],
    ],
  },
  {
    id: 'magasins',
    subject: 'fr',
    emoji: '🥖',
    title: 'Mémo des mots : les magasins',
    pages: [
      [
        { t: 'say', text: 'Dans la ville, il y a des magasins. Dans chaque magasin, quelqu’un travaille et vend des produits.' },
        { t: 'table', head: ['Magasin', 'Métier', 'Produit'], rows: SHOPS.slice(0, 5).map((s) => [s.shop, `${s.m}, ${s.f}`, s.product]) },
      ],
      [
        { t: 'table', head: ['Magasin', 'Métier', 'Produit'], rows: SHOPS.slice(5).map((s) => [s.shop, s.m === 'le fleuriste' || s.m === 'le libraire' ? s.m.replace('le ', 'le/la ') : `${s.m}, ${s.f}`, s.product]) },
      ],
      [
        { t: 'say', text: 'Un métier se dit pour un homme et pour une femme :' },
        { t: 'chips', items: ['le boulanger → la boulangère', 'le boucher → la bouchère', 'le pâtissier → la pâtissière'].map((text) => ({ text, say: text.replace('→', ', ') })) },
        { t: 'say', text: 'Attention : la boulangerie, c’est le magasin. La boulangère, c’est la personne.' },
      ],
    ],
  },
  {
    id: 'nombres-999',
    subject: 'maths',
    emoji: '🔢',
    title: 'Les nombres jusqu’à 999',
    pages: [
      [
        { t: 'say', text: 'Une centaine, c’est dix dizaines. C’est aussi cent unités.' },
        { t: 'blocks', c: 1, d: 0, u: 0, caption: '1 centaine = 10 dizaines = 100 unités' },
      ],
      [
        { t: 'big', text: '246' },
        { t: 'blocks', c: 2, d: 4, u: 6 },
        { t: 'say', text: '246, c’est 2 centaines, 4 dizaines et 6 unités. C’est aussi 24 dizaines et 6 unités.' },
      ],
      [
        { t: 'say', text: 'J’écris les nombres en lettres. Tous les mots sont reliés par des traits d’union.' },
        { t: 'chips', items: [706, 150, 184, 200, 203].map((n) => ({ text: `${n} : ${numberToWords(n)}`, say: String(n) })) },
        { t: 'say', text: 'On ne dit pas « un-cent » mais « cent ». Cent prend un s quand rien ne le suit : deux-cents, mais deux-cent-trois.', speech: 'On ne dit pas un cent, mais cent. Cent prend un s quand rien ne le suit : deux cents, mais deux cent trois.' },
      ],
      [
        { t: 'say', text: 'Pour comparer, je regarde d’abord les centaines, puis les dizaines, puis les unités.' },
        { t: 'big', text: '329 > 324' },
        { t: 'say', text: 'Même nombre de centaines, même nombre de dizaines. 9 unités, c’est plus que 4 unités. Donc 329 est plus grand que 324.' },
      ],
    ],
  },
  {
    id: 'ajouter-9',
    subject: 'maths',
    emoji: '🧮',
    title: 'Ajouter 9, 19, 29 et des centaines',
    pages: [
      [
        { t: 'say', text: 'Pour ajouter 9, j’ajoute 10 puis j’enlève 1.' },
        { t: 'jump', start: 17, steps: [10, -1] },
        { t: 'big', text: '17 + 9 = 26' },
      ],
      [
        { t: 'say', text: 'Pour ajouter 19, j’ajoute 20 puis j’enlève 1.' },
        { t: 'jump', start: 36, steps: [20, -1] },
        { t: 'big', text: '36 + 19 = 55' },
      ],
      [
        { t: 'say', text: 'Pour ajouter 29, j’ajoute 30 puis j’enlève 1.' },
        { t: 'jump', start: 54, steps: [30, -1] },
        { t: 'big', text: '54 + 29 = 83' },
      ],
      [
        { t: 'say', text: 'Ajouter 300, c’est ajouter 3 centaines.' },
        { t: 'big', text: '409 + 300 = 709' },
        { t: 'say', text: '409, c’est 4 centaines et 9 unités. 4 centaines plus 3 centaines, ça fait 7 centaines. Donc 709.' },
      ],
    ],
  },
];

// ---------------------------------------------------------------------------
// Compétences : chacune fabrique une question différente à chaque appel.
// Chaque question a une clé stable (pour retrouver les questions ratées).
// ---------------------------------------------------------------------------

const choice = (fields) => ({ type: 'choice', ...fields, options: shuffle(fields.options) });

const withoutArticle = (w) => w.replace(/^(un|une|le|la|l’|l')\s*/, '');

export const skills = {
  // ----- Français : dictée -----
  'b-ecoute': {
    subject: 'fr',
    label: 'Reconnaître l’orthographe d’un mot avec b',
    make() {
      const [word, wrong] = pick([
        ['une cabane', ['une capane', 'une cadane']],
        ['un hibou', ['un hipou', 'un hidou']],
        ['une biche', ['une piche', 'une diche']],
        ['tomber', ['tonber', 'tomper']],
        ['une branche', ['une pranche', 'une brenche']],
        ['un arbre', ['un arpre', 'un ardre']],
        ['blanc', ['blan', 'plan']],
        ['une robe', ['une rope', 'une rode']],
        ['un bébé', ['un pébé', 'un bédé']],
      ]);
      return choice({
        key: word,
        prompt: 'Écoute le mot. Touche le mot bien écrit.',
        listen: word,
        options: [word, ...wrong],
        answer: word,
        layout: 'column',
      });
    },
  },
  'b-complete': {
    subject: 'fr',
    label: 'Compléter un mot (b, p, ph, m devant b)',
    make() {
      const it = pick([
        { before: 'un hi', after: 'ou', options: ['b', 'p', 'd'], answer: 'b', word: 'un hibou' },
        { before: 'une ro', after: 'e', options: ['b', 'p', 'd'], answer: 'b', word: 'une robe' },
        { before: 'un cu', after: 'e', options: ['b', 'p', 'q'], answer: 'b', word: 'un cube' },
        { before: 'une ', after: 'iche', options: ['b', 'p', 'd'], answer: 'b', word: 'une biche' },
        { before: 'une ca', after: 'ane', options: ['b', 'p', 'd'], answer: 'b', word: 'une cabane' },
        { before: 'un ar', after: 're', options: ['b', 'p', 'd'], answer: 'b', word: 'un arbre' },
        { before: 'to', after: 'ber', options: ['m', 'n'], answer: 'm', word: 'tomber', explain: 'Devant b, on écrit m : tomber.' },
        { before: 'le plom', after: '', options: ['b', 'p', 'rien'], answer: 'b', word: 'le plomb', explain: 'Dans plomb, le b ne s’entend pas, mais il s’écrit !' },
        { before: 'a', after: 'eler', options: ['p', 'pp', 'ph'], answer: 'pp', word: 'appeler', explain: 'Appeler s’écrit avec deux p.' },
        { before: 'un élé', after: 'ant', options: ['f', 'ph', 'p'], answer: 'ph', word: 'un éléphant', explain: 'Dans éléphant, le son [f] s’écrit ph.' },
      ]);
      return { type: 'fill', key: it.word, prompt: 'Écoute le mot et complète-le.', listen: it.word, ...it, options: shuffle(it.options) };
    },
  },
  'b-muet': {
    subject: 'fr',
    label: 'Repérer la lettre muette (b, p)',
    make() {
      if (Math.random() < 0.5) {
        return choice({
          key: 'b-plomb',
          prompt: 'Dans quel mot le b ne s’entend pas ?',
          options: ['le plomb', ...sample(['une robe', 'un arbre', 'un cube', 'une cabane', 'un bébé'], 2)],
          answer: 'le plomb',
          explain: 'On écrit le plomb, mais on dit « plon ».',
        });
      }
      const answer = pick(['le loup', 'le coup', 'le champ', 'le galop', 'le sirop']);
      return choice({
        key: 'p-' + answer,
        prompt: 'Dans quel mot le p ne s’entend pas ?',
        options: [answer, ...sample(['le lapin', 'la poule', 'le repas', 'la poupée', 'petit'], 2)],
        answer,
        explain: 'Révision de la dictée 3 : à la fin de loup, coup, champ, galop et sirop, le p ne s’entend pas.',
      });
    },
  },
  'b-ecrire': {
    subject: 'fr',
    label: 'Écrire les mots de la dictée',
    make() {
      const word = pick(B_WORDS);
      return {
        type: 'dictee',
        key: word,
        prompt: 'Écoute et écris le mot.',
        text: word,
        accept: [word, withoutArticle(word)],
      };
    },
  },
  'b-phrase': {
    subject: 'fr',
    label: 'Écrire une phrase de la dictée',
    make() {
      const text = pick(['Le hibou vole sans bruit.', 'Il a un bec crochu.', 'Le hibou a de belles plumes brunes.']);
      return { type: 'dictee', key: text, prompt: 'Écoute et écris la phrase.', text, accept: [text], sentence: true };
    },
  },
  'b-texte': {
    subject: 'fr',
    label: 'Comprendre le texte du hibou',
    make() {
      const [q, answer, wrong] = pick([
        ['Quand le hibou chasse-t-il ?', 'la nuit', ['le matin', 'à midi']],
        ['Comment est le bec du hibou ?', 'crochu', ['droit', 'jaune']],
        ['Où se perche le hibou ?', 'sur une branche', ['sur un toit', 'dans l’eau']],
        ['Que mange le hibou ?', 'des souris', ['des carottes', 'du pain']],
        ['De quelle couleur sont ses plumes ?', 'brunes', ['bleues', 'rouges']],
        ['Comment vole le hibou ?', 'sans bruit', ['en criant', 'en chantant']],
      ]);
      return choice({
        key: q,
        prompt: q,
        story: HIBOU_TEXT,
        options: [answer, ...wrong],
        answer,
      });
    },
  },

  // ----- Français : vocabulaire « les magasins » -----
  'mag-ou': {
    subject: 'fr',
    label: 'Savoir dans quel magasin on achète',
    make() {
      const [s, ...others] = sample(SHOPS, 3);
      return choice({
        key: s.shop,
        prompt: `Où achète-t-on ${s.buy} ?`,
        options: [s.shop, ...others.map((o) => o.shop)],
        answer: s.shop,
      });
    },
  },
  'mag-qui': {
    subject: 'fr',
    label: 'Savoir qui travaille dans chaque magasin',
    make() {
      const [s, ...others] = sample(SHOPS, 3);
      return choice({
        key: s.shop,
        prompt: `Qui travaille ${at(s.shop)} ?`,
        options: [s.m, ...others.map((o) => o.m)],
        answer: s.m,
      });
    },
  },
  'mag-feminin': {
    subject: 'fr',
    label: 'Dire un métier au féminin',
    make() {
      const pool = SHOPS.filter((s) => s.m.replace('le ', '') !== s.f.replace('la ', ''));
      const [s, other] = sample(pool, 2);
      return choice({
        key: s.m,
        prompt: `${s.m[0].toUpperCase() + s.m.slice(1)} est un homme. Et pour une femme, on dit… ?`,
        options: [s.f, s.shop, other.f],
        answer: s.f,
        explain: `${s.shop[0].toUpperCase() + s.shop.slice(1)}, c’est le magasin. ${s.f[0].toUpperCase() + s.f.slice(1)}, c’est la personne.`,
        layout: 'column',
      });
    },
  },
  'mag-trier': {
    subject: 'fr',
    label: 'Trier les mots : magasin, métier, produit',
    make() {
      const rows = sample(SHOPS, 6);
      const chips = shuffle([
        ...rows.slice(0, 2).map((s) => ({ text: s.shop, col: 'shop' })),
        ...rows.slice(2, 4).map((s) => ({ text: pick([s.m, s.f]), col: 'job' })),
        ...rows.slice(4, 6).map((s) => ({ text: s.product, col: 'product' })),
      ]);
      return {
        type: 'sort',
        key: chips.map((c) => c.text).sort().join('|'),
        prompt: 'Range chaque mot dans la bonne colonne.',
        say: 'Range chaque mot dans la bonne colonne : magasin, métier ou produit.',
        columns: [
          { id: 'shop', label: 'Magasin' },
          { id: 'job', label: 'Métier' },
          { id: 'product', label: 'Produit' },
        ],
        chips,
      };
    },
  },
  'mag-intrus': {
    subject: 'fr',
    label: 'Trouver l’intrus',
    make() {
      const rows = sample(SHOPS, 4);
      const intruder = pick([rows[3].m, rows[3].product]);
      return choice({
        key: intruder,
        prompt: 'Trouve l’intrus : quel mot n’est pas un magasin ?',
        options: [...rows.slice(0, 3).map((s) => s.shop), intruder],
        answer: intruder,
        layout: 'column',
      });
    },
  },

  // ----- Maths -----
  'nb-blocs': { subject: 'maths', label: 'Lire un nombre représenté avec des centaines, dizaines, unités', make: () => generators.number_blocks({ max: 699 }) },
  'nb-chiffre': { subject: 'maths', label: 'Trouver le chiffre des centaines, dizaines ou unités', make: () => generators.digit_value({ max: 999 }) },
  'nb-lettres': { subject: 'maths', label: 'Écrire un nombre en lettres', make: () => generators.number_to_words({ max: 999 }) },
  'nb-ecrire': { subject: 'maths', label: 'Écrire en chiffres un nombre donné en lettres', make: () => generators.words_to_number({ max: 999 }) },
  'nb-comparer': { subject: 'maths', label: 'Comparer deux nombres (<, >, =)', make: () => generators.compare_numbers({ max: 999 }) },
  'nb-ranger': { subject: 'maths', label: 'Ranger des nombres dans l’ordre', make: () => generators.order_numbers({ max: 999 }) },
  'calc-9-19-29': { subject: 'maths', label: 'Ajouter 9, 19 ou 29', make: () => generators.add_9_19_29() },
  'calc-centaines': { subject: 'maths', label: 'Ajouter ou enlever des centaines', make: () => generators.add_sub_hundreds() },
  'calc-complement': { subject: 'maths', label: 'Compléments à 10 et à la dizaine (révision)', make: () => generators.complements() },
};

// ---------------------------------------------------------------------------
// La semaine
// ---------------------------------------------------------------------------

// Semaine d'exemple, montrée tant que le parent n'a pas encore créé de semaine.
export const week = {
  id: 'exemple',
  example: true,
  title: 'Semaine d’exemple',
  evaluationDate: '2026-12-18',
  evaluationLabel: 'vendredi 18 décembre',
  chapters,
  skills,
  steps: [
    { id: 'decouverte', day: 'Lundi', title: 'Je découvre les leçons', emoji: '📖', kind: 'lessons' },
    {
      id: 'e1', day: 'Mardi', title: 'Entraînement 1', emoji: '✏️', kind: 'practice',
      plan: [['b-ecoute', 2], ['b-complete', 2], ['nb-blocs', 2], ['calc-9-19-29', 2]],
    },
    {
      id: 'e2', day: 'Mercredi', title: 'Entraînement 2', emoji: '🛒', kind: 'practice',
      plan: [['mag-ou', 1], ['mag-qui', 1], ['mag-feminin', 1], ['mag-trier', 1], ['nb-lettres', 1], ['nb-comparer', 1], ['calc-9-19-29', 2]],
    },
    {
      id: 'e3', day: 'Jeudi', title: 'Entraînement 3', emoji: '🚀', kind: 'practice',
      plan: [['b-ecrire', 2], ['b-texte', 1], ['b-muet', 1], ['mag-intrus', 1], ['nb-ranger', 1], ['nb-ecrire', 1], ['calc-centaines', 1], ['calc-complement', 1]],
    },
    {
      id: 'blanche', day: 'Avant l’évaluation', title: 'Évaluation blanche', emoji: '🏆', kind: 'exam',
      plan: [
        ['b-ecrire', 2], ['b-phrase', 1], ['b-complete', 1], ['b-muet', 1], ['b-texte', 1],
        ['mag-ou', 1], ['mag-feminin', 1], ['mag-trier', 1],
        ['nb-blocs', 1], ['nb-lettres', 1], ['nb-comparer', 1], ['nb-ranger', 1],
        ['calc-9-19-29', 2], ['calc-centaines', 1],
      ],
    },
  ],
};
