import { WARNING_COLORS } from '../config/constants';
import { getEnhanceVisualTier, getRarityConfig, RarityTier } from '../config/rarities';
import { AttackMoveKind, SlashVfx, WeaponType } from '../types/combat';
import { AttackState, PlayerState } from '../types/core';

export type AnimPhaseName = 'idle' | 'windup' | 'swing' | 'recovery';

export interface LiveSmearSpec {
  startAngle: number;
  endAngle: number;
  radius: number;
  thickness: number;
  scale: number;
  isFinisher: boolean;
  isSpin: boolean;
  isDoubleX: boolean;
  isThrust: boolean;
  thrustLen: number;
  thrustAngle: number;
  steamPuff: boolean;
}

export interface WeaponAnimPose {
  phase: AnimPhaseName;
  progress: number;
  bodyDropY: number;
  bodyLean: number;
  spinScaleX: number;
  handX: number;
  handY: number;
  weaponAngle: number;
  offhandAngle: number;
  thrustOffset: number;
  cloakImpulse: number;
  smear: LiveSmearSpec | null;
}

interface SwingProfile {
  prepAngle: number;
  endAngle: number;
  offPrepAngle?: number;
  offEndAngle?: number;
  prepDropY: number;
  swingDropY: number;
  prepLean: number;
  swingLean: number;
  cloakImpulse: number;
  thrustMax?: number;
  smearRadius: number;
  smearThickness: number;
  scale: number;
  isFinisher?: boolean;
  isSpin?: boolean;
  isDoubleX?: boolean;
  isThrust?: boolean;
  doubleThrust?: boolean;
  steamPuff?: boolean;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function getNormalizedAttackProgress(attack: AttackState): number {
  if (!attack.active) return 0;
  if (attack.totalDuration > 0.0001) {
    return clamp01(attack.elapsed / attack.totalDuration);
  }
  if (attack.phase === 'windup') return 0.12;
  if (attack.phase === 'active') return 0.38;
  if (attack.phase === 'recovery') return 0.78;
  return 0;
}

export function getPhaseFromProgress(t: number): AnimPhaseName {
  if (t <= 0) return 'idle';
  if (t < 0.22) return 'windup';
  if (t < 0.55) return 'swing';
  return 'recovery';
}

export function isWeaponFinisherStep(weapon: WeaponType, kind: AttackMoveKind, comboStep: number): boolean {
  if (kind !== 'ground') return false;
  return weapon === 'dualblades' ? comboStep === 4 : comboStep === 3;
}

function getSwingProfile(weapon: WeaponType, kind: AttackMoveKind, step: number): SwingProfile {
  if (kind === 'plunge') return { prepAngle: -1.9, endAngle: Math.PI * 0.5, prepDropY: -3, swingDropY: 2, prepLean: 0.08, swingLean: 0.16, cloakImpulse: -14, smearRadius: 56, smearThickness: 18, scale: 1.15 };
  if (kind === 'up_slash') {
    if (weapon === 'spear') return { prepAngle: -0.96, endAngle: -0.96, prepDropY: 3.5, swingDropY: -3.5, prepLean: -0.08, swingLean: 0.12, cloakImpulse: -8, thrustMax: 28, smearRadius: 112, smearThickness: 14, scale: 1.12, isThrust: true };
    return { prepAngle: 1.02, endAngle: -2.38, prepDropY: 4, swingDropY: -3, prepLean: 0.06, swingLean: -0.14, cloakImpulse: -12, smearRadius: weapon === 'greatsword' ? 92 : weapon === 'dualblades' ? 56 : 74, smearThickness: weapon === 'greatsword' ? 24 : 16, scale: 1.18 };
  }
  if (weapon === 'katana') {
    if (step === 1) return { prepAngle: -1.55, endAngle: 0.92, prepDropY: 2.5, swingDropY: 3.5, prepLean: -0.1, swingLean: 0.17, cloakImpulse: 6, smearRadius: 68, smearThickness: 14, scale: 1.0 };
    if (step === 2) return { prepAngle: 1.32, endAngle: -1.24, prepDropY: 4, swingDropY: -2.5, prepLean: 0.12, swingLean: -0.1, cloakImpulse: -13, smearRadius: 72, smearThickness: 15, scale: 1.05 };
    return { prepAngle: -2.15, endAngle: 0.28, prepDropY: 6.5, swingDropY: 5, prepLean: -0.16, swingLean: 0.24, cloakImpulse: 12, smearRadius: 96, smearThickness: 22, scale: 1.4, isFinisher: true };
  }
  if (weapon === 'greatsword') {
    if (step === 1) return { prepAngle: -2.25, endAngle: 0.55, prepDropY: 3.5, swingDropY: 4, prepLean: -0.16, swingLean: 0.22, cloakImpulse: 9, smearRadius: 92, smearThickness: 24, scale: 1.05 };
    if (step === 2) return { prepAngle: 1.48, endAngle: -1.78, prepDropY: 5.5, swingDropY: -3, prepLean: 0.14, swingLean: -0.16, cloakImpulse: -14, smearRadius: 96, smearThickness: 26, scale: 1.1 };
    return { prepAngle: -2.52, endAngle: 0.96, prepDropY: -3, swingDropY: 7, prepLean: -0.22, swingLean: 0.28, cloakImpulse: -10, smearRadius: 118, smearThickness: 32, scale: 1.4, isFinisher: true };
  }
  if (weapon === 'dualblades') {
    if (step === 1) return { prepAngle: -1.38, endAngle: 0.78, offPrepAngle: 2.35, offEndAngle: 2.05, prepDropY: 2, swingDropY: 2.5, prepLean: -0.06, swingLean: 0.16, cloakImpulse: 5, smearRadius: 52, smearThickness: 12, scale: 1.0 };
    if (step === 2) return { prepAngle: 0.65, endAngle: 0.22, offPrepAngle: 1.38, offEndAngle: -1.12, prepDropY: 3, swingDropY: -1, prepLean: 0.08, swingLean: 0.12, cloakImpulse: -8, smearRadius: 54, smearThickness: 12, scale: 1.02 };
    if (step === 3) return { prepAngle: -1.45, endAngle: 0.88, offPrepAngle: 1.42, offEndAngle: -0.88, prepDropY: 3.5, swingDropY: 3, prepLean: -0.08, swingLean: 0.2, cloakImpulse: 8, smearRadius: 58, smearThickness: 15, scale: 1.1, isDoubleX: true };
    return { prepAngle: -1.6, endAngle: 1.4, offPrepAngle: 1.5, offEndAngle: -1.5, prepDropY: 4.5, swingDropY: 2, prepLean: -0.1, swingLean: 0.18, cloakImpulse: 14, smearRadius: 74, smearThickness: 20, scale: 1.4, isFinisher: true, isSpin: true };
  }
  if (step === 1) return { prepAngle: -0.05, endAngle: 0.0, prepDropY: 2.5, swingDropY: 3, prepLean: -0.08, swingLean: 0.16, cloakImpulse: 6, thrustMax: 24, smearRadius: 112, smearThickness: 12, scale: 1.0, isThrust: true };
  if (step === 2) return { prepAngle: -0.17, endAngle: 0.14, prepDropY: 2, swingDropY: 3, prepLean: -0.06, swingLean: 0.18, cloakImpulse: 7, thrustMax: 26, smearRadius: 118, smearThickness: 13, scale: 1.05, isThrust: true, doubleThrust: true };
  return { prepAngle: -0.04, endAngle: 0.0, prepDropY: 6.5, swingDropY: 5.5, prepLean: -0.14, swingLean: 0.26, cloakImpulse: 13, thrustMax: 36, smearRadius: 142, smearThickness: 18, scale: 1.4, isFinisher: true, isThrust: true, steamPuff: true };
}

function computeSkillAnimPose(skillId: string, t: number, time: number): WeaponAnimPose {
  const phase = getPhaseFromProgress(t);
  // Raise high: Wards, Fortify, Bell Chime
  if (skillId === 'katana_ward' || skillId === 'gs_fortify' || skillId === 'sp_chime') {
    const lift = t < 0.25 ? easeOutCubic(t / 0.25) : 1 - clamp01((t - 0.72) / 0.28);
    return {
      phase, progress: t, bodyDropY: -2 * lift, bodyLean: -0.08 * lift, spinScaleX: 1,
      handX: 2, handY: -12 * lift, weaponAngle: lerp(-0.15, -1.52, lift), offhandAngle: -1.1 * lift,
      thrustOffset: 0, cloakImpulse: -10 * lift, smear: null,
    };
  }
  // Full 360-degree spin: Whirlwind, Flurry, Cross-Slash, Phantom Ult
  if (skillId === 'gs_whirl' || skillId === 'db_cross' || skillId === 'db_ult' || skillId === 'katana_flurry') {
    const spins = skillId === 'gs_whirl' || skillId === 'db_ult' ? 3 : 2;
    const spinVal = Math.cos(t * Math.PI * 2 * spins);
    const spinScaleX = Math.abs(spinVal) < 0.22 ? (spinVal >= 0 ? 0.22 : -0.22) : spinVal;
    return {
      phase, progress: t, bodyDropY: 3.5, bodyLean: 0.14, spinScaleX,
      handX: 6, handY: -1, weaponAngle: Math.sin(time * 28) * 0.45, offhandAngle: -Math.sin(time * 28) * 0.55,
      thrustOffset: 6, cloakImpulse: 12,
      smear: t > 0.1 && t < 0.88 ? {
        startAngle: -Math.PI, endAngle: Math.PI, radius: skillId === 'gs_whirl' ? 104 : 68,
        thickness: skillId === 'gs_whirl' ? 24 : 16, scale: 1.25, isFinisher: true, isSpin: true,
        isDoubleX: false, isThrust: false, thrustLen: 0, thrustAngle: 0, steamPuff: false,
      } : null,
    };
  }
  // Low crouched charge / piercing rail-steam lance / iaido flash
  if (skillId === 'sp_ult' || skillId === 'sp_thrust' || skillId === 'katana_ult' || skillId === 'katana_dash') {
    const snap = t < 0.24 ? 0 : easeOutCubic(clamp01((t - 0.24) / 0.28));
    const charge = t < 0.24 ? t / 0.24 : 1 - snap * 0.35;
    return {
      phase, progress: t, bodyDropY: 6 * charge + 3 * snap, bodyLean: lerp(-0.16, 0.28, snap), spinScaleX: 1,
      handX: lerp(-5, 10, snap), handY: 2, weaponAngle: skillId.startsWith('sp_') ? 0 : lerp(-1.85, 0.35, snap),
      offhandAngle: 0, thrustOffset: skillId.startsWith('sp_') ? lerp(-10, 34, snap) : 0,
      cloakImpulse: lerp(-6, 15, snap), smear: null,
    };
  }
  // Leaping overhead slam: Bell Drop, Monolith Ult, Ground Cleave, Spear Vault
  if (skillId === 'gs_bell' || skillId === 'gs_ult' || skillId === 'gs_cleave' || skillId === 'sp_vault') {
    const arcLift = t < 0.32 ? -9 * Math.sin((t / 0.32) * Math.PI * 0.5) : lerp(-9, 6, easeOutCubic(clamp01((t - 0.32) / 0.28)));
    const slamT = clamp01((t - 0.26) / 0.3);
    return {
      phase, progress: t, bodyDropY: arcLift, bodyLean: lerp(-0.22, 0.26, easeOutCubic(slamT)), spinScaleX: 1,
      handX: lerp(-4, 8, slamT), handY: lerp(-10, 4, slamT), weaponAngle: lerp(-2.48, 0.94, easeOutCubic(slamT)),
      offhandAngle: 0, thrustOffset: 0, cloakImpulse: t < 0.32 ? -12 : 11, smear: null,
    };
  }
  // Swift projectile / flurry cast: katana_wave, db_knives, db_detonate, db_step, sp_flurry
  const snap = easeOutCubic(clamp01((t - 0.16) / 0.34));
  return {
    phase, progress: t, bodyDropY: 3 * (1 - snap * 0.4), bodyLean: lerp(-0.1, 0.2, snap), spinScaleX: 1,
    handX: lerp(-2, 9, snap), handY: 0, weaponAngle: lerp(-1.2, 0.52, snap), offhandAngle: lerp(1.1, -0.5, snap),
    thrustOffset: skillId === 'sp_flurry' ? Math.sin(t * Math.PI * 6) * 16 + 10 : 0, cloakImpulse: 8 * snap, smear: null,
  };
}

export function computeWeaponAnimPose(player: PlayerState, time: number): WeaponAnimPose {
  if (player.activeSkillCast) {
    const sc = player.activeSkillCast;
    const t = clamp01(1 - sc.timer / Math.max(0.05, sc.duration));
    return computeSkillAnimPose(sc.skillId, t, time);
  }

  const atk = player.attack;
  if (!atk.active) {
    return {
      phase: 'idle', progress: 0, bodyDropY: 0, bodyLean: 0, spinScaleX: 1,
      handX: 0, handY: 0, weaponAngle: 0, offhandAngle: 0, thrustOffset: 0, cloakImpulse: 0, smear: null,
    };
  }

  if (atk.plungeActive) {
    return {
      phase: 'swing', progress: 0.45, bodyDropY: 0, bodyLean: 0.14, spinScaleX: 1,
      handX: 2, handY: 2, weaponAngle: Math.PI * 0.5, offhandAngle: Math.PI * 0.5,
      thrustOffset: 4, cloakImpulse: -16, smear: null,
    };
  }

  const t = getNormalizedAttackProgress(atk);
  const phase = getPhaseFromProgress(t);
  const prof = getSwingProfile(player.weapon, atk.kind, atk.comboStep);

  let weaponAngle = 0;
  let offhandAngle = 0;
  let bodyDropY = 0;
  let bodyLean = 0;
  let thrustOffset = 0;
  let spinScaleX = 1;
  let handX = 0;
  let handY = 0;
  let cloakImpulse = 0;
  let smear: LiveSmearSpec | null = null;

  if (phase === 'windup') {
    const u = easeOutCubic(t / 0.22);
    weaponAngle = lerp(0, prof.prepAngle, u);
    offhandAngle = lerp(0, prof.offPrepAngle ?? 0, u);
    bodyDropY = lerp(0, prof.prepDropY, u);
    bodyLean = lerp(0, prof.prepLean, u);
    thrustOffset = prof.thrustMax ? lerp(0, -10, u) : 0;
    handX = lerp(0, -5, u);
    cloakImpulse = -prof.cloakImpulse * 0.35 * u;
  } else if (phase === 'swing') {
    const u = clamp01((t - 0.22) / 0.33);
    const snap = easeOutBack(u);
    if (prof.doubleThrust) {
      // Rapid 2-hit spear thrust: high poke first half, low poke second half
      const firstHalf = u < 0.5;
      const subU = firstHalf ? u * 2 : (u - 0.5) * 2;
      const poke = Math.sin(subU * Math.PI);
      weaponAngle = firstHalf ? prof.prepAngle : prof.endAngle;
      thrustOffset = lerp(-6, prof.thrustMax ?? 26, poke);
    } else {
      weaponAngle = lerp(prof.prepAngle, prof.endAngle, clamp01(snap));
      offhandAngle = lerp(prof.offPrepAngle ?? 0, prof.offEndAngle ?? 0, clamp01(snap));
      thrustOffset = prof.thrustMax ? lerp(-10, prof.thrustMax, easeOutCubic(u)) : 0;
    }
    bodyDropY = lerp(prof.prepDropY, prof.swingDropY, easeOutCubic(u));
    bodyLean = lerp(prof.prepLean, prof.swingLean, easeOutCubic(u));
    handX = lerp(-5, 7, easeOutCubic(u));
    handY = atk.kind === 'up_slash' ? lerp(3, -8, easeOutCubic(u)) : 0;
    cloakImpulse = prof.cloakImpulse * (1 - u * 0.25);

    if (prof.isSpin) {
      const sv = Math.cos(u * Math.PI * 2);
      spinScaleX = Math.abs(sv) < 0.22 ? (sv >= 0 ? 0.22 : -0.22) : sv;
    }

    smear = {
      startAngle: prof.prepAngle,
      endAngle: weaponAngle,
      radius: prof.smearRadius,
      thickness: prof.smearThickness,
      scale: prof.scale,
      isFinisher: Boolean(prof.isFinisher),
      isSpin: Boolean(prof.isSpin),
      isDoubleX: Boolean(prof.isDoubleX),
      isThrust: Boolean(prof.isThrust),
      thrustLen: prof.smearRadius,
      thrustAngle: weaponAngle,
      steamPuff: Boolean(prof.steamPuff),
    };
  } else {
    // Recovery (0.55 -> 1.00): hold follow-through briefly then ease back cleanly
    const u = easeOutCubic(clamp01((t - 0.55) / 0.45));
    const hold = Math.max(0, (u - 0.25) / 0.75);
    weaponAngle = lerp(prof.endAngle, prof.endAngle * 0.28, hold);
    offhandAngle = lerp(prof.offEndAngle ?? 0, 0, hold);
    bodyDropY = lerp(prof.swingDropY, 0, hold);
    bodyLean = lerp(prof.swingLean, 0, hold);
    thrustOffset = prof.thrustMax ? lerp(prof.thrustMax * 0.75, 0, hold) : 0;
    handX = lerp(7, 0, hold);
    cloakImpulse = prof.cloakImpulse * (1 - u) * 0.7;
  }

  return {
    phase, progress: t, bodyDropY, bodyLean, spinScaleX,
    handX, handY, weaponAngle, offhandAngle, thrustOffset, cloakImpulse, smear,
  };
}

export function drawLiveWeaponSmear(
  ctx: CanvasRenderingContext2D,
  smear: LiveSmearSpec,
  weapon: WeaponType,
  corrupted: boolean,
  enhanced: boolean,
  rarity: RarityTier = 2,
  enhance = 0
): void {
  const rcfg = getRarityConfig(rarity);
  const eTier = getEnhanceVisualTier(enhance);
  const doubleRim = eTier >= 2;
  const reachMult = eTier === 3 ? 1.15 : 1.0;
  const accent = corrupted
    ? '#c084fc'
    : doubleRim
      ? rcfg.color
      : enhanced
        ? '#fde047'
        : weapon === 'dualblades' ? '#ef4444' : weapon === 'greatsword' ? '#f59e0b' : '#38bdf8';
  const rimSecondary = rcfg.secondaryColor ?? '#fef08a';
  const core = '#ffffff';
  ctx.save();
  ctx.globalAlpha = smear.isFinisher || doubleRim ? 0.94 : 0.78;

  if (smear.isThrust) {
    ctx.rotate(smear.thrustAngle);
    const len = smear.thrustLen * 0.78 * reachMult;
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, accent);
    g.addColorStop(1, core);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -smear.thickness * 0.35);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, smear.thickness * 0.35);
    ctx.closePath();
    ctx.fill();
    if (doubleRim) {
      ctx.strokeStyle = rimSecondary;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(6, -smear.thickness * 0.42);
      ctx.lineTo(len + 6, 0);
      ctx.lineTo(6, smear.thickness * 0.42);
      ctx.stroke();
    }
    if (smear.steamPuff) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
      ctx.beginPath();
      ctx.ellipse(-6, -4, 14, 6, -0.3, 0, Math.PI * 2);
      ctx.ellipse(-10, 5, 11, 5, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (smear.isSpin) {
    const r = smear.radius * 0.72 * reachMult;
    ctx.strokeStyle = accent;
    ctx.lineWidth = smear.thickness * 0.72;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (doubleRim) {
      ctx.strokeStyle = rimSecondary;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.07, r * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = core;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.96, r * 0.4, 0, -Math.PI * 0.2, Math.PI * 1.15);
    ctx.stroke();
  } else {
    const r = smear.radius * 0.76 * reachMult;
    const drawCrescent = (a0: number, a1: number, rad: number, thick: number) => {
      const segs = 14;
      const g = ctx.createRadialGradient(0, 0, Math.max(8, rad - thick), 0, 0, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.03)');
      g.addColorStop(0.58, accent);
      g.addColorStop(1, core);
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const ang = a0 + (a1 - a0) * u;
        const ox = Math.cos(ang) * rad;
        const oy = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
      }
      for (let i = segs; i >= 0; i--) {
        const u = i / segs;
        const ang = a0 + (a1 - a0) * u;
        const taper = Math.sin(Math.pow(u, 0.72) * Math.PI);
        const ir = Math.max(8, rad - thick * taper);
        ctx.lineTo(Math.cos(ang) * ir, Math.sin(ang) * ir);
      }
      ctx.closePath();
      ctx.fill();
      if (doubleRim) {
        // Radiant double-edge outer rarity ribbon for +8..+15 enhanced weapons
        ctx.strokeStyle = accent;
        ctx.lineCap = 'round';
        ctx.lineWidth = smear.isFinisher ? 4.2 : 3;
        ctx.beginPath();
        ctx.arc(0, 0, rad + 2.6, a0 + (a1 - a0) * 0.14, a1, a1 < a0);
        ctx.stroke();
        ctx.strokeStyle = rimSecondary;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, rad + 4.4, a0 + (a1 - a0) * 0.28, a1, a1 < a0);
        ctx.stroke();
      }
      ctx.strokeStyle = core;
      ctx.lineCap = 'round';
      ctx.lineWidth = smear.isFinisher ? 2.8 : 1.9;
      ctx.beginPath();
      ctx.arc(0, 0, rad - 0.8, a0 + (a1 - a0) * 0.2, a1, a1 < a0);
      ctx.stroke();
    };
    drawCrescent(smear.startAngle, smear.endAngle, r, smear.thickness);
    if (smear.isDoubleX) {
      drawCrescent(-smear.startAngle, -smear.endAngle, r * 0.94, smear.thickness * 0.88);
    }
  }
  ctx.restore();
}

