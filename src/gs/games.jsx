// Les jeux de la grande section et du CP : tout se fait en touchant de grosses cartes.
// Chaque jeu appelle onResult(ok, revealed) une seule fois : ok = réussi du premier coup,
// revealed = raté deux fois (la bonne réponse est montrée).
// Une erreur : « Essaie encore ». Deux erreurs : Piou montre la bonne réponse.
// Si la question a un indice et une explication (q.hint, q.explain : la grande section), c'est la séance
// (GsApp) qui parle : le jeu appelle onHint() à la première erreur et reçoit « hint » quand l'indice est affiché.
import { useState } from 'react';
import { sfx } from '../lib/sfx.js';
import { speak } from '../lib/speech.js';
import { pick } from '../lib/random.js';
import Explain, { Dix } from './Explain.jsx';
import Train from './Train.jsx';

const BRAVO = ['Bravo !', 'Super !', 'Oui, c’est ça !', 'Génial !', 'Bien joué !'];

// « said » (facultatif) : ce que Piou dit après le bravo, par exemple le mot que l'enfant vient de lire.
export function cheer(said) {
  sfx.good();
  speak(said ? `Oui ! ${said}` : pick(BRAVO));
}

function success(q) {
  if (q.explain) sfx.good();
  else cheer(q.good);
}

function firstError(q, onHint) {
  sfx.bad();
  if (q.hint) onHint();
  else speak('Essaie encore !');
}

function lastError(q) {
  sfx.bad();
  if (!q.explain) speak(q.reveal);
}

