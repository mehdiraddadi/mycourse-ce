import { useEffect, useMemo, useRef, useState } from 'react';
import Piou from '../components/Piou.jsx';
import { SubjectCard } from '../catalogue/screens.jsx';
import { week as exampleWeek } from '../data/semaine.js';
import { api } from '../lib/api.js';
import { className, hasExampleWeek, isUpper, mondeLabel } from '../lib/classes.js';
import { navigate, withChild } from '../lib/route.js';
import { currentWeekRecord, nextFriday, preparePhoto } from '../lib/photos.js';
import { normalizeProgress, settingsOf, skillLevel, weekProgress } from '../lib/storage.js';
import { SUBJECTS, weekFromData } from '../lib/weekFromData.js';
import { PasswordInput } from './Auth.jsx';
import { Block } from './Lesson.jsx';
import { TopBar } from './Lessons.jsx';
import { GS } from '../gs/programme.js';
import { CP } from '../cp/programme.js';
import SoundsPicker from '../cp/SoundsPicker.jsx';
import NumbersPicker from '../gs/NumbersPicker.jsx';

const LEVELS = {
  ok: { label: 'Acquis', className: 'ok' },
  mid: { label: 'En cours', className: 'mid' },
  ko: { label: 'À revoir', className: 'ko' },
  new: { label: 'Pas encore vu', className: 'new' },
};

// Classe de l'enfant : elle choisit son programme et ses écrans.
const CLASSES = [
  { id: 'gs', label: 'Grande section', hint: '5 ans, ne lit pas encore : Piou lit tout, réponses en images' },
  { id: 'cp', label: 'CP', hint: '6 ans, apprend à lire : jeux de lecture avec les sons vus en classe, nombres et calcul' },
  { id: 'ce1', label: 'CE1', hint: '7 ans : semaines de révision, programme et évaluations' },
  { id: 'ce2', label: 'CE2', hint: '8 ans : tout le programme (français, maths, questionner le monde, anglais, EMC, arabe), semaines de révision et évaluations' },
  { id: 'cm1', label: 'CM1', hint: '9 ans : tout le programme (français, maths, histoire, géographie, sciences, anglais, EMC, arabe), semaines de révision et évaluations' },
  { id: 'cm2', label: 'CM2', hint: '10 ans : tout le programme (français, maths, histoire, géographie, sciences, anglais, EMC, arabe), semaines de révision et évaluations' },
];

// Les classes en jeux (sans semaines ni évaluations par IA).
const PARCOURS = { gs: GS, cp: CP };

const siteUrl = () => window.location.origin + window.location.pathname;

function lastActivity(progress) {
  const dates = Object.values(progress.weeks)
    .flatMap((w) => Object.values(w.sessions ?? {}))
    .concat(Object.values(progress.gs ?? {}), Object.values(progress.cp ?? {}))
    .map((s) => s?.date)
    .filter(Boolean)
    .sort();
  if (!dates.length) return 'Pas encore commencé';
  return 'Dernière séance : ' + new Date(dates.at(-1)).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

const subjectName = (id, level) => (id === 'monde' ? mondeLabel(level) : SUBJECTS[id]);

const runtimeWeek = (record) => (record ? weekFromData(record) : exampleWeek);

// Petite action asynchrone avec message d'erreur.
function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

// Bandeau discret pendant l'essai gratuit (rien pour un compte sans limite).
function TrialBanner({ access }) {
  if (!access || access.unlimited || access.expired) return null;
  const days = Math.ceil(access.secondsLeft / 86400);
  const end = new Date(Date.now() + access.secondsLeft * 1000).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <p className="trial-banner">
      🎁 Essai gratuit : {days <= 1 ? 'se termine dans moins d’un jour' : `plus que ${days} jours`} (jusqu’au {end}).
    </p>
  );
}

// Ce qu'il reste à préparer avec l'IA pendant l'essai (rien pour un compte sans limite).
function QuotaNote({ quota }) {
  if (!quota) return null;
  const s = (n) => (n > 1 ? 's' : '');
  return (
    <p className="trial-banner">
      Il te reste {quota.weeksLeft} semaine{s(quota.weeksLeft)} de révision sur {quota.weeks} pour l’essai, et {quota.examsLeft} examen{s(quota.examsLeft)} sur {quota.exams} aujourd’hui.
    </p>
  );
}

