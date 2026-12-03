import { useId } from 'react';
import {
  EnhanceVisualTier,
  getEnhanceVisualTier,
  getRarityConfig,
  RarityTier,
  SilhouetteTier,
} from '../config/rarities';

export type GearSlot = 'helmet' | 'armor' | 'gloves' | 'boots' | 'ring';

export interface GearIconProps {
  slot: GearSlot;
  rarity?: RarityTier;
  enhance?: number;
  size?: number;
  className?: string;
}

interface GearCtx {
  uid: string;
  tier: SilhouetteTier;
  eTier: EnhanceVisualTier;
  accent: string;
  secondary: string;
}

function EnhanceFrame({ uid, eTier, accent, secondary }: Pick<GearCtx, 'uid' | 'eTier' | 'accent' | 'secondary'>) {
  return (
    <>
      {eTier >= 2 && <circle cx="24" cy="24" r="19" fill={`url(#${uid}-aura)`} opacity={eTier === 3 ? 0.62 : 0.45} />}
      {eTier === 3 && (
        <g className="ash-spin-slow">
          <circle cx="24" cy="24" r="18.5" fill="none" stroke={accent} strokeWidth="0.9" strokeDasharray="3.2 2.4" opacity="0.88" />
          <circle cx="24" cy="24" r="15" fill="none" stroke={secondary} strokeWidth="0.65" strokeDasharray="1.4 3.2" opacity="0.72" />
        </g>
      )}
      {eTier >= 2 && (
        <g fill={secondary} opacity="0.9">
          <circle cx="9" cy="14" r="1.05" />
          <circle cx="39" cy="15" r="1.15" fill={accent} />
          <circle cx="11" cy="36" r="1.0" />
          <circle cx="37" cy="35" r="1.1" fill="#ffffff" />
        </g>
      )}
    </>
  );
}

