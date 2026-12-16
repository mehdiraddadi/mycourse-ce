// Piou, le petit de Plume : la mascotte du CE1.
export default function Piou({ mood = 'happy', size = 96, onClick }) {
  const cheer = mood === 'cheer';
  const sad = mood === 'oops';
  return (
    <svg
      className={`piou piou-${mood}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      onClick={onClick}
      role="img"
      aria-label="Piou"
    >
      <ellipse cx="60" cy="112" rx="30" ry="5" fill="rgba(0,0,0,0.08)" />
      {/* ailes */}
      <path
        d={cheer ? 'M24 62 Q4 40 12 28 Q26 44 32 58 Z' : 'M24 66 Q8 74 14 88 Q26 80 32 72 Z'}
        fill="#FFC93C"
      />
      <path
        d={cheer ? 'M96 62 Q116 40 108 28 Q94 44 88 58 Z' : 'M96 66 Q112 74 106 88 Q94 80 88 72 Z'}
        fill="#FFC93C"
      />
      {/* corps */}
      <ellipse cx="60" cy="68" rx="38" ry="40" fill="#FFE07A" />
      <ellipse cx="60" cy="82" rx="22" ry="20" fill="#FFF3C4" />
      {/* houppette */}
      <path d="M54 30 Q52 14 60 10 Q58 22 64 28" fill="#FFC93C" />
      {/* yeux */}
      {mood === 'happy' || cheer ? (
        <>
          <path d="M40 58 Q46 50 52 58" stroke="#2B2340" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M68 58 Q74 50 80 58" stroke="#2B2340" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="46" cy="56" r="6" fill="#2B2340" />
          <circle cx="74" cy="56" r="6" fill="#2B2340" />
          <circle cx="48" cy="54" r="2" fill="#fff" />
          <circle cx="76" cy="54" r="2" fill="#fff" />
        </>
      )}
      {/* joues */}
      <circle cx="36" cy="68" r="5" fill="#FF9F80" opacity="0.6" />
      <circle cx="84" cy="68" r="5" fill="#FF9F80" opacity="0.6" />
      {/* bec */}
      {cheer ? (
        <path d="M52 66 L68 66 Q60 80 52 66 Z" fill="#F07B2E" />
      ) : (
        <path d={sad ? 'M53 70 L67 70 L60 64 Z' : 'M53 64 L67 64 L60 73 Z'} fill="#F07B2E" />
      )}
      {/* pattes */}
      <path d="M50 106 L50 112 M70 106 L70 112" stroke="#F07B2E" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
