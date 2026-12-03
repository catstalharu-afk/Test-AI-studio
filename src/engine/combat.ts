import * as C from '../config/constants';
import { WEAPONS } from '../config/weapons';
import { CombatProjectile, CorruptionPhase, DummyAiMode, ShockwaveVfx, SlashVfx, StatusType } from '../types/combat';
import { PlayerState, Rect, TestDummy } from '../types/core';
import { SkillProgressState } from '../types/skills';
import { rectsOverlap } from './physics';
import {
  applyStatus, consumeStatus, getIncomingDamageMult, getIncomingStaggerMult,
  getStatusSpeedMult, getStatusStacks, tickStatuses,
} from './statusEngine';

function pLvl(progress: SkillProgressState | undefined, id: string): number {
  return progress?.passiveLevels[id] ?? 0;
}

export interface CombatInput {
  moveX: number;
  upHeld?: boolean;
  downHeld: boolean;
  attackBuffered: boolean;
}

export type CombatSfxKey =
  | 'crit' | 'plunge' | 'stagger_break' | 'perfect_dash' | 'blood_burst' | 'ultimate'
  | 'lost_control' | 'enemy_slash' | 'enemy_orb' | 'glint_damage' | 'glint_corruption';

export type CombatEvent =
  | { kind: 'swing'; weapon: PlayerState['weapon']; step: number; heavy: boolean; isUpSlash?: boolean; isFinisher?: boolean }
  | { kind: 'hit'; x: number; y: number; dir: 1 | -1; damage: number; heavy: boolean; color: string; sparks: number; sparkMode?: 'forward' | 'up' | 'plunge' }
  | { kind: 'floating'; x: number; y: number; text: string; color: string; scale?: number }
  | { kind: 'shockwave'; wave: ShockwaveVfx }
  | { kind: 'status_burst'; x: number; y: number; color: string; count: number }
  | { kind: 'hitstop'; duration: number }
  | { kind: 'trauma'; amount: number }
  | { kind: 'zoom_punch'; amount: number }
  | { kind: 'slowmo'; duration: number; scale: number }
  | { kind: 'sfx'; f0: number; f1: number; dur: number; osc: OscillatorType; vol: number }
  | { kind: 'sfx_key'; key: CombatSfxKey }
  | { kind: 'player_hurt'; damage: number; corruptionDelta: number }
  | { kind: 'consumed_attack_buffer' }
  | { kind: 'hud_dirty' };

let nextVfxId = 1;
const swingEmpowered = new WeakSet<PlayerState>();
const swingIntentAwarded = new WeakSet<PlayerState>();
const swingWaveFired = new WeakSet<PlayerState>();
const swingBounced = new WeakSet<PlayerState>();
const WEAPON_LUNGE_NORMAL: Record<PlayerState['weapon'], number> = { dualblades: 105, katana: 118, spear: 124, greatsword: 128 };
const WEAPON_LUNGE_FINISHER: Record<PlayerState['weapon'], number> = { dualblades: 176, katana: 192, spear: 204, greatsword: 216 };
const COMBO_CHAIN_MIN_PROGRESS = 0.72;

export function getCorruptionPhase(corruption: number): CorruptionPhase {
  if (corruption >= 100) return 'lost_control';
  return corruption >= C.CORRUPTION_FRENZY_MIN ? 'frenzy' : 'lucid';
}

export function isPlayerInDashIframes(player: PlayerState): boolean {
  return player.isDashing || player.dashCooldown > C.DASH_COOLDOWN - C.DASH_IFRAMES;
}

function consumeEmpowerFlag(player: PlayerState): void {
  if (player.perfectDashEmpowerTimer > 0) {
    swingEmpowered.add(player);
    player.perfectDashEmpowerTimer = 0;
  } else {
    swingEmpowered.delete(player);
  }
}

export function addPlayerCorruption(
  player: PlayerState,
  delta: number,
  events: CombatEvent[],
  progress?: SkillProgressState,
  bypassCalmMind = false
): void {
  if (delta === 0) return;
  const calmMult = delta > 0 && !bypassCalmMind ? Math.max(0.5, 1 - pLvl(progress, 'p_calm_mind') * 0.1) : 1;
  const effDelta = delta * calmMult;
  const prev = player.corruption;
  player.corruption = Math.max(0, Math.min(100, player.corruption + effDelta));
  if (Math.round(prev) !== Math.round(player.corruption)) events.push({ kind: 'hud_dirty' });

  if (player.corruption >= 100) {
    const hpLoss = Math.round(player.maxHp * C.CORRUPTION_LOST_HP_LOSS);
    player.hp = Math.max(1, player.hp - hpLoss);
    player.corruptionStunTimer = C.CORRUPTION_LOST_STUN;
    player.lostControlFlashTimer = 0.65;
    player.corruption = C.CORRUPTION_LOST_RESET;
    player.vx = 0; player.lungeVx = 0; player.isDashing = false; player.activeSkillCast = null;
    Object.assign(player.attack, { active: false, phase: 'none', plungeActive: false, hitbox: null, comboRecoveryTimer: 0 });

    const cx = player.x + player.width * 0.5;
    const cy = player.y + player.height * 0.5;
    events.push(
      { kind: 'floating', x: cx, y: player.y - 24, text: 'MẤT KHỐNG CHẾ!', color: C.WARNING_COLORS.corruption, scale: 1.32 },
      { kind: 'floating', x: cx, y: player.y - 4, text: `-${hpLoss} HP`, color: C.WARNING_COLORS.damage, scale: 1.05 },
      { kind: 'shockwave', wave: { x: cx, y: cy, radius: 14, maxRadius: 150, color: C.WARNING_COLORS.corruption, life: 0.42, maxLife: 0.42 } },
      { kind: 'status_burst', x: cx, y: cy, color: C.WARNING_COLORS.corruption, count: 22 },
      { kind: 'trauma', amount: 0.72 }, { kind: 'hitstop', duration: C.HITSTOP_HEAVY },
      { kind: 'sfx_key', key: 'lost_control' }, { kind: 'hud_dirty' }
    );
  }
}

