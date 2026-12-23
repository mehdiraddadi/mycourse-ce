import { useState } from 'react';
import { formatNumber } from '../lib/numbers.js';

const SIGNS = [
  { sign: '<', label: 'plus petit' },
  { sign: '=', label: 'égal' },
  { sign: '>', label: 'plus grand' },
];

export const compareSign = (a, b) => (a < b ? '<' : a > b ? '>' : '=');

export default function Compare({ item, locked, onAnswer }) {
  const [picked, setPicked] = useState(null);
  const answer = compareSign(item.a, item.b);
  const shown = locked ? answer : picked;

  function choose(sign) {
    if (locked) return;
    setPicked(sign);
    onAnswer(sign === answer);
  }

  return (
    <div className="exercise">
      <div className="compare-row">
        <span>{item.labels?.[0] ?? formatNumber(item.a)}</span>
        <span className={`gap sign ${locked ? (picked === answer ? 'right' : 'wrong') : ''}`}>{shown ?? ' '}</span>
        <span>{item.labels?.[1] ?? formatNumber(item.b)}</span>
      </div>
      <div className="options signs">
        {SIGNS.map(({ sign, label }) => (
          <button
            key={sign}
            type="button"
            className={`option ${locked && sign === answer ? 'right' : ''} ${locked && sign === picked && sign !== answer ? 'wrong' : ''}`}
            disabled={locked}
            onClick={() => choose(sign)}
          >
            <span className="sign-big">{sign}</span>
            <small>{label}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
