import {
  EnhanceVisualTier,
  getRarityConfig,
  RarityTier,
  SilhouetteTier,
} from '../config/rarities';
import { WeaponType } from '../types/combat';

interface SvgBuildCtx {
  uid: string;
  tier: SilhouetteTier;
  eTier: EnhanceVisualTier;
  accent: string;
  secondary: string;
}

function buildDefs(c: SvgBuildCtx): string {
  const { uid, accent, secondary } = c;
  return `<defs>
<linearGradient id="${uid}_steel" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#f8fafc"/>
  <stop offset="45%" stop-color="#94a3b8"/>
  <stop offset="100%" stop-color="#334155"/>
</linearGradient>
<linearGradient id="${uid}_dark" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0%" stop-color="#475569"/>
  <stop offset="52%" stop-color="#1e293b"/>
  <stop offset="100%" stop-color="#090e1a"/>
</linearGradient>
<linearGradient id="${uid}_brass" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#fef08a"/>
  <stop offset="48%" stop-color="#c49b5f"/>
  <stop offset="100%" stop-color="#6b4a1e"/>
</linearGradient>
<linearGradient id="${uid}_wood" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0%" stop-color="#a67c52"/>
  <stop offset="55%" stop-color="#6e4b2b"/>
  <stop offset="100%" stop-color="#3b2414"/>
</linearGradient>
<linearGradient id="${uid}_energy" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="${accent}" stop-opacity="0.92"/>
  <stop offset="65%" stop-color="${secondary}" stop-opacity="0.96"/>
  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.98"/>
</linearGradient>
</defs>`;
}