export function tryTriggerPerfectDash(
  player: PlayerState, sourceX: number, sourceY: number, events: CombatEvent[], progress?: SkillProgressState
): boolean {
  if (!isPlayerInDashIframes(player) || player.perfectDashCooldown > 0) return false;
  const focusLvl = pLvl(progress, 'p_perfect_focus');
  player.perfectDashCooldown = C.PERFECT_DASH_ICD;
  player.perfectDashEmpowerTimer = C.PERFECT_DASH_EMPOWER_DURATION;
  player.corruption = Math.max(0, player.corruption - C.PERFECT_DASH_CORRUPTION_REDUCE);
  player.stamina = Math.min(player.maxStamina, player.stamina + player.maxStamina * (C.PERFECT_DASH_STAMINA_RESTORE / 100));
  player.resolve = Math.min(player.maxResolve, player.resolve + C.PERFECT_DASH_RESOLVE_GAIN + focusLvl * 5);
  if (focusLvl > 0) player.mp = Math.min(player.maxMp, player.mp + focusLvl * 6);
  if (player.weapon === 'katana' && player.swordIntent < player.maxSwordIntent) player.swordIntent += 1;
  const cx = player.x + player.width * 0.5; const cy = player.y + player.height * 0.5;
  events.push(
    { kind: 'slowmo', duration: C.PERFECT_DASH_SLOWMO_DURATION, scale: C.PERFECT_DASH_SLOWMO_SCALE },
    { kind: 'shockwave', wave: { x: cx, y: cy, radius: 12, maxRadius: 96, color: '#fde68a', life: 0.32, maxLife: 0.32 } },
    { kind: 'status_burst', x: (cx + sourceX) * 0.5, y: (cy + sourceY) * 0.5, color: '#fef08a', count: 16 },
    { kind: 'floating', x: cx, y: player.y - 22, text: 'NÉ HOÀN HẢO!', color: '#fde68a', scale: 1.24 },
    { kind: 'trauma', amount: 0.25 }, { kind: 'sfx_key', key: 'perfect_dash' }, { kind: 'hud_dirty' }
  );
  return true;
}

