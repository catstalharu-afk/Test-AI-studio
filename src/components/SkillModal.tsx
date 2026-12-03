import { useState } from 'react';
import { BookOpen, Flame, Lock, Plus, Sparkles, Swords, X } from 'lucide-react';
import { SkillIcon } from '../assets/SkillIcons';
import { WEAPON_ORDER, WEAPONS } from '../config/weapons';
import { PASSIVE_BRANCH_META, PASSIVE_BRANCH_ORDER, PASSIVES } from '../data/passives';
import { getWeaponActiveSkills, getWeaponUltimate } from '../data/skills';
import { SKILL_MAX_LEVEL, SKILL_MORPH_UNLOCK_LEVEL, getSkillMpCost } from '../engine/skillEngine';
import { WeaponType } from '../types/combat';
import { HudSnapshot } from '../types/core';
import { MorphChoice, SkillDef } from '../types/skills';

interface SkillModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectWeapon: (weapon: WeaponType) => void;
  onUpgradeSkill: (skillId: string) => void;
  onSelectMorph: (skillId: string, morph: MorphChoice) => void;
  onEquipSlot: (slotIndex: 0 | 1 | 2, skillId: string) => void;
  onUpgradePassive: (passiveId: string) => void;
}

type ModalTab = 'skills' | 'passives';

