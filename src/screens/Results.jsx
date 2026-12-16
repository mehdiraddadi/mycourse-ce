import { useEffect } from 'react';
import Piou from '../components/Piou.jsx';
import { sfx } from '../lib/sfx.js';
import { speak } from '../lib/speech.js';
import { starsFor } from '../lib/storage.js';

const MESSAGES = {
  3: { title: 'PARFAIT !', text: 'Tu maîtrises très bien. Tu es prêt pour l’évaluation !' },
  2: { title: 'Bien joué !', text: 'Encore un petit effort sur les questions ratées.' },
  1: { title: 'On ne lâche rien !', text: 'Relis la leçon, puis recommence : tu vas progresser.' },
};

export default function Results({ week, step, answers, onHome, onRetry }) {
  const ok = answers.filter((a) => a.ok).length;
  const stars = starsFor(ok, answers.length);
  const msg = MESSAGES[stars];

  useEffect(() => {
    if (stars >= 2) sfx.win();
    speak(`${msg.title} Tu as ${ok} bonnes réponses sur ${answers.length}. ${msg.text}`);
  }, [stars, ok, answers.length, msg]);

  // Bilan par compétence, comme sur un bulletin.
  const bySkill = {};
  for (const a of answers) {
    const s = (bySkill[a.item.skill] ??= { ok: 0, total: 0 });
    s.total += 1;
    if (a.ok) s.ok += 1;
  }

  return (
    <main className="screen results">
      {stars === 3 && <div className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</div>}
      <Piou size={130} mood={stars >= 2 ? 'cheer' : 'think'} />
      <h1>{msg.title}</h1>
      <div className="stars big">
        {[1, 2, 3].map((i) => <span key={i} className={i <= stars ? 'star on' : 'star'} style={{ animationDelay: `${i * 0.25}s` }}>★</span>)}
      </div>
      <p className="score">{ok} bonnes réponses sur {answers.length}</p>
      <p>{msg.text}</p>

      {step.kind !== 'practice' && (
        <section className="skill-report">
          <h3>Ton bilan</h3>
          <ul>
            {Object.entries(bySkill).map(([id, s]) => (
              <li key={id} className={s.ok === s.total ? 'ok' : s.ok === 0 ? 'ko' : 'mid'}>
                <span>{s.ok === s.total ? '✅' : '🔁'}</span>
                {week.skills[id].label}
                <small>{s.ok}/{s.total}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="home-actions">
        <button type="button" className="primary-btn" onClick={onHome}>Retour à l’accueil</button>
        <button type="button" className="secondary-btn" onClick={onRetry}>Recommencer</button>
      </div>
    </main>
  );
}