export default function ParentApp({ me, onRefresh, onLogout }) {
  const [view, setView] = useState({ name: 'list' });
  const child = view.childId && me.children.find((c) => c.id === view.childId);
  const toChild = (childId, weekId) => setView({ name: 'child', childId, weekId });

  if (view.name === 'add') {
    return <AddChild onBack={() => setView({ name: 'list' })} onCreated={onRefresh} />;
  }
  if (child && view.name === 'new-week') {
    return (
      <NewWeek
        child={child}
        quota={me.quota}
        onBack={() => toChild(child.id)}
        onCreated={async (week) => {
          await onRefresh();
          setView({ name: 'review', childId: child.id, weekId: week.id });
        }}
      />
    );
  }
  if (child && view.name === 'new-theme') {
    return (
      <NewTheme
        child={child}
        quota={me.quota}
        onBack={() => toChild(child.id)}
        onCreated={async ({ examId }) => {
          await onRefresh();
          // Le brouillon s'ouvre tout de suite : le parent le relit et le valide.
          navigate(withChild(`/examen/${examId}`, child.id));
        }}
      />
    );
  }
  const reviewed = child && view.name === 'review' && child.weeks.find((w) => w.id === view.weekId);
  if (reviewed) {
    return (
      <WeekReview
        key={reviewed.id}
        child={child}
        record={reviewed}
        onBack={() => toChild(child.id, reviewed.id)}
        onSaved={async () => {
          await onRefresh();
          toChild(child.id, reviewed.id);
        }}
        onDeleted={async () => {
          await onRefresh();
          toChild(child.id);
        }}
      />
    );
  }
  if (child) {
    return (
      <ChildDetail
        child={child}
        aiReady={me.aiReady}
        selectedWeekId={view.weekId}
        onSelectWeek={(weekId) => toChild(child.id, weekId)}
        onNewWeek={() => setView({ name: 'new-week', childId: child.id })}
        onNewTheme={() => setView({ name: 'new-theme', childId: child.id })}
        onReview={(weekId) => setView({ name: 'review', childId: child.id, weekId })}
        onBack={() => setView({ name: 'list' })}
        onRefresh={onRefresh}
      />
    );
  }

  return (
    <main className="screen parent">
      <div className="topbar">
        <h2>Mes enfants</h2>
        <button type="button" className="secondary-btn small-btn" onClick={onLogout}>Se déconnecter</button>
      </div>
      <p className="muted small">Connecté : {me.parent.email}</p>
      <TrialBanner access={me.access} />
      <QuotaNote quota={me.quota} />

      {me.children.length === 0 && (
        <section className="card">
          <h3>Bienvenue !</h3>
          <p>Commence par créer le compte de ton enfant : il pourra se connecter sur sa tablette.</p>
        </section>
      )}

      <div className="child-list">
        {me.children.map((c) => {
          const parcours = PARCOURS[c.level];
          const record = currentWeekRecord(c.weeks);
          const week = runtimeWeek(record);
          const progress = weekProgress(normalizeProgress(c.progress), week.id);
          const stars = parcours ? parcours.totalStars(normalizeProgress(c.progress)) : week.steps.reduce((sum, s) => sum + (progress.sessions[s.id]?.stars ?? 0), 0);
          return (
            <button key={c.id} type="button" className="child-card" onClick={() => toChild(c.id)}>
              <span className="avatar" aria-hidden="true">{c.firstName[0]?.toUpperCase()}</span>
              <span className="child-text">
                <strong>{c.firstName}</strong>
                <small>Identifiant : {c.username}</small>
                {parcours ? (
                  <small>{parcours.name}</small>
                ) : (
                  <small>{record ? `${record.title} · évaluation ${record.evaluationLabel}` : 'Pas encore de semaine créée'}</small>
                )}
                <small>{lastActivity(normalizeProgress(c.progress))}</small>
              </span>
              <span className="total-stars">★ {stars}</span>
            </button>
          );
        })}
      </div>

      <Programme kids={me.children} />

      <button type="button" className="primary-btn wide" onClick={() => setView({ name: 'add' })}>+ Ajouter un enfant</button>

      <section className="card how-to">
        <h3>Sur la tablette de ton enfant</h3>
        <ol>
          <li>Ouvre <b>{siteUrl()}</b> dans Safari ou Chrome.</li>
          <li>Choisis « Je suis un enfant », puis entre son identifiant et son mot de passe.</li>
          <li>Dans le menu du navigateur, choisis « Ajouter à l’écran d’accueil » : l’icône de Piou apparaît comme une appli.</li>
        </ol>
        <p className="muted small">La tablette reste connectée : ton enfant n’aura pas à retaper son mot de passe.</p>
      </section>
    </main>
  );
}

function ClassPicker({ value, onChange, disabled }) {
  return (
    <div className="class-picker" role="radiogroup" aria-label="Classe">
      {CLASSES.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={value === c.id} className={`class-option ${value === c.id ? 'on' : ''}`} disabled={disabled} onClick={() => onChange(c.id)}>
          <strong>{c.label}</strong>
          <small>{c.hint}</small>
        </button>
      ))}
    </div>
  );
}