export function applyDamageToDummy(
  player: PlayerState, d: TestDummy, rawDamage: number, rawStagger: number,
  knockbackX: number, facing: 1 | -1, heavy: boolean, dmgColor: string, events: CombatEvent[],
  progress?: SkillProgressState, sparkMode: 'forward' | 'up' | 'plunge' = 'forward'
): void {
  const isFrenzy = getCorruptionPhase(player.corruption) === 'frenzy';
  const frenzyMult = isFrenzy ? 1 + C.CORRUPTION_FRENZY_ATK_BONUS + pLvl(progress, 'p_frenzy_rhythm') * 0.06 : 1;
  const empowerDmg = swingEmpowered.has(player) ? 1 + C.PERFECT_DASH_EMPOWER_DMG : 1;
  const empowerStag = swingEmpowered.has(player) ? C.PERFECT_DASH_EMPOWER_STAGGER : 1;
  const stunMult = d.stunTimer > 0 ? 1 + C.STAGGER_VULN_BONUS + pLvl(progress, 'p_shatter') * 0.08 : 1;

  const pCenterX = player.x + player.width * 0.5;
  const isBackstab = (pCenterX < d.x && d.facing > 0) || (pCenterX > d.x + d.width && d.facing < 0);
  const backstabMult = isBackstab ? 1 + pLvl(progress, 'p_backstab') * 0.1 : 1;
  const isCrit = player.guaranteedCritTimer > 0;
  const critMult = isCrit ? 1.55 : 1;
  if (isCrit) player.guaranteedCritTimer = 0;

  const finalDamage = Math.max(
    1,
    Math.round(rawDamage * frenzyMult * empowerDmg * stunMult * backstabMult * critMult * getIncomingDamageMult(d.statuses))
  );
  const finalStagger = Math.round(rawStagger * empowerStag * getIncomingStaggerMult(d.statuses));

  d.hp = Math.max(0, d.hp - finalDamage);
  d.hitFlashTimer = 0.09;
  d.squashTimer = 0.12;
  d.hitTilt = facing * (heavy || isCrit ? 0.24 : 0.15);
  d.knockbackX = facing * knockbackX;
  if (d.hp <= 0) {
    d.respawnTimer = C.DUMMY_RESPAWN_DELAY;
    d.statuses = [];
    Object.assign(d.telegraph, { phase: 'idle', active: false, hitbox: null });
  }

  player.mp = Math.min(player.maxMp, player.mp + C.MP_ON_HIT);
  player.resolve = Math.min(player.maxResolve, player.resolve + C.RESOLVE_ON_HIT);

  const ix = d.x + d.width * 0.5;
  const iy = d.y + d.height * 0.36;
  const isHeavy = heavy || isCrit || d.hp <= 0;
  events.push(
    { kind: 'hit', x: ix, y: iy, dir: facing, damage: finalDamage, heavy: isHeavy, color: isCrit ? '#fde047' : dmgColor, sparks: isHeavy ? 15 : 8, sparkMode },
    { kind: 'hitstop', duration: isHeavy ? C.HITSTOP_HEAVY : C.HITSTOP_LIGHT },
    { kind: 'trauma', amount: isHeavy ? 0.42 : 0.11 },
    { kind: 'hud_dirty' }
  );
  if (isCrit) {
    events.push(
      { kind: 'floating', x: ix, y: d.y - 34, text: 'CHÍ MẠNG!', color: '#fde047', scale: 1.15 },
      { kind: 'zoom_punch', amount: 0.028 },
      { kind: 'sfx_key', key: 'crit' }
    );
  }

  // Stagger bar break check -> 3s stun, +30% vulnerability, -20% player corruption, +Siphon HP passive
  if (d.hp > 0 && d.maxStagger > 0 && d.stunTimer <= 0 && finalStagger > 0) {
    d.stagger = Math.max(0, d.stagger - finalStagger);
    if (d.stagger <= 0) {
      d.stunTimer = C.STAGGER_STUN_DURATION;
      Object.assign(d.telegraph, { phase: 'idle', active: false, hitbox: null });
      player.corruption = Math.max(0, player.corruption - C.STAGGER_CORRUPTION_REDUCE);
      const siphonLvl = pLvl(progress, 'p_break_siphon');
      if (siphonLvl > 0) {
        const heal = Math.round(player.maxHp * siphonLvl * 0.06);
        player.hp = Math.min(player.maxHp, player.hp + heal);
        events.push({ kind: 'floating', x: pCenterX, y: player.y - 26, text: `+${heal} HP`, color: '#34d399', scale: 1 });
      }
      events.push(
        { kind: 'floating', x: ix, y: d.y - 28, text: 'PHÁ GIÁP!', color: C.WARNING_COLORS.weakpoint, scale: 1.32 },
        { kind: 'shockwave', wave: { x: ix, y: iy, radius: 10, maxRadius: 84, color: C.WARNING_COLORS.weakpoint, life: 0.34, maxLife: 0.34 } },
        { kind: 'hitstop', duration: C.HITSTOP_HEAVY }, { kind: 'trauma', amount: 0.52 },
        { kind: 'zoom_punch', amount: 0.028 }, { kind: 'sfx_key', key: 'stagger_break' }
      );
    }
  }
}

export function triggerBloodBurstIfReady(
  player: PlayerState, d: TestDummy, events: CombatEvent[], progress?: SkillProgressState
): boolean {
  if (d.hp <= 0 || getStatusStacks(d.statuses, 'bleed') < 5) return false;
  consumeStatus(d.statuses, 'bleed');
  const isFrenzy = getCorruptionPhase(player.corruption) === 'frenzy';
  const frenzyMult = isFrenzy ? 1 + C.CORRUPTION_FRENZY_ATK_BONUS + pLvl(progress, 'p_frenzy_rhythm') * 0.06 : 1;
  const burstDmg = Math.round(WEAPONS.dualblades.baseDamage * 2.65 * frenzyMult * getIncomingDamageMult(d.statuses));
  d.hp = Math.max(0, d.hp - burstDmg);
  d.squashTimer = 0.12;
  if (d.hp <= 0) d.respawnTimer = C.DUMMY_RESPAWN_DELAY;
  player.mp = Math.min(player.maxMp, player.mp + C.DUALBLADES_BLOOD_BURST_MP);

  const ix = d.x + d.width * 0.5; const iy = d.y + d.height * 0.4;
  events.push(
    { kind: 'floating', x: ix, y: d.y - 30, text: 'HUYẾT BỘC!', color: C.WARNING_COLORS.damage, scale: 1.3 },
    { kind: 'floating', x: ix, y: d.y - 10, text: `-${burstDmg}`, color: '#fca5a5', scale: 1.15 },
    { kind: 'shockwave', wave: { x: ix, y: iy, radius: 10, maxRadius: 78, color: C.WARNING_COLORS.damage, life: 0.3, maxLife: 0.3 } },
    { kind: 'status_burst', x: ix, y: iy, color: '#dc2626', count: 22 },
    { kind: 'hitstop', duration: C.HITSTOP_HEAVY }, { kind: 'trauma', amount: 0.48 },
    { kind: 'zoom_punch', amount: 0.028 }, { kind: 'sfx_key', key: 'blood_burst' }, { kind: 'hud_dirty' }
  );
  return true;
}

