import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { week as exampleWeek } from './data/semaine.js';
import { api } from './lib/api.js';
import { buildSession, freePracticeStep } from './lib/session.js';
import { setSlowVoice, stopSpeaking } from './lib/speech.js';
import { DEFAULT_SETTINGS, loadLocal, markLessonSeen, normalizeProgress, recordSession, saveLocal, weekProgress, withWeekProgress } from './lib/storage.js';
import { weekFromData } from './lib/weekFromData.js';
import Catalogue, { isCatalogueRoute } from './catalogue/Catalogue.jsx';
import { ChildHome, WeeksHistory } from './catalogue/screens.jsx';
import { match, navigate, useRoute } from './lib/route.js';
import Piou from './components/Piou.jsx';
import Home, { LogoutModal } from './screens/Home.jsx';
import Lesson from './screens/Lesson.jsx';
import Lessons from './screens/Lessons.jsx';
import Results from './screens/Results.jsx';
import Session from './screens/Session.jsx';

// Point de départ : la copie de la tablette si elle contient des résultats pas encore envoyés
// (et que le serveur n'a pas changé entre-temps), sinon la version du serveur.
function initialState(child) {
  const local = loadLocal(child.id);
  const serverVersion = child.progressUpdatedAt ?? 0;
  if (local && (child.progress === undefined || (local.dirty && local.version === serverVersion))) {
    return { ...local, progress: normalizeProgress(local.progress) };
  }
  return { progress: normalizeProgress(child.progress), version: serverVersion, dirty: false };
}