function AddChild({ onBack, onCreated }) {
  const [firstName, setFirstName] = useState('');
  const [level, setLevel] = useState('');
  const [password, setPassword] = useState('');
  const [created, setCreated] = useState(null);
  const { busy, error, run } = useAction();

  if (created) {
    return (
      <main className="screen parent">
        <TopBar title="Compte créé" onBack={onBack} />
        <section className="card credentials">
          <h3>Le compte de {created.firstName} est prêt ✅</h3>
          <dl>
            <dt>Identifiant</dt>
            <dd>{created.username}</dd>
            <dt>Mot de passe</dt>
            <dd>{created.password}</dd>
          </dl>
          <p>Note-les quelque part : le mot de passe ne sera plus affiché (tu pourras toujours le changer).</p>
          <button type="button" className="primary-btn" onClick={onBack}>C’est noté</button>
        </section>
      </main>
    );
  }

  return (
    <main className="screen parent">
      <TopBar title="Ajouter un enfant" onBack={onBack} />
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            if (!level) throw new Error('Choisis la classe de ton enfant.');
            const { username } = await api('child_create', { firstName: firstName.trim(), password, level });
            setCreated({ firstName: firstName.trim(), username, password });
            onCreated();
          });
        }}
      >
        <p className="muted">Ton enfant se connectera avec un identifiant (créé automatiquement) et ce mot de passe. Aucune adresse e-mail n’est nécessaire.</p>
        <label htmlFor="child-first-name">Prénom</label>
        <input id="child-first-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required maxLength={60} />
        <label>Classe</label>
        <ClassPicker value={level} onChange={setLevel} />
        <label htmlFor="child-new-password">Mot de passe (facile à retenir pour lui)</label>
        <PasswordInput id="child-new-password" value={password} onChange={setPassword} autoComplete="new-password" />
        <p className="hint">Au moins 6 caractères.</p>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Création…' : 'Créer le compte'}</button>
      </form>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Fiche d'un enfant : ses semaines, sa progression, ses réglages
// ---------------------------------------------------------------------------

