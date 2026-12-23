import { useCallback, useEffect, useRef, useState } from 'react';
import Blocks from '../components/Blocks.jsx';
import Fractions from '../components/Fractions.jsx';
import Piou from '../components/Piou.jsx';
import { api } from '../lib/api.js';
import { navigate } from '../lib/route.js';
import { speak, speakLang } from '../lib/speech.js';

// ---------- Données ----------

// Charge des données du serveur ; reload(true) recharge sans écran de chargement.
export function useApi(action, params, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(() => api(action, params), deps);
  const reload = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      setData(await load());
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [load]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, setData, error, loading, reload };
}

// ---------- Formats ----------

export const DIFFICULTY = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile' };

export function fmtScore(n) {
  return n == null ? '–' : String(Math.round(n * 10) / 10).replace('.', ',');
}

export function scoreClass(n) {
  return n >= 8 ? 'good' : n >= 5 ? 'mid' : 'low';
}

export function starsFor(score) {
  return score >= 9 ? 3 : score >= 7 ? 2 : score >= 5 ? 1 : 0;
}

export function dateLabel(sql) {
  if (!sql) return '';
  const d = new Date(sql.replace(' ', 'T'));
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const today = new Date();
  const yesterday = new Date(Date.now() - 864e5);
  if (d.toDateString() === today.toDateString()) return `aujourd’hui à ${time}`;
  if (d.toDateString() === yesterday.toDateString()) return `hier à ${time}`;
  return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${time}`;
}

export const langOf = (subject) => (subject === 'anglais' ? 'en-GB' : subject === 'arabe' ? 'ar-SA' : 'fr-FR');

// ---------- Texte ----------

const ARABIC = /([؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿](?:[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿‌‍ ]*[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿])?)/;

// Les mots arabes s'écrivent de droite à gauche, et se lisent quand on les touche.
export function Inline({ text }) {
  if (!ARABIC.test(text)) return <Fractions text={text} />;
  return text.split(ARABIC).map((part, i) =>
    i % 2 ? (
      <bdi
        key={i}
        className="ar"
        lang="ar"
        dir="rtl"
        role="button"
        tabIndex={0}
        title="Écouter"
        onClick={(e) => {
          e.stopPropagation();
          speakLang(part, 'ar-SA');
        }}
      >
        {part}
      </bdi>
    ) : (
      part
    ),
  );
}

// Paragraphes séparés par une ligne vide, mots en **gras**.
export function RichText({ text = '', className }) {
  return (
    <div className={className}>
      {text.split(/\n\s*\n/).map((para, i) => (
        <p key={i}>
          {para.split(/(\*\*[^*]+\*\*)/g).map((chunk, j) =>
            chunk.startsWith('**') && chunk.endsWith('**') ? (
              <strong key={j}><Inline text={chunk.slice(2, -2)} /></strong>
            ) : (
              <Inline key={j} text={chunk} />
            ),
          )}
        </p>
      ))}
    </div>
  );
}

export const plain = (text = '') => text.replace(/\*\*/g, '');

export function ListenButton({ text, label = 'Écouter' }) {
  return (
    <button type="button" className="listen-mini" onClick={(e) => { e.stopPropagation(); speak(plain(text)); }} aria-label={label} title={label}>
      🔊
    </button>
  );
}

// ---------- Éléments d'écran ----------

export function TopBar({ title, back = '/', color }) {
  return (
    <header className="c-topbar" data-color={color}>
      <button type="button" className="icon-btn" onClick={() => (window.history.length > 1 ? window.history.back() : navigate(back))} aria-label="Retour">←</button>
      <div className="c-topbar-title">{title}</div>
      <button type="button" className="icon-btn" onClick={() => navigate('/')} aria-label="Accueil" title="Accueil">🏠</button>
    </header>
  );
}

export function Stars({ count = 0, max = 3, size = 'md', animate = false }) {
  return (
    <span className={`c-stars c-stars-${size}`} aria-label={`${count} étoile${count > 1 ? 's' : ''} sur ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`c-star ${i < count ? 'on' : ''} ${animate && i < count ? 'pop' : ''}`} style={{ animationDelay: `${0.35 + i * 0.3}s` }}>★</span>
      ))}
    </span>
  );
}

