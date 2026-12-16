import { useState } from 'react';
import { speak } from '../lib/speech.js';

// Ranger des mots dans des colonnes : on touche un mot, puis sa colonne.
export default function Sort({ item, locked, onAnswer }) {
  const [where, setWhere] = useState({});
  const [selected, setSelected] = useState(null);
  const pool = item.chips.filter((c) => !where[c.text]);

  function select(chip) {
    if (locked) return;
    setSelected(chip.text);
    speak(chip.text);
  }

  function place(colId) {
    if (locked || !selected) return;
    setWhere({ ...where, [selected]: colId });
    setSelected(null);
  }

  function unplace(text) {
    if (locked) return;
    const next = { ...where };
    delete next[text];
    setWhere(next);
  }

  function check() {
    const ok = item.chips.every((c) => where[c.text] === c.col);
    const label = Object.fromEntries(item.columns.map((c) => [c.id, c.label]));
    const correction = item.chips
      .filter((c) => where[c.text] !== c.col)
      .map((c) => `${c.text} → ${label[c.col]}`);
    onAnswer(ok, { correction });
  }

  return (
    <div className="exercise">
      <div className="options chips-pool">
        {pool.map((chip) => (
          <button
            key={chip.text}
            type="button"
            className={`chip ${selected === chip.text ? 'selected' : ''}`}
            onClick={() => select(chip)}
            disabled={locked}
          >
            {chip.text}
          </button>
        ))}
        {pool.length === 0 && !locked && <p className="note">Tous les mots sont rangés. Vérifie, puis valide !</p>}
      </div>
      <div className="sort-columns">
        {item.columns.map((col) => (
          <div
            key={col.id}
            className={`sort-col ${selected ? 'ready' : ''}`}
            onClick={() => place(col.id)}
            role="button"
            tabIndex={0}
          >
            <h4>{col.label}</h4>
            {item.chips
              .filter((c) => where[c.text] === col.id)
              .map((c) => (
                <button
                  key={c.text}
                  type="button"
                  className={`chip small ${locked ? (c.col === col.id ? 'right' : 'wrong') : ''}`}
                  onClick={(e) => { e.stopPropagation(); unplace(c.text); }}
                  disabled={locked}
                >
                  {c.text}
                </button>
              ))}
          </div>
        ))}
      </div>
      <button type="button" className="primary-btn" disabled={locked || pool.length > 0} onClick={check}>
        Valider
      </button>
    </div>
  );
}
