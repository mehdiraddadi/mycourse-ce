// Générateurs de questions de maths du CM1, qui servent aussi au CM2 et, pour certains, au CE2 (voir GENERATORS_CM dans server/api/generate.php).
import { formatNumber, numberToWords } from './numbers.js';
import { pick, randInt, sample, shuffle } from './random.js';

const clampBig = (max) => Math.max(1000, Math.min(Number(max) || 999999, 999999999));

// Autant de nombres à 4, 5 ou 6 chiffres (sinon presque tous auraient 6 chiffres).
function bigNumber(max) {
  const m = clampBig(max);
  // m - 1 : avec un maximum de 10 000 (CE2), seulement des nombres à 4 chiffres, et pas 10 000 une fois sur deux.
  const digits = randInt(4, Math.max(4, String(m - 1).length));
  const low = 10 ** (digits - 1);
  return low >= m ? m : randInt(low, Math.min(m, 10 ** digits - 1));
}

const expr = (text, small) => ({ kind: 'expr', text, small });
const dec = (hundredths) => String(hundredths / 100).replace('.', ',');

const PLACES = ['unités', 'dizaines', 'centaines', 'unités de mille', 'dizaines de mille', 'centaines de mille', 'unités de millions', 'dizaines de millions', 'centaines de millions'];
const PARTS = [[2, 'la moitié'], [3, 'un tiers'], [4, 'un quart'], [5, 'un cinquième'], [10, 'un dixième']];

