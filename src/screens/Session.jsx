import { useEffect, useState } from 'react';
import Fractions from '../components/Fractions.jsx';
import Jump from '../components/Jump.jsx';
import Piou from '../components/Piou.jsx';
import SpeakButton from '../components/SpeakButton.jsx';
import { EXERCISES, answerOf } from '../exercises/index.js';
import { pick } from '../lib/random.js';
import { sfx } from '../lib/sfx.js';
import { speak, stopSpeaking } from '../lib/speech.js';

const PRAISE = ['Bravo !', 'Super !', 'Génial !', 'Bien joué !', 'Excellent !', 'Tu es fort !'];
const COMFORT = ['Presque !', 'Pas tout à fait…', 'On regarde ensemble.'];

export default function Session({ step, items, autoRead, onQuit, onFinish }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const item = items[index];
  const promptSpeech = item.say ?? item.prompt;
  const Exercise = EXERCISES[item.type];

  useEffect(() => {
    if (autoRead && item.type !== 'dictee') speak(promptSpeech);
  }, [item, autoRead, promptSpeech]);

  function handleAnswer(ok, extra = {}) {
    if (feedback) return;
    if (ok) sfx.good();
    else sfx.bad();
    const answer = answerOf(item);
    const msg = ok ? pick(PRAISE) : pick(COMFORT);
    setFeedback({ ok, msg, answer, correction: extra.correction });
    setAnswers((a) => [...a, { item, ok }]);
    speak(ok ? msg : [msg, answer && `La bonne réponse : ${answer.speech}.`, item.explain].filter(Boolean).join(' '));
  }

  function next() {
    stopSpeaking();
    if (index + 1 >= items.length) {
      onFinish(answers);
      return;
    }
    setFeedback(null);
    setIndex(index + 1);
  }

  return (
    <main className={`screen session ${step.kind === 'exam' ? 'exam' : ''}`}>
      <div className="topbar">
        <button type="button" className="icon-btn" onClick={() => setConfirmQuit(true)} aria-label="Faire une pause">✕</button>
        <div className="progress" aria-label={`Question ${index + 1} sur ${items.length}`}>
          {items.map((_, i) => (
            <span
              key={i}
              className={`progress-cell ${i < answers.length ? (answers[i].ok ? 'ok' : 'ko') : i === index ? 'current' : ''}`}
            />
          ))}
        </div>
        <span className="counter">{index + 1}/{items.length}</span>
      </div>

      <section className="question" key={index}>
        <div className="prompt">
          <SpeakButton text={promptSpeech} />
          <h2><Fractions text={item.prompt} /></h2>
        </div>
        {item.retry && <p className="retry-tag">🔁 Tu t’étais trompé : on réessaie !</p>}
        <Exercise item={item} locked={!!feedback} onAnswer={handleAnswer} />
      </section>

      {feedback && (
        <div className={`feedback ${feedback.ok ? 'ok' : 'ko'}`} role="status">
          <div className="feedback-inner">
            <Piou size={72} mood={feedback.ok ? 'cheer' : 'oops'} />
            <div className="feedback-text">
              <strong>{feedback.msg}</strong>
              {!feedback.ok && feedback.answer && (
                <p>La bonne réponse : <b><Fractions text={feedback.answer.text} /></b></p>
              )}
              {!feedback.ok && feedback.correction?.length > 0 && (
                <ul className="correction">{feedback.correction.map((c) => <li key={c}>{c}</li>)}</ul>
              )}
              {!feedback.ok && item.explain && <p className="explain"><Fractions text={item.explain} /></p>}
            </div>
          </div>
          {!feedback.ok && item.hint && <Jump start={item.hint.start} steps={item.hint.steps} />}
          <button type="button" className="primary-btn" onClick={next}>
            {index + 1 >= items.length ? 'Voir mon résultat' : 'Continuer →'}
          </button>
        </div>
      )}

      {confirmQuit && (
        <div className="modal-backdrop">
          <div className="modal">
            <Piou size={70} mood="think" />
            <h3>Faire une pause ?</h3>
            <p>Si tu t’arrêtes maintenant, cette séance ne sera pas comptée.</p>
            <div className="modal-actions">
              <button type="button" className="primary-btn" onClick={() => setConfirmQuit(false)}>Je continue</button>
              <button type="button" className="secondary-btn" onClick={onQuit}>J’arrête</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
