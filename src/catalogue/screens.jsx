import { useEffect, useState } from 'react';
import Piou from '../components/Piou.jsx';
import { api } from '../lib/api.js';
import { isUpper } from '../lib/classes.js';
import { navigate, withChild } from '../lib/route.js';
import { speak } from '../lib/speech.js';
import {
  DIFFICULTY, ErrorBox, ErrorPage, Illustration, ListenButton, Loading, RichText, Stars, TopBar, Working,
  dateLabel, fmtScore, plain, scoreClass, useApi,
} from './ui.jsx';

const GREETINGS = [
  'Prêt(e) à apprendre quelque chose de nouveau ?',
  'Chaque examen te fait progresser !',
  'Un petit cours, un petit examen, et hop !',
  'Piou est content de te revoir !',
  'Aujourd’hui, on devient encore plus fort !',
];

function Link({ to, className, children, style, ...rest }) {
  return (
    <a href={'#' + to} className={className} style={style} {...rest}>
      {children}
    </a>
  );
}

// ---------- Barre de niveau ----------

export function XpBar({ level, into, need, compact = false }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(Math.min(100, (into / need) * 100)), 80);
    return () => clearTimeout(t);
  }, [into, need]);
  return (
    <div className={`c-xp ${compact ? 'compact' : ''}`}>
      <div className="c-xp-badge"><small>Niv.</small><strong>{level}</strong></div>
      <div className="c-xp-main">
        <div className="c-xp-track"><div className="c-xp-fill" style={{ width: `${w}%` }} /></div>
        {!compact && <div className="c-xp-text">{into} / {need} XP · encore {need - into} XP pour le niveau {level + 1}</div>}
      </div>
    </div>
  );
}

// ---------- Accueil de l'enfant ----------

export function SubjectCard({ subject, index, childId }) {
  const tried = subject.modules.filter((m) => m.stats);
  const mastered = subject.modules.filter((m) => m.stats?.mastered).length;
  const stars = tried.reduce((sum, m) => sum + (m.stats?.stars ?? 0), 0);
  return (
    <Link to={withChild(`/matiere/${subject.id}`, childId)} className="c-subject-card pop-in" data-color={subject.color} style={{ '--i': index + 2 }}>
      <span className="c-subject-emoji float" aria-hidden="true">{subject.emoji}</span>
      <span className="c-subject-title">{subject.title}</span>
      <span className="c-subject-meta">{subject.modules.length} modules</span>
      <span className="c-subject-progress">
        {tried.length ? (
          <>
            <span>★ {stars}</span>
            {mastered > 0 && <span>👑 {mastered}</span>}
          </>
        ) : (
          'À découvrir ✨'
        )}
      </span>
    </Link>
  );
}

