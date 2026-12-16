import { useEffect, useMemo, useRef, useState } from 'react';
import Piou from '../components/Piou.jsx';
import { api } from '../lib/api.js';
import { navigate, withChild } from '../lib/route.js';
import { canSpeak, speak, stopSpeaking } from '../lib/speech.js';
import { ExamPreparing, XpBar, useStartExam } from './screens.jsx';
import {
  Confetti, Confirm, DIFFICULTY, ErrorPage, Illustration, Inline, Loading, Stars, TopBar, Working,
  dateLabel, fmtScore, langOf, plain, starsFor, useApi,
} from './ui.jsx';

// Les réponses en cours restent sur la tablette : on peut faire une pause.
const draftKey = (id) => `premier-envol-copie-${id}`;
function loadDraft(id, n) {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(id)) ?? 'null');
    if (Array.isArray(d) && d.length === n) return d;
  } catch {
    // brouillon illisible
  }
  return Array(n).fill(null);
}
const answered = (v) => v !== null && v !== undefined && v !== '';

// Page de départ d'un examen : son module du programme, ou son thème.
const examHome = (exam, childId) => withChild(exam.themeId ? `/theme/${exam.themeId}` : `/module/${exam.moduleId}`, childId);

export default function ExamPage({ examId, childId, role, subjects }) {
  const { data, setData, error, loading, reload } = useApi('exam_get', { examId, childId }, [examId, childId]);
  const [result, setResult] = useState(null);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorPage error={error} onRetry={() => reload()} />;
  const exam = data.exam;
  const color = subjects?.[exam.subject];
  if (exam.status === 'ready' || exam.status === 'draft') {
    if (role === 'parent') return <ParentPreview exam={exam} color={color} childId={childId} />;
    return (
      <ExamTaking
        exam={exam}
        color={color}
        onDone={(res) => {
          setResult(res);
          setData({ exam: res.exam });
          window.scrollTo(0, 0);
        }}
      />
    );
  }
  return <Results exam={exam} result={result} color={color} role={role} childId={childId} />;
}

// ---------- Passer l'examen ----------

function AnswerInput({ value, onChange, onEnter, lang }) {
  return (
    <div className="c-answer-zone">
      <input
        className="c-answer-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onEnter()}
        placeholder="Écris ta réponse ici"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={120}
        lang={lang}
        dir="auto"
        autoFocus
      />
    </div>
  );
}

function Dictation({ question, value, onChange }) {
  const [plays, setPlays] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => {
      if (canSpeak) {
        speak(question.audio, { slower: false });
        setPlays((n) => n + 1);
      }
    }, 450);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [question.audio]);
  return (
    <div className="c-dictation">
      <p className="c-q-text">Écoute bien, puis écris ce que tu entends.</p>
      {canSpeak ? (
        <div className="c-listen">
          <button type="button" className="c-listen-btn" onClick={() => { speak(question.audio); setPlays((n) => n + 1); ref.current?.focus(); }}>
            <span className={`c-speaker ${plays ? '' : 'pulse'}`}>🔊</span>
            <span>{plays ? 'Réécouter' : 'Écouter'}</span>
          </button>
          <button type="button" className="c-listen-btn slow" onClick={() => { speak(question.audio, { slower: true }); setPlays((n) => n + 1); }}>
            <span className="c-speaker">🐢</span>
            <span>Lentement</span>
          </button>
        </div>
      ) : (
        <p className="error">Cette tablette ne sait pas lire à voix haute. Essaie avec Safari ou Chrome.</p>
      )}
      <textarea
        ref={ref}
        className="c-answer-input c-dictation-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder="Écris ici…"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={300}
      />
      <small className="muted">La correction automatique du clavier est désactivée : c’est toi qui écris !</small>
    </div>
  );
}

