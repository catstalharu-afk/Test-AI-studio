import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestDummies, TEST_MAP } from '../data/testMap';
import { CombatProjectile, SlashVfx } from '../types/combat';
import { CombatEvent, stepDummyCombatAndStatuses, stepPlayerCombat } from './combat';
import { createInitialPlayer, stepPlayerPhysics } from './physics';

function idleInput() {
  return {
    moveX: 0,
    upHeld: false,
    downHeld: false,
    jumpHeld: false,
    jumpReleased: false,
    jumpBuffered: false,
    dropThroughRequested: false,
    dashPressed: false,
    attackBuffered: false,
  };
}

test('W + J Up-Slash hits overhead aerial target with upward sparks and squash/tilt feedback', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.x = 1200;
  player.y = TEST_MAP.groundY - player.height;
  player.grounded = true;
  player.inSafeZone = false;

  const dummies = createTestDummies();
  const aerial = dummies.find((d) => d.type === 'aerial')!;
  // Position aerial dummy hovering just above hunter's head
  aerial.x = player.x + 18;
  aerial.y = player.y - 36;
  const startHp = aerial.hp;

  const projectiles: CombatProjectile[] = [];
  const slashes: SlashVfx[] = [];
  const events: CombatEvent[] = [];

  stepPlayerCombat(player, dummies, projectiles, slashes, { moveX: 0, upHeld: true, downHeld: false, attackBuffered: true }, 0.016, events);
  assert.equal(player.attack.kind, 'up_slash');

  // Step through windup into active frame
  for (let i = 0; i < 8; i++) {
    stepPlayerCombat(player, dummies, projectiles, slashes, { moveX: 0, upHeld: true, downHeld: false, attackBuffered: false }, 0.02, events);
  }

  assert.ok(aerial.hp < startHp, 'Up-Slash must hit overhead target');
  assert.ok(aerial.squashTimer > 0, 'Hit target must receive squash & stretch timer');
  assert.notEqual(aerial.hitTilt, 0, 'Hit target must receive backward hitTilt');
  const hitEv = events.find((e) => e.kind === 'hit');
  assert.ok(hitEv && hitEv.kind === 'hit' && hitEv.sparkMode === 'up', 'Up-Slash hit sparks should burst upward');
});

test('Air Hit-Bounce caps at 3 bounces per airborne jump and resets upon landing', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.x = 1500;
  player.y = TEST_MAP.groundY - 220;
  player.grounded = false;
  player.inSafeZone = false;

  const dummies = createTestDummies();
  const target = dummies[0];
  target.x = player.x + 40;
  target.y = player.y - 4;
  target.hp = 9999;
  target.maxHp = 9999;

  const projectiles: CombatProjectile[] = [];
  const slashes: SlashVfx[] = [];

  for (let bounceIdx = 1; bounceIdx <= 4; bounceIdx++) {
    player.attack.active = false;
    player.attack.phase = 'none';
    player.attack.airComboCount = 0;
    player.stamina = player.maxStamina;
    player.vy = 180;
    const events: CombatEvent[] = [];
    stepPlayerCombat(player, dummies, projectiles, slashes, { moveX: 0, upHeld: false, downHeld: false, attackBuffered: true }, 0.016, events);
    for (let i = 0; i < 8; i++) {
      stepPlayerCombat(player, dummies, projectiles, slashes, { moveX: 0, upHeld: false, downHeld: false, attackBuffered: false }, 0.02, events);
    }
    if (bounceIdx <= 3) {
      assert.equal(player.airHitBounces, bounceIdx);
      assert.equal(player.vy, -215, `Air hit #${bounceIdx} must pop vy = -215`);
    } else {
      assert.equal(player.airHitBounces, 3, 'Air hit bounce count must cap at 3');
      assert.ok(player.vy >= 0, '4th mid-air hit must not bounce again');
    }
  }

  // Land on floor -> resets airHitBounces to 0
  player.y = TEST_MAP.groundY - player.height - 2;
  player.vy = 320;
  stepPlayerPhysics(player, idleInput(), TEST_MAP, 0.02);
  assert.equal(player.grounded, true);
  assert.equal(player.airHitBounces, 0);
});

