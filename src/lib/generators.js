// Générateurs de questions de maths : une question différente à chaque appel.
// L'IA choisit le générateur qui correspond aux fiches (server/api/generate.php > GENERATORS).
import { describeNumber, numberToWords } from './numbers.js';
import { generatorsCe2 } from './generatorsCe2.js';
import { generatorsCm } from './generatorsCm.js';
import { generatorsCm2 } from './generatorsCm2.js';
import { pick, randInt, shuffle } from './random.js';

const clampMax = (max, fallback) => Math.max(10, Math.min(Number(max) || fallback, 999));

function numberUpTo(max) {
  const m = clampMax(max, 999);
  return m >= 200 ? randInt(101, m) : randInt(Math.min(11, m), m);
}

export const generators = {
  ...generatorsCe2,
  ...generatorsCm,
  ...generatorsCm2,

  number_blocks({ max }) {
    const n = numberUpTo(max);
    const c = Math.floor(n / 100);
    const d = Math.floor((n % 100) / 10);
    const u = n % 10;
    return {
      type: 'number', key: String(n), prompt: 'Quel est ce nombre ?',
      visual: { kind: 'blocks', c, d, u }, answer: n, explain: `${describeNumber(n)}.`,
    };
  },

  digit_value({ max }) {
    const n = numberUpTo(max);
    const places = [['unités', n % 10], ['dizaines', Math.floor((n % 100) / 10)]];
    if (n >= 100) places.push(['centaines', Math.floor(n / 100)]);
    const [name, digit] = pick(places);
    return {
      type: 'number', key: `${n}-${name}`, prompt: `Dans ${n}, quel est le chiffre des ${name} ?`,
      visual: { kind: 'expr', text: String(n) }, answer: digit, explain: `${n}, c’est ${describeNumber(n)}.`,
    };
  },

  number_to_words({ max }) {
    const n = numberUpTo(max);
    const c = Math.floor(n / 100);
    const d = Math.floor((n % 100) / 10);
    const u = n % 10;
    const answer = numberToWords(n);
    const wrong = new Set();
    if (d !== u && u !== 0) wrong.add(numberToWords(c * 100 + u * 10 + d));
    if (c === 1) wrong.add('un-' + answer);
    wrong.add(numberToWords(c * 100 + ((d + 1) % 10) * 10 + u));
    wrong.add(numberToWords(n + (n > 900 ? -100 : n >= 100 ? 100 : 10)));
    wrong.delete(answer);
    return {
      type: 'choice', key: String(n), prompt: 'Comment s’écrit ce nombre en lettres ?',
      say: `Comment s’écrit ${n} en lettres ?`, show: String(n),
      options: shuffle([answer, ...[...wrong].slice(0, 2)]), answer, layout: 'column',
    };
  },

  words_to_number({ max }) {
    const n = numberUpTo(max);
    return {
      type: 'number', key: String(n), prompt: 'Écris ce nombre en chiffres.',
      say: `Écris ce nombre en chiffres : ${n}.`, visual: { kind: 'expr', text: numberToWords(n), small: true }, answer: n,
    };
  },

  compare_numbers({ max }) {
    const m = clampMax(max, 999);
    const low = m >= 200 ? 100 : 10;
    const a = randInt(low, m);
    let b;
    const r = Math.random();
    if (r < 0.1) b = a;
    else if (r < 0.55) b = Math.min(m, a - (a % 10) + randInt(0, 9));
    else if (r < 0.8 && m >= 200) b = a - (a % 100) + randInt(0, 99);
    else b = randInt(low, m);
    if (b === a && r >= 0.1) b = a === m ? a - 1 : a + 1;
    return { type: 'compare', key: `${a}-${b}`, prompt: 'Choisis le bon signe.', say: `Compare ${a} et ${b}. Choisis le bon signe.`, a, b };
  },

  order_numbers({ max }) {
    const m = clampMax(max, 999);
    const set = new Set();
    while (set.size < 4) set.add(m >= 200 && set.size >= 2 ? randInt(100, m) : randInt(10, Math.min(99, m)));
    const numbers = shuffle([...set]);
    const dir = pick(['asc', 'desc']);
    return {
      type: 'order', key: numbers.join('-') + dir, numbers, dir,
      prompt: dir === 'asc' ? 'Range du plus petit au plus grand.' : 'Range du plus grand au plus petit.',
    };
  },

  add_9_19_29() {
    const add = pick([9, 19, 29]);
    const n = add === 9 ? randInt(11, 90) : randInt(21, 99 - add);
    const tens = add + 1;
    const res = n + add;
    return {
      type: 'number', key: `${n}+${add}`, prompt: 'Calcule.', say: `Combien font ${n} plus ${add} ?`,
      visual: { kind: 'expr', text: `${n} + ${add} = ?` }, answer: res, hint: { start: n, steps: [tens, -1] },
      explain: add === 9 && n % 10 === 0
        ? `${n} + 9 = ${res} : on ajoute directement les 9 unités.`
        : `J’ajoute ${tens} puis j’enlève 1 : ${n} + ${tens} = ${n + tens}, puis ${n + tens} − 1 = ${res}.`,
    };
  },

  add_sub_hundreds() {
    const plus = Math.random() < 0.6;
    const h = plus ? randInt(1, 7) : randInt(3, 9);
    const k = plus ? randInt(1, 9 - h) : randInt(1, h - 1);
    const a = h * 100 + randInt(0, 99);
    const b = k * 100;
    const res = plus ? a + b : a - b;
    const sign = plus ? '+' : '−';
    return {
      type: 'number', key: `${a}${sign}${b}`, prompt: 'Calcule.', say: `Combien font ${a} ${plus ? 'plus' : 'moins'} ${b} ?`,
      visual: { kind: 'expr', text: `${a} ${sign} ${b} = ?` }, answer: res,
      explain: `${a}, c’est ${describeNumber(a)}. ${h} ${sign} ${k} = ${plus ? h + k : h - k} centaines. Donc ${res}.`,
    };
  },

  complements() {
    if (Math.random() < 0.35) {
      const n = randInt(1, 9);
      return {
        type: 'number', key: `${n}->10`, prompt: `J’ai ${n} œufs. Combien m’en manque-t-il pour en avoir 10 ?`,
        visual: { kind: 'expr', text: `${n} + ? = 10` }, answer: 10 - n, hint: { start: n, steps: [10 - n] },
      };
    }
    const n = randInt(2, 9) * 10 + randInt(1, 9);
    const target = n - (n % 10) + 10;
    return {
      type: 'number', key: `${n}->${target}`, prompt: `J’ai ${n} chocolats. Combien m’en manque-t-il pour en avoir ${target} ?`,
      visual: { kind: 'expr', text: `${n} + ? = ${target}` }, answer: target - n, hint: { start: n, steps: [target - n] },
      explain: `Je sais que ${n % 10} + ${10 - (n % 10)} = 10. Donc de ${n} pour aller à ${target}, il faut ${target - n}.`,
    };
  },

  near_doubles({ max }) {
    const n = randInt(1, Math.min(clampMax(max, 10), 50));
    return {
      type: 'number', key: `${n}+${n + 1}`, prompt: 'Calcule.', say: `Combien font ${n} plus ${n + 1} ?`,
      visual: { kind: 'expr', text: `${n} + ${n + 1} = ?` }, answer: 2 * n + 1,
      explain: `C’est un presque double : le double de ${n}, c’est ${2 * n}, plus 1, ça fait ${2 * n + 1}.`,
    };
  },

  add_two_numbers({ max }) {
    const m = clampMax(max, 100);
    const a = randInt(1, m - 1);
    const b = randInt(1, m - a);
    return {
      type: 'number', key: `${a}+${b}`, prompt: 'Calcule.', say: `Combien font ${a} plus ${b} ?`,
      visual: { kind: 'expr', text: `${a} + ${b} = ?` }, answer: a + b,
    };
  },

  sub_two_numbers({ max }) {
    const m = clampMax(max, 100);
    const a = randInt(2, m);
    const b = randInt(1, a - 1);
    return {
      type: 'number', key: `${a}-${b}`, prompt: 'Calcule.', say: `Combien font ${a} moins ${b} ?`,
      visual: { kind: 'expr', text: `${a} − ${b} = ?` }, answer: a - b,
    };
  },

  doubles_halves({ max }) {
    const n = randInt(1, Math.min(clampMax(max, 50), 100));
    if (Math.random() < 0.5) {
      return {
        type: 'number', key: `double-${n}`, prompt: `Quel est le double de ${n} ?`,
        visual: { kind: 'expr', text: `${n} + ${n} = ?` }, answer: 2 * n,
      };
    }
    return {
      type: 'number', key: `half-${2 * n}`, prompt: `Quelle est la moitié de ${2 * n} ?`,
      visual: { kind: 'expr', text: `${2 * n} = ? + ?` }, answer: n, explain: `${n} + ${n} = ${2 * n}.`,
    };
  },

  times_tables({ tables }) {
    const t = pick(tables?.length ? tables : [2, 5, 10]);
    const n = randInt(1, 10);
    return {
      type: 'number', key: `${t}x${n}`, prompt: 'Calcule.', say: `Combien font ${n} fois ${t} ?`,
      visual: { kind: 'expr', text: `${n} × ${t} = ?` }, answer: n * t,
    };
  },
};
