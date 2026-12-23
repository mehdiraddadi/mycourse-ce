// Affiche les fractions écrites « 3/4 » l'une au-dessus de l'autre, comme sur un cahier.
// Une date (12/10/2025, 14/07) n'est pas une fraction : une seule barre, trois chiffres au plus en bas (ou 1000), sans zéro devant.
const PARTS = /(\d+(?:\/\d+)+)/;
const FRACTION = /^(\d{1,4})\/([1-9]\d{0,2}|1000)$/;

export default function Fractions({ text }) {
  if (typeof text !== 'string' || !text.includes('/')) return text ?? null;
  return text.split(PARTS).map((part, i) => {
    const m = i % 2 ? part.match(FRACTION) : null;
    if (!m) return part;
    return (
      <span key={i} className="frac" role="img" aria-label={part}>
        <span>{m[1]}</span>
        <span>{m[2]}</span>
      </span>
    );
  });
}