function ExamTaking({ exam, color, onDone }) {
  const questions = exam.questions;
  const [answers, setAnswers] = useState(() => loadDraft(exam.id, questions.length));
  const [index, setIndex] = useState(() => {
    const first = loadDraft(exam.id, questions.length).findIndex((a) => !answered(a));
    return first === -1 ? questions.length - 1 : first;
  });
  const [dir, setDir] = useState('next');
  const [askSubmit, setAskSubmit] = useState(false);
  const [askPause, setAskPause] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(draftKey(exam.id), JSON.stringify(answers));
    } catch {
      // pas de stockage
    }
  }, [answers, exam.id]);

  const q = questions[index];
  const count = answers.filter(answered).length;
  const last = index === questions.length - 1;
  const lang = langOf(exam.subject);
  const set = (v) => setAnswers((a) => a.map((x, i) => (i === index ? v : x)));
  const go = (i) => {
    stopSpeaking();
    setDir(i > index ? 'next' : 'prev');
    setIndex(i);
  };

  async function submit() {
    setSending(true);
    setError('');
    try {
      const res = await api('exam_submit', { examId: exam.id, answers });
      try {
        localStorage.removeItem(draftKey(exam.id));
      } catch {
        // rien
      }
      onDone(res);
    } catch (e) {
      setError(e.message);
      setSending(false);
      setAskSubmit(false);
    }
  }

  if (sending) {
    return (
      <main className="screen">
        <Working title="Piou corrige ta copie…" messages={['Il sort son stylo vert', 'Il compte les points', 'Suspense…']} />
      </main>
    );
  }

  return (
    <main className="screen c-exam-page" data-color={color}>
      <header className="c-exam-top">
        <button type="button" className="icon-btn" onClick={() => setAskPause(true)} aria-label="Accueil (pause)">🏠</button>
        <div className="c-exam-progress" aria-label={`Question ${index + 1} sur ${questions.length}`}>
          {questions.map((_, i) => (
            <button key={i} type="button" className={`c-dot ${i === index ? 'current' : ''} ${answered(answers[i]) ? 'done' : ''}`} onClick={() => go(i)} aria-label={`Question ${i + 1}`} />
          ))}
        </div>
        <span className="c-exam-count">{index + 1}/{questions.length}</span>
      </header>

      <section key={index} className={`card c-question-card slide-${dir}`}>
        <div className="c-question-head">
          <span className="c-q-num">Question {index + 1}</span>
          <span className="c-tag">{exam.moduleEmoji} {DIFFICULTY[exam.difficulty]}</span>
        </div>
        {q.type === 'dictee' ? (
          <Dictation question={q} value={answers[index] ?? ''} onChange={set} />
        ) : (
          <>
            <div className="c-q-line">
              <p className="c-q-text"><Inline text={q.enonce} /></p>
              <button type="button" className="listen-mini" onClick={() => speak(plain(q.enonce))} aria-label="Écouter la question">🔊</button>
            </div>
            <Illustration ill={q.illustration} subject={exam.subject} />
            {q.type === 'choix' ? (
              <div className="c-choices">
                {q.choix.map((c, i) => (
                  <button key={i} type="button" className={`c-choice ${answers[index] === i ? 'selected' : ''}`} style={{ '--i': i }} onClick={() => set(i)}>
                    <span className="c-choice-letter">{'ABCD'[i]}</span>
                    <span className="c-choice-text"><Inline text={c} /></span>
                  </button>
                ))}
              </div>
            ) : (
              <AnswerInput value={answers[index] ?? ''} onChange={set} onEnter={() => !last && go(index + 1)} lang={lang} />
            )}
          </>
        )}
      </section>

      <div className="c-exam-nav">
        <button type="button" className="secondary-btn" disabled={index === 0} onClick={() => go(index - 1)}>← Précédente</button>
        {last ? (
          <button type="button" className="primary-btn" onClick={() => setAskSubmit(true)}>Rendre ma copie 🎉</button>
        ) : (
          <button type="button" className="primary-btn" onClick={() => go(index + 1)}>{answered(answers[index]) ? 'Suivante →' : 'Passer →'}</button>
        )}
      </div>
      {error && <p className="error">{error}</p>}

      {askSubmit && (
        <Confirm
          title="Rendre ta copie ?"
          text={count === questions.length
            ? `Tu as répondu aux ${questions.length} questions. Bravo !`
            : `Tu as répondu à ${count} question${count > 1 ? 's' : ''} sur ${questions.length}. Les questions sans réponse compteront 0.`}
          confirm="Oui, je rends !"
          onCancel={() => setAskSubmit(false)}
          onConfirm={submit}
        />
      )}
      {askPause && (
        <Confirm
          title="Faire une pause ?"
          text="Tes réponses sont gardées : tu retrouveras cet examen dans « Examens à faire »."
          confirm="Faire une pause"
          onCancel={() => setAskPause(false)}
          onConfirm={() => navigate('/')}
        />
      )}
    </main>
  );
}