export function drawEnhancedSlashVfxs(ctx: CanvasRenderingContext2D, slashVfxs: SlashVfx[]): void {
  for (const s of slashVfxs) {
    const t = Math.max(0, s.life / s.maxLife);
    const finScale = s.isFinisher ? 1.4 : 1.0;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.28);
    ctx.translate(s.x, s.y);
    ctx.scale(s.facing, 1);

    const core = s.corrupted ? '#c084fc' : s.enhanced ? '#fde047' : '#e0f2fe';
    const edge = s.corrupted ? '#f43f5e' : '#ffffff';

    if (s.kind === 'plunge') {
      ctx.strokeStyle = s.corrupted ? '#c084fc' : '#fbbf24';
      ctx.lineWidth = 4.5 * t;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.reach * (1 - t * 0.45), 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.kind === 'up_slash' && s.weapon === 'spear') {
      // Spear 55-deg anti-air piercing lance
      ctx.rotate(-0.96);
      const len = s.reach * 0.96;
      const grad = ctx.createLinearGradient(0, 0, len, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.55, core);
      grad.addColorStop(1, edge);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -4); ctx.lineTo(len, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = WARNING_COLORS.weakpoint; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(len - 18, 0, 6, 15, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (s.kind === 'up_slash') {
      const rad = s.reach * 0.92;
      const grad = ctx.createLinearGradient(-rad * 0.5, 16, rad * 0.6, -rad);
      grad.addColorStop(0, 'rgba(255,255,255,0.08)');
      grad.addColorStop(0.55, s.weapon === 'greatsword' ? '#f59e0b' : core);
      grad.addColorStop(1, edge);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 14, rad, -Math.PI * 0.96, -Math.PI * 0.08);
      ctx.arc(-4, 24, Math.max(12, rad - (s.weapon === 'greatsword' ? 26 : 16)), -Math.PI * 0.12, -Math.PI * 0.92, true);
      ctx.closePath();
      ctx.fill();
    } else if (s.weapon === 'katana') {
      if (s.comboStep === 3 && s.isFinisher) {
        // Finisher: 1.4x wide horizontal Iaido crescent draw-cut
        const rx = s.reach * 0.98 * finScale;
        const grad = ctx.createLinearGradient(-24, 0, rx, 0);
        grad.addColorStop(0, 'rgba(245,158,11,0.06)');
        grad.addColorStop(0.55, s.corrupted ? '#c084fc' : '#f59e0b');
        grad.addColorStop(1, edge);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(rx * 0.25, 2, rx * 0.78, 22 * t + 6, -0.04, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.ellipse(rx * 0.16, 2, rx * 0.62, 10 * t + 3, -0.04, Math.PI * 0.5, -Math.PI * 0.5, true);
        ctx.closePath();
        ctx.fill();
      } else {
        const flip = s.comboStep === 2 ? -1 : 1;
        const rad = s.reach * 0.84;
        ctx.scale(1, flip);
        const grad = ctx.createLinearGradient(-8, -rad * 0.6, rad, rad * 0.4);
        grad.addColorStop(0, 'rgba(255,255,255,0.06)');
        grad.addColorStop(0.55, core);
        grad.addColorStop(1, edge);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rad, -Math.PI * 0.56, Math.PI * 0.4);
        ctx.arc(-9, 3, rad - 15, Math.PI * 0.36, -Math.PI * 0.5, true);
        ctx.closePath();
        ctx.fill();
      }
    } else if (s.weapon === 'greatsword') {
      if (s.comboStep === 3 && s.isFinisher) {
        // Vertical overhead slam crescent crashing down onto floor
        const rad = s.reach * 0.88 * finScale;
        const grad = ctx.createLinearGradient(0, -rad, rad * 0.65, rad * 0.35);
        grad.addColorStop(0, 'rgba(245, 158, 11, 0.12)');
        grad.addColorStop(0.5, s.corrupted ? '#a855f7' : '#d97706');
        grad.addColorStop(0.85, '#fde047');
        grad.addColorStop(1, '#ffffff');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(-8, 12, rad, -Math.PI * 0.78, Math.PI * 0.14);
        ctx.arc(-20, 18, rad - 34, Math.PI * 0.1, -Math.PI * 0.72, true);
        ctx.closePath();
        ctx.fill();
      } else {
        const flip = s.comboStep === 2 ? -1 : 1;
        const rad = s.reach * 0.88;
        ctx.scale(1, flip);
        const grad = ctx.createLinearGradient(-12, -rad * 0.7, rad, rad * 0.5);
        grad.addColorStop(0, 'rgba(245, 158, 11, 0.08)');
        grad.addColorStop(0.45, s.corrupted ? '#a855f7' : '#d97706');
        grad.addColorStop(0.85, '#fde047');
        grad.addColorStop(1, '#ffffff');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rad, -Math.PI * 0.64, Math.PI * 0.44);
        ctx.arc(-14, 5, rad - 28, Math.PI * 0.4, -Math.PI * 0.58, true);
        ctx.closePath();
        ctx.fill();
      }
    } else if (s.weapon === 'dualblades') {
      const r = s.reach * 0.92 * (s.isFinisher ? finScale : 1);
      if (s.comboStep === 4 && s.isFinisher) {
        // Full crimson spin vortex
        ctx.strokeStyle = s.corrupted ? '#c084fc' : '#dc2626';
        ctx.lineWidth = 10 * t + 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fecaca';
        ctx.lineWidth = 3 * t + 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.92, r * 0.36, 0, -Math.PI * 0.3, Math.PI * 1.2);
        ctx.stroke();
      } else if (s.comboStep === 3) {
        // Sharp double X cross-cut
        for (const dirY of [-1, 1]) {
          ctx.save(); ctx.scale(1, dirY);
          ctx.strokeStyle = s.corrupted ? '#c084fc' : '#ef4444'; ctx.lineWidth = 6.5 * t;
          ctx.beginPath(); ctx.moveTo(-10, -24); ctx.quadraticCurveTo(r * 0.55, -2, r, 24); ctx.stroke();
          ctx.strokeStyle = edge; ctx.lineWidth = 2.4 * t;
          ctx.beginPath(); ctx.moveTo(-6, -20); ctx.quadraticCurveTo(r * 0.55, -1, r * 0.96, 20); ctx.stroke();
          ctx.restore();
        }
      } else {
        const dirY = s.comboStep === 2 ? -1 : 1;
        ctx.scale(1, dirY);
        ctx.strokeStyle = s.corrupted ? '#c084fc' : '#f87171';
        ctx.lineWidth = 5.5 * t;
        ctx.beginPath();
        ctx.moveTo(-8, -20); ctx.quadraticCurveTo(r * 0.58, -3, r, 22); ctx.stroke();
        ctx.strokeStyle = edge; ctx.lineWidth = 2 * t;
        ctx.beginPath();
        ctx.moveTo(-5, -17); ctx.quadraticCurveTo(r * 0.58, -2, r * 0.95, 19); ctx.stroke();
      }
    } else {
      // Spear: step 1 single thrust, step 2 twin angled double-thrust, step 3 finisher steam-lance
      const len = s.reach * (s.isFinisher ? 1.18 : 1);
      const angles = s.comboStep === 2 ? [-0.16, 0.13] : [0];
      for (const ang of angles) {
        ctx.save();
        ctx.rotate(ang);
        const grad = ctx.createLinearGradient(0, 0, len, 0);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, core);
        grad.addColorStop(1, s.sweetSpot || s.isFinisher ? WARNING_COLORS.weakpoint : edge);
        ctx.fillStyle = grad;
        const hw = s.isFinisher ? 5.5 : 3.2;
        ctx.beginPath(); ctx.moveTo(0, -hw); ctx.lineTo(len, 0); ctx.lineTo(0, hw); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = s.sweetSpot || s.isFinisher ? WARNING_COLORS.weakpoint : 'rgba(224, 242, 254, 0.78)';
      ctx.lineWidth = s.sweetSpot || s.isFinisher ? 3 : 1.8;
      ctx.beginPath();
      ctx.ellipse(len - 20, 0, s.isFinisher ? 8 : 6, s.sweetSpot || s.isFinisher ? 22 : 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (s.isFinisher) {
        ctx.fillStyle = `rgba(226, 232, 240, ${(0.55 * t).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(-10, -6, 18, 7, -0.25, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-14, 6, 15, 6, 0.25, 0, Math.PI * 2); ctx.fill();
      }
      if (s.sweetSpot) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(len - 4, 0, 6.5 * t, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
}

export function drawTelegraphGlint(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, intensity: number): void {
  const pulse = Math.max(0.25, Math.min(1, intensity));
  const outer = 20 * pulse + 6; const inner = 3.2 * pulse + 1.2;
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, outer * 1.15);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, outer * 1.15, 0, Math.PI * 2); ctx.fill();
  const drawStar = (o: number, i: number, fill: string) => {
    ctx.fillStyle = fill; ctx.beginPath();
    ctx.moveTo(0, -o); ctx.lineTo(i, -i); ctx.lineTo(o, 0); ctx.lineTo(i, i);
    ctx.lineTo(0, o); ctx.lineTo(-i, i); ctx.lineTo(-o, 0); ctx.lineTo(-i, -i);
    ctx.closePath(); ctx.fill();
  };
  drawStar(outer, inner, color);
  drawStar(outer * 0.58, inner * 0.55, '#ffffff');
  ctx.restore();
}
