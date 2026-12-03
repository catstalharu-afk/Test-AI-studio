import { useCallback, useEffect, useRef, useState } from 'react';
import { DevPanel } from './components/DevPanel';
import { IconGalleryModal } from './components/IconGalleryModal';
import { MinimalHud } from './components/MinimalHud';
import { SkillModal } from './components/SkillModal';
import {
  CAMERA_ZOOM_DEFAULT,
  KATANA_MAX_INTENT,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PLAYER_MAX_HP,
  PLAYER_MAX_MP,
  PLAYER_MAX_RESOLVE,
  PLAYER_MAX_STAMINA,
  PLAYER_SPAWN_X,
} from './config/constants';
import { RarityTier } from './config/rarities';
import { WEAPONS } from './config/weapons';
import { TELEPORT_PRESETS, TEST_MAP } from './data/testMap';
import { AshSteamGameLoop } from './engine/gameLoop';
import { createInitialPlayer } from './engine/physics';
import { buildHudSkillSlots, createInitialSkillProgress } from './engine/skillEngine';
import { DummyAiMode, WeaponType } from './types/combat';
import { HudSnapshot } from './types/core';
import { MorphChoice } from './types/skills';

const INITIAL_PROGRESS = createInitialSkillProgress();
const INITIAL_PLAYER = createInitialPlayer(TEST_MAP.groundY);

