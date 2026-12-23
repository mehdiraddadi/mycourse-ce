// Les mots du CP, découpés en sons pour savoir lesquels l'enfant peut déjà lire.
// Découpage : les morceaux sont séparés par un point.
//   « _t »   lettre qu'on n'entend pas (affichée en gris) ;
//   « s=s-z » écrit « s », mais il faut avoir appris le son « s-z » (voir sons.js) ;
//   lettre doublée (mm, tt…) : comme la lettre simple.
const ACCENTS = { â: 'a', î: 'i', ê: 'è', ô: 'o' };

function parse(code) {
  return code.split('.').map((part) => {
    if (part[0] === '_') return { text: part.slice(1), silent: true };
    const [text, id] = part.split('=');
    const simple = text.length === 2 && text[0] === text[1] ? text[0] : text;
    return { text, son: id ?? ACCENTS[simple] ?? simple };
  });
}

const w = (emoji, code, art) => {
  const parts = parse(code);
  return { emoji, art, parts, mot: parts.map((p) => p.text).join('') };
};

export const MOTS = [
  // Lisibles dès les premiers sons.
  w('🛏️', 'l.i._t', 'un'), w('🏍️', 'm.o.t.o', 'une'), w('🐢', 't.o.r.t.u._e', 'une'), w('🍅', 't.o.m.a.t._e', 'une'),
  w('🍎', 'p.o.mm._e', 'une'), w('🐀', 'r.a._t', 'un'), w('☂️', 'p.a.r.a.p.l.u.i._e', 'un'), w('🏝️', 'î.l._e', 'une'),
  w('🔋', 'p.i.l._e', 'une'), w('🥔', 'p.a.t.a.t._e', 'une'), w('☕', 't.a.ss._e', 'une'), w('🚇', 'm.é.t.r.o', 'un'),
  w('🥧', 't.a.r.t._e', 'une'), w('🦙', 'l.a.m.a', 'un'), w('🍚', 'r.i._z', 'du'),
  // Autres consonnes.
  w('🌙', 'l.u.n._e', 'une'), w('🍌', 'b.a.n.a.n._e', 'une'), w('🚲', 'v.é.l.o', 'un'), w('🐮', 'v.a.ch._e', 'une'),
  w('🐱', 'ch.a._t', 'un'), w('🐴', 'ch.e.v.a.l', 'un'), w('🦆', 'c.a.n.a.r._d', 'un'), w('🐊', 'c.r.o.c.o.d.i.l._e', 'un'),
  w('🥕', 'c.a.r.o.tt._e', 'une'), w('🦀', 'c.r.a.b._e', 'un'), w('🦊', 'r.e.n.a.r._d', 'un'), w('🤖', 'r.o.b.o._t', 'un'),
  w('🎲', 'd.é', 'un'), w('🥗', 's.a.l.a.d._e', 'une'), w('🌵', 'c.a.c.t.u.s', 'un'), w('🏫', 'é.c.o.l._e', 'une'),
  w('🔑', 'c.l.é', 'une'), w('🎒', 's.a.c', 'un'), w('🚌', 'b.u.s', 'un'), w('👗', 'r.o.b._e', 'une'), w('🧃', 'j.u._s', 'un'),
  w('🐯', 't.i.g.r._e', 'un'), w('🔔', 'c.l.o.ch._e', 'une'), w('🦎', 'l.é.z.a.r._d', 'un'), w('🎹', 'p.i.a.n.o', 'un'),
  w('🍫', 'ch.o.c.o.l.a._t', 'un'), w('🐨', 'k.o.a.l.a', 'un'), w('🦓', 'z.è.b.r._e', 'un'),
  // Sons à deux lettres.
  w('🐰', 'l.a.p.in', 'un'), w('🌲', 's.a.p.in', 'un'), w('🐑', 'm.ou.t.on', 'un'), w('🐟', 'p.oi.ss.on', 'un'),
  w('🎈', 'b.a.ll.on', 'un'), w('🐷', 'c.o.ch.on', 'un'), w('👑', 'c.ou.r.o.nn._e', 'une'), w('🚗', 'v.oi.t.u.r._e', 'une'),
  w('🐺', 'l.ou._p', 'un'), w('🐻', 'ou.r.s', 'un'), w('🦁', 'l.i.on', 'un'), w('✈️', 'a.v.i.on', 'un'), w('🍬', 'b.on.b.on', 'un'),
  w('🍐', 'p.oi.r._e', 'une'), w('🐼', 'p.an.d.a', 'un'), w('🌋', 'v.o.l.c.an', 'un'), w('🐔', 'p.ou.l._e', 'une'),
  w('🐜', 'f.ou.r.m.i', 'une'), w('🍊', 'o.r.an.g=g-doux._e', 'une'), w('🦘', 'k.an.g.ou.r.ou', 'un'), w('🦷', 'd.en=an._t', 'une'),
  w('🐘', 'é.l.é.ph.an._t', 'un'), w('🥁', 't.am=an.b.ou.r', 'un'), w('🦵', 'j.am=an.b._e', 'une'), w('🦂', 's.c.o.r.p.i.on', 'un'),
  // Autres écritures et sons plus difficiles.
  w('🏰', 'ch.â.t.eau', 'un'), w('⛵', 'b.a.t.eau', 'un'), w('🎁', 'c.a.d.eau', 'un'), w('🎂', 'g.â.t.eau', 'un'), w('🔨', 'm.a.r.t.eau', 'un'),
  w('👞', 'ch.au.ss.u.r._e', 'une'), w('🌸', 'f.l.eu.r', 'une'), w('🧱', 'b.r.i.qu._e', 'une'), w('🦈', 'r.e.qu.in', 'un'),
  w('😷', 'm.a.s.qu._e', 'un'), w('📷', 'ph.o.t.o', 'une'), w('🐬', 'd.au.ph.in', 'un'), w('🐌', 'e=ette.s.c.a.r.g.o._t', 'un'),
  w('🐍', 's.e=ette.r.p.en=an._t', 'un'), w('🧦', 'ch.au.ss.e=ette.tt._e', 'une'), w('🍯', 'm.i.e=ette.l', 'du'),
  w('🍋', 'c=c-doux.i.t.r.on', 'un'), w('🍒', 'c=c-doux.e.r.i.s=s-z._e', 'une'), w('🐵', 's.in.g=g-doux._e', 'un'), w('🧀', 'f.r.o.m.a.g=g-doux._e', 'un'),
  w('🕯️', 'b.ou.g=g-doux.i._e', 'une'), w('🦒', 'g=g-doux.i.r.a.f._e', 'une'), w('🏠', 'm.ai.s=s-z.on', 'une'), w('🚀', 'f.u.s=s-z.é._e', 'une'),
  w('🍓', 'f.r.ai.s=s-z._e', 'une'), w('🍇', 'r.ai.s=s-z.in', 'du'), w('🌹', 'r.o.s=s-z._e', 'une'), w('🐦', 'oi.s=s-z.eau', 'un'),
  w('🦕', 'd.i.n.o.s=s-z.au.r._e', 'un'), w('🎸', 'gu.i.t.a.r._e', 'une'), w('🍄', 'ch.am=an.p.i.gn.on', 'un'), w('🚂', 't.r.ain', 'un'),
  w('🍞', 'p.ain', 'un'), w('✋', 'm.ain', 'une'), w('🐶', 'ch.ien', 'un'), w('☀️', 's.o.l.eil', 'un'), w('🐝', 'a.b.eill=eil._e', 'une'),
];

