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
      return { text: String(item.answer), speech: String(item.answer) };
    case 'dictee':
      return { text: item.text, speech: item.text };
    case 'compare': {
      const sign = compareSign(item.a, item.b);
      return { text: `${item.a} ${sign} ${item.b}`, speech: `${item.a} ${SIGN_WORDS[sign]} ${item.b}` };
    }
    case 'order': {
      const sorted = sortedNumbers(item);
      return { text: sorted.join(item.dir === 'asc' ? ' < ' : ' > '), speech: sorted.join(', ') };
    }
    default:
      return null;
  }
}
