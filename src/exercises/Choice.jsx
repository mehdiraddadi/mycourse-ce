import { useState } from 'react';
import Fractions from '../components/Fractions.jsx';
import SpeakButton from '../components/SpeakButton.jsx';
import Story from '../components/Story.jsx';
import { speak } from '../lib/speech.js';

// Choisir la bonne réponse parmi 3 (avec, si besoin, un mot à écouter ou un texte à relire).
export default function Choice({ item, locked, onAnswer }) {
  const [picked, setPicked] = useState(null);

  function choose(option) {
    if (locked) return;
    setPicked(option);
    onAnswer(option === item.answer);
  }

  return (
    <div className="exercise">
      {item.story && <Story sentences={item.story} compact />}
      {item.listen && (
        <button type="button" className="listen-big" onClick={() => speak(item.listen)}>
          <span aria-hidden="true">👂</span> Écouter le mot
        </button>
      )}
      {item.show && <div className="show-big"><Fractions text={item.show} /></div>}
      <div className={`options ${item.layout === 'column' ? 'column' : ''}`}>
        {item.options.map((option) => {
          let state = '';
          if (locked && option === item.answer) state = 'right';
          else if (locked && option === picked) state = 'wrong';
          return (
            <div key={option} className="option-wrap">
              <button type="button" className={`option ${state}`} disabled={locked} onClick={() => choose(option)}>
                <Fractions text={option} />
              </button>
              {!item.listen && <SpeakButton text={option} className="mini" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