function HelmetArt({ uid, tier, eTier, accent, secondary }: GearCtx) {
  return (
    <g>
      {tier === 1 && (
        <>
          {/* Cloth traveler cap */}
          <path d="M12 28 Q13 15 24 14 Q35 15 36 28 Z" fill={`url(#${uid}-cloth)`} stroke="#0f172a" strokeWidth="1.1" />
          <ellipse cx="24" cy="28.5" rx="15" ry="3.2" fill="#272c38" stroke="#475569" strokeWidth="0.9" />
          <path d="M15 26 Q24 28 33 26" stroke="#78716c" strokeWidth="2.2" fill="none" />
          <path d="M16 19 Q24 15.5 32 19" stroke="#cbd5e1" strokeWidth="0.9" fill="none" opacity="0.55" />
        </>
      )}
      {tier === 2 && (
        <>
          {/* Wide-brim detective hat with brass steam goggles */}
          <ellipse cx="24" cy="30" rx="18.5" ry="4" fill={`url(#${uid}-cloth)`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M13.5 29 L16 14 Q24 11.5 32 14 L34.5 29 Z" fill={`url(#${uid}-cloth)`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M14.2 26.2 L33.8 26.2" stroke={`url(#${uid}-brass)`} strokeWidth="2.8" />
          {/* Brass goggles mounted on hat front */}
          <circle cx="20.2" cy="22.8" r="3.2" fill="#0f172a" stroke={`url(#${uid}-brass)`} strokeWidth="1.4" />
          <circle cx="27.8" cy="22.8" r="3.2" fill="#0f172a" stroke={`url(#${uid}-brass)`} strokeWidth="1.4" />
          <circle cx="20.2" cy="22.8" r="1.6" fill={accent} opacity="0.85" />
          <circle cx="27.8" cy="22.8" r="1.6" fill={accent} opacity="0.85" />
          <path d="M9 29.2 Q24 32.5 39 29.2" stroke="#e2e8f0" strokeWidth="1" fill="none" opacity="0.7" />
        </>
      )}
      {tier === 3 && (
        <>
          {/* Sealed Crown-Hat with radiant halo & hanging cinnabar talisman */}
          <path d="M11 21 A13 13 0 0 1 37 21" fill="none" stroke={accent} strokeWidth="1.6" strokeDasharray="3 1.8" />
          <path d="M24 7 L26 11 L24 12.5 L22 11 Z" fill={secondary} />
          <ellipse cx="24" cy="30" rx="19" ry="4.2" fill={`url(#${uid}-dark)`} stroke={accent} strokeWidth="1" />
          <path d="M13 29 L15.5 14.5 Q24 12 32.5 14.5 L35 29 Z" fill={`url(#${uid}-dark)`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M14 26 L34 26" stroke={`url(#${uid}-brass)`} strokeWidth="2.8" />
          <polygon points="24,17 27,21.5 24,25.5 21,21.5" fill={accent} stroke={secondary} strokeWidth="0.9" />
          <path d="M35 29.5 L38 39 L34.5 39.5 L32.5 30 Z" fill="#dc2626" stroke="#fde68a" strokeWidth="0.65" />
          <path d="M8.5 29.5 Q24 33 39.5 29.5" stroke="#ffffff" strokeWidth="1.1" fill="none" opacity="0.85" />
        </>
      )}
      {eTier >= 1 && <path d="M18 17 L24 14.5 L30 17" fill="none" stroke={secondary} strokeWidth="1.2" opacity="0.9" />}
    </g>
  );
}

function ArmorArt({ uid, tier, eTier, accent, secondary }: GearCtx) {
  return (
    <g>
      {tier === 1 && (
        <>
          {/* Light leather coat */}
          <path d="M16 11 L24 14 L32 11 L38 17 L34 22 L32 20 L33 38 L15 38 L16 20 L14 22 L10 17 Z" fill={`url(#${uid}-leather)`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M24 14 L24 38" stroke="#1c1917" strokeWidth="1.2" />
          <rect x="15.5" y="27" width="17" height="3" fill="#44403c" />
          <rect x="22" y="26.5" width="4" height="4" fill={`url(#${uid}-brass)`} />
          <path d="M16 12 L11.5 16.5 M32 12 L36.5 16.5" stroke="#cbd5e1" strokeWidth="0.9" opacity="0.6" />
        </>
      )}
      {tier === 2 && (
        <>
          {/* Nightwatch Bureau overcoat with brass pauldrons */}
          <path d="M15 10 L24 14 L33 10 L40 16 L35 23 L32 21 L35 40 L26 40 L24 31 L22 40 L13 40 L16 21 L13 23 L8 16 Z" fill={`url(#${uid}-cloth)`} stroke="#0f172a" strokeWidth="1.1" />
          {/* Brass shoulder plates */}
          <path d="M8.5 16 Q13 11 19 13 L17 19 L10 19 Z" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="0.9" />
          <path d="M39.5 16 Q35 11 29 13 L31 19 L38 19 Z" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="0.9" />
          {/* Crimson scarf collar + belt */}
          <path d="M17 12 Q24 17 31 12 L29 16 Q24 20 19 16 Z" fill="#b91c1c" />
          <rect x="16" y="26" width="16" height="3.2" fill={`url(#${uid}-brass)`} />
          <circle cx="24" cy="27.6" r="1.6" fill={accent} />
          <path d="M9.5 15 Q14 11.8 18.5 13.5 M38.5 15 Q34 11.8 29.5 13.5" stroke="#ffffff" strokeWidth="1" fill="none" opacity="0.8" />
        </>
      )}
      {tier === 3 && (
        <>
          {/* Sealed Occult Robe with sharp pauldrons + glowing chest sigil */}
          <path d="M15 10 L24 14 L33 10 L41 14.5 L36 23 L32.5 21 L36.5 41 L26 41 L24 31 L22 41 L11.5 41 L15.5 21 L12 23 L7 14.5 Z" fill={`url(#${uid}-dark)`} stroke={accent} strokeWidth="1" />
          <polygon points="6.5,14 16,10 19,17 11,20" fill={`url(#${uid}-brass)`} stroke={secondary} strokeWidth="0.8" />
          <polygon points="41.5,14 32,10 29,17 37,20" fill={`url(#${uid}-brass)`} stroke={secondary} strokeWidth="0.8" />
          {/* Glowing chest seal */}
          <polygon points="24,16 28.5,22 24,28 19.5,22" fill={accent} stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="24" cy="22" r="1.8" fill="#ffffff" />
          <path d="M14.5 39.5 L17 28 M33.5 39.5 L31 28" stroke={secondary} strokeWidth="1" opacity="0.85" />
        </>
      )}
      {eTier >= 1 && <path d="M20 22 L24 18 L28 22" fill="none" stroke={secondary} strokeWidth="1.15" />}
    </g>
  );
}

function GlovesArt({ uid, tier, eTier, accent, secondary }: GearCtx) {
  return (
    <g>
      {tier === 1 && (
        <>
          <path d="M15 37 L15 21 L18 13 L21 13 L21 21 L23 11 L26 11 L26 21 L28 13 L31 13 L31 22 L34 17 L36 19 L32 30 L31 37 Z" fill={`url(#${uid}-leather)`} stroke="#0f172a" strokeWidth="1.1" />
          <rect x="14.5" y="33" width="17" height="4.5" rx="1" fill="#3f3f46" stroke="#64748b" strokeWidth="0.8" />
          <path d="M18 14 L18 22 M24.5 12 L24.5 22" stroke="#e2e8f0" strokeWidth="0.85" opacity="0.55" />
        </>
      )}
      {tier === 2 && (
        <>
          <path d="M15 38 L15 21 L18 12 L21 12 L21 20 L23 10 L26 10 L26 20 L28 12 L31 12 L31 22 L35 17 L37 19.5 L32 31 L31 38 Z" fill={`url(#${uid}-cloth)`} stroke="#0f172a" strokeWidth="1.1" />
          {/* Brass knuckle guard + wrist brace */}
          <rect x="15.5" y="20" width="16.5" height="4.2" rx="1.4" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="0.85" />
          <circle cx="18.5" cy="22.1" r="1" fill="#fef08a" />
          <circle cx="23.5" cy="22.1" r="1" fill={accent} />
          <circle cx="28.5" cy="22.1" r="1" fill="#fef08a" />
          <rect x="14.5" y="32.5" width="17" height="5" rx="1" fill={`url(#${uid}-brass)`} stroke="#451a03" strokeWidth="0.8" />
        </>
      )}
      {tier === 3 && (
        <>
          {/* Rune-etched clawed gauntlet */}
          <path d="M15 38 L14.5 22 L17 9 L20 18 L23 7 L26 18 L29 8.5 L31 19 L36 14 L34 29 L31 38 Z" fill={`url(#${uid}-dark)`} stroke={accent} strokeWidth="1" />
          <path d="M17 9 L19 16 M23 7 L24.5 16 M29 8.5 L29.5 16.5" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
          <polygon points="23.5,22 27.5,26.5 23.5,31 19.5,26.5" fill={accent} stroke={secondary} strokeWidth="0.85" />
          <rect x="14.5" y="33.5" width="17" height="4.5" fill={`url(#${uid}-brass)`} stroke={secondary} strokeWidth="0.7" />
        </>
      )}
      {eTier >= 1 && <circle cx="23.5" cy="26.5" r="2" fill={secondary} opacity="0.9" />}
    </g>
  );
}

function BootsArt({ uid, tier, eTier, accent, secondary }: GearCtx) {
  return (
    <g>
      {tier === 1 && (
        <>
          <path d="M15 11 L26 11 L26 27 L37 31 L38 37 L13 37 L15 26 Z" fill={`url(#${uid}-leather)`} stroke="#0f172a" strokeWidth="1.1" />
          <rect x="12.5" y="35.5" width="26" height="3" fill="#18181b" />
          <path d="M16 14 L25 14 M26 27 L36 31.5" stroke="#cbd5e1" strokeWidth="0.9" opacity="0.6" />
        </>
      )}
      {tier === 2 && (
        <>
          <path d="M14 10 L26 10 L26 26 L38 30.5 L38.5 37 L12.5 37 L14 25 Z" fill={`url(#${uid}-cloth)`} stroke="#0f172a" strokeWidth="1.1" />
          {/* Brass buckles & reinforced toe cap */}
          <rect x="14" y="15" width="12" height="2.8" fill={`url(#${uid}-brass)`} />
          <rect x="14" y="21" width="12" height="2.8" fill={`url(#${uid}-brass)`} />
          <path d="M31 28 L38 30.5 L38.5 36.5 L30.5 36.5 Z" fill={`url(#${uid}-steel)`} stroke="#0f172a" strokeWidth="0.8" />
          {/* Sole spikes */}
          <polygon points="15,37 17,40 19,37" fill="#94a3b8" />
          <polygon points="24,37 26,40 28,37" fill="#94a3b8" />
          <polygon points="33,37 35,40 37,37" fill="#94a3b8" />
        </>
      )}
      {tier === 3 && (
        <>
          {/* Cloud-strider boots with brass/light ankle wings */}
          <path d="M15 10 L26 10 L26 26 L38.5 30 L39 37 L13 37 L15 25 Z" fill={`url(#${uid}-dark)`} stroke={accent} strokeWidth="1" />
          {/* Ankle wing flaring backward */}
          <path d="M15 19 L6 12 L9 18 L5 18 L11 23 L15 24 Z" fill={accent} stroke={secondary} strokeWidth="0.75" />
          <path d="M15 14 L26 14 M27 26.5 L37.5 30.5" stroke="#ffffff" strokeWidth="1.15" />
          <rect x="13" y="35.5" width="26.5" height="2.8" fill={`url(#${uid}-brass)`} />
        </>
      )}
      {eTier >= 1 && <path d="M19 18 L23 18 M19 24 L23 24" stroke={secondary} strokeWidth="1.2" strokeLinecap="round" />}
    </g>
  );
}

function RingArt({ uid, tier, eTier, accent, secondary }: GearCtx) {
  return (
    <g>
      {tier === 1 && (
        <>
          <circle cx="24" cy="26" r="11.5" fill="none" stroke={`url(#${uid}-steel)`} strokeWidth="4.4" />
          <circle cx="24" cy="26" r="11.5" fill="none" stroke="#0f172a" strokeWidth="0.8" />
          <path d="M16 19 A11 11 0 0 1 31 18.5" fill="none" stroke="#ffffff" strokeWidth="1.15" strokeLinecap="round" />
        </>
      )}
      {tier === 2 && (
        <>
          <circle cx="24" cy="27" r="11.2" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="4.6" />
          <circle cx="24" cy="27" r="13.5" fill="none" stroke="#451a03" strokeWidth="0.7" />
          {/* Inset gemstone bezel */}
          <polygon points="24,10 29.5,15.5 24,21 18.5,15.5" fill={accent} stroke="#fef08a" strokeWidth="1.1" />
          <polygon points="24,12 26.8,15 24,17.5 21.2,15" fill="#ffffff" opacity="0.65" />
        </>
      )}
      {tier === 3 && (
        <>
          {/* Ancient Sealed Eye Ring with outer radiant ring */}
          <circle cx="24" cy="15.5" r="8.5" fill="none" stroke={accent} strokeWidth="1.1" strokeDasharray="2.5 2" opacity="0.85" />
          <circle cx="24" cy="28" r="11.2" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="4.8" />
          <path d="M15 21 Q24 17 33 21" fill="none" stroke={secondary} strokeWidth="1.2" />
          {/* Mystic eye */}
          <path d="M15.5 15.5 Q24 9.5 32.5 15.5 Q24 21.5 15.5 15.5 Z" fill="#0f172a" stroke={secondary} strokeWidth="1.15" />
          <circle cx="24" cy="15.5" r="3.2" fill={accent} />
          <ellipse cx="24" cy="15.5" rx="1.1" ry="2.4" fill="#ffffff" />
        </>
      )}
      {eTier >= 1 && <circle cx="24" cy="15.5" r="1.4" fill="#ffffff" opacity="0.9" />}
    </g>
  );
}

export function GearIcon({
  slot,
  rarity = 2,
  enhance = 0,
  size = 44,
  className = '',
}: GearIconProps) {
  const uid = useId().replace(/:/g, '');
  const cfg = getRarityConfig(rarity);
  const eTier = getEnhanceVisualTier(enhance);
  const secondary = cfg.secondaryColor ?? '#fef08a';

  const ctx: GearCtx = {
    uid,
    tier: cfg.silhouetteTier,
    eTier,
    accent: cfg.color,
    secondary,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="50%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#c49b5f" />
          <stop offset="100%" stopColor="#6b4a1e" />
        </linearGradient>
        <linearGradient id={`${uid}-leather`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#785a46" />
          <stop offset="55%" stopColor="#4c382c" />
          <stop offset="100%" stopColor="#261c17" />
        </linearGradient>
        <linearGradient id={`${uid}-cloth`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="55%" stopColor="#263042" />
          <stop offset="100%" stopColor="#121824" />
        </linearGradient>
        <linearGradient id={`${uid}-dark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="50%" stopColor="#191f2e" />
          <stop offset="100%" stopColor="#090c14" />
        </linearGradient>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={cfg.color} stopOpacity="0.62" />
          <stop offset="65%" stopColor={secondary} stopOpacity="0.2" />
          <stop offset="100%" stopColor={cfg.color} stopOpacity="0" />
        </radialGradient>
      </defs>

      <EnhanceFrame uid={uid} eTier={eTier} accent={cfg.color} secondary={secondary} />

      {slot === 'helmet' && <HelmetArt {...ctx} />}
      {slot === 'armor' && <ArmorArt {...ctx} />}
      {slot === 'gloves' && <GlovesArt {...ctx} />}
      {slot === 'boots' && <BootsArt {...ctx} />}
      {slot === 'ring' && <RingArt {...ctx} />}
    </svg>
  );
}