// ---------- Résultats et correction ----------

function verdict(score) {
  if (score >= 10) return { mood: 'cheer', title: 'PARFAIT !!!', text: '10 sur 10, tu es un vrai champion !' };
  if (score >= 8) return { mood: 'cheer', title: 'Excellent !', text: 'Tu maîtrises très bien ce module !' };
  if (score >= 6) return { mood: 'happy', title: 'Bien joué !', text: 'Encore un petit effort et ce sera parfait.' };
  if (score >= 4) return { mood: 'happy', title: 'Tu progresses !', text: 'Relis la correction, puis retente ta chance.' };
  return { mood: 'oops', title: 'On ne lâche rien !', text: 'Relis le cours tranquillement : le prochain examen sera meilleur.' };
}

function CountUp({ to, ms = 1400 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(to);
    const start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / ms);
      setV(Math.round(to * (1 - Math.pow(1 - t, 3)) * 2) / 2);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return fmtScore(v);
}

function levelOf(xp) {
  let level = 1;
  let need = 100;
  while (xp >= need) {
    xp -= need;
    level++;
    need = 100 + 50 * (level - 1);
  }
  return { level, into: xp, need };
}

function Results({ exam, result, color, role, childId }) {
  const score = exam.score ?? 0;
  const fresh = !!result;
  const v = verdict(score);
  const [extras, setExtras] = useState(!fresh);
  const [xp, setXp] = useState(null);
  const again = useStartExam(exam.moduleId, exam.themeId);
  const byNumber = useMemo(() => new Map((exam.results ?? []).map((r) => [r.numero, r])), [exam.results]);

  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => setExtras(true), 1700);
    api('home').then((h) => setXp(h.progress)).catch(() => {});
    return () => clearTimeout(t);
  }, [fresh]);

  if (again.busy) return <ExamPreparing module={{ emoji: exam.moduleEmoji, title: exam.moduleTitle, format: exam.format }} />;

  const lvl = xp ? levelOf(xp.xp) : null;
  return (
    <main className="screen c-results-page" data-color={color}>
      {fresh && score >= 7 && <Confetti burst={score >= 10 ? 2 : 1} />}
      <TopBar title={<>{exam.moduleEmoji} {exam.moduleTitle}</>} back={examHome(exam, childId)} color={color} />
      <section className={`card c-score-card ${fresh ? 'pop-in' : ''}`}>
        <Piou mood={fresh ? v.mood : 'happy'} size={fresh ? 130 : 96} />
        <div className="c-score-big">{fresh ? <CountUp to={score} /> : fmtScore(score)}<span>/10</span></div>
        <Stars count={starsFor(score)} size="lg" animate={fresh} />
        <h1 className="c-score-title">{v.title}</h1>
        <p className="muted">{fresh ? v.text : `Examen du ${dateLabel(exam.finishedAt)} · ${DIFFICULTY[exam.difficulty]}`}</p>
        {fresh && extras && result.xpGained > 0 && (
          <div className="c-xp-gain pop-in">
            <span className="c-xp-plus">+{result.xpGained} XP</span>
            {lvl && <XpBar level={lvl.level} into={lvl.into} need={lvl.need} />}
          </div>
        )}
        {fresh && extras && result.masteredNow && <div className="c-banner pop-in">👑 Module maîtrisé ! Bravo !</div>}
      </section>

      <div className="c-result-actions">
        {role === 'child' && (
          <button type="button" className="primary-btn" onClick={again.start}>🔄 {exam.format === 'dictee' ? 'Nouvelle dictée' : 'Nouvel examen'}</button>
        )}
        {exam.themeId ? (
          <a href={'#' + examHome(exam, childId)} className="secondary-btn c-link-btn">📖 Revoir le thème</a>
        ) : (
          <a href={`#/cours/${exam.moduleId}`} className="secondary-btn c-link-btn">📖 Revoir le cours</a>
        )}
        <a href="#/" className="secondary-btn c-link-btn">🏠 Accueil</a>
      </div>
      {again.error && <p className="error">{again.error}</p>}

      <h2 className="c-section-title">La correction</h2>
      <div className="c-corrections">
        {exam.questions.map((q, i) => (
          <Correction key={q.numero} q={q} answer={exam.answers?.[i] ?? null} result={byNumber.get(q.numero)} index={i} exam={exam} />
        ))}
      </div>
    </main>
  );
}