export function Loading() {
  return (
    <main className="screen center">
      <Piou size={90} mood="think" />
      <div className="c-dots" aria-label="Chargement"><span /><span /><span /></div>
    </main>
  );
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="card c-error pop-in">
      <Piou size={90} mood="oops" />
      <p>{error?.message ?? 'Oups, quelque chose ne va pas.'}</p>
      <div className="c-row-actions">
        {onRetry && <button type="button" className="primary-btn" onClick={onRetry}>🔄 Réessayer</button>}
        <button type="button" className="secondary-btn" onClick={() => navigate('/')}>🏠 Accueil</button>
      </div>
    </div>
  );
}

export function ErrorPage({ error, onRetry }) {
  return (
    <main className="screen">
      <TopBar title="" />
      <ErrorBox error={error} onRetry={onRetry} />
    </main>
  );
}

// Piou travaille : messages qui défilent pendant que l'IA prépare.
export function Working({ title, messages }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % messages.length), 2600);
    return () => clearInterval(t);
  }, [messages.length]);
  return (
    <div className="c-working">
      <Piou size={140} mood="think" />
      <h2>{title}</h2>
      <p key={i} className="c-working-msg">{messages[i]}</p>
      <div className="c-dots" aria-hidden="true"><span /><span /><span /></div>
    </div>
  );
}

export function Confirm({ title, text, confirm, onConfirm, onCancel }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal pop-in" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onCancel}>Annuler</button>
          <button type="button" className="primary-btn" onClick={onConfirm}>{confirm}</button>
        </div>
      </div>
    </div>
  );
}

