export type RarityTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type SilhouetteTier = 1 | 2 | 3;
export type EnhanceVisualTier = 0 | 1 | 2 | 3;

export interface RarityConfig {
  tier: RarityTier;
  name: string;
  shortLabel: string;
  color: string;
  secondaryColor?: string;
  bgColor: string;
  borderColor: string;
  glowColor: string;
  silhouetteTier: SilhouetteTier;
  maxEnhance: number;
  isSealed: boolean;
  animatedBorder?: boolean;
}

export const RARITY_TIERS: RarityTier[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const RARITY_CONFIG: Record<RarityTier, RarityConfig> = {
  1: {
    tier: 1,
    name: 'Phế Phẩm',
    shortLabel: 'B1',
    color: '#71717A',
    bgColor: '#1F2024',
    borderColor: '#52525B',
    glowColor: 'rgba(113, 113, 122, 0.35)',
    silhouetteTier: 1,
    maxEnhance: 2,
    isSealed: false,
  },
  2: {
    tier: 2,
    name: 'Thường',
    shortLabel: 'B2',
    color: '#E4E4E7',
    bgColor: '#24262C',
    borderColor: '#A1A1AA',
    glowColor: 'rgba(228, 228, 231, 0.35)',
    silhouetteTier: 1,
    maxEnhance: 4,
    isSealed: false,
  },
  3: {
    tier: 3,
    name: 'Tốt',
    shortLabel: 'B3',
    color: '#22C55E',
    bgColor: '#12261C',
    borderColor: '#16A34A',
    glowColor: 'rgba(34, 197, 94, 0.42)',
    silhouetteTier: 1,
    maxEnhance: 6,
    isSealed: false,
  },
  4: {
    tier: 4,
    name: 'Tinh Xảo',
    shortLabel: 'B4',
    color: '#06B6D4',
    bgColor: '#0E242B',
    borderColor: '#0891B2',
    glowColor: 'rgba(6, 182, 212, 0.46)',
    silhouetteTier: 1,
    maxEnhance: 7,
    isSealed: false,
  },
  5: {
    tier: 5,
    name: 'Hiếm',
    shortLabel: 'B5',
    color: '#3B82F6',
    bgColor: '#111E33',
    borderColor: '#2563EB',
    glowColor: 'rgba(59, 130, 246, 0.5)',
    silhouetteTier: 2,
    maxEnhance: 9,
    isSealed: false,
  },
  6: {
    tier: 6,
    name: 'Sử Thi',
    shortLabel: 'B6',
    color: '#A855F7',
    bgColor: '#221333',
    borderColor: '#9333EA',
    glowColor: 'rgba(168, 85, 247, 0.55)',
    silhouetteTier: 2,
    maxEnhance: 10,
    isSealed: false,
  },
  7: {
    tier: 7,
    name: 'Huyền Thoại',
    shortLabel: 'B7',
    color: '#F59E0B',
    bgColor: '#2E1E0B',
    borderColor: '#D97706',
    glowColor: 'rgba(245, 158, 11, 0.58)',
    silhouetteTier: 3,
    maxEnhance: 12,
    isSealed: true,
  },
  8: {
    tier: 8,
    name: 'Thần Thoại',
    shortLabel: 'B8',
    color: '#EF4444',
    bgColor: '#301114',
    borderColor: '#DC2626',
    glowColor: 'rgba(239, 68, 68, 0.62)',
    silhouetteTier: 3,
    maxEnhance: 14,
    isSealed: true,
  },
  9: {
    tier: 9,
    name: 'Thái Cổ',
    shortLabel: 'B9',
    color: '#F472B6',
    secondaryColor: '#FDE68A',
    bgColor: '#2D1229',
    borderColor: '#F472B6',
    glowColor: 'rgba(244, 114, 182, 0.68)',
    silhouetteTier: 3,
    maxEnhance: 15,
    isSealed: true,
    animatedBorder: true,
  },
};

export function getRarityConfig(rarity: RarityTier): RarityConfig {
  return RARITY_CONFIG[rarity] ?? RARITY_CONFIG[2];
}

export function getEnhanceVisualTier(enhance: number): EnhanceVisualTier {
  if (enhance >= 11) return 3;
  if (enhance >= 8) return 2;
  if (enhance >= 5) return 1;
  return 0;
}

export function getEnhanceTierLabel(enhance: number): string {
  const tier = getEnhanceVisualTier(enhance);
  if (tier === 3) return 'Thức Tỉnh';
  if (tier === 2) return 'Hào Quang';
  if (tier === 1) return 'Phù Văn';
  return 'Chuẩn';
}

export function clampEnhanceForRarity(rarity: RarityTier, enhance: number): number {
  const max = getRarityConfig(rarity).maxEnhance;
  return Math.max(0, Math.min(max, Math.round(enhance)));
}
