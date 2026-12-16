// Petits sons de réussite / d'erreur, générés sans fichier audio.
let ctx = null;

function tone(freq, start, duration, type = 'sine', volume = 0.15) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration);
}

function play(fn) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    fn();
  } catch {
    // Pas de son : ce n'est pas grave.
  }
}

export const sfx = {
  good: () => play(() => { tone(660, 0, 0.15); tone(880, 0.12, 0.25); }),
  bad: () => play(() => tone(220, 0, 0.3, 'triangle', 0.12)),
  win: () => play(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3))),
};
