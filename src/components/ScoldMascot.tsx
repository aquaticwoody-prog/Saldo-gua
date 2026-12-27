import { RoastMood, RoastPersonaId } from '../utils/scoldSound';

interface ScoldMascotProps {
  persona: RoastPersonaId;
  mood: RoastMood;
  speaking?: boolean;
  shaking?: boolean;
  size?: number;
}

export function ScoldMascot({
  persona,
  mood,
  speaking = false,
  shaking = false,
  size = 68,
}: ScoldMascotProps) {
  const animClass = speaking ? 'mascot-talk' : shaking ? 'mascot-shake' : '';

  const palette: Record<RoastPersonaId, { bg: string; face: string; blush: string; accent: string }> = {
    emak: { bg: '#ffe4e6', face: '#fde6d2', blush: '#fb7185', accent: '#be123c' },
    dompet: { bg: '#e0e7ff', face: '#6366f1', blush: '#f472b6', accent: '#312e81' },
    bestie: { bg: '#e0f2fe', face: '#fde2cf', blush: '#fb923c', accent: '#0369a1' },
    pelatih: { bg: '#fef3c7', face: '#f9d7b9', blush: '#f87171', accent: '#b45309' },
  };

  const p = palette[persona];
  const isAngry = mood === 'scold' || mood === 'panic';
  const isHappy = mood === 'happy' || mood === 'proud';

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 select-none ${animClass}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className="w-full h-full drop-shadow-sm"
        aria-hidden="true"
      >
        <rect x="4" y="4" width="92" height="92" rx="28" fill={p.bg} />

        {persona === 'dompet' ? (
          <>
            <rect
              x="16"
              y="26"
              width="68"
              height="52"
              rx="14"
              fill={p.face}
              stroke="#3730a3"
              strokeWidth="3"
            />
            <rect
              x="21"
              y="31"
              width="58"
              height="42"
              rx="10"
              fill="none"
              stroke="#a5b4fc"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <rect x="64" y="44" width="22" height="16" rx="6" fill="#312e81" />
            <circle cx="72" cy="52" r="3" fill="#fbbf24" />
          </>
        ) : (
          <>
            {persona === 'emak' && (
              <>
                <circle cx="50" cy="20" r="14" fill="#334155" />
                <path d="M22 48 C22 24 78 24 78 48 Z" fill="#334155" />
                <line x1="38" y1="15" x2="62" y2="21" stroke="#fb7185" strokeWidth="4" strokeLinecap="round" />
              </>
            )}
            {persona === 'bestie' && (
              <path
                d="M20 50 C20 20 80 20 80 50 L78 66 C70 64 30 64 22 66 Z"
                fill="#0f172a"
              />
            )}
            {persona === 'pelatih' && (
              <>
                <path d="M23 44 C23 23 77 23 77 44 Z" fill="#1e293b" />
                <rect x="21" y="34" width="58" height="10" rx="5" fill="#d97706" />
              </>
            )}

            <circle cx="50" cy="54" r="28" fill={p.face} stroke="#1e293b" strokeWidth="2.5" />

            {persona === 'emak' && (
              <g fill="none" stroke="#be123c" strokeWidth="2.5">
                <circle cx="38" cy="53" r="9" fill="rgba(255,255,255,0.4)" />
                <circle cx="62" cy="53" r="9" fill="rgba(255,255,255,0.4)" />
                <line x1="47" y1="53" x2="53" y2="53" />
              </g>
            )}

            {persona === 'bestie' && (
              <path
                d="M24 46 Q38 34 50 40 Q62 34 76 46 Q72 28 50 28 Q28 28 24 46 Z"
                fill="#0f172a"
              />
            )}

            {persona === 'pelatih' && (
              <path d="M22 36 Q50 28 78 36 L82 40 Q50 35 18 40 Z" fill="#92400e" />
            )}
          </>
        )}

        <ellipse
          cx={persona === 'dompet' ? 29 : 32}
          cy={persona === 'dompet' ? 58 : 61}
          rx="5.5"
          ry="3.2"
          fill={p.blush}
          opacity={isAngry ? 0.8 : 0.45}
        />
        <ellipse
          cx={persona === 'dompet' ? 55 : 68}
          cy={persona === 'dompet' ? 58 : 61}
          rx="5.5"
          ry="3.2"
          fill={p.blush}
          opacity={isAngry ? 0.8 : 0.45}
        />

        {(() => {
          const lx = persona === 'dompet' ? 32 : 38;
          const rx = persona === 'dompet' ? 52 : 62;
          const ey = persona === 'dompet' ? 49 : 53;
          const eyeColor = persona === 'dompet' ? '#ffffff' : '#0f172a';

          return (
            <>
              {isAngry && (
                <g stroke={persona === 'dompet' ? '#e0e7ff' : '#0f172a'} strokeWidth="3" strokeLinecap="round">
                  <line x1={lx - 6} y1={ey - 9} x2={lx + 6} y2={ey - 4} />
                  <line x1={rx + 6} y1={ey - 9} x2={rx - 6} y2={ey - 4} />
                </g>
              )}

              {isHappy ? (
                <g fill="none" stroke={eyeColor} strokeWidth="3" strokeLinecap="round">
                  <path d={`M${lx - 5} ${ey + 1} Q${lx} ${ey - 6} ${lx + 5} ${ey + 1}`} />
                  <path d={`M${rx - 5} ${ey + 1} Q${rx} ${ey - 6} ${rx + 5} ${ey + 1}`} />
                </g>
              ) : mood === 'panic' ? (
                <>
                  <circle cx={lx} cy={ey} r="4.8" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                  <circle cx={rx} cy={ey} r="4.8" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                  <circle cx={lx} cy={ey} r="1.8" fill="#0f172a" />
                  <circle cx={rx} cy={ey} r="1.8" fill="#0f172a" />
                </>
              ) : (
                <>
                  <circle cx={lx} cy={ey} r="3.6" fill={eyeColor} />
                  <circle cx={rx} cy={ey} r="3.6" fill={eyeColor} />
                  <circle cx={lx + 1} cy={ey - 1} r="1.1" fill={persona === 'dompet' ? '#312e81' : '#ffffff'} />
                  <circle cx={rx + 1} cy={ey - 1} r="1.1" fill={persona === 'dompet' ? '#312e81' : '#ffffff'} />
                </>
              )}

              {speaking ? (
                <ellipse
                  cx={(lx + rx) / 2}
                  cy={ey + 12}
                  rx="6.5"
                  ry="5.5"
                  fill="#9f1239"
                />
              ) : mood === 'panic' ? (
                <ellipse
                  cx={(lx + rx) / 2}
                  cy={ey + 13}
                  rx="6"
                  ry="7"
                  fill="#7f1d1d"
                />
              ) : mood === 'scold' ? (
                <path
                  d={`M${(lx + rx) / 2 - 8} ${ey + 14} Q${(lx + rx) / 2} ${ey + 7} ${(lx + rx) / 2 + 8} ${ey + 14}`}
                  fill="none"
                  stroke={persona === 'dompet' ? '#fef2f2' : '#0f172a'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d={`M${(lx + rx) / 2 - 8} ${ey + 9} Q${(lx + rx) / 2} ${ey + 16} ${(lx + rx) / 2 + 8} ${ey + 9}`}
                  fill="none"
                  stroke={persona === 'dompet' ? '#ffffff' : '#0f172a'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}
            </>
          );
        })()}

        {mood === 'panic' && (
          <path
            d="M78 18 Q84 26 78 32 Q72 26 78 18 Z"
            fill="#38bdf8"
            stroke="#0284c7"
            strokeWidth="1.5"
          />
        )}
        {mood === 'scold' && (
          <g stroke="#ef4444" strokeWidth="2.8" strokeLinecap="round" fill="none">
            <path d="M76 20 L80 25 L85 21" />
            <path d="M74 28 L79 29 L77 34" />
          </g>
        )}
      </svg>
    </div>
  );
}