function buildKatanaBody(c: SvgBuildCtx): string {
  const { uid, tier, eTier, accent, secondary } = c;
  const parts: string[] = [];

  if (eTier >= 1) {
    const glowPath = tier === 1 ? 'M29 24 L106 22' : 'M29 24 Q68 20 108 16';
    parts.push(
      `<path d="${glowPath}" fill="none" stroke="${accent}" stroke-width="${eTier === 3 ? 11 : 7}" stroke-linecap="round" opacity="${eTier === 3 ? 0.48 : 0.34}"/>`
    );
  }
  if (eTier === 3) {
    parts.push(
      `<path d="M31 23 Q70 19 110 14.5" fill="none" stroke="url(#${uid}_energy)" stroke-width="4.2" stroke-linecap="round" opacity="0.62"/>`
    );
  }

  // Hilt anchored at grip (22, 24)
  parts.push(
    `<rect x="5" y="21.2" width="21" height="5.6" rx="1.6" fill="${tier === 3 ? '#24141c' : '#261e1c'}" stroke="#090d16" stroke-width="1"/>`,
    `<path d="M9 21.5 L12 26.5 M14 21.5 L17 26.5 M19 21.5 L22 26.5" stroke="${tier === 1 ? '#645348' : '#d4a65e'}" stroke-width="1.35"/>`,
    `<circle cx="5.2" cy="24" r="2.7" fill="${tier === 1 ? '#78716c' : `url(#${uid}_brass)`}" stroke="#090d16" stroke-width="0.9"/>`
  );

  if (tier === 1) {
    parts.push(
      `<path d="M29 21 L100 20.5 L107 22.5 L99 26.5 L29 26.8 Z" fill="url(#${uid}_steel)" stroke="#0b1120" stroke-width="1.1"/>`,
      `<path d="M30 22.2 L105.5 22.4" stroke="#ffffff" stroke-width="1.45" stroke-linecap="round"/>`,
      `<path d="M32 25 L94 24.8" stroke="#334155" stroke-width="1.15" opacity="0.8"/>`,
      `<rect x="25.5" y="16.5" width="4.2" height="15" rx="1.2" fill="url(#${uid}_brass)" stroke="#271c10" stroke-width="0.9"/>`
    );
  } else if (tier === 2) {
    parts.push(
      `<path d="M29 21.2 Q68 18.8 108 15.2 Q103 22 95 24.8 Q65 26.8 29 27.2 Z" fill="url(#${uid}_steel)" stroke="#090e1a" stroke-width="1.15"/>`,
      `<path d="M31 22.3 Q68 19.8 106.5 16.4" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`,
      `<path d="M34 25 Q66 23.6 93 21.2" fill="none" stroke="#1e293b" stroke-width="1.4"/>`,
      // Brass clockwork gear tsuba + inset gem
      `<circle cx="27.8" cy="24" r="6.8" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.1"/>`,
      `<path d="M27.8 15.6 L27.8 32.4 M19.8 24 L35.8 24 M22 18.2 L33.6 29.8 M22 29.8 L33.6 18.2" stroke="#78350f" stroke-width="1.2" opacity="0.7"/>`,
      `<circle cx="27.8" cy="24" r="2.7" fill="${accent}" stroke="#fef3c7" stroke-width="0.9"/>`
    );
  } else {
    // Tier 3: Fractured sealed blade + floating core shards + cinnabar talisman
    parts.push(
      `<path d="M25 27.5 Q18 34 11 41.5 L16 43.2 Q22 36.5 28.5 29 Z" fill="#dc2626" stroke="#fde68a" stroke-width="0.85"/>`,
      `<path d="M24 31 L16 39.5" stroke="#fef08a" stroke-width="1.05" stroke-dasharray="2.5 1.8"/>`,
      `<path d="M29 20.5 Q69 17.5 109.5 13.8 Q104.5 21.8 95 25.2 Q65 27.5 29 27.8 Z" fill="url(#${uid}_dark)" stroke="${accent}" stroke-width="1.15"/>`,
      `<path d="M32 23.8 Q69 20.8 106.5 15.8" fill="none" stroke="${accent}" stroke-width="3.2" stroke-linecap="round"/>`,
      `<path d="M33 23.2 Q70 20.2 107.8 15.3" fill="none" stroke="#ffffff" stroke-width="1.35" stroke-linecap="round"/>`,
      // Floating fractured luminous core shards
      `<polygon points="50,15 58,10.5 55,16.5" fill="${secondary}" stroke="#ffffff" stroke-width="0.6"/>`,
      `<polygon points="71,12.5 80,8.2 76.5,14.5" fill="${accent}" stroke="${secondary}" stroke-width="0.65"/>`,
      `<polygon points="89,10.8 97,7.2 94.5,12.8" fill="#ffffff" opacity="0.92"/>`,
      // Ornate crossed brass seal guard
      `<path d="M25 14.5 L30.5 14.5 L32 24 L30.5 33.5 L25 33.5 L26.5 24 Z" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1"/>`,
      `<circle cx="28" cy="24" r="3" fill="${secondary}" stroke="#7c2d12" stroke-width="0.95"/>`,
      `<circle cx="28" cy="24" r="1.2" fill="#ffffff"/>`
    );
  }

  if (eTier >= 1) {
    parts.push(
      `<g fill="${secondary}">`,
      `<circle cx="46" cy="22.6" r="1.5"/>`,
      `<circle cx="64" cy="21.1" r="1.5"/>`,
      `<circle cx="82" cy="19.2" r="1.45"/>`,
      `</g>`
    );
  }

  return parts.join('\n');
}

function buildGreatswordBody(c: SvgBuildCtx): string {
  const { uid, tier, eTier, accent, secondary } = c;
  const parts: string[] = [];

  if (eTier >= 1) {
    parts.push(
      `<polygon points="31,11 94,12 110,24 94,36 31,37" fill="${accent}" opacity="${eTier === 3 ? 0.42 : 0.28}"/>`
    );
  }
  if (eTier === 3) {
    parts.push(
      `<polygon points="33,13 98,14 111.5,24 98,34 33,35" fill="url(#${uid}_energy)" opacity="0.46"/>`
    );
  }

  // Heavy two-handed grip anchored at (22, 24)
  parts.push(
    `<rect x="5" y="20.4" width="22" height="7.2" rx="2" fill="${tier === 3 ? '#24141c' : '#29221d'}" stroke="#090d16" stroke-width="1.1"/>`,
    `<path d="M10 20.6 L10 27.4 M15 20.6 L15 27.4 M20 20.6 L20 27.4" stroke="${tier === 1 ? '#64748b' : '#d4a65e'}" stroke-width="1.5"/>`,
    `<circle cx="5.4" cy="24" r="4" fill="${tier === 1 ? '#94a3b8' : `url(#${uid}_brass)`}" stroke="#090d16" stroke-width="1.1"/>`
  );

  if (tier === 1) {
    // Broad heavy monolith greatsword
    parts.push(
      `<polygon points="31,13 92,14 108,24 92,34 31,35" fill="url(#${uid}_steel)" stroke="#090e1a" stroke-width="1.35"/>`,
      `<polygon points="32,14 91.5,15 106,24 32,24" fill="#e2e8f0" opacity="0.45"/>`,
      `<path d="M33 15 L91.5 16 L106.5 24" fill="none" stroke="#ffffff" stroke-width="1.75"/>`,
      `<path d="M35 24 L94 24" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>`,
      `<rect x="26" y="9" width="6.2" height="30" rx="1.6" fill="#64748b" stroke="#0f172a" stroke-width="1.15"/>`,
      `<rect x="27.2" y="10.5" width="2" height="27" fill="#cbd5e1" opacity="0.65"/>`
    );
  } else if (tier === 2) {
    // Engraved central rune fuller + iron chains wrapped around blade base
    parts.push(
      `<polygon points="31,12 93,13 109,24 93,35 31,36" fill="url(#${uid}_steel)" stroke="#090e1a" stroke-width="1.35"/>`,
      `<polygon points="32,13 92,14 107.5,24 32,24" fill="#f8fafc" opacity="0.32"/>`,
      `<path d="M33 14 L92.5 15 L107.5 24" fill="none" stroke="#ffffff" stroke-width="1.8"/>`,
      `<path d="M36 24 L95 24" stroke="${accent}" stroke-width="3.6" stroke-linecap="round"/>`,
      `<path d="M38 24 L94 24" stroke="${secondary}" stroke-width="1.3" stroke-linecap="round"/>`,
      // Heavy iron chains wrapped across blade base
      `<g stroke="#0f172a" stroke-width="3.4" stroke-linecap="round">`,
      `<path d="M37 12.5 L45 35.5 M47 12.5 L55 35.5 M57 12.8 L65 35.2"/>`,
      `</g>`,
      `<g stroke="#cbd5e1" stroke-width="1.9" stroke-dasharray="3.2 1.8" stroke-linecap="round">`,
      `<path d="M37 12.5 L45 35.5 M47 12.5 L55 35.5 M57 12.8 L65 35.2"/>`,
      `</g>`,
      // Ornate brass crossguard + diamond gem
      `<polygon points="25.5,7.5 32.5,9.5 33.5,24 32.5,38.5 25.5,40.5 27.5,24" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.15"/>`,
      `<polygon points="29.5,19.5 34,24 29.5,28.5 25,24" fill="${accent}" stroke="#fef3c7" stroke-width="0.9"/>`
    );
  } else {
    // Tier 3: Colossal serrated fractured blade + bronze chime bell + 2 glowing cinnabar talismans
    parts.push(
      // 2 flowing glowing cinnabar talismans hanging under crossguard
      `<path d="M27 36 L22 46.5 L26.5 47 L31 36.8 Z" fill="#b91c1c" stroke="#fde68a" stroke-width="0.8"/>`,
      `<path d="M32 35 L38 46.5 L42.5 45.5 L36 34.5 Z" fill="#dc2626" stroke="#fde68a" stroke-width="0.85"/>`,
      `<path d="M34.5 37 L39.5 44.5" stroke="#fef08a" stroke-width="0.95"/>`,
      // Massive serrated fractured dark monolith blade
      `<polygon points="31,11 48,12 52,7.5 64,12.5 70,8.5 84,13 94,11 110,24 94,37 80,35 72,39.5 60,35.5 52,39 44,35 31,37" fill="url(#${uid}_dark)" stroke="${accent}" stroke-width="1.35"/>`,
      `<path d="M35 24 L105 24" stroke="${accent}" stroke-width="5.2" stroke-linecap="round"/>`,
      `<path d="M36 24 L106.5 24" stroke="${secondary}" stroke-width="2.2" stroke-linecap="round"/>`,
      `<path d="M39 24 L104 24" stroke="#ffffff" stroke-width="1" stroke-linecap="round"/>`,
      `<path d="M33 13 L48 13.5 L52 9.5 L64 14 L70 10.5 L93 13 L108.5 24" fill="none" stroke="#ffffff" stroke-width="1.35" opacity="0.92"/>`,
      // Ornate winged brass crossguard + hanging bronze chime bell
      `<polygon points="24.5,6.5 33.5,9.5 34.5,24 33.5,38.5 24.5,41.5 27.5,24" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.2"/>`,
      `<circle cx="29.8" cy="24" r="3.4" fill="${secondary}" stroke="#7c2d12" stroke-width="1"/>`,
      `<circle cx="35.5" cy="36.2" r="3.4" fill="url(#${uid}_brass)" stroke="#fef08a" stroke-width="0.9"/>`,
      `<circle cx="35.5" cy="37.4" r="1" fill="#451a03"/>`
    );
  }

  if (eTier >= 1) {
    parts.push(
      `<g fill="${secondary}" stroke="#ffffff" stroke-width="0.4">`,
      `<circle cx="48" cy="24" r="2"/>`,
      `<circle cx="67" cy="24" r="2"/>`,
      `<circle cx="86" cy="24" r="1.9"/>`,
      `</g>`
    );
  }

  return parts.join('\n');
}

function buildDualBladeBody(c: SvgBuildCtx): string {
  const { uid, tier, eTier, accent, secondary } = c;
  const parts: string[] = [];

  if (eTier >= 1) {
    const glowPath = tier === 3 ? 'M30 27 Q68 25 106 11' : 'M29 24 Q68 21 106 16';
    parts.push(
      `<path d="${glowPath}" fill="none" stroke="${accent}" stroke-width="${eTier === 3 ? 12 : 7.5}" stroke-linecap="round" opacity="${eTier === 3 ? 0.48 : 0.34}"/>`
    );
  }
  if (eTier === 3) {
    parts.push(
      `<path d="M32 25 Q70 22 109.5 11.5" fill="none" stroke="url(#${uid}_energy)" stroke-width="4.8" stroke-linecap="round" opacity="0.58"/>`
    );
  }

  // Compact dagger grip anchored strictly at (22, 24)
  parts.push(
    `<rect x="7" y="21" width="19" height="6" rx="1.8" fill="${tier === 1 ? '#2c221d' : `url(#${uid}_brass)`}" stroke="#090d16" stroke-width="1.05"/>`,
    `<path d="M11 21.3 L14 26.7 M16.5 21.3 L19.5 26.7" stroke="#0f172a" stroke-width="1.3" opacity="0.75"/>`
  );

  if (tier === 1) {
    // Tier 1: Short sharp straight dagger
    parts.push(
      `<polygon points="29,18.5 92,19 107,23.5 90,29 29,29.5" fill="url(#${uid}_steel)" stroke="#0b1120" stroke-width="1.2"/>`,
      `<path d="M31 20.5 L105 23.5" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/>`,
      `<path d="M32 25 L88 25" stroke="#334155" stroke-width="1.35"/>`,
      `<polygon points="25.5,14.5 30.5,16 30.5,32 25.5,33.5" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1"/>`,
      `<circle cx="7" cy="24" r="2.8" fill="#94a3b8" stroke="#0f172a" stroke-width="0.9"/>`
    );
  } else if (tier === 2) {
    // Tier 2: Curved hooked Eastern assassin blade
    parts.push(
      `<path d="M29 19.5 Q64 17 107 13.5 Q99 24 84 26.5 L78 23.5 Q62 31 29 30.5 Z" fill="url(#${uid}_steel)" stroke="#090e1a" stroke-width="1.25"/>`,
      `<path d="M31 21 Q66 18.5 105 15" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>`,
      `<path d="M35 26 Q66 25 89 19.5" fill="none" stroke="${accent}" stroke-width="2.1" stroke-linecap="round"/>`,
      `<path d="M24 14 Q32 16 32 24 Q32 32 24 34 L27.5 24 Z" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.05"/>`,
      `<circle cx="7" cy="24" r="3.4" fill="${accent}" stroke="#fef3c7" stroke-width="0.95"/>`
    );
  } else {
    // Tier 3: Deeply curved mutated crescent blade + glowing occult eye at hilt
    parts.push(
      `<path d="M28 21.5 C52 22 79 18 109 8.5 C98 25 76 37.5 32 35.5 L28 28.5 Z" fill="url(#${uid}_dark)" stroke="${accent}" stroke-width="1.35"/>`,
      `<path d="M33 24 C56 23.5 81 19 107.5 10.5" fill="none" stroke="${accent}" stroke-width="3.2" stroke-linecap="round"/>`,
      `<path d="M34 22.8 C57 22.2 82 17.8 107.8 9.8" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>`,
      `<path d="M40 31.5 C64 31.5 84 25.5 98 16.5" fill="none" stroke="${secondary}" stroke-width="1.45" opacity="0.92"/>`,
      // Glowing occult eye housed at hilt/guard
      `<circle cx="26.5" cy="24" r="6.4" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.15"/>`,
      `<ellipse cx="26.5" cy="24" rx="4.4" ry="2.7" fill="${accent}" stroke="#fef08a" stroke-width="0.7"/>`,
      `<ellipse cx="26.5" cy="24" rx="1.15" ry="2.4" fill="#090d16"/>`,
      `<circle cx="27.6" cy="23.2" r="0.9" fill="#ffffff"/>`,
      `<circle cx="7" cy="24" r="3.2" fill="${secondary}" stroke="#78350f" stroke-width="0.95"/>`
    );
  }

  if (eTier >= 1) {
    parts.push(
      `<g fill="${secondary}">`,
      `<circle cx="52" cy="23" r="1.75"/>`,
      `<circle cx="74" cy="20.5" r="1.75"/>`,
      `<circle cx="92" cy="16.2" r="1.5"/>`,
      `</g>`
    );
  }

  return parts.join('\n');
}

function buildSpearBody(c: SvgBuildCtx): string {
  const { uid, tier, eTier, accent, secondary } = c;
  const parts: string[] = [];

  if (eTier >= 1) {
    parts.push(
      `<polygon points="64,13 110,24 64,35" fill="${accent}" opacity="${eTier === 3 ? 0.45 : 0.32}"/>`
    );
  }
  if (eTier === 3) {
    parts.push(
      `<polygon points="67,15 111.8,24 67,33" fill="url(#${uid}_energy)" opacity="0.52"/>`
    );
  }

  // Long pole shaft anchored around grip (22, 24)
  parts.push(
    `<rect x="5" y="21.6" width="66" height="4.8" rx="1.6" fill="${tier === 1 ? `url(#${uid}_wood)` : `url(#${uid}_brass)`}" stroke="#090d16" stroke-width="1.05"/>`,
    `<line x1="7" y1="22.8" x2="69" y2="22.8" stroke="#fef3c7" stroke-width="1" opacity="0.62"/>`,
    // Grip wrap around x = 16..28
    `<rect x="16" y="20.8" width="12" height="6.4" rx="1.4" fill="#271f1d" stroke="#090d16" stroke-width="0.95"/>`,
    `<path d="M19 21 L21 27 M23 21 L25 27" stroke="#d4a65e" stroke-width="1.15"/>`,
    // Butt spike at left end
    `<polygon points="1,24 7,20.8 7,27.2" fill="${tier === 1 ? '#94a3b8' : `url(#${uid}_brass)`}" stroke="#090d16" stroke-width="0.9"/>`
  );

  if (tier === 1) {
    parts.push(
      `<rect x="65" y="19.6" width="6" height="8.8" rx="1.2" fill="#64748b" stroke="#0f172a" stroke-width="0.95"/>`,
      `<polygon points="69,17 109,24 69,31 74,24" fill="url(#${uid}_steel)" stroke="#090e1a" stroke-width="1.2"/>`,
      `<path d="M72 24 L107.5 24" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`
    );
  } else if (tier === 2) {
    // Brass steam cylinder + hanging bronze chime bell + flanged spearhead
    parts.push(
      `<path d="M62 29 L66 37.5" stroke="#dc2626" stroke-width="1.7"/>`,
      `<circle cx="67" cy="39.5" r="3.6" fill="url(#${uid}_brass)" stroke="#fef08a" stroke-width="0.9"/>`,
      `<rect x="52" y="17.8" width="18" height="12.4" rx="2.8" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.15"/>`,
      `<line x1="56" y1="18.2" x2="56" y2="29.8" stroke="#78350f" stroke-width="1.2"/>`,
      `<line x1="66" y1="18.2" x2="66" y2="29.8" stroke="#78350f" stroke-width="1.2"/>`,
      `<circle cx="61" cy="24" r="2.6" fill="${accent}" stroke="#fef3c7" stroke-width="0.8"/>`,
      `<polygon points="69,15.5 110,24 69,32.5 75,24" fill="url(#${uid}_steel)" stroke="#090e1a" stroke-width="1.2"/>`,
      `<path d="M71 24 L108.5 24" stroke="#ffffff" stroke-width="1.75" stroke-linecap="round"/>`,
      `<path d="M72 20 L95 23.2" stroke="${accent}" stroke-width="1.35" opacity="0.88"/>`
    );
  } else {
    // Tier 3: 3-prong mechanical trident lance + sharp angular energy wings + glowing steam core
    parts.push(
      // Sharp angular crystalline energy wings flaring on both sides of tip
      `<polygon points="66,18 76,5 91,9 79,15 86,18" fill="${accent}" stroke="${secondary}" stroke-width="1" opacity="0.92"/>`,
      `<polygon points="71,16.5 78,8.5 87,11.2 76.5,16" fill="#ffffff" opacity="0.65"/>`,
      `<polygon points="66,30 76,43 91,39 79,33 86,30" fill="${accent}" stroke="${secondary}" stroke-width="1" opacity="0.92"/>`,
      `<polygon points="71,31.5 78,39.5 87,36.8 76.5,32" fill="#ffffff" opacity="0.65"/>`,
      // Glowing pressurized brass core cylinder
      `<rect x="50" y="17.2" width="20" height="13.6" rx="3" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.2"/>`,
      `<circle cx="60" cy="24" r="3.9" fill="${accent}" stroke="#ffffff" stroke-width="1"/>`,
      `<circle cx="60" cy="24" r="1.7" fill="#ffffff"/>`,
      // 3-prong mechanical trident spearhead
      `<polygon points="69,17 91,14 78,20.5" fill="url(#${uid}_steel)" stroke="#090e1a" stroke-width="1"/>`,
      `<polygon points="69,31 91,34 78,27.5" fill="url(#${uid}_steel)" stroke="#090e1a" stroke-width="1"/>`,
      `<polygon points="69,18.2 110.5,24 69,29.8 75,24" fill="url(#${uid}_dark)" stroke="${accent}" stroke-width="1.15"/>`,
      `<path d="M72 24 L109 24" stroke="${secondary}" stroke-width="2.6" stroke-linecap="round"/>`,
      `<path d="M74 24 L109.5 24" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>`
    );
  }

  if (eTier >= 1) {
    parts.push(
      `<g fill="${secondary}">`,
      `<circle cx="34" cy="24" r="1.5"/>`,
      `<circle cx="43" cy="24" r="1.5"/>`,
      `<circle cx="82" cy="24" r="1.6"/>`,
      `</g>`
    );
  }

  return parts.join('\n');
}

export function buildWeaponSvgString(
  type: WeaponType,
  rarity: RarityTier,
  enhanceTier: EnhanceVisualTier
): string {
  const cfg = getRarityConfig(rarity);
  const ctx: SvgBuildCtx = {
    uid: `w_${type}_${rarity}_${enhanceTier}`,
    tier: cfg.silhouetteTier,
    eTier: enhanceTier,
    accent: cfg.color,
    secondary: cfg.secondaryColor ?? '#fef08a',
  };

  let body: string;
  if (type === 'katana') body = buildKatanaBody(ctx);
  else if (type === 'greatsword') body = buildGreatswordBody(ctx);
  else if (type === 'dualblades') body = buildDualBladeBody(ctx);
  else body = buildSpearBody(ctx);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 48">\n${buildDefs(ctx)}\n${body}\n</svg>`;
}