export const readable = (mot, known) => mot.parts.every((p) => p.silent || known.has(p.son));
export const readableWords = (known) => MOTS.filter((m) => readable(m, known));

// Les mots-outils se reconnaissent d'un coup d'œil, sans attendre d'en connaître tous les sons.
// dire : ce que la voix prononce quand le mot seul serait mal lu.
const o = (mot, phrase, dire = mot) => ({ mot, phrase, dire });
export const MOTS_OUTILS = [
  [o('le', 'le chat dort'), o('la', 'la lune brille'), o('un', 'un lapin'), o('une', 'une pomme'), o('il', 'il joue'), o('elle', 'elle chante'), o('et', 'papa et maman'), o('je', 'je mange')],
  [o('dans', 'il est dans la maison'), o('avec', 'je joue avec toi'), o('sur', 'il est sur la table'), o('pour', 'c’est pour toi'), o('mais', 'il est petit mais fort'), o('les', 'les enfants'), o('des', 'des bonbons'), o('qui', 'qui est là'), o('est', 'il est grand', 'ait')],
  [o('chez', 'je vais chez mamie'), o('sous', 'il est sous le lit'), o('très', 'il est très grand'), o('aussi', 'moi aussi'), o('comme', 'il est grand comme papa'), o('après', 'on joue après l’école'), o('avant', 'on se lave avant de manger'), o('toujours', 'il rit toujours'), o('petit', 'un petit chat')],
];
// Trop proches à l'oral pour être proposés ensemble.
export const OUTILS_PROCHES = [['et', 'est', 'mais', 'les', 'des']];

// Syllabes que la voix lit mal ou qui font un vilain mot : on ne les propose pas.
export const SYLLABES_EXCLUES = new Set(['jan', 'no', 'cu', 'con', 'pé', 'chi', 'bi', 'fé', 'don', 'von']);

// Lettres et sons que l'enfant confond souvent.
export const CONFUSIONS = [['b', 'd'], ['p', 'b'], ['t', 'd'], ['m', 'n'], ['f', 'v'], ['ch', 'j'], ['c', 'g'], ['ou', 'on'], ['on', 'an'], ['in', 'an']];
