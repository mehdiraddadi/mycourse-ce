import { useEffect, useMemo, useRef, useState } from 'react';
import { week as exampleWeek } from './data/semaine.js';
import { api } from './lib/api.js';
import { hasExampleWeek } from './lib/classes.js';
import { buildSession, freePracticeStep } from './lib/session.js';
import { setSlowVoice, stopSpeaking } from './lib/speech.js';
import { markLessonSeen, recordSession, weekProgress, withWeekProgress } from './lib/storage.js';
import { useProgressSync } from './lib/useProgressSync.js';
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

export default function ChildApp({ child, week: initialWeek, weeks: initialWeeks, onLogout, onExpired }) {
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
  const [screen, setScreen] = useState({ name: 'home' });
  const [askLogout, setAskLogout] = useState(false);
  const { progress, latest, settings, offline, update: updateProgress, flush } = useProgressSync(child, {
    onExpired,
    onMe: (me) => {
      setWeekRecord((current) => (JSON.stringify(current) === JSON.stringify(me.week) ? current : me.week));
      setWeekRecords((current) => (JSON.stringify(current) === JSON.stringify(me.weeks ?? []) ? current : me.weeks ?? []));
    },
  });
  // Étape lancée depuis l'accueil (« C'est parti ! ») : elle s'ouvre dès l'arrivée sur la semaine.
  const pendingScreen = useRef(null);

  useEffect(() => setSlowVoice(settings.slowVoice), [settings.slowVoice]);
  // Changer de semaine ou de thème ramène à son accueil.
  useEffect(() => {
    setScreen(pendingScreen.current ?? { name: 'home' });
    pendingScreen.current = null;
  }, [route.path, chosenWeekId]);

  // Toutes les modifications portent sur la progression de la semaine affichée.
  function update(fn) {
    updateProgress((p) => withWeekProgress(p, week.id, fn));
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
    onLogout(await flush());
  }

  const current = weekProgress(progress, week.id);
  const chapterIds = week.chapters.map((c) => c.id);

  // Programme (CE1, CE2, CM1, CM2) : matières, modules, cours et examens.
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
          week={week.example && !hasExampleWeek(child.level) ? null : week}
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
