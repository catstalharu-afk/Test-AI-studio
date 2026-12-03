import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMBO_RESET_WINDOW,
  HITSTOP_HEAVY,
  HITSTOP_LIGHT,
  PLAYER_HEIGHT,
  PLAYER_VISUAL_SCALE,
  PLAYER_WIDTH,
  TELEGRAPH_GLINT_LEAD_TIME,
} from '../config/constants';
import { createTestDummies, TEST_MAP } from '../data/testMap';
import { CombatProjectile, SlashVfx } from '../types/combat';
import { CombatEvent, stepDummyCombatAndStatuses, stepPlayerCombat } from './combat';
import { createInitialPlayer } from './physics';
import {
  computeWeaponAnimPose,
  getNormalizedAttackProgress,
  getPhaseFromProgress,
  isWeaponFinisherStep,
} from './weaponAnim';

test('3-phase normalized attack timeline maps 0-0.22 windup, 0.22-0.55 swing with smear, 0.55-1.0 recovery', () => {
  assert.equal(getPhaseFromProgress(0), 'idle');
  assert.equal(getPhaseFromProgress(0.1), 'windup');
  assert.equal(getPhaseFromProgress(0.219), 'windup');
  assert.equal(getPhaseFromProgress(0.22), 'swing');
  assert.equal(getPhaseFromProgress(0.45), 'swing');
  assert.equal(getPhaseFromProgress(0.55), 'recovery');
  assert.equal(getPhaseFromProgress(0.95), 'recovery');

  const player = createInitialPlayer(TEST_MAP.groundY);
  player.weapon = 'katana';
  player.attack.active = true;
  player.attack.kind = 'ground';
  player.attack.comboStep = 1;
  player.attack.totalDuration = 0.30;

  player.attack.elapsed = 0.03; // t = 0.10 -> windup
  const windupPose = computeWeaponAnimPose(player, 1.0);
  assert.equal(windupPose.phase, 'windup');
  assert.equal(windupPose.smear, null);

  player.attack.elapsed = 0.12; // t = 0.40 -> swing
  const swingPose = computeWeaponAnimPose(player, 1.0);
  assert.equal(swingPose.phase, 'swing');
  assert.ok(swingPose.smear !== null, 'Swing phase must produce live smear arc');

  player.attack.elapsed = 0.24; // t = 0.80 -> recovery
  const recPose = computeWeaponAnimPose(player, 1.0);
  assert.equal(recPose.phase, 'recovery');
  assert.equal(recPose.smear, null);
  assert.ok(Math.abs(getNormalizedAttackProgress(player.attack) - 0.8) < 0.001);
});

test('All 4 weapons have distinct per-step choreography and 1.4x finisher smear', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.attack.active = true;
  player.attack.kind = 'ground';
  player.attack.totalDuration = 0.40;
  player.attack.elapsed = 0.16; // t = 0.40 (mid-swing)

  // Katana: step 1 downward, step 2 reverse upward, step 3 1.4x finisher
  player.weapon = 'katana';
  player.attack.comboStep = 1;
  const k1 = computeWeaponAnimPose(player, 0);
  player.attack.comboStep = 2;
  const k2 = computeWeaponAnimPose(player, 0);
  player.attack.comboStep = 3;
  const k3 = computeWeaponAnimPose(player, 0);
  assert.ok(k1.weaponAngle > 0 && k2.weaponAngle < 0, 'Katana step 1 & 2 must sweep opposite directions');
  assert.equal(k3.smear?.isFinisher, true);
  assert.equal(k3.smear?.scale, 1.4);
  assert.equal(isWeaponFinisherStep('katana', 'ground', 3), true);

  // Dual Blades: step 3 Double-X, step 4 360-degree spin finisher
  player.weapon = 'dualblades';
  player.attack.comboStep = 3;
  const db3 = computeWeaponAnimPose(player, 0);
  player.attack.comboStep = 4;
  const db4 = computeWeaponAnimPose(player, 0);
  assert.equal(db3.smear?.isDoubleX, true);
  assert.equal(db4.smear?.isSpin, true);
  assert.equal(db4.smear?.scale, 1.4);

  // Spear: step 2 double thrust (different angle between first/second half), step 3 steamPuff finisher, W+J 55deg
  player.weapon = 'spear';
  player.attack.comboStep = 2;
  player.attack.elapsed = 0.11; // first half of swing
  const sp2a = computeWeaponAnimPose(player, 0);
  player.attack.elapsed = 0.19; // second half of swing
  const sp2b = computeWeaponAnimPose(player, 0);
  assert.ok(sp2a.weaponAngle < 0 && sp2b.weaponAngle > 0, 'Spear step 2 must perform high-then-low double thrust');

  player.attack.comboStep = 3;
  player.attack.elapsed = 0.16;
  const sp3 = computeWeaponAnimPose(player, 0);
  assert.equal(sp3.smear?.steamPuff, true);
  assert.equal(sp3.smear?.isFinisher, true);
  assert.equal(sp3.smear?.scale, 1.4);

  player.attack.kind = 'up_slash';
  const spUp = computeWeaponAnimPose(player, 0);
  assert.ok(spUp.weaponAngle < -0.8 && spUp.weaponAngle > -1.1, 'Spear W+J must angle upward (~55 deg)');
});

