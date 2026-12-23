import { useState } from 'react';
import Blocks from '../components/Blocks.jsx';
import Fractions from '../components/Fractions.jsx';
import { formatNumber } from '../lib/numbers.js';

// Réponse avec un pavé de chiffres (plus facile qu'un clavier pour un CE1).
export default function NumberPad({ item, locked, onAnswer }) {
  const [value, setValue] = useState('');

  const type = (digit) => !locked && value.length < 9 && setValue(value + digit);
  const erase = () => !locked && setValue(value.slice(0, -1));
  const submit = () => value && !locked && onAnswer(Number(value) === item.answer);

  const { visual } = item;
  return (
    <div className="exercise">
      {visual?.kind === 'blocks' && <Blocks c={visual.c} d={visual.d} u={visual.u} />}
      {visual?.kind === 'expr' && <div className={`show-big ${visual.small ? 'small' : ''}`}><Fractions text={visual.text} /></div>}
      <div className={`number-display ${locked ? (Number(value) === item.answer ? 'right' : 'wrong') : ''}`}>
        {value ? formatNumber(value) : <span className="placeholder">?</span>}
      </div>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => type(d)} disabled={locked}>{d}</button>
        ))}
        <button type="button" className="key-erase" onClick={erase} disabled={locked} aria-label="Effacer">⌫</button>
        <button type="button" onClick={() => type('0')} disabled={locked}>0</button>
        <button type="button" className="key-ok" onClick={submit} disabled={locked || !value}>OK</button>
      </div>
    </div>
  );
}
