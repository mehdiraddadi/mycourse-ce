import { useState } from 'react';
import { speak } from '../lib/speech.js';

// Compléter un mot avec la bonne lettre : un hi_ou → b / p / d.
export default function Fill({ item, locked, onAnswer }) {
  const [picked, setPicked] = useState(null);
  const shown = locked ? item.answer : picked;

  function choose(option) {
    if (locked) return;
    setPicked(option);
    onAnswer(option === item.answer);
  }

  return (
    <div className="exercise">
      <button type="button" className="listen-big" onClick={() => speak(item.listen)}>
        <span aria-hidden="true">👂</span> Écouter le mot
      </button>
      <div className="fill-word">
        <span>{item.before}</span>
        <span className={`gap ${locked ? (picked === item.answer ? 'right' : 'wrong') : ''}`}>
          {shown && shown !== 'rien' ? shown : ' '}
        </span>
        <span>{item.after}</span>
      </div>
      <div className="options letters">
        {item.options.map((option) => (
          <button
            key={option}
            type="button"
            className={`option letter ${locked && option === item.answer ? 'right' : ''} ${locked && option === picked && option !== item.answer ? 'wrong' : ''}`}
            disabled={locked}
            onClick={() => choose(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
