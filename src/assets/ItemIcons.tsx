import { useId } from 'react';

export type SealIconId = 'seal_crimson' | 'seal_azure' | 'seal_emerald' | 'seal_amber' | 'seal_void';

export type ItemIconId =
  | 'blood_pill'
  | 'incense'
  | 'talisman'
  | SealIconId
  | 'enhance_stone'
  | 'refine_dust'
  | 'protect_charm'
  | 'boss_essence'
  | 'blueprint'
  | 'elixir_bottle'
  | 'mat_harbor'
  | 'mat_paper'
  | 'mat_boiler'
  | 'mat_clock'
  | 'mat_cinnabar'
  | 'mat_tomb'
  | 'mat_void';

export type SealLevel = 1 | 2 | 3 | 4 | 5;

export interface ItemIconProps {
  id: ItemIconId;
  level?: SealLevel;
  size?: number;
  className?: string;
}

const SEAL_PALETTE: Record<SealIconId, { main: string; light: string; dark: string }> = {
  seal_crimson: { main: '#ef4444', light: '#fca5a5', dark: '#450a0a' },
  seal_azure: { main: '#38bdf8', light: '#bae6fd', dark: '#082f49' },
  seal_emerald: { main: '#22c55e', light: '#bbf7d0', dark: '#052e16' },
  seal_amber: { main: '#f59e0b', light: '#fde68a', dark: '#451a03' },
  seal_void: { main: '#a855f7', light: '#e9d5ff', dark: '#2e1065' },
};

function SealArt({ id, level, uid }: { id: SealIconId; level: SealLevel; uid: string }) {
  const pal = SEAL_PALETTE[id];
  return (
    <g>
      {level >= 4 && <circle cx="24" cy="24" r="19.5" fill={pal.main} opacity="0.16" />}
      {level === 5 && (
        <g className="ash-spin-slow">
          <circle cx="24" cy="24" r="19" fill="none" stroke={pal.light} strokeWidth="0.9" strokeDasharray="3 2.2" />
          <polygon points="24,4.5 25.5,7.8 22.5,7.8" fill={pal.light} />
          <polygon points="24,43.5 25.5,40.2 22.5,40.2" fill={pal.light} />
        </g>
      )}
      {/* Base engraved tablet shape escalating with level */}
      {level === 1 && (
        <rect x="11" y="11" width="26" height="26" rx="4" fill={pal.dark} stroke={`url(#${uid}-brass)`} strokeWidth="1.8" />
      )}
      {level === 2 && (
        <polygon points="24,7 41,24 24,41 7,24" fill={pal.dark} stroke={`url(#${uid}-brass)`} strokeWidth="1.9" />
      )}
      {level === 3 && (
        <>
          <polygon points="24,6 39,14.5 39,33.5 24,42 9,33.5 9,14.5" fill={pal.dark} stroke={`url(#${uid}-brass)`} strokeWidth="2" />
          <polygon points="24,10 35.5,16.5 35.5,31.5 24,38 12.5,31.5 12.5,16.5" fill="none" stroke={pal.main} strokeWidth="1" opacity="0.7" />
        </>
      )}
      {level >= 4 && (
        <>
          <polygon points="24,5 37,11 43,24 37,37 24,43 11,37 5,24 11,11" fill={pal.dark} stroke={`url(#${uid}-brass)`} strokeWidth="2" />
          <polygon points="24,9 34,14 39,24 34,34 24,39 14,34 9,24 14,14" fill="none" stroke={pal.main} strokeWidth="1.2" />
          <circle cx="11" cy="11" r="1.4" fill={pal.light} />
          <circle cx="37" cy="11" r="1.4" fill={pal.light} />
          <circle cx="11" cy="37" r="1.4" fill={pal.light} />
          <circle cx="37" cy="37" r="1.4" fill={pal.light} />
        </>
      )}

      {/* Distinct glyph per seal type */}
      {id === 'seal_crimson' && (
        <>
          <path d="M16 32 L32 16 M18 16 L31 29" stroke={pal.main} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16 32 L32 16" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
        </>
      )}
      {id === 'seal_azure' && (
        <>
          <path d="M24 13 Q32 22 24 35 Q16 22 24 13 Z" fill={pal.main} stroke={pal.light} strokeWidth="1.1" />
          <path d="M24 17 Q27.5 23 24 30" stroke="#ffffff" strokeWidth="1.2" fill="none" />
        </>
      )}
      {id === 'seal_emerald' && (
        <>
          <path d="M24 14 V34 M15 24 H33" stroke={pal.main} strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="24" cy="24" r="4" fill={pal.light} stroke="#ffffff" strokeWidth="0.9" />
        </>
      )}
      {id === 'seal_amber' && (
        <>
          <path d="M16 15 L24 12 L32 15 L31 27 L24 35 L17 27 Z" fill={pal.main} stroke={pal.light} strokeWidth="1.1" />
          <path d="M24 14 L24 32" stroke="#ffffff" strokeWidth="1.1" />
        </>
      )}
      {id === 'seal_void' && (
        <>
          <path d="M14 24 Q24 15 34 24 Q24 33 14 24 Z" fill={pal.main} stroke={pal.light} strokeWidth="1.1" />
          <circle cx="24" cy="24" r="3.1" fill="#09090b" />
          <ellipse cx="24" cy="24" rx="1.1" ry="2.4" fill="#ffffff" />
        </>
      )}
    </g>
  );
}

