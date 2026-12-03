import {
  Crosshair, Eye, EyeOff, Flame, Layers, RotateCcw, ShieldAlert, Sliders, Sparkles, Swords, TimerReset, X, Zap,
} from 'lucide-react';
import { CAMERA_ZOOM_MAX, CAMERA_ZOOM_MIN } from '../config/constants';
import { getEnhanceTierLabel, getRarityConfig, RARITY_TIERS, RarityTier } from '../config/rarities';
import { WEAPON_ORDER, WEAPONS } from '../config/weapons';
import { TELEPORT_PRESETS } from '../data/testMap';
import { DummyAiMode, WeaponType } from '../types/combat';
import { HudSnapshot } from '../types/core';

interface DevPanelProps {
  hud: HudSnapshot;
  onClose: () => void;
  onToggleDebug: () => void;
  onChangeZoom: (zoom: number) => void;
  onChangeCorruption: (value: number) => void;
  onSelectWeapon: (weapon: WeaponType) => void;
  onChangeWeaponRarity: (rarity: RarityTier) => void;
  onChangeWeaponEnhance: (enhance: number) => void;
  onOpenIconGallery: () => void;
  onChangeDummyAiMode: (mode: DummyAiMode) => void;
  onAddCorruption: (delta: number) => void;
  onApplyAllStatuses: () => void;
  onFillResolve: () => void;
  onAddSp: (amount: number) => void;
  onClearCooldowns: () => void;
  onResetSp: () => void;
  onTeleport: (preset: keyof typeof TELEPORT_PRESETS) => void;
  onHealAndReset: () => void;
}

const AI_MODES: Array<{ id: DummyAiMode; label: string }> = [
  { id: 'off', label: 'Tắt' },
  { id: 'normal', label: 'Thường' },
  { id: 'aggressive', label: 'Hung Hãn' },
];