export function stepPlayerCombat(
  player: PlayerState, dummies: TestDummy[], projectiles: CombatProjectile[],
  slashVfxs: SlashVfx[], input: CombatInput, dt: number, events: CombatEvent[],
  progress?: SkillProgressState
): void {
  player.perfectDashCooldown = Math.max(0, player.perfectDashCooldown - dt);
  player.perfectDashEmpowerTimer = Math.max(0, player.perfectDashEmpowerTimer - dt);
  player.corruptionStunTimer = Math.max(0, player.corruptionStunTimer - dt);
  player.lostControlFlashTimer = Math.max(0, player.lostControlFlashTimer - dt);

  const atk = player.attack;
  if (player.grounded) atk.airComboCount = 0;
  if (atk.comboRecoveryTimer > 0) atk.comboRecoveryTimer = Math.max(0, atk.comboRecoveryTimer - dt);
  if (!atk.active && atk.comboResetTimer > 0) {
    atk.comboResetTimer = Math.max(0, atk.comboResetTimer - dt);
    if (atk.comboResetTimer <= 0) atk.comboStep = 0;
  }

  if (atk.plungeActive) {
    if (player.grounded) resolvePlungeLanding(player, dummies, slashVfxs, events, progress);
    else { player.vx = 0; player.vy = C.PLUNGE_VELOCITY; }
    return;
  }
  if (player.corruptionStunTimer > 0 || player.isDashing || player.activeSkillCast) return;

  const wDef = WEAPONS[player.weapon];
  const speedScale = getStatusSpeedMult(player.statuses);

  // Plunge Attack: S + J while airborne
  if (!player.grounded && input.downHeld && input.attackBuffered && player.stamina >= wDef.staminaCost) {
    Object.assign(atk, { active: true, phase: 'active', kind: 'plunge', plungeActive: true, facing: player.facing, hitIds: [], hitbox: null });
    player.vx = 0; player.lungeVx = 0; player.vy = C.PLUNGE_VELOCITY;
    player.stamina = Math.max(0, player.stamina - wDef.staminaCost);
    player.staminaRegenDelay = C.STAMINA_REGEN_DELAY;
    consumeEmpowerFlag(player);
    events.push({ kind: 'consumed_attack_buffer' }, { kind: 'sfx', f0: 420, f1: 110, dur: 0.18, osc: 'sawtooth', vol: 0.08 });
    return;
  }

  // Enforce >=72% progress gate before chaining next step; finisher must finish into comboRecoveryTimer lockout
  const activeStepCount = atk.kind === 'ground' ? wDef.steps.length : wDef.airSteps.length;
  const onGroundFinisher = atk.active && atk.kind === 'ground' && atk.comboStep >= activeStepCount;
  const pastChainGate = !atk.active || (
    atk.phase === 'recovery' && !onGroundFinisher && atk.totalDuration > 0 && atk.elapsed >= atk.totalDuration * COMBO_CHAIN_MIN_PROGRESS
  );
  const groundUnlocked = !player.grounded || atk.comboRecoveryTimer <= 0;
  const wantUpSlash = Boolean(input.upHeld) && pastChainGate && groundUnlocked;
  const canStart = input.attackBuffered && pastChainGate && player.stamina >= wDef.staminaCost
    && ((player.grounded && groundUnlocked) || wantUpSlash || (!player.grounded && atk.airComboCount < wDef.airSteps.length));

  if (canStart) {
    const isAir = !player.grounded;
    const kind = wantUpSlash ? 'up_slash' : isAir ? 'air' : 'ground';
    const stepList = kind === 'ground' ? wDef.steps : wDef.airSteps;
    const nextStep = kind === 'up_slash' ? 1 : isAir ? Math.min(wDef.airSteps.length, atk.airComboCount + 1) : atk.comboStep >= stepList.length ? 1 : atk.comboStep + 1;
    const stepCfg = stepList[nextStep - 1];
    const facing: 1 | -1 = input.moveX !== 0 ? (input.moveX > 0 ? 1 : -1) : player.facing;
    const totalDur = (stepCfg.windup + stepCfg.active + stepCfg.recovery) / speedScale;
    const isFinisher = kind === 'ground' && nextStep === stepList.length;
    Object.assign(atk, { active: true, phase: 'windup', kind, comboStep: nextStep, comboResetTimer: C.COMBO_RESET_WINDOW, timer: stepCfg.windup / speedScale, elapsed: 0, totalDuration: totalDur, facing, hitIds: [], hitbox: null });
    if (isAir && kind === 'air') atk.airComboCount = nextStep;
    player.facing = facing;
    player.stamina = Math.max(0, player.stamina - wDef.staminaCost);
    player.staminaRegenDelay = C.STAMINA_REGEN_DELAY;
    swingIntentAwarded.delete(player); swingWaveFired.delete(player); swingBounced.delete(player);
    consumeEmpowerFlag(player);
    events.push(
      { kind: 'consumed_attack_buffer' },
      { kind: 'swing', weapon: player.weapon, step: nextStep, heavy: stepCfg.heavyHitstop, isUpSlash: kind === 'up_slash', isFinisher },
      { kind: 'hud_dirty' }
    );
  }

  if (!atk.active) return;

  const stepList = atk.kind === 'ground' ? wDef.steps : wDef.airSteps;
  const stepCfg = stepList[Math.max(0, Math.min(stepList.length - 1, atk.comboStep - 1))];
  if ((atk.kind === 'air' || atk.kind === 'up_slash') && !player.grounded) {
    player.vy = Math.min(player.vy, C.AIR_HANG_MAX_VY);
  }

  atk.elapsed += dt;
  atk.timer -= dt;
  if (atk.phase === 'windup' && atk.timer <= 0) {
    atk.phase = 'active';
    atk.timer = stepCfg.active / speedScale;
    const isFinisher = atk.kind === 'ground' && atk.comboStep === stepList.length;
    if (atk.kind === 'ground' && player.grounded) {
      const opposing = input.moveX !== 0 && Math.sign(input.moveX) !== atk.facing;
      player.lungeVx = opposing ? 0 : atk.facing * (isFinisher ? WEAPON_LUNGE_FINISHER[player.weapon] : WEAPON_LUNGE_NORMAL[player.weapon]);
    }
    const vfxLife = Math.max(0.15, stepCfg.active + (isFinisher ? 0.11 : 0.08));
    slashVfxs.push({
      id: nextVfxId++, weapon: player.weapon, kind: atk.kind, comboStep: atk.comboStep,
      x: player.x + player.width * 0.5 + (atk.kind === 'up_slash' ? atk.facing * 8 : atk.facing * (wDef.id === 'spear' ? 14 : 18)),
      y: atk.kind === 'up_slash' ? player.y - 6 : player.y + player.height * 0.44,
      facing: atk.facing, reach: wDef.reach, life: vfxLife, maxLife: vfxLife,
      corrupted: getCorruptionPhase(player.corruption) === 'frenzy',
      enhanced: swingEmpowered.has(player), sweetSpot: false, isFinisher,
    });

    // Greatsword Step 3 vertical overhead slam floor sparks + stone dust ring
    if (player.weapon === 'greatsword' && isFinisher && player.grounded) {
      const impactX = player.x + player.width * 0.5 + atk.facing * 74;
      const impactY = player.y + player.height - 3;
      events.push(
        { kind: 'status_burst', x: impactX, y: impactY, color: '#fbbf24', count: 14 },
        { kind: 'status_burst', x: impactX, y: impactY, color: '#94a3b8', count: 10 },
        { kind: 'shockwave', wave: { x: impactX, y: impactY, radius: 8, maxRadius: 68, color: '#eab308', life: 0.28, maxLife: 0.28 } },
        { kind: 'trauma', amount: 0.28 }
      );
    }
    // Spear Step 3 pressurized white steam puff from brass shaft
    if (player.weapon === 'spear' && isFinisher) {
      events.push({ kind: 'status_burst', x: player.x + player.width * 0.5 + atk.facing * 10, y: player.y + player.height * 0.48, color: '#e2e8f0', count: 12 });
    }

    // Katana 3-seal Sword Intent Wave on ground combo step 3
    if (player.weapon === 'katana' && atk.kind === 'ground' && atk.comboStep === 3 && player.swordIntent >= player.maxSwordIntent) {
      player.swordIntent = 0;
      swingWaveFired.add(player);
      const waveLife = C.KATANA_WAVE_RANGE / C.KATANA_WAVE_SPEED;
      projectiles.push({
        id: nextVfxId++, owner: 'player', kind: 'sword_wave',
        x: player.x + player.width * 0.5 + atk.facing * 26, y: player.y + player.height * 0.44,
        vx: atk.facing * C.KATANA_WAVE_SPEED, vy: 0, radius: 26, life: waveLife, maxLife: waveLife,
        damage: wDef.baseDamage * stepCfg.damageMult * (1 + C.KATANA_WAVE_DMG_BONUS),
        staggerDamage: wDef.baseStagger * 1.6, corruptionGain: 0, facing: atk.facing, hitIds: [], color: '#f59e0b',
      });
      events.push(
        { kind: 'floating', x: player.x + player.width * 0.5, y: player.y - 22, text: 'KIẾM KHÍ!', color: '#fbbf24', scale: 1.15 },
        { kind: 'hitstop', duration: C.HITSTOP_HEAVY },
        { kind: 'trauma', amount: 0.34 },
        { kind: 'sfx', f0: 540, f1: 190, dur: 0.22, osc: 'sawtooth', vol: 0.1 },
        { kind: 'hud_dirty' }
      );
    }
  } else if (atk.phase === 'active' && atk.timer <= 0) {
    atk.phase = 'recovery';
    atk.timer = stepCfg.recovery / speedScale;
    atk.hitbox = null;
    swingEmpowered.delete(player);
  } else if (atk.phase === 'recovery' && atk.timer <= 0) {
    const finishedCombo = atk.kind === 'ground' && atk.comboStep >= stepList.length;
    Object.assign(atk, {
      active: false, phase: 'none', hitbox: null, elapsed: 0, totalDuration: 0,
      comboStep: finishedCombo ? 0 : atk.comboStep,
      comboResetTimer: finishedCombo ? 0 : C.COMBO_RESET_WINDOW,
      comboRecoveryTimer: finishedCombo ? wDef.comboEndLockout : atk.comboRecoveryTimer,
    });
    return;
  }

  if (atk.phase !== 'active') return;

  // Generous player-favoring hitbox: Up-Slash arcs high overhead; Air combo expands +20px height
  const hb: Rect = atk.kind === 'up_slash'
    ? { x: atk.facing > 0 ? player.x - 12 : player.x + player.width - wDef.reach * 0.96 + 12, y: player.y - 46, width: wDef.reach * 0.96, height: 82 }
    : { x: atk.facing > 0 ? player.x + player.width - 4 : player.x - wDef.reach + 4, y: player.y + (player.height - stepCfg.height) * 0.45 - (atk.kind === 'air' ? 10 : 0), width: wDef.reach, height: stepCfg.height + (atk.kind === 'air' ? 20 : 0) };
  atk.hitbox = hb;

  const pCenterX = player.x + player.width * 0.5;
  for (const d of dummies) {
    if (d.hp <= 0 || atk.hitIds.includes(d.id) || !rectsOverlap(hb, d)) continue;
    atk.hitIds.push(d.id);
    if (!player.grounded && (atk.kind === 'air' || atk.kind === 'up_slash') && !swingBounced.has(player) && player.airHitBounces < 3) {
      swingBounced.add(player); player.vy = -215; player.airHitBounces += 1;
    }

    let dmg = wDef.baseDamage * stepCfg.damageMult * (atk.kind === 'up_slash' ? 1.08 : 1);
    const stag = wDef.baseStagger * stepCfg.staggerMult;
    let kb = wDef.baseKnockback * stepCfg.knockbackMult;
    let heavy = stepCfg.heavyHitstop || swingEmpowered.has(player);
    let dmgColor = heavy ? '#fbbf24' : '#f8fafc';

    // Spear Sweet Spot: outer 40% (>= 76px from player center)
    if (player.weapon === 'spear' && wDef.sweetSpotMinDist) {
      if (Math.abs(d.x + d.width * 0.5 - pCenterX) >= wDef.sweetSpotMinDist) {
        dmg *= 1 + (wDef.sweetSpotDmgBonus ?? 0.25);
        kb *= 1.55;
        dmgColor = C.WARNING_COLORS.weakpoint;
        heavy = true;
        const latestVfx = slashVfxs[slashVfxs.length - 1];
        if (latestVfx && latestVfx.weapon === 'spear') latestVfx.sweetSpot = true;
        events.push(
          { kind: 'floating', x: d.x + d.width * 0.5, y: d.y - 24, text: 'ĐIỂM NGỌT', color: C.WARNING_COLORS.weakpoint, scale: 1.08 },
          { kind: 'status_burst', x: d.x + d.width * 0.5, y: d.y + d.height * 0.4, color: C.WARNING_COLORS.weakpoint, count: 10 },
          { kind: 'sfx_key', key: 'crit' }
        );
      }
    }

    // Katana: step 3 hit awards +1 Sword Intent
    if (player.weapon === 'katana' && atk.kind === 'ground' && atk.comboStep === 3 && !swingWaveFired.has(player) && !swingIntentAwarded.has(player)) {
      swingIntentAwarded.add(player);
      if (player.swordIntent < player.maxSwordIntent) {
        player.swordIntent += 1;
        events.push({ kind: 'floating', x: pCenterX, y: player.y - 18, text: `Kiếm Ý ${player.swordIntent}/3`, color: '#fbbf24', scale: 0.92 });
      }
    }

    // Greatsword: step 3 applies Armor Break (-20% DEF, +50% Stagger for 6s)
    if (player.weapon === 'greatsword' && atk.kind === 'ground' && atk.comboStep === 3) {
      applyStatus(d.statuses, 'armor_break', 1);
      events.push({ kind: 'floating', x: d.x + d.width * 0.5, y: d.y - 24, text: 'Nứt Giáp', color: C.WARNING_COLORS.weakpoint, scale: 0.95 });
    }

    applyDamageToDummy(
      player, d, dmg, stag, kb, atk.facing, heavy, dmgColor, events, progress,
      atk.kind === 'up_slash' ? 'up' : 'forward'
    );

    // Dual Blades: every hit stacks Bleed (max 5); step 4 detonates Blood Burst
    if (player.weapon === 'dualblades' && d.hp > 0) {
      applyStatus(d.statuses, 'bleed', 1);
      if (atk.kind === 'ground' && atk.comboStep === 4 && getStatusStacks(d.statuses, 'bleed') >= 5) {
        triggerBloodBurstIfReady(player, d, events, progress);
      }
    }
  }
}

