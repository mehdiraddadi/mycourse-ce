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

export function speak(text, { slower = false, onEnd } = {}) {
  if (!canSpeak || !text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  if (voice) u.voice = voice;
  u.rate = slower ? baseRate - 0.2 : baseRate;
  if (onEnd) u.onend = onEnd;
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (canSpeak) window.speechSynthesis.cancel();
}

// Lecture dans une autre langue (mots d'anglais ou d'arabe dans les cours).
export function speakLang(text, lang) {
  if (!canSpeak || !text) return;
  if (!lang || lang.startsWith('fr')) return speak(text);
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const prefix = lang.slice(0, 2);
  const v = window.speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(prefix));
  if (v) u.voice = v;
  u.rate = 0.8;
  window.speechSynthesis.speak(u);
}
