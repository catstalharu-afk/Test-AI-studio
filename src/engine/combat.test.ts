import assert from 'node:assert/strict';
import test from 'node:test';
import * as C from '../config/constants';
import { WEAPONS } from '../config/weapons';
import { createTestDummies, TEST_MAP } from '../data/testMap';
import { CombatProjectile, SlashVfx } from '../types/combat';
import { PlayerState, TestDummy } from '../types/core';
import {
  addPlayerCorruption,
  CombatEvent,
  getCorruptionPhase,
  stepDummyCombatAndStatuses,
  stepPlayerCombat,
  stepProjectiles,
} from './combat';
import { createInitialPlayer } from './physics';
import {
  applyAllFiveStatuses,
  applyStatus,
  getIncomingDamageMult,
  getIncomingStaggerMult,
  getStatusSpeedMult,
  getStatusStacks,
  tickStatuses,
} from './statusEngine';

function makePlayer(x = 800, y = TEST_MAP.groundY - C.PLAYER_HEIGHT): PlayerState {
  const p = createInitialPlayer(TEST_MAP.groundY);
  p.x = x;
  p.y = y;
  p.grounded = true;
  p.inSafeZone = false;
  return p;
}

function makeDummy(x = 860, y = TEST_MAP.groundY - 58): TestDummy {
  const d = createTestDummies()[0];
  d.x = x;
  d.y = y;
  d.hp = 400;
  d.maxHp = 400;
  d.stagger = 200;
  d.maxStagger = 200;
  d.statuses = [];
  return d;
}

function advanceSwingToHit(
  player: PlayerState,
  dummies: TestDummy[],
  projectiles: CombatProjectile[],
  slashVfxs: SlashVfx[],
  events: CombatEvent[],
  downHeld = false
): void {
  stepPlayerCombat(player, dummies, projectiles, slashVfxs, { moveX: 0, downHeld, attackBuffered: true }, 0.016, events);
  for (let i = 0; i < 40; i++) {
    stepPlayerCombat(player, dummies, projectiles, slashVfxs, { moveX: 0, downHeld: false, attackBuffered: false }, 0.02, events);
    const atk = player.attack;
    if (!atk.active || (atk.phase === 'recovery' && atk.totalDuration > 0 && atk.elapsed >= atk.totalDuration * 0.72)) {
      break;
    }
  }
}

test('Katana 3-hit combo awards Sword Intent and unleashes Sword Wave at 3 seals', () => {
  const player = makePlayer(800);
  player.weapon = 'katana';
  const dummy = makeDummy(850);
  const projectiles: CombatProjectile[] = [];
  const slashVfxs: SlashVfx[] = [];
  const events: CombatEvent[] = [];

  // Complete a 3-hit combo -> awards 1 Kiếm Ý on step 3 hit
  advanceSwingToHit(player, [dummy], projectiles, slashVfxs, events);
  advanceSwingToHit(player, [dummy], projectiles, slashVfxs, events);
  advanceSwingToHit(player, [dummy], projectiles, slashVfxs, events);
  assert.equal(player.swordIntent, 1);

  // Set 3 seals -> next step 3 fires Crimson-Gold Sword Wave & consumes seals
  player.swordIntent = 3;
  player.attack.active = false;
  player.attack.phase = 'none';
  player.attack.comboStep = 2;
  player.attack.comboResetTimer = 0.5;
  events.length = 0;

  advanceSwingToHit(player, [dummy], projectiles, slashVfxs, events);
  assert.equal(player.swordIntent, 0);
  assert.equal(projectiles.length, 1);
  assert.equal(projectiles[0].kind, 'sword_wave');
  assert.ok(events.some((e) => e.kind === 'hitstop' && e.duration === C.HITSTOP_HEAVY));
  assert.ok(events.some((e) => e.kind === 'floating' && e.text === 'KIẾM KHÍ!'));
});

test('Greatsword step 3 applies Armor Break (-20% DEF, +50% stagger taken)', () => {
  const player = makePlayer(800);
  player.weapon = 'greatsword';
  player.attack.comboStep = 2;
  player.attack.comboResetTimer = 0.5;
  const dummy = makeDummy(870);
  const events: CombatEvent[] = [];

  advanceSwingToHit(player, [dummy], [], [], events);
  assert.equal(getStatusStacks(dummy.statuses, 'armor_break'), 1);
  assert.equal(getIncomingDamageMult(dummy.statuses), 1.2);
  assert.equal(getIncomingStaggerMult(dummy.statuses), 1.5);
});

