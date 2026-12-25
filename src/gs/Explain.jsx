// Piou explique en montrant : une phrase courte et un dessin qui avance en même temps.
// data : { view, ..., steps: [{ say, ... }] } ; les champs de l'étape en cours complètent ou remplacent ceux de data.
//   count   : emoji, n, digits ; étape : lit (déjà comptés), shown (visibles), added / gone (le dernier arrive / s'en va), big (le total)
//   compare : emoji, rows ; étape : extra (ce qui dépasse), digits, win (la quantité gagnante)
//   words   : words [{ emoji, before, mark, after }] ; étape : on (mot en cours), mark (colorer la partie entendue)
//   clap    : emoji, parts ; étape : lit, big
//   strip   : max ; étape : marks (nombres placés)
// Sans view, il n'y a que la voix.
import { useEffect, useState } from 'react';
import { speakSteps } from '../lib/speech.js';

function Count({ emoji, n, lit = 0, shown = n, added, gone, digits, big }) {
  return (
    <>
      <div className="gs-ex-objs">
        {Array.from({ length: n }, (_, i) => {
          const last = i === n - 1;
          const cls = [i < lit ? 'lit' : '', i === lit - 1 ? 'current' : '', i >= shown ? 'hidden' : '', last && gone ? 'gone' : '', last && added ? 'added' : ''];
          return <span key={i} className={`gs-ex-obj ${cls.join(' ')}`}>{emoji}</span>;
        })}
      </div>
      {(digits || big) && <span className={`gs-ex-num ${big ? 'big' : ''}`}>{big ?? (lit || '\u00a0')}</span>}
    </>
  );
}

function Compare({ emoji, rows, extra, digits, win }) {
  const min = Math.min(...rows);
  const max = Math.max(...rows);
  return (
    <div className="gs-ex-rows">
      {rows.map((n) => (
        <div key={n} className={`gs-ex-row ${win === n ? 'win' : ''}`} style={{ '--cols': max }}>
          {Array.from({ length: max }, (_, i) => (
            <span key={i} className={`gs-ex-cell ${extra && i >= min && i < n ? 'extra' : ''}`}>{i < n ? emoji : ''}</span>
          ))}
          <b>{digits ? n : ''}</b>
        </div>
      ))}
    </div>
  );
}

function Words({ words, on, mark }) {
  return (
    <div className="gs-ex-words">
      {words.map((w, i) => (
        <div key={i} className={`gs-ex-word ${on === i ? 'on' : ''}`}>
          {w.emoji && <span className="gs-ex-emoji">{w.emoji}</span>}
          {w.mark && <span className={`gs-ex-text ${w.emoji ? '' : 'alone'}`}>{w.before}<em className={mark ? 'on' : ''}>{w.mark}</em>{w.after}</span>}
        </div>
      ))}
    </div>
  );
}

function Clap({ emoji, parts, lit = 0, big }) {
  return (
    <>
      <span className="gs-ex-emoji">{emoji}</span>
      <div className="gs-ex-parts">
        {parts.map((p, i) => (
          <span key={i} className={`gs-ex-part ${i < lit ? 'lit' : ''}`}><i>👏</i>{p}</span>
        ))}
      </div>
      {big && <span className="gs-ex-num big">{big}</span>}
    </>
  );
}

function Strip({ max, marks = [] }) {
  return (
    <div className="gs-ex-strip" style={{ '--cols': Math.min(max, 10) }}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={marks.includes(i + 1) ? 'lit' : ''}>{i + 1}</span>
      ))}
    </div>
  );
}

const VIEWS = { count: Count, compare: Compare, words: Words, clap: Clap, strip: Strip };

export default function Explain({ data, intro, onDone }) {
  const steps = intro ? [{ ...data.steps[0], say: `${intro} ${data.steps[0].say}` }, ...data.steps.slice(1)] : data.steps;
  const [at, setAt] = useState(0);

  // Une seule fois à l'affichage ; pour rejouer, on change la « key ».
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => speakSteps(steps, { onStep: setAt, onDone }), []);

  const View = VIEWS[data.view];
  if (!View) return null;
  const { steps: _steps, ...base } = data;
  return <div className="gs-explain"><View {...base} {...steps[at]} /></div>;
}
