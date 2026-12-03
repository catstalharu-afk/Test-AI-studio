import assert from 'node:assert/strict';
import test from 'node:test';
import { SKILL_BY_ID } from '../data/skills';
import { createTestDummies, TEST_MAP } from '../data/testMap';
import { SkillVfxEntity } from '../types/skills';
import { addPlayerCorruption, CombatEvent, tryTriggerPerfectDash } from './combat';
import { createInitialPlayer } from './physics';
import {
  buildHudSkillSlots,
  canDashCancelSkill,
  createInitialSkillProgress,
  equipSkillToSlot,
  getDashStaminaCost,
  getSkillMpCost,
  INITIAL_SP,
  reduceAllSkillCooldowns,
  resetAllSp,
  selectSkillMorph,
  stepSkillVfxs,
  tryCastSkillSlot,
  ULTIMATE_CORRUPTION_COST,
  upgradePassive,
  upgradeSkill,
} from './skillEngine';
import { applyStatus, getStatusStacks } from './statusEngine';

function makePlayer(x: number) {
  const p = createInitialPlayer(TEST_MAP.groundY);
  p.x = x;
  p.inSafeZone = false;
  return p;
}

test('SP progression, Lv 3 Morph unlock, slot equip swap, and SP reset refund', () => {
  const progress = createInitialSkillProgress();
  assert.equal(progress.sp, INITIAL_SP);

  assert.equal(selectSkillMorph(progress, 'katana_wave', 'A'), false);
  assert.equal(upgradeSkill(progress, 'katana_wave'), true); // Lv 2
  assert.equal(selectSkillMorph(progress, 'katana_wave', 'A'), false);
  assert.equal(upgradeSkill(progress, 'katana_wave'), true); // Lv 3
  assert.equal(progress.sp, INITIAL_SP - 2);

  assert.equal(selectSkillMorph(progress, 'katana_wave', 'A'), true);
  assert.equal(progress.selectedMorph.katana_wave, 'A');
  assert.equal(selectSkillMorph(progress, 'katana_wave', 'B'), true);
  assert.equal(progress.selectedMorph.katana_wave, 'B');

  assert.equal(equipSkillToSlot(progress, 'katana', 0, 'katana_flurry'), true);
  assert.equal(progress.equippedSlots.katana[0], 'katana_flurry');
  assert.equal(equipSkillToSlot(progress, 'katana', 1, 'katana_flurry'), true);
  assert.equal(progress.equippedSlots.katana[1], 'katana_flurry');
  assert.notEqual(progress.equippedSlots.katana[0], 'katana_flurry');

  assert.equal(upgradePassive(progress, 'p_mp_flow'), true);
  assert.equal(progress.sp, INITIAL_SP - 3);
  resetAllSp(progress);
  assert.equal(progress.sp, INITIAL_SP);
  assert.equal(progress.levels.katana_wave, 1);
  assert.equal(progress.selectedMorph.katana_wave, null);
  assert.equal(progress.passiveLevels.p_mp_flow, 0);
});

test('Katana 3-seal Kiếm Ý makes active skill free (0 MP) and boosts damage +30%', () => {
  const progress = createInitialSkillProgress();
  const player = makePlayer(1050);
  player.weapon = 'katana';
  player.swordIntent = 3;
  const startMp = player.mp;

  const dummies = createTestDummies();
  const cooldowns: Record<string, number> = {};
  const vfxs: SkillVfxEntity[] = [];
  const events: CombatEvent[] = [];

  const casted = tryCastSkillSlot(0, player, dummies, progress, cooldowns, vfxs, TEST_MAP.groundY, events);
  assert.equal(casted, true);
  assert.equal(player.mp, startMp);
  assert.equal(player.swordIntent, 0);
  assert.ok(vfxs.length >= 1);

  const p2 = makePlayer(1050);
  p2.weapon = 'katana';
  p2.swordIntent = 0;
  const vfxs2: SkillVfxEntity[] = [];
  tryCastSkillSlot(0, p2, dummies, progress, {}, vfxs2, TEST_MAP.groundY, []);
  assert.ok(vfxs[0].damage > vfxs2[0].damage * 1.2);
});

test('Katana Nguyệt Trảm Khí Morph A burns while Morph B doubles Stagger and travels faster', () => {
  const progress = createInitialSkillProgress();
  upgradeSkill(progress, 'katana_wave');
  upgradeSkill(progress, 'katana_wave');

  const dummies = createTestDummies();
  dummies[0].x = 1200;
  dummies[0].y = TEST_MAP.groundY - dummies[0].height;

  // Morph A: Hỏa Phù Trảm (Burn x2)
  selectSkillMorph(progress, 'katana_wave', 'A');
  const pA = makePlayer(1100);
  pA.facing = 1;
  const vfxsA: SkillVfxEntity[] = [];
  tryCastSkillSlot(0, pA, dummies, progress, {}, vfxsA, TEST_MAP.groundY, []);
  assert.equal(vfxsA[0].statusOnHit?.type, 'burn');
  assert.equal(vfxsA[0].statusOnHit?.stacks, 2);

  const events: CombatEvent[] = [];
  for (let i = 0; i < 15; i++) {
    stepSkillVfxs(vfxsA, pA, dummies, [], progress, TEST_MAP.groundY, TEST_MAP.width, 1 / 60, events);
  }
  assert.ok(getStatusStacks(dummies[0].statuses, 'burn') >= 2);

  // Morph B: Xuyên Cốt Kiếm (Faster & 2x Stagger)
  selectSkillMorph(progress, 'katana_wave', 'B');
  const pB = makePlayer(1100);
  const vfxsB: SkillVfxEntity[] = [];
  tryCastSkillSlot(0, pB, dummies, progress, {}, vfxsB, TEST_MAP.groundY, []);
  assert.ok(Math.abs(vfxsB[0].vx) > Math.abs(vfxsA[0].vx));
  assert.ok(vfxsB[0].stagger >= vfxsA[0].stagger * 1.8);
});

