import { useEffect, useRef, useState } from 'react';
import { speak } from '../lib/speech.js';

const normalize = (s, sentence) => {
  let t = s.trim().replace(/[’`]/g, "'").replace(/\s+/g, ' ').toLowerCase();
  if (sentence) t = t.replace(/\s*[.!?]$/, '');
  return t;
};

// Dictée : l'appli lit le mot (ou la phrase), l'enfant l'écrit.
export default function Dictee({ item, locked, onAnswer }) {
  const [value, setValue] = useState('');
  const input = useRef(null);

  useEffect(() => {
    speak(`${item.prompt} ${item.text}`);
    const t = setTimeout(() => input.current?.focus(), 300);
    return () => clearTimeout(t);
  }, [item]);

  function submit(e) {
    e.preventDefault();
    if (locked || !value.trim()) return;
    const given = normalize(value, item.sentence);
    onAnswer(item.accept.some((a) => normalize(a, item.sentence) === given), { given: value.trim() });
  }

  return (
    <form className="exercise" onSubmit={submit}>
      <div className="listen-row">
        <button type="button" className="listen-big" onClick={() => speak(item.text)}>
          <span aria-hidden="true">🔊</span> Réécouter
        </button>
        <button type="button" className="listen-big slow" onClick={() => speak(item.text, { slower: true })}>
          <span aria-hidden="true">🐢</span> Lentement
        </button>
      </div>
      <input
        ref={input}
        className={`dictee-input ${locked ? 'done' : ''}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={locked}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="J’écris ici…"
        aria-label="Ta réponse"
      />
      <p className="note">La correction automatique est coupée : c’est toi qui écris !</p>
      <button type="submit" className="primary-btn" disabled={locked || !value.trim()}>J’ai fini</button>
    </form>
  );
}
