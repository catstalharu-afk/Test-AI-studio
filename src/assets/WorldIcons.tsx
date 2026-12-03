import { useId } from 'react';

export type WorldIconId =
  | 'stat_str'
  | 'stat_agi'
  | 'stat_vit'
  | 'stat_luk'
  | 'hab_hub'
  | 'hab_harbor'
  | 'hab_paper'
  | 'hab_boiler'
  | 'hab_clock'
  | 'hab_cinnabar'
  | 'hab_tomb'
  | 'hab_void'
  | 'portal'
  | 'chest'
  | 'clue'
  | 'altar'
  | 'cracked_wall'
  | 'lantern'
  | 'title_crest'
  | 'stagger_shield'
  | 'corruption_eye';

export interface WorldIconProps {
  id: WorldIconId;
  size?: number;
  className?: string;
}

export function WorldIcon({ id, size = 44, className = '' }: WorldIconProps) {
  const uid = useId().replace(/:/g, '');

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
        <linearGradient id={`${uid}-crimson`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fca5a5" />
          <stop offset="48%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <linearGradient id={`${uid}-cyan`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="50%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#0e3a4a" />
        </linearGradient>
        <linearGradient id={`${uid}-void`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#2e1065" />
        </linearGradient>
      </defs>

      {/* 4 Core Stats */}
      {id === 'stat_str' && (
        <g>
          <polygon points="10,36 33,13 38,9 36,16 14,38" fill={`url(#${uid}-crimson)`} stroke="#450a0a" strokeWidth="1.1" />
          <path d="M13 35 L36.5 11.5" stroke="#ffffff" strokeWidth="1.2" />
          <path d="M12 26 L22 36" stroke={`url(#${uid}-brass)`} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M11 16 L18 11 L21 17 L15 21 Z" fill="#f97316" stroke="#fef08a" strokeWidth="0.8" />
        </g>
      )}

      {id === 'stat_agi' && (
        <g>
          <path d="M8 31 Q20 12 39 10 Q32 22 21 25 L36 27 Q23 36 10 37 Z" fill={`url(#${uid}-cyan)`} stroke="#083344" strokeWidth="1.1" />
          <path d="M13 28 Q23 16 36 12" fill="none" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" />
          <path d="M7 21 H17 M9 39 H23" stroke="#bae6fd" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
        </g>
      )}

      {id === 'stat_vit' && (
        <g>
          <path d="M24 39 C24 39 9 30 9 18 C9 12 13.5 9 18.5 9 C21.5 9 23.2 11 24 13 C24.8 11 26.5 9 29.5 9 C34.5 9 39 12 39 18 C39 30 24 39 24 39 Z" fill="#16a34a" stroke="#052e16" strokeWidth="1.2" />
          <path d="M24 16 V32 M17 24 H31" stroke="#bbf7d0" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M13.5 16 Q15 12 19 12" fill="none" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
        </g>
      )}

      {id === 'stat_luk' && (
        <g>
          <polygon points="24,6 28.5,19.5 42,24 28.5,28.5 24,42 19.5,28.5 6,24 19.5,19.5" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="1.1" />
          <polygon points="24,12 26.5,21.5 36,24 26.5,26.5 24,36 21.5,26.5 12,24 21.5,21.5" fill="#fef9c3" />
          <circle cx="24" cy="24" r="3" fill="#ffffff" />
        </g>
      )}

      {/* 8 Habitat Crests */}
      {id === 'hab_hub' && (
        <g>
          <path d="M24 6 V11 M16 11 H32" stroke={`url(#${uid}-brass)`} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="15" y="13" width="18" height="21" rx="7" fill="#dc2626" stroke={`url(#${uid}-brass)`} strokeWidth="1.5" />
          <ellipse cx="24" cy="23.5" rx="4.5" ry="7" fill="#fef08a" opacity="0.85" />
          <path d="M24 34 V42 M20 36 L19 41 M28 36 L29 41" stroke="#f59e0b" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}

      {id === 'hab_harbor' && (
        <g>
          <circle cx="24" cy="11" r="3.5" fill="none" stroke={`url(#${uid}-steel)`} strokeWidth="2.4" />
          <path d="M24 14.5 V38 M15 20 H33" stroke={`url(#${uid}-steel)`} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M11 29 C11 36 18 40 24 40 C30 40 37 36 37 29" fill="none" stroke={`url(#${uid}-cyan)`} strokeWidth="3.2" strokeLinecap="round" />
          <polygon points="10,27 14,31 9,32" fill="#e0f2fe" />
          <polygon points="38,27 34,31 39,32" fill="#e0f2fe" />
        </g>
      )}

      {id === 'hab_paper' && (
        <g>
          <rect x="14" y="7" width="20" height="34" rx="1.5" fill="#e6c373" stroke="#78350f" strokeWidth="1.3" />
          <path d="M18 12 H30 M24 12 V36 M18 20 L30 20 M19 28 L29 28" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 9 H32" stroke="#ffffff" strokeWidth="0.9" opacity="0.7" />
        </g>
      )}

      {id === 'hab_boiler' && (
        <g>
          <circle cx="24" cy="24" r="14" fill="none" stroke={`url(#${uid}-crimson)`} strokeWidth="4.2" />
          <path d="M24 10 V38 M10 24 H38" stroke={`url(#${uid}-brass)`} strokeWidth="3" />
          <circle cx="24" cy="24" r="4.8" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="1" />
          <circle cx="24" cy="24" r="1.8" fill="#84cc16" />
        </g>
      )}

      {id === 'hab_clock' && (
        <g>
          <circle cx="24" cy="24" r="15" fill="#131926" stroke={`url(#${uid}-brass)`} strokeWidth="2.8" />
          <circle cx="24" cy="24" r="11" fill="none" stroke="#c49b5f" strokeWidth="1" strokeDasharray="2 3.7" />
          <path d="M24 14 V24 L31 28" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="24" cy="24" r="2.2" fill="#ffffff" />
        </g>
      )}

      {id === 'hab_cinnabar' && (
        <g>
          <polygon points="24,6 35,20 30,41 18,41 13,20" fill={`url(#${uid}-crimson)`} stroke="#450a0a" strokeWidth="1.2" />
          <polygon points="24,10 30,21 24,37 18,21" fill="#fecaca" opacity="0.45" />
          <path d="M24 6 V41" stroke="#ffffff" strokeWidth="1.1" opacity="0.7" />
        </g>
      )}

      {id === 'hab_tomb' && (
        <g>
          <circle cx="24" cy="24" r="14" fill={`url(#${uid}-crimson)`} stroke="#450a0a" strokeWidth="1.1" />
          <circle cx="30" cy="20" r="11" fill="#0d1017" />
          <path d="M12 35 H36 M17 35 V28 M31 35 V28" stroke={`url(#${uid}-brass)`} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {id === 'hab_void' && (
        <g>
          <polygon points="24,6 39,19 33,41 14,39 9,18" fill={`url(#${uid}-void)`} stroke="#f5d0fe" strokeWidth="1.2" />
          <path d="M24 6 L25 24 L39 19 M25 24 L14 39 M25 24 L9 18" stroke="#ffffff" strokeWidth="1.3" />
          <circle cx="25" cy="24" r="2.5" fill="#ffffff" />
        </g>
      )}

      {/* 9 World & System Objects */}
      {id === 'portal' && (
        <g>
          <ellipse cx="24" cy="24" rx="13" ry="17" fill="#1e1038" stroke={`url(#${uid}-cyan)`} strokeWidth="2.4" />
          <ellipse cx="24" cy="24" rx="8.5" ry="12" fill={`url(#${uid}-void)`} opacity="0.85" />
          <ellipse cx="24" cy="24" rx="4" ry="6.5" fill="#ffffff" opacity="0.9" />
          <path d="M11 24 A13 17 0 0 1 24 7" fill="none" stroke="#fde68a" strokeWidth="1.3" strokeDasharray="3 2" />
        </g>
      )}

      {id === 'chest' && (
        <g>
          <rect x="8" y="18" width="32" height="20" rx="2" fill="#4c3222" stroke={`url(#${uid}-brass)`} strokeWidth="1.8" />
          <path d="M8 20 Q24 10 40 20 Z" fill="#6b442a" stroke={`url(#${uid}-brass)`} strokeWidth="1.6" />
          <path d="M8 24 H40" stroke={`url(#${uid}-brass)`} strokeWidth="2.2" />
          <rect x="21" y="21" width="6" height="8" rx="1" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="0.9" />
          <circle cx="24" cy="25" r="1.3" fill="#0f172a" />
        </g>
      )}

      {id === 'clue' && (
        <g>
          <circle cx="21" cy="21" r="11" fill="#0f2538" stroke={`url(#${uid}-brass)`} strokeWidth="2.8" />
          <path d="M15 17 Q19 13 25 14" fill="none" stroke="#bae6fd" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M29 29 L39 39" stroke={`url(#${uid}-brass)`} strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="21" cy="21" r="3" fill="#38bdf8" opacity="0.85" />
        </g>
      )}

      {id === 'altar' && (
        <g>
          <rect x="9" y="34" width="30" height="6" fill={`url(#${uid}-steel)`} stroke="#0f172a" strokeWidth="1" />
          <rect x="13" y="26" width="22" height="8" fill="#334155" stroke={`url(#${uid}-brass)`} strokeWidth="1.1" />
          <polygon points="24,8 30,19 24,25 18,19" fill={`url(#${uid}-cyan)`} stroke="#ffffff" strokeWidth="1" />
          <circle cx="24" cy="18" r="2.2" fill="#ffffff" />
        </g>
      )}

      {id === 'cracked_wall' && (
        <g>
          <rect x="8" y="9" width="32" height="30" rx="1.5" fill="#27303f" stroke="#64748b" strokeWidth="1.4" />
          <path d="M8 19 H40 M8 29 H40 M20 9 V19 M30 19 V29 M18 29 V39" stroke="#0f172a" strokeWidth="1.2" />
          <path d="M25 9 L21 18 L28 24 L22 33 L26 39" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M25 9 L21 18 L28 24 L22 33" fill="none" stroke="#fef08a" strokeWidth="0.9" />
        </g>
      )}

      {id === 'lantern' && (
        <g>
          <path d="M16 40 V12 Q16 8 24 8 H31 V13" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="24.5" y="13" width="13" height="16" rx="5" fill="#f97316" stroke="#fde68a" strokeWidth="1.3" />
          <ellipse cx="31" cy="21" rx="3.5" ry="5" fill="#fef9c3" />
          <path d="M11 40 H22" stroke={`url(#${uid}-brass)`} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}

      {id === 'title_crest' && (
        <g>
          <path d="M11 18 L17 24 L24 10 L31 24 L37 18 L35 35 H13 Z" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="1.2" />
          <rect x="13" y="34" width="22" height="4.5" rx="1" fill="#92400e" stroke="#fde68a" strokeWidth="0.8" />
          <circle cx="24" cy="25" r="2.6" fill="#ef4444" stroke="#ffffff" strokeWidth="0.8" />
        </g>
      )}

      {id === 'stagger_shield' && (
        <g>
          <path d="M24 7 L38 13 V24 C38 33 31 39 24 42 C17 39 10 33 10 24 V13 Z" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="1.2" />
          <path d="M24 11 L34 15.5 V24 C34 30.5 29 35 24 37.5 C19 35 14 30.5 14 24 V15.5 Z" fill="#1e293b" />
          <path d="M26 11 L21 22 L27 26 L22 37" fill="none" stroke="#fef08a" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {id === 'corruption_eye' && (
        <g>
          <path d="M6 24 Q24 9 42 24 Q24 39 6 24 Z" fill="#1c0d29" stroke={`url(#${uid}-void)`} strokeWidth="2" />
          <circle cx="24" cy="24" r="8.2" fill={`url(#${uid}-void)`} />
          <ellipse cx="24" cy="24" rx="2.6" ry="6.2" fill="#09090b" />
          <circle cx="22.5" cy="21" r="1.5" fill="#ffffff" />
        </g>
      )}
    </svg>
  );
}
