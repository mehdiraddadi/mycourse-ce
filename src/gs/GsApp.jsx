// L'appli de l'enfant pour les parcours en jeux (grande section et CP) : Piou dit tout à voix haute,
// on répond en touchant de grosses cartes. Séances courtes, des étoiles à gagner.
// « parcours » (voir lib/parcours.js) donne le programme ; au CP, la consigne est aussi écrite.
import { useEffect, useMemo, useRef, useState } from 'react';
import Piou from '../components/Piou.jsx';
import { LogoutModal } from '../screens/Home.jsx';
import { sfx } from '../lib/sfx.js';
import { starsFor } from '../lib/storage.js';
import { setSlowVoice, speak, speakSteps, stopSpeaking } from '../lib/speech.js';
import { useProgressSync } from '../lib/useProgressSync.js';
import Explain from './Explain.jsx';
import { GAMES } from './games.jsx';

function Stars({ n, max = 3, big = false }) {
  return (
    <span className={`gs-stars ${big ? 'big' : ''}`} aria-label={`${n} étoile${n > 1 ? 's' : ''} sur ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < n ? 'on' : ''} style={{ '--i': i }}>★</span>
      ))}
    </span>
  );
}

const domainStars = (parcours, progress, domain) => domain.modules.reduce((sum, m) => sum + (parcours.result(progress, m.id)?.stars ?? 0), 0);

export default function GsApp({ parcours, child, onLogout, onExpired }) {
  const { progress, latest, settings, offline, update, flush } = useProgressSync(child, { onExpired });
  const [screen, setScreen] = useState({ name: 'home' });
  const [askLogout, setAskLogout] = useState(false);

  // Ce que les jeux doivent savoir de l'enfant : son prénom, au CP les sons appris en classe,
  // et en grande section les nombres choisis par le parent.
  const ctx = useMemo(
    () => ({ firstName: child.firstName, sounds: settings.cpSounds, numbers: settings.gsNumbers }),
    [child.firstName, settings.cpSounds, settings.gsNumbers],
  );

  useEffect(() => setSlowVoice(settings.slowVoice), [settings.slowVoice]);

  function go(next) {
    stopSpeaking();
    window.scrollTo(0, 0);
    setScreen(next);
  }

  function start(module) {
    const items = parcours.build(module, parcours.result(latest.current, module.id), ctx);
    const lesson = parcours.lesson(module, parcours.result(latest.current, module.id), ctx);
    go({ name: 'session', module, items, lesson, run: Date.now(), back: screen.name === 'domain' ? screen : { name: 'home' } });
  }

  async function logout() {
    onLogout(await flush());
  }

  switch (screen.name) {
    case 'domain':
      return <DomainScreen parcours={parcours} ctx={ctx} domain={screen.domain} progress={progress} onBack={() => go({ name: 'home' })} onStart={start} />;

    case 'session':
      return (
        <SessionScreen
          key={screen.run}
          module={screen.module}
          items={screen.items}
          lesson={screen.lesson}
          makeRetries={(missed, items) => parcours.retries(screen.module, parcours.result(latest.current, screen.module.id), ctx, missed, items)}
          written={parcours.written}
          autoRead={settings.autoRead}
          onQuit={() => go(screen.back)}
          onFinish={(answers) => {
            update((p) => parcours.record(p, screen.module.id, answers));
            go({ name: 'results', module: screen.module, answers, back: screen.back });
          }}
        />
      );

    case 'results':
      return (
        <ResultsScreen
          child={child}
          module={screen.module}
          answers={screen.answers}
          onRetry={() => start(screen.module)}
          onHome={() => go({ name: 'home' })}
        />
      );

    default:
      return (
        <>
          <HomeScreen
            parcours={parcours}
            daily={parcours.daily(progress, ctx)}
            child={child}
            progress={progress}
            offline={offline}
            autoRead={settings.autoRead}
            onDaily={() => start(parcours.daily(latest.current, ctx))}
            onDomain={(domain) => go({ name: 'domain', domain })}
            onLogout={() => setAskLogout(true)}
          />
          {askLogout && <LogoutModal offline={offline} onConfirm={logout} onCancel={() => setAskLogout(false)} />}
        </>
      );
  }
}

// ---------------------------------------------------------------------------
// Accueil : « Mon travail du jour » et les domaines
// ---------------------------------------------------------------------------

function HomeScreen({ parcours, daily, child, progress, offline, autoRead, onDaily, onDomain, onLogout }) {
  const done = parcours.doneToday(progress);
  const greeting = done
    ? `Bravo ${child.firstName}, tu as déjà travaillé aujourd’hui ! Tu peux encore jouer si tu veux.`
    : `Bonjour ${child.firstName} ! Touche le gros bouton pour ton travail du jour.`;

  useEffect(() => {
    if (autoRead) speak(greeting);
    // À l'arrivée seulement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="screen gs">
      <header className="gs-top">
        <span className="gs-hello">Bonjour {child.firstName} !</span>
        {offline && <span className="gs-offline" title="Pas d’internet : les étoiles seront envoyées plus tard">📶✖</span>}
        <button type="button" className="icon-btn" onClick={onLogout} aria-label="Se déconnecter">🚪</button>
      </header>

      <button type="button" className="gs-piou" onClick={() => speak(greeting)} aria-label="Écouter Piou">
        <Piou size={130} mood={done ? 'cheer' : 'happy'} />
        <span className="gs-bubble">🔊</span>
      </button>

      <button type="button" className={`gs-daily ${done ? 'done' : ''}`} onClick={onDaily}>
        <span className="gs-daily-emoji" aria-hidden="true">{done ? '⭐' : daily.emoji}</span>
        <span className="gs-daily-text">
          <strong>Mon travail du jour</strong>
          <small>{done ? 'Fait ! Encore un ?' : daily.title}</small>
        </span>
        <span className="gs-play" aria-hidden="true">▶</span>
      </button>

      <div className="gs-domains">
        {parcours.domains.map((d, i) => (
          <button
            key={d.id}
            type="button"
            className="gs-domain" data-color={d.color}
            style={{ '--i': i }}
            onClick={() => {
              speak(d.title);
              onDomain(d);
            }}
          >
            <span className="gs-domain-emoji" aria-hidden="true">{d.emoji}</span>
            <strong>{d.title}</strong>
            <span className="gs-domain-stars">★ {domainStars(parcours, progress, d)}</span>
          </button>
        ))}
      </div>
    </main>
  );
}

function DomainScreen({ parcours, ctx, domain, progress, onBack, onStart }) {
  return (
    <main className="screen gs">
      <header className="gs-top">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Retour">🏠</button>
        <h1 className="gs-title">{domain.emoji} {domain.title}</h1>
        <button type="button" className="speak-btn" onClick={() => speak(`${domain.title}. Choisis un jeu !`)} aria-label="Écouter">🔊</button>
      </header>
      <div className="gs-modules">
        {domain.modules.map((m, i) => {
          const r = parcours.result(progress, m.id);
          const ready = parcours.isReady(m, ctx);
          return (
            <button
              key={m.id}
              type="button"
              className={`gs-module ${ready ? '' : 'locked'}`} data-color={domain.color}
              style={{ '--i': i }}
              onClick={() => (ready ? onStart(m) : speak(m.pool ? 'Ce jeu s’ouvrira avec d’autres nombres.' : 'Ce jeu s’ouvrira quand tu auras appris plus de sons.'))}
            >
              <span className="gs-module-emoji" aria-hidden="true">{ready ? m.emoji : '🔒'}</span>
              <Stars n={r?.stars ?? 0} />
              <small>{m.title}</small>
            </button>
          );
        })}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Une séance : la consigne est lue à chaque question.
// Avec explications (grande section) : un indice à la première erreur ou avec 💡 ; après une erreur, l'explication
// complète, même si l'enfant finit par trouver (il a pu deviner) ; les questions ratées reviennent à la fin.
// ---------------------------------------------------------------------------

function SessionScreen({ module, items: firstItems, lesson, makeRetries, written, autoRead, onQuit, onFinish }) {
  const [items, setItems] = useState(firstItems);
  const [index, setIndex] = useState(0);
  const [hint, setHint] = useState(null); // { run, intro } : l'indice affiché
  const [explain, setExplain] = useState(null); // { run, done } : l'explication affichée à la place du jeu
  const [learning, setLearning] = useState(lesson?.auto ? 1 : 0); // la leçon à l'écran (le numéro change pour la rejouer)
  const [lit, setLit] = useState(null); // le wagon ou le mot allumé pendant que Piou parle
  const [answers, setAnswers] = useState([]);
  const [state, setState] = useState('ask'); // ask | good | reveal
  const timer = useRef(null);
  const q = items[index];
  const Game = GAMES[q.game];

  useEffect(() => {
    if (learning) return;
    if (autoRead) ask(q.retry ? 'On essaie encore une fois. ' : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, autoRead, learning > 0]);

  useEffect(() => () => clearTimeout(timer.current), []);

  // La consigne : une phrase (say), ou plusieurs étapes qui montrent en même temps (ask).
  function ask(intro = '') {
    if (!q.ask) return speak(intro + q.say);
    const steps = q.ask.map((s, i) => (i === 0 ? { ...s, say: intro + s.say } : s));
    speakSteps(steps, { onStep: (i) => setLit(steps[i].lit ?? null), onDone: () => setLit(null) });
  }

  function next(list) {
    clearTimeout(timer.current);
    let count = items.length;
    if (index + 1 >= count && !q.retry) {
      const retries = makeRetries(list.filter((a) => !a.ok).map((a) => a.item), items);
      setItems([...items, ...retries]);
      count += retries.length;
    }
    // Les questions reposées servent à comprendre : elles ne changent pas les étoiles.
    if (index + 1 >= count) onFinish(list.filter((a) => !a.item.retry));
    else {
      setIndex(index + 1);
      setState('ask');
      setHint(null);
      setLit(null);
      setExplain(null);
    }
  }

  const showHint = (intro) => {
    setLit(null);
    setHint({ run: Date.now(), intro });
  };
  const showExplain = () => setExplain({ run: Date.now(), done: false });

  // ok : réussi du premier coup (compte pour les étoiles).
  // revealed : raté deux fois, Piou a montré la réponse : on attend que l'enfant touche ▶.
  // Sinon (trouvé, même au 2e essai) on enchaîne tout seul après le « Bravo ».
  function onResult(ok, revealed) {
    const list = [...answers, { item: q, ok }];
    setAnswers(list);
    setLit(null);
    setState(revealed ? 'reveal' : 'good');
    if (q.explain) {
      if (ok) {
        // La minuterie de secours sert si l'enfant coupe la voix en touchant l'image.
        timer.current = setTimeout(() => next(list), 7000);
        speakSteps([{ say: `Bravo ! ${q.good}`, pause: 500 }], { onDone: () => next(list) });
      } else {
        // On laisse voir la bonne carte un instant, puis l'explication prend la place du jeu.
        speak(revealed ? 'Regarde, je te montre.' : 'Bravo, c’est ça !');
        timer.current = setTimeout(showExplain, 1700);
      }
      return;
    }
    if (!revealed) timer.current = setTimeout(() => next(list), 1600);
  }

  function endLesson() {
    stopSpeaking();
    setLearning(0);
  }

  function replay() {
    if (learning) setLearning(learning + 1);
    else if (explain) showExplain();
    else if (state === 'ask' || !q.explain) ask();
  }

  return (
    <main className="screen gs gs-session">
      <header className="gs-top">
        <button type="button" className="icon-btn" onClick={onQuit} aria-label="Arrêter">✖</button>
        <div className="gs-dots" aria-label={`Question ${index + 1} sur ${items.length}`}>
          {items.map((it, i) => (
            <span key={it.key} className={`gs-dot ${i < answers.length ? (answers[i].ok ? 'ok' : 'ko') : i === index ? 'now' : ''}`} />
          ))}
        </div>
        <span className="gs-module-badge" aria-hidden="true">{module.emoji}</span>
      </header>

      <div className="gs-ask">
        <Piou size={70} mood={state === 'good' ? 'cheer' : state === 'reveal' ? 'oops' : 'happy'} onClick={replay} />
        <button type="button" className="gs-replay" onClick={replay} aria-label={explain ? 'Revoir l’explication' : 'Réécouter la consigne'}>🔊</button>
        {lesson && !learning && state === 'ask' && (
          <button
            type="button"
            className="gs-replay gs-help"
            onClick={() => {
              setHint(null);
              setLit(null);
              setLearning(1);
            }}
            aria-label="Voir la leçon"
          >🎓</button>
        )}
        {q.hint && !learning && state === 'ask' && (
          <button type="button" className="gs-replay gs-help" onClick={() => showHint()} aria-label="Aide-moi">💡</button>
        )}
        {written && <p className="gs-written">{q.text ?? q.say}</p>}
      </div>

      <div className="gs-play-area" key={q.key}>
        {learning ? (
          <Explain key={`lecon-${learning}`} data={lesson.data} />
        ) : explain ? (
          <Explain key={explain.run} data={q.explain} onDone={() => setExplain((e) => ({ ...e, done: true }))} />
        ) : (
          <Game q={q} onResult={onResult} hint={hint} onHint={() => showHint('Presque !')} lit={lit} onLit={setLit} />
        )}
      </div>

      {learning > 0 && (
        <div className="gs-next">
          <button type="button" className="gs-round-btn ok big" onClick={endLesson} aria-label="À moi de jouer">▶</button>
        </div>
      )}
      {(q.explain ? explain?.done : state === 'reveal') && (
        <div className="gs-next">
          <button type="button" className="gs-round-btn ok big" onClick={() => next(answers)} aria-label="Question suivante">▶</button>
        </div>
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Fin de séance : les étoiles
// ---------------------------------------------------------------------------

function ResultsScreen({ child, module, answers, onRetry, onHome }) {
  const ok = answers.filter((a) => a.ok).length;
  const stars = starsFor(ok, answers.length);

  useEffect(() => {
    sfx.win();
    const t = setTimeout(() => {
      speak(
        stars === 3
          ? `Bravo ${child.firstName} ! Trois étoiles !`
          : stars === 2
            ? `Bien joué ${child.firstName} ! Deux étoiles. Tu peux rejouer pour gagner la troisième.`
            : `Tu as gagné une étoile, ${child.firstName}. On rejoue ensemble ?`,
      );
    }, 600);
    return () => clearTimeout(t);
  }, [stars, child.firstName]);

  return (
    <main className="screen gs center gs-results">
      <Piou size={140} mood="cheer" />
      <span className="gs-results-emoji" aria-hidden="true">{module.emoji}</span>
      <Stars n={stars} big />
      <div className="gs-results-actions">
        <button type="button" className="gs-round-btn" onClick={onRetry} aria-label="Rejouer">🔁</button>
        <button type="button" className="gs-round-btn ok big" onClick={onHome} aria-label="Accueil">🏠</button>
      </div>
    </main>
  );
}
