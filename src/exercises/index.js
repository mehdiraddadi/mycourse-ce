import { formatNumber } from '../lib/numbers.js';
import Choice from './Choice.jsx';
import Compare, { compareSign } from './Compare.jsx';
import Dictee from './Dictee.jsx';
import Fill from './Fill.jsx';
import NumberPad from './NumberPad.jsx';
import Order, { sortedNumbers } from './Order.jsx';
import Sort from './Sort.jsx';

export const EXERCISES = {
  choice: Choice,
  fill: Fill,
  number: NumberPad,
  dictee: Dictee,
  compare: Compare,
  order: Order,
  sort: Sort,
};

const SIGN_WORDS = { '<': 'est plus petit que', '>': 'est plus grand que', '=': 'est égal à' };

// La bonne réponse, à afficher et à dire après une erreur.
export function answerOf(item) {
  switch (item.type) {
    case 'choice':
      return { text: item.answer, speech: item.answer };
    case 'fill':
      return { text: item.word, speech: item.word };
    case 'number':
      return { text: formatNumber(item.answer), speech: String(item.answer) };
    case 'dictee':
      return { text: item.text, speech: item.text };
    case 'compare': {
      const sign = compareSign(item.a, item.b);
      const [a, b] = item.labels ?? [formatNumber(item.a), formatNumber(item.b)];
      return { text: `${a} ${sign} ${b}`, speech: `${a} ${SIGN_WORDS[sign]} ${b}` };
    }
    case 'order': {
      const sorted = sortedNumbers(item);
      return { text: sorted.map(formatNumber).join(item.dir === 'asc' ? ' < ' : ' > '), speech: sorted.join(', ') };
    }
    default:
      return null;
  }
}
