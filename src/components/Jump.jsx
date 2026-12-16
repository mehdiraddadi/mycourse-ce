import { useId } from 'react';

// Droite avec des sauts : « 36 + 19 → +20 puis −1 ».
// Les petits sauts ont une largeur minimale pour rester lisibles.
const W = 340;
const H = 170;
const PAD = 34;
const Y = 92;

export default function Jump({ start, steps }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const values = steps.reduce((acc, s) => [...acc, acc.at(-1) + s], [start]);
  const total = steps.reduce((sum, s) => sum + Math.abs(s), 0);
  const lengths = steps.map((s) => Math.sign(s) * Math.max(Math.abs(s), total * 0.35));
  const raw = lengths.reduce((acc, l) => [...acc, acc.at(-1) + l], [0]);
  const min = Math.min(...raw);
  const max = Math.max(...raw);
  const x = (r) => PAD + ((r - min) / (max - min || 1)) * (W - 2 * PAD);
  const last = values.length - 1;

  return (
    <svg className="jump" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${start} ${steps.map((s) => (s > 0 ? '+' + s : '−' + -s)).join(' ')}`}>
      <defs>
        {['up', 'down'].map((dir) => (
          <marker key={dir} id={`${id}-${dir}`} viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto">
            <path d="M0 0L10 5L0 10Z" className={`jump-arrow ${dir}`} />
          </marker>
        ))}
      </defs>
      <line x1="8" y1={Y} x2={W - 8} y2={Y} className="jump-line" />
      {steps.map((s, i) => {
        const x1 = x(raw[i]);
        const x2 = x(raw[i + 1]);
        const up = s > 0;
        const depth = up ? -Math.min(70, Math.max(30, Math.abs(x2 - x1) * 0.45)) : 34;
        const mid = (x1 + x2) / 2;
        return (
          <g key={i} className={up ? 'jump-up' : 'jump-down'}>
            <path d={`M${x1} ${Y} Q${mid} ${Y + depth * 1.6} ${x2} ${Y}`} markerEnd={`url(#${id}-${up ? 'up' : 'down'})`} className="jump-arc" />
            <text x={mid} y={up ? Y + depth * 0.8 - 8 : Y + depth + 22} textAnchor="middle" className="jump-step">
              {up ? `+${s}` : `−${-s}`}
            </text>
          </g>
        );
      })}
      {values.map((v, i) => {
        const px = x(raw[i]);
        // Étiquettes décalées autour des petits sauts vers l'arrière.
        const prevBack = i > 0 && steps[i - 1] < 0;
        const nextBack = i < steps.length && steps[i] < 0;
        const anchor = prevBack ? 'end' : nextBack ? 'start' : 'middle';
        const dx = prevBack ? -6 : nextBack ? 6 : 0;
        return (
          <g key={i}>
            <line x1={px} y1={Y - 7} x2={px} y2={Y + 7} className="jump-tick" />
            <text x={px + dx} y={Y + 28} textAnchor={anchor} className={i === last ? 'jump-value final' : 'jump-value'}>
              {v}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
