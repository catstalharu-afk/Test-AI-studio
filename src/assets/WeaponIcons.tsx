import { useId } from 'react';
import {
  EnhanceVisualTier,
  getEnhanceVisualTier,
  getRarityConfig,
  RarityTier,
} from '../config/rarities';
import { getWeaponSvgDataUrl } from '../engine/weaponSpriteCache';
import { WeaponType } from '../types/combat';

export interface WeaponIconProps {
  type: WeaponType;
  rarity?: RarityTier;
  enhance?: number;
  size?: number;
  className?: string;
}

interface BackdropProps {
  uid: string;
  eTier: EnhanceVisualTier;
  accent: string;
  secondary: string;
}

function EnhanceBackdrop({ uid, eTier, accent, secondary }: BackdropProps) {
  return (
    <>
      {eTier >= 2 && (
        <circle cx="24" cy="24" r="19" fill={`url(#${uid}-aura)`} opacity={eTier === 3 ? 0.65 : 0.48} />
      )}
      {eTier === 3 && (
        <g className="ash-spin-slow">
          <circle cx="24" cy="24" r="18.5" fill="none" stroke={accent} strokeWidth="0.95" strokeDasharray="3 2.5" opacity="0.88" />
          <circle cx="24" cy="24" r="14.5" fill="none" stroke={secondary} strokeWidth="0.7" strokeDasharray="1.5 3.5" opacity="0.78" />
          <polygon points="24,5 25.4,8.2 22.6,8.2" fill={secondary} opacity="0.85" />
          <polygon points="24,43 25.4,39.8 22.6,39.8" fill={secondary} opacity="0.85" />
          <polygon points="5,24 8.2,25.4 8.2,22.6" fill={accent} opacity="0.85" />
          <polygon points="43,24 39.8,25.4 39.8,22.6" fill={accent} opacity="0.85" />
        </g>
      )}
      {eTier >= 2 && (
        <g fill={secondary} opacity="0.92">
          <circle cx="10" cy="14" r="1.15" />
          <circle cx="38" cy="19" r="1.05" />
          <circle cx="15" cy="37" r="1.0" />
          <circle cx="33" cy="35" r="1.2" fill={accent} />
          <circle cx="21" cy="9" r="0.95" fill="#ffffff" />
        </g>
      )}
    </>
  );
}

function TipGlint({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g>
      <path
        d={`M${x - 5} ${y} L${x - 1} ${y - 1} L${x} ${y - 6} L${x + 1} ${y - 1} L${x + 5} ${y} L${x + 1} ${y + 1} L${x} ${y + 6} L${x - 1} ${y + 1} Z`}
        fill="#ffffff"
        opacity="0.95"
      />
      <circle cx={x} cy={y} r="2.2" fill={color} opacity="0.7" />
    </g>
  );
}

const SINGLE_LAYOUT: Record<Exclude<WeaponType, 'dualblades'>, { w: number; h: number; tipX: number; tipY: number }> = {
  katana: { w: 53, h: 22.7, tipX: 40.5, tipY: 7.5 },
  greatsword: { w: 54, h: 23.1, tipX: 41, tipY: 7.2 },
  spear: { w: 56, h: 24, tipX: 41.5, tipY: 6.8 },
};

export function WeaponIcon({
  type,
  rarity = 2,
  enhance = 0,
  size = 44,
  className = '',
}: WeaponIconProps) {
  const uid = useId().replace(/:/g, '');
  const cfg = getRarityConfig(rarity);
  const eTier = getEnhanceVisualTier(enhance);
  const secondary = cfg.secondaryColor ?? '#fef08a';
  const weaponHref = getWeaponSvgDataUrl(type, rarity, eTier);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={cfg.color} stopOpacity="0.65" />
          <stop offset="65%" stopColor={secondary} stopOpacity="0.22" />
          <stop offset="100%" stopColor={cfg.color} stopOpacity="0" />
        </radialGradient>
      </defs>

      <EnhanceBackdrop uid={uid} eTier={eTier} accent={cfg.color} secondary={secondary} />

      {type === 'dualblades' ? (
        <g>
          {cfg.silhouetteTier === 3 && (
            <path
              d="M11 36 Q24 44.5 37 36"
              fill="none"
              stroke={secondary}
              strokeWidth="1.4"
              strokeDasharray="2.3 1.7"
            />
          )}
          <g transform="translate(24 24) rotate(-42) translate(-24 -24)">
            <image href={weaponHref} x={-0.5} y={13.5} width={49} height={21} preserveAspectRatio="xMidYMid meet" />
          </g>
          <g transform="translate(24 24) scale(-1 1) rotate(-42) translate(-24 -24)">
            <image href={weaponHref} x={-0.5} y={13.5} width={49} height={21} preserveAspectRatio="xMidYMid meet" />
          </g>
          {eTier === 3 && (
            <>
              <TipGlint x={39.5} y={9.5} color={cfg.color} />
              <TipGlint x={8.5} y={9.5} color={secondary} />
            </>
          )}
        </g>
      ) : (
        <g>
          <g transform="rotate(-45 24 24)">
            <image
              href={weaponHref}
              x={24 - SINGLE_LAYOUT[type].w / 2}
              y={24 - SINGLE_LAYOUT[type].h / 2}
              width={SINGLE_LAYOUT[type].w}
              height={SINGLE_LAYOUT[type].h}
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
          {eTier === 3 && (
            <TipGlint x={SINGLE_LAYOUT[type].tipX} y={SINGLE_LAYOUT[type].tipY} color={cfg.color} />
          )}
        </g>
      )}
    </svg>
  );
}