export const generatorsCm = {
  big_digit_value({ max }) {
    const n = bigNumber(max);
    const digits = String(n).split('').reverse();
    const place = randInt(1, digits.length - 1);
    return {
      type: 'number', key: `${n}-${place}`, prompt: `Quel est le chiffre des ${PLACES[place]} ?`,
      say: `Dans ${n}, quel est le chiffre des ${PLACES[place]} ?`, visual: expr(formatNumber(n)), answer: Number(digits[place]),
      explain: `En partant de la droite : ${PLACES.slice(0, place + 1).join(', ')}.`,
    };
  },

  big_words_to_number({ max }) {
    const n = bigNumber(max);
    return {
      type: 'number', key: String(n), prompt: 'Écris ce nombre en chiffres.', say: `Écris ce nombre en chiffres : ${n}.`,
      visual: expr(numberToWords(n), true), answer: n, explain: `${numberToWords(n)} s’écrit ${formatNumber(n)}.`,
    };
  },

  big_compare({ max }) {
    const m = clampBig(max);
    const a = bigNumber(max);
    const r = Math.random();
    let b;
    if (r < 0.1) b = a;
    else if (r < 0.7) {
      // Un seul chiffre change : il faut comparer rang par rang.
      const step = 10 ** randInt(0, String(a).length - 1);
      b = a + step > m ? a - step : a + step;
    } else b = bigNumber(max);
    return { type: 'compare', key: `${a}-${b}`, prompt: 'Choisis le bon signe.', say: `Compare ${a} et ${b}. Choisis le bon signe.`, a, b };
  },

  big_order({ max }) {
    const m = clampBig(max);
    const base = bigNumber(max);
    const set = new Set([base]);
    while (set.size < 4) {
      const x = Math.random() < 0.6 ? base + pick([-1, 1]) * randInt(1, 9) * 10 ** randInt(0, String(base).length - 2) : bigNumber(max);
      if (x > 0 && x <= m) set.add(x);
    }
    const numbers = shuffle([...set]);
    const dir = pick(['asc', 'desc']);
    return {
      type: 'order', key: numbers.join('-') + dir, numbers, dir,
      prompt: dir === 'asc' ? 'Range du plus petit au plus grand.' : 'Range du plus grand au plus petit.',
    };
  },

  add_near_tens() {
    const k = pick([8, 9, 18, 19, 28, 29, 38, 39]);
    const tens = Math.ceil(k / 10) * 10;
    const gap = tens - k;
    const plus = Math.random() < 0.55;
    const n = plus ? randInt(24, 460) : randInt(k + 20, 480);
    const res = plus ? n + k : n - k;
    const sign = plus ? '+' : '−';
    return {
      type: 'number', key: `${n}${sign}${k}`, prompt: 'Calcule de tête.', say: `Combien font ${n} ${plus ? 'plus' : 'moins'} ${k} ?`,
      visual: expr(`${n} ${sign} ${k} = ?`), answer: res,
      explain: plus
        ? `J’ajoute ${tens} puis j’enlève ${gap} : ${n + tens} − ${gap} = ${res}.`
        : `J’enlève ${tens} puis j’ajoute ${gap} : ${n - tens} + ${gap} = ${res}.`,
    };
  },

  times_10_100_1000() {
    const k = pick([10, 100, 1000]);
    const n = randInt(2, k === 1000 ? 99 : 480);
    return {
      type: 'number', key: `${n}x${k}`, prompt: 'Calcule.', say: `Combien font ${n} fois ${k} ?`,
      visual: expr(`${n} × ${formatNumber(k)} = ?`), answer: n * k,
      explain: `Chaque chiffre prend une valeur ${formatNumber(k)} fois plus grande : ${formatNumber(n * k)}.`,
    };
  },

  times_tens() {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const k = pick([10, 100]);
    return {
      type: 'number', key: `${a}x${b * k}`, prompt: 'Calcule de tête.', say: `Combien font ${a} fois ${b * k} ?`,
      visual: expr(`${a} × ${b * k} = ?`), answer: a * b * k,
      explain: `${a} × ${b} = ${a * b}, donc ${a} × ${b * k} = ${formatNumber(a * b * k)}.`,
    };
  },

  times_4_5_8() {
    const k = pick([4, 5, 8]);
    const n = k === 5 ? randInt(6, 60) * 2 : randInt(12, k === 8 ? 40 : 75);
    const how = k === 5
      ? `${n} × 10 = ${n * 10}, et la moitié, c’est ${n * 5}.`
      : k === 4
        ? `Le double de ${n}, c’est ${n * 2}, et encore le double : ${n * 4}.`
        : `Je double trois fois : ${n * 2}, ${n * 4}, ${n * 8}.`;
    return { type: 'number', key: `${n}x${k}`, prompt: 'Calcule de tête.', say: `Combien font ${n} fois ${k} ?`, visual: expr(`${n} × ${k} = ?`), answer: n * k, explain: how };
  },

  divide_tables({ tables }) {
    const t = pick(tables?.length ? tables : [3, 4, 6, 7, 8, 9]);
    const q = randInt(2, 10);
    return {
      type: 'number', key: `${t * q}:${t}`, prompt: 'Calcule.', say: `Combien font ${t * q} divisé par ${t} ?`,
      visual: expr(`${t * q} ÷ ${t} = ?`), answer: q, explain: `${q} × ${t} = ${t * q}.`,
    };
  },

  division_remainder() {
    const d = randInt(3, 9);
    const q = randInt(4, 24);
    const r = randInt(1, d - 1);
    const n = d * q + r;
    const askQuotient = Math.random() < 0.5;
    return {
      type: 'number', key: `${n}:${d}-${askQuotient}`, prompt: askQuotient ? `Quel est le quotient de ${n} divisé par ${d} ?` : `Quel est le reste de ${n} divisé par ${d} ?`,
      visual: expr(askQuotient ? `${n} = (${d} × ?) + ${r}` : `${n} = (${d} × ${q}) + ?`), answer: askQuotient ? q : r,
      explain: `${n} = (${d} × ${q}) + ${r}. Le reste est plus petit que ${d}.`,
    };
  },

  fraction_of_quantity() {
    const [k, name] = pick(PARTS);
    const res = randInt(2, k === 10 ? 50 : 20);
    const unit = pick(['billes', 'œufs', 'euros', 'mètres', 'pages']);
    const total = res * k;
    return {
      type: 'number', key: `${total}/${k}`, prompt: `Combien font ${name} de ${total} ${unit} ?`,
      visual: expr(`1/${k} de ${total}`), answer: res, explain: `Je partage ${total} en ${k} parts égales : ${total} ÷ ${k} = ${res}.`,
    };
  },

  fraction_between() {
    const d = randInt(2, 10);
    const whole = randInt(1, 6);
    const n = whole * d + randInt(1, d - 1);
    const label = (x) => `entre ${x} et ${x + 1}`;
    return {
      type: 'choice', key: `${n}/${d}`, prompt: 'Entre quels nombres entiers se trouve cette fraction ?', show: `${n}/${d}`,
      options: shuffle([label(whole), label(whole + 1), label(whole - 1)]), answer: label(whole), layout: 'column',
      explain: `${whole} = ${whole * d}/${d} et ${whole + 1} = ${(whole + 1) * d}/${d}.`,
    };
  },

  decimal_fraction() {
    const tenths = Math.random() < 0.4;
    let n = randInt(tenths ? 11 : 101, tenths ? 99 : 999);
    if (n % 10 === 0) n += 1;
    const h = tenths ? n * 10 : n; // en centièmes
    const answer = dec(h);
    // Pièges : la virgule un rang trop à gauche ou trop à droite.
    const wrongs = [String((h * 10) / 100), String(h / 1000)].map((x) => x.replace('.', ','));
    return {
      type: 'choice', key: `${n}/${tenths ? 10 : 100}`, prompt: 'Quelle est la même valeur, écrite avec une virgule ?', show: `${n}/${tenths ? 10 : 100}`,
      options: shuffle([answer, ...wrongs]), answer,
      explain: `${n}/${tenths ? 10 : 100}, c’est ${Math.floor(h / 100)} unité${h >= 200 ? 's' : ''} et ${tenths ? `${n % 10} dixième${n % 10 > 1 ? 's' : ''}` : `${n % 100} centième${n % 100 > 1 ? 's' : ''}`} : ${answer}.`,
    };
  },

  decimal_compare() {
    const whole = randInt(0, 20);
    const r = Math.random();
    let a;
    let b;
    if (r < 0.15) {
      // 2,6 = 2,60
      a = whole * 100 + randInt(1, 9) * 10;
      b = a;
    } else if (r < 0.75) {
      // Le piège : 4,7 et 4,52.
      const [x, y] = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 2);
      a = whole * 100 + x * 10;
      b = whole * 100 + y * 10 + randInt(1, 9);
    } else {
      a = whole * 100 + randInt(1, 99);
      b = (whole + pick([0, 1])) * 100 + randInt(1, 99);
    }
    // Même valeur : un zéro de plus à droite, sauf s'il y a déjà des centièmes.
    const pair = [{ v: a, t: dec(a) }, { v: b, t: a === b && a % 10 === 0 ? `${dec(b)}0` : dec(b) }];
    if (Math.random() < 0.5) pair.reverse();
    return {
      type: 'compare', key: `${pair[0].t}-${pair[1].t}`, prompt: 'Choisis le bon signe.', say: `Compare ${pair[0].t} et ${pair[1].t}. Choisis le bon signe.`,
      a: pair[0].v / 100, b: pair[1].v / 100, labels: [pair[0].t, pair[1].t],
      explain: 'Compare d’abord les unités, puis les dixièmes, puis les centièmes.',
    };
  },
};
