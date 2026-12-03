import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWeaponSvgString } from '../assets/weaponSvgFactory';
import * as C from '../config/constants';
import { EnhanceVisualTier, RarityTier } from '../config/rarities';
import { WEAPON_ORDER, WEAPONS } from '../config/weapons';
import { TEST_MAP } from '../data/testMap';
import { CombatProjectile, SlashVfx, WeaponType } from '../types/combat';
import { CombatEvent, stepPlayerCombat } from './combat';
import { createInitialPlayer, stepPlayerPhysics } from './physics';
import { createInitialSkillProgress, tryCastSkillSlot } from './skillEngine';
import { getWeaponSvgDataUrl } from './weaponSpriteCache';

function simulateSpamAttack(weapon: WeaponType, dt: number, seconds: number): number {
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.x = 200;
  player.y = TEST_MAP.groundY - player.height;
  player.grounded = true;
  player.inSafeZone = false;
  player.weapon = weapon;

  const startX = player.x;
  const steps = Math.round(seconds / dt);
  const projectiles: CombatProjectile[] = [];
  const slashes: SlashVfx[] = [];
  const events: CombatEvent[] = [];

  for (let i = 0; i < steps; i++) {
    player.stamina = player.maxStamina; // Worst-case infinite stamina spam test
    stepPlayerCombat(player, [], projectiles, slashes, { moveX: 1, downHeld: false, attackBuffered: true }, dt, events);
    stepPlayerPhysics(
      player,
      { moveX: 1, jumpHeld: false, jumpReleased: false, jumpBuffered: false, dropThroughRequested: false, dashPressed: false },
      TEST_MAP,
      dt
    );
  }
  return player.x - startX;
}

test('Unified weapon SVG factory produces valid 112x48 SVGs with unique gradient IDs for all 4 weapons x 3 tiers x enhance tiers', () => {
  const sampleRarities: RarityTier[] = [1, 5, 9];
  const enhanceTiers: EnhanceVisualTier[] = [0, 1, 2, 3];
  const seenIds = new Set<string>();

  for (const weapon of WEAPON_ORDER) {
    for (const rarity of sampleRarities) {
      for (const eTier of enhanceTiers) {
        const svg = buildWeaponSvgString(weapon, rarity, eTier);
        assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 48">'));
        assert.ok(svg.endsWith('</svg>'));
        assert.equal(svg.includes('foreignObject'), false, 'SVG must never contain foreignObject');
        const idMatch = svg.match(/id="(w_[^"]+_steel)"/);
        assert.ok(idMatch, `Missing unique steel gradient ID for ${weapon} r=${rarity} e=${eTier}`);
        assert.equal(seenIds.has(idMatch[1]), false, `Duplicate gradient ID: ${idMatch[1]}`);
        seenIds.add(idMatch[1]);

        const dataUrl = getWeaponSvgDataUrl(weapon, rarity, eTier);
        assert.ok(dataUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
      }
    }
  }
});

test('Combo finisher enforces per-weapon comboRecoveryTimer lockout while Dash, Jump, and Skills remain usable', () => {
  const expectedLockouts: Record<WeaponType, number> = {
    dualblades: 0.22,
    katana: 0.26,
    spear: 0.30,
    greatsword: 0.36,
  };

  for (const weapon of WEAPON_ORDER) {
    const wDef = WEAPONS[weapon];
    assert.equal(wDef.comboEndLockout, expectedLockouts[weapon]);

    const player = createInitialPlayer(TEST_MAP.groundY);
    player.weapon = weapon;
    player.x = 700;
    player.grounded = true;
    player.inSafeZone = false;
    // Start directly on final combo step
    player.attack.comboStep = wDef.steps.length - 1;
    player.attack.comboResetTimer = 0.4;

    const events: CombatEvent[] = [];
    stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: true }, 0.016, events);
    assert.equal(player.attack.comboStep, wDef.steps.length);

    // Spam J during finisher -> must NOT restart step 1 before finisher completes + lockout
    for (let i = 0; i < 60; i++) {
      player.stamina = player.maxStamina;
      stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: true }, 0.016, events);
      if (!player.attack.active) break;
    }

    assert.equal(player.attack.active, false);
    assert.ok(
      Math.abs(player.attack.comboRecoveryTimer - expectedLockouts[weapon]) < 0.02,
      `${weapon} finisher must set comboRecoveryTimer = ${expectedLockouts[weapon]}, got ${player.attack.comboRecoveryTimer}`
    );

    // Pressing J immediately during lockout must be blocked
    stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: true }, 0.016, events);
    assert.equal(player.attack.active, false, `${weapon} must block ground attack during comboRecoveryTimer`);

    // Jump still works during comboRecoveryTimer
    const jumpPlayer = structuredClone(player);
    const jumpRes = stepPlayerPhysics(
      jumpPlayer,
      { moveX: 0, jumpHeld: true, jumpReleased: false, jumpBuffered: true, dropThroughRequested: false, dashPressed: false },
      TEST_MAP,
      0.016
    );
    assert.equal(jumpRes.jumped, true, 'Jump must remain usable during comboRecoveryTimer');

    // Dash still works during comboRecoveryTimer
    const dashPlayer = structuredClone(player);
    const dashRes = stepPlayerPhysics(
      dashPlayer,
      { moveX: 1, jumpHeld: false, jumpReleased: false, jumpBuffered: false, dropThroughRequested: false, dashPressed: true },
      TEST_MAP,
      0.016
    );
    assert.equal(dashRes.dashed, true, 'Dash must remain usable during comboRecoveryTimer');

    // Skill (slot 0) still works during comboRecoveryTimer
    const skillPlayer = structuredClone(player);
    const progress = createInitialSkillProgress();
    const castOk = tryCastSkillSlot(0, skillPlayer, [], progress, {}, [], TEST_MAP.groundY, []);
    assert.equal(castOk, true, 'Skills must remain usable during comboRecoveryTimer');
  }
});