export function Confetti({ burst = 1 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = (canvas.width = window.innerWidth * dpr);
    const H = (canvas.height = window.innerHeight * dpr);
    const colors = ['#ff8a3d', '#7c5cff', '#13a89a', '#ffc21a', '#e4484e', '#4f95ea'];
    const bits = Array.from({ length: Math.round(140 * burst) }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3,
      y: H * 0.35,
      vx: (Math.random() - 0.5) * 22 * dpr,
      vy: (-Math.random() * 20 - 8) * dpr,
      size: (6 + Math.random() * 8) * dpr,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.4,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frame = 0;
    let raf = 0;
    const tick = () => {
      frame++;
      ctx.clearRect(0, 0, W, H);
      for (const b of bits) {
        b.vy += 0.55 * dpr;
        b.vx *= 0.985;
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - frame / 220);
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
        ctx.restore();
      }
      if (frame < 220) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [burst]);
  return <canvas ref={ref} className="c-confetti" aria-hidden="true" />;
}

// ---------- Illustrations (décrites par l'IA, dessinées ici) ----------

function NumberLine({ debut, fin, pas, marques }) {
  const ticks = [];
  for (let v = debut; v <= fin; v += pas) ticks.push(v);
  const W = 360;
  const pad = 24;
  const x = (v) => pad + ((v - debut) / (fin - debut || 1)) * (W - 2 * pad);
  const marked = new Set(marques);
  const every = ticks.length > 12 ? 2 : 1;
  return (
    <svg viewBox={`0 0 ${W} 80`} className="ill-line" role="img" aria-label={`Droite graduée de ${debut} à ${fin}`}>
      <line x1={8} y1={36} x2={W - 8} y2={36} className="ill-axis" />
      {ticks.map((v, i) => (
        <g key={v}>
          <line x1={x(v)} y1={28} x2={x(v)} y2={44} className="ill-tick" />
          {(i % every === 0 || marked.has(v)) && (
            <text x={x(v)} y={64} textAnchor="middle" className={marked.has(v) ? 'ill-mark-text' : 'ill-tick-text'}>{v}</text>
          )}
          {marked.has(v) && <circle cx={x(v)} cy={36} r={7} className="ill-mark" />}
        </g>
      ))}
    </svg>
  );
}

function Clock({ heures, minutes }) {
  const h = ((heures % 12) + minutes / 60) * 30;
  const m = minutes * 6;
  const hand = (angle, len) => {
    const r = (angle - 90) * (Math.PI / 180);
    return { x2: 60 + Math.cos(r) * len, y2: 60 + Math.sin(r) * len };
  };
  return (
    <svg viewBox="0 0 120 120" className="ill-clock" role="img" aria-label={`Il est ${heures} heures ${minutes}`}>
      <circle cx="60" cy="60" r="54" className="ill-clock-face" />
      {Array.from({ length: 12 }, (_, i) => {
        const r = ((i + 1) * 30 - 90) * (Math.PI / 180);
        return <text key={i} x={60 + Math.cos(r) * 42} y={60 + Math.sin(r) * 42 + 5} textAnchor="middle" className="ill-clock-num">{i + 1}</text>;
      })}
      <line x1="60" y1="60" {...hand(h, 26)} className="ill-hand-h" />
      <line x1="60" y1="60" {...hand(m, 38)} className="ill-hand-m" />
      <circle cx="60" cy="60" r="4" className="ill-clock-pin" />
    </svg>
  );
}

const SHAPES = {
  carre: <rect x="10" y="10" width="60" height="60" />,
  rectangle: <rect x="2" y="20" width="76" height="40" />,
  triangle: <polygon points="40,8 74,70 6,70" />,
  cercle: <circle cx="40" cy="40" r="32" />,
  losange: <polygon points="40,4 72,40 40,76 8,40" />,
};
const SHAPE_NAMES = { carre: 'carré', rectangle: 'rectangle', triangle: 'triangle', cercle: 'cercle', losange: 'losange' };

export function Illustration({ ill, subject }) {
  if (!ill) return null;
  let body = null;
  switch (ill.type) {
    case 'blocs':
      body = <Blocks c={ill.centaines} d={ill.dizaines} u={ill.unites} />;
      break;
    case 'droite':
      body = <NumberLine {...ill} />;
      break;
    case 'horloge':
      body = <Clock heures={ill.heures} minutes={ill.minutes} />;
      break;
    case 'tableau': {
      // Quand la première colonne sert d'étiquette, l'entête a une case de moins.
      const width = Math.max(...ill.lignes.map((r) => r.length));
      const head = ill.entetes?.length ? [...Array(Math.max(0, width - ill.entetes.length)).fill(''), ...ill.entetes] : [];
      body = (
        <div className="ill-table-wrap">
          <table className="ill-table">
            {head.length > 0 && <thead><tr>{head.map((h, i) => <th key={i}><Inline text={h} /></th>)}</tr></thead>}
            <tbody>{ill.lignes.map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j}><Inline text={c} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      );
      break;
    }
    case 'etiquettes':
      body = (
        <div className="ill-chips">
          {ill.mots.map((w, i) => (
            <button key={i} type="button" className="ill-chip" onClick={() => speakLang(w, langOf(subject))}>
              <Inline text={w} /> <span aria-hidden="true">🔊</span>
            </button>
          ))}
        </div>
      );
      break;
    case 'formes':
      body = (
        <div className="ill-shapes">
          {ill.formes.map((f, i) => (
            <figure key={i}>
              <svg viewBox="0 0 80 80" className="ill-shape">{SHAPES[f]}</svg>
              <figcaption>{SHAPE_NAMES[f]}</figcaption>
            </figure>
          ))}
        </div>
      );
      break;
    case 'objets':
      body = (
        <div className="ill-objects">
          {ill.groupes.map((g, i) => (
            <div key={i} className="ill-group" aria-label={`${g.nombre} ${g.emoji}`}>
              {Array.from({ length: g.nombre }, (_, k) => <span key={k}>{g.emoji}</span>)}
            </div>
          ))}
        </div>
      );
      break;
    default:
      return null;
  }
  return (
    <figure className="ill">
      {body}
      {ill.legende && <figcaption><Inline text={ill.legende} /></figcaption>}
    </figure>
  );
}
