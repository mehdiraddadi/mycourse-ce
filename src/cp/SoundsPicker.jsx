// Espace parent : cocher les sons déjà appris en classe. Piou n'utilise que des mots que l'enfant peut lire.
import { useState } from 'react';
import { readableWords } from './lexique.js';
import { GROUPES_SONS, SONS, knownSounds } from './sons.js';

export default function SoundsPicker({ saved, firstName, busy, onSave }) {
  const [picked, setPicked] = useState(() => knownSounds(saved));
  const start = knownSounds(saved);
  const changed = picked.size !== start.size || [...picked].some((id) => !start.has(id));
  const words = readableWords(picked).length;

  const change = (ids, on) => {
    const next = new Set(picked);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setPicked(next);
  };

  return (
    <section className="card">
      <h3>Les sons appris en classe</h3>
      <p className="muted small">
        Coche les sons que {firstName} connaît déjà : les jeux de lecture n’utilisent que ceux-là. Ajoute-les au fur et à mesure de l’année.
        {!saved && ' Pour l’instant, les premiers sons sont cochés d’office.'}
      </p>
      {GROUPES_SONS.map((g) => {
        const ids = g.sons.map((x) => x.id);
        const all = ids.every((id) => picked.has(id));
        return (
          <fieldset key={g.id} className="cp-sounds">
            <legend>{g.title}</legend>
            <div className="cp-sound-list">
              {g.sons.map((x) => (
                <label key={x.id} className={`cp-sound ${picked.has(x.id) ? 'on' : ''}`}>
                  <input type="checkbox" checked={picked.has(x.id)} onChange={(e) => change([x.id], e.target.checked)} />
                  <strong>{x.label}</strong>
                  <small>{x.ex}</small>
                </label>
              ))}
            </div>
            <button type="button" className="link-btn" onClick={() => change(ids, !all)}>{all ? 'Tout décocher' : 'Tout cocher'}</button>
          </fieldset>
        );
      })}
      <p className="muted small">Avec ces sons, {firstName} peut lire <b>{words} mots</b> de Piou.{words < 8 && ' Il en faut au moins 8 pour ouvrir les jeux de lecture de mots.'}</p>
      <button type="button" className="primary-btn" disabled={busy || !changed} onClick={() => onSave(SONS.map((x) => x.id).filter((id) => picked.has(id)))}>
        {busy ? 'Un instant…' : changed ? 'Enregistrer les sons' : 'Sons enregistrés'}
      </button>
    </section>
  );
}