export function PendingList({ items, title = 'Examens à faire', childView = true, childId }) {
  if (!items?.length) return null;
  return (
    <section className="c-section pop-in">
      <h2 className="c-section-title">📥 {title}</h2>
      <div className="c-list">
        {items.map((e) => (
          <Link key={e.id} to={withChild(`/examen/${e.id}`, childId)} className="c-row card c-pending">
            <span className="c-row-emoji bounce">{e.moduleEmoji}</span>
            <span className="c-row-main">
              <strong>{e.moduleTitle}</strong>
              <small>Commencé · {DIFFICULTY[e.difficulty]}</small>
            </span>
            <span className={childView ? 'primary-btn c-btn-sm' : 'secondary-btn c-btn-sm'}>{childView ? 'Go !' : '👁 Questions'}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ExamRows({ exams, childId, showModule = false }) {
  return (
    <div className="c-list">
      {exams.map((e) => (
        <Link key={e.id} to={withChild(`/examen/${e.id}`, childId)} className="c-row card">
          {showModule ? <span className="c-row-emoji">{e.moduleEmoji}</span> : <span className={`c-score-pill ${scoreClass(e.score ?? 0)}`}>{fmtScore(e.score)}/10</span>}
          <span className="c-row-main">
            <strong>{showModule ? e.moduleTitle : dateLabel(e.finishedAt)}</strong>
            <small>{showModule ? dateLabel(e.finishedAt) : DIFFICULTY[e.difficulty]}</small>
          </span>
          {showModule ? <span className={`c-score-pill ${scoreClass(e.score ?? 0)}`}>{fmtScore(e.score)}/10</span> : <span className="c-row-arrow">›</span>}
        </Link>
      ))}
    </div>
  );
}

// La grande carte en haut de l'accueil : la prochaine étape de la semaine de classe, en un seul bouton.
function TodayCard({ week, progress, onStart, onFree }) {
  const steps = week.steps;
  const isDone = (s) => progress?.sessions?.[s.id]?.done;
  const next = steps.find((s) => !isDone(s));
  const doneCount = steps.filter(isDone).length;
  const stars = steps.reduce((sum, s) => sum + (progress?.sessions?.[s.id]?.stars ?? 0), 0);
  return (
    <section className={`c-today pop-in ${next ? '' : 'all-done'}`} style={{ '--i': 1 }}>
      <p className="c-today-eyebrow">🎒 Mon travail du jour</p>
      <button type="button" className="c-today-main" onClick={() => (next ? onStart(next) : onFree())}>
        <span className="c-today-emoji float" aria-hidden="true">{next ? next.emoji : '🏅'}</span>
        <span className="c-today-text">
          <strong>{next ? next.title : 'Bravo, tout est fait !'}</strong>
          <small>{week.example ? 'Semaine d’exemple' : week.title}</small>
        </span>
      </button>
      <div className="c-today-progress" aria-label={`${doneCount} étapes faites sur ${steps.length}`}>
        <div className="c-today-bar"><span style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
        <span>{doneCount}/{steps.length} · ★ {stars}</span>
      </div>
      <button type="button" className="c-today-go" onClick={() => (next ? onStart(next) : onFree())}>
        {next ? 'C’est parti ! 🚀' : 'M’entraîner encore ⭐'}
      </button>
      <Link to="/semaine" className="c-today-all">Voir toute ma semaine ›</Link>
    </section>
  );
}

export function ChildHome({ child, week, weekProgress, weeks = [], currentWeekId, onStart, onFree, onLogout }) {
  const { data, error, loading, reload } = useApi('home', {}, []);
  const greeting = GREETINGS[new Date().getDate() % GREETINGS.length];
  const today = week && onStart && <TodayCard week={week} progress={weekProgress} onStart={onStart} onFree={onFree} />;
  if (loading && !data) return <Loading />;
  // Sans internet, la semaine de classe (gardée sur la tablette) reste accessible.
  if (error || !data) return <main className="screen c-home">{today}<ErrorBox error={error} onRetry={() => reload()} /></main>;
  const { progress: p, subjects, pending, recent, themes } = data;
  return (
    <main className="screen c-home">
      <header className="c-hello pop-in">
        <Piou size={isUpper(child.level) ? 60 : 84} mood="happy" onClick={() => speak(`Bonjour ${child.firstName} ! ${greeting}`)} />
        <div className="c-hello-text">
          <h1>Bonjour {child.firstName} !</h1>
          <p>{greeting}</p>
        </div>
        <button type="button" className="icon-btn" onClick={onLogout} aria-label="Se déconnecter" title="Se déconnecter">🚪</button>
      </header>

      {today}

      <section className="card c-level-card pop-in" style={{ '--i': 2 }}>
        <XpBar level={p.level} into={p.levelXp} need={p.levelNeed} />
        <div className="c-level-facts">
          <span>📝 {p.examsCount} examen{p.examsCount > 1 ? 's' : ''}</span>
          <span>⭐ moyenne {fmtScore(p.average)}/10</span>
          <span>👑 {p.mastered} maîtrisé{p.mastered > 1 ? 's' : ''}</span>
        </div>
      </section>

      {weeks.length > 1 && (
        <Link to="/semaines" className="card c-week-link pop-in" style={{ '--i': 3 }}>
          <span className="c-row-emoji">🗂️</span>
          <span className="c-row-main">
            <strong>Toutes mes semaines</strong>
            <small>{weeks.length} semaines préparées par ton parent</small>
          </span>
          <span className="c-row-arrow">›</span>
        </Link>
      )}

      <PendingList items={pending} />

      {themes?.length > 0 && (
        <section className="c-section pop-in">
          <h2 className="c-section-title">📝 Mes évaluations</h2>
          <div className="c-list">
            {themes.map((t) => (
              <Link key={t.id} to={`/theme/${t.id}`} className="c-row card">
                <span className="c-row-emoji">{t.emoji}</span>
                <span className="c-row-main">
                  <strong>{t.title}</strong>
                  <small>{t.pending.length ? 'À faire' : `Meilleure note ${fmtScore(t.stats?.best)}/10`} · évaluation {t.evaluationLabel}</small>
                </span>
                {t.stats ? <Stars count={t.stats.stars} size="sm" /> : <span className="c-row-arrow">›</span>}
              </Link>
            ))}
          </div>
        </section>
      )}

      <h2 className="c-section-title">Mes matières</h2>
      <div className="c-subject-grid">
        {subjects.map((s, i) => <SubjectCard key={s.id} subject={s} index={i} />)}
      </div>

      {recent.length ? (
        <section className="c-section">
          <h2 className="c-section-title">Mes derniers examens</h2>
          <ExamRows exams={recent} showModule />
        </section>
      ) : (
        <div className="card c-empty-tip pop-in">
          <Piou size={80} mood="happy" />
          <p className="bubble">Choisis une matière, lis le cours, puis passe ton premier examen !</p>
        </div>
      )}
    </main>
  );
}

// ---------- Historique des semaines de classe ----------

const fmtCreated = (createdAt) => {
  const d = new Date(createdAt.replace(' ', 'T'));
  return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
};

export function WeeksHistory({ weeks = [], currentWeekId }) {
  return (
    <main className="screen c-home">
      <TopBar title="Toutes mes semaines" />
      {weeks.length === 0 && <p className="muted">Pas encore de semaine préparée.</p>}
      <div className="c-list">
        {weeks.map((w, i) => (
          <Link key={w.id} to={w.id === currentWeekId ? '/semaine' : `/semaine?id=${w.id}`} className="c-row card pop-in" style={{ '--i': i }}>
            <span className="c-row-emoji">{w.id === currentWeekId ? '📅' : '📘'}</span>
            <span className="c-row-main">
              <strong>{w.title}{w.id === currentWeekId ? ' · en cours' : ''}</strong>
              <small>Évaluation {w.evaluationLabel} · préparée le {fmtCreated(w.createdAt)}</small>
              {w.data?.summary && <small>{w.data.summary}</small>}
            </span>
            <span className="c-row-arrow">›</span>
          </Link>
        ))}
      </div>
    </main>
  );
}

// ---------- Page d'une matière ----------

function ModuleCard({ module: m, index, childId }) {
  const st = m.stats;
  return (
    <Link to={withChild(`/module/${m.id}`, childId)} className={`c-module-card pop-in ${st?.mastered ? 'mastered' : ''}`} style={{ '--i': Math.min(index, 12) }}>
      {st?.mastered && <span className="c-crown" title="Module maîtrisé">👑</span>}
      <span className="c-module-emoji">{m.emoji}</span>
      <span className="c-module-title">{m.title}</span>
      <span className="c-module-foot">
        <Stars count={st?.stars ?? 0} size="sm" />
        {st ? <small>{st.count} exam. · moy. {fmtScore(st.average)}</small> : <small>Nouveau</small>}
      </span>
      {m.format === 'dictee' && <span className="c-tag">🔊 Dictée</span>}
    </Link>
  );
}

export function SubjectPage({ subjectId, childId, role }) {
  const { data, error, loading, reload } = useApi('home', { childId }, [childId]);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorPage error={error} onRetry={() => reload()} />;
  const subject = data.subjects.find((s) => s.id === subjectId);
  if (!subject) return <ErrorPage error={new Error('Matière introuvable')} />;
  const groups = subject.groups
    .map((name) => ({ name, modules: subject.modules.filter((m) => m.group === name) }))
    .filter((g) => g.modules.length);
  let index = 0;
  return (
    <main className="screen c-subject-page" data-color={subject.color}>
      <TopBar title={subject.title} color={subject.color} />
      <div className="c-subject-hero pop-in" data-color={subject.color}>
        <span className="c-subject-hero-emoji float" aria-hidden="true">{subject.emoji}</span>
        <div>
          <h1>{subject.title}</h1>
          <p>
            {subject.modules.length} modules du programme de {data.className}
            {role === 'parent' && data.child ? ` · ${data.child.firstName}` : ''}
          </p>
        </div>
      </div>
      {groups.map((g) => (
        <section key={g.name} className="c-group">
          <h2 className="c-section-title">{g.name}</h2>
          <div className="c-module-grid">
            {g.modules.map((m) => <ModuleCard key={m.id} module={m} index={index++} childId={childId} />)}
          </div>
        </section>
      ))}
    </main>
  );
}

// ---------- Page d'un module ----------

function Bars({ scores }) {
  if (scores.length < 2) return null;
  return (
    <div className="c-bars" aria-label="Évolution des notes">
      {scores.map((s, i) => (
        <div key={i} className="c-bar-col">
          <div className={`c-bar ${scoreClass(s)}`} style={{ height: `${Math.max(6, s * 10)}%`, animationDelay: `${i * 0.06}s` }} />
          <small>{fmtScore(s)}</small>
        </div>
      ))}
    </div>
  );
}

function StatsCard({ stats }) {
  return (
    <section className="card c-stats-card pop-in">
      <div className="c-kid-stats">
        <div><strong>{stats.count}</strong><span>examens</span></div>
        <div><strong>{fmtScore(stats.average)}</strong><span>moyenne</span></div>
        <div><strong>{fmtScore(stats.best)}</strong><span>meilleure note</span></div>
      </div>
      <Bars scores={stats.scores} />
    </section>
  );
}

const EXAM_WORDS = [
  'Piou choisit tes questions',
  'Il invente des questions toutes neuves',
  'Il vérifie chaque réponse',
  'Il mélange les propositions',
  'Presque prêt… respire un grand coup',
];

// Bouton « Nouvel examen » : Piou prépare l'examen (quelques secondes), puis on l'ouvre.
// Pour une évaluation sur un thème (themeId), une nouvelle version sur le même thème.
export function useStartExam(moduleId, themeId = null) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function start() {
    setBusy(true);
    setError('');
    try {
      const { id } = themeId ? await api('theme_exam_create', { themeId }) : await api('exam_create', { moduleId });
      navigate(`/examen/${id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return { busy, error, start };
}

export function ExamPreparing({ module }) {
  return (
    <main className="screen">
      <TopBar title={<>{module?.emoji} {module?.title}</>} />
      <Working title={module?.format === 'dictee' ? 'Piou prépare ta dictée…' : 'Piou prépare ton examen…'} messages={EXAM_WORDS} />
    </main>
  );
}

export function ModulePage({ moduleId, childId, role, subjects }) {
  const { data, error, loading, reload } = useApi('module_get', { moduleId, childId }, [moduleId, childId]);
  const exam = useStartExam(moduleId);
  if (exam.busy) return <ExamPreparing module={data?.module} />;
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorPage error={error} onRetry={() => reload()} />;
  const { module: m, stats, exams, pending } = data;
  const color = subjects?.[m.subject] ?? undefined;
  const isChild = role === 'child';
  return (
    <main className="screen c-module-page" data-color={color}>
      <TopBar title={m.title} back={`/matiere/${m.subject}`} color={color} />
      <section className="c-module-hero pop-in" data-color={color}>
        <span className="c-module-hero-emoji float">{m.emoji}</span>
        <h1>{m.title}</h1>
        {stats && (
          <div className="c-module-hero-stars">
            <Stars count={stats.stars} size="lg" />
            {stats.mastered && <span className="c-mastered-badge">👑 Maîtrisé !</span>}
          </div>
        )}
      </section>

      <div className="c-big-actions">
        <Link to={`/cours/${m.id}`} className="c-big-btn pop-in" data-tone="course" style={{ '--i': 1 }}>
          <span className="c-big-btn-emoji">📖</span>
          <span>Lire le cours</span>
        </Link>
        {isChild ? (
          <button type="button" className="c-big-btn pop-in" data-tone="exam" style={{ '--i': 2 }} onClick={exam.start}>
            <span className="c-big-btn-emoji">{m.format === 'dictee' ? '🔊' : '✏️'}</span>
            <span>{m.format === 'dictee' ? 'Nouvelle dictée' : 'Nouvel examen'}</span>
          </button>
        ) : (
          <div className="c-big-btn disabled" data-tone="exam" style={{ '--i': 2 }}>
            <span className="c-big-btn-emoji">✏️</span>
            <span>Les examens se passent sur le compte de l’enfant</span>
          </div>
        )}
      </div>
      {exam.error && <p className="error">{exam.error}</p>}

      {!isChild && <p className="muted c-center">{m.description}</p>}

      {pending.length > 0 && <PendingList items={pending} title="À faire" childView={isChild} childId={childId} />}

      {stats ? (
        <StatsCard stats={stats} />
      ) : isChild ? (
        <div className="card c-empty-tip pop-in">
          <Piou size={76} mood="happy" />
          <p className="bubble">Lis d’abord le cours, puis lance-toi dans ton premier examen !</p>
        </div>
      ) : childId ? (
        <p className="muted c-center">Pas encore d’examen passé.</p>
      ) : null}

      {exams.length > 0 && (
        <section className="c-section">
          <h2 className="c-section-title">Examens passés</h2>
          <ExamRows exams={exams} childId={childId} />
        </section>
      )}
    </main>
  );
}

// ---------- Le cours ----------

const COURSE_WORDS = [
  'Piou taille ses crayons',
  'Il ouvre son grand livre',
  'Il cherche les meilleurs exemples',
  'Il dessine les schémas',
  'Il relit tout bien attentivement',
];

export function CoursePage({ moduleId, role, subjects }) {
  const { data, error, loading, reload } = useApi('course_get', { moduleId }, [moduleId]);
  const exam = useStartExam(moduleId);

  useEffect(() => {
    const hash = window.location.hash.match(/partie=(\d+)/);
    if (!data || !hash) return;
    const t = setTimeout(() => {
      const el = document.getElementById(`partie-${hash[1]}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el?.classList.add('highlight');
    }, 300);
    return () => clearTimeout(t);
  }, [data]);

  if (exam.busy) return <ExamPreparing module={data?.module} />;
  if (loading && !data) {
    return (
      <main className="screen">
        <TopBar title="Le cours" back={`/module/${moduleId}`} />
        <Working title="Piou écrit ton cours…" messages={COURSE_WORDS} />
      </main>
    );
  }
  if (error || !data) return <ErrorPage error={error} onRetry={() => reload()} />;
  const { module: m, course } = data;
  const color = subjects?.[m.subject];
  return (
    <main className="screen c-course-page" data-color={color}>
      <TopBar title={<>{m.emoji} Le cours</>} back={`/module/${m.id}`} color={color} />
      <section className="c-course-hero pop-in" data-color={color}>
        <span className="c-module-hero-emoji float">{m.emoji}</span>
        <h1>{m.title}</h1>
      </section>

      <div className="c-course-intro pop-in">
        <Piou size={84} mood="happy" onClick={() => speak(plain(course.introduction))} />
        <div className="bubble"><RichText text={course.introduction} /></div>
      </div>

      {course.parties.map((p, i) => (
        <article key={i} id={`partie-${i + 1}`} className="card c-course-part pop-in" style={{ '--i': i + 1 }}>
          <h2>
            <span className="c-part-num">{i + 1}</span>
            <span className="c-part-title">{p.titre}</span>
            <ListenButton text={`${p.titre}. ${p.texte}`} />
          </h2>
          <RichText text={p.texte} className="c-course-text" />
          <Illustration ill={p.illustration} subject={m.subject} />
          <div className="c-examples">
            {p.exemples.map((ex, j) => (
              <div key={j} className="c-example">
                <span className="c-example-label">Exemple</span>
                <RichText text={ex} />
              </div>
            ))}
          </div>
        </article>
      ))}

      {course.aRetenir.length > 0 && (
        <section className="c-sticky-note pop-in">
          <h2>📌 À retenir <ListenButton text={course.aRetenir.join('. ')} /></h2>
          <ul>{course.aRetenir.map((r, i) => <li key={i}><RichText text={r} /></li>)}</ul>
        </section>
      )}

      {course.astuce && (
        <section className="card c-tip pop-in">
          <h2>💡 L’astuce de Piou <ListenButton text={course.astuce} /></h2>
          <RichText text={course.astuce} />
        </section>
      )}

      {role === 'child' && (
        <div className="c-ready">
          <button type="button" className="primary-btn c-btn-xl pulse" onClick={exam.start}>
            {m.format === 'dictee' ? 'Je suis prêt(e) pour la dictée !' : 'Je suis prêt(e) pour l’examen !'}
          </button>
          {exam.error && <p className="error">{exam.error}</p>}
        </div>
      )}
    </main>
  );
}