export function ItemIcon({ id, level = 3, size = 44, className = '' }: ItemIconProps) {
  const uid = useId().replace(/:/g, '');
  const isSeal = id.startsWith('seal_');

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#c49b5f" />
          <stop offset="100%" stopColor="#6b4a1e" />
        </linearGradient>
        <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="50%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={`${uid}-ruby`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fca5a5" />
          <stop offset="40%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#5c0a12" />
        </linearGradient>
        <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="60%" stopColor="#e6c373" />
          <stop offset="100%" stopColor="#b08840" />
        </linearGradient>
        <linearGradient id={`${uid}-jade`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a5f3fc" />
          <stop offset="50%" stopColor="#0891b2" />
          <stop offset="100%" stopColor="#0e3a4a" />
        </linearGradient>
        <linearGradient id={`${uid}-void`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e9d5ff" />
          <stop offset="48%" stopColor="#9333ea" />
          <stop offset="100%" stopColor="#2e1065" />
        </linearGradient>
      </defs>

      {isSeal && <SealArt id={id as SealIconId} level={level} uid={uid} />}

      {/* 3 Tactical Consumables */}
      {id === 'blood_pill' && (
        <g>
          {/* Ruby Blood Gourd Flask */}
          <path d="M21 8 H27 L26 13 C31 15 32 20 28 23 C35 26 36 37 24 40 C12 37 13 26 20 23 C16 20 17 15 22 13 Z" fill={`url(#${uid}-ruby)`} stroke="#2a070b" strokeWidth="1.2" />
          <rect x="20" y="6.5" width="8" height="3.2" rx="1" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="0.7" />
          <path d="M19.5 23 H28.5" stroke={`url(#${uid}-brass)`} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M26 23 L32 28" stroke="#dc2626" strokeWidth="1.4" />
          <circle cx="32.5" cy="29" r="1.8" fill="#fde68a" />
          <path d="M18.5 28 Q17.5 34 22 36" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.82" />
          <circle cx="21.5" cy="17.5" r="1.4" fill="#ffffff" opacity="0.75" />
        </g>
      )}

      {id === 'incense' && (
        <g>
          {/* Calming Spirit Censer + blue-violet smoke wisps */}
          <path d="M20 22 Q16 14 23 11 Q28 9 24 5" fill="none" stroke="#c084fc" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          <path d="M27 21 Q32 15 27 11" fill="none" stroke="#7dd3fc" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          <path d="M22 23 L20 12 M26 23 L29 13" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="20" cy="12" r="1.3" fill="#f97316" />
          <circle cx="29" cy="13" r="1.3" fill="#f97316" />
          {/* Bronze censer bowl */}
          <path d="M12 24 H36 L33 35 Q24 39 15 35 Z" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="1.1" />
          <ellipse cx="24" cy="24" rx="12" ry="2.8" fill="#1e293b" stroke="#fde68a" strokeWidth="0.9" />
          <path d="M17 35 L15 41 M31 35 L33 41 M24 37 V41.5" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M17 29.5 H31" stroke="#fef08a" strokeWidth="1" opacity="0.7" />
        </g>
      )}

      {id === 'talisman' && (
        <g>
          {/* Yellow Ritual Talisman with Cinnabar Script */}
          <rect x="14" y="6" width="20" height="36" rx="1.5" fill={`url(#${uid}-paper)`} stroke="#78350f" strokeWidth="1.2" />
          <rect x="16.5" y="8.5" width="15" height="31" fill="none" stroke="#b91c1c" strokeWidth="0.9" opacity="0.8" />
          <path d="M24 11 V36 M19 15 H29 M20 20 Q24 17 28 20 M19 25 L29 25 M20 31 L24 27 L28 31" fill="none" stroke="#dc2626" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="12.5" r="2.1" fill="#dc2626" />
          <path d="M15.5 7.5 H32.5" stroke="#ffffff" strokeWidth="1" opacity="0.7" />
        </g>
      )}

      {/* 6 Forge & Ascension Materials */}
      {id === 'enhance_stone' && (
        <g>
          <polygon points="24,6 37,16 34,37 24,42 14,37 11,16" fill={`url(#${uid}-jade)`} stroke="#083344" strokeWidth="1.2" />
          <polygon points="24,6 37,16 24,25 11,16" fill="#67e8f9" opacity="0.55" />
          <polygon points="24,13 30,22 24,33 18,22" fill="#ecfeff" opacity="0.85" />
          <path d="M24 6 V42 M11 16 L34 37" stroke="#ffffff" strokeWidth="0.95" opacity="0.65" />
        </g>
      )}

      {id === 'refine_dust' && (
        <g>
          <path d="M9 36 Q18 22 24 24 Q30 22 39 36 Q24 41 9 36 Z" fill={`url(#${uid}-steel)`} stroke="#1e293b" strokeWidth="1.1" />
          <path d="M14 34 Q24 27 34 34" fill="none" stroke="#f8fafc" strokeWidth="1.2" opacity="0.75" />
          <g fill="#fde68a">
            <circle cx="17" cy="21" r="1.8" />
            <circle cx="24" cy="14" r="2.2" fill="#38bdf8" />
            <circle cx="31" cy="19" r="1.6" />
            <circle cx="26" cy="24" r="1.4" fill="#ffffff" />
            <circle cx="20" cy="11" r="1.2" fill="#ffffff" />
          </g>
        </g>
      )}

      {id === 'protect_charm' && (
        <g>
          <path d="M24 7 L38 13 V25 C38 33 31 39 24 42 C17 39 10 33 10 25 V13 Z" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="1.2" />
          <path d="M24 11 L34 15.5 V24.5 C34 30.5 29 35 24 37.5 C19 35 14 30.5 14 24.5 V15.5 Z" fill="#1e1b24" stroke="#fef08a" strokeWidth="0.9" />
          <path d="M24 15 V33 M18 22 H30" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="22" r="2.4" fill="#fde68a" />
        </g>
      )}

      {id === 'boss_essence' && (
        <g>
          <circle cx="24" cy="24" r="15" fill={`url(#${uid}-void)`} stroke="#f472b6" strokeWidth="1.2" />
          <path d="M11 24 A13 13 0 0 1 37 24" fill="none" stroke="#fde68a" strokeWidth="1.4" strokeDasharray="3 2" />
          <polygon points="24,11 29,24 24,37 19,24" fill="#f43f5e" stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="24" cy="24" r="3.4" fill="#ffffff" />
        </g>
      )}

      {id === 'blueprint' && (
        <g>
          <rect x="9" y="10" width="30" height="28" rx="2" fill="#132b45" stroke={`url(#${uid}-brass)`} strokeWidth="1.6" />
          <path d="M12 16 H36 M12 24 H36 M12 32 H36 M19 12 V36 M29 12 V36" stroke="#38bdf8" strokeWidth="0.6" opacity="0.45" />
          <path d="M16 32 L32 16 M28 16 H32 V20" stroke="#e0f2fe" strokeWidth="1.7" fill="none" strokeLinecap="round" />
          <circle cx="24" cy="24" r="6" fill="none" stroke="#fde68a" strokeWidth="1.1" strokeDasharray="2 1.6" />
        </g>
      )}

      {id === 'elixir_bottle' && (
        <g>
          <rect x="20" y="7" width="8" height="4" rx="1" fill={`url(#${uid}-brass)`} />
          <path d="M21 11 H27 V16 L36 28 C38 33 34 40 24 40 C14 40 10 33 12 28 L21 16 Z" fill="#172033" stroke={`url(#${uid}-brass)`} strokeWidth="1.4" />
          <path d="M14.5 30 Q24 26 33.5 30 C35 34 31 38 24 38 C17 38 13 34 14.5 30 Z" fill={`url(#${uid}-void)`} />
          <circle cx="21" cy="33" r="1.5" fill="#fde68a" />
          <circle cx="27" cy="31" r="1.2" fill="#ffffff" />
          <path d="M16.5 27 L22 17" stroke="#ffffff" strokeWidth="1.2" opacity="0.7" strokeLinecap="round" />
        </g>
      )}

      {/* 7 Combat Habitat Materials */}
      {id === 'mat_harbor' && (
        <g>
          <path d="M11 33 C11 22 19 14 26 11 C25 18 35 20 37 29 C38 35 31 39 24 39 C16 39 11 37 11 33 Z" fill={`url(#${uid}-jade)`} stroke="#083344" strokeWidth="1.1" />
          <path d="M16 29 Q24 22 33 27" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
          <circle cx="24" cy="28" r="3.5" fill="#e0f2fe" />
        </g>
      )}

      {id === 'mat_paper' && (
        <g>
          <rect x="10" y="14" width="26" height="22" rx="1" transform="rotate(-8 23 25)" fill={`url(#${uid}-paper)`} stroke="#78350f" strokeWidth="1.1" />
          <rect x="12" y="13" width="26" height="22" rx="1" transform="rotate(6 25 24)" fill={`url(#${uid}-paper)`} stroke="#78350f" strokeWidth="1.1" />
          <rect x="19" y="19" width="10" height="10" fill="none" stroke="#b91c1c" strokeWidth="1.4" />
          <rect x="22.5" y="22.5" width="3" height="3" fill="#0f172a" />
        </g>
      )}

      {id === 'mat_boiler' && (
        <g>
          <path d="M24 7 C24 7 36 22 36 30 C36 36.5 30.6 41 24 41 C17.4 41 12 36.5 12 30 C12 22 24 7 24 7 Z" fill="#14532d" stroke="#84cc16" strokeWidth="1.3" />
          <path d="M24 14 C24 14 32 24 32 30 C32 34 28.4 37.5 24 37.5 C19.6 37.5 16 34 16 30 C16 24 24 14 24 14 Z" fill="#65a30d" opacity="0.7" />
          <path d="M18 29 Q18 34 22 36" fill="none" stroke="#ecfccb" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {id === 'mat_clock' && (
        <g>
          <circle cx="24" cy="24" r="14" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="5.2" strokeDasharray="5 3.6" />
          <circle cx="24" cy="24" r="10.5" fill="#1e2430" stroke={`url(#${uid}-brass)`} strokeWidth="2.2" />
          <path d="M24 17 V24 L29 27" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <circle cx="24" cy="24" r="2.2" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.7" />
        </g>
      )}

      {id === 'mat_cinnabar' && (
        <g>
          <polygon points="24,7 33,19 29,39 19,39 15,19" fill={`url(#${uid}-ruby)`} stroke="#450a0a" strokeWidth="1.1" />
          <polygon points="14,18 20,25 18,38 10,34" fill="#b91c1c" stroke="#450a0a" strokeWidth="1" />
          <polygon points="34,18 38,34 30,38 28,25" fill="#991b1b" stroke="#450a0a" strokeWidth="1" />
          <path d="M24 9 L29 20 L25 36" fill="none" stroke="#fecaca" strokeWidth="1.3" opacity="0.85" />
        </g>
      )}

      {id === 'mat_tomb' && (
        <g>
          <rect x="12" y="22" width="24" height="17" rx="1.5" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="1.2" />
          <path d="M18 22 V15 Q24 8 30 15 V22" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="1.2" />
          <rect x="16" y="26" width="16" height="9" fill="#2a1115" stroke="#fde68a" strokeWidth="0.8" />
          <path d="M20 30.5 H28 M24 27.5 V33.5" stroke="#ef4444" strokeWidth="1.5" />
        </g>
      )}

      {id === 'mat_void' && (
        <g>
          <polygon points="23,6 37,16 32,40 13,34 11,17" fill={`url(#${uid}-void)`} stroke="#e9d5ff" strokeWidth="1.1" />
          <path d="M23 6 L22 25 L37 16 M22 25 L13 34 M22 25 L32 40" stroke="#ffffff" strokeWidth="1.15" opacity="0.85" />
          <polygon points="23,9 32,16 23,23 16,17" fill="#ffffff" opacity="0.28" />
        </g>
      )}
    </svg>
  );
}