export function SkillModal({
  hud,
  onClose,
  onSelectWeapon,
  onUpgradeSkill,
  onSelectMorph,
  onEquipSlot,
  onUpgradePassive,
}: SkillModalProps) {
  const [tab, setTab] = useState<ModalTab>('skills');

  if (!hud.skillModalOpen) {
    return null;
  }

  const progress = hud.skillProgress;
  const isFrenzy = hud.corruptionPhase === 'frenzy';
  const activeSkills = getWeaponActiveSkills(hud.weapon);
  const ultimate = getWeaponUltimate(hud.weapon);
  const equipped = progress.equippedSlots[hud.weapon];
  const ultLevel = progress.levels[ultimate.id] ?? 1;
  const ultBonusPct = (ultLevel - 1) * 12;

  const renderSkillCard = (skill: SkillDef) => {
    const level = progress.levels[skill.id] ?? 1;
    const bonusPct = (level - 1) * 12;
    const selectedMorph = progress.selectedMorph[skill.id] ?? null;
    const morphUnlocked = level >= SKILL_MORPH_UNLOCK_LEVEL;
    const morphAccent =
      selectedMorph === 'A'
        ? skill.morphA?.colorAccent ?? null
        : selectedMorph === 'B'
          ? skill.morphB?.colorAccent ?? null
          : null;
    const mpCost = getSkillMpCost(skill, progress, false);
    const canUpgrade = progress.sp > 0 && level < SKILL_MAX_LEVEL;
    const equippedIdx = equipped.indexOf(skill.id);

    return (
      <article
        key={skill.id}
        className={`flex flex-col justify-between border bg-[#10141e]/95 p-3 transition-colors ${
          equippedIdx !== -1 ? 'border-[#c49b5f]/75' : 'border-[#8b6b3d]/35'
        }`}
      >
        <div>
          {/* Top Row: Icon + Name + Stats + Upgrade */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center border bg-[#0b0e15]"
                style={{ borderColor: morphAccent ?? '#8b6b3d' }}
              >
                <SkillIcon
                  id={skill.id}
                  className="h-9 w-9"
                  corrupted={isFrenzy}
                  morphColor={morphAccent}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <h3 className="truncate font-display text-sm font-bold text-[#f3e7d0]">
                    {skill.name}
                  </h3>
                  <span className="tabular-nums text-[11px] font-semibold text-[#e5c07b] shrink-0">
                    Cấp {level}/{SKILL_MAX_LEVEL}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] tabular-nums text-[#a8a093]">
                  <span className="text-[#93c5fd]">{mpCost} MP</span>
                  <span>·</span>
                  <span>Hồi {skill.cooldown.toFixed(1)}s</span>
                  {bonusPct > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-[#fbbf24]">+{bonusPct}% uy lực</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!canUpgrade}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpgradeSkill(skill.id);
              }}
              className={`flex shrink-0 items-center gap-1 border px-2 py-1 text-[11px] font-semibold transition-colors ${
                canUpgrade
                  ? 'border-[#e5c07b] bg-[#2c2113] text-[#fef3c7] hover:bg-[#3f2f1a]'
                  : 'cursor-not-allowed border-[#8b6b3d]/25 bg-[#131722] text-[#6d685e]'
              }`}
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>{level >= SKILL_MAX_LEVEL ? 'Tối đa' : '1 SP'}</span>
            </button>
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-[#cfc7b8]">{skill.description}</p>
        </div>

        {/* Equip Slots [Ô 1] [Ô 2] [Ô 3] */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#8b6b3d]/25 pt-2">
          <span className="text-[10px] font-medium text-[#9b9588]">Gắn phím nhanh:</span>
          <div className="flex items-center gap-1">
            {([0, 1, 2] as const).map((slotIdx) => {
              const isEquippedHere = equipped[slotIdx] === skill.id;
              return (
                <button
                  key={slotIdx}
                  type="button"
                  aria-pressed={isEquippedHere}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onEquipSlot(slotIdx, skill.id);
                  }}
                  className={`border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                    isEquippedHere
                      ? 'border-[#f59e0b] bg-[#302310] text-[#fde68a]'
                      : 'border-[#8b6b3d]/40 bg-[#141925] text-[#b4ab9d] hover:border-[#c49b5f] hover:text-[#f3e7d0]'
                  }`}
                >
                  Ô {slotIdx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Morph A / Morph B Cards */}
        {skill.morphA && skill.morphB && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {([skill.morphA, skill.morphB] as const).map((morph) => {
              const isSelected = selectedMorph === morph.id;
              return (
                <button
                  key={morph.id}
                  type="button"
                  disabled={!morphUnlocked}
                  aria-pressed={isSelected}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectMorph(skill.id, morph.id);
                  }}
                  style={{
                    borderColor: isSelected
                      ? morph.colorAccent
                      : morphUnlocked
                        ? 'rgba(139,107,61,0.4)'
                        : 'rgba(139,107,61,0.18)',
                  }}
                  className={`flex flex-col items-start border p-2 text-left transition-colors ${
                    !morphUnlocked
                      ? 'cursor-not-allowed bg-[#0c0f17]/80 opacity-65'
                      : isSelected
                        ? 'bg-[#1a1f2e]'
                        : 'bg-[#0d111b] hover:bg-[#151b29]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className="text-[10px] font-bold tracking-wide"
                      style={{ color: morphUnlocked ? morph.colorAccent : '#8b857a' }}
                    >
                      Biến thể {morph.id}: {morph.name}
                    </span>
                    {!morphUnlocked ? (
                      <Lock className="h-3 w-3 shrink-0 text-[#7d766b]" aria-hidden="true" />
                    ) : isSelected ? (
                      <span
                        className="h-2 w-2 shrink-0"
                        style={{ backgroundColor: morph.colorAccent }}
                      />
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[10px] leading-snug text-[#a9a295]">
                    {morphUnlocked ? morph.description : `Mở khóa tại Cấp ${SKILL_MORPH_UNLOCK_LEVEL} — ${morph.description}`}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </article>
    );
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#06080e]/84 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Bảng Kỹ Năng & Bị Động"
        className="flex max-h-[88vh] w-full max-w-[980px] flex-col border border-[#a68149] bg-[#0d1017]/98 text-[#e7e2d5] shadow-[0_24px_64px_rgba(0,0,0,0.88)]"
      >
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8b6b3d]/50 px-5 py-3">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#e5c07b]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold tracking-wide text-[#f3e7d0]">
                Bảng Kỹ Năng — {WEAPONS[hud.weapon].name}
              </h2>
              <p className="text-[11px] text-[#9b9588]">
                Nâng cấp mở khóa Biến Thể ở Cấp 3 · Tối đa Cấp 5 (+12% uy lực mỗi cấp)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border border-[#c49b5f]/70 bg-[#1d170f] px-3 py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
              <span className="text-[11px] text-[#d6c9b4]">Điểm Kỹ Năng (SP):</span>
              <span className="tabular-nums text-sm font-bold text-[#fde68a]">{progress.sp}</span>
            </div>

            <button
              type="button"
              aria-label="Đóng bảng kỹ năng"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              className="flex h-8 w-8 items-center justify-center border border-[#8b6b3d]/60 bg-[#151923] text-[#c4b79f] hover:border-[#c49b5f] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Sub-bar: Tabs + Weapon Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8b6b3d]/35 bg-[#0a0d14] px-5 py-2">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Phân mục kỹ năng">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'skills'}
              onClick={(e) => {
                e.currentTarget.blur();
                setTab('skills');
              }}
              className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'skills'
                  ? 'border-[#e5c07b] bg-[#2a2013] text-[#fef3c7]'
                  : 'border-[#8b6b3d]/35 bg-[#121620] text-[#b4ab9d] hover:border-[#c49b5f]'
              }`}
            >
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kỹ Năng Vũ Khí</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'passives'}
              onClick={(e) => {
                e.currentTarget.blur();
                setTab('passives');
              }}
              className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'passives'
                  ? 'border-[#e5c07b] bg-[#2a2013] text-[#fef3c7]'
                  : 'border-[#8b6b3d]/35 bg-[#121620] text-[#b4ab9d] hover:border-[#c49b5f]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bị Động (3 Nhánh)</span>
            </button>
          </div>

          {tab === 'skills' && (
            <div className="flex items-center gap-1" role="group" aria-label="Chọn dòng vũ khí">
              {WEAPON_ORDER.map((wId) => {
                const active = hud.weapon === wId;
                return (
                  <button
                    key={wId}
                    type="button"
                    aria-pressed={active}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectWeapon(wId);
                    }}
                    className={`border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[#f59e0b] bg-[#2c2112] text-[#fde68a]'
                        : 'border-[#8b6b3d]/35 bg-[#121620] text-[#a9a194] hover:border-[#c49b5f] hover:text-[#f3e7d0]'
                    }`}
                  >
                    {WEAPONS[wId].shortName}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-4 sm:p-5">
          {tab === 'skills' ? (
            <div className="space-y-3">
              {/* 4 Active Skills Grid */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {activeSkills.map(renderSkillCard)}
              </div>

              {/* Ultimate Card [Phím 4] */}
              <article className="flex flex-wrap items-center justify-between gap-3 border border-[#f59e0b]/75 bg-gradient-to-r from-[#1c150c] via-[#131520] to-[#1a1122] p-3.5">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="flex h-13 w-13 shrink-0 items-center justify-center border border-[#fbbf24] bg-[#0c0f17] shadow-[0_0_16px_rgba(245,158,11,0.28)]">
                    <SkillIcon id={ultimate.id} className="h-10 w-10" corrupted={isFrenzy} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="border border-[#f59e0b]/70 bg-[#2d1f0d] px-1.5 py-0.5 text-[10px] font-bold text-[#fde68a]">
                        TUYỆT CHIÊU · PHÍM 4
                      </span>
                      <h3 className="font-display text-sm font-bold text-[#fef3c7]">
                        {ultimate.name}
                      </h3>
                      <span className="tabular-nums text-[11px] font-semibold text-[#fbbf24]">
                        Cấp {ultLevel}/{SKILL_MAX_LEVEL}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[10px] tabular-nums text-[#c4b8a4]">
                      <span className="text-[#fde68a]">100 Chiến Ý</span>
                      <span>·</span>
                      <span className="text-[#93c5fd]">0 MP</span>
                      <span>·</span>
                      <span className="text-[#d8b4fe]">+15% Ô Nhiễm</span>
                      <span>·</span>
                      <span>Hồi {ultimate.cooldown.toFixed(0)}s</span>
                      {ultBonusPct > 0 && (
                        <>
                          <span>·</span>
                          <span className="text-[#fbbf24]">+{ultBonusPct}% uy lực</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#d9d0c1]">
                      {ultimate.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={progress.sp <= 0 || ultLevel >= SKILL_MAX_LEVEL}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpgradeSkill(ultimate.id);
                  }}
                  className={`flex shrink-0 items-center gap-1 border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    progress.sp > 0 && ultLevel < SKILL_MAX_LEVEL
                      ? 'border-[#fbbf24] bg-[#332410] text-[#fef3c7] hover:bg-[#473316]'
                      : 'cursor-not-allowed border-[#8b6b3d]/25 bg-[#131722] text-[#6d685e]'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ultLevel >= SKILL_MAX_LEVEL ? 'Tối đa' : 'Nâng cấp (1 SP)'}</span>
                </button>
              </article>
            </div>
          ) : (
            /* 3 Passive Branches Grid */
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {PASSIVE_BRANCH_ORDER.map((branch) => {
                const meta = PASSIVE_BRANCH_META[branch];
                const items = PASSIVES.filter((p) => p.branch === branch);
                return (
                  <div
                    key={branch}
                    className="flex flex-col border border-[#8b6b3d]/45 bg-[#10141e]/95"
                  >
                    <div
                      className="border-b border-[#8b6b3d]/35 px-3.5 py-2.5"
                      style={{ borderTop: `2px solid ${meta.accent}` }}
                    >
                      <h3 className="font-display text-sm font-bold text-[#f3e7d0]">
                        Nhánh {meta.label}
                      </h3>
                      <p className="mt-0.5 text-[10px] text-[#9b9588]">{meta.subtitle}</p>
                    </div>

                    <div className="space-y-2.5 p-3">
                      {items.map((passive) => {
                        const lv = progress.passiveLevels[passive.id] ?? 0;
                        const canUp = progress.sp > 0 && lv < passive.maxLevel;
                        return (
                          <article
                            key={passive.id}
                            className="border border-[#8b6b3d]/30 bg-[#0b0e16] p-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#8b6b3d]/45 bg-[#121622]">
                                  <SkillIcon id={passive.id} className="h-7 w-7" />
                                </div>
                                <div className="min-w-0">
                                  <h4 className="truncate text-xs font-bold text-[#f3e7d0]">
                                    {passive.name}
                                  </h4>
                                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] tabular-nums">
                                    <span style={{ color: meta.accent }} className="font-semibold">
                                      Cấp {lv}/{passive.maxLevel}
                                    </span>
                                    <span className="text-[#8f887d]">· {passive.unitLabel}</span>
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={!canUp}
                                onClick={(e) => {
                                  e.currentTarget.blur();
                                  onUpgradePassive(passive.id);
                                }}
                                className={`flex shrink-0 items-center gap-0.5 border px-2 py-1 text-[10px] font-semibold transition-colors ${
                                  canUp
                                    ? 'border-[#e5c07b] bg-[#2a2013] text-[#fef3c7] hover:bg-[#3d2e1b]'
                                    : 'cursor-not-allowed border-[#8b6b3d]/25 bg-[#131722] text-[#6d685e]'
                                }`}
                              >
                                <Plus className="h-3 w-3" aria-hidden="true" />
                                <span>{lv >= passive.maxLevel ? 'Max' : '1 SP'}</span>
                              </button>
                            </div>

                            <p className="mt-2 text-[10.5px] leading-relaxed text-[#bfb7a9]">
                              {passive.description}
                            </p>

                            {/* 3-pip level bar */}
                            <div className="mt-2 flex items-center gap-1">
                              {[1, 2, 3].map((pip) => (
                                <span
                                  key={pip}
                                  className="h-1 flex-1"
                                  style={{
                                    backgroundColor:
                                      pip <= lv ? meta.accent : 'rgba(139,107,61,0.22)',
                                  }}
                                />
                              ))}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
