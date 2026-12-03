import { WARNING_COLORS } from '../config/constants';
import { StatusEffect, StatusType } from '../types/combat';

export interface StatusSpec {
  type: StatusType;
  label: string;
  maxStacks: number;
  duration: number;
  dotPower: number;
  color: string;
  particleColor: string;
}

export const STATUS_SPECS: Record<StatusType, StatusSpec> = {
  bleed: {
    type: 'bleed',
    label: 'Chảy Máu',
    maxStacks: 5,
    duration: 5.0,
    dotPower: 4,
    color: WARNING_COLORS.damage,
    particleColor: '#dc2626',
  },
  burn: {
    type: 'burn',
    label: 'Thiêu Đốt',
    maxStacks: 3,
    duration: 4.5,
    dotPower: 6,
    color: '#f97316',
    particleColor: '#fb923c',
  },
  armor_break: {
    type: 'armor_break',
    label: 'Nứt Giáp',
    maxStacks: 1,
    duration: 6.0,
    dotPower: 0,
    color: WARNING_COLORS.weakpoint,
    particleColor: '#fbbf24',
  },
  chill: {
    type: 'chill',
    label: 'Tê Lạnh',
    maxStacks: 1,
    duration: 4.0,
    dotPower: 0,
    color: '#38bdf8',
    particleColor: '#7dd3fc',
  },
  poison: {
    type: 'poison',
    label: 'Trúng Độc',
    maxStacks: 3,
    duration: 5.5,
    dotPower: 5,
    color: '#22c55e',
    particleColor: '#4ade80',
  },
};

export const ALL_STATUS_TYPES: StatusType[] = ['bleed', 'burn', 'armor_break', 'chill', 'poison'];

export interface StatusTickDamage {
  type: StatusType;
  amount: number;
  color: string;
  particleColor: string;
}

export function applyStatus(
  statuses: StatusEffect[],
  type: StatusType,
  stacksToAdd = 1,
  customPower?: number
): StatusEffect {
  const spec = STATUS_SPECS[type];
  const existing = statuses.find((s) => s.type === type);
  if (existing) {
    existing.stacks = Math.min(spec.maxStacks, existing.stacks + stacksToAdd);
    existing.duration = spec.duration;
    existing.maxDuration = spec.duration;
    if (customPower !== undefined) existing.power = customPower;
    return existing;
  }
  const created: StatusEffect = {
    type,
    stacks: Math.min(spec.maxStacks, Math.max(1, stacksToAdd)),
    maxStacks: spec.maxStacks,
    duration: spec.duration,
    maxDuration: spec.duration,
    tickTimer: 1.0,
    power: customPower ?? spec.dotPower,
  };
  statuses.push(created);
  return created;
}

export function consumeStatus(statuses: StatusEffect[], type: StatusType): number {
  const idx = statuses.findIndex((s) => s.type === type);
  if (idx === -1) return 0;
  const count = statuses[idx].stacks;
  statuses.splice(idx, 1);
  return count;
}

export function hasStatus(statuses: StatusEffect[], type: StatusType): boolean {
  return statuses.some((s) => s.type === type && s.duration > 0);
}

export function getStatusStacks(statuses: StatusEffect[], type: StatusType): number {
  const found = statuses.find((s) => s.type === type && s.duration > 0);
  return found ? found.stacks : 0;
}

export function getStatusSpeedMult(statuses: StatusEffect[]): number {
  return hasStatus(statuses, 'chill') ? 0.75 : 1.0;
}

export function getIncomingDamageMult(statuses: StatusEffect[]): number {
  // Armor Break reduces DEF by 20% -> target takes +20% damage
  return hasStatus(statuses, 'armor_break') ? 1.2 : 1.0;
}

export function getIncomingStaggerMult(statuses: StatusEffect[]): number {
  // Armor Break increases Stagger damage taken by +50%
  return hasStatus(statuses, 'armor_break') ? 1.5 : 1.0;
}

export function applyAllFiveStatuses(statuses: StatusEffect[]): void {
  applyStatus(statuses, 'bleed', 3);
  applyStatus(statuses, 'burn', 2);
  applyStatus(statuses, 'armor_break', 1);
  applyStatus(statuses, 'chill', 1);
  applyStatus(statuses, 'poison', 2);
}

