import { RarityTier } from '../config/rarities';
import {
  AttackMoveKind,
  AttackPhase,
  CorruptionPhase,
  DummyAiMode,
  StatusEffect,
  TelegraphAttack,
  WeaponType,
} from './combat';
import { ActiveSkillCast, HudSkillSlot, SkillProgressState } from './skills';

export type { AttackPhase, CorruptionPhase, DummyAiMode, RarityTier, StatusEffect, TelegraphAttack, WeaponType };

export type PlatformStyle = 'stone' | 'wood' | 'brass';
export type PlatformSupport = 'scaffolding' | 'hanging' | 'pillar' | 'floating';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  oneWay: boolean;
  style: PlatformStyle;
  support: PlatformSupport;
}

export interface SafeZone {
  x: number;
  width: number;
}

export interface RestLantern {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface PortalDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  targetMapId: string;
  label: string;
  hidden?: boolean;
}

export type NpcRole = 'hub' | 'field' | 'peddler';

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  x: number;
  y: number;
  facing: 1 | -1;
  dialogue: string[];
  colorAccent: string;
}

export type InteractableType = 'clue' | 'chest' | 'altar' | 'cracked_wall';

export interface InteractableDef {
  id: string;
  type: InteractableType;
  x: number;
  y: number;
  label: string;
  interacted: boolean;
  details?: string[];
}

export interface MapDef {
  id: string;
  name: string;
  width: number;
  height: number;
  groundY: number;
  platforms: Platform[];
  safeZones: SafeZone[];
  lanterns: RestLantern[];
  portals: PortalDef[];
  npcs: NpcDef[];
  interactables: InteractableDef[];
}

export interface AttackState {
  active: boolean;
  phase: AttackPhase;
  kind: AttackMoveKind;
  timer: number;
  elapsed: number;
  totalDuration: number;
  facing: 1 | -1;
  comboStep: number;
  comboResetTimer: number;
  comboRecoveryTimer: number;
  airComboCount: number;
  plungeActive: boolean;
  hitIds: string[];
  hitbox: Rect | null;
}

export interface Afterimage {
  x: number;
  y: number;
  width: number;
  height: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  tint?: string;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  grounded: boolean;
  standingPlatformId: string | null;
  coyoteTimer: number;
  dropThroughTimer: number;
  isDashing: boolean;
  dashTimer: number;
  dashCooldown: number;
  dashDir: 1 | -1;
  airDashUsed: boolean;
  airHitBounces: number;
  dashReadyFlashTimer: number;
  lungeVx: number;
  afterimageTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stamina: number;
  maxStamina: number;
  staminaRegenDelay: number;
  corruption: number;
  resolve: number;
  maxResolve: number;
  weapon: WeaponType;
  weaponRarity: RarityTier;
  weaponEnhance: number;
  swordIntent: number;
  maxSwordIntent: number;
  perfectDashCooldown: number;
  perfectDashEmpowerTimer: number;
  corruptionStunTimer: number;
  lostControlFlashTimer: number;
  fortifyTimer: number;
  mpRegenBoostTimer: number;
  guaranteedCritTimer: number;
  activeSkillCast: ActiveSkillCast | null;
  statuses: StatusEffect[];
  inSafeZone: boolean;
  inLanternZone: boolean;
  attack: AttackState;
  squashX: number;
  squashY: number;
  walkPhase: number;
  cloakSway: number;
}

export type DummyType = 'ground' | 'aerial' | 'patrol';

export interface TestDummy {
  id: string;
  type: DummyType;
  label: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  stagger: number;
  maxStagger: number;
  stunTimer: number;
  statuses: StatusEffect[];
  telegraph: TelegraphAttack;
  canTelegraphAttack: boolean;
  homePlatformId: string | null;
  hitFlashTimer: number;
  squashTimer: number;
  hitTilt: number;
  knockbackX: number;
  facing: 1 | -1;
  patrolMinX: number;
  patrolMaxX: number;
  baseY: number;
  hoverPhase: number;
  respawnTimer: number;
}

export type ParticleKind = 'ash' | 'spark' | 'lantern' | 'mist' | 'slash' | 'dust';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  kind: ParticleKind;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetZoom: number;
  zoomPunch: number;
  shakeTrauma: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
}

export interface ActiveDialogue {
  sourceId: string;
  speaker: string;
  title: string;
  roleLabel: string;
  accentColor: string;
  lines: string[];
  currentIndex: number;
  kind: 'npc' | 'interactable';
}

export interface NearbyPrompt {
  id: string;
  x: number;
  y: number;
  actionText: string;
  targetName: string;
  kind: 'npc' | 'interactable';
}

export interface HudSnapshot {
  mapName: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stamina: number;
  maxStamina: number;
  corruption: number;
  corruptionPhase: CorruptionPhase;
  resolve: number;
  maxResolve: number;
  weapon: WeaponType;
  weaponRarity: RarityTier;
  weaponEnhance: number;
  weaponName: string;
  weaponSubtitle: string;
  swordIntent: number;
  maxSwordIntent: number;
  perfectDashEmpowered: boolean;
  dummyAiMode: DummyAiMode;
  soundMuted: boolean;
  inSafeZone: boolean;
  inLanternZone: boolean;
  fps: number;
  dtMs: number;
  playerX: number;
  playerY: number;
  grounded: boolean;
  coyoteActive: boolean;
  isDashing: boolean;
  dashCooldown: number;
  showDebug: boolean;
  cameraZoom: number;
  activeDialogue: ActiveDialogue | null;
  nearbyPrompt: NearbyPrompt | null;
  devPanelOpen: boolean;
  skillModalOpen: boolean;
  skillSlots: HudSkillSlot[];
  skillProgress: SkillProgressState;
  fortified: boolean;
  guaranteedCrit: boolean;
}
