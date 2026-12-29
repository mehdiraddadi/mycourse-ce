// Espace parent : choisir les nombres de 11 à 20 que l'enfant apprend en ce moment.
// Aucun nombre coché : Piou choisit, et avance avec les étoiles.
import { useState } from 'react';
import { NOMBRES_20, chosenNumbers } from './programme.js';

const RACCOURCIS = [[11, 13], [14, 16], [17, 20]];

export default function NumbersPicker({ saved, firstName, busy, onSave }) {
  const start = chosenNumbers(saved) ?? [];
  const [picked, setPicked] = useState(start);
  const changed = picked.join() !== start.join();
  const toggle = (n) => setPicked(NOMBRES_20.filter((x) => (x === n ? !picked.includes(n) : picked.includes(x))));

  return (
    <section className="card">
      <h3>Les nombres à apprendre</h3>
      <p className="muted small">
        Choisis les nombres que {firstName} travaille en ce moment : les jeux « Compter jusqu’à 20 » ne demandent que ceux-là,
        et le travail du jour commence par un de ces jeux. Ton choix reste actif jusqu’à ce que tu le changes.
      </p>
      <fieldset className="cp-sounds">
        <legend>Nombres du moment</legend>
        <div className="cp-sound-list">
          {NOMBRES_20.map((n) => (
            <label key={n} className={`cp-sound ${picked.includes(n) ? 'on' : ''}`}>
              <input type="checkbox" checked={picked.includes(n)} onChange={() => toggle(n)} />
              <strong>{n}</strong>
            </label>
          ))}
        </div>
        {RACCOURCIS.map(([from, to]) => (
          <button key={from} type="button" className="link-btn" style={{ marginRight: 14 }} onClick={() => setPicked(NOMBRES_20.filter((n) => n >= from && n <= to))}>
            {from} à {to}
          </button>
        ))}
        <button type="button" className="link-btn" onClick={() => setPicked([])}>Laisser Piou choisir</button>
      </fieldset>
      <p className="muted small">
        {picked.length
          ? `Piou demandera seulement : ${picked.join(', ')}.`
          : `Piou choisit : il commence par 11 à 13, puis va plus loin quand ${firstName} gagne 3 étoiles.`}
      </p>
      <button type="button" className="primary-btn" disabled={busy || !changed} onClick={() => onSave(picked)}>
        {busy ? 'Un instant…' : changed ? 'Enregistrer les nombres' : 'Nombres enregistrés'}
      </button>
    </section>
  );
}
