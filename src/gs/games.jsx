// Les jeux de la grande section : tout se fait en touchant de grosses images, sans rien lire.
// Chaque jeu appelle onResult(ok, revealed) une seule fois : ok = réussi du premier coup,
// revealed = raté deux fois (la bonne réponse est montrée).
// Une erreur : « Essaie encore ». Deux erreurs : Piou montre la bonne réponse.
import { useState } from 'react';
import { sfx } from '../lib/sfx.js';
import { speak } from '../lib/speech.js';
import { pick } from '../lib/random.js';

const BRAVO = ['Bravo !', 'Super !', 'Oui, c’est ça !', 'Génial !', 'Bien joué !'];

export function cheer() {
  sfx.good();
  speak(pick(BRAVO));
}

function tryAgain() {
  sfx.bad();
  speak('Essaie encore !');
}

// Un groupe d'objets à compter, rangés par lignes de 5 (comme sur les doigts de la main).
export function Group({ emoji, n, size = 'md' }) {
  return (
    <span className={`gs-group gs-group-${size} ${n > 5 ? 'many' : ''}`} aria-label={`${n}`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="gs-obj" style={{ '--i': i }}>{emoji}</span>
      ))}
    </span>
  );
}

// Ce que l'enfant regarde au-dessus des réponses (image, nombre, groupe…).
function Show({ show }) {
  if (!show) return null;
  return (
    <div className="gs-show">
      {show.emoji && (
        <button type="button" className="gs-show-emoji" onClick={() => show.word && speak(show.word, { slower: true })} aria-label={show.word || 'image'}>
          {show.emoji}
          {show.ear && <span className="gs-ear" aria-hidden="true">👂</span>}
        </button>
      )}
      {show.text && <span className="gs-show-text">{show.text}</span>}
      {show.group && (
        <div className="gs-show-group">
          <Group emoji={show.group.emoji} n={show.group.n} size="lg" />
          {show.change && (
            <span className={`gs-change ${show.change > 0 ? 'plus' : 'minus'}`}>
              {show.change > 0 ? '➕' : '➖'} <span className="gs-obj">{show.group.emoji}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function CardFace({ option }) {
  if (option.group) return <Group emoji={option.group.emoji} n={option.group.n} />;
  if (option.emoji) return <span className="gs-card-emoji">{option.emoji}</span>;
  return <span className={`gs-card-text ${option.small ? 'small' : ''}`}>{option.text}</span>;
}

// Touche la bonne image (lettres, nombres, images, groupes d'objets).
export function PickGame({ q, onResult }) {
  const [wrong, setWrong] = useState([]);
  const [state, setState] = useState('ask'); // ask | good | reveal

  function choose(i) {
    if (state !== 'ask' || wrong.includes(i)) return;
    if (i === q.answer) {
      cheer();
      setState('good');
      onResult(wrong.length === 0, false);
    } else if (wrong.length >= 1) {
      sfx.bad();
      speak(q.reveal);
      setWrong([...wrong, i]);
      setState('reveal');
      onResult(false, true);
    } else {
      tryAgain();
      setWrong([i]);
    }
  }

  return (
    <>
      <Show show={q.show} />
      <div className={`gs-cards n${q.options.length} ${q.options.some((o) => o.group) ? 'groups' : ''}`}>
        {q.options.map((o, i) => {
          const cls = state !== 'ask' && i === q.answer ? 'right' : wrong.includes(i) ? 'wrong' : '';
          return (
            <button key={i} type="button" className={`gs-card ${cls}`} style={{ '--i': i }} onClick={() => choose(i)} aria-label={o.word ?? o.text ?? String(o.group?.n ?? '')}>
              <CardFace option={o} />
            </button>
          );
        })}
      </div>
    </>
  );
}

// Range les nombres : toucher du plus petit au plus grand.
export function OrderGame({ q, onResult }) {
  const sorted = [...q.tiles].sort((a, b) => a - b);
  const [done, setDone] = useState(0);
  const [errors, setErrors] = useState(0);
  const [shake, setShake] = useState(null);
  const [state, setState] = useState('ask');

  function tap(value) {
    if (state !== 'ask' || sorted.indexOf(value) < done) return;
    if (value === sorted[done]) {
      sfx.good();
      speak(String(value));
      if (done + 1 === sorted.length) {
        cheer();
        setState('good');
        onResult(errors === 0, false);
      }
      setDone(done + 1);
    } else if (errors >= 1) {
      sfx.bad();
      speak(q.reveal);
      setDone(sorted.length);
      setState('reveal');
      onResult(false, true);
    } else {
      tryAgain();
      setErrors(1);
      setShake(value);
      setTimeout(() => setShake(null), 500);
    }
  }

  return (
    <>
      <div className="gs-order-track" aria-hidden="true">
        {sorted.map((v, i) => (
          <span key={v} className={`gs-slot ${i < done ? 'filled' : ''}`}>{i < done ? v : ''}</span>
        ))}
      </div>
      <div className={`gs-cards n${q.tiles.length}`}>
        {q.tiles.map((v, i) => {
          const used = sorted.indexOf(v) < done;
          return (
            <button key={v} type="button" className={`gs-card ${used ? 'used' : ''} ${shake === v ? 'wrong shake' : ''}`} style={{ '--i': i }} onClick={() => tap(v)} disabled={used}>
              <span className="gs-card-text">{v}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

// Les syllabes : l'enfant tape dans ses mains (sur le gros bouton) pour chaque morceau du mot.
export function ClapGame({ q, onResult }) {
  const [claps, setClaps] = useState(0);
  const [errors, setErrors] = useState(0);
  const [state, setState] = useState('ask');

  function clap() {
    if (state !== 'ask' || claps >= 5) return;
    sfx.good();
    setClaps(claps + 1);
  }

  function validate() {
    if (state !== 'ask' || claps === 0) return;
    if (claps === q.answer) {
      cheer();
      setState('good');
      onResult(errors === 0, false);
    } else if (errors >= 1) {
      sfx.bad();
      speak(q.reveal);
      setClaps(q.answer);
      setState('reveal');
      onResult(false, true);
    } else {
      tryAgain();
      setErrors(1);
      setClaps(0);
    }
  }

  return (
    <>
      <Show show={q.show} />
      <div className={`gs-claps ${state}`} aria-label={`${claps}`}>
        {Array.from({ length: Math.max(claps, 1) }, (_, i) => (
          <span key={i} className={`gs-clap-dot ${i < claps ? 'on' : ''}`}>👏</span>
        ))}
      </div>
      <div className="gs-clap-actions">
        <button type="button" className="gs-round-btn small" onClick={() => setClaps(0)} disabled={state !== 'ask' || claps === 0} aria-label="Recommencer">🔄</button>
        <button type="button" className="gs-clap-btn" onClick={clap} disabled={state !== 'ask'} aria-label="Taper dans les mains">👏</button>
        <button type="button" className="gs-round-btn ok" onClick={validate} disabled={state !== 'ask' || claps === 0} aria-label="J’ai fini">✅</button>
      </div>
    </>
  );
}

export const GAMES = { pick: PickGame, order: OrderGame, clap: ClapGame };