export function resolvePlungeLanding(
  player: PlayerState, dummies: TestDummy[], slashVfxs: SlashVfx[], events: CombatEvent[],
  progress?: SkillProgressState
): void {
  Object.assign(player.attack, { plungeActive: false, active: false, phase: 'none', hitbox: null, comboResetTimer: C.COMBO_RESET_WINDOW });
  const cx = player.x + player.width * 0.5;
  const footY = player.y + player.height;
  const wDef = WEAPONS[player.weapon];

  slashVfxs.push({
    id: nextVfxId++, weapon: player.weapon, kind: 'plunge', comboStep: 1,
    x: cx, y: footY - 12, facing: player.facing, reach: C.PLUNGE_SHOCKWAVE_RADIUS,
    life: 0.24, maxLife: 0.24, corrupted: getCorruptionPhase(player.corruption) === 'frenzy',
    enhanced: swingEmpowered.has(player), sweetSpot: false,
  });
  events.push(
    { kind: 'shockwave', wave: { x: cx, y: footY - 6, radius: 14, maxRadius: C.PLUNGE_SHOCKWAVE_RADIUS, color: wDef.accentColor, life: 0.34, maxLife: 0.34 } },
    { kind: 'status_burst', x: cx, y: footY - 4, color: '#cbd5e1', count: 18 },
    { kind: 'hitstop', duration: C.HITSTOP_HEAVY }, { kind: 'trauma', amount: 0.56 }, { kind: 'sfx_key', key: 'plunge' }
  );

  for (const d of dummies) {
    if (d.hp <= 0) continue;
    const dx = d.x + d.width * 0.5 - cx;
    if (Math.hypot(dx, d.y + d.height * 0.5 - footY) > C.PLUNGE_SHOCKWAVE_RADIUS) continue;
    const dir: 1 | -1 = dx >= 0 ? 1 : -1;
    if (player.weapon === 'greatsword') {
      applyStatus(d.statuses, 'armor_break', 1);
      events.push({ kind: 'floating', x: d.x + d.width * 0.5, y: d.y - 24, text: 'Nứt Giáp', color: C.WARNING_COLORS.weakpoint, scale: 0.95 });
    }
    const plungeDmg = wDef.baseDamage * (player.weapon === 'greatsword' ? 1.85 : 1.45);
    applyDamageToDummy(player, d, plungeDmg, wDef.baseStagger * 2.25, wDef.baseKnockback * 1.2, dir, true, '#fbbf24', events, progress, 'plunge');
    if (player.weapon === 'dualblades' && d.hp > 0) {
      applyStatus(d.statuses, 'bleed', 1);
      if (getStatusStacks(d.statuses, 'bleed') >= 5) triggerBloodBurstIfReady(player, d, events, progress);
    }
  }
  swingEmpowered.delete(player);
}