// En haut du jeu : l'indice s'il est demandé (à la place de l'image s'il a son propre dessin).
// lit : le wagon (ou le mot) allumé pendant que Piou parle.
function Top({ q, hint, lit, onLit }) {
  return (
    <>
      {hint && <Explain key={hint.run} data={q.hint} intro={hint.intro} onLit={q.hint.view ? undefined : onLit} onDone={() => onLit?.(null)} />}
      {!(hint && q.hint.view) && <Show show={q.show} lit={lit} />}
    </>
  );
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

// Un mot écrit ; les lettres qu'on n'entend pas sont en gris (le t de « chat »).
function Word({ parts }) {
  return parts.map((p, i) => <span key={i} className={p.silent ? 'gs-silent' : p.gap ? 'gs-gap' : undefined}>{p.gap ? '\u00a0' : p.text}</span>);
}

// Des barres de dix et des cubes seuls.
function Base10({ tens, units }) {
  return (
    <div className="gs-base10" aria-label={`${tens} dizaines et ${units} unités`}>
      {Array.from({ length: tens }, (_, i) => (
        <span key={i} className="gs-ten">{Array.from({ length: 10 }, (_, j) => <i key={j} />)}</span>
      ))}
      <span className="gs-units">{Array.from({ length: units }, (_, i) => <i key={i} />)}</span>
    </div>
  );
}

// Ce que l'enfant regarde au-dessus des réponses (image, nombre, groupe…).
function Show({ show, lit }) {
  if (!show) return null;
  return (
    <div className="gs-show">
      {show.emoji && (
        <button type="button" className="gs-show-emoji" onClick={() => show.word && speak(show.word, { slower: true })} aria-label={show.word || 'image'}>
          {show.emoji}
          {show.ear && <span className="gs-ear" aria-hidden="true">👂</span>}
        </button>
      )}
      {show.pair?.map((m, i) => (
        <button key={m.mot} type="button" className={`gs-show-emoji ${lit === i ? 'lit' : ''}`} onClick={() => speak(m.mot, { slower: true })} aria-label={m.mot}>{m.emoji}</button>
      ))}
      {show.dix && <div className="gs-explain"><Dix {...show.dix} /></div>}
      {show.wagons && <Train wagons={show.wagons} lit={lit} mark={show.mark} />}
      {show.text && <span className={`gs-show-text ${show.long ? 'long' : ''}`}>{show.text}</span>}
      {show.base10 && <Base10 {...show.base10} />}
      {show.parts && <span className="gs-show-text word"><Word parts={show.parts} /></span>}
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
  if (option.parts) return <span className="gs-card-text word"><Word parts={option.parts} /></span>;
  if (option.emoji) return <span className={`gs-card-emoji ${option.pair ? 'pair' : ''}`}>{option.emoji}</span>;
  return <span className={`gs-card-text ${option.small ? 'small' : ''} ${option.word ? 'word' : !option.small && String(option.text).length > 2 ? 'mid' : ''}`}>{option.text}</span>;
}

// Touche la bonne image (lettres, nombres, images, groupes d'objets). q.train : les cartes sont les wagons d'un train.
export function PickGame({ q, onResult, hint, onHint, lit, onLit }) {
  const [wrong, setWrong] = useState([]);
  const [errors, setErrors] = useState(0);
  const [state, setState] = useState('ask'); // ask | good | reveal

  function choose(i) {
    if (state !== 'ask' || wrong.includes(i)) return;
    if (i === q.answer) {
      success(q);
      setState('good');
      onResult(errors === 0, false);
    } else if (errors >= 1) {
      lastError(q);
      setWrong([...wrong, i]);
      setState('reveal');
      onResult(false, true);
    } else {
      firstError(q, onHint);
      setErrors(1);
      setWrong([i]);
      // Deux cartes seulement : on rend la carte ratée, sinon il n'y aurait plus rien à chercher.
      if (q.hint && q.options.length === 2) setTimeout(() => setWrong((w) => (w.length === 1 ? [] : w)), 1200);
    }
  }

  const cardClass = (i) => (state !== 'ask' && i === q.answer ? 'right' : wrong.includes(i) ? 'wrong' : '');

  return (
    <>
      <Top q={q} hint={hint} lit={lit} onLit={onLit} />
      {q.train ? <Train wagons={q.options} lit={lit} onTap={choose} cls={cardClass} /> : <div className={`gs-cards n${q.options.length} ${q.options.some((o) => o.group) ? 'groups' : ''} ${q.options.some((o) => o.word && !o.emoji) ? 'words' : ''}`}>
        {q.options.map((o, i) => {
          return (
            <button key={i} type="button" className={`gs-card ${cardClass(i)}`} style={{ '--i': i }} onClick={() => choose(i)} aria-label={o.word ?? o.text ?? String(o.group?.n ?? '')}>
              <CardFace option={o} />
            </button>
          );
        })}
      </div>}
    </>
  );
}

// Range les nombres : toucher du plus petit au plus grand.
export function OrderGame({ q, onResult, hint, onHint }) {
  const sorted = [...q.tiles].sort((a, b) => a - b);
  const [done, setDone] = useState(0);
  const [errors, setErrors] = useState(0);
  const [shake, setShake] = useState(null);
  const [state, setState] = useState('ask');

  function tap(value) {
    if (state !== 'ask' || sorted.indexOf(value) < done) return;
    if (value === sorted[done]) {
      sfx.good();
      if (done + 1 < sorted.length || !q.explain) speak(String(value));
      if (done + 1 === sorted.length) {
        if (!q.explain) cheer();
        setState('good');
        onResult(errors === 0, false);
      }
      setDone(done + 1);
    } else if (errors >= 1) {
      lastError(q);
      setDone(sorted.length);
      setState('reveal');
      onResult(false, true);
    } else {
      firstError(q, onHint);
      setErrors(1);
      setShake(value);
      setTimeout(() => setShake(null), 500);
    }
  }

  return (
    <>
      <Top q={q} hint={hint} />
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
export function ClapGame({ q, onResult, hint, onHint }) {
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
      success(q);
      setState('good');
      onResult(errors === 0, false);
    } else if (errors >= 1) {
      lastError(q);
      setClaps(q.answer);
      setState('reveal');
      onResult(false, true);
    } else {
      firstError(q, onHint);
      setErrors(1);
      setClaps(0);
    }
  }

  return (
    <>
      <Top q={q} hint={hint} />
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
