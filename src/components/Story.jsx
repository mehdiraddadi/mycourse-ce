import { useState } from 'react';
import { speak } from '../lib/speech.js';

// Texte de lecture : chaque phrase se réécoute en la touchant.
export default function Story({ title, sentences, compact }) {
  const [current, setCurrent] = useState(null);

  function readAll() {
    let i = 0;
    const next = () => {
      if (i >= sentences.length) return setCurrent(null);
      setCurrent(i);
      speak(sentences[i], { onEnd: () => { i += 1; next(); } });
    };
    next();
  }

  return (
    <div className={`story ${compact ? 'compact' : ''}`}>
      <div className="story-head">
        {title && <h3>{title}</h3>}
        <button type="button" className="pill-btn" onClick={readAll}>🔊 Écouter le texte</button>
      </div>
      <p>
        {sentences.map((s, i) => (
          <span
            key={i}
            className={current === i ? 'sentence reading' : 'sentence'}
            onClick={() => { setCurrent(i); speak(s, { onEnd: () => setCurrent(null) }); }}
          >
            {s}{' '}
          </span>
        ))}
      </p>
    </div>
  );
}
