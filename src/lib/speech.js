// Lecture à voix haute avec la synthèse vocale du navigateur (gratuite, hors ligne sur la plupart des tablettes).
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

let voice = null;
let baseRate = 0.85;

function pickVoice() {
  const voices = window.speechSynthesis.getVoices();
  const french = voices.filter((v) => v.lang?.toLowerCase().startsWith('fr'));
  voice =
    french.find((v) => /google|amélie|amelie|audrey|marie|thomas|denise|hortense/i.test(v.name)) ||
    french[0] ||
    null;
}

if (canSpeak) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function setSlowVoice(slow) {
  baseRate = slow ? 0.7 : 0.85;
}

// « 3/4 » serait lu « trois barre quatre » : on écrit la fraction comme on la dit.
const DENOMINATORS = { 2: 'demi', 3: 'tiers', 4: 'quart', 10: 'dixième', 100: 'centième', 1000: 'millième' };
export const sayFractions = (text) =>
  text.replace(/\d+(?:\/\d+)+/g, (part) => {
    const m = part.match(/^(\d{1,4})\/([1-9]\d{0,2}|1000)$/);
    if (!m || Number(m[2]) < 2) return part;
    const plural = Number(m[1]) > 1 ? 's' : '';
    const name = DENOMINATORS[m[2]];
    return `${m[1] === '1' ? 'un' : m[1]} ${name ? name + (name.endsWith('s') ? '' : plural) : `${m[2]}ième${plural}`}`;
  });

export function speak(text, { slower = false, onEnd } = {}) {
  stopSequence();
  if (!canSpeak || !text) return;
  utter(text, slower, onEnd);
}

function utter(text, slower, onEnd) {
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(sayFractions(String(text)));
  u.lang = 'fr-FR';
  if (voice) u.voice = voice;
  u.rate = slower ? baseRate - 0.2 : baseRate;
  if (onEnd) {
    u.onend = onEnd;
    u.onerror = onEnd;
  }
  window.speechSynthesis.speak(u);
  return u;
}

// Une explication en plusieurs étapes : [{ say, slow?, pause? }]. onStep(i) est appelé au début de chaque étape
// (pour l'animation), onDone à la fin. Une minuterie prend le relais si la voix manque ou ne signale pas sa fin.
// Toute autre parole de Piou arrête l'explication. Renvoie une fonction pour l'arrêter.
let sequence = null;

function stopSequence() {
  if (sequence) clearTimeout(sequence.timer);
  sequence = null;
}

export function speakSteps(steps, { onStep, onDone } = {}) {
  stopSequence();
  const seq = { timer: null, utterance: null };
  sequence = seq;

  function run(i) {
    if (sequence !== seq) return;
    if (i >= steps.length) {
      sequence = null;
      onDone?.();
      return;
    }
    const { say, slow, pause = 120 } = steps[i];
    onStep?.(i);
    let ended = false;
    const end = () => {
      if (ended || sequence !== seq) return;
      ended = true;
      clearTimeout(seq.timer);
      seq.timer = setTimeout(() => run(i + 1), pause);
    };
    seq.timer = setTimeout(end, canSpeak ? 2500 + say.length * 150 : 500 + say.length * 60);
    // On garde l'objet : sinon certains navigateurs l'effacent et la fin n'est jamais signalée.
    if (canSpeak) seq.utterance = utter(say, slow, end);
  }

  run(0);
  return () => {
    if (sequence === seq) stopSpeaking();
  };
}

export function stopSpeaking() {
  stopSequence();
  if (canSpeak) window.speechSynthesis.cancel();
}

// Lecture dans une autre langue (mots d'anglais ou d'arabe dans les cours).
export function speakLang(text, lang) {
  if (!canSpeak || !text) return;
  if (!lang || lang.startsWith('fr')) return speak(text);
  stopSequence();
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const prefix = lang.slice(0, 2);
  const v = window.speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(prefix));
  if (v) u.voice = v;
  u.rate = 0.8;
  window.speechSynthesis.speak(u);
}
