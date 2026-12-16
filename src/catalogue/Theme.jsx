import { useState } from 'react';
import Piou from '../components/Piou.jsx';
import { api } from '../lib/api.js';
import { navigate, withChild } from '../lib/route.js';
import { ExamPreparing, ExamRows, PendingList, useStartExam } from './screens.jsx';
import { Confirm, DIFFICULTY, ErrorPage, Loading, Stars, TopBar, fmtScore, useApi } from './ui.jsx';

const DIFFICULTY_CHOICE = { auto: 'Automatique (s’adapte aux notes)', ...DIFFICULTY };

// Page d'une évaluation sur un thème : réviser (leçons + exercices), passer l'évaluation, voir les notes.
export default function ThemePage({ themeId, childId, role, subjects }) {
  const { data, error, loading, reload } = useApi('theme_get', { themeId }, [themeId]);
  const again = useStartExam(null, themeId);
  const [askDelete, setAskDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorPage error={error} onRetry={() => reload()} />;
  const t = data.theme;
  if (again.busy) return <ExamPreparing module={{ emoji: t.emoji, title: t.title }} />;
  const color = subjects?.[t.subject];
  const isChild = role === 'child';
  const st = t.stats;

  return (
    <main className="screen c-module-page" data-color={color}>
      <TopBar title={t.title} color={color} />
      <section className="c-module-hero pop-in" data-color={color}>
        <span className="c-module-hero-emoji float">{t.emoji}</span>
        <h1>{t.title}</h1>
        <p className="muted">{t.subjectTitle} · évaluation {t.evaluationLabel}</p>
        {st && (
          <div className="c-level-facts">
            <Stars count={st.stars} />
            <span>⭐ meilleure note {fmtScore(st.best)}/10</span>
            <span>📝 {st.count} fois</span>
          </div>
        )}
      </section>

      {!isChild && (
        <section className="card">
          <h3>Ce que tu as demandé</h3>
          {t.theme && <p><b>Thème :</b> {t.theme}</p>}
          {t.source === 'photos' && <p>📷 Préparée à partir des photos des fiches.</p>}
          {t.notes && <p><b>Précisions :</b> {t.notes}</p>}
          <p className="muted small">{t.count} questions · difficulté : {DIFFICULTY_CHOICE[t.difficulty] ?? t.difficulty}</p>
          {t.summary && <p className="muted small">{t.summary}</p>}
        </section>
      )}

      {!isChild && t.drafts?.length > 0 && (
        <section className="c-section pop-in">
          <h2 className="c-section-title">✍️ À relire avant de la donner à l’enfant</h2>
          <div className="c-list">
            {t.drafts.map((e) => (
              <a key={e.id} href={'#' + withChild(`/examen/${e.id}`, childId)} className="c-row card c-pending">
                <span className="c-row-emoji">{t.emoji}</span>
                <span className="c-row-main">
                  <strong>Brouillon · {DIFFICULTY[e.difficulty]}</strong>
                  <small>L’enfant ne la voit pas encore</small>
                </span>
                <span className="primary-btn c-btn-sm">Relire et valider</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {t.hasExercises && (
        isChild ? (
          <a href={`#/theme/${t.id}/entrainement`} className="card c-week-link pop-in">
            <span className="c-row-emoji">📖</span>
            <span className="c-row-main">
              <strong>Je révise</strong>
              <small>Les leçons et les exercices pour me préparer</small>
            </span>
            <span className="c-row-arrow">›</span>
          </a>
        ) : (
          <p className="muted small">📖 Des leçons et des exercices d’entraînement accompagnent cette évaluation (« Je révise » sur la tablette).</p>
        )
      )}

      <PendingList items={t.pending} title="Évaluation à faire" childView={isChild} childId={childId} />

      {isChild && !t.pending.length && t.exams.length > 0 && (
        <div className="c-result-actions">
          <button type="button" className="primary-btn" onClick={again.start}>🔄 Nouvelle évaluation</button>
        </div>
      )}
      {again.error && <p className="error">{again.error}</p>}

      {t.exams.length > 0 ? (
        <section className="c-section">
          <h2 className="c-section-title">{isChild ? 'Mes notes' : 'Notes'}</h2>
          <ExamRows exams={t.exams} childId={childId} />
        </section>
      ) : (
        isChild && (
          <div className="card c-empty-tip pop-in">
            <Piou size={80} mood="happy" />
            <p className="bubble">{t.hasExercises ? 'Révise d’abord les leçons, puis passe l’évaluation !' : 'Quand tu es prêt, passe l’évaluation !'}</p>
          </div>
        )
      )}

      {!isChild && (
        <section className="card">
          <button type="button" className="secondary-btn danger-text" onClick={() => setAskDelete(true)}>Supprimer ce thème et ses évaluations</button>
          {deleteError && <p className="error">{deleteError}</p>}
        </section>
      )}
      {askDelete && (
        <Confirm
          title="Supprimer ce thème ?"
          text="Les leçons, les exercices et toutes les évaluations de ce thème (avec leurs notes) seront effacés."
          confirm="Supprimer"
          onCancel={() => setAskDelete(false)}
          onConfirm={async () => {
            try {
              await api('theme_delete', { themeId: t.id });
              navigate('/');
            } catch (e) {
              setDeleteError(e.message);
              setAskDelete(false);
            }
          }}
        />
      )}
    </main>
  );
}
