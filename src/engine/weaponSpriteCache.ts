import { EnhanceVisualTier, RarityTier } from '../config/rarities';
import { buildWeaponSvgString } from '../assets/weaponSvgFactory';
import { WeaponType } from '../types/combat';

const dataUrlCache = new Map<string, string>();
const spriteImageCache = new Map<string, HTMLImageElement>();

function makeKey(type: WeaponType, rarity: RarityTier, enhanceTier: EnhanceVisualTier): string {
  return `${type}_${rarity}_${enhanceTier}`;
}

export function getWeaponSvgDataUrl(
  type: WeaponType,
  rarity: RarityTier,
  enhanceTier: EnhanceVisualTier
): string {
  const key = makeKey(type, rarity, enhanceTier);
  let url = dataUrlCache.get(key);
  if (!url) {
    const svg = buildWeaponSvgString(type, rarity, enhanceTier);
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    dataUrlCache.set(key, url);
  }
  return url;
}

export function getWeaponSprite(
  type: WeaponType,
  rarity: RarityTier,
  enhanceTier: EnhanceVisualTier
): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;

  const key = makeKey(type, rarity, enhanceTier);
  let img = spriteImageCache.get(key);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = getWeaponSvgDataUrl(type, rarity, enhanceTier);
    spriteImageCache.set(key, img);
  }

  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function clearWeaponSpriteCache(): void {
  dataUrlCache.clear();
  spriteImageCache.clear();
}