test('Dual Blades stacks Bleed to 5 and step 4 detonates Blood Burst (+12 MP)', () => {
  const player = makePlayer(800);
  player.weapon = 'dualblades';
  player.mp = 20;
  const dummy = makeDummy(842);
  applyStatus(dummy.statuses, 'bleed', 4);
  player.attack.comboStep = 3;
  player.attack.comboResetTimer = 0.5;
  const events: CombatEvent[] = [];

  advanceSwingToHit(player, [dummy], [], [], events);
  assert.equal(getStatusStacks(dummy.statuses, 'bleed'), 0, 'Bleed stacks consumed on detonation');
  assert.ok(events.some((e) => e.kind === 'floating' && e.text === 'HUYẾT BỘC!'));
  assert.equal(player.mp, 20 + C.MP_ON_HIT + C.DUALBLADES_BLOOD_BURST_MP);
});

test('Spear Sweet Spot (>= 76px) deals +25% bonus damage and stronger knockback than close hit', () => {
  const closePlayer = makePlayer(800);
  closePlayer.weapon = 'spear';
  const closeDummy = makeDummy(845); // ~45px center-to-center (close)
  const closeEvents: CombatEvent[] = [];
  advanceSwingToHit(closePlayer, [closeDummy], [], [], closeEvents);
  const closeDmg = closeDummy.maxHp - closeDummy.hp;
  const closeKb = closeDummy.knockbackX;

  const sweetPlayer = makePlayer(800);
  sweetPlayer.weapon = 'spear';
  const sweetDummy = makeDummy(900); // ~100px center-to-center (Sweet Spot!)
  const sweetVfxs: SlashVfx[] = [];
  const sweetEvents: CombatEvent[] = [];
  advanceSwingToHit(sweetPlayer, [sweetDummy], [], sweetVfxs, sweetEvents);
  const sweetDmg = sweetDummy.maxHp - sweetDummy.hp;
  const sweetKb = sweetDummy.knockbackX;

  assert.ok(sweetDmg > closeDmg, `Sweet spot (${sweetDmg}) should exceed close hit (${closeDmg})`);
  assert.ok(sweetKb > closeKb, 'Sweet spot knockback should be boosted');
  assert.ok(sweetEvents.some((e) => e.kind === 'floating' && e.text === 'ĐIỂM NGỌT'));
  assert.equal(sweetVfxs[0]?.sweetSpot, true);
});

test('Air Combo caps fall velocity (airHang) and S+J Plunge triggers landing shockwave', () => {
  const player = makePlayer(800, 420);
  player.grounded = false;
  player.vy = 250;
  const dummy = makeDummy(840, TEST_MAP.groundY - 58);
  const slashVfxs: SlashVfx[] = [];
  const events: CombatEvent[] = [];

  // Air attack 1 triggers airHang
  stepPlayerCombat(player, [dummy], [], slashVfxs, { moveX: 0, downHeld: false, attackBuffered: true }, 0.016, events);
  assert.equal(player.attack.kind, 'air');
  assert.ok(player.vy <= C.AIR_HANG_MAX_VY, `Air hang should cap vy <= ${C.AIR_HANG_MAX_VY}, got ${player.vy}`);

  // Reset and trigger Plunge (S + J)
  player.attack.active = false;
  player.attack.phase = 'none';
  stepPlayerCombat(player, [dummy], [], slashVfxs, { moveX: 0, downHeld: true, attackBuffered: true }, 0.016, events);
  assert.equal(player.attack.plungeActive, true);
  assert.equal(player.vy, C.PLUNGE_VELOCITY);

  // Land near dummy -> AoE shockwave hits dummy within 115px
  player.y = TEST_MAP.groundY - player.height;
  player.grounded = true;
  events.length = 0;
  const prevHp = dummy.hp;
  stepPlayerCombat(player, [dummy], [], slashVfxs, { moveX: 0, downHeld: false, attackBuffered: false }, 0.016, events);
  assert.equal(player.attack.plungeActive, false);
  assert.ok(dummy.hp < prevHp, 'Plunge shockwave should damage nearby dummy');
  assert.ok(events.some((e) => e.kind === 'shockwave' && e.wave.maxRadius === C.PLUNGE_SHOCKWAVE_RADIUS));
});

test('Stagger Break triggers 3s stun, +30% damage vulnerability, and -20% player corruption', () => {
  const player = makePlayer(800);
  player.weapon = 'greatsword';
  player.corruption = 45;
  const dummy = makeDummy(860);
  dummy.stagger = 10; // low stagger so 1 hit breaks it
  const events: CombatEvent[] = [];

  advanceSwingToHit(player, [dummy], [], [], events);
  assert.equal(dummy.stagger, 0);
  assert.equal(dummy.stunTimer, C.STAGGER_STUN_DURATION);
  assert.equal(player.corruption, 45 - C.STAGGER_CORRUPTION_REDUCE);
  assert.ok(events.some((e) => e.kind === 'floating' && e.text === 'PHÁ GIÁP!'));

  // Follow-up hit while stunned deals +30% bonus damage
  const baseHit = Math.round(WEAPONS.greatsword.baseDamage * WEAPONS.greatsword.steps[1].damageMult);
  const expectedVuln = Math.round(baseHit * (1 + C.STAGGER_VULN_BONUS));
  const hpBefore = dummy.hp;
  advanceSwingToHit(player, [dummy], [], [], events);
  assert.equal(hpBefore - dummy.hp, expectedVuln);
});

