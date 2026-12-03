import * as C from '../config/constants';
import { PASSIVE_BY_ID } from '../data/passives';
import { DEFAULT_EQUIPPED_SLOTS, getWeaponUltimate, SKILL_BY_ID, SKILLS } from '../data/skills';
import { WeaponType } from '../types/combat';
import { PlayerState } from '../types/core';
import { HudSkillSlot, MorphChoice, SkillDef, SkillProgressState } from '../types/skills';

export const INITIAL_SP = 8;
export const SKILL_MAX_LEVEL = 5;
export const SKILL_MORPH_UNLOCK_LEVEL = 3;
export const ULTIMATE_CORRUPTION_COST = 15;

export function createInitialSkillProgress(): SkillProgressState {
  const levels: Record<string, number> = {};
  const selectedMorph: Record<string, MorphChoice | null> = {};
  for (const s of SKILLS) {
    levels[s.id] = 1;
    selectedMorph[s.id] = null;
  }
  const passiveLevels: Record<string, number> = {};
  for (const id of Object.keys(PASSIVE_BY_ID)) passiveLevels[id] = 0;

  return {
    sp: INITIAL_SP,
    levels,
    selectedMorph,
    equippedSlots: {
      katana: [...DEFAULT_EQUIPPED_SLOTS.katana] as [string, string, string],
      greatsword: [...DEFAULT_EQUIPPED_SLOTS.greatsword] as [string, string, string],
      dualblades: [...DEFAULT_EQUIPPED_SLOTS.dualblades] as [string, string, string],
      spear: [...DEFAULT_EQUIPPED_SLOTS.spear] as [string, string, string],
    },
    passiveLevels,
  };
}

export function cloneSkillProgress(p: SkillProgressState): SkillProgressState {
  return {
    sp: p.sp,
    levels: { ...p.levels },
    selectedMorph: { ...p.selectedMorph },
    equippedSlots: {
      katana: [...p.equippedSlots.katana] as [string, string, string],
      greatsword: [...p.equippedSlots.greatsword] as [string, string, string],
      dualblades: [...p.equippedSlots.dualblades] as [string, string, string],
      spear: [...p.equippedSlots.spear] as [string, string, string],
    },
    passiveLevels: { ...p.passiveLevels },
  };
}

export function getPassiveLevel(progress: SkillProgressState | undefined, id: string): number {
  return progress?.passiveLevels[id] ?? 0;
}

export function getSkillMpCost(skill: SkillDef, progress: SkillProgressState, freeByIntent: boolean): number {
  if (skill.isUltimate || freeByIntent) return 0;
  const mpFlow = getPassiveLevel(progress, 'p_mp_flow');
  return Math.max(1, Math.round(skill.mpCost * (1 - mpFlow * 0.06)));
}

export function getDashStaminaCost(progress: SkillProgressState): number {
  const lvl = getPassiveLevel(progress, 'p_silver_step');
  return Math.max(8, Math.round(C.DASH_STAMINA_COST * (1 - lvl * 0.08)));
}

export function getSlotSkillId(progress: SkillProgressState, weapon: WeaponType, slotIndex: 0 | 1 | 2 | 3): string {
  if (slotIndex === 3) return getWeaponUltimate(weapon).id;
  return progress.equippedSlots[weapon][slotIndex];
}

export function upgradeSkill(progress: SkillProgressState, skillId: string): boolean {
  const skill = SKILL_BY_ID[skillId];
  if (!skill || progress.sp <= 0) return false;
  const cur = progress.levels[skillId] ?? 1;
  if (cur >= SKILL_MAX_LEVEL) return false;
  progress.sp -= 1;
  progress.levels[skillId] = cur + 1;
  return true;
}

export function selectSkillMorph(progress: SkillProgressState, skillId: string, morph: MorphChoice): boolean {
  const skill = SKILL_BY_ID[skillId];
  if (!skill || skill.isUltimate || (progress.levels[skillId] ?? 1) < SKILL_MORPH_UNLOCK_LEVEL) return false;
  progress.selectedMorph[skillId] = progress.selectedMorph[skillId] === morph ? null : morph;
  return true;
}

