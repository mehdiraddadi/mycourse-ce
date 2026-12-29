// Générateurs de questions de maths du CE2 (voir GENERATORS_CE2 dans server/api/generate.php).
// Limites du programme : fractions inférieures ou égales à 1, de dénominateur 12 au plus ; la virgule seulement pour les prix.
import { pick, randInt, sample, shuffle } from './random.js';

const expr = (text) => ({ kind: 'expr', text });
const choice = (prompt, show, answer, wrongs, explain, extra = {}) => ({
  type: 'choice', key: `${show}|${answer}`, prompt, show, answer, explain, ...extra,
  options: shuffle([answer, ...[...new Set(wrongs)].filter((w) => w !== answer).slice(0, 2)]),
});
const euros = (cents) => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')} €`;
const time = (min) => `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`;

// [grande unité, petite unité, combien de petites dans une grande, nom de la petite, nom de la grande]
const UNITS = [
  ['cm', 'mm', 10, 'millimètres', 'centimètres'], ['dm', 'cm', 10, 'centimètres', 'décimètres'], ['m', 'cm', 100, 'centimètres', 'mètres'],
  ['km', 'm', 1000, 'mètres', 'kilomètres'], ['kg', 'g', 1000, 'grammes', 'kilogrammes'], ['t', 'kg', 1000, 'kilogrammes', 'tonnes'],
  ['L', 'dL', 10, 'décilitres', 'litres'], ['L', 'cL', 100, 'centilitres', 'litres'],
];

