// Les mots-images de la grande section : un emoji que l'enfant reconnaît sans savoir lire.
// syl  : nombre de syllabes à l'oral (comme en classe : « pomme » = 1, le e final ne compte pas) ; 0 = ambigu, pas utilisé.
// son  : son du début du mot (à l'oral : « citron » commence par s, « chat » par ch) ; '' = pas utilisé.
// rime : son de la fin du mot, pour les rimes ; '' = pas utilisé.
const w = (emoji, mot, syl, son, rime = '') => ({ emoji, mot, syl, son, rime });

export const MOTS = [
  w('🐱', 'chat', 1, 'ch', 'a'),
  w('🐶', 'chien', 1, 'ch'),
  w('🐴', 'cheval', 2, 'ch'),
  w('🏰', 'château', 2, 'ch', 'o'),
  w('🦉', 'chouette', 2, 'ch', 'ette'),
  w('🧦', 'chaussette', 2, 'ch', 'ette'),
  w('🐰', 'lapin', 2, 'l', 'in'),
  w('🌙', 'lune', 1, 'l'),
  w('🛏️', 'lit', 1, 'l', 'i'),
  w('👓', 'lunettes', 2, 'l', 'ette'),
  w('🍋', 'citron', 2, 's', 'on'),
  w('🐍', 'serpent', 2, 's'),
  w('☀️', 'soleil', 2, 's'),
  w('🐭', 'souris', 2, 's', 'i'),
  w('🌲', 'sapin', 2, 's', 'in'),
  w('🏠', 'maison', 2, 'm', 'on'),
  w('🏍️', 'moto', 2, 'm', 'o'),
  w('🐑', 'mouton', 2, 'm', 'on'),
  w('✋', 'main', 1, 'm', 'in'),
  w('🔨', 'marteau', 2, 'm', 'o'),
  w('🍎', 'pomme', 1, 'p'),
  w('🐟', 'poisson', 2, 'p', 'on'),
  w('🐧', 'pingouin', 2, 'p'),
  w('🍞', 'pain', 1, 'p', 'in'),
  w('☂️', 'parapluie', 3, 'p', 'i'),
  w('🦋', 'papillon', 3, 'p', 'on'),
  w('🍕', 'pizza', 2, 'p', 'a'),
  w('🎈', 'ballon', 2, 'b', 'on'),
  w('⛵', 'bateau', 2, 'b', 'o'),
  w('🍌', 'banane', 2, 'b'),
  w('🚲', 'vélo', 2, 'v', 'o'),
  w('🚗', 'voiture', 2, 'v'),
  w('🐮', 'vache', 1, 'v'),
  w('🐷', 'cochon', 2, 'k', 'on'),
  w('🦆', 'canard', 2, 'k'),
  w('🐊', 'crocodile', 3, 'k'),
  w('🥕', 'carotte', 2, 'k'),
  w('🎁', 'cadeau', 2, 'k', 'o'),
  w('🦀', 'crabe', 1, 'k'),
  w('👑', 'couronne', 2, 'k'),
  w('🎂', 'gâteau', 2, 'g', 'o'),
  w('🎸', 'guitare', 2, 'g'),
  w('🦍', 'gorille', 2, 'g'),
  w('🦒', 'girafe', 2, 'j'),
  w('🚂', 'train', 1, 't', 'in'),
  w('🐢', 'tortue', 2, 't'),
  w('🍅', 'tomate', 2, 't'),
  w('🎺', 'trompette', 2, 't', 'ette'),
  w('🍴', 'fourchette', 2, 'f', 'ette'),
  w('🚀', 'fusée', 2, 'f'),
  w('🌸', 'fleur', 1, 'f'),
  w('🍓', 'fraise', 1, 'f'),
  w('🍇', 'raisin', 2, 'r', 'in'),
  w('🦊', 'renard', 2, 'r'),
  w('🌹', 'rose', 1, 'r'),
  w('🤖', 'robot', 2, 'r', 'o'),
  w('🦷', 'dent', 1, 'd'),
  w('🎲', 'dé', 1, 'd'),
  w('🦕', 'dinosaure', 3, 'd'),
  w('🐬', 'dauphin', 2, 'd', 'in'),
  w('🐘', 'éléphant', 3, 'é'),
  w('🍍', 'ananas', 3, 'a'),
  w('✈️', 'avion', 2, 'a', 'on'),
  w('🐝', 'abeille', 2, 'a'),
  w('🌈', 'arc-en-ciel', 3, 'a'),
  w('🐌', 'escargot', 3, '', 'o'),
  w('🐦', 'oiseau', 2, '', 'o'),
  w('🐸', 'grenouille', 0, 'g'),
];

// Mots dont la première lettre se reconnaît bien (pas d'accent, pas de lettre muette au début).
export const MOTS_LETTRE = MOTS.filter((m) => /^[a-z]/.test(m.mot) && m.mot !== 'arc-en-ciel');

// Le nom des lettres, pour la synthèse vocale (lire « B » seul donne parfois un son bizarre).
export const NOMS_LETTRES = {
  A: 'a', B: 'bé', C: 'cé', D: 'dé', E: 'e', F: 'èfe', G: 'jé', H: 'ache', I: 'i', J: 'ji', K: 'ka', L: 'èle', M: 'ème',
  N: 'ène', O: 'o', P: 'pé', Q: 'ku', R: 'ère', S: 'èsse', T: 'té', U: 'u', V: 'vé', W: 'double vé', X: 'ixe', Y: 'i grec', Z: 'zède',
};

export const ALPHABET = Object.keys(NOMS_LETTRES);

// Lettres qui se ressemblent : on les évite ensemble au début, on les mélange quand l'enfant progresse.
export const LETTRES_PROCHES = { E: 'F', F: 'E', M: 'N', N: 'M', O: 'Q', Q: 'O', P: 'R', R: 'P', B: 'D', D: 'B', U: 'V', V: 'U', I: 'J', J: 'I', C: 'G', G: 'C' };

// Prénoms proposés à côté de celui de l'enfant (« Trouve ton prénom »).
export const PRENOMS = ['LÉO', 'EMMA', 'NOAH', 'JADE', 'HUGO', 'LOUISE', 'TOM', 'ALICE', 'SACHA', 'INÈS', 'MAËL', 'ROSE', 'ADAM', 'LINA', 'GABIN', 'ZOÉ'];

// Objets à compter : de gros emojis bien distincts.
export const OBJETS = ['🍎', '⭐', '🎈', '🐟', '🌸', '🍓', '🐞', '🚗', '🦆', '🍪', '🐣', '🧸'];