test('72% animation gate blocks premature combo cutting before 72% progress', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.weapon = 'katana';
  player.x = 700;
  player.grounded = true;
  const events: CombatEvent[] = [];

  stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: true }, 0.016, events);
  assert.equal(player.attack.comboStep, 1);

  // Advance just into recovery (~55% progress, strictly < 72%)
  while (player.attack.phase !== 'recovery') {
    stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: false }, 0.01, events);
  }
  const earlyRatio = player.attack.elapsed / player.attack.totalDuration;
  assert.ok(earlyRatio < 0.72, `Expected early recovery ratio < 0.72, got ${earlyRatio}`);

  // Spamming J before 72% must NOT cut into step 2
  stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: true }, 0.01, events);
  assert.equal(player.attack.comboStep, 1, 'Must not cut animation before 72% elapsed');

  // Advance past 72% -> now chaining into step 2 succeeds
  while (player.attack.elapsed < player.attack.totalDuration * 0.72) {
    stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: false }, 0.01, events);
  }
  stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: true }, 0.01, events);
  assert.equal(player.attack.comboStep, 2, 'Chaining into step 2 must succeed at >= 72% elapsed');
});

test('Spamming J + holding D is strictly slower than normal running and FPS-independent (60Hz vs 165Hz)', () => {
  const normalRun2s = C.MOVE_SPEED * 2; // 640px

  for (const weapon of WEAPON_ORDER) {
    const dist60 = simulateSpamAttack(weapon, 1 / 60, 2.0);
    const dist165 = simulateSpamAttack(weapon, 1 / 165, 2.0);

    assert.ok(
      dist60 < normalRun2s * 0.65,
      `${weapon} spam-attack at 60Hz (${dist60.toFixed(1)}px) must be strictly slower than running (${normalRun2s}px)`
    );
    assert.ok(
      dist165 < normalRun2s * 0.65,
      `${weapon} spam-attack at 165Hz (${dist165.toFixed(1)}px) must be strictly slower than running (${normalRun2s}px)`
    );
    const driftRatio = Math.abs(dist165 - dist60) / Math.max(1, dist60);
    assert.ok(
      driftRatio < 0.12,
      `${weapon} 60Hz (${dist60.toFixed(1)}px) vs 165Hz (${dist165.toFixed(1)}px) must be FPS-independent (drift ${(driftRatio * 100).toFixed(1)}%)`
    );
  }
});

test('Opposite horizontal input cancels micro-lunge to 0', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.weapon = 'greatsword';
  player.facing = 1;
  player.grounded = true;
  const events: CombatEvent[] = [];

  // Start facing right with no horizontal input
  stepPlayerCombat(player, [], [], [], { moveX: 0, downHeld: false, attackBuffered: true }, 0.016, events);
  assert.equal(player.attack.facing, 1);

  // Hold LEFT (opposite to attack facing) while entering active swing phase
  while (player.attack.phase === 'windup') {
    stepPlayerCombat(player, [], [], [], { moveX: -1, downHeld: false, attackBuffered: false }, 0.02, events);
  }
  assert.equal(player.attack.phase, 'active');
  assert.equal(player.lungeVx, 0, 'Holding opposite horizontal direction must set lungeVx = 0');
});