test('Corruption Frenzy grants +20% ATK and 100% triggers Lost Control penalty & reset to 40%', () => {
  const player = makePlayer(800);
  player.corruption = 60;
  assert.equal(getCorruptionPhase(player.corruption), 'frenzy');

  const dummy = makeDummy(850);
  const events: CombatEvent[] = [];
  advanceSwingToHit(player, [dummy], [], [], events);
  const expected = Math.round(WEAPONS.katana.baseDamage * WEAPONS.katana.steps[0].damageMult * 1.2);
  assert.equal(dummy.maxHp - dummy.hp, expected);

  // Reach 100% -> Lost Control: -20% maxHp (min 1), 0.85s stun, reset to 40%
  player.hp = 100;
  player.maxHp = 100;
  events.length = 0;
  addPlayerCorruption(player, 45, events);
  assert.equal(player.hp, 80);
  assert.equal(player.corruption, C.CORRUPTION_LOST_RESET);
  assert.equal(player.corruptionStunTimer, C.CORRUPTION_LOST_STUN);
  assert.ok(events.some((e) => e.kind === 'floating' && e.text === 'MẤT KHỐNG CHẾ!'));

  // Clamped at min 1 HP even if player is low
  player.hp = 5;
  player.corruption = 90;
  addPlayerCorruption(player, 15, events);
  assert.equal(player.hp, 1);
});

test('Perfect Dash during i-frames grants slow-mo, rewards, empower, and enforces 3s ICD', () => {
  const player = makePlayer(800);
  player.weapon = 'katana';
  player.corruption = 40;
  player.stamina = 40;
  player.resolve = 10;
  player.isDashing = true;

  const orb: CombatProjectile = {
    id: 99, owner: 'enemy', kind: 'corruption_orb',
    x: player.x + 12, y: player.y + 20, vx: -100, vy: 0,
    radius: 13, life: 2, maxLife: 2, damage: 10, staggerDamage: 0,
    corruptionGain: 22, facing: -1, hitIds: [], color: C.WARNING_COLORS.corruption,
  };
  const projectiles = [orb];
  const events: CombatEvent[] = [];

  stepProjectiles(projectiles, player, [], TEST_MAP.width, 0.016, events);
  assert.equal(projectiles.length, 0, 'Perfect Dashed orb should be dissipated');
  assert.equal(player.corruption, 40 - C.PERFECT_DASH_CORRUPTION_REDUCE);
  assert.equal(player.stamina, 40 + C.PERFECT_DASH_STAMINA_RESTORE);
  assert.equal(player.resolve, 10 + C.PERFECT_DASH_RESOLVE_GAIN);
  assert.equal(player.swordIntent, 1);
  assert.equal(player.perfectDashCooldown, C.PERFECT_DASH_ICD);
  assert.equal(player.perfectDashEmpowerTimer, C.PERFECT_DASH_EMPOWER_DURATION);
  assert.ok(events.some((e) => e.kind === 'slowmo' && e.duration === C.PERFECT_DASH_SLOWMO_DURATION));

  // Second overlapping orb while on ICD does NOT re-trigger Perfect Dash
  const orb2: CombatProjectile = { ...orb, id: 100 };
  const events2: CombatEvent[] = [];
  stepProjectiles([orb2], player, [], TEST_MAP.width, 0.016, events2);
  assert.equal(events2.some((e) => e.kind === 'slowmo'), false);
});

test('Unified 5-Status Engine handles stacking, chill slow, and 1-second DoT ticks', () => {
  const dummy = makeDummy(860);
  applyAllFiveStatuses(dummy.statuses);
  assert.equal(dummy.statuses.length, 5);
  assert.equal(getStatusSpeedMult(dummy.statuses), 0.75, 'Chill reduces speed by 25%');

  const ticks = tickStatuses(dummy.statuses, 1.05);
  // bleed (3*4=12), burn (2*6=12), poison (2*5=10) => 3 DoT ticks
  assert.equal(ticks.length, 3);
  const totalDot = ticks.reduce((acc, t) => acc + t.amount, 0);
  assert.equal(totalDot, 34);

  // Dummy telegraph attack ticks properly when enabled and dummy is in range
  const player = makePlayer(800);
  const patrol = createTestDummies().find((d) => d.id === 'dummy_patrol_1')!;
  patrol.x = 920;
  patrol.telegraph.cooldown = 0.05;
  const events: CombatEvent[] = [];
  stepDummyCombatAndStatuses([patrol], player, [], true, 0.1, events);
  assert.equal(patrol.telegraph.phase, 'windup');
});
