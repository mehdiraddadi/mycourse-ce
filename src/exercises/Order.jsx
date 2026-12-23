import { useState } from 'react';
import { formatNumber } from '../lib/numbers.js';

export const sortedNumbers = (item) =>
  [...item.numbers].sort((a, b) => (item.dir === 'asc' ? a - b : b - a));

// Ranger des nombres : on touche les nombres dans l'ordre.
export default function Order({ item, locked, onAnswer }) {
  const [placed, setPlaced] = useState([]);
  const remaining = item.numbers.filter((n) => !placed.includes(n));
  const answer = sortedNumbers(item);
  const sign = item.dir === 'asc' ? '<' : '>';

  return (
    <div className="exercise">
      <div className="order-slots">
        {item.numbers.map((_, i) => (
          <span key={i} className="order-slot-wrap">
            <button
              type="button"
              className={`order-slot ${placed[i] !== undefined ? 'filled' : ''} ${locked ? (placed[i] === answer[i] ? 'right' : 'wrong') : ''}`}
              disabled={locked || placed[i] === undefined}
              onClick={() => setPlaced(placed.filter((_, j) => j !== i))}
            >
              {placed[i] === undefined ? '' : formatNumber(placed[i])}
            </button>
            {i < item.numbers.length - 1 && <span className="order-sign">{sign}</span>}
          </span>
        ))}
      </div>
      <div className="options chips-pool">
        {remaining.map((n) => (
          <button key={n} type="button" className="chip big" disabled={locked} onClick={() => setPlaced([...placed, n])}>
            {formatNumber(n)}
          </button>
        ))}
      </div>
      {!locked && <p className="note">Touche un nombre placé pour le retirer.</p>}
      <button
        type="button"
        className="primary-btn"
        disabled={locked || remaining.length > 0}
        onClick={() => onAnswer(placed.every((n, i) => n === answer[i]))}
      >
        Valider
      </button>
    </div>
  );
}