const INITIAL_HUD: HudSnapshot = {
  mapName: TEST_MAP.name,
  hp: PLAYER_MAX_HP,
  maxHp: PLAYER_MAX_HP,
  mp: PLAYER_MAX_MP,
  maxMp: PLAYER_MAX_MP,
  stamina: PLAYER_MAX_STAMINA,
  maxStamina: PLAYER_MAX_STAMINA,
  corruption: 0,
  corruptionPhase: 'lucid',
  resolve: 0,
  maxResolve: PLAYER_MAX_RESOLVE,
  weapon: 'katana',
  weaponRarity: 2,
  weaponEnhance: 0,
  weaponName: WEAPONS.katana.name,
  weaponSubtitle: WEAPONS.katana.subtitle,
  swordIntent: 0,
  maxSwordIntent: KATANA_MAX_INTENT,
  perfectDashEmpowered: false,
  fortified: false,
  guaranteedCrit: false,
  dummyAiMode: 'normal',
  soundMuted: false,
  inSafeZone: true,
  inLanternZone: false,
  fps: 60,
  dtMs: 16.6,
  playerX: PLAYER_SPAWN_X,
  playerY: TEST_MAP.groundY - 60,
  grounded: true,
  coyoteActive: false,
  isDashing: false,
  dashCooldown: 0,
  showDebug: false,
  cameraZoom: CAMERA_ZOOM_DEFAULT,
  activeDialogue: null,
  nearbyPrompt: null,
  devPanelOpen: false,
  skillModalOpen: false,
  skillSlots: buildHudSkillSlots(INITIAL_PLAYER, INITIAL_PROGRESS, {}),
  skillProgress: INITIAL_PROGRESS,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loopRef = useRef<AshSteamGameLoop | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [galleryOpen, setGalleryOpen] = useState(false);

  useEffect(() => {
    document.body.dataset.state = 'playing';
    const canvas = canvasRef.current;
    if (!canvas) return;

    const loop = new AshSteamGameLoop(canvas, (snapshot) => {
      setHud(snapshot);
    });
    loopRef.current = loop;
    loop.start();

    return () => {
      loop.stop();
      loopRef.current = null;
    };
  }, []);

  const handleAdvanceDialogue = useCallback(() => loopRef.current?.advanceDialogue(), []);
  const handleCloseDialogue = useCallback(() => loopRef.current?.closeDialogue(), []);
  const handleToggleDevPanel = useCallback(() => loopRef.current?.toggleDevPanel(), []);
  const handleToggleDebug = useCallback(() => loopRef.current?.toggleDebug(), []);
  const handleChangeZoom = useCallback((zoom: number) => loopRef.current?.setCameraZoom(zoom), []);
  const handleChangeCorruption = useCallback((val: number) => loopRef.current?.setCorruption(val), []);
  const handleSelectWeapon = useCallback((w: WeaponType) => loopRef.current?.setWeapon(w), []);
  const handleChangeWeaponRarity = useCallback((r: RarityTier) => loopRef.current?.setWeaponRarity(r), []);
  const handleChangeWeaponEnhance = useCallback((e: number) => loopRef.current?.setWeaponEnhance(e), []);
  const handleOpenGallery = useCallback(() => setGalleryOpen(true), []);
  const handleCloseGallery = useCallback(() => setGalleryOpen(false), []);
  const handleApplyGalleryToPlayer = useCallback((r: RarityTier, e: number) => {
    loopRef.current?.setWeaponRarity(r);
    loopRef.current?.setWeaponEnhance(e);
  }, []);
  const handleChangeDummyAiMode = useCallback((mode: DummyAiMode) => loopRef.current?.setDummyAiMode(mode), []);
  const handleToggleSoundMute = useCallback(() => loopRef.current?.toggleSoundMute(), []);
  const handleAddCorruption = useCallback((delta: number) => loopRef.current?.addCorruption(delta), []);
  const handleApplyAllStatuses = useCallback(() => loopRef.current?.applyAllStatusesNearest(), []);
  const handleFillResolve = useCallback(() => loopRef.current?.fillResolve(), []);
  const handleTeleport = useCallback((preset: keyof typeof TELEPORT_PRESETS) => loopRef.current?.teleportTo(preset), []);
  const handleHealAndReset = useCallback(() => loopRef.current?.healAndResetDummies(), []);

  const handleCastSkill = useCallback((slotIndex: 0 | 1 | 2 | 3) => loopRef.current?.castSkillSlot(slotIndex), []);
  const handleToggleSkillModal = useCallback(() => loopRef.current?.toggleSkillModal(), []);
  const handleUpgradeSkill = useCallback((id: string) => loopRef.current?.upgradeSkillById(id), []);
  const handleSelectMorph = useCallback((id: string, morph: MorphChoice) => loopRef.current?.selectMorphById(id, morph), []);
  const handleEquipSlot = useCallback((slot: 0 | 1 | 2, id: string) => loopRef.current?.equipSkillSlot(slot, id), []);
  const handleUpgradePassive = useCallback((id: string) => loopRef.current?.upgradePassiveById(id), []);
  const handleAddSp = useCallback((amount: number) => loopRef.current?.addSp(amount), []);
  const handleClearCooldowns = useCallback(() => loopRef.current?.clearSkillCooldowns(), []);
  const handleResetSp = useCallback(() => loopRef.current?.resetAllSkillPoints(), []);

  return (
    <main className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#080a0f]">
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        data-testid="game-canvas"
        aria-label="Thành Sương Bạc — Bãi Luyện Bến Cảng Sương"
        className="block max-h-full max-w-full aspect-video w-full h-full object-contain outline-none"
      />

      <MinimalHud
        hud={hud}
        onAdvanceDialogue={handleAdvanceDialogue}
        onCloseDialogue={handleCloseDialogue}
        onSelectWeapon={handleSelectWeapon}
        onCastSkill={handleCastSkill}
        onToggleSkillModal={handleToggleSkillModal}
        onToggleSoundMute={handleToggleSoundMute}
      />

      <SkillModal
        hud={hud}
        onClose={handleToggleSkillModal}
        onSelectWeapon={handleSelectWeapon}
        onUpgradeSkill={handleUpgradeSkill}
        onSelectMorph={handleSelectMorph}
        onEquipSlot={handleEquipSlot}
        onUpgradePassive={handleUpgradePassive}
      />

      <DevPanel
        hud={hud}
        onClose={handleToggleDevPanel}
        onToggleDebug={handleToggleDebug}
        onChangeZoom={handleChangeZoom}
        onChangeCorruption={handleChangeCorruption}
        onSelectWeapon={handleSelectWeapon}
        onChangeWeaponRarity={handleChangeWeaponRarity}
        onChangeWeaponEnhance={handleChangeWeaponEnhance}
        onOpenIconGallery={handleOpenGallery}
        onChangeDummyAiMode={handleChangeDummyAiMode}
        onAddCorruption={handleAddCorruption}
        onApplyAllStatuses={handleApplyAllStatuses}
        onFillResolve={handleFillResolve}
        onAddSp={handleAddSp}
        onClearCooldowns={handleClearCooldowns}
        onResetSp={handleResetSp}
        onTeleport={handleTeleport}
        onHealAndReset={handleHealAndReset}
      />

      <IconGalleryModal
        open={galleryOpen}
        currentRarity={hud.weaponRarity}
        currentEnhance={hud.weaponEnhance}
        onClose={handleCloseGallery}
        onApplyToPlayer={handleApplyGalleryToPlayer}
      />
    </main>
  );
}