export function stepDummyCombatAndStatuses(
  dummies: TestDummy[], player: PlayerState, projectiles: CombatProjectile[],
  aiModeOrBool: DummyAiMode | boolean, dt: number, events: CombatEvent[], progress?: SkillProgressState
): void {
  const aiMode: DummyAiMode = typeof aiModeOrBool === 'boolean' ? (aiModeOrBool ? 'normal' : 'off') : aiModeOrBool;
  const agg = aiMode === 'aggressive';
  const px = player.x + player.width * 0.5;
  const py = player.y + player.height * 0.5;

  for (const d of dummies) {
    if (d.hp <= 0) continue;
    if (d.stunTimer > 0) {
      d.stunTimer = Math.max(0, d.stunTimer - dt);
      if (d.stunTimer <= 0 && d.maxStagger > 0) d.stagger = d.maxStagger;
    }

    for (const t of tickStatuses(d.statuses, dt)) {
      d.hp = Math.max(0, d.hp - t.amount);
      if (d.hp <= 0) d.respawnTimer = C.DUMMY_RESPAWN_DELAY;
      const ix = d.x + d.width * 0.5;
      events.push(
        { kind: 'floating', x: ix + (Math.random() - 0.5) * 16, y: d.y - 4, text: `-${t.amount}`, color: t.color, scale: 0.88 },
        { kind: 'status_burst', x: ix, y: d.y + d.height * 0.45, color: t.particleColor, count: 4 }
      );
    }
    if (d.hp <= 0) continue;

    const tg = d.telegraph;
    if (!d.canTelegraphAttack || aiMode === 'off' || d.stunTimer > 0) {
      Object.assign(tg, { phase: 'idle', active: false, hitbox: null, comboLeft: 0 });
      continue;
    }

    const speedMult = getStatusSpeedMult(d.statuses);
    const dcx = d.x + d.width * 0.5; const dcy = d.y + d.height * 0.5;
    const dxToP = px - dcx; const dyToP = py - dcy; const dist = Math.hypot(dxToP, dyToP);

    if (d.type === 'aerial' && !player.inSafeZone && dist < 620 && tg.phase !== 'windup') {
      const desiredX = Math.max(d.patrolMinX - 180, Math.min(d.patrolMaxX + 180, px + (dxToP > 0 ? -150 : 150)));
      const diffX = desiredX - dcx;
      if (Math.abs(diffX) > 22) { d.vx = Math.sign(diffX) * (agg ? 105 : 80); d.facing = dxToP >= 0 ? 1 : -1; }
    }

    if (tg.phase === 'idle' || tg.phase === 'cooldown') {
      tg.cooldown -= dt * speedMult;
      const inRange = d.type === 'aerial' ? dist <= 560 : Math.abs(dxToP) <= 125 && Math.abs(dyToP) <= 92;
      if (tg.cooldown <= 0 && !player.inSafeZone && inRange) {
        const maxT = d.type === 'aerial' ? (agg ? 0.44 : 0.5) : (agg ? 0.34 : 0.42);
        const face: 1 | -1 = dxToP >= 0 ? 1 : -1;
        d.facing = face;
        Object.assign(tg, { phase: 'windup', active: true, hitPlayer: false, perfectDashed: false, glintPlayed: false, facing: face, maxTimer: maxT, timer: maxT, comboLeft: d.type !== 'aerial' && agg ? 1 : 0 });
      }
    } else if (tg.phase === 'windup') {
      tg.timer -= dt * speedMult;
      if (!tg.glintPlayed && tg.timer <= C.TELEGRAPH_GLINT_LEAD_TIME && tg.timer > 0) {
        tg.glintPlayed = true;
        events.push({ kind: 'sfx_key', key: d.type === 'aerial' ? 'glint_corruption' : 'glint_damage' });
      }
      if (tg.timer <= 0) {
        if (d.type === 'aerial') {
          const baseAng = Math.atan2(dyToP, dxToP);
          for (const off of agg ? [-0.19, 0.19] : [0]) {
            const ang = baseAng + off;
            projectiles.push({
              id: nextVfxId++, owner: 'enemy', kind: 'corruption_orb', x: dcx, y: dcy,
              vx: Math.cos(ang) * C.DUMMY_ORB_SPEED, vy: Math.sin(ang) * C.DUMMY_ORB_SPEED,
              radius: 13, life: 3.0, maxLife: 3.0, damage: C.DUMMY_ORB_DAMAGE, staggerDamage: 0,
              corruptionGain: C.DUMMY_ORB_CORRUPTION, facing: dxToP >= 0 ? 1 : -1, hitIds: [], color: C.WARNING_COLORS.corruption,
            });
          }
          events.push({ kind: 'sfx_key', key: 'enemy_orb' });
          Object.assign(tg, { phase: 'cooldown', active: false, cooldown: agg ? 1.9 : 2.7 });
        } else {
          d.knockbackX = tg.facing * 195;
          Object.assign(tg, { phase: 'active', timer: C.DUMMY_GROUND_ACTIVE, hitbox: { x: tg.facing > 0 ? d.x + d.width - 8 : d.x - 82 + 8, y: d.y + 8, width: 82, height: 44 } });
          events.push({ kind: 'sfx_key', key: 'enemy_slash' });
        }
      }
    } else if (tg.phase === 'active') {
      tg.timer -= dt;
      if (tg.hitbox) { tg.hitbox.x = tg.facing > 0 ? d.x + d.width - 8 : d.x - 82 + 8; tg.hitbox.y = d.y + 8; }
      if (tg.hitbox && !tg.hitPlayer && !tg.perfectDashed && !player.inSafeZone && rectsOverlap(tg.hitbox, player)) {
        if (tryTriggerPerfectDash(player, dcx, dcy, events, progress)) tg.perfectDashed = true;
        else if (player.invulnTimer <= 0 && !player.isDashing) {
          tg.hitPlayer = true;
          const defPen = getCorruptionPhase(player.corruption) === 'frenzy' ? 1 + C.CORRUPTION_FRENZY_DEF_PENALTY : 1;
          events.push({ kind: 'player_hurt', damage: Math.round(C.DUMMY_GROUND_SLASH_DMG * defPen), corruptionDelta: 0 });
        }
      }
      if (tg.timer <= 0) {
        if ((tg.comboLeft ?? 0) > 0 && !player.inSafeZone && Math.abs(px - dcx) <= 165) {
          const face: 1 | -1 = px >= dcx ? 1 : -1; d.facing = face;
          Object.assign(tg, { phase: 'windup', active: true, hitbox: null, hitPlayer: false, perfectDashed: false, glintPlayed: false, facing: face, maxTimer: 0.24, timer: 0.24, comboLeft: (tg.comboLeft ?? 1) - 1 });
        } else {
          Object.assign(tg, { phase: 'cooldown', active: false, hitbox: null, cooldown: agg ? 1.3 : 1.9, comboLeft: 0 });
        }
      }
    }
  }
}

