// Nombres en lettres (orthographe rectifiée de 1990, celle des fiches : traits d'union partout).
const UNITS = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf',
  'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf',
];
const TENS = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante' };

function below100(n) {
  if (n < 20) return UNITS[n];
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (t < 7) {
    if (u === 0) return TENS[t];
    return TENS[t] + (u === 1 ? '-et-un' : '-' + UNITS[u]);
  }
  if (t === 7) return u === 1 ? 'soixante-et-onze' : 'soixante-' + UNITS[10 + u];
  if (t === 8) return u === 0 ? 'quatre-vingts' : 'quatre-vingt-' + UNITS[u];
  return 'quatre-vingt-' + UNITS[10 + u];
}

// 34605 → « 34 605 » (espace insécable) ; jusqu'à 4 chiffres, on n'espace pas.
export const formatNumber = (n) => {
  const t = String(n);
  return /^\d{5,}$/.test(t) ? t.replace(/\B(?=(\d{3})+$)/g, '\u00a0') : t;
};

export function numberToWords(n) {
  if (n >= 1000000) {
    const millions = Math.floor(n / 1000000);
    const rest = n % 1000000;
    // « million » est un nom : il prend un s, et vingt et cent aussi devant lui (quatre-vingts-millions).
    const head = `${numberToWords(millions)}-million${millions > 1 ? 's' : ''}`;
    return rest === 0 ? head : head + '-' + numberToWords(rest);
  }
  if (n >= 1000) {
    const thousands = Math.floor(n / 1000);
    const rest = n % 1000;
    // Devant « mille », vingt et cent restent sans s : quatre-vingt-mille, deux-cent-mille.
    const head = thousands === 1 ? 'mille' : numberToWords(thousands).replace(/(vingt|cent)s$/, '$1') + '-mille';
    return rest === 0 ? head : head + '-' + numberToWords(rest);
  }
  if (n < 100) return below100(n);
  const c = Math.floor(n / 100);
  const rest = n % 100;
  const head = c === 1 ? 'cent' : UNITS[c] + '-cent' + (rest === 0 ? 's' : '');
  return rest === 0 ? head : head + '-' + below100(rest);
}

// « 967, c'est 9 centaines, 6 dizaines et 7 unités »
export function describeNumber(n) {
  const parts = [];
  const c = Math.floor(n / 100);
  const d = Math.floor((n % 100) / 10);
  const u = n % 10;
  if (c) parts.push(`${c} centaine${c > 1 ? 's' : ''}`);
  if (d) parts.push(`${d} dizaine${d > 1 ? 's' : ''}`);
  if (u) parts.push(`${u} unité${u > 1 ? 's' : ''}`);
  if (parts.length <= 1) return parts.join('');
  return parts.slice(0, -1).join(', ') + ' et ' + parts.at(-1);
}