test('Dual Blades Huyết Tế Đoạn Mệnh detonates < 5 Bleed stacks and Morph B restores MP & purges Corruption', () => {
  const progress = createInitialSkillProgress();
  upgradeSkill(progress, 'db_detonate');
  upgradeSkill(progress, 'db_detonate');
  selectSkillMorph(progress, 'db_detonate', 'B');

  const player = makePlayer(1120);
  player.weapon = 'dualblades';
  player.facing = 1;
  player.mp = 40;
  player.corruption = 45;

  const dummies = createTestDummies();
  dummies[0].x = 1190;
  dummies[0].y = TEST_MAP.groundY - dummies[0].height;
  applyStatus(dummies[0].statuses, 'bleed', 3);

  const vfxs: SkillVfxEntity[] = [];
  const events: CombatEvent[] = [];
  const casted = tryCastSkillSlot(1, player, dummies, progress, {}, vfxs, TEST_MAP.groundY, events);
  assert.equal(casted, true);

  const mpAfterCast = player.mp;
  stepSkillVfxs(vfxs, player, dummies, [], progress, TEST_MAP.groundY, TEST_MAP.width, 0.05, events);

  assert.equal(getStatusStacks(dummies[0].statuses, 'bleed'), 0);
  assert.ok(player.mp >= mpAfterCast + 15);
  assert.equal(player.corruption, 36);
});

test('Ultimate [4] requires 100 Resolve, costs 0 MP, adds +15% Corruption, and shifts VFX in Cận Cuồng', () => {
  const progress = createInitialSkillProgress();
  const player = makePlayer(1100);
  player.weapon = 'spear';
  player.resolve = 60;
  const startMp = player.mp;

  const dummies = createTestDummies();
  const vfxs: SkillVfxEntity[] = [];
  const events: CombatEvent[] = [];

  assert.equal(tryCastSkillSlot(3, player, dummies, progress, {}, vfxs, TEST_MAP.groundY, events), false);

  player.resolve = 100;
  player.corruption = 55;
  const ok = tryCastSkillSlot(3, player, dummies, progress, {}, vfxs, TEST_MAP.groundY, events);
  assert.equal(ok, true);
  assert.equal(player.resolve, 0);
  assert.equal(player.mp, startMp);
  assert.equal(player.corruption, 55 + ULTIMATE_CORRUPTION_COST);
  assert.equal(vfxs[0].corrupted, true);
  assert.equal(vfxs[0].kind, 'ult_beam');
});

test('Passives (MP flow, Silver Step, Dash Cancel, Calm Mind, Perfect Focus) and second-half Dash Cancel apply real math', () => {
  const progress = createInitialSkillProgress();
  upgradePassive(progress, 'p_mp_flow');
  upgradePassive(progress, 'p_mp_flow');
  upgradePassive(progress, 'p_silver_step');
  upgradePassive(progress, 'p_calm_mind');
  upgradePassive(progress, 'p_perfect_focus');

  const waveDef = SKILL_BY_ID.katana_wave;
  assert.ok(getSkillMpCost(waveDef, progress, false) < waveDef.mpCost);
  assert.ok(getDashStaminaCost(progress) < 25);

  const player = makePlayer(1100);
  addPlayerCorruption(player, 20, [], progress);
  assert.equal(player.corruption, 18);

  player.mp = 40;
  player.resolve = 10;
  player.isDashing = true;
  player.invulnTimer = 0.2;
  player.perfectDashCooldown = 0;
  const perfectOk = tryTriggerPerfectDash(player, 1140, TEST_MAP.groundY - 30, [], progress);
  assert.equal(perfectOk, true);
  assert.equal(player.mp, 40 + 6);
  assert.equal(player.resolve, 10 + 18 + 5);

  player.activeSkillCast = {
    skillId: 'katana_wave',
    timer: 0.05,
    duration: 0.24,
    dashCancelableAfter: 0.12,
    lockedMovement: true,
  };
  assert.equal(canDashCancelSkill(player.activeSkillCast), false);
  player.activeSkillCast.timer = 0.14;
  assert.equal(canDashCancelSkill(player.activeSkillCast), true);

  const cds: Record<string, number> = { katana_wave: 4.0, katana_dash: 5.0 };
  reduceAllSkillCooldowns(cds, 0.8);
  assert.equal(Number(cds.katana_wave.toFixed(1)), 3.2);
  assert.equal(Number(cds.katana_dash.toFixed(1)), 4.2);

  const hudSlots = buildHudSkillSlots(player, progress, cds);
  assert.equal(hudSlots.length, 4);
  assert.equal(hudSlots[3].isUltimate, true);
});
