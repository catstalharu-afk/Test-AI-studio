import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampEnhanceForRarity,
  getEnhanceTierLabel,
  getEnhanceVisualTier,
  getRarityConfig,
  RARITY_CONFIG,
  RARITY_TIERS,
} from './rarities';
import { createInitialPlayer } from '../engine/physics';
import { TEST_MAP } from '../data/testMap';

test('9-tier RARITY_CONFIG matches exact colors, silhouette tiers, maxEnhance, sealed & animatedBorder flags', () => {
  assert.deepEqual(RARITY_TIERS, [1, 2, 3, 4, 5, 6, 7, 8, 9]);

  // Tier 1..4 -> silhouetteTier 1, not sealed
  for (const t of [1, 2, 3, 4] as const) {
    assert.equal(RARITY_CONFIG[t].silhouetteTier, 1);
    assert.equal(RARITY_CONFIG[t].isSealed, false);
  }
  // Tier 5..6 -> silhouetteTier 2, not sealed
  for (const t of [5, 6] as const) {
    assert.equal(RARITY_CONFIG[t].silhouetteTier, 2);
    assert.equal(RARITY_CONFIG[t].isSealed, false);
  }
  // Tier 7..9 -> silhouetteTier 3, Sealed Artifacts
  for (const t of [7, 8, 9] as const) {
    assert.equal(RARITY_CONFIG[t].silhouetteTier, 3);
    assert.equal(RARITY_CONFIG[t].isSealed, true);
  }

  assert.equal(RARITY_CONFIG[1].color, '#71717A');
  assert.equal(RARITY_CONFIG[1].maxEnhance, 2);
  assert.equal(RARITY_CONFIG[2].color, '#E4E4E7');
  assert.equal(RARITY_CONFIG[2].maxEnhance, 4);
  assert.equal(RARITY_CONFIG[3].color, '#22C55E');
  assert.equal(RARITY_CONFIG[4].color, '#06B6D4');
  assert.equal(RARITY_CONFIG[5].color, '#3B82F6');
  assert.equal(RARITY_CONFIG[6].color, '#A855F7');
  assert.equal(RARITY_CONFIG[7].color, '#F59E0B');
  assert.equal(RARITY_CONFIG[8].color, '#EF4444');
  assert.equal(RARITY_CONFIG[9].color, '#F472B6');
  assert.equal(RARITY_CONFIG[9].secondaryColor, '#FDE68A');
  assert.equal(RARITY_CONFIG[9].maxEnhance, 15);
  assert.equal(RARITY_CONFIG[9].animatedBorder, true);
});

test('getEnhanceVisualTier maps +0..+4 -> 0, +5..+7 -> 1, +8..+10 -> 2, +11..+15 -> 3 (Awakened)', () => {
  assert.equal(getEnhanceVisualTier(0), 0);
  assert.equal(getEnhanceVisualTier(4), 0);
  assert.equal(getEnhanceVisualTier(5), 1);
  assert.equal(getEnhanceVisualTier(7), 1);
  assert.equal(getEnhanceVisualTier(8), 2);
  assert.equal(getEnhanceVisualTier(10), 2);
  assert.equal(getEnhanceVisualTier(11), 3);
  assert.equal(getEnhanceVisualTier(15), 3);

  assert.equal(getEnhanceTierLabel(0), 'Chuẩn');
  assert.equal(getEnhanceTierLabel(6), 'Phù Văn');
  assert.equal(getEnhanceTierLabel(9), 'Hào Quang');
  assert.equal(getEnhanceTierLabel(13), 'Thức Tỉnh');

  assert.equal(clampEnhanceForRarity(1, 10), 2);
  assert.equal(clampEnhanceForRarity(9, 15), 15);
  assert.equal(getRarityConfig(9).name, 'Thái Cổ');
});

test('Initial player defaults to weaponRarity 2 (Thường) and weaponEnhance 0 with unchanged 34x60 hitbox', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  assert.equal(player.weaponRarity, 2);
  assert.equal(player.weaponEnhance, 0);
  assert.equal(player.width, 34);
  assert.equal(player.height, 60);
});
