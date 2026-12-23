// Générateurs de questions de maths du CM2 (voir GENERATORS_CM2 dans server/api/generate.php).
import { formatNumber } from './numbers.js';
import { pick, randInt, sample, shuffle } from './random.js';

const expr = (text) => ({ kind: 'expr', text });
// Les décimaux sont calculés en millièmes entiers, pour rester exacts.
const dec = (thousandths) => formatNumber(String(thousandths / 1000).replace('.', ','));

const choice = (prompt, show, answer, wrongs, explain, extra = {}) => ({
  type: 'choice', key: `${show}|${answer}`, prompt, show, answer, explain, ...extra,
  options: shuffle([answer, ...[...new Set(wrongs)].filter((w) => w !== answer).slice(0, 2)]),
});

// Fraction déjà réduite, plus petite que 1.
const SIMPLE = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6]];
const NAMES = { 3: 'tiers', 4: 'quarts', 5: 'cinquièmes', 6: 'sixièmes', 8: 'huitièmes', 10: 'dixièmes' };
const WORDS = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];

export const generatorsCm2 = {
  cm2_quantity_fraction() {
    const d = pick([3, 4, 5, 6, 8, 10]);
    const n = randInt(2, d - 1);
    const part = randInt(2, 15);
    const total = part * d;
    const unit = pick(['euros', 'mètres', 'pages', 'grammes', 'billes']);
    return {
      type: 'number', key: `${n}/${d}-${total}`, prompt: `Combien font ${WORDS[n]} ${NAMES[d]} de ${total} ${unit} ?`,
      visual: expr(`${n}/${d} de ${total}`), answer: part * n,
      explain: `${total} ÷ ${d} = ${part}, puis ${n} × ${part} = ${n * part}.`,
    };
  },

  cm2_equal_fractions() {
    const [n, d] = pick(SIMPLE);
    const k = randInt(2, 8);
    return choice(
      'Quelle fraction est égale à celle-ci ?', `${n}/${d}`, `${n * k}/${d * k}`,
      // Pièges : ajouter le même nombre en haut et en bas, ne multiplier que le bas.
      [`${n + k}/${d + k}`, `${n}/${d * k}`],
      `Je multiplie le haut et le bas par ${k} : ${n}/${d} = ${n * k}/${d * k}.`,
    );
  },

  cm2_add_fractions() {
    const d = randInt(2, 6);
    const k = randInt(2, 4);
    const big = d * k;
    const a = randInt(1, d);
    const plus = Math.random() < 0.6;
    const b = plus ? randInt(1, big - 1) : randInt(1, a * k - 1);
    const res = plus ? a * k + b : a * k - b;
    const sign = plus ? '+' : '−';
    return choice(
      'Calcule.', `${a}/${d} ${sign} ${b}/${big}`, `${res}/${big}`,
      // Pièges : additionner aussi les dénominateurs, oublier de changer le numérateur.
      [plus ? `${a + b}/${d + big}` : `${res + 1}/${big}`, `${plus ? a + b : Math.abs(a - b) || res + 2}/${big}`, `${res + 1}/${big}`, `${res + 2}/${big}`],
      `${a}/${d} = ${a * k}/${big}, donc ${a * k}/${big} ${sign} ${b}/${big} = ${res}/${big}.`,
    );
  },

  cm2_usual_fractions() {
    const [f, answer, ...wrongs] = pick([
      ['1/2', '0,5', '1,2', '0,2'], ['1/4', '0,25', '1,4', '0,4'], ['3/4', '0,75', '3,4', '0,34'], ['3/2', '1,5', '3,2', '0,6'],
      ['5/2', '2,5', '5,2', '0,4'], ['1/10', '0,1', '1,10', '0,01'], ['1/100', '0,01', '0,1', '1,100'], ['1/1000', '0,001', '0,01', '0,1000'],
    ]);
    return choice('Quelle est la même valeur, écrite avec une virgule ?', f, answer, wrongs, `${f} = ${answer}. C’est une égalité à connaître par cœur.`);
  },

  cm2_thousandths() {
    // Souvent un zéro au milieu : 4052/1000 = 4,052.
    let n = Math.random() < 0.5 ? randInt(1, 9) * 1000 + randInt(1, 99) : randInt(11, 9999);
    if (n % 10 === 0) n += 1;
    const answer = dec(n);
    const whole = Math.floor(n / 1000);
    const rest = n % 1000;
    // Pièges : oublier un zéro, ou se tromper de rang.
    const noZero = rest < 100 ? `${whole},${rest}` : dec(n * 10);
    return choice(
      'Quelle est la même valeur, écrite avec une virgule ?', `${n}/1000`, answer, [noZero, dec(n * 100), dec(n * 10)],
      `${n}/1000, c’est ${whole} unité${whole > 1 ? 's' : ''} et ${rest} millième${rest > 1 ? 's' : ''} : ${answer}.`,
    );
  },

  cm2_compare_decimals() {
    const whole = randInt(0, 30) * 1000;
    const [x, y] = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 2);
    const r = Math.random();
    let a = whole + x * 100;
    let b;
    if (r < 0.15) b = a; // 2,5 = 2,500
    else if (r < 0.6) b = whole + y * 100 + randInt(1, 9) * 10 + randInt(1, 9); // 2,5 et 2,437
    else {
      a = whole + x * 100 + y * 10;
      b = whole + x * 100 + randInt(0, 9) * 10 + randInt(1, 9);
    }
    const pair = [{ v: a, t: dec(a) }, { v: b, t: a === b ? `${dec(b)}00` : dec(b) }];
    if (Math.random() < 0.5) pair.reverse();
    return {
      type: 'compare', key: `${pair[0].t}-${pair[1].t}`, prompt: 'Choisis le bon signe.', say: `Compare ${pair[0].t} et ${pair[1].t}. Choisis le bon signe.`,
      a: pair[0].v / 1000, b: pair[1].v / 1000, labels: [pair[0].t, pair[1].t],
      explain: 'Compare d’abord les unités, puis les dixièmes, les centièmes et les millièmes.',
    };
  },

  cm2_decimal_times_10() {
    const k = pick([10, 100, 1000]);
    const times = Math.random() < 0.55;
    // En multipliant : jusqu'à 3 chiffres après la virgule ; en divisant, le résultat en a 3 au plus.
    let n = times ? randInt(11, 9999) : randInt(11, k === 1000 ? 99 : 999);
    if (n % 10 === 0) n += 1;
    const v = times ? n * (n < 1000 ? pick([1, 10]) : 1) : n * k;
    const res = times ? v * k : v / k;
    return choice(
      'Calcule.', `${dec(v)} ${times ? '×' : '÷'} ${formatNumber(k)}`, dec(res), times ? [dec(res / 10), dec(res * 10)] : [dec(res * 10), dec(res * 100)],
      `Chaque chiffre prend une valeur ${formatNumber(k)} fois plus ${times ? 'grande' : 'petite'} : ${dec(res)}.`,
    );
  },

  cm2_add_decimals() {
    // Avec une retenue : le piège est 2,7 + 1,5 = 3,12.
    const a = randInt(1, 8);
    const b = randInt(1, 8);
    const x = randInt(2, 9);
    const y = randInt(11 - x, 9);
    const answer = dec((a * 10 + x + b * 10 + y) * 100);
    return choice(
      'Calcule de tête.', `${a},${x} + ${b},${y}`, answer, [`${a + b},${x + y}`, dec((a * 10 + b * 10 + x + y - 10) * 100)],
      `${x} dixièmes + ${y} dixièmes = ${x + y} dixièmes, soit 1 unité et ${x + y - 10} dixième${x + y - 10 > 1 ? 's' : ''} : ${answer}.`,
    );
  },

  cm2_tens_times_tens() {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const [j, k] = pick([[10, 10], [10, 100], [100, 100], [10, 1000]]);
    const res = a * j * b * k;
    return {
      type: 'number', key: `${a * j}x${b * k}`, prompt: 'Calcule de tête.', say: `Combien font ${a * j} fois ${b * k} ?`,
      visual: expr(`${a * j} × ${b * k} = ?`), answer: res,
      explain: `${a} × ${b} = ${a * b} et ${j} × ${formatNumber(k)} = ${formatNumber(j * k)}, donc le résultat est ${formatNumber(res)}.`,
    };
  },

  cm2_divide_4_8() {
    const k = pick([4, 8]);
    const q = randInt(11, k === 4 ? 95 : 60);
    const n = q * k;
    return {
      type: 'number', key: `${n}:${k}`, prompt: 'Calcule de tête.', say: `Combien font ${n} divisé par ${k} ?`, visual: expr(`${n} ÷ ${k} = ?`), answer: q,
      explain: `Je prends la moitié ${k === 4 ? 'deux' : 'trois'} fois : ${k === 4 ? `${n / 2}, ${q}` : `${n / 2}, ${n / 4}, ${q}`}.`,
    };
  },

  cm2_divisors() {
    const n = pick([12, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28, 30]);
    const all = Array.from({ length: n - 2 }, (_, i) => i + 2);
    const good = pick(all.filter((x) => n % x === 0));
    const bad = sample(all.filter((x) => n % x !== 0 && x <= Math.max(10, n / 2)), 2);
    return choice(
      `Quel nombre est un diviseur de ${n} ?`, String(n), String(good), bad.map(String), `${n} = ${good} × ${n / good}, sans reste.`,
    );
  },

  cm2_area() {
    const square = Math.random() < 0.3;
    const a = randInt(3, 12);
    const b = square ? a : randInt(2, a - 1);
    const name = square ? `un carré de ${a} cm de côté` : `un rectangle de ${a} cm sur ${b} cm`;
    return {
      type: 'number', key: `${a}x${b}`, prompt: `Quelle est l’aire, en cm², d’${name} ?`, say: `Quelle est l’aire, en centimètres carrés, d’${name.replace(/ cm/g, ' centimètres')} ?`,
      answer: a * b, explain: `Aire = ${square ? 'côté × côté' : 'longueur × largeur'} = ${a} × ${b} = ${a * b} cm². Le périmètre, lui, serait ${2 * (a + b)} cm.`,
    };
  },

  cm2_durations() {
    const [big, small, bigs, smalls] = pick([['min', 's', 'minutes', 'secondes'], ['h', 'min', 'heures', 'minutes']]);
    const a = randInt(2, 9);
    const b = randInt(1, 11) * 5;
    return {
      type: 'number', key: `${a}${big}${b}`, prompt: `Combien de ${smalls} y a-t-il dans ${a} ${big} ${b} ${small} ?`, say: `Combien de ${smalls} y a-t-il dans ${a} ${bigs} et ${b} ${smalls} ?`,
      visual: expr(`${a} ${big} ${b} ${small} = ? ${small}`), answer: a * 60 + b, explain: `${a} × 60 = ${a * 60}, et ${a * 60} + ${b} = ${a * 60 + b}.`,
    };
  },
};