export const generatorsCe2 = {
  ce2_times_10_100() {
    const k = pick([10, 100]);
    const n = randInt(2, k === 100 ? 99 : 480);
    return {
      type: 'number', key: `${n}x${k}`, prompt: 'Calcule.', say: `Combien font ${n} fois ${k} ?`, visual: expr(`${n} × ${k} = ?`), answer: n * k,
      explain: `Chaque chiffre prend une valeur ${k} fois plus grande : ${n * k}.`,
    };
  },

  ce2_times_tens() {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    return {
      type: 'number', key: `${a}x${b * 10}`, prompt: 'Calcule de tête.', say: `Combien font ${a} fois ${b * 10} ?`, visual: expr(`${a} × ${b * 10} = ?`), answer: a * b * 10,
      explain: `${a} × ${b} = ${a * b}, donc ${a} × ${b} dizaines = ${a * b} dizaines : ${a * b * 10}.`,
    };
  },

  ce2_times_split() {
    const n = randInt(1, 9) * 10 + randInt(1, 9);
    const k = randInt(3, 9);
    const tens = n - (n % 10);
    return {
      type: 'number', key: `${n}x${k}`, prompt: 'Calcule.', say: `Combien font ${n} fois ${k} ?`, visual: expr(`${n} × ${k} = ?`), answer: n * k,
      explain: `Je coupe ${n} en ${tens} + ${n % 10} : ${tens} × ${k} = ${tens * k} et ${n % 10} × ${k} = ${(n % 10) * k}. En tout, ${n * k}.`,
    };
  },

  ce2_share_remainder() {
    const d = randInt(2, 9);
    const q = randInt(2, 10);
    const r = randInt(1, d - 1);
    const n = d * q + r;
    const left = Math.random() < 0.5;
    const thing = pick(['billes', 'cartes', 'bonbons', 'perles']);
    return {
      type: 'number', key: `${n}:${d}-${left}`,
      prompt: left
        ? `${d} enfants se partagent ${n} ${thing} en parts égales, les plus grandes possible. Combien de ${thing} reste-t-il ?`
        : `${d} enfants se partagent ${n} ${thing} en parts égales, les plus grandes possible. Combien de ${thing} reçoit chaque enfant ?`,
      answer: left ? r : q, explain: `${d} × ${q} = ${d * q}, et ${n} − ${d * q} = ${r}. Chacun en reçoit ${q} et il en reste ${r}.`,
    };
  },

  ce2_equal_fractions() {
    const [n, d] = pick([[1, 2], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [1, 6]]);
    const k = randInt(2, Math.floor(12 / d));
    return choice(
      'Quelle fraction est égale à celle-ci ?', `${n * k}/${d * k}`, `${n}/${d}`,
      // Jamais une autre écriture de la bonne réponse.
      shuffle(['1/2', '1/3', '1/4', '2/3', '3/4', '1/5', '2/5'].filter((f) => f !== `${n}/${d}`)),
      `Un tout coupé en ${d * k} parts : ${n * k} parts, c’est autant que ${n}/${d}.`,
    );
  },

  ce2_compare_fractions() {
    const sameBottom = Math.random() < 0.6;
    const most = Math.random() < 0.6;
    let list;
    if (sameBottom) {
      const d = randInt(4, 12);
      list = sample(Array.from({ length: d - 1 }, (_, i) => i + 1), 3).sort((a, b) => a - b).map((n) => `${n}/${d}`);
    } else {
      const n = randInt(1, 3);
      list = sample(Array.from({ length: 12 - n }, (_, i) => n + 1 + i), 3).sort((a, b) => b - a).map((d) => `${n}/${d}`);
    }
    const answer = most ? list[2] : list[0];
    return {
      type: 'choice', key: list.join('-') + most, prompt: `Quelle est la plus ${most ? 'grande' : 'petite'} fraction ?`, options: shuffle(list), answer,
      explain: sameBottom ? 'Les parts sont de la même taille : je compare le nombre de parts.' : 'Il y a le même nombre de parts, mais plus on coupe en parts nombreuses, plus elles sont petites.',
    };
  },

  ce2_add_fractions() {
    const d = randInt(4, 12);
    const plus = Math.random() < 0.6;
    const a = plus ? randInt(1, d - 2) : randInt(2, d - 1);
    const b = plus ? randInt(1, d - a) : randInt(1, a - 1);
    const res = plus ? a + b : a - b;
    const sign = plus ? '+' : '−';
    return choice(
      'Calcule.', `${a}/${d} ${sign} ${b}/${d}`, `${res}/${d}`,
      // Pièges : additionner aussi les dénominateurs, se tromper d'une part.
      [plus ? `${res}/${d * 2}` : `${res + 1}/${d}`, res > 1 ? `${res - 1}/${d}` : `${res + 2}/${d}`],
      `Les parts sont de la même taille : ${a} ${sign} ${b} = ${res}, donc ${res}/${d}.`,
    );
  },

  ce2_convert_units() {
    const [big, small, k, smalls, bigs] = pick(UNITS);
    const n = randInt(2, 9);
    const down = Math.random() < 0.6;
    return {
      type: 'number', key: `${n}${big}${small}${down}`, prompt: down ? `Combien de ${smalls} y a-t-il dans ${n} ${bigs} ?` : `Combien de ${bigs} font ${n * k} ${smalls} ?`,
      visual: expr(down ? `${n} ${big} = ? ${small}` : `${n * k} ${small} = ? ${big}`), answer: down ? n * k : n,
      explain: `1 ${big} = ${k} ${small}, donc ${n} ${big} = ${n * k} ${small}.`,
    };
  },

  ce2_perimeter() {
    const a = randInt(4, 15);
    const b = randInt(2, a - 1);
    const kind = pick(['square', 'rectangle', 'triangle']);
    const c = randInt(a - b + 1, a);
    const [name, sides] = {
      square: [`un carré de ${a} cm de côté`, [a, a, a, a]],
      rectangle: [`un rectangle de ${a} cm de long et ${b} cm de large`, [a, b, a, b]],
      triangle: [`un triangle dont les côtés mesurent ${a} cm, ${b} cm et ${c} cm`, [a, b, c]],
    }[kind];
    const total = sides.reduce((x, y) => x + y, 0);
    return {
      type: 'number', key: `${kind}-${sides.join('-')}`, prompt: `Quel est le périmètre, en cm, d’${name} ?`, say: `Quel est le périmètre, en centimètres, d’${name.replace(/ cm/g, ' centimètres')} ?`,
      answer: total, explain: `Je fais le tour : ${sides.join(' + ')} = ${total} cm.`,
    };
  },

  ce2_money() {
    const plus = Math.random() < 0.55;
    const a = randInt(2, 15) * 100 + randInt(1, 19) * 5;
    const b = plus ? randInt(1, 9) * 100 + randInt(1, 19) * 5 : 0;
    const paid = Math.ceil((a + 1) / 1000) * 1000;
    const res = plus ? a + b : paid - a;
    // Pièges : un euro de trop ou en moins (la retenue), dix centimes d'écart.
    const wrongs = shuffle([res + 100, res > 100 ? res - 100 : res + 200, res + 10]).map(euros);
    return choice(
      plus ? 'Combien coûtent les deux objets ensemble ?' : `Je paie avec ${paid / 100} €. Combien me rend-on ?`,
      plus ? `${euros(a)} + ${euros(b)}` : euros(a), euros(res), wrongs,
      plus ? `J’ajoute les centimes, puis les euros. 100 centimes font 1 €. En tout : ${euros(res)}.` : `De ${euros(a)} pour aller à ${paid / 100} €, il faut ${euros(res)}.`,
    );
  },

  ce2_durations() {
    const start = randInt(8, 18) * 60 + randInt(0, 11) * 5;
    const length = randInt(2, 23) * 5;
    const end = start + length;
    return {
      type: 'number', key: `${start}-${length}`, prompt: `Un film commence à ${time(start)} et finit à ${time(end)}. Combien de minutes dure-t-il ?`,
      answer: length,
      explain: Math.floor(start / 60) === Math.floor(end / 60) || start % 60 === 0
        ? `De ${time(start)} à ${time(end)}, il y a ${length} minutes.${length >= 60 ? ' Une heure, c’est 60 minutes.' : ''}`
        : `De ${time(start)} à ${time(Math.ceil(start / 60) * 60)}, il y a ${60 - (start % 60)} minutes, puis encore ${end - Math.ceil(start / 60) * 60} minutes : ${length} en tout.`,
    };
  },
};
