import { speak } from '../lib/speech.js';

export default function SpeakButton({ text, label, slower, className = '' }) {
  return (
    <button
      type="button"
      className={`speak-btn ${label ? 'with-label' : ''} ${className}`}
      onClick={(e) => {
        e.stopPropagation();
        speak(text, { slower });
      }}
      aria-label={label || 'Écouter'}
    >
      <span aria-hidden="true">{slower ? '🐢' : '🔊'}</span>
      {label && <span>{label}</span>}
    </button>
  );
}
