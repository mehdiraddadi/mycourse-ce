import Piou from '../components/Piou.jsx';
import { SUBJECTS } from '../lib/weekFromData.js';

export default function Lessons({ week, progress, onOpen, onBack }) {
  return (
    <main className="screen">
      <TopBar title="Les leçons de la semaine" onBack={onBack} />
      <div className="lesson-intro">
        <Piou size={70} mood="think" />
        <p className="bubble">Choisis une leçon. Je te la lis !</p>
      </div>
      <div className="lesson-list">
        {week.chapters.map((ch) => (
          <button key={ch.id} type="button" className={`lesson-card ${ch.subject}`} onClick={() => onOpen(ch)}>
            <span className="lesson-emoji" aria-hidden="true">{ch.emoji}</span>
            <span className="lesson-text">
              <small>{SUBJECTS[ch.subject] ?? ''}</small>
              <strong>{ch.title}</strong>
            </span>
            {progress.lessonsSeen[ch.id] && <span className="seen">✅</span>}
          </button>
        ))}
      </div>
    </main>
  );
}

export function TopBar({ title, onBack, children }) {
  return (
    <div className="topbar">
      <button type="button" className="icon-btn" onClick={onBack} aria-label="Retour">←</button>
      {title && <h2>{title}</h2>}
      {children}
    </div>
  );
}
