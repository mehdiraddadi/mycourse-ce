// Plaques (centaines), barres (dizaines) et cubes (unités), comme sur les fiches.
const GRID = Array.from({ length: 9 }, (_, i) => `M${(i + 1) * 10} 0V100M0 ${(i + 1) * 10}H100`).join('');

const Plaque = () => (
  <svg viewBox="0 0 100 100" className="plaque">
    <rect width="100" height="100" rx="3" />
    <path d={GRID} />
  </svg>
);

const Barre = () => (
  <svg viewBox="0 0 10 100" className="barre">
    <rect width="10" height="100" rx="1.5" />
    <path d={Array.from({ length: 9 }, (_, i) => `M0 ${(i + 1) * 10}H10`).join('')} />
  </svg>
);

const Cube = () => (
  <svg viewBox="0 0 10 10" className="cube">
    <rect width="10" height="10" rx="1.5" />
  </svg>
);

const repeat = (n, Comp) => Array.from({ length: n }, (_, i) => <Comp key={i} />);

export default function Blocks({ c = 0, d = 0, u = 0 }) {
  return (
    <div className="blocks" aria-label={`${c} centaines, ${d} dizaines, ${u} unités`}>
      {c > 0 && <div className="blocks-group">{repeat(c, Plaque)}</div>}
      {d > 0 && <div className="blocks-group">{repeat(d, Barre)}</div>}
      {u > 0 && <div className="blocks-group cubes">{repeat(u, Cube)}</div>}
    </div>
  );
}