function ChildDetail({ child, aiReady, selectedWeekId, onSelectWeek, onNewWeek, onNewTheme, onReview, onBack, onRefresh }) {
  const allProgress = normalizeProgress(child.progress);
  const record = child.weeks.find((w) => w.id === selectedWeekId) ?? currentWeekRecord(child.weeks);
  const week = useMemo(() => runtimeWeek(record), [record]);
  const progress = weekProgress(allProgress, week.id);
  const current = currentWeekRecord(child.weeks);
  const settings = settingsOf(child);
  // La semaine d'exemple est de niveau CE1 : pas pour les autres classes.
  const showWeek = !week.example || hasExampleWeek(child.level);
  const missedCount = Object.keys(progress.missed).length;
  const [confirm, setConfirm] = useState(null); // 'reset' | 'delete'
  const [newPassword, setNewPassword] = useState('');
  const [passwordOk, setPasswordOk] = useState(false);
  const { busy, error, run } = useAction();

  const changeSetting = (patch) =>
    run(async () => {
      await api('child_settings', { childId: child.id, settings: { ...settings, ...patch } });
      await onRefresh();
    });
  const changeLevel = (level) =>
    level !== child.level &&
    run(async () => {
      await api('child_level', { childId: child.id, level });
      await onRefresh();
    });
  const parcours = PARCOURS[child.level];

  return (
    <main className="screen parent">
      <TopBar title={child.firstName} onBack={onBack} />
      <p className="muted small">Identifiant : <b>{child.username}</b> · {parcours ? parcours.name : className(child.level)} · {lastActivity(allProgress)}</p>

      {child.level === 'cp' && (
        <SoundsPicker saved={settings.cpSounds} firstName={child.firstName} busy={busy} onSave={(cpSounds) => changeSetting({ cpSounds })} />
      )}
      {child.level === 'gs' && (
        <NumbersPicker saved={settings.gsNumbers} firstName={child.firstName} busy={busy} onSave={(gsNumbers) => changeSetting({ gsNumbers })} />
      )}
      {parcours && <GamesProgress parcours={parcours} progress={allProgress} />}

      {!parcours && (<>
      <section className="card">
        <h3>Semaines de révision</h3>
        <p className="muted small">Chaque semaine, prends en photo les fiches de la classe : l’IA prépare les leçons, les entraînements et l’évaluation blanche.</p>
        {child.weeks.length > 0 && (
          <ul className="week-list">
            {child.weeks.map((w) => (
              <li key={w.id} className={w.id === record?.id ? 'selected' : ''}>
                <button type="button" className="week-row" onClick={() => onSelectWeek(w.id)}>
                  <strong>{w.title}</strong>
                  <small>Évaluation {w.evaluationLabel}{w.id === current?.id ? ' · semaine en cours' : ''}</small>
                </button>
                <button type="button" className="secondary-btn small-btn" onClick={() => onReview(w.id)}>Relire</button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="primary-btn" onClick={onNewWeek} disabled={!aiReady}>📷 Nouvelle semaine à partir des fiches</button>
        {!aiReady && (
          <p className="error small">
            La création par IA n’est pas encore configurée : ajoute ta clé API Claude dans <code>server/api/config.php</code> (« anthropic_api_key »).
          </p>
        )}
      </section>

      <section className="card">
        <h3>Évaluations sur un thème</h3>
        <p className="muted small">
          Choisis un thème ({!hasExampleWeek(child.level) ? '« les fractions », « le passé composé »' : '« les tables de 3 et 4 », « le son o : o, au, eau »'}…) ou prends des fiches en photo :
          l’IA prépare l’évaluation, et si tu veux des leçons et des exercices pour réviser. Tu relis l’évaluation avant que {child.firstName} la voie.
        </p>
        {child.themes?.length > 0 && (
          <ul className="week-list">
            {child.themes.map((t) => (
              <li key={t.id}>
                <button type="button" className="week-row" onClick={() => navigate(withChild(`/theme/${t.id}`, child.id))}>
                  <strong>{t.emoji} {t.title}</strong>
                  <small>
                    Évaluation {t.evaluationLabel} ·{' '}
                    {t.drafts.length ? '✍️ à relire' : t.pending.length ? 'à faire' : t.stats ? `dernière note ${String(t.stats.last).replace('.', ',')}/10` : 'pas encore passée'}
                  </small>
                </button>
                {t.drafts.length > 0 && (
                  <button type="button" className="primary-btn small-btn" onClick={() => navigate(withChild(`/examen/${t.drafts[0].id}`, child.id))}>Relire</button>
                )}
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="primary-btn" onClick={onNewTheme} disabled={!aiReady}>✨ Nouvelle évaluation</button>
      </section>

      {showWeek && (<>
      <section className="card">
        <h3>{week.title}{week.example ? ' (en attendant tes fiches)' : ''}</h3>
        <ul className="parent-list">
          {week.steps.map((s) => {
            const r = progress.sessions[s.id];
            return (
              <li key={s.id}>
                <span>{s.emoji} {s.title}</span>
                <span className="muted">
                  {!r?.done ? 'Pas encore fait' : r.lastTotal ? `${r.lastScore}/${r.lastTotal} (${r.attempts} fois)` : 'Fait'}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="muted">
          {missedCount} question{missedCount > 1 ? 's' : ''} ratée{missedCount > 1 ? 's' : ''} en attente : elles reviendront dans les prochaines séances.
        </p>
      </section>

      <section className="card">
        <h3>Compétences</h3>
        {Object.keys(SUBJECTS)
          .filter((subject) => Object.values(week.skills).some((s) => s.subject === subject))
          .map((subject) => (
            <div key={subject}>
              <h4>{subjectName(subject, child.level)}</h4>
              <ul className="parent-list">
                {Object.entries(week.skills)
                  .filter(([, s]) => s.subject === subject)
                  .map(([id, s]) => {
                    const stat = progress.skills[id];
                    const level = LEVELS[skillLevel(stat)];
                    return (
                      <li key={id}>
                        <span>{s.label}</span>
                        <span className={`badge ${level.className}`}>
                          {level.label}{stat ? ` · ${stat.ok}/${stat.ok + stat.ko}` : ''}
                        </span>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
      </section>

      </>)}
      </>)}

      <section className="card">
        <h3>Réglages</h3>
        <p className="muted small">Classe (tu peux la changer : la progression est gardée)</p>
        <ClassPicker value={child.level ?? 'ce1'} onChange={changeLevel} disabled={busy} />
        <label className="toggle">
          <input type="checkbox" checked={settings.autoRead} disabled={busy} onChange={(e) => changeSetting({ autoRead: e.target.checked })} />
          Lire les consignes automatiquement
        </label>
        <label className="toggle">
          <input type="checkbox" checked={settings.slowVoice} disabled={busy} onChange={(e) => changeSetting({ slowVoice: e.target.checked })} />
          Voix plus lente
        </label>

        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            setPasswordOk(false);
            run(async () => {
              await api('child_password', { childId: child.id, password: newPassword });
              setNewPassword('');
              setPasswordOk(true);
            });
          }}
        >
          <label htmlFor="change-password">Nouveau mot de passe pour {child.firstName}</label>
          <PasswordInput id="change-password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
          <button type="submit" className="secondary-btn" disabled={busy || !newPassword}>Changer le mot de passe</button>
          {passwordOk && <p className="success">Mot de passe changé.</p>}
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h3>Zone sensible</h3>
        {confirm === 'reset' && (
          <div className="confirm-box">
            <p>Effacer toute la progression de {child.firstName} ? Les étoiles et les résultats de toutes les semaines repartent de zéro.</p>
            <div className="modal-actions">
              <button type="button" className="danger-btn" disabled={busy} onClick={() => run(async () => { await api('child_reset', { childId: child.id }); await onRefresh(); setConfirm(null); })}>Oui, effacer</button>
              <button type="button" className="secondary-btn" onClick={() => setConfirm(null)}>Annuler</button>
            </div>
          </div>
        )}
        {confirm === 'delete' && (
          <div className="confirm-box">
            <p>Supprimer le compte de {child.firstName} ? Son compte, ses semaines et toute sa progression seront effacés définitivement.</p>
            <div className="modal-actions">
              <button type="button" className="danger-btn" disabled={busy} onClick={() => run(async () => { await api('child_delete', { childId: child.id }); onBack(); await onRefresh(); })}>Supprimer définitivement</button>
              <button type="button" className="secondary-btn" onClick={() => setConfirm(null)}>Annuler</button>
            </div>
          </div>
        )}
        {!confirm && (
          <div className="modal-actions left">
            <button type="button" className="secondary-btn" onClick={() => setConfirm('reset')}>Effacer la progression</button>
            <button type="button" className="secondary-btn danger-text" onClick={() => setConfirm('delete')}>Supprimer le compte</button>
          </div>
        )}
      </section>
    </main>
  );
}

// Grande section et CP : les étoiles de chaque jeu, par domaine.
function GamesProgress({ parcours, progress }) {
  return (
    <section className="card">
      <h3>{parcours.name}</h3>
      <GamesList parcours={parcours} progress={progress} />
    </section>
  );
}

function GamesList({ parcours, progress }) {
  return (
    <>
      <p className="muted small">Chaque jeu est une séance de {parcours.sessionLength} questions lues par Piou. Les étoiles comptent les réponses trouvées du premier coup ; le jeu devient plus difficile quand l’enfant gagne 3 étoiles.</p>
      {parcours.domains.map((d) => (
        <div key={d.id}>
          <h4>{d.emoji} {d.title}</h4>
          <ul className="parent-list">
            {d.modules.map((m) => {
              const r = parcours.result(progress, m.id);
              return (
                <li key={m.id}>
                  <span>{m.emoji} {m.title}</span>
                  <span className="muted">
                    {r
                      ? `${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)} · dernière fois ${r.lastScore}/${r.lastTotal} (${r.attempts} fois, le ${new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })})`
                      : 'Pas encore joué'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Nouvelle semaine : photos des fiches → l'IA prépare tout
// ---------------------------------------------------------------------------

const WAIT_MESSAGES = [
  'Il lit les fiches…',
  'Il repère les notions importantes',
  'Il range tout dans des leçons',
  'Il prépare la dictée',
  'Il prépare les exercices',
  'Il vérifie chaque réponse',
  'Presque prêt… respire un grand coup',
];

function Waiting({ messages = WAIT_MESSAGES, duration = 'La préparation prend en général 1 à 3 minutes.' }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, messages.length - 1)), 12000);
    return () => clearInterval(t);
  }, [messages]);
  return (
    <main className="screen center">
      <Piou size={120} mood="think" />
      <h2>{messages[i]}</h2>
      <p className="muted">{duration} Garde cette page ouverte.</p>
      <div className="loader" aria-hidden="true"><span /><span /><span /></div>
    </main>
  );
}

// Photos des fiches : réduites sur l'appareil (photos.js) avant l'envoi.
function PhotoPicker({ photos, setPhotos, preparing, setPreparing }) {
  const input = useRef(null);
  async function addFiles(files) {
    setPreparing(true);
    try {
      const prepared = [];
      for (const file of files) {
        if (file.type.startsWith('image/')) prepared.push(await preparePhoto(file));
      }
      setPhotos((p) => [...p, ...prepared].slice(0, 20));
    } finally {
      setPreparing(false);
    }
  }
  return (
    <>
      <div className="photo-grid">
        {photos.map((p, i) => (
          <div key={i} className="photo-thumb">
            <img src={p.preview} alt={`Fiche ${i + 1}`} />
            <button type="button" aria-label="Retirer cette photo" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className="photo-add" onClick={() => input.current?.click()} disabled={preparing || photos.length >= 20}>
          <span aria-hidden="true">📷</span>
          {preparing ? 'Préparation…' : 'Ajouter des photos'}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }}
      />
    </>
  );
}

function NewWeek({ child, quota, onBack, onCreated }) {
  const [date, setDate] = useState(nextFriday);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState([]);
  const [preparing, setPreparing] = useState(false);
  const { busy, error, run } = useAction();

  if (busy) return <Waiting />;

  return (
    <main className="screen parent">
      <TopBar title={`Nouvelle semaine pour ${child.firstName}`} onBack={onBack} />
      <QuotaNote quota={quota} />
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const { week } = await api('week_create', {
              childId: child.id,
              evaluationDate: date,
              notes: notes.trim(),
              photos: photos.map(({ mediaType, data }) => ({ mediaType, data })),
            });
            await onCreated(week);
          });
        }}
      >
        <label htmlFor="eval-date">Date de l’évaluation</label>
        <input id="eval-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />

        <label>Photos des fiches de la semaine</label>
        <p className="hint">Une photo par page, bien à plat, nette et éclairée : leçons, mémo des mots, dictée, fiches de maths…</p>
        <PhotoPicker photos={photos} setPhotos={setPhotos} preparing={preparing} setPreparing={setPreparing} />

        <label htmlFor="week-notes">Précisions (facultatif)</label>
        <textarea
          id="week-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1000}
          placeholder="Ex. « l’évaluation porte sur la dictée 4 et les nombres jusqu’à 999 »"
        />

        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary-btn" disabled={!photos.length || preparing}>
          ✨ Préparer la semaine ({photos.length} photo{photos.length > 1 ? 's' : ''})
        </button>
      </form>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Nouvelle évaluation : un thème écrit ou des photos → l'IA prépare l'évaluation (brouillon à relire)
// ---------------------------------------------------------------------------

const THEME_SUBJECTS = {
  francais: 'Français', maths: 'Maths', monde: 'Questionner le monde', anglais: 'Anglais', emc: 'EMC', arabe: 'Arabe', autre: 'Autre',
};
const THEME_EXAMPLES = {
  francais: 'Ex. « le son o : o, au, eau », « le pluriel des noms », « le présent des verbes en -er »',
  maths: 'Ex. « les tables de 3 et 4 », « les nombres jusqu’à 999 », « additions avec retenue »',
  monde: 'Ex. « les saisons », « les états de l’eau », « les 5 sens »',
  anglais: 'Ex. « les couleurs », « les nombres de 1 à 20 », « les animaux »',
  emc: 'Ex. « les règles de la classe », « le respect des autres »',
  arabe: 'Ex. « les lettres de l’alphabet », « les couleurs »',
  autre: 'Décris ce que l’évaluation doit vérifier',
};
const THEME_EXAMPLES_CE2 = {
  ...THEME_EXAMPLES,
  francais: 'Ex. « l’imparfait », « a / à, et / est », « les accords dans le groupe nominal »',
  maths: 'Ex. « les nombres jusqu’à 10 000 », « la multiplication posée », « les fractions »',
  monde: 'Ex. « les chaînes alimentaires », « le circuit électrique », « les continents »',
  anglais: 'Ex. « se présenter », « les mois et la météo », « ce que je sais faire »',
};
const THEME_EXAMPLES_CM = {
  ...THEME_EXAMPLES,
  francais: 'Ex. « le passé composé », « COD et COI », « a / à, ce / se »',
  maths: 'Ex. « les fractions », « comparer des nombres décimaux », « la division »',
  monde: 'Ex. « la Révolution française », « les fleuves de France », « le système digestif »',
  anglais: 'Ex. « se présenter », « dire l’heure », « ce que j’aime »',
  emc: 'Ex. « les symboles de la République », « le harcèlement »',
};
const THEME_EXAMPLES_CM2 = {
  ...THEME_EXAMPLES_CM,
  francais: 'Ex. « le passé simple », « l’attribut du sujet », « l’accord du participe passé »',
  maths: 'Ex. « l’aire du rectangle », « les nombres décimaux », « additionner des fractions »',
  monde: 'Ex. « la Première Guerre mondiale », « l’Union européenne », « les volcans et les séismes »',
};
const themeExamples = (level) => ({ ce2: THEME_EXAMPLES_CE2, cm1: THEME_EXAMPLES_CM, cm2: THEME_EXAMPLES_CM2 }[level] ?? THEME_EXAMPLES);
const THEME_WAIT = [
  'Il lit le thème…',
  'Il repère ce qu’il faut savoir',
  'Il prépare les questions',
  'Il varie les questions',
  'Il vérifie chaque réponse',
  'Presque prêt… respire un grand coup',
];

function NewTheme({ child, quota, onBack, onCreated }) {
  const [source, setSource] = useState('theme');
  const [subject, setSubject] = useState('francais');
  const [theme, setTheme] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState([]);
  const [preparing, setPreparing] = useState(false);
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState('auto');
  const [withExercises, setWithExercises] = useState(true);
  const [date, setDate] = useState(nextFriday);
  const { busy, error, run } = useAction();
  const fromPhotos = source === 'photos';
  const ready = fromPhotos ? photos.length > 0 && !preparing : theme.trim().length >= 3;

  if (busy) {
    const long = fromPhotos || withExercises;
    return <Waiting messages={fromPhotos ? WAIT_MESSAGES : THEME_WAIT} duration={long ? 'La préparation prend en général 2 à 4 minutes.' : 'La préparation prend en général moins d’une minute.'} />;
  }

  return (
    <main className="screen parent">
      <TopBar title={`Nouvelle évaluation pour ${child.firstName}`} onBack={onBack} />
      <QuotaNote quota={quota} />
      {quota && (fromPhotos || withExercises) && <p className="hint">Avec les leçons et les exercices, cette évaluation compte pour une semaine et un examen.</p>}
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const res = await api('theme_create', {
              childId: child.id,
              source,
              subject,
              theme: theme.trim(),
              notes: notes.trim(),
              count,
              difficulty,
              withExercises: fromPhotos || withExercises,
              evaluationDate: date,
              photos: fromPhotos ? photos.map(({ mediaType, data }) => ({ mediaType, data })) : undefined,
            });
            await onCreated(res);
          });
        }}
      >
        <div className="c-chips" role="tablist">
          <button type="button" role="tab" aria-selected={!fromPhotos} className={`c-chip ${!fromPhotos ? 'on' : ''}`} onClick={() => setSource('theme')}>✏️ Sur un thème</button>
          <button type="button" role="tab" aria-selected={fromPhotos} className={`c-chip ${fromPhotos ? 'on' : ''}`} onClick={() => setSource('photos')}>📷 Depuis des photos</button>
        </div>

        <label htmlFor="theme-subject">Matière</label>
        <select id="theme-subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
          {Object.entries(THEME_SUBJECTS).map(([id, label]) => <option key={id} value={id}>{id === 'monde' ? mondeLabel(child.level) : label}</option>)}
        </select>

        <label htmlFor="theme-text">{fromPhotos ? 'Thème (facultatif)' : 'Thème de l’évaluation'}</label>
        <input
          id="theme-text"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          maxLength={300}
          required={!fromPhotos}
          placeholder={fromPhotos ? 'Ex. « évaluation de la dictée 5 »' : themeExamples(child.level)[subject]}
        />

        {fromPhotos && (
          <>
            <label>Photos des fiches</label>
            <p className="hint">Une photo par page, bien à plat, nette et éclairée. L’évaluation portera sur ces fiches.</p>
            <PhotoPicker photos={photos} setPhotos={setPhotos} preparing={preparing} setPreparing={setPreparing} />
          </>
        )}

        <div className="field-row">
          <div>
            <label htmlFor="theme-count">Nombre de questions</label>
            <select id="theme-count" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[5, 10, 15].map((n) => <option key={n} value={n}>{n} questions</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="theme-difficulty">Difficulté</label>
            <select id="theme-difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="auto">✨ Automatique</option>
              <option value="facile">🟢 Facile</option>
              <option value="moyen">🟠 Moyen</option>
              <option value="difficile">🔴 Difficile</option>
            </select>
          </div>
        </div>
        {difficulty === 'auto' && <p className="hint">Facile la première fois, puis plus difficile selon ses notes.</p>}

        <label htmlFor="theme-date">Date de l’évaluation</label>
        <input id="theme-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />

        {fromPhotos ? (
          <p className="hint">📖 Avec des photos, l’IA prépare aussi des leçons et des exercices pour réviser.</p>
        ) : (
          <label className="toggle">
            <input type="checkbox" checked={withExercises} onChange={(e) => setWithExercises(e.target.checked)} />
            Préparer aussi des leçons et des exercices pour réviser
          </label>
        )}

        <label htmlFor="theme-notes">Précisions (facultatif)</label>
        <textarea
          id="theme-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1000}
          placeholder="Ex. « surtout la table de 4 », « avec des problèmes », « sans dictée »"
        />

        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary-btn" disabled={!ready}>✨ Préparer l’évaluation</button>
        <p className="hint">Tu pourras relire les questions et retirer celles qui ne vont pas avant de la donner à {child.firstName}.</p>
      </form>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Relecture : le parent vérifie et retire ce qui ne va pas
// ---------------------------------------------------------------------------

const MIN_ITEMS = 3;

function ItemSummary({ item }) {
  switch (item.type) {
    case 'choice':
      return (
        <>
          <span>{item.prompt}{item.listen ? ` (écoute : « ${item.listen} »)` : ''}{item.show ? ` — ${item.show}` : ''}</span>
          <span className="options-line">
            {item.options.map((o) => <span key={o} className={o === item.answer ? 'good' : ''}>{o === item.answer ? '✓ ' : ''}{o}</span>)}
          </span>
        </>
      );
    case 'fill':
      return <span>Compléter : {item.before}<b>_</b>{item.after} → <b>{item.answer}</b> ({item.options.join(' / ')})</span>;
    case 'dictee':
      return <span>Dictée {item.sentence ? 'de phrase' : 'de mot'} : <b>{item.text}</b></span>;
    case 'sort':
      return (
        <span>
          {item.prompt}{' '}
          {item.columns.map((c) => `${c.label} : ${item.chips.filter((ch) => ch.col === c.id).map((ch) => ch.text).join(', ')}`).join(' · ')}
        </span>
      );
    case 'number':
      return <span>{item.prompt}{item.show ? ` (${item.show})` : ''} → <b>{item.answer}</b></span>;
    default:
      return null;
  }
}

function ExampleQuestion({ skill }) {
  const sample = useMemo(() => weekFromData({ data: { chapters: [], skills: [skill] } }).skills[skill.id]?.make(), [skill]);
  if (!sample) return null;
  return <span className="muted small">Exemple : {sample.visual?.text ?? sample.show ?? sample.prompt}</span>;
}

function WeekReview({ child, record, onBack, onSaved, onDeleted }) {
  const [data, setData] = useState(() => structuredClone(record.data));
  const [date, setDate] = useState(record.evaluationDate);
  const [openChapter, setOpenChapter] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dirty, setDirty] = useState(false);
  const { busy, error, run } = useAction();

  function edit(fn) {
    setData((d) => {
      const next = structuredClone(d);
      fn(next);
      return next;
    });
    setDirty(true);
  }

  return (
    <main className="screen parent">
      <TopBar title={`${record.title} · ${child.firstName}`} onBack={onBack} />

      <section className="card">
        <h3>Ce que l’IA a trouvé</h3>
        <p>{data.summary}</p>
        <label htmlFor="review-date">Date de l’évaluation</label>
        <input id="review-date" type="date" value={date} onChange={(e) => { setDate(e.target.value); setDirty(true); }} />
      </section>

      <section className="card">
        <h3>Leçons ({data.chapters.length})</h3>
        {data.chapters.map((ch) => (
          <div key={ch.id} className="review-chapter">
            <div className="review-head">
              <button type="button" className="week-row" onClick={() => setOpenChapter(openChapter === ch.id ? null : ch.id)}>
                <strong>{ch.emoji} {ch.title}</strong>
                <small>{subjectName(ch.subject, child.level)} · {ch.pages.length} page{ch.pages.length > 1 ? 's' : ''} · {openChapter === ch.id ? 'masquer' : 'voir'}</small>
              </button>
              <button type="button" className="icon-btn small" aria-label="Retirer cette leçon" onClick={() => edit((d) => { d.chapters = d.chapters.filter((c) => c.id !== ch.id); })}>🗑️</button>
            </div>
            {openChapter === ch.id && (
              <div className="review-pages">
                {ch.pages.map((page, i) => (
                  <div key={i} className="lesson-page preview">
                    {page.map((b, j) => <Block key={j} block={b} />)}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      <section className="card">
        <h3>Exercices ({data.skills.length} compétences)</h3>
        <p className="muted small">Retire les questions fausses ou mal lues sur les photos. Chaque compétence garde au moins {MIN_ITEMS} questions.</p>
        {data.skills.map((sk, si) => (
          <div key={sk.id} className="review-skill">
            <div className="review-head">
              <div>
                <strong>{sk.label}</strong>
                <small className="muted"> · {subjectName(sk.subject, child.level)}</small>
              </div>
              <button type="button" className="icon-btn small" aria-label="Retirer cette compétence" onClick={() => edit((d) => { d.skills.splice(si, 1); })}>🗑️</button>
            </div>
            {sk.source === 'generator' ? (
              <p className="small">
                🔢 Questions de calcul fabriquées automatiquement, toujours nouvelles. <ExampleQuestion skill={sk} />
              </p>
            ) : (
              <ul className="review-items">
                {sk.items.map((it, ii) => (
                  <li key={ii}>
                    <div className="review-item-text"><ItemSummary item={it} /></div>
                    <button
                      type="button"
                      className="remove-btn"
                      disabled={sk.items.length <= MIN_ITEMS}
                      aria-label="Retirer cette question"
                      onClick={() => edit((d) => { d.skills[si].items.splice(ii, 1); })}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>

      {error && <p className="error">{error}</p>}
      <div className="review-actions">
        <button
          type="button"
          className="primary-btn"
          disabled={busy || !dirty}
          onClick={() => run(async () => {
            await api('week_save', { weekId: record.dbId, evaluationDate: date, data });
            await onSaved();
          })}
        >
          {dirty ? 'Enregistrer les changements' : 'Aucun changement'}
        </button>
        {confirmDelete ? (
          <>
            <button type="button" className="danger-btn" disabled={busy} onClick={() => run(async () => { await api('week_delete', { weekId: record.dbId }); await onDeleted(); })}>Oui, supprimer la semaine</button>
            <button type="button" className="secondary-btn" onClick={() => setConfirmDelete(false)}>Annuler</button>
          </>
        ) : (
          <button type="button" className="secondary-btn danger-text" onClick={() => setConfirmDelete(true)}>Supprimer cette semaine</button>
        )}
      </div>
    </main>
  );
}

// Le programme de la classe de l'enfant choisi : les cours et les examens (CE1, CE2, CM), ou les jeux (grande section, CP :
// le serveur n'a pas de cours pour eux, il répondrait avec ceux du CE1).
function Programme({ kids }) {
  const [childId, setChildId] = useState((kids.find((c) => !PARCOURS[c.level]) ?? kids[0])?.id);
  const [data, setData] = useState(null);
  const kid = kids.find((c) => c.id === childId);
  const parcours = PARCOURS[kid?.level];
  useEffect(() => {
    setData(null);
    if (parcours) return undefined;
    let current = true; // on ignore la réponse si le parent a déjà choisi un autre enfant
    api('home', { childId }).then((d) => current && setData(d)).catch(() => current && setData({ subjects: [] }));
    return () => {
      current = false;
    };
  }, [childId, parcours, kid?.level]);
  return (
    <section className="c-section">
      <h2 className="c-section-title">📚 Le programme de {parcours ? parcours.name : className(kid?.level)}</h2>
      {!parcours && <p className="muted small">Ouvre une matière pour lire les cours et voir les examens{kids.length ? '' : ' (ajoute un enfant pour suivre ses résultats)'}.</p>}
      {kids.length > 1 && (
        <div className="c-chips">
          {kids.map((c) => (
            <button key={c.id} type="button" className={`c-chip ${childId === c.id ? 'on' : ''}`} onClick={() => setChildId(c.id)}>{c.firstName}</button>
          ))}
        </div>
      )}
      {parcours ? (
        <div className="card"><GamesList parcours={parcours} progress={normalizeProgress(kid.progress)} /></div>
      ) : (
        <div className="c-subject-grid">
          {(data?.subjects ?? []).map((s, i) => <SubjectCard key={s.id} subject={s} index={i} childId={childId} />)}
        </div>
      )}
    </section>
  );
}
