import type { ReactNode } from 'react';

interface SkillIconProps {
  id: string;
  className?: string;
  corrupted?: boolean;
  morphColor?: string | null;
}

const GOLD = '#e5c07b';
const AMBER = '#f59e0b';
const CRIMSON = '#ef4444';
const AZURE = '#38bdf8';
const CYAN = '#06b6d4';
const VIOLET = '#c084fc';
const IVORY = '#f8fafc';

function renderGlyph(id: string, primary: string, accent: string): ReactNode {
  switch (id) {
    // ==================== KATANA ====================
    case 'katana_wave':
      return (
        <>
          <path d="M8 26 C18 26, 26 18, 28 8 C23 14, 17 19, 8 21 Z" fill={primary} opacity="0.92" />
          <path d="M6 19 C15 18, 22 13, 27 6" stroke={IVORY} strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="11" cy="11" r="2.2" fill={accent} />
        </>
      );
    case 'katana_dash':
      return (
        <>
          <path d="M5 24 L20 12 L16 12 L29 8 L19 20 L22 16 L8 28 Z" fill={primary} />
          <line x1="6" y1="15" x2="17" y2="10" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="16" y1="27" x2="29" y2="21" stroke={IVORY} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'katana_ward':
      return (
        <>
          <circle cx="18" cy="18" r="11.5" stroke={primary} strokeWidth="1.8" strokeDasharray="4 2.2" fill="none" />
          <polygon points="18,8 27,23 9,23" stroke={accent} strokeWidth="1.5" fill="none" />
          <rect x="15.5" y="13" width="5" height="10" fill={CRIMSON} stroke={GOLD} strokeWidth="1" />
        </>
      );
    case 'katana_flurry':
      return (
        <>
          <path d="M7 27 L27 7" stroke={IVORY} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8 17 L28 19" stroke={primary} strokeWidth="2" strokeLinecap="round" />
          <path d="M10 9 L26 27" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M6 22 L29 12" stroke={primary} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        </>
      );
    case 'katana_ult':
      return (
        <>
          <polygon points="18,4 21,15 32,18 21,21 18,32 15,21 4,18 15,15" fill={primary} opacity="0.28" />
          <path d="M5 9 L31 27 M31 9 L5 27 M18 4 L18 32" stroke={IVORY} strokeWidth="2" strokeLinecap="round" />
          <circle cx="18" cy="18" r="4" fill={accent} stroke={IVORY} strokeWidth="1.2" />
        </>
      );

    // ==================== GREATSWORD ====================
    case 'gs_cleave':
      return (
        <>
          <path d="M16 5 L21 5 L20 21 L17 21 Z" fill={IVORY} stroke={GOLD} strokeWidth="1" />
          <rect x="13" y="18" width="11" height="2.6" fill={GOLD} />
          <path d="M5 29 L11 23 L16 27 L22 22 L31 29 Z" fill={primary} />
          <path d="M7 27 L12 22 M29 27 L24 22" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'gs_whirl':
      return (
        <>
          <path d="M8 14 A11 11 0 1 1 12 27" stroke={primary} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M28 22 A11 11 0 0 1 10 24" stroke={accent} strokeWidth="1.8" strokeDasharray="3 2" fill="none" />
          <polygon points="18,10 21,18 18,26 15,18" fill={IVORY} stroke={GOLD} strokeWidth="1" />
        </>
      );
    case 'gs_bell':
      return (
        <>
          <path d="M11 22 C11 12, 14 8, 18 8 C22 8, 25 12, 25 22 L28 25 L8 25 Z" fill={GOLD} stroke={IVORY} strokeWidth="1.2" />
          <circle cx="18" cy="26.5" r="2.2" fill={primary} />
          <path d="M6 29 Q18 33 30 29" stroke={accent} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      );
    case 'gs_fortify':
      return (
        <>
          <path d="M18 6 L28 10 V19 C28 25 23 29 18 31 C13 29 8 25 8 19 V10 Z" fill="#231c14" stroke={primary} strokeWidth="2" />
          <path d="M18 10 V27 M12 16 H24" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'gs_ult':
      return (
        <>
          <polygon points="11,6 25,6 27,27 9,27" fill="#3a2c1c" stroke={GOLD} strokeWidth="1.8" />
          <rect x="16" y="10" width="4" height="12" fill={CRIMSON} />
          <path d="M5 30 L12 26 M31 30 L24 26 M18 28 L18 33" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      );

    // ==================== DUAL BLADES ====================
    case 'db_cross':
      return (
        <>
          <path d="M7 29 L27 7 L29 10 L11 29 Z" fill={IVORY} />
          <path d="M29 29 L9 7 L7 10 L25 29 Z" fill={primary} />
          <circle cx="18" cy="18" r="2.6" fill={accent} />
        </>
      );
    case 'db_detonate':
      return (
        <>
          <path d="M18 6 C23 13 26 18 26 22 A8 8 0 1 1 10 22 C10 18 13 13 18 6 Z" fill={CRIMSON} />
          <path d="M18 12 L21 19 L18 26 L15 19 Z" fill={GOLD} />
          <path d="M6 12 L10 15 M30 12 L26 15 M7 26 L11 24 M29 26 L25 24" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'db_step':
      return (
        <>
          <circle cx="15" cy="21" r="6" fill={primary} opacity="0.45" />
          <circle cx="22" cy="18" r="5" fill={accent} opacity="0.55" />
          <circle cx="18" cy="14" r="4.5" fill={IVORY} opacity="0.4" />
          <path d="M8 26 Q18 16 29 10" stroke={IVORY} strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'db_knives':
      return (
        <>
          <polygon points="29,8 21,15 18,12" fill={IVORY} />
          <polygon points="31,18 20,20 20,16" fill={primary} />
          <polygon points="28,28 18,24 21,21" fill={accent} />
          <line x1="7" y1="22" x2="18" y2="18" stroke={CRIMSON} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'db_ult':
      return (
        <>
          <circle cx="18" cy="18" r="12" fill={CRIMSON} opacity="0.22" />
          <path d="M6 12 L30 24 M6 24 L30 12 M12 6 L24 30 M24 6 L12 30" stroke={CRIMSON} strokeWidth="2" strokeLinecap="round" />
          <circle cx="18" cy="18" r="3.5" fill={IVORY} />
        </>
      );

    // ==================== SPEAR ====================
    case 'sp_thrust':
      return (
        <>
          <line x1="5" y1="18" x2="24" y2="18" stroke={GOLD} strokeWidth="2.4" />
          <polygon points="32,18 22,13 24,18 22,23" fill={IVORY} />
          <ellipse cx="22" cy="18" rx="3" ry="8" stroke={primary} strokeWidth="1.6" fill="none" />
          <line x1="7" y1="12" x2="16" y2="12" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
          <line x1="7" y1="24" x2="16" y2="24" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'sp_flurry':
      return (
        <>
          <path d="M6 11 L29 11 L24 8 M6 18 L31 18 L26 15 M6 25 L29 25 L24 22" stroke={IVORY} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="28" cy="18" r="3" fill={primary} opacity="0.7" />
        </>
      );
    case 'sp_chime':
      return (
        <>
          <path d="M14 13 C14 9 22 9 22 13 L24 22 H12 Z" fill={GOLD} />
          <circle cx="18" cy="24" r="2" fill={CRIMSON} />
          <path d="M8 14 A11 11 0 0 0 8 24 M28 14 A11 11 0 0 1 28 24" stroke={primary} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M5 12 A15 15 0 0 0 5 26 M31 12 A15 15 0 0 1 31 26" stroke={accent} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </>
      );
    case 'sp_vault':
      return (
        <>
          <path d="M8 26 Q13 10 22 11" stroke={accent} strokeWidth="1.6" strokeDasharray="2.5 2" fill="none" />
          <line x1="25" y1="7" x2="18" y2="28" stroke={GOLD} strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="16,31 15,23 22,25" fill={IVORY} />
          <ellipse cx="17" cy="30" rx="8" ry="2.2" stroke={primary} strokeWidth="1.5" fill="none" />
        </>
      );
    case 'sp_ult':
      return (
        <>
          <rect x="4" y="13" width="28" height="10" fill={primary} opacity="0.32" />
          <rect x="4" y="16" width="28" height="4" fill={IVORY} />
          <ellipse cx="11" cy="18" rx="3.2" ry="9" stroke={GOLD} strokeWidth="1.8" fill="none" />
          <ellipse cx="22" cy="18" rx="2.6" ry="7" stroke={accent} strokeWidth="1.5" fill="none" />
        </>
      );

    // ==================== 9 PASSIVES ====================
    case 'p_backstab':
      return (
        <>
          <path d="M9 27 L25 9" stroke={CRIMSON} strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="27,7 20,9 25,14" fill={IVORY} />
          <path d="M9 12 C14 12 17 16 17 21" stroke={GOLD} strokeWidth="1.6" fill="none" />
        </>
      );
    case 'p_frenzy_rhythm':
      return (
        <>
          <path d="M18 6 C25 11 26 22 18 30 C10 22 11 11 18 6 Z" fill={VIOLET} opacity="0.38" stroke={VIOLET} strokeWidth="1.7" />
          <path d="M12 19 L16 14 L20 22 L24 16" stroke={CRIMSON} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'p_shatter':
      return (
        <>
          <polygon points="18,6 28,12 26,25 18,30 10,25 8,12" fill="none" stroke={AMBER} strokeWidth="1.8" />
          <path d="M19 7 L15 16 L21 19 L16 29" stroke={IVORY} strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'p_dash_cancel':
      return (
        <>
          <path d="M6 18 H26 M20 12 L27 18 L20 24" stroke={AZURE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <line x1="12" y1="10" x2="18" y2="26" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'p_perfect_focus':
      return (
        <>
          <circle cx="18" cy="18" r="10" stroke={AZURE} strokeWidth="1.8" fill="none" />
          <polygon points="18,10 23,18 18,26 13,18" fill={GOLD} />
          <circle cx="18" cy="18" r="2.2" fill={IVORY} />
        </>
      );
    case 'p_mp_flow':
      return (
        <>
          <path d="M18 7 C24 14 25 20 22 25 A7 7 0 0 1 11 24 C9 20 12 13 18 7 Z" fill={AZURE} opacity="0.4" stroke={AZURE} strokeWidth="1.8" />
          <path d="M14 21 Q18 16 22 21" stroke={IVORY} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </>
      );
    case 'p_calm_mind':
      return (
        <>
          <circle cx="18" cy="18" r="9.5" stroke={CYAN} strokeWidth="1.7" fill="none" />
          <circle cx="18" cy="18" r="4" fill={GOLD} opacity="0.85" />
          <path d="M18 5 V9 M18 27 V31 M5 18 H9 M27 18 H31" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'p_break_siphon':
      return (
        <>
          <path d="M18 8 L26 14 V21 C26 26 22 29 18 30 C14 29 10 26 10 21 V14 Z" fill="none" stroke={GOLD} strokeWidth="1.8" />
          <path d="M18 14 V24 M13 19 H23" stroke={CRIMSON} strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    case 'p_silver_step':
    default:
      return (
        <>
          <path d="M8 25 C14 24 22 20 28 11 C22 14 16 14 10 15 C14 18 14 21 8 25 Z" fill={IVORY} opacity="0.88" />
          <path d="M7 28 H25" stroke={GOLD} strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
  }
}

export function SkillIcon({ id, className = 'h-7 w-7', corrupted = false, morphColor = null }: SkillIconProps) {
  const defaultPrimary = id.startsWith('katana')
    ? AZURE
    : id.startsWith('gs')
      ? AMBER
      : id.startsWith('db')
        ? CRIMSON
        : id.startsWith('sp')
          ? CYAN
          : GOLD;

  const primary = corrupted ? VIOLET : morphColor ?? defaultPrimary;
  const accent = corrupted ? CRIMSON : morphColor ?? GOLD;

  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="34" height="34" fill="#10141d" stroke={corrupted ? '#a855f7' : '#6e5633'} strokeWidth="1.2" />
      <path d="M1 7 V1 H7 M29 1 H35 V7 M35 29 V35 H29 M7 35 H1 V29" stroke={accent} strokeWidth="1.3" opacity="0.7" />
      {renderGlyph(id, primary, accent)}
    </svg>
  );
}
