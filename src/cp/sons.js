// Les sons du CP, dans l'ordre où on les apprend le plus souvent. Le parent coche ceux déjà vus en classe.
//   id    : ce qui est enregistré dans les réglages (ne pas renommer).
//   label : comment le son est écrit dans l'espace parent ; ex : un mot pour le reconnaître.
//   phon  : le son entendu ; deux écritures du même son (o, au, eau) ont le même phon.
const s = (id, ex, phon = id, label = id) => ({ id, ex, phon, label });

export const GROUPES_SONS = [
  { id: 'voyelles', title: 'Les voyelles', sons: [s('a', 'lama'), s('i', 'lit'), s('o', 'moto'), s('u', 'lune'), s('é', 'vélo'), s('e', 'renard', 'eu')] },
  { id: 'consonnes1', title: 'Premières consonnes', sons: [s('l', 'lune'), s('r', 'rat'), s('m', 'moto'), s('s', 'sac'), s('p', 'pomme'), s('t', 'tomate')] },
  { id: 'consonnes2', title: 'Autres consonnes', sons: [s('n', 'lune'), s('d', 'dé'), s('v', 'vélo'), s('f', 'fusée'), s('ch', 'chat'), s('j', 'jus'), s('b', 'bus'), s('c', 'canard', 'k'), s('g', 'gâteau'), s('z', 'zèbre')] },
  { id: 'deux-lettres', title: 'Sons à deux lettres', sons: [s('ou', 'loup'), s('on', 'mouton'), s('an', 'panda', 'an', 'an, en'), s('in', 'lapin'), s('oi', 'poire'), s('è', 'zèbre', 'è', 'è, ê')] },
  { id: 'meme-son', title: 'Autres écritures', sons: [s('au', 'dauphin', 'o'), s('eau', 'bateau', 'o'), s('ai', 'fraise', 'è'), s('eu', 'fleur'), s('qu', 'requin', 'k'), s('k', 'koala', 'k'), s('ph', 'photo', 'f'), s('ette', 'serpent', 'è', 'e qui fait è')] },
  { id: 'difficiles', title: 'Sons plus difficiles', sons: [s('c-doux', 'citron', 's', 'c qui fait s'), s('g-doux', 'girafe', 'j', 'g qui fait j'), s('s-z', 'rose', 'z', 's qui fait z'), s('gu', 'guitare', 'g'), s('gn', 'champignon'), s('ain', 'train', 'in'), s('ien', 'chien'), s('eil', 'soleil')] },
];

export const SONS = GROUPES_SONS.flatMap((g) => g.sons);
export const SON = Object.fromEntries(SONS.map((x) => [x.id, x]));

// Tant que le parent n'a rien coché : les voyelles et les premières consonnes.
export const SONS_DEPART = GROUPES_SONS.slice(0, 2).flatMap((g) => g.sons.map((x) => x.id));

export const knownSounds = (saved) => new Set(Array.isArray(saved) ? saved : SONS_DEPART);
