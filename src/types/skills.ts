import { StatusType, WeaponType } from './combat';

export type MorphChoice = 'A' | 'B';

export interface SkillMorphDef {
  id: MorphChoice;
  name: string;
  description: string;
  colorAccent: string;
}

export interface SkillDef {
  id: string;
  weapon: WeaponType;
  isUltimate: boolean;
  name: string;
  mpCost: number;
  resolveCost: number;
  cooldown: number;
  baseMultiplier: number;
  staggerPower: number;
  description: string;
  morphA?: SkillMorphDef;
  morphB?: SkillMorphDef;
}

export type PassiveBranch = 'offense' | 'technique' | 'survival';

export interface PassiveDef {
  id: string;
  branch: PassiveBranch;
  name: string;
  maxLevel: 3;
  description: string;
  perLevelValue: number;
  unitLabel: string;
}

export interface SkillProgressState {
  sp: number;
  levels: Record<string, number>;
  selectedMorph: Record<string, MorphChoice | null>;
  equippedSlots: Record<WeaponType, [string, string, string]>;
  passiveLevels: Record<string, number>;
}

export type SkillVfxKind =
  | 'wave'
  | 'afterimage_slash'
  | 'ward_ring'
  | 'ground_wave'
  | 'whirlwind'
  | 'bell_zone'
  | 'monolith'
  | 'smoke_bomb'
  | 'dagger'
  | 'steam_trail'
  | 'chime_wave'
  | 'spear_stake'
  | 'ult_cross'
  | 'ult_net'
  | 'ult_beam'
  | 'flurry_burst';

export interface SkillVfxEntity {
  id: number;
  skillId: string;
  kind: SkillVfxKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  radius: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  delay: number;
  damage: number;
  stagger: number;
  knockbackX: number;
  color: string;
  secondaryColor: string;
  corrupted: boolean;
  morph: MorphChoice | null;
  pierce: boolean;
  boomerang?: boolean;
  returned?: boolean;
  originX?: number;
  hitIds: string[];
  tickInterval?: number;
  tickTimer?: number;
  ticksLeft?: number;
  statusOnHit?: { type: StatusType; stacks: number };
  pullToPlayer?: boolean;
  pushToSweetSpot?: boolean;
  destroyEnemyProjectiles?: boolean;
  bonusVsArmorBreak?: number;
  alwaysSweetSpot?: boolean;
  detonateBleed?: boolean;
  detonateSpread?: boolean;
  detonateSiphon?: boolean;
  followPlayer?: boolean;
  grantIntentOnHit?: number;
  heavy?: boolean;
}

export interface ActiveSkillCast {
  skillId: string;
  timer: number;
  duration: number;
  dashCancelableAfter: number;
  lockedMovement: boolean;
}

export interface HudSkillSlot {
  keyLabel: '1' | '2' | '3' | '4';
  skillId: string;
  name: string;
  isUltimate: boolean;
  mpCost: number;
  resolveCost: number;
  cooldownRemaining: number;
  cooldownTotal: number;
  level: number;
  morph: MorphChoice | null;
  morphColor: string | null;
  freeByIntent: boolean;
  ready: boolean;
}