test('Air Dash allows exactly 1 mid-air dash per jump and resets on landing', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.x = 1000;
  player.y = TEST_MAP.groundY - 200;
  player.grounded = false;

  const firstDash = stepPlayerPhysics(player, { ...idleInput(), dashPressed: true }, TEST_MAP, 0.016);
  assert.equal(firstDash.dashed, true);
  assert.equal(player.airDashUsed, true);

  // Finish dash & reset cooldown while still airborne
  player.isDashing = false;
  player.dashTimer = 0;
  player.dashCooldown = 0;
  player.stamina = player.maxStamina;

  const secondDash = stepPlayerPhysics(player, { ...idleInput(), dashPressed: true }, TEST_MAP, 0.016);
  assert.equal(secondDash.dashed, false, 'Second mid-air dash must be blocked until landing');

  // Touch ground -> airDashUsed resets
  player.y = TEST_MAP.groundY - player.height - 2;
  player.vy = 320;
  stepPlayerPhysics(player, idleInput(), TEST_MAP, 0.02);
  assert.equal(player.grounded, true);
  assert.equal(player.airDashUsed, false);
});

test('Micro-Lunge never slides idle player off a platform edge', () => {
  const plat = TEST_MAP.platforms[0];
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.x = plat.x + plat.width - player.width - 4;
  player.y = plat.y - player.height;
  player.grounded = true;
  player.standingPlatformId = plat.id;
  player.facing = 1;
  player.lungeVx = 280;

  for (let i = 0; i < 15; i++) {
    stepPlayerPhysics(player, idleInput(), TEST_MAP, 0.016);
  }

  assert.ok(player.x + player.width <= plat.x + plat.width + 0.01, 'Idle lunge must stop cleanly at platform edge');
  assert.equal(player.grounded, true);
});

test('3-Mode Dummy AI switches cleanly between off, normal, and aggressive', () => {
  const basePlayer = createInitialPlayer(TEST_MAP.groundY);
  basePlayer.inSafeZone = false;

  // Mode: off -> stays idle
  const offDummies = createTestDummies();
  const gOff = offDummies.find((d) => d.id === 'dummy_patrol_1')!;
  gOff.telegraph.cooldown = 0;
  basePlayer.x = gOff.x - 80;
  basePlayer.y = gOff.y;
  const offProj: CombatProjectile[] = [];
  const offEv: CombatEvent[] = [];
  stepDummyCombatAndStatuses(offDummies, basePlayer, offProj, 'off', 0.1, offEv);
  assert.equal(gOff.telegraph.phase, 'idle');

  // Mode: normal -> windup 0.42s, comboLeft 0
  const normDummies = createTestDummies();
  const gNorm = normDummies.find((d) => d.id === 'dummy_patrol_1')!;
  gNorm.telegraph.cooldown = 0;
  basePlayer.x = gNorm.x - 80;
  basePlayer.y = gNorm.y;
  stepDummyCombatAndStatuses(normDummies, basePlayer, [], 'normal', 0.05, []);
  assert.equal(gNorm.telegraph.phase, 'windup');
  assert.equal(gNorm.telegraph.maxTimer, 0.42);
  assert.equal(gNorm.telegraph.comboLeft, 0);

  // Mode: aggressive -> windup 0.34s + comboLeft 1; aerial fires 2 angled orbs
  const aggDummies = createTestDummies();
  const gAgg = aggDummies.find((d) => d.id === 'dummy_patrol_1')!;
  const aAgg = aggDummies.find((d) => d.type === 'aerial')!;
  gAgg.telegraph.cooldown = 0;
  aAgg.telegraph.cooldown = 0;
  basePlayer.x = gAgg.x - 80;
  basePlayer.y = gAgg.y;
  const aggProj: CombatProjectile[] = [];
  stepDummyCombatAndStatuses(aggDummies, basePlayer, aggProj, 'aggressive', 0.05, []);
  assert.equal(gAgg.telegraph.phase, 'windup');
  assert.equal(gAgg.telegraph.maxTimer, 0.34);
  assert.equal(gAgg.telegraph.comboLeft, 1);

  // Trigger aerial aggressive orb shot
  basePlayer.x = aAgg.x - 100;
  basePlayer.y = aAgg.y + 120;
  stepDummyCombatAndStatuses([aAgg], basePlayer, aggProj, 'aggressive', 0.05, []);
  assert.equal(aAgg.telegraph.phase, 'windup');
  stepDummyCombatAndStatuses([aAgg], basePlayer, aggProj, 'aggressive', 0.5, []);
  assert.equal(aggProj.length, 2, 'Aggressive aerial dummy must fire 2 angled orbs');
});