export function DevPanel({
  hud,
  onClose,
  onToggleDebug,
  onChangeZoom,
  onChangeCorruption,
  onSelectWeapon,
  onChangeWeaponRarity,
  onChangeWeaponEnhance,
  onOpenIconGallery,
  onChangeDummyAiMode,
  onAddCorruption,
  onApplyAllStatuses,
  onFillResolve,
  onAddSp,
  onClearCooldowns,
  onResetSp,
  onTeleport,
  onHealAndReset,
}: DevPanelProps) {
  if (!hud.devPanelOpen) {
    return null;
  }

  const activeRarity = getRarityConfig(hud.weaponRarity);

  return (
    <aside
      aria-label="Bảng Test Kỹ Thuật — Gate 2.1"
      className="pointer-events-auto fixed top-4 right-4 z-20 max-h-[calc(100vh-2rem)] w-[332px] overflow-y-auto border border-[#8b6b3d] bg-[#0d1017]/95 text-[#e7e2d5] shadow-[0_14px_38px_rgba(0,0,0,0.78)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#8b6b3d]/45 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#c49b5f]" aria-hidden="true" />
          <h2 className="text-xs font-semibold tracking-wide text-[#f3e7d0]">
            Bảng Test Kỹ Thuật — Gate 2.1
          </h2>
        </div>
        <button
          type="button"
          aria-label="Đóng bảng test"
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          className="flex h-6 w-6 items-center justify-center border border-[#8b6b3d]/50 bg-[#171c26] text-[#c4b79f] hover:border-[#c49b5f] hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-3 p-3.5 text-xs">
        {/* Live Telemetry Readouts */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 border border-[#8b6b3d]/30 bg-[#121620] px-2.5 py-2 tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-[#9b9588]">FPS / dt</span>
            <span className="font-semibold text-[#e5c07b]">
              {hud.fps} / {hud.dtMs}ms
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#9b9588]">Tọa độ</span>
            <span className="font-medium text-[#e7e2d5]">
              {hud.playerX}, {hud.playerY}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#9b9588]">Dash CD</span>
            <span className="font-medium text-[#e7e2d5]">{hud.dashCooldown}s</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#9b9588]">Trạng thái</span>
            <span className="font-medium text-[#d6c9b4]">
              {hud.grounded ? 'ground' : 'air'}{hud.isDashing ? '/dash' : ''}
            </span>
          </div>
        </div>

        {/* 4 Weapon Switcher */}
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[#c6bfb2]">
            <Swords className="h-3.5 w-3.5 text-[#c49b5f]" aria-hidden="true" />
            <span>Đổi nhanh 4 Dòng Vũ Khí</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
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
                  className={`border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#f59e0b] bg-[#2e2313] text-[#fef3c7]'
                      : 'border-[#8b6b3d]/55 bg-[#151a24] text-[#e7dcc8] hover:border-[#c49b5f]'
                  }`}
                >
                  {WEAPONS[wId].shortName}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-[10px] leading-snug text-[#9b9588]">
            {WEAPONS[hud.weapon].mechanicSummary}
          </p>
        </div>

        {/* Gate 2.1: Weapon Rarity (1-9), Enhance (+0..+15) & Icon Gallery */}
        <div className="space-y-2 border-t border-[#8b6b3d]/25 pt-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-[#c6bfb2]">Bậc vũ khí đang cầm</span>
              <span style={{ color: activeRarity.color }} className="font-semibold">
                B{hud.weaponRarity} · {activeRarity.name} (Cấp {activeRarity.silhouetteTier})
              </span>
            </div>
            <div className="grid grid-cols-9 gap-1" role="group" aria-label="Chọn bậc vũ khí 1 đến 9">
              {RARITY_TIERS.map((t) => {
                const c = getRarityConfig(t);
                const selected = hud.weaponRarity === t;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={selected}
                    title={`Bậc ${t}: ${c.name}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onChangeWeaponRarity(t);
                    }}
                    style={{
                      borderColor: selected ? c.color : 'rgba(139,107,61,0.35)',
                      backgroundColor: selected ? c.bgColor : '#151a24',
                      color: c.color,
                    }}
                    className="border py-1 text-[11px] font-bold tabular-nums"
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <label htmlFor="dev-weapon-enhance" className="text-[#c6bfb2]">Cấp cường hóa</label>
              <span className="tabular-nums font-semibold text-[#fde68a]">
                +{hud.weaponEnhance} · {getEnhanceTierLabel(hud.weaponEnhance)}
              </span>
            </div>
            <input
              id="dev-weapon-enhance"
              type="range"
              min={0}
              max={15}
              step={1}
              value={hud.weaponEnhance}
              onChange={(e) => onChangeWeaponEnhance(parseInt(e.target.value, 10))}
              className="ash-slider w-full"
            />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenIconGallery();
            }}
            className="flex w-full items-center justify-center gap-1.5 border border-[#c49b5f] bg-[#241c12] px-3 py-1.5 text-[11px] font-semibold text-[#fef3c7] transition-colors hover:bg-[#362919]"
          >
            <Layers className="h-3.5 w-3.5 text-[#fde68a]" aria-hidden="true" />
            <span>Mở Phòng Trưng Bày Icon SVG</span>
          </button>
        </div>

        {/* 3-Mode Dummy AI & Hitbox Debug */}
        <div className="space-y-1.5">
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#c6bfb2]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#ef4444]" aria-hidden="true" />
              <span>AI Hình nộm thử đòn</span>
            </div>
            <div className="grid grid-cols-3 gap-1" role="group" aria-label="Chế độ AI hình nộm">
              {AI_MODES.map((m) => {
                const active = hud.dummyAiMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onChangeDummyAiMode(m.id);
                    }}
                    className={`border px-2 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? m.id === 'aggressive'
                          ? 'border-[#ef4444] bg-[#331319] text-[#fecaca]'
                          : m.id === 'normal'
                            ? 'border-[#f59e0b] bg-[#2e2313] text-[#fef3c7]'
                            : 'border-[#94a3b8] bg-[#1e2532] text-[#e2e8f0]'
                        : 'border-[#8b6b3d]/45 bg-[#151a24] text-[#a69f92] hover:border-[#c49b5f] hover:text-[#e7dcc8]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            aria-pressed={hud.showDebug}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleDebug();
            }}
            className={`flex w-full items-center justify-between border px-3 py-1.5 text-[11px] font-medium transition-colors ${
              hud.showDebug
                ? 'border-[#10b981] bg-[#0f2922] text-[#a7f3d0]'
                : 'border-[#8b6b3d]/55 bg-[#151a24] text-[#e7e2d5] hover:border-[#c49b5f]'
            }`}
          >
            <span>Hiển thị Hitbox &amp; Safe Zone</span>
            {hud.showDebug ? (
              <Eye className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-[#9b9588]" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Quick Combat & Gate 1.3 Skill Tests */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onAddSp(5);
              }}
              className="flex items-center justify-center gap-1 border border-[#e5c07b]/75 bg-[#292012] px-2 py-1.5 text-[11px] font-medium text-[#fef3c7] hover:bg-[#3b2e19]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
              <span>+5 SP ({hud.skillProgress.sp})</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onFillResolve();
              }}
              className="flex items-center justify-center gap-1 border border-[#f59e0b]/75 bg-[#2a1f0e] px-2 py-1.5 text-[11px] font-medium text-[#fde68a] hover:bg-[#3d2d14]"
            >
              <Zap className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
              <span>Đầy Chiến Ý (100)</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onClearCooldowns();
              }}
              className="flex items-center justify-center gap-1 border border-[#38bdf8]/60 bg-[#10202e] px-2 py-1.5 text-[11px] font-medium text-[#bae6fd] hover:bg-[#173046]"
            >
              <TimerReset className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
              <span>Xóa hồi chiêu Skill</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResetSp();
              }}
              className="flex items-center justify-center gap-1 border border-[#ef4444]/60 bg-[#261217] px-2 py-1.5 text-[11px] font-medium text-[#fecaca] hover:bg-[#381a21]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#f87171]" aria-hidden="true" />
              <span>Tẩy toàn bộ SP</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onAddCorruption(25);
              }}
              className="flex items-center justify-center gap-1 border border-[#a855f7]/70 bg-[#211330] px-2 py-1.5 text-[11px] font-medium text-[#e9d5ff] hover:bg-[#311c47]"
            >
              <Flame className="h-3.5 w-3.5 text-[#c084fc]" aria-hidden="true" />
              <span>+25% Ô Nhiễm</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onApplyAllStatuses();
              }}
              className="border border-[#f59e0b]/60 bg-[#1a1822] px-2 py-1.5 text-[11px] font-medium text-[#f5e8ce] hover:border-[#fbbf24]"
            >
              Áp 5 Trạng Thái
            </button>
          </div>
        </div>

        {/* Camera Zoom & Corruption Sliders */}
        <div className="space-y-2 border-t border-[#8b6b3d]/25 pt-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <label htmlFor="dev-camera-zoom" className="text-[#c6bfb2]">Camera Zoom</label>
              <span className="tabular-nums font-semibold text-[#e5c07b]">{hud.cameraZoom.toFixed(2)}x</span>
            </div>
            <input
              id="dev-camera-zoom"
              type="range"
              min={CAMERA_ZOOM_MIN}
              max={CAMERA_ZOOM_MAX}
              step={0.05}
              value={hud.cameraZoom}
              onChange={(e) => onChangeZoom(parseFloat(e.target.value))}
              className="ash-slider w-full"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <label htmlFor="dev-corruption" className="text-[#c6bfb2]">Thanh Ô Nhiễm</label>
              <span className="tabular-nums font-semibold text-[#c084fc]">{hud.corruption}%</span>
            </div>
            <input
              id="dev-corruption"
              type="range"
              min={0}
              max={100}
              step={5}
              value={hud.corruption}
              onChange={(e) => onChangeCorruption(parseInt(e.target.value, 10))}
              className="ash-slider w-full"
            />
          </div>
        </div>

        {/* Quick Teleport Presets */}
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[#c6bfb2]">
            <Crosshair className="h-3.5 w-3.5 text-[#c49b5f]" aria-hidden="true" />
            <span>Dịch chuyển nhanh</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(TELEPORT_PRESETS) as Array<keyof typeof TELEPORT_PRESETS>).map((key) => (
              <button
                key={key}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTeleport(key);
                }}
                className="border border-[#8b6b3d]/55 bg-[#151a24] px-2 py-1.5 text-[11px] font-medium text-[#e7dcc8] transition-colors hover:border-[#c49b5f] hover:bg-[#221d17]"
              >
                {TELEPORT_PRESETS[key].label}
              </button>
            ))}
          </div>
        </div>

        {/* Heal & Reset Dummies */}
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onHealAndReset();
          }}
          className="flex w-full items-center justify-center gap-2 border border-[#c49b5f] bg-[#2a2115] px-3 py-2 text-xs font-semibold text-[#f5e8ce] transition-colors hover:bg-[#3d2f1d]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hồi đầy HP / Reset Hình nộm</span>
        </button>
      </div>
    </aside>
  );
}
