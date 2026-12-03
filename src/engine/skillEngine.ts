import * as C from '../config/constants';
import { WEAPONS } from '../config/weapons';
import { SKILL_BY_ID } from '../data/skills';
import { CombatProjectile } from '../types/combat';
import { PlayerState, Rect, TestDummy } from '../types/core';
import {
  ActiveSkillCast,
  MorphChoice,
  SkillProgressState,
  SkillVfxEntity,
} from '../types/skills';
import {
  addPlayerCorruption,
  applyDamageToDummy,
  CombatEvent,
  getCorruptionPhase,
  triggerBloodBurstIfReady,
} from './combat';
import { rectsOverlap } from './physics';
import {
  getSkillMpCost,
  getSlotSkillId,
  reduceAllSkillCooldowns,
  SKILL_MORPH_UNLOCK_LEVEL,
  ULTIMATE_CORRUPTION_COST,
} from './skillProgress';
import { applyStatus, consumeStatus, getStatusStacks, hasStatus } from './statusEngine';

export * from './skillProgress';

let nextSkillVfxId = 1000;

function createVfxBase(
  skillId: string,
  kind: SkillVfxEntity['kind'],
  x: number,
  y: number,
  facing: 1 | -1,
  corrupted: boolean,
  morph: MorphChoice | null,
  overrides: Partial<SkillVfxEntity>
): SkillVfxEntity {
  const life = overrides.life ?? 0.45;
  return {
    id: nextSkillVfxId++,
    skillId,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    width: 60,
    height: 60,
    radius: 36,
    facing,
    life,
    maxLife: life,
    delay: 0,
    damage: 24,
    stagger: 20,
    knockbackX: 160,
    color: '#38bdf8',
    secondaryColor: '#f59e0b',
    corrupted,
    morph,
    pierce: true,
    hitIds: [],
    ...overrides,
  };
}

