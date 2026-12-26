// Le petit train : il montre le début et la fin (d'une file, d'une histoire, d'un mot).
// La locomotive est toujours à gauche : le premier wagon est juste derrière elle, c'est le début.
//   wagons  : [{ emoji } | { text } | { before, mark, after }] ; mark = la partie entendue, en couleur si « mark » est vrai
//   lit     : le numéro du wagon allumé
//   onTap   : (facultatif) les wagons se touchent ; cls(i) donne leur couleur (juste, raté)
export default function Train({ wagons, lit = null, mark = false, small = false, onTap, cls }) {
  const Wagon = onTap ? 'button' : 'span';
  return (
    <div className={`gs-train ${small ? 'small' : ''} n${wagons.length}`}>
      <span className="gs-loco" aria-hidden="true">🚂</span>
      {wagons.map((w, i) => (
        <Wagon
          key={i}
          {...(onTap ? { type: 'button', onClick: () => onTap(i), 'aria-label': w.word ?? w.text } : {})}
          className={`gs-wagon ${lit === i ? 'lit' : ''} ${cls?.(i) ?? ''}`}
        >
          {w.emoji ? <span className="gs-wagon-emoji">{w.emoji}</span> : <span className="gs-wagon-text">{w.text ?? <>{w.before}<em className={mark ? 'on' : ''}>{w.mark}</em>{w.after}</>}</span>}
        </Wagon>
      ))}
    </div>
  );
}
