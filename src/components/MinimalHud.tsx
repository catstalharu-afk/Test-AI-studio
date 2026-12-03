import { useState } from 'react';
import { BookOpen, ChevronRight, EyeOff, Flame, Keyboard, Shield, Sparkles, Swords, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { SkillIcon } from '../assets/SkillIcons';
import { WeaponIcon } from '../assets/WeaponIcons';
import { getEnhanceVisualTier, getRarityConfig } from '../config/rarities';
import { WEAPON_ORDER, WEAPONS } from '../config/weapons';
import { WeaponType } from '../types/combat';
import { HudSnapshot } from '../types/core';

interface MinimalHudProps {
  hud: HudSnapshot;
  onAdvanceDialogue: () => void;
  onCloseDialogue: () => void;
  onSelectWeapon: (weapon: WeaponType) => void;
  onCastSkill: (slotIndex: 0 | 1 | 2 | 3) => void;
  onToggleSkillModal: () => void;
  onToggleSoundMute: () => void;
}

export function MinimalHud({
  hud,
  onAdvanceDialogue,
  onCloseDialogue,
  onSelectWeapon,
  onCastSkill,
  onToggleSkillModal,
  onToggleSoundMute,
}: MinimalHudProps) {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const mpPct = Math.max(0, Math.min(100, (hud.mp / hud.maxMp) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const corrPct = Math.max(0, Math.min(100, hud.corruption));
  const resolvePct = Math.max(0, Math.min(100, (hud.resolve / hud.maxResolve) * 100));

  const [showKeyHints, setShowKeyHints] = useState(true);
  const dialogue = hud.activeDialogue;
  const isLastLine = dialogue ? dialogue.currentIndex >= dialogue.lines.length - 1 : false;
  const isFrenzy = hud.corruptionPhase === 'frenzy';
  const weaponRarityCfg = getRarityConfig(hud.weaponRarity);
  const weaponEnhanceTier = getEnhanceVisualTier(hud.weaponEnhance);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Top-Left Ash-Steam Vitality & Combat Cluster */}
      <div className="flex items-start justify-between">
        <section
          aria-label="Chỉ số nhân vật"
          className={`w-[304px] border bg-[#0d1017]/92 px-3.5 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.65)] ${
            isFrenzy ? 'border-[#a855f7]/90' : 'border-[#8b6b3d]/80'
          }`}
        >
          {/* Area Name & Zone Context */}
          <div className="mb-2 flex items-baseline justify-between gap-2 border-b border-[#8b6b3d]/35 pb-1.5">
            <h1 className="font-display text-sm font-semibold tracking-wide text-[#e7dcc8] truncate">
              {hud.mapName}
            </h1>
            {(hud.inSafeZone || hud.inLanternZone) && (
              <span className="flex items-center gap-1 text-[11px] font-medium text-[#e0b872] whitespace-nowrap shrink-0">
                {hud.inLanternZone ? (
                  <>
                    <Flame className="h-3 w-3 text-[#f59e0b]" aria-hidden="true" />
                    Trấn Yểm
                  </>
                ) : (
                  <>
                    <Shield className="h-3 w-3 text-[#c49b5f]" aria-hidden="true" />
                    An Toàn
                  </>
                )}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            {/* HP Bar */}
            <div>
              <div className="mb-0.5 flex items-center justify-between text-[11px] leading-none">
                <span className="font-medium text-[#d6c9b4]">Sinh lực (HP)</span>
                <span className="tabular-nums font-semibold text-[#f3ebe0]">
                  {hud.hp} / {hud.maxHp}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden border border-[#5a3b2e] bg-[#161215]">
                <div
                  className="h-full bg-gradient-to-r from-[#7f1d1d] via-[#b91c1c] to-[#dc2626] transition-[width] duration-100"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            {/* MP Bar */}
            <div>
              <div className="mb-0.5 flex items-center justify-between text-[11px] leading-none">
                <span className="font-medium text-[#c5cedb]">Linh khí (MP)</span>
                <span className="tabular-nums font-semibold text-[#e2e8f0]">
                  {hud.mp} / {hud.maxMp}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden border border-[#2b3c58] bg-[#0f141e]">
                <div
                  className="h-full bg-gradient-to-r from-[#1e3a8a] via-[#2563eb] to-[#3b82f6] transition-[width] duration-100"
                  style={{ width: `${mpPct}%` }}
                />
              </div>
            </div>

            {/* Stamina + Resolve Row */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-0.5 flex items-center justify-between text-[10px] leading-none">
                  <span className="text-[#c9b48a]">Thể lực</span>
                  <span className="tabular-nums text-[#e5d4b3]">{hud.stamina}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden border border-[#5a472a] bg-[#14130f]">
                  <div
                    className="h-full bg-gradient-to-r from-[#a16207] via-[#d97706] to-[#f59e0b] transition-[width] duration-75"
                    style={{ width: `${stamPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-0.5 flex items-center justify-between text-[10px] leading-none">
                  <span className="text-[#e0c188]">Chiến Ý</span>
                  <span className="tabular-nums text-[#fde68a]">
                    {hud.resolve}/{hud.maxResolve}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden border border-[#6e5225] bg-[#17130d]">
                  <div
                    className="h-full bg-gradient-to-r from-[#b45309] via-[#f59e0b] to-[#fef08a] transition-[width] duration-100"
                    style={{ width: `${resolvePct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Corruption Bar + Frenzy Pulse Banner */}
            <div>
              <div className="mb-0.5 flex items-center justify-between text-[10px] leading-none">
                <span className="flex items-center gap-1 text-[#c4b1d9]">
                  Ô Nhiễm Sương
                  {isFrenzy && (
                    <span className="animate-pulse font-semibold text-[#d8b4fe]">
                      · Cận Cuồng +20% ATK
                    </span>
                  )}
                </span>
                <span className={`tabular-nums font-semibold ${isFrenzy ? 'text-[#e879f9]' : 'text-[#ddd6fe]'}`}>
                  {hud.corruption}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden border border-[#4a3260] bg-[#14101c]">
                <div
                  className="h-full bg-gradient-to-r from-[#581c87] via-[#7e22ce] to-[#a855f7] transition-[width] duration-100"
                  style={{ width: `${corrPct}%` }}
                />
              </div>
            </div>

            {/* Active Weapon & Class-Specific Resource Row */}
            <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#8b6b3d]/30 pt-2">
              <div className="flex min-w-0 items-center gap-2">
                <div
                  style={{ backgroundColor: weaponRarityCfg.bgColor, borderColor: weaponRarityCfg.borderColor }}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center border ${
                    weaponRarityCfg.animatedBorder
                      ? 'ash-shimmer-tier9'
                      : weaponEnhanceTier === 3
                        ? 'ash-awakened-shimmer'
                        : ''
                  }`}
                >
                  <WeaponIcon type={hud.weapon} rarity={hud.weaponRarity} enhance={hud.weaponEnhance} size={32} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span style={{ color: weaponRarityCfg.color }} className="truncate">
                      {hud.weaponName}
                    </span>
                    {hud.weaponEnhance > 0 && (
                      <span className="shrink-0 tabular-nums text-[#fde68a]">+{hud.weaponEnhance}</span>
                    )}
                  </div>
                  <p className="truncate text-[10px] text-[#9b9588]">
                    {weaponRarityCfg.name} · {hud.weaponSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {hud.weapon === 'katana' && (
                  <div className="flex items-center gap-1" aria-label={`Kiếm Ý ${hud.swordIntent} trên ${hud.maxSwordIntent}`}>
                    {Array.from({ length: hud.maxSwordIntent }).map((_, idx) => {
                      const filled = idx < hud.swordIntent;
                      return (
                        <span
                          key={idx}
                          className={`block h-2.5 w-2.5 rotate-45 border transition-colors ${
                            filled
                              ? 'border-[#fef08a] bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.75)]'
                              : 'border-[#6e5530] bg-[#161922]'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
                {hud.perfectDashEmpowered && (
                  <span className="flex items-center gap-0.5 border border-[#fbbf24]/80 bg-[#2e2311] px-1.5 py-0.5 text-[10px] font-semibold text-[#fde68a]">
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    +35%
                  </span>
                )}
                {hud.fortified && (
                  <span className="flex items-center gap-0.5 border border-[#f59e0b]/80 bg-[#2b2010] px-1.5 py-0.5 text-[10px] font-semibold text-[#fde68a]">
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    Giáp
                  </span>
                )}
                {hud.guaranteedCrit && (
                  <span className="border border-[#ef4444]/85 bg-[#2d1318] px-1.5 py-0.5 text-[10px] font-semibold text-[#fecaca]">
                    Chí Mạng
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Top-Right Compact Audio Mute Toggle (shifts cleanly left when F9 DevPanel is open) */}
        <button
          type="button"
          aria-label={hud.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          title={hud.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          aria-pressed={hud.soundMuted}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleSoundMute();
          }}
          className={`pointer-events-auto flex h-9 w-9 items-center justify-center border bg-[#0d1017]/90 transition-all shadow-[0_6px_18px_rgba(0,0,0,0.55)] ${
            hud.devPanelOpen ? 'mr-[344px]' : ''
          } ${
            hud.soundMuted
              ? 'border-[#6b5a42]/60 text-[#8a8275] hover:border-[#c49b5f] hover:text-[#e7dcc8]'
              : 'border-[#8b6b3d]/85 text-[#e5c07b] hover:border-[#fde047] hover:text-[#fef3c7]'
          }`}
        >
          {hud.soundMuted ? (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Bottom Area: RPG Dialogue Overlay OR Compact Key Legend + 4-Weapon Quick Switch */}
      <div className="flex flex-col gap-3">
        {dialogue && (
          <div
            role="dialog"
            aria-label={`Hội thoại với ${dialogue.speaker}`}
            className="pointer-events-auto mx-auto w-full max-w-2xl border border-[#8b6b3d] bg-[#0d1017]/95 px-5 py-4 shadow-[0_14px_40px_rgba(0,0,0,0.82)]"
          >
            <div className="mb-2.5 flex items-start justify-between gap-4 border-b border-[#8b6b3d]/40 pb-2">
              <div>
                <div className="flex items-baseline gap-2.5">
                  <h2 className="font-display text-lg font-bold text-[#f3e7d0]">
                    {dialogue.speaker}
                  </h2>
                  <span className="text-xs font-medium text-[#c49b5f]">
                    {dialogue.title}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#9b9588]">{dialogue.roleLabel}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng hội thoại"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCloseDialogue();
                }}
                className="flex h-7 w-7 items-center justify-center border border-[#8b6b3d]/50 bg-[#161a24] text-[#c4b79f] transition-colors hover:border-[#c49b5f] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="min-h-[60px] text-[15px] leading-relaxed text-[#e7e2d5]">
              {dialogue.lines[dialogue.currentIndex]}
            </p>

            <div className="mt-3 flex items-center justify-between border-t border-[#8b6b3d]/25 pt-2.5">
              <span className="tabular-nums text-xs text-[#9b9588]">
                Trang {dialogue.currentIndex + 1} / {dialogue.lines.length} · Esc để thoát
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onAdvanceDialogue();
                }}
                className="flex items-center gap-1.5 border border-[#c49b5f] bg-[#2a2115] px-3.5 py-1.5 text-xs font-semibold text-[#f5e8ce] transition-colors hover:bg-[#3d2f1d] whitespace-nowrap shrink-0"
              >
                <span>{isLastLine ? 'Kết thúc [F / Enter]' : 'Tiếp theo [F / Enter]'}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Bottom Row: Compact Control Strip (Left) + Skill Bar (Center) + 4-Weapon Quick Switch (Right) */}
        {!dialogue && !hud.skillModalOpen && (
          <div className="flex flex-wrap items-end justify-between gap-2">
            {/* Bottom-Left Compact Key Legend */}
            <div>
              {showKeyHints ? (
                <div className="flex items-center gap-2 border border-[#8b6b3d]/40 bg-[#0D1017]/68 px-2.5 py-1 text-[10px] leading-tight text-[#c6bfb2]/90">
                  <div className="flex flex-wrap items-center">
                    <span className="font-semibold text-[#e5c07b]">A/D</span>
                    <span className="ml-1">Di chuyển</span>
                    <span className="mx-1 text-[#64553e]" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#e5c07b]">Space</span>
                    <span className="ml-1">Nhảy</span>
                    <span className="mx-1 text-[#64553e]" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#e5c07b]">S+Space</span>
                    <span className="ml-1">Tụt bệ</span>
                    <span className="mx-1 text-[#64553e]" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#e5c07b]">W+J</span>
                    <span className="ml-1">Chém lên</span>
                    <span className="mx-1 text-[#64553e]" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#e5c07b]">S+J</span>
                    <span className="ml-1">Bổ xuống</span>
                    <span className="mx-1 text-[#64553e]" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#e5c07b]">Shift</span>
                    <span className="ml-1">Dash</span>
                    <span className="mx-1 text-[#64553e]" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#e5c07b]">1–4</span>
                    <span className="ml-1">Chiêu</span>
                    <span className="mx-1 text-[#64553e]" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#e5c07b]">V/F/F9</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Ẩn gợi ý phím"
                    title="Ẩn gợi ý phím"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setShowKeyHints(false);
                    }}
                    className="pointer-events-auto ml-0.5 flex h-4 w-4 items-center justify-center text-[#9b9588] transition-colors hover:text-[#f5e8ce]"
                  >
                    <EyeOff className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  aria-label="Hiện gợi ý phím"
                  title="Hiện gợi ý phím"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowKeyHints(true);
                  }}
                  className="pointer-events-auto flex items-center gap-1 border border-[#8b6b3d]/40 bg-[#0D1017]/68 px-2 py-1 text-[10px] text-[#c6bfb2]/90 transition-colors hover:border-[#c49b5f]/70 hover:text-[#f5e8ce]"
                >
                  <Keyboard className="h-3 w-3 text-[#e5c07b]" aria-hidden="true" />
                  <span>Phím</span>
                </button>
              )}
            </div>

            {/* Bottom-Center Ash-Steam Skill Bar [1][2][3] + Prominent Ultimate [4] + [V] Modal */}
            <div
              role="group"
              aria-label="Thanh kỹ năng chiến đấu"
              className="pointer-events-auto flex items-end gap-1.5"
            >
              {hud.skillSlots.map((slot, idx) => {
                const isUlt = slot.isUltimate;
                const onCd = slot.cooldownRemaining > 0;
                const cdRatio =
                  onCd && slot.cooldownTotal > 0
                    ? Math.min(1, slot.cooldownRemaining / slot.cooldownTotal)
                    : 0;
                const ultReady = isUlt && hud.resolve >= slot.resolveCost && !onCd;

                return (
                  <button
                    key={slot.keyLabel}
                    type="button"
                    title={`${slot.name} [${slot.keyLabel}]`}
                    aria-label={`${slot.name} phím ${slot.keyLabel}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onCastSkill(idx as 0 | 1 | 2 | 3);
                    }}
                    className={`relative flex flex-col items-center justify-center overflow-hidden border transition-all ${
                      isUlt ? 'h-[62px] w-[62px]' : 'h-[54px] w-[54px]'
                    } ${
                      ultReady
                        ? 'border-[#fde047] bg-[#241a0d]/95 shadow-[0_0_16px_rgba(245,158,11,0.72)]'
                        : slot.ready
                          ? isFrenzy
                            ? 'border-[#a855f7]/85 bg-[#120e1c]/92 hover:border-[#d8b4fe]'
                            : 'border-[#8b6b3d]/85 bg-[#0d1017]/92 hover:border-[#e5c07b]'
                          : 'border-[#5a4a33]/55 bg-[#0a0c12]/88 opacity-75'
                    }`}
                  >
                    {/* Hotkey Top-Left */}
                    <span
                      className={`absolute top-0.5 left-1 z-20 text-[10px] font-bold leading-none tabular-nums ${
                        ultReady ? 'text-[#fef08a]' : 'text-[#e5c07b]'
                      }`}
                    >
                      {slot.keyLabel}
                    </span>

                    {/* Morph Indicator Top-Right (Color + Letter) */}
                    {slot.morph && slot.morphColor && (
                      <span
                        className="absolute top-0.5 right-0.5 z-20 flex h-3.5 w-3.5 items-center justify-center text-[8px] font-bold text-[#090b10]"
                        style={{ backgroundColor: slot.morphColor }}
                      >
                        {slot.morph}
                      </span>
                    )}

                    {/* Custom Ash-Steam SVG Skill Icon */}
                    <SkillIcon
                      id={slot.skillId}
                      className={isUlt ? 'h-9 w-9 -mt-1' : 'h-8 w-8 -mt-1'}
                      corrupted={isFrenzy}
                      morphColor={slot.morphColor}
                    />

                    {/* Bottom Cost Label */}
                    <span
                      className={`absolute bottom-0.5 inset-x-0 z-20 text-center text-[9px] font-semibold leading-none tabular-nums ${
                        isUlt
                          ? ultReady
                            ? 'text-[#fde047]'
                            : 'text-[#d6b779]'
                          : slot.freeByIntent
                            ? 'text-[#fbbf24]'
                            : 'text-[#93c5fd]'
                      }`}
                    >
                      {isUlt
                        ? ultReady
                          ? 'SẴN SÀNG'
                          : `${hud.resolve}/100`
                        : slot.freeByIntent
                          ? 'MIỄN'
                          : `${slot.mpCost} MP`}
                    </span>

                    {/* Ultimate Resolve Progress Fill Edge */}
                    {isUlt && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1f1911]">
                        <div
                          className="h-full bg-gradient-to-r from-[#d97706] via-[#fbbf24] to-[#fef08a]"
                          style={{ width: `${resolvePct}%` }}
                        />
                      </div>
                    )}

                    {/* Cooldown Dark Curtain + Countdown */}
                    {onCd && (
                      <>
                        <div
                          className="absolute bottom-0 left-0 right-0 z-10 bg-[#05070c]/82"
                          style={{ height: `${Math.round(cdRatio * 100)}%` }}
                        />
                        <span className="absolute inset-0 z-30 flex items-center justify-center bg-[#05070c]/45 text-xs font-bold tabular-nums text-[#f8fafc]">
                          {slot.cooldownRemaining.toFixed(1)}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}

              {/* Open Skill Modal [V] Button */}
              <button
                type="button"
                aria-label="Mở bảng kỹ năng phím V"
                title="Bảng Kỹ Năng [V]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleSkillModal();
                }}
                className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 border px-2.5 transition-colors ${
                  hud.skillProgress.sp > 0
                    ? 'border-[#e5c07b] bg-[#211a10]/92 text-[#fef3c7] hover:bg-[#332715]'
                    : 'border-[#8b6b3d]/65 bg-[#0d1017]/90 text-[#d6c9b4] hover:border-[#c49b5f]'
                }`}
              >
                <BookOpen className="h-4 w-4 text-[#e5c07b]" aria-hidden="true" />
                <span className="text-[9px] font-bold tracking-wide">[V]</span>
                {hud.skillProgress.sp > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 border border-[#fef08a] bg-[#b45309] px-1 text-[9px] font-bold tabular-nums text-[#fefce8]">
                    +{hud.skillProgress.sp}
                  </span>
                )}
              </button>
            </div>

            {/* Bottom-Right Compact 4-Weapon Quick Test Selector */}
            <div
              role="group"
              aria-label="Chuyển nhanh 4 dòng vũ khí"
              className="pointer-events-auto flex items-center gap-1 border border-[#8b6b3d]/45 bg-[#0D1017]/70 p-1"
            >
              <Sparkles className="mx-1 h-3 w-3 text-[#c49b5f]" aria-hidden="true" />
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
                    className={`border px-2 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[#e5c07b] bg-[#2c2214] text-[#fef3c7]'
                        : 'border-[#8b6b3d]/35 bg-[#121620]/80 text-[#b8b0a2] hover:border-[#c49b5f]/70 hover:text-[#f3e7d0]'
                    }`}
                  >
                    {WEAPONS[wId].shortName}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