function Correction({ q, answer, result, index, exam }) {
  const points = result?.points ?? 0;
  const state = points >= 1 ? 'ok' : points > 0 ? 'half' : 'ko';
  const partTitle = q.partie ? exam.courseParts?.[q.partie - 1] : null;
  return (
    <article className={`card c-correction ${state} pop-in`} style={{ '--i': Math.min(index, 10) }}>
      <div className="c-correction-head">
        <span className="c-correction-icon">{state === 'ok' ? '✓' : state === 'half' ? '½' : '✗'}</span>
        <span className="c-q-num">Question {q.numero}</span>
        <span className="c-correction-points">{fmtScore(points)} pt</span>
      </div>
      {q.type === 'dictee' ? (
        <>
          <p className="muted">Il fallait écrire :</p>
          <p className="c-dictation-expected">{q.texte}</p>
          <p className="muted">Tu as écrit :</p>
          <p className="c-dictation-diff">
            {(result?.diff ?? []).length ? (
              result.diff.map((d, i) =>
                d.ok ? (
                  <span key={i} className="w-ok">{d.ecrit} </span>
                ) : (
                  <span key={i} className="w-ko">
                    {d.ecrit ? <s>{d.ecrit}</s> : <span className="w-missing">(oublié)</span>}
                    {d.attendu && <span className="w-fix">{d.attendu}</span>}{' '}
                  </span>
                ),
              )
            ) : (
              <em>(rien)</em>
            )}
          </p>
          {result?.fautes > 0 && <p className="muted">{result.fautes} faute{result.fautes > 1 ? 's' : ''}</p>}
        </>
      ) : (
        <>
          <p className="c-q-text small"><Inline text={q.enonce} /></p>
          <Illustration ill={q.illustration} subject={exam.subject} />
          {q.type === 'choix' ? (
            <div className="c-choices review">
              {q.choix.map((c, i) => (
                <div key={i} className={`c-choice ${i === q.bonneReponse ? 'right' : ''} ${answer === i && i !== q.bonneReponse ? 'wrong' : ''}`}>
                  <span className="c-choice-letter">{'ABCD'[i]}</span>
                  <span className="c-choice-text"><Inline text={c} /></span>
                  {answer === i && <span className="c-choice-mine">ta réponse</span>}
                </div>
              ))}
              {answer === null && <p className="muted">Pas de réponse.</p>}
            </div>
          ) : (
            <div className="c-short-review">
              <p>Ta réponse : <strong className={result?.correct ? 'good-text' : 'bad-text'}>{answer || '(pas de réponse)'}</strong></p>
              {!result?.correct && <p>Bonne réponse : <strong className="good-text">{q.reponsesAcceptees?.[0]}</strong></p>}
            </div>
          )}
        </>
      )}
      {q.explication && (
        <div className="c-explanation">
          <span className="c-example-label">Explication</span>
          <p><Inline text={q.explication} /></p>
        </div>
      )}
      {q.partie > 0 && (
        <a href={`#/cours/${exam.moduleId}?partie=${q.partie}`} className="c-course-link">
          📖 Revoir la partie {q.partie} du cours{partTitle ? ` : ${partTitle}` : ''}
        </a>
      )}
    </article>
  );
}