export function tryCastSkillSlot(
  slotIndex: 0 | 1 | 2 | 3,
  player: PlayerState,
  dummies: TestDummy[],
  progress: SkillProgressState,
  cooldowns: Record<string, number>,
  skillVfxs: SkillVfxEntity[],
  groundY: number,
  events: CombatEvent[]
): boolean {
  if (player.corruptionStunTimer > 0 || player.isDashing || player.activeSkillCast) return false;

  const skillId = getSlotSkillId(progress, player.weapon, slotIndex);
  const def = SKILL_BY_ID[skillId];
  if (!def) return false;
  if ((cooldowns[skillId] ?? 0) > 0) return false;

  const freeByIntent = player.weapon === 'katana' && !def.isUltimate && player.swordIntent >= player.maxSwordIntent;
  const mpCost = getSkillMpCost(def, progress, freeByIntent);

  if (def.isUltimate) {
    if (player.resolve < def.resolveCost) {
      events.push({ kind: 'floating', x: player.x + player.width * 0.5, y: player.y - 16, text: 'Chưa đủ Chiến Ý!', color: '#f59e0b', scale: 0.9 });
      return false;
    }
    player.resolve = 0;
  } else {
    if (player.mp < mpCost) {
      events.push({ kind: 'floating', x: player.x + player.width * 0.5, y: player.y - 16, text: 'Thiếu Linh Khí!', color: '#38bdf8', scale: 0.9 });
      return false;
    }
    player.mp = Math.max(0, player.mp - mpCost);
    if (freeByIntent) player.swordIntent = 0;
  }

  // Cancel any normal attack into the skill cleanly
  Object.assign(player.attack, { active: false, phase: 'none', plungeActive: false, hitbox: null });
  cooldowns[skillId] = def.cooldown;

  const lvl = progress.levels[skillId] ?? 1;
  const morph = lvl >= SKILL_MORPH_UNLOCK_LEVEL ? (progress.selectedMorph[skillId] ?? null) : null;
  const lvlMult = 1 + (lvl - 1) * 0.12;
  const intentBoost = freeByIntent ? 1.3 : 1.0;
  const wDef = WEAPONS[player.weapon];
  const baseDmg = wDef.baseDamage * def.baseMultiplier * lvlMult * intentBoost;
  const baseStag = def.staggerPower * lvlMult * intentBoost;
  const corrupted = getCorruptionPhase(player.corruption) === 'frenzy';

  const cx = player.x + player.width * 0.5;
  const cy = player.y + player.height * 0.45;
  const f = player.facing;

  let castDuration = def.isUltimate ? 0.48 : 0.32;
  let lockedMovement = true;

  if (def.isUltimate) {
    // Law of Ash-Steam: Ultimate costs 0 MP, 100 Resolve, and adds +15% Corruption immediately
    addPlayerCorruption(player, ULTIMATE_CORRUPTION_COST, events, progress, true);
    events.push(
      { kind: 'floating', x: cx, y: player.y - 34, text: def.name.toUpperCase(), color: corrupted ? '#e879f9' : '#fde047', scale: 1.28 },
      { kind: 'hitstop', duration: C.HITSTOP_HEAVY },
      { kind: 'trauma', amount: 0.62 },
      { kind: 'zoom_punch', amount: 0.028 },
      { kind: 'sfx_key', key: 'ultimate' }
    );
  } else {
    events.push(
      { kind: 'floating', x: cx, y: player.y - 24, text: freeByIntent ? `${def.name} (Kiếm Ý!)` : def.name, color: corrupted ? '#e879f9' : '#f5e8ce', scale: 0.96 },
      { kind: 'sfx', f0: 420, f1: 180, dur: 0.15, osc: 'triangle', vol: 0.09 }
    );
  }

  // ==================== DISPATCH ALL 20 SKILLS + MORPH A/B ====================
  switch (skillId) {
    case 'katana_wave': {
      const isA = morph === 'A';
      const isB = morph === 'B';
      skillVfxs.push(createVfxBase(skillId, 'wave', cx + f * 26, cy, f, corrupted, morph, {
        vx: f * (isB ? 760 : 470), width: isA ? 76 : 56, height: isA ? 82 : 58, radius: isA ? 42 : 30,
        life: isB ? 0.46 : 0.72, damage: baseDmg, stagger: baseStag * (isB ? 2.0 : 1.0),
        color: isA ? '#f97316' : isB ? '#f59e0b' : '#38bdf8', secondaryColor: isA ? '#ef4444' : '#fef08a',
        statusOnHit: isA ? { type: 'burn', stacks: 2 } : undefined, heavy: isB,
      }));
      break;
    }
    case 'katana_dash': {
      const startX = cx;
      player.x = Math.max(16, Math.min(3140, player.x + f * 175));
      player.invulnTimer = Math.max(player.invulnTimer, 0.24);
      const midX = (startX + player.x + player.width * 0.5) * 0.5;
      skillVfxs.push(createVfxBase(skillId, 'afterimage_slash', midX, cy, f, corrupted, morph, {
        width: 190, height: 64, life: 0.24, damage: baseDmg, stagger: baseStag,
        color: morph === 'B' ? '#f59e0b' : '#38bdf8', grantIntentOnHit: morph === 'B' ? 2 : 0,
      }));
      if (morph === 'A') {
        skillVfxs.push(createVfxBase(skillId, 'afterimage_slash', startX, cy, f, corrupted, morph, {
          width: 135, height: 68, life: 0.24, delay: 0.35, damage: baseDmg * 0.72, stagger: baseStag * 0.7,
          color: '#38bdf8', secondaryColor: '#e0f2fe',
        }));
      }
      break;
    }
    case 'katana_ward': {
      const cleanse = morph === 'B' ? 22 : 12;
      player.corruption = Math.max(0, player.corruption - cleanse);
      if (morph === 'B') player.mp = Math.min(player.maxMp, player.mp + 15);
      events.push({ kind: 'floating', x: cx, y: player.y - 42, text: `-${cleanse}% Ô Nhiễm`, color: '#06b6d4', scale: 0.94 });
      skillVfxs.push(createVfxBase(skillId, 'ward_ring', cx, cy, f, corrupted, morph, {
        width: 190, height: 190, radius: morph === 'A' ? 112 : 96, life: 0.44,
        damage: baseDmg * (morph === 'A' ? 1.55 : 0.75), stagger: baseStag * (morph === 'A' ? 1.65 : 1.0),
        knockbackX: 340, color: morph === 'A' ? '#ef4444' : '#06b6d4', secondaryColor: '#f59e0b', heavy: morph === 'A',
      }));
      break;
    }
    case 'katana_flurry': {
      const frenzyExtra = morph === 'A' && corrupted ? 1.35 : 1.0;
      if (morph === 'B') reduceAllSkillCooldowns(cooldowns, 1.5, skillId);
      skillVfxs.push(createVfxBase(skillId, 'flurry_burst', cx + f * 58, cy, f, corrupted, morph, {
        width: 118, height: 74, life: 0.36, damage: (baseDmg * frenzyExtra) / 4, stagger: baseStag / 4,
        tickInterval: 0.08, tickTimer: 0, ticksLeft: 4, color: morph === 'A' ? '#a855f7' : '#38bdf8',
      }));
      break;
    }
    case 'katana_ult': {
      skillVfxs.push(createVfxBase(skillId, 'ult_cross', cx + f * 155, cy - 8, f, corrupted, null, {
        width: 310, height: 165, life: 0.56, damage: baseDmg / 2, stagger: baseStag / 2,
        tickInterval: 0.14, tickTimer: 0, ticksLeft: 2, color: '#f59e0b', secondaryColor: '#ef4444', heavy: true,
      }));
      break;
    }

    // ==================== GREATSWORD ====================
    case 'gs_cleave': {
      const isA = morph === 'A';
      const isB = morph === 'B';
      skillVfxs.push(createVfxBase(skillId, 'ground_wave', cx + f * 48, groundY - 24, f, corrupted, morph, {
        vx: f * (isA ? 370 : 290), width: 76, height: 56, life: isA ? 0.92 : 0.62,
        damage: baseDmg, stagger: baseStag * (isB ? 2.0 : 1.0), knockbackX: 250,
        color: isA ? '#f97316' : '#f59e0b', secondaryColor: '#fde047',
        statusOnHit: { type: isA ? 'burn' : 'armor_break', stacks: isA ? 2 : 1 }, heavy: true,
      }));
      // Always guarantee armor_break on cleave hit too via nearby splash if Morph A
      if (isA) {
        for (const d of dummies) {
          if (d.hp > 0 && Math.abs(d.x - (cx + f * 90)) < 160) applyStatus(d.statuses, 'armor_break', 1);
        }
      }
      break;
    }
    case 'gs_whirl': {
      castDuration = 0.84;
      lockedMovement = false;
      skillVfxs.push(createVfxBase(skillId, 'whirlwind', cx, cy, f, corrupted, morph, {
        width: 176, height: 96, radius: 92, life: 0.84, damage: baseDmg / 3, stagger: baseStag / 3,
        tickInterval: 0.26, tickTimer: 0, ticksLeft: 3, followPlayer: true,
        pullToPlayer: morph === 'A', bonusVsArmorBreak: morph === 'B' ? 0.4 : 0,
        color: morph === 'A' ? '#06b6d4' : '#f59e0b', secondaryColor: '#fde047', heavy: true,
      }));
      break;
    }
    case 'gs_bell': {
      player.vy = -310;
      if (morph === 'A') {
        player.corruption = Math.max(0, player.corruption - 15);
        events.push({ kind: 'floating', x: cx, y: player.y - 42, text: '-15% Ô Nhiễm', color: '#06b6d4', scale: 0.95 });
      }
      skillVfxs.push(createVfxBase(skillId, 'chime_wave', cx + f * 38, groundY - 22, f, corrupted, morph, {
        width: 220, height: 90, radius: 118, life: 0.42, damage: baseDmg, stagger: baseStag,
        knockbackX: 260, color: morph === 'A' ? '#06b6d4' : '#f59e0b', secondaryColor: '#fde047', heavy: true,
      }));
      if (morph === 'B') {
        skillVfxs.push(createVfxBase(skillId, 'bell_zone', cx + f * 48, groundY - 10, f, corrupted, morph, {
          width: 210, height: 60, radius: 105, life: 2.5, damage: baseDmg * 0.32, stagger: baseStag * 0.35,
          tickInterval: 0.8, tickTimer: 0.4, ticksLeft: 3, color: '#f59e0b', secondaryColor: '#ef4444',
        }));
      }
      break;
    }
    case 'gs_fortify': {
      player.fortifyTimer = 2.5;
      if (morph === 'A') player.guaranteedCritTimer = 4.0;
      if (morph === 'B') {
        player.mpRegenBoostTimer = 3.0;
        player.stamina = player.maxStamina;
      }
      events.push({ kind: 'floating', x: cx, y: player.y - 42, text: morph === 'A' ? 'Cương Khí · Chí Mạng!' : 'Cương Khí Bất Khuất!', color: '#f59e0b', scale: 1 });
      skillVfxs.push(createVfxBase(skillId, 'ward_ring', cx, cy, f, corrupted, morph, {
        width: 170, height: 120, radius: 92, life: 0.36, damage: baseDmg, stagger: baseStag,
        knockbackX: 340, color: '#f59e0b', secondaryColor: morph === 'A' ? '#ef4444' : '#38bdf8',
      }));
      break;
    }
    case 'gs_ult': {
      skillVfxs.push(createVfxBase(skillId, 'monolith', cx + f * 125, groundY - 290, f, corrupted, null, {
        vy: 1380, width: 112, height: 148, radius: 135, life: 0.95, damage: baseDmg, stagger: baseStag,
        knockbackX: 300, color: '#f59e0b', secondaryColor: '#dc2626',
        statusOnHit: { type: 'armor_break', stacks: 1 }, heavy: true,
      }));
      break;
    }

    // ==================== DUAL BLADES ====================
    case 'db_cross': {
      const isB = morph === 'B';
      if (isB) castDuration = 0.22;
      skillVfxs.push(createVfxBase(skillId, 'flurry_burst', cx + f * (isB ? 66 : 48), cy, f, corrupted, morph, {
        width: isB ? 132 : 96, height: 68, life: isB ? 0.28 : 0.35, damage: baseDmg / 3, stagger: baseStag / 3,
        tickInterval: isB ? 0.06 : 0.08, tickTimer: 0, ticksLeft: 3,
        color: morph === 'A' ? '#22c55e' : '#ef4444',
        statusOnHit: { type: morph === 'A' ? 'poison' : 'bleed', stacks: morph === 'A' ? 2 : 1 },
      }));
      // Ensure 3 total stacks of bleed on hit targets in front
      for (const d of dummies) {
        if (d.hp > 0 && Math.abs(d.x + d.width * 0.5 - (cx + f * 52)) < (isB ? 95 : 74)) {
          applyStatus(d.statuses, 'bleed', 3);
        }
      }
      break;
    }
    case 'db_detonate': {
      skillVfxs.push(createVfxBase(skillId, 'afterimage_slash', cx + f * 56, cy, f, corrupted, morph, {
        width: 118, height: 68, life: 0.28, damage: baseDmg, stagger: baseStag,
        color: '#ef4444', secondaryColor: morph === 'B' ? '#38bdf8' : '#fde047',
        detonateBleed: true, detonateSpread: morph === 'A', detonateSiphon: morph === 'B', heavy: true,
      }));
      break;
    }
    case 'db_step': {
      const bombX = cx;
      const bombY = cy + 6;
      player.x = Math.max(16, Math.min(3140, player.x - f * 135));
      player.invulnTimer = Math.max(player.invulnTimer, 0.26);
      if (morph === 'B') {
        player.guaranteedCritTimer = 2.0;
        events.push({ kind: 'floating', x: player.x + player.width * 0.5, y: player.y - 38, text: 'Ẩn Sát · Chí Mạng!', color: '#c084fc', scale: 0.96 });
      }
      skillVfxs.push(createVfxBase(skillId, 'smoke_bomb', bombX, bombY, f, corrupted, morph, {
        width: 136, height: 110, radius: 74, life: 0.9, damage: baseDmg, stagger: baseStag,
        color: morph === 'A' ? '#ef4444' : '#38bdf8', secondaryColor: '#e0f2fe',
        statusOnHit: { type: morph === 'A' ? 'bleed' : 'chill', stacks: morph === 'A' ? 2 : 1 },
      }));
      if (morph === 'A') {
        // Also chill enemies in smoke
        for (const d of dummies) {
          if (d.hp > 0 && Math.hypot(d.x + d.width * 0.5 - bombX, d.y + d.height * 0.5 - bombY) <= 85) {
            applyStatus(d.statuses, 'chill', 1);
          }
        }
      }
      break;
    }
    case 'db_knives': {
      const angles = [-0.2, 0, 0.2];
      for (const ang of angles) {
        skillVfxs.push(createVfxBase(skillId, 'dagger', cx + f * 18, cy, f, corrupted, morph, {
          vx: Math.cos(ang) * f * 580, vy: Math.sin(ang) * 580, width: 28, height: 14, radius: 14,
          life: morph === 'B' ? 1.15 : 0.65, damage: baseDmg * 0.46, stagger: baseStag * 0.45,
          pierce: morph === 'A' || morph === 'B', boomerang: morph === 'B', originX: cx,
          color: morph === 'B' ? '#f59e0b' : '#ef4444',
          statusOnHit: morph === 'A' ? { type: 'bleed', stacks: 1 } : undefined,
        }));
      }
      break;
    }
    case 'db_ult': {
      const targetX = cx + f * 135;
      player.x = Math.max(16, Math.min(3140, player.x + f * 140));
      player.invulnTimer = Math.max(player.invulnTimer, 0.42);
      skillVfxs.push(createVfxBase(skillId, 'ult_net', targetX, cy, f, corrupted, null, {
        width: 240, height: 140, life: 0.54, damage: baseDmg * 0.45, stagger: baseStag * 0.5,
        tickInterval: 0.16, tickTimer: 0, ticksLeft: 2,
        color: '#ef4444', secondaryColor: '#fef08a', statusOnHit: { type: 'bleed', stacks: 5 },
        detonateBleed: true, heavy: true,
      }));
      break;
    }

    // ==================== SPEAR ====================
    case 'sp_thrust': {
      const isB = morph === 'B';
      const dist = isB ? 185 : 140;
      const startX = cx;
      player.x = Math.max(16, Math.min(3140, player.x + f * dist));
      skillVfxs.push(createVfxBase(skillId, 'wave', cx + f * (dist * 0.55), cy, f, corrupted, 'B', {
        vx: f * (isB ? 420 : 260), width: 140, height: 42, life: 0.3,
        damage: baseDmg, stagger: baseStag * (isB ? 1.8 : 1.0), alwaysSweetSpot: true,
        color: morph === 'A' ? '#f97316' : '#f59e0b', secondaryColor: '#e0f2fe', heavy: true,
      }));
      if (morph === 'A') {
        for (let k = 0; k < 3; k++) {
          skillVfxs.push(createVfxBase(skillId, 'steam_trail', startX + f * (35 + k * 48), cy + 10, f, corrupted, morph, {
            width: 58, height: 44, radius: 32, life: 1.4, damage: baseDmg * 0.25, stagger: 6,
            tickInterval: 0.5, tickTimer: 0.1, ticksLeft: 2, color: '#f97316', secondaryColor: '#fde047',
            statusOnHit: { type: 'burn', stacks: 1 },
          }));
        }
      }
      break;
    }
    case 'sp_flurry': {
      skillVfxs.push(createVfxBase(skillId, 'flurry_burst', cx + f * 96, cy, f, corrupted, morph, {
        width: 156, height: 50, life: 0.42, damage: baseDmg / 5, stagger: baseStag / 5,
        tickInterval: 0.075, tickTimer: 0, ticksLeft: 5,
        pushToSweetSpot: morph === 'A',
        statusOnHit: morph === 'B' ? { type: 'chill', stacks: 1 } : undefined,
        color: morph === 'B' ? '#38bdf8' : '#f59e0b',
      }));
      break;
    }
    case 'sp_chime': {
      player.corruption = Math.max(0, player.corruption - 12);
      events.push({ kind: 'floating', x: cx, y: player.y - 42, text: '-12% Ô Nhiễm', color: '#06b6d4', scale: 0.94 });
      for (const delay of [0, 0.18]) {
        skillVfxs.push(createVfxBase(skillId, 'chime_wave', cx, cy, f, corrupted, morph, {
          width: 240, height: 160, radius: 132, life: 0.34, delay,
          damage: baseDmg * 0.55, stagger: baseStag * 0.6, knockbackX: 290,
          destroyEnemyProjectiles: morph === 'A',
          statusOnHit: morph === 'B' ? { type: 'armor_break', stacks: 1 } : undefined,
          color: morph === 'A' ? '#06b6d4' : '#f59e0b', secondaryColor: '#fef08a',
        }));
      }
      break;
    }
    case 'sp_vault': {
      player.vy = -440;
      player.vx = -f * 260;
      player.grounded = false;
      const stakeX = Math.max(40, Math.min(3160, cx + f * 120));
      skillVfxs.push(createVfxBase(skillId, 'spear_stake', stakeX, groundY - 12, f, corrupted, morph, {
        width: 112, height: 76, radius: 74, life: morph === 'A' ? 2.1 : 0.48,
        damage: morph === 'A' ? baseDmg * 0.42 : baseDmg, stagger: baseStag,
        tickInterval: morph === 'A' ? 0.65 : undefined, tickTimer: 0, ticksLeft: morph === 'A' ? 3 : 1,
        alwaysSweetSpot: morph === 'B', color: morph === 'A' ? '#06b6d4' : '#f59e0b', secondaryColor: '#fef08a', heavy: true,
      }));
      break;
    }
    case 'sp_ult': {
      skillVfxs.push(createVfxBase(skillId, 'ult_beam', cx + f * 24, cy, f, corrupted, null, {
        width: 640, height: 84, life: 0.64, damage: baseDmg / 3, stagger: baseStag / 3,
        tickInterval: 0.16, tickTimer: 0, ticksLeft: 3,
        color: '#f59e0b', secondaryColor: '#38bdf8', alwaysSweetSpot: true, heavy: true,
      }));
      break;
    }
  }

  player.activeSkillCast = {
    skillId,
    timer: 0,
    duration: castDuration,
    dashCancelableAfter: castDuration * 0.45,
    lockedMovement,
  };
  events.push({ kind: 'hud_dirty' });
  return true;
}

