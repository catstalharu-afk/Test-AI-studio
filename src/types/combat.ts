export type WeaponType = 'katana' | 'greatsword' | 'dualblades' | 'spear';

export type StatusType = 'bleed' | 'burn' | 'armor_break' | 'chill' | 'poison';

export type CorruptionPhase = 'lucid' | 'frenzy' | 'lost_control';

export type AttackPhase = 'none' | 'windup' | 'active' | 'recovery';

export type AttackMoveKind = 'ground' | 'air' | 'up_slash' | 'plunge';

export type DummyAiMode = 'off' | 'normal' | 'aggressive';

export interface StatusEffect {
  type: StatusType;
  stacks: number;
  maxStacks: number;
  duration: number;
  maxDuration: number;
  tickTimer: number;
  power: number;
}

export interface CombatRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SlashVfx {
  id: number;
  weapon: WeaponType;
  kind: AttackMoveKind;
  comboStep: number;
  x: number;
  y: number;
  facing: 1 | -1;
  reach: number;
  life: number;
  maxLife: number;
  corrupted: boolean;
  enhanced: boolean;
  sweetSpot: boolean;
  isFinisher?: boolean;
}

export interface CombatProjectile {
  id: number;
  owner: 'player' | 'enemy';
  kind: 'sword_wave' | 'corruption_orb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  staggerDamage: number;
  corruptionGain: number;
  facing: 1 | -1;
  hitIds: string[];
  color: string;
}

export interface ShockwaveVfx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface TelegraphAttack {
  active: boolean;
  kind: 'damage' | 'corruption';
  phase: 'idle' | 'windup' | 'active' | 'cooldown';
  timer: number;
  maxTimer: number;
  cooldown: number;
  hitbox: CombatRect | null;
  hitPlayer: boolean;
  perfectDashed: boolean;
  facing: 1 | -1;
  comboLeft?: number;
  glintPlayed?: boolean;
}

export interface WeaponComboStep {
  damageMult: number;
  staggerMult: number;
  knockbackMult: number;
  windup: number;
  active: number;
  recovery: number;
  heavyHitstop: boolean;
  height: number;
}

export interface WeaponDef {
  id: WeaponType;
  name: string;
  shortName: string;
  subtitle: string;
  reach: number;
  baseDamage: number;
  baseStagger: number;
  baseKnockback: number;
  staminaCost: number;
  speedMult: number;
  comboEndLockout: number;
  piercing: boolean;
  sweetSpotMinDist?: number;
  sweetSpotDmgBonus?: number;
  steps: WeaponComboStep[];
  airSteps: WeaponComboStep[];
  accentColor: string;
  mechanicSummary: string;
}