// Le parent voit les questions (et les réponses) d'un examen pas encore passé.
// Brouillon (évaluation sur un thème) : il retire les questions qui ne vont pas, puis la valide pour l'enfant.
function ParentPreview({ exam, color, childId }) {
  const draft = exam.status === 'draft';
  const [removed, setRemoved] = useState(() => new Set());
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const kept = exam.questions.length - removed.size;
  const toggle = (n) => setRemoved((r) => {
    const next = new Set(r);
    if (next.has(n)) next.delete(n);
    else next.add(n);
    return next;
  });

  async function act(kind, fn) {
    setBusy(kind);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
      setBusy('');
    }
  }
  const publish = () => act('publish', async () => {
    await api('exam_publish', { examId: exam.id, remove: [...removed] });
    navigate(examHome(exam, childId), true);
  });
  const regenerate = () => act('regenerate', async () => {
    const { id } = await api('exam_regenerate', { examId: exam.id });
    navigate(withChild(`/examen/${id}`, childId), true);
  });
  const remove = () => act('delete', async () => {
    await api('exam_delete', { examId: exam.id });
    navigate(examHome(exam, childId), true);
  });

  if (busy === 'regenerate') {
    return (
      <main className="screen" data-color={color}>
        <TopBar title={<>{exam.moduleEmoji} {exam.moduleTitle}</>} color={color} />
        <Working title="Piou prépare d’autres questions…" messages={['Il relit le thème', 'Il cherche de nouvelles questions', 'Il vérifie chaque réponse']} />
      </main>
    );
  }

  return (
    <main className="screen" data-color={color}>
      <TopBar title={<>{exam.moduleEmoji} {exam.moduleTitle}</>} back={examHome(exam, childId)} color={color} />
      <div className="card c-empty-tip">
        <Piou size={80} mood="happy" />
        <p className="bubble">
          {draft
            ? 'Voici l’évaluation préparée, avec les réponses. Retire les questions fausses ou mal choisies, puis valide-la : ton enfant la verra sur sa tablette.'
            : 'Cet examen attend que l’enfant le passe. Voici les questions, avec les réponses (l’enfant, lui, ne les voit pas).'}
        </p>
      </div>
      <h2 className="c-section-title">Les {exam.questions.length} questions · {DIFFICULTY[exam.difficulty]}</h2>
      <div className="c-corrections">
        {exam.questions.map((q, i) => (
          <article key={q.numero} className={`card c-correction preview pop-in ${removed.has(q.numero) ? 'removed' : ''}`} style={{ '--i': Math.min(i, 10), opacity: removed.has(q.numero) ? 0.45 : 1 }}>
            <div className="c-correction-head">
              <span className="c-q-num">Question {q.numero}</span>
              <span className="c-tag">{q.type === 'choix' ? 'QCM' : q.type === 'dictee' ? 'Dictée' : 'Réponse courte'}</span>
              {draft && (
                <button type="button" className="secondary-btn c-btn-sm" onClick={() => toggle(q.numero)}>
                  {removed.has(q.numero) ? '↩︎ Garder' : '✕ Retirer'}
                </button>
              )}
            </div>
            {q.type === 'dictee' ? (
              <p className="c-dictation-expected">{q.texte}</p>
            ) : (
              <>
                <p className="c-q-text small"><Inline text={q.enonce} /></p>
                <Illustration ill={q.illustration} subject={exam.subject} />
                {q.type === 'choix' ? (
                  <div className="c-choices review">
                    {q.choix.map((c, j) => (
                      <div key={j} className={`c-choice ${j === q.bonneReponse ? 'right' : ''}`}>
                        <span className="c-choice-letter">{'ABCD'[j]}</span>
                        <span className="c-choice-text"><Inline text={c} /></span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>Réponse : <strong className="good-text">{q.reponsesAcceptees.join(' ou ')}</strong></p>
                )}
              </>
            )}
            {q.explication && <p className="muted small">{q.explication}</p>}
          </article>
        ))}
      </div>

      {draft && (
        <div className="c-result-actions">
          <button type="button" className="primary-btn" disabled={!!busy || kept < 3} onClick={publish}>
            {busy === 'publish' ? 'Validation…' : `✅ Valider (${kept} question${kept > 1 ? 's' : ''})`}
          </button>
          <button type="button" className="secondary-btn" disabled={!!busy} onClick={regenerate}>🔄 D’autres questions</button>
          <button type="button" className="secondary-btn danger-text" disabled={!!busy} onClick={remove}>Supprimer le brouillon</button>
        </div>
      )}
      {draft && kept < 3 && <p className="error">Garde au moins 3 questions.</p>}
      {error && <p className="error">{error}</p>}
    </main>
  );
}