export function tickStatuses(statuses: StatusEffect[], dt: number): StatusTickDamage[] {
  const ticks: StatusTickDamage[] = [];
  for (let i = statuses.length - 1; i >= 0; i--) {
    const eff = statuses[i];
    eff.duration -= dt;
    const spec = STATUS_SPECS[eff.type];

    if (eff.power > 0) {
      eff.tickTimer -= dt;
      while (eff.tickTimer <= 0) {
        eff.tickTimer += 1.0;
        ticks.push({
          type: eff.type,
          amount: Math.round(eff.power * eff.stacks),
          color: spec.color,
          particleColor: spec.particleColor,
        });
      }
    }

    if (eff.duration <= 0) {
      statuses.splice(i, 1);
    }
  }
  return ticks;
}

function drawStatusVectorGlyph(ctx: CanvasRenderingContext2D, type: StatusType, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx, cy);

  if (type === 'bleed') {
    // Sharp crimson blood droplet
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(3.8, -0.5, 4.2, 4.2, 0, 4.8);
    ctx.bezierCurveTo(-4.2, 4.2, -3.8, -0.5, 0, -5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(-1.5, 0.5, 1.2, 1.8);
  } else if (type === 'burn') {
    // Two-tone flame silhouette
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(0, -5.2);
    ctx.quadraticCurveTo(4.6, -0.6, 3.2, 4.4);
    ctx.quadraticCurveTo(0, 5.4, -3.2, 4.4);
    ctx.quadraticCurveTo(-4.6, -0.6, 0, -5.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -1.6);
    ctx.quadraticCurveTo(2.1, 1, 1.3, 3.6);
    ctx.quadraticCurveTo(0, 4.2, -1.3, 3.6);
    ctx.quadraticCurveTo(-2.1, 1, 0, -1.6);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'armor_break') {
    // Cracked golden heater shield
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(0, -4.8);
    ctx.lineTo(4.2, -3.4);
    ctx.lineTo(3.6, 1.4);
    ctx.lineTo(0, 5);
    ctx.lineTo(-3.6, 1.4);
    ctx.lineTo(-4.2, -3.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#141821';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(1.2, -3.8);
    ctx.lineTo(-1, -0.4);
    ctx.lineTo(1.1, 1.2);
    ctx.lineTo(-0.8, 4.1);
    ctx.stroke();
  } else if (type === 'chill') {
    // Crisp 6-point ice crystal snowflake
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.3;
    for (let a = 0; a < 3; a++) {
      const ang = (a * Math.PI) / 3;
      const dx = Math.cos(ang) * 4.5;
      const dy = Math.sin(ang) * 4.5;
      ctx.beginPath();
      ctx.moveTo(-dx, -dy);
      ctx.lineTo(dx, dy);
      ctx.stroke();
    }
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
  } else {
    // Emerald poison drop with toxic sheen
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(4, -0.4, 4.2, 4.4, 0, 4.8);
    ctx.bezierCurveTo(-4.2, 4.4, -4, -0.4, 0, -5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#bbf7d0';
    ctx.beginPath();
    ctx.arc(-1.2, 1.4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawStatusIcons(
  ctx: CanvasRenderingContext2D,
  statuses: StatusEffect[],
  centerX: number,
  topY: number
): void {
  if (statuses.length === 0) return;
  const chipSize = 15;
  const gap = 3;
  const totalW = statuses.length * chipSize + (statuses.length - 1) * gap;
  const startX = centerX - totalW * 0.5;

  ctx.save();
  for (let i = 0; i < statuses.length; i++) {
    const s = statuses[i];
    const spec = STATUS_SPECS[s.type];
    const x = startX + i * (chipSize + gap);

    ctx.fillStyle = 'rgba(10, 13, 20, 0.9)';
    ctx.fillRect(x, topY, chipSize, chipSize);
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, topY, chipSize, chipSize);

    // Subtle remaining duration bar on top edge
    const pct = Math.max(0, Math.min(1, s.duration / Math.max(0.1, s.maxDuration)));
    ctx.fillStyle = spec.color;
    ctx.fillRect(x, topY, chipSize * pct, 1.5);

    drawStatusVectorGlyph(ctx, s.type, x + chipSize * 0.5, topY + chipSize * 0.5 + 0.5);

    if (s.stacks > 1) {
      ctx.font = '700 8px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#090b10';
      ctx.fillText(`x${s.stacks}`, x + chipSize + 0.5, topY + chipSize + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`x${s.stacks}`, x + chipSize - 0.5, topY + chipSize - 0.5);
    }
  }
  ctx.restore();
}