test('Skill casts produce distinct poses (ward raise, whirl spin, lance crouch)', () => {
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.activeSkillCast = { skillId: 'katana_ward', timer: 0.25, duration: 0.5, dashCancelableAfter: 0.25, lockedMovement: false };
  const ward = computeWeaponAnimPose(player, 1.0);
  assert.ok(ward.weaponAngle < -1.0 && ward.handY < -6, 'Ward cast must raise weapon high');

  player.activeSkillCast = { skillId: 'gs_whirl', timer: 0.3, duration: 0.6, dashCancelableAfter: 0.3, lockedMovement: false };
  const whirl = computeWeaponAnimPose(player, 1.0);
  assert.equal(whirl.smear?.isSpin, true);

  player.activeSkillCast = { skillId: 'sp_ult', timer: 0.4, duration: 0.5, dashCancelableAfter: 0.25, lockedMovement: true };
  const spUlt = computeWeaponAnimPose(player, 1.0);
  assert.ok(spUlt.bodyDropY > 3, 'Spear ultimate windup must drop into low crouch');
});

test('Light-Light-HEAVY cadence, 0.45s combo window, Greatsword step 3 slam, and unchanged 34x60 hitbox', () => {
  assert.equal(COMBO_RESET_WINDOW, 0.45);
  assert.equal(HITSTOP_LIGHT, 0.022);
  assert.equal(HITSTOP_HEAVY, 0.06);
  assert.equal(PLAYER_WIDTH, 34);
  assert.equal(PLAYER_HEIGHT, 60);
  assert.equal(PLAYER_VISUAL_SCALE, 1.14);

  const player = createInitialPlayer(TEST_MAP.groundY);
  assert.equal(player.width, 34);
  assert.equal(player.height, 60);
  player.weapon = 'greatsword';
  player.x = 1200;
  player.y = TEST_MAP.groundY - player.height;
  player.grounded = true;
  player.inSafeZone = false;

  const dummies = createTestDummies();
  const target = dummies[0];
  target.x = player.x + 65;
  target.y = TEST_MAP.groundY - target.height;
  target.hp = 9999;
  target.maxHp = 9999;

  const projectiles: CombatProjectile[] = [];
  const slashes: SlashVfx[] = [];
  const hitstops: number[] = [];

  let step3HasSlam = false;
  let step3FinisherSwing = false;

  for (let step = 1; step <= 3; step++) {
    player.stamina = player.maxStamina;
    const events: CombatEvent[] = [];
    stepPlayerCombat(player, dummies, projectiles, slashes, { moveX: 0, upHeld: false, downHeld: false, attackBuffered: true }, 0.016, events);
    for (let i = 0; i < 40; i++) {
      stepPlayerCombat(player, dummies, projectiles, slashes, { moveX: 0, upHeld: false, downHeld: false, attackBuffered: false }, 0.02, events);
      if (!player.attack.active) break;
    }
    const hsEv = events.find((e) => e.kind === 'hitstop');
    if (hsEv && hsEv.kind === 'hitstop') hitstops.push(hsEv.duration);
    if (step === 3) {
      step3HasSlam = events.some((e) => e.kind === 'shockwave');
      step3FinisherSwing = events.some((e) => e.kind === 'swing' && e.isFinisher);
    }
  }

  assert.equal(hitstops[0], HITSTOP_LIGHT, 'Greatsword step 1 must use snappy light hitstop (22ms)');
  assert.equal(hitstops[1], HITSTOP_LIGHT, 'Greatsword step 2 must use snappy light hitstop (22ms)');
  assert.equal(hitstops[2], HITSTOP_HEAVY, 'Greatsword step 3 finisher must use heavy hitstop (60ms)');
  assert.equal(step3HasSlam, true, 'Greatsword step 3 overhead slam must spawn floor shockwave');
  assert.equal(step3FinisherSwing, true, 'Greatsword step 3 must emit finisher swing event');
});

test('Telegraph Glint fires sfx_key exactly once when enemy windup reaches 0.12s before impact', () => {
  assert.equal(TELEGRAPH_GLINT_LEAD_TIME, 0.12);
  const player = createInitialPlayer(TEST_MAP.groundY);
  player.x = 1200;
  player.y = TEST_MAP.groundY - player.height;
  player.grounded = true;
  player.inSafeZone = false;

  const dummies = createTestDummies();
  const attacker = dummies[0];
  attacker.x = player.x + 68;
  attacker.y = TEST_MAP.groundY - attacker.height;
  attacker.telegraph = {
    active: true,
    kind: 'damage',
    phase: 'windup',
    timer: 0.18,
    maxTimer: 0.72,
    cooldown: 0,
    hitbox: null,
    hitPlayer: false,
    perfectDashed: false,
    facing: -1,
    glintPlayed: false,
  };

  const events: CombatEvent[] = [];
  // Step 0.02s -> timer 0.16 (> 0.12): no glint yet
  stepDummyCombatAndStatuses([attacker], player, [], 'aggressive', 0.02, events);
  assert.equal(events.filter((e) => e.kind === 'sfx_key' && e.key === 'glint_damage').length, 0);

  // Step 0.05s -> timer 0.11 (<= 0.12): glint fires once
  stepDummyCombatAndStatuses([attacker], player, [], 'aggressive', 0.05, events);
  assert.equal(events.filter((e) => e.kind === 'sfx_key' && e.key === 'glint_damage').length, 1);
  assert.equal(attacker.telegraph?.glintPlayed, true);

  // Step another 0.04s -> timer 0.07: must NOT fire a second time
  stepDummyCombatAndStatuses([attacker], player, [], 'aggressive', 0.04, events);
  assert.equal(events.filter((e) => e.kind === 'sfx_key' && e.key === 'glint_damage').length, 1);
});