export function canDashCancelSkill(cast: ActiveSkillCast | null): boolean {
  return cast !== null && cast.timer >= cast.dashCancelableAfter;
}

export function stepSkillVfxs(
  skillVfxs: SkillVfxEntity[],
  player: PlayerState,
  dummies: TestDummy[],
  projectiles: CombatProjectile[],
  progress: SkillProgressState,
  groundY: number,
  mapWidth: number,
  dt: number,
  events: CombatEvent[]
): void {
  // Step active skill cast lock timer & player skill buff timers
  player.fortifyTimer = Math.max(0, player.fortifyTimer - dt);
  player.guaranteedCritTimer = Math.max(0, player.guaranteedCritTimer - dt);
  if (player.mpRegenBoostTimer > 0) {
    player.mpRegenBoostTimer = Math.max(0, player.mpRegenBoostTimer - dt);
    player.mp = Math.min(player.maxMp, player.mp + 14 * dt);
    player.stamina = Math.min(player.maxStamina, player.stamina + 30 * dt);
  }
  if (player.activeSkillCast) {
    player.activeSkillCast.timer += dt;
    if (player.activeSkillCast.timer >= player.activeSkillCast.duration) {
      player.activeSkillCast = null;
    }
  }

  for (let i = skillVfxs.length - 1; i >= 0; i--) {
    const v = skillVfxs[i];
    if (v.delay > 0) {
      v.delay -= dt;
      continue;
    }

    v.life -= dt;
    if (v.followPlayer) {
      v.x = player.x + player.width * 0.5;
      v.y = player.y + player.height * 0.48;
    } else {
      v.x += v.vx * dt;
      v.y += v.vy * dt;
    }

    // Boomerang reversal for Dual Blades Morph B
    if (v.boomerang && !v.returned && v.originX !== undefined && Math.abs(v.x - v.originX) >= 240) {
      v.returned = true;
      v.vx = -v.vx;
      v.vy = -v.vy * 0.6;
      v.hitIds = [];
    }

    // Monolith slams onto groundY and stops
    if (v.kind === 'monolith' && v.y + v.height * 0.5 >= groundY) {
      v.y = groundY - v.height * 0.5;
      if (v.vy > 0) {
        v.vy = 0;
        events.push(
          { kind: 'shockwave', wave: { x: v.x, y: groundY - 6, radius: 20, maxRadius: 175, color: v.corrupted ? '#c084fc' : '#f59e0b', life: 0.4, maxLife: 0.4 } },
          { kind: 'trauma', amount: 0.68 },
          { kind: 'sfx', f0: 110, f1: 38, dur: 0.3, osc: 'square', vol: 0.13 }
        );
      }
    }

    if (v.life <= 0 || v.x < -120 || v.x > mapWidth + 120) {
      skillVfxs.splice(i, 1);
      continue;
    }

    // Destroy enemy projectiles inside Spear Chime Morph A ring
    if (v.destroyEnemyProjectiles) {
      for (let pi = projectiles.length - 1; pi >= 0; pi--) {
        const pr = projectiles[pi];
        if (pr.owner === 'enemy' && Math.hypot(pr.x - v.x, pr.y - v.y) <= v.radius + pr.radius) {
          events.push({ kind: 'status_burst', x: pr.x, y: pr.y, color: '#06b6d4', count: 8 });
          projectiles.splice(pi, 1);
        }
      }
    }

    // Multi-tick reset
    let shouldCheckHit = true;
    if (v.tickInterval !== undefined && v.ticksLeft !== undefined) {
      if (v.ticksLeft <= 0) {
        shouldCheckHit = false;
      } else {
        v.tickTimer = (v.tickTimer ?? 0) - dt;
        if (v.tickTimer <= 0) {
          v.tickTimer += v.tickInterval;
          v.ticksLeft -= 1;
          v.hitIds = [];
        } else {
          shouldCheckHit = false;
        }
      }
    }
    if (!shouldCheckHit) continue;

    const hitbox: Rect = v.kind === 'ult_beam'
      ? { x: v.facing > 0 ? v.x : v.x - v.width, y: v.y - v.height * 0.5, width: v.width, height: v.height }
      : { x: v.x - v.width * 0.5, y: v.y - v.height * 0.5, width: v.width, height: v.height };

    for (const d of dummies) {
      if (d.hp <= 0 || v.hitIds.includes(d.id) || !rectsOverlap(hitbox, d)) continue;
      v.hitIds.push(d.id);

      let dmg = v.damage;
      let dmgColor = v.corrupted ? '#e879f9' : v.color;
      if (v.alwaysSweetSpot) {
        dmg *= 1.25;
        dmgColor = C.WARNING_COLORS.weakpoint;
      }
      if (v.bonusVsArmorBreak && hasStatus(d.statuses, 'armor_break')) {
        dmg *= 1 + v.bonusVsArmorBreak;
      }

      const hitDir: 1 | -1 = d.x + d.width * 0.5 >= v.x ? 1 : -1;
      applyDamageToDummy(player, d, dmg, v.stagger, v.knockbackX, v.facing || hitDir, Boolean(v.heavy), dmgColor, events, progress);

      if (v.statusOnHit && d.hp > 0) {
        applyStatus(d.statuses, v.statusOnHit.type, v.statusOnHit.stacks);
      }
      if (v.grantIntentOnHit && player.weapon === 'katana') {
        player.swordIntent = Math.min(player.maxSwordIntent, player.swordIntent + v.grantIntentOnHit);
        events.push({ kind: 'floating', x: player.x + player.width * 0.5, y: player.y - 22, text: `Kiếm Ý ${player.swordIntent}/3`, color: '#fbbf24', scale: 0.92 });
      }
      if (v.pullToPlayer && d.hp > 0) {
        const toward = player.x + player.width * 0.5 - (d.x + d.width * 0.5);
        d.knockbackX = Math.sign(toward) * 185;
      }
      if (v.pushToSweetSpot && d.hp > 0) {
        const targetDist = 104;
        const curDist = Math.abs(d.x + d.width * 0.5 - (player.x + player.width * 0.5));
        if (curDist < targetDist) d.knockbackX = v.facing * 240;
      }

      // Instant Bleed detonation (db_detonate or db_ult)
      if (v.detonateBleed && d.hp > 0) {
        const stacks = getStatusStacks(d.statuses, 'bleed');
        if (stacks >= 5 && v.skillId === 'db_ult') {
          triggerBloodBurstIfReady(player, d, events, progress);
        } else if (stacks > 0 && v.skillId === 'db_detonate') {
          consumeStatus(d.statuses, 'bleed');
          const burst = Math.round(WEAPONS.dualblades.baseDamage * 0.72 * stacks);
          applyDamageToDummy(player, d, burst, stacks * 7, 190, v.facing, true, C.WARNING_COLORS.damage, events, progress);
          events.push({ kind: 'floating', x: d.x + d.width * 0.5, y: d.y - 32, text: `HUYẾT TẾ x${stacks}!`, color: C.WARNING_COLORS.damage, scale: 1.2 });
          if (v.detonateSiphon) {
            player.mp = Math.min(player.maxMp, player.mp + stacks * 5);
            player.corruption = Math.max(0, player.corruption - stacks * 3);
          }
          if (v.detonateSpread) {
            for (const other of dummies) {
              if (other.id !== d.id && other.hp > 0 && Math.hypot(other.x - d.x, other.y - d.y) <= 165) {
                applyDamageToDummy(player, other, Math.round(burst * 0.65), 14, 140, v.facing, false, '#f87171', events, progress);
              }
            }
          }
        }
      }

      if (!v.pierce) {
        skillVfxs.splice(i, 1);
        break;
      }
    }
  }
}