export default function ChildApp({ child, week: initialWeek, weeks: initialWeeks, onLogout, onExpired }) {
  const [init] = useState(() => initialState(child));
  // La semaine créée par le parent à partir des fiches ; sinon la semaine d'exemple.
  const [weekRecord, setWeekRecord] = useState(initialWeek);
  // Toutes les semaines créées par le parent : l'enfant peut rouvrir une semaine précédente (#/semaine?id=w12).
  const [weekRecords, setWeekRecords] = useState(initialWeeks ?? []);
  const route = useRoute();
  const chosenWeekId = route.path === '/semaine' ? route.query.id : undefined;
  const chosenWeek = chosenWeekId ? weekRecords.find((w) => w.id === chosenWeekId) : null;
  // Révisions d'une évaluation sur un thème (#/theme/12/entrainement) : mêmes écrans que la semaine,
  // avec les leçons et exercices du thème (progression rangée à part, sous l'identifiant « t12 »).
  const themeId = match('/theme/:id/entrainement', route.path)?.id;
  const [themeState, setThemeState] = useState({ id: null, record: null, error: '' });
  useEffect(() => {
    if (!themeId || themeState.id === themeId) return;
    setThemeState({ id: themeId, record: null, error: '' });
    api('theme_get', { themeId: Number(themeId) })
      .then(({ theme }) => setThemeState({ id: themeId, record: theme.record ?? null, error: theme.record ? '' : 'Pas d’exercices pour cette évaluation.' }))
      .catch((e) => setThemeState({ id: themeId, record: null, error: e.message }));
  }, [themeId, themeState.id]);
  const activeRecord = themeId ? (themeState.id === themeId ? themeState.record : null) : chosenWeek ?? weekRecord;
  const week = useMemo(() => (activeRecord ? weekFromData(activeRecord) : exampleWeek), [activeRecord]);
  const [progress, setProgress] = useState(init.progress);
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS, ...child.settings });
  const [screen, setScreen] = useState({ name: 'home' });
  const [offline, setOffline] = useState(false);
  const [askLogout, setAskLogout] = useState(false);
  const latest = useRef(init.progress);
  // Étape lancée depuis l'accueil (« C'est parti ! ») : elle s'ouvre dès l'arrivée sur la semaine.
  const pendingScreen = useRef(null);
  const sync = useRef({ version: init.version, dirty: init.dirty, rev: 0, inFlight: false });

  useEffect(() => setSlowVoice(settings.slowVoice), [settings.slowVoice]);
  // Changer de semaine ou de thème ramène à son accueil.
  useEffect(() => {
    setScreen(pendingScreen.current ?? { name: 'home' });
    pendingScreen.current = null;
  }, [route.path, chosenWeekId]);

  const keepLocal = useCallback(() => {
    const { version, dirty } = sync.current;
    saveLocal(child.id, { progress: latest.current, version, dirty });
  }, [child.id]);

  const adopt = useCallback((next) => {
    latest.current = next;
    setProgress(next);
  }, []);

  // Envoie la progression au serveur. En cas de coupure, on réessaie plus tard.
  const push = useCallback(async () => {
    const s = sync.current;
    if (s.inFlight || !s.dirty) return;
    s.inFlight = true;
    const rev = s.rev;
    let ok = false;
    try {
      const res = await api('progress_save', { progress: latest.current, baseVersion: s.version });
      s.version = res.version;
      if (res.conflict) {
        // Le parent a remis à zéro (ou un autre appareil a joué) : on prend la version du serveur.
        s.dirty = false;
        s.rev += 1;
        adopt(normalizeProgress(res.progress));
      } else if (s.rev === rev) {
        s.dirty = false;
      }
      ok = true;
      setOffline(false);
    } catch (e) {
      if (e.status === 401) onExpired();
      else setOffline(true);
    } finally {
      s.inFlight = false;
      keepLocal();
    }
    if (ok && s.dirty) push();
  }, [adopt, keepLocal, onExpired]);

  // Au retour sur l'appli : envoyer ce qui manque et récupérer les changements du parent.
  const refresh = useCallback(async () => {
    await push();
    if (sync.current.dirty) return;
    try {
      const me = await api('me');
      if (me.role !== 'child') return;
      setSettings({ ...DEFAULT_SETTINGS, ...me.child.settings });
      setWeekRecord((current) => (JSON.stringify(current) === JSON.stringify(me.week) ? current : me.week));
      setWeekRecords((current) => (JSON.stringify(current) === JSON.stringify(me.weeks ?? []) ? current : me.weeks ?? []));
      const serverVersion = me.child.progressUpdatedAt ?? 0;
      if (serverVersion !== sync.current.version && !sync.current.dirty) {
        sync.current.version = serverVersion;
        adopt(normalizeProgress(me.child.progress));
        keepLocal();
      }
      setOffline(false);
    } catch (e) {
      if (e.status === 401) onExpired();
    }
  }, [push, adopt, keepLocal, onExpired]);

  useEffect(() => {
    keepLocal();
    push();
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    window.addEventListener('online', push);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', push);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [keepLocal, push, refresh]);

  // Toutes les modifications portent sur la progression de la semaine affichée.
  function update(fn) {
    const next = withWeekProgress(latest.current, week.id, fn);
    adopt(next);
    sync.current.dirty = true;
    sync.current.rev += 1;
    keepLocal();
    push();
  }

  function go(next) {
    stopSpeaking();
    window.scrollTo(0, 0);
    setScreen(next);
  }
  const home = () => go({ name: 'home' });

  function stepScreen(step) {
    if (step.kind === 'lessons') return { name: 'lessons' };
    return { name: 'session', step, items: buildSession(week, step, weekProgress(latest.current, week.id)), run: Date.now() };
  }

  function startStep(step) {
    go(stepScreen(step));
  }

  // Depuis l'accueil : ouvrir la semaine en cours directement sur une étape.
  function startFromHome(step) {
    stopSpeaking();
    pendingScreen.current = stepScreen(step);
    navigate('/semaine');
  }

  async function logout() {
    await push();
    onLogout(sync.current.dirty);
  }

  const current = weekProgress(progress, week.id);
  const chapterIds = week.chapters.map((c) => c.id);

  // Programme de CE1 : matières, modules, cours et examens.
  if (isCatalogueRoute(route.path)) return <Catalogue route={route} role="child" />;
  if (themeId && !activeRecord) {
    return (
      <main className="screen center">
        <Piou size={110} mood={themeState.error ? 'oops' : 'think'} />
        <p className={themeState.error ? 'error' : 'muted'}>{themeState.error || 'Chargement…'}</p>
        {themeState.error && <button type="button" className="primary-btn" onClick={() => navigate(`/theme/${themeId}`)}>Retour</button>}
      </main>
    );
  }
  if (route.path === '/semaines') return <WeeksHistory weeks={weekRecords} currentWeekId={weekRecord?.id} />;
  if (route.path !== '/semaine' && !themeId) {
    return (
      <>
        <ChildHome
          child={child}
          week={week}
          weekProgress={current}
          weeks={weekRecords}
          currentWeekId={weekRecord?.id}
          onStart={startFromHome}
          onFree={() => startFromHome(freePracticeStep(week, weekProgress(latest.current, week.id)))}
          onLogout={() => setAskLogout(true)} />
        {askLogout && <LogoutModal offline={offline} onConfirm={logout} onCancel={() => setAskLogout(false)} />}
      </>
    );
  }

  // La semaine de classe (fiches photographiées par le parent).
  switch (screen.name) {
    case 'lessons':
      return <Lessons week={week} progress={current} onBack={home} onOpen={(chapter) => go({ name: 'lesson', chapter })} />;

    case 'lesson':
      return (
        <Lesson
          chapter={screen.chapter}
          autoRead={settings.autoRead}
          onBack={() => go({ name: 'lessons' })}
          onDone={() => {
            update((p) => markLessonSeen(p, screen.chapter.id, chapterIds));
            go({ name: 'lessons' });
          }}
        />
      );

    case 'session':
      return (
        <Session
          key={screen.run}
          step={screen.step}
          items={screen.items}
          autoRead={settings.autoRead}
          onQuit={home}
          onFinish={(answers) => {
            update((p) => recordSession(p, screen.step, answers));
            go({ name: 'results', step: screen.step, answers });
          }}
        />
      );

    case 'results':
      return <Results week={week} step={screen.step} answers={screen.answers} onHome={home} onRetry={() => startStep(screen.step)} />;

    default:
      return (
        <Home
          week={week}
          child={child}
          progress={current}
          offline={offline}
          onStep={startStep}
          onLessons={() => go({ name: 'lessons' })}
          onFree={() => startStep(freePracticeStep(week, weekProgress(latest.current, week.id)))}
          onLogout={logout}
          onBack={() => navigate(themeId ? `/theme/${themeId}` : chosenWeekId ? '/semaines' : '/')}
          backLabel={themeId ? '← Mon évaluation' : chosenWeekId ? '← Mes semaines' : undefined}
        />
      );
  }
}