export function equipSkillToSlot(
  progress: SkillProgressState,
  weapon: WeaponType,
  slotIndex: 0 | 1 | 2,
  skillId: string
): boolean {
  const skill = SKILL_BY_ID[skillId];
  if (!skill || skill.isUltimate || skill.weapon !== weapon) return false;
  const slots = progress.equippedSlots[weapon];
  const existingIdx = slots.indexOf(skillId);
  if (existingIdx === slotIndex) return true;
  if (existingIdx !== -1) {
    slots[existingIdx] = slots[slotIndex];
  }
  slots[slotIndex] = skillId;
  return true;
}

export function upgradePassive(progress: SkillProgressState, passiveId: string): boolean {
  const def = PASSIVE_BY_ID[passiveId];
  if (!def || progress.sp <= 0) return false;
  const cur = progress.passiveLevels[passiveId] ?? 0;
  if (cur >= def.maxLevel) return false;
  progress.sp -= 1;
  progress.passiveLevels[passiveId] = cur + 1;
  return true;
}

export function resetAllSp(progress: SkillProgressState): void {
  let refunded = 0;
  for (const s of SKILLS) {
    const lvl = progress.levels[s.id] ?? 1;
    refunded += Math.max(0, lvl - 1);
    progress.levels[s.id] = 1;
    progress.selectedMorph[s.id] = null;
  }
  for (const id of Object.keys(PASSIVE_BY_ID)) {
    refunded += progress.passiveLevels[id] ?? 0;
    progress.passiveLevels[id] = 0;
  }
  progress.sp += refunded;
}

export function reduceAllSkillCooldowns(
  cooldowns: Record<string, number>,
  seconds: number,
  excludeSkillId?: string
): void {
  if (seconds <= 0) return;
  for (const id of Object.keys(cooldowns)) {
    if (id === excludeSkillId) continue;
    cooldowns[id] = Math.max(0, (cooldowns[id] ?? 0) - seconds);
  }
}

export function tickSkillCooldowns(cooldowns: Record<string, number>, dt: number): void {
  for (const id of Object.keys(cooldowns)) {
    if (cooldowns[id] > 0) cooldowns[id] = Math.max(0, cooldowns[id] - dt);
  }
}

export function buildHudSkillSlots(
  player: PlayerState,
  progress: SkillProgressState,
  cooldowns: Record<string, number>
): HudSkillSlot[] {
  const keys: Array<'1' | '2' | '3' | '4'> = ['1', '2', '3', '4'];
  return ([0, 1, 2, 3] as const).map((idx) => {
    const skillId = getSlotSkillId(progress, player.weapon, idx);
    const def = SKILL_BY_ID[skillId];
    const cd = cooldowns[skillId] ?? 0;
    const morph = progress.selectedMorph[skillId] ?? null;
    const freeByIntent = player.weapon === 'katana' && !def.isUltimate && player.swordIntent >= player.maxSwordIntent;
    const mpCost = getSkillMpCost(def, progress, freeByIntent);
    const morphColor =
      morph === 'A'
        ? (def.morphA?.colorAccent ?? null)
        : morph === 'B'
          ? (def.morphB?.colorAccent ?? null)
          : null;
    const ready = cd <= 0 && (def.isUltimate ? player.resolve >= def.resolveCost : player.mp >= mpCost);

    return {
      keyLabel: keys[idx],
      skillId,
      name: def.name,
      isUltimate: def.isUltimate,
      mpCost,
      resolveCost: def.resolveCost,
      cooldownRemaining: Number(cd.toFixed(1)),
      cooldownTotal: def.cooldown,
      level: progress.levels[skillId] ?? 1,
      morph,
      morphColor,
      freeByIntent,
      ready,
    };
  });
}
