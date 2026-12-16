import { useState } from 'react';
import Piou from '../components/Piou.jsx';
import { speak } from '../lib/speech.js';

function daysUntil(isoDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(isoDate + 'T00:00:00');
  return Math.round((target - today) / 86400000);
}

function countdownText(days, label) {
  if (days > 1) return `Évaluation ${label} : encore ${days} jours !`;
  if (days === 1) return 'Évaluation demain : c’est le moment de l’évaluation blanche !';
  if (days === 0) return 'C’est le jour de l’évaluation. Tu vas y arriver !';
  return 'L’évaluation est passée. Bravo pour ton travail !';
}

const Stars = ({ n = 0 }) => (
  <span className="stars" aria-label={`${n} étoiles sur 3`}>
    {[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'star on' : 'star'}>★</span>)}
  </span>
);

// Déconnexion protégée par une question de parent, pour éviter les fausses manips.
export function LogoutModal({ offline, onConfirm, onCancel }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);
  return (
    <div className="modal-backdrop">
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim() === '56') onConfirm();
          else setError(true);
        }}
      >
        <h3>Se déconnecter</h3>
        <p>Demande à ton parent. Pour continuer : <b>7 × 8 = ?</b></p>
        <input className="big-input" inputMode="numeric" value={value} onChange={(e) => { setValue(e.target.value); setError(false); }} autoFocus />
        {error && <p className="error">Ce n’est pas la bonne réponse.</p>}
        {offline && <p className="error">Pas d’internet : les derniers résultats ne sont pas encore envoyés.</p>}
        <div className="modal-actions">
          <button type="button" className="primary-btn" onClick={onCancel}>Annuler</button>
          <button type="submit" className="secondary-btn">Se déconnecter</button>
        </div>
      </form>
    </div>
  );
}

export default function Home({ week, child, progress, offline, onStep, onLessons, onFree, onLogout, onBack, backLabel = '← Mes matières' }) {
  const [askLogout, setAskLogout] = useState(false);
  const nextIndex = week.steps.findIndex((s) => !progress.sessions[s.id]?.done);
  const totalStars = week.steps.reduce((sum, s) => sum + (progress.sessions[s.id]?.stars ?? 0), 0);
  const countdown = week.example
    ? 'Ton parent va bientôt ajouter les fiches de ta semaine. En attendant, voici une semaine d’exemple.'
    : countdownText(daysUntil(week.evaluationDate), week.evaluationLabel);
  const greeting = nextIndex === -1
    ? `Bravo ${child.firstName} ! Tu as tout fait cette semaine. Tu peux t’entraîner encore.`
    : `Coucou ${child.firstName} ! On s’entraîne un peu aujourd’hui ?`;

  return (
    <main className="screen home">
      {onBack && <button type="button" className="secondary-btn c-back-home" onClick={onBack}>{backLabel}</button>}
      <header className="home-hero">
        <Piou size={110} mood={nextIndex === -1 ? 'cheer' : 'happy'} onClick={() => speak(greeting)} />
        <div>
          <h1>Premier Envol</h1>
          <p className="bubble" onClick={() => speak(greeting)}>{greeting}</p>
        </div>
      </header>

      {offline && (
        <p className="offline-banner">📡 Pas d’internet : tu peux continuer, tes résultats seront envoyés plus tard.</p>
      )}

      <section className="week-card">
        <div className="week-head">
          <div>
            <p className="eyebrow">{week.title}</p>
            <p className="countdown" onClick={() => speak(countdown)}>📅 {countdown}</p>
          </div>
          <div className="total-stars">★ {totalStars}<small>/{week.steps.length * 3}</small></div>
        </div>

        <ol className="path">
          {week.steps.map((step, i) => {
            const done = progress.sessions[step.id]?.done;
            const isNext = i === nextIndex;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  className={`step ${done ? 'done' : ''} ${isNext ? 'next' : ''} ${step.kind === 'exam' ? 'exam' : ''}`}
                  onClick={() => onStep(step)}
                >
                  <span className="step-emoji" aria-hidden="true">{done ? '✅' : step.emoji}</span>
                  <span className="step-text">
                    <small>{step.day}</small>
                    <strong>{step.title}</strong>
                  </span>
                  {isNext ? <span className="now">C’est maintenant !</span> : done ? <Stars n={progress.sessions[step.id].stars} /> : null}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="home-actions">
        <button type="button" className="secondary-btn" onClick={onLessons}>📖 Revoir les leçons</button>
        <button type="button" className="secondary-btn" onClick={onFree}>⭐ M’entraîner encore</button>
      </div>

      <button type="button" className="parent-link" onClick={() => setAskLogout(true)}>Se déconnecter</button>
      {askLogout && <LogoutModal offline={offline} onConfirm={onLogout} onCancel={() => setAskLogout(false)} />}
    </main>
  );
}