export function stepProjectiles(
  projectiles: CombatProjectile[], player: PlayerState, dummies: TestDummy[],
  mapWidth: number, dt: number, events: CombatEvent[], progress?: SkillProgressState
): void {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0 || p.x < -60 || p.x > mapWidth + 60) { projectiles.splice(i, 1); continue; }

    const pRect: Rect = { x: p.x - p.radius, y: p.y - p.radius, width: p.radius * 2, height: p.radius * 2 };
    if (p.owner === 'player') {
      for (const d of dummies) {
        if (d.hp <= 0 || p.hitIds.includes(d.id) || !rectsOverlap(pRect, d)) continue;
        p.hitIds.push(d.id);
        applyDamageToDummy(player, d, p.damage, p.staggerDamage, 240, p.facing, true, '#fbbf24', events, progress);
      }
    } else if (!player.inSafeZone && rectsOverlap(pRect, player)) {
      if (tryTriggerPerfectDash(player, p.x, p.y, events, progress)) {
        projectiles.splice(i, 1);
      } else if (player.invulnTimer <= 0 && !player.isDashing) {
        const defPen = getCorruptionPhase(player.corruption) === 'frenzy' ? 1 + C.CORRUPTION_FRENZY_DEF_PENALTY : 1;
        events.push(
          { kind: 'player_hurt', damage: Math.round(p.damage * defPen), corruptionDelta: p.corruptionGain },
          { kind: 'status_burst', x: p.x, y: p.y, color: C.WARNING_COLORS.corruption, count: 14 }
        );
        projectiles.splice(i, 1);
      }
    }
  }
}

export function applyStatusToNearestDummy(
  player: PlayerState, dummies: TestDummy[], statusList: StatusType[], events: CombatEvent[]
): TestDummy | null {
  const px = player.x + player.width * 0.5; const py = player.y + player.height * 0.5;
  let nearest: TestDummy | null = null; let bestDist = Infinity;
  for (const d of dummies) {
    if (d.hp <= 0) continue;
    const dist = Math.hypot(d.x + d.width * 0.5 - px, d.y + d.height * 0.5 - py);
    if (dist < bestDist) { bestDist = dist; nearest = d; }
  }
  if (!nearest) return null;
  for (const st of statusList) applyStatus(nearest.statuses, st, st === 'bleed' ? 3 : st === 'burn' || st === 'poison' ? 2 : 1);
  events.push({ kind: 'floating', x: nearest.x + nearest.width * 0.5, y: nearest.y - 26, text: '5 Trạng Thái!', color: C.WARNING_COLORS.weakpoint, scale: 1.05 });
  return nearest;
}
