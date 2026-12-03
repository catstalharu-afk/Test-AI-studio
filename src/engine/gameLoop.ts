import * as C from '../config/constants';
import { getRarityConfig, RarityTier } from '../config/rarities';
import { WEAPONS } from '../config/weapons';
import { createTestDummies, TELEPORT_PRESETS, TEST_MAP } from '../data/testMap';
import { CombatProjectile, DummyAiMode, ShockwaveVfx, SlashVfx, WeaponType } from '../types/combat';
import {
  ActiveDialogue, Afterimage, CameraState, FloatingText, HudSnapshot, MapDef,
  NearbyPrompt, Particle, ParticleKind, PlayerState, TestDummy,
} from '../types/core';
import { MorphChoice, SkillProgressState, SkillVfxEntity } from '../types/skills';
import {
  addPlayerCorruption, applyStatusToNearestDummy, CombatEvent, CombatSfxKey, getCorruptionPhase,
  stepDummyCombatAndStatuses, stepPlayerCombat, stepProjectiles,
} from './combat';
import { InputManager } from './input';
import {
  createInitialPlayer, findNearestInteractable,
  stepCamera, stepDummiesPhysics, stepPlayerPhysics,
} from './physics';
import { renderGameFrame } from './renderer';
import {
  buildHudSkillSlots, cloneSkillProgress, createInitialSkillProgress, equipSkillToSlot,
  getDashStaminaCost, getPassiveLevel, reduceAllSkillCooldowns, resetAllSp,
  selectSkillMorph, stepSkillVfxs, tickSkillCooldowns, tryCastSkillSlot,
  upgradePassive, upgradeSkill,
} from './skillEngine';
import { AshSteamAudio } from './sound';
import { ALL_STATUS_TYPES } from './statusEngine';

type HudListener = (snapshot: HudSnapshot) => void;

export class AshSteamGameLoop {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private input = new InputManager();
  private audio = new AshSteamAudio();
  private onHudSync: HudListener;

  private map: MapDef;
  private player: PlayerState;
  private dummies: TestDummy[];
  private particles: Particle[];
  private particleCursor = 0;
  private floatingTexts: FloatingText[] = [];
  private nextFloatingTextId = 1;
  private afterimages: Afterimage[] = [];
  private slashVfxs: SlashVfx[] = [];
  private projectiles: CombatProjectile[] = [];
  private shockwaves: ShockwaveVfx[] = [];
  private skillVfxs: SkillVfxEntity[] = [];
  private skillProgress: SkillProgressState = createInitialSkillProgress();
  private skillCooldowns: Record<string, number> = {};
  private camera: CameraState;

  private activeDialogue: ActiveDialogue | null = null;
  private nearbyPrompt: NearbyPrompt | null = null;
  private showDebug = false;
  private devPanelOpen = false;
  private skillModalOpen = false;
  private dummyAiMode: DummyAiMode = 'normal';
  private prevResolve = 0;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hitstopTimer = 0;
  private slowmoTimer = 0;
  private slowmoScale = 1;
  private hudSyncAccum = 0;
  private ambientAshAccum = 0;
  private lanternMoteAccum = 0;
  private smoothedFps = 60;
  private lastDtMs = 16.6;
  private forceHudSync = true;

  constructor(canvas: HTMLCanvasElement, onHudSync: HudListener) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Không thể khởi tạo HTML5 Canvas 2D context.');
    this.ctx = context;
    this.onHudSync = onHudSync;

    this.map = { ...TEST_MAP, interactables: TEST_MAP.interactables.map((it) => ({ ...it })) };
    this.player = createInitialPlayer(this.map.groundY);
    this.dummies = createTestDummies();
    this.particles = Array.from({ length: C.PARTICLE_POOL_SIZE }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, size: 2, alpha: 0.6,
      color: '#cbd5e1', life: 0, maxLife: 1, gravity: 0, kind: 'ash' as ParticleKind,
    }));
    this.camera = {
      x: 0, y: Math.max(0, this.map.height - C.LOGICAL_HEIGHT),
      zoom: C.CAMERA_ZOOM_DEFAULT, targetZoom: C.CAMERA_ZOOM_DEFAULT,
      zoomPunch: 0, shakeTrauma: 0, shakeOffsetX: 0, shakeOffsetY: 0,
    };
    for (let i = 0; i < 42; i++) {
      this.spawnParticle({
        x: Math.random() * this.map.width, y: 180 + Math.random() * (this.map.groundY - 190),
        vx: -14 - Math.random() * 18, vy: 8 + Math.random() * 16, size: 1.4 + Math.random() * 1.8,
        alpha: 0.25 + Math.random() * 0.3, color: i % 4 === 0 ? '#f59e0b' : '#cbd5e1',
        life: 3 + Math.random() * 5, gravity: 0, kind: 'ash',
      });
    }
  }

  private spawnParticle(cfg: Omit<Particle, 'active' | 'maxLife'>): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % C.PARTICLE_POOL_SIZE;
    Object.assign(p, cfg, { active: true, maxLife: cfg.life });
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatingTexts.push({ id: this.nextFloatingTextId++, x, y, vy: -48, text, color, life: 0.82, maxLife: 0.82, scale });
  }

  private addTrauma(amount: number): void {
    this.camera.shakeTrauma = Math.min(1, this.camera.shakeTrauma + amount);
  }

  start(): void {
    this.input.attach(this.canvas, () => this.audio.unlock());
    this.lastTimestamp = performance.now();
    this.emitHudSnapshot();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const clampedDt = Math.max(0.0001, Math.min(rawDt, C.DT_MAX));
      this.lastDtMs = rawDt * 1000;
      if (rawDt > 0.0001) this.smoothedFps += (Math.min(240, 1 / rawDt) - this.smoothedFps) * 0.12;
      this.update(clampedDt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.rafId !== null) { window.cancelAnimationFrame(this.rafId); this.rafId = null; }
    this.input.detach();
  }

  private update(rawDt: number): void {
    this.elapsedTime += rawDt;
    this.input.tickTimers(rawDt);
    const frame = this.input.sampleFrame();

    if (frame.toggleDevPressed) { this.devPanelOpen = !this.devPanelOpen; this.forceHudSync = true; }
    if (frame.toggleSkillModalPressed && !this.activeDialogue) {
      this.skillModalOpen = !this.skillModalOpen;
      this.forceHudSync = true;
    }

    if (this.skillModalOpen) {
      if (frame.cancelPressed) { this.skillModalOpen = false; this.forceHudSync = true; }
      this.updateParticles(rawDt);
      stepCamera(this.camera, this.player, this.map, rawDt);
      this.syncHudIfNeeded(rawDt);
      return;
    }

    if (this.activeDialogue) {
      if (frame.cancelPressed) this.closeDialogue();
      else if (frame.interactPressed || frame.confirmPressed) this.advanceDialogue();
      this.updateParticles(rawDt);
      this.updateFloatingTexts(rawDt);
      stepCamera(this.camera, this.player, this.map, rawDt);
      this.syncHudIfNeeded(rawDt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      stepCamera(this.camera, this.player, this.map, rawDt);
      this.updateParticles(rawDt * 0.35);
      this.updateFloatingTexts(rawDt);
      this.updateVfxTimers(rawDt * 0.3);
      this.syncHudIfNeeded(rawDt);
      return;
    }

    let dt = rawDt;
    if (this.slowmoTimer > 0) {
      this.slowmoTimer = Math.max(0, this.slowmoTimer - rawDt);
      dt = rawDt * this.slowmoScale;
      if (this.slowmoTimer <= 0) this.slowmoScale = 1;
    }

    this.nearbyPrompt = findNearestInteractable(this.player, this.map);
    if (frame.interactPressed && this.nearbyPrompt) { this.triggerInteraction(this.nearbyPrompt); return; }

    tickSkillCooldowns(this.skillCooldowns, dt);
    const combatEvents: CombatEvent[] = [];

    if (frame.skillSlotPressed !== null) {
      tryCastSkillSlot(
        frame.skillSlotPressed, this.player, this.dummies, this.skillProgress,
        this.skillCooldowns, this.skillVfxs, this.map.groundY, combatEvents
      );
    }

    const ev = stepPlayerPhysics(this.player, frame, this.map, dt, getDashStaminaCost(this.skillProgress));
    if (ev.consumedJumpBuffer) this.input.consumeJumpBuffer();
    if (ev.jumped) {
      this.audio.playJump();
      this.spawnDustBurst(this.player.x + this.player.width * 0.5, this.player.y + this.player.height, 5);
    }
    if (ev.droppedThrough) this.audio.playRaw(250, 130, 0.09, 'sine', 0.06);
    if (ev.landed) {
      this.audio.playLand(ev.landSpeed);
      this.spawnDustBurst(this.player.x + this.player.width * 0.5, this.player.y + this.player.height, 6);
    }
    if (ev.dashBecameReady) this.audio.playDashReady();
    if (ev.dashed) {
      this.audio.playDash();
      this.addTrauma(0.16);
      if (ev.dashCancelledAttack || ev.dashCancelledSkill) {
        const dcLvl = getPassiveLevel(this.skillProgress, 'p_dash_cancel');
        if (dcLvl > 0) reduceAllSkillCooldowns(this.skillCooldowns, dcLvl * 0.4);
        this.spawnFloatingText(
          this.player.x + this.player.width * 0.5, this.player.y - 12,
          dcLvl > 0 ? `Cắt nhịp -${(dcLvl * 0.4).toFixed(1)}s` : 'Cắt đòn', '#93c5fd', 0.9
        );
      }
      this.forceHudSync = true;
    }
    if (ev.spawnAfterimage) {
      const frenzied = getCorruptionPhase(this.player.corruption) === 'frenzy';
      this.afterimages.push({
        x: this.player.x, y: this.player.y, width: this.player.width, height: this.player.height,
        facing: this.player.facing, life: C.DASH_AFTERIMAGE_LIFE, maxLife: C.DASH_AFTERIMAGE_LIFE,
        tint: frenzied ? '#c084fc' : '#93c5fd',
      });
    }

    stepPlayerCombat(this.player, this.dummies, this.projectiles, this.slashVfxs, frame, dt, combatEvents, this.skillProgress);
    stepSkillVfxs(this.skillVfxs, this.player, this.dummies, this.projectiles, this.skillProgress, this.map.groundY, this.map.width, dt, combatEvents);
    stepDummiesPhysics(this.dummies, this.map, dt);
    stepDummyCombatAndStatuses(this.dummies, this.player, this.projectiles, this.dummyAiMode, dt, combatEvents, this.skillProgress);
    stepProjectiles(this.projectiles, this.player, this.dummies, this.map.width, dt, combatEvents, this.skillProgress);
    this.processCombatEvents(combatEvents);

    // Diegetic Cue: golden shockwave ring around hunter when Resolve reaches 100%
    if (this.prevResolve < this.player.maxResolve && this.player.resolve >= this.player.maxResolve) {
      this.emitResolveFullCue();
    }
    this.prevResolve = this.player.resolve;

    this.updateLanternHealing(dt);
    this.updateAfterimages(dt);
    this.updateVfxTimers(dt);
    this.updateAmbientAsh(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    stepCamera(this.camera, this.player, this.map, rawDt);
    this.syncHudIfNeeded(rawDt);
  }

  private emitResolveFullCue(): void {
    const cx = this.player.x + this.player.width * 0.5;
    const cy = this.player.y + this.player.height * 0.5;
    this.shockwaves.push({ x: cx, y: cy, radius: 14, maxRadius: 96, color: '#fde047', life: 0.42, maxLife: 0.42 });
    this.spawnFloatingText(cx, this.player.y - 24, 'CHIẾN Ý TRỌN VẸN [4]', '#fde047', 1.05);
    this.audio.playResolveFull();
  }

  private playNamedSfx(key: CombatSfxKey): void {
    if (key === 'crit') this.audio.playCritOrSweetSpot();
    else if (key === 'plunge') this.audio.playPlunge();
    else if (key === 'stagger_break') this.audio.playStaggerBreak();
    else if (key === 'perfect_dash') this.audio.playPerfectDash();
    else if (key === 'blood_burst') this.audio.playBloodBurst();
    else if (key === 'ultimate') this.audio.playUltimate();
    else if (key === 'lost_control') this.audio.playLostControl();
    else if (key === 'enemy_slash') this.audio.playEnemySlash();
    else if (key === 'enemy_orb') this.audio.playEnemyOrb();
    else if (key === 'glint_damage') this.audio.playTelegraphGlint('damage');
    else if (key === 'glint_corruption') this.audio.playTelegraphGlint('corruption');
  }

  private processCombatEvents(events: CombatEvent[]): void {
    for (const e of events) {
      if (e.kind === 'consumed_attack_buffer') this.input.consumeAttackBuffer();
      else if (e.kind === 'hud_dirty') this.forceHudSync = true;
      else if (e.kind === 'hitstop') this.hitstopTimer = Math.max(this.hitstopTimer, e.duration);
      else if (e.kind === 'trauma') this.addTrauma(e.amount);
      else if (e.kind === 'zoom_punch') this.camera.zoomPunch = Math.max(this.camera.zoomPunch, e.amount);
      else if (e.kind === 'slowmo') { this.slowmoTimer = Math.max(this.slowmoTimer, e.duration); this.slowmoScale = e.scale; }
      else if (e.kind === 'shockwave') this.shockwaves.push(e.wave);
      else if (e.kind === 'floating') this.spawnFloatingText(e.x, e.y, e.text, e.color, e.scale ?? 1);
      else if (e.kind === 'sfx') this.audio.playRaw(e.f0, e.f1, e.dur, e.osc, e.vol);
      else if (e.kind === 'sfx_key') this.playNamedSfx(e.key);
      else if (e.kind === 'swing') this.audio.playWeaponSwing(e.weapon, e.heavy, e.isUpSlash, e.isFinisher);
      else if (e.kind === 'hit') {
        this.spawnHitSparks(e.x, e.y, e.dir, e.sparks, e.sparkMode ?? 'forward');
        this.spawnFloatingText(e.x, e.y - 12, `-${e.damage}`, e.color, e.heavy ? 1.18 : 1);
        this.audio.playHit(e.heavy);
      } else if (e.kind === 'status_burst') this.spawnStatusBurst(e.x, e.y, e.color, e.count);
      else if (e.kind === 'player_hurt') this.hurtPlayer(e.damage, e.corruptionDelta);
    }
  }

  private hurtPlayer(damage: number, corruptionDelta: number, pushDir?: 1 | -1): void {
    const px = this.player.x + this.player.width * 0.5;
    const fortified = this.player.fortifyTimer > 0;
    const effDmg = fortified ? Math.max(1, Math.round(damage * 0.6)) : damage;
    if (effDmg > 0) {
      this.player.hp = Math.max(0, this.player.hp - effDmg);
      this.player.invulnTimer = C.POST_HIT_IFRAMES;
      this.player.hitFlashTimer = 0.14;
      if (pushDir && !fortified) { this.player.vx = pushDir * 240; this.player.vy = -210; }
      this.addTrauma(fortified ? 0.16 : 0.36);
      this.audio.playPlayerHurt(fortified);
      this.spawnFloatingText(px, this.player.y - 8, fortified ? `-${effDmg} (Giáp)` : `-${effDmg}`, fortified ? '#f59e0b' : C.WARNING_COLORS.damage, 1.1);
    }
    if (corruptionDelta > 0) {
      const corrEvents: CombatEvent[] = [];
      addPlayerCorruption(this.player, corruptionDelta, corrEvents, this.skillProgress);
      this.spawnFloatingText(px, this.player.y - 26, `+${Math.round(corruptionDelta * (1 - getPassiveLevel(this.skillProgress, 'p_calm_mind') * 0.1))}% Ô Nhiễm`, C.WARNING_COLORS.corruption, 1);
      this.processCombatEvents(corrEvents);
    }
    if (this.player.hp <= 0) {
      Object.assign(this.player, { hp: this.player.maxHp, mp: this.player.maxMp, stamina: this.player.maxStamina, corruption: 0 });
      this.teleportTo('safeZone');
      this.spawnFloatingText(this.player.x + this.player.width * 0.5, this.player.y - 18, 'Hồi sinh tại Vùng An Toàn', '#fbbf24', 1);
    }
    this.forceHudSync = true;
  }

  private updateLanternHealing(dt: number): void {
    if (!this.player.inLanternZone) return;
    const p = this.player;
    const needsHeal = p.hp < p.maxHp || p.mp < p.maxMp || p.stamina < p.maxStamina || p.corruption > 0;
    p.hp = Math.min(p.maxHp, p.hp + C.LANTERN_HP_REGEN * dt);
    p.mp = Math.min(p.maxMp, p.mp + C.LANTERN_MP_REGEN * dt);
    p.stamina = Math.min(p.maxStamina, p.stamina + C.LANTERN_STAMINA_REGEN * dt);
    if (p.corruption > 0) p.corruption = Math.max(0, p.corruption - C.LANTERN_CORRUPTION_CLEANSE * dt);
    this.lanternMoteAccum += dt;
    if (this.lanternMoteAccum >= (needsHeal ? 0.065 : 0.16)) {
      this.lanternMoteAccum = 0;
      this.spawnParticle({
        x: p.x + Math.random() * p.width, y: p.y + p.height - Math.random() * 24,
        vx: (Math.random() - 0.5) * 26, vy: -42 - Math.random() * 44, size: 2.1 + Math.random() * 1.8,
        alpha: 0.9, color: Math.random() > 0.35 ? '#fbbf24' : '#fef08a',
        life: 0.75 + Math.random() * 0.45, gravity: -12, kind: 'lantern',
      });
    }
  }

  private triggerInteraction(prompt: NearbyPrompt): void {
    if (prompt.kind === 'npc') {
      const npc = this.map.npcs.find((n) => n.id === prompt.id);
      if (!npc) return;
      this.activeDialogue = {
        sourceId: npc.id, speaker: npc.name, title: npc.title,
        roleLabel: npc.role === 'field' ? 'Tuần Dạ Sứ Ngoài Bản Đồ' : 'Cư Dân Thành Sương Bạc',
        accentColor: npc.colorAccent, lines: npc.dialogue, currentIndex: 0, kind: 'npc',
      };
      this.audio.playUiClick(360);
    } else {
      const item = this.map.interactables.find((it) => it.id === prompt.id);
      if (!item) return;
      item.interacted = true;
      this.activeDialogue = {
        sourceId: item.id, speaker: item.label, title: 'Manh Mối Bến Cảng',
        roleLabel: 'Ghi Chép Điều Tra', accentColor: C.WARNING_COLORS.mechanism,
        lines: item.details ?? ['Không tìm thấy thêm chi tiết mới.'], currentIndex: 0, kind: 'interactable',
      };
      this.audio.playUiClick(480);
    }
    this.forceHudSync = true;
    this.emitHudSnapshot();
  }

  private spawnDustBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 18, y: y - 2, vx: (Math.random() - 0.5) * 110, vy: -20 - Math.random() * 48,
        size: 2.2 + Math.random() * 2.2, alpha: 0.48, color: '#94a3b8', life: 0.35 + Math.random() * 0.2, gravity: 140, kind: 'dust',
      });
    }
  }

  private spawnHitSparks(x: number, y: number, dir: 1 | -1, count: number, mode: 'forward' | 'up' | 'plunge' = 'forward'): void {
    for (let i = 0; i < count; i++) {
      const speed = 115 + Math.random() * 245;
      let vx = 0;
      let vy = 0;
      if (mode === 'up') {
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.95;
        vx = Math.cos(ang) * speed + dir * 35;
        vy = Math.sin(ang) * speed - 60;
      } else if (mode === 'plunge') {
        const side = i % 2 === 0 ? 1 : -1;
        vx = side * (120 + Math.random() * 210);
        vy = -55 - Math.random() * 145;
      } else {
        const ang = (Math.random() - 0.5) * 1.35;
        vx = Math.cos(ang) * speed * dir;
        vy = Math.sin(ang) * speed - 40;
      }
      this.spawnParticle({
        x, y, vx, vy,
        size: 1.8 + Math.random() * 2.1, alpha: 0.95, color: i % 3 === 0 ? '#ffffff' : '#fbbf24',
        life: 0.22 + Math.random() * 0.2, gravity: 520, kind: 'spark',
      });
    }
  }

  private spawnStatusBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      this.spawnParticle({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 35,
        size: 2 + Math.random() * 2, alpha: 0.9, color, life: 0.32 + Math.random() * 0.25, gravity: 240, kind: 'spark',
      });
    }
  }

  private updateAmbientAsh(dt: number): void {
    this.ambientAshAccum += dt;
    if (this.ambientAshAccum < 0.14) return;
    this.ambientAshAccum = 0;
    this.spawnParticle({
      x: this.camera.x + Math.random() * (C.LOGICAL_WIDTH / this.camera.zoom + 120), y: this.camera.y + 40,
      vx: -18 - Math.random() * 20, vy: 14 + Math.random() * 18, size: 1.3 + Math.random() * 1.7,
      alpha: 0.32, color: Math.random() > 0.8 ? '#f59e0b' : '#cbd5e1', life: 4.2, gravity: 0, kind: 'ash',
    });
  }

  private updateAfterimages(dt: number): void {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
  }

  private updateVfxTimers(dt: number): void {
    for (let i = this.slashVfxs.length - 1; i >= 0; i--) {
      this.slashVfxs[i].life -= dt;
      if (this.slashVfxs[i].life <= 0) this.slashVfxs.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.vy += p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt; ft.y += ft.vy * dt; ft.vy *= 0.94;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private render(): void {
    renderGameFrame(this.ctx, {
      map: this.map, player: this.player, dummies: this.dummies, particles: this.particles,
      floatingTexts: this.floatingTexts, afterimages: this.afterimages,
      slashVfxs: this.slashVfxs, projectiles: this.projectiles, shockwaves: this.shockwaves,
      skillVfxs: this.skillVfxs, camera: this.camera, nearbyPrompt: this.nearbyPrompt,
      dialogueOpen: this.activeDialogue !== null, showDebug: this.showDebug,
      slowmoActive: this.slowmoTimer > 0, time: this.elapsedTime,
    });
  }

  private syncHudIfNeeded(dt: number): void {
    this.hudSyncAccum += dt;
    if (this.forceHudSync || this.hudSyncAccum >= C.HUD_SYNC_INTERVAL) {
      this.hudSyncAccum = 0; this.forceHudSync = false; this.emitHudSnapshot();
    }
  }

  private emitHudSnapshot(): void {
    const wDef = WEAPONS[this.player.weapon];
    this.onHudSync({
      mapName: this.map.name,
      hp: Math.round(this.player.hp), maxHp: this.player.maxHp,
      mp: Math.round(this.player.mp), maxMp: this.player.maxMp,
      stamina: Math.round(this.player.stamina), maxStamina: this.player.maxStamina,
      corruption: Math.round(this.player.corruption), corruptionPhase: getCorruptionPhase(this.player.corruption),
      resolve: Math.round(this.player.resolve), maxResolve: this.player.maxResolve,
      weapon: this.player.weapon, weaponRarity: this.player.weaponRarity, weaponEnhance: this.player.weaponEnhance,
      weaponName: wDef.name, weaponSubtitle: wDef.subtitle,
      swordIntent: this.player.swordIntent, maxSwordIntent: this.player.maxSwordIntent,
      perfectDashEmpowered: this.player.perfectDashEmpowerTimer > 0,
      dummyAiMode: this.dummyAiMode,
      soundMuted: this.audio.isMuted(),
      inSafeZone: this.player.inSafeZone, inLanternZone: this.player.inLanternZone,
      fps: Math.round(this.smoothedFps), dtMs: Number(this.lastDtMs.toFixed(1)),
      playerX: Math.round(this.player.x), playerY: Math.round(this.player.y),
      grounded: this.player.grounded, coyoteActive: !this.player.grounded && this.player.coyoteTimer > 0,
      isDashing: this.player.isDashing, dashCooldown: Number(this.player.dashCooldown.toFixed(2)),
      showDebug: this.showDebug, cameraZoom: Number(this.camera.targetZoom.toFixed(2)),
      activeDialogue: this.activeDialogue ? { ...this.activeDialogue } : null,
      nearbyPrompt: this.nearbyPrompt ? { ...this.nearbyPrompt } : null,
      devPanelOpen: this.devPanelOpen, skillModalOpen: this.skillModalOpen,
      skillSlots: buildHudSkillSlots(this.player, this.skillProgress, this.skillCooldowns),
      skillProgress: cloneSkillProgress(this.skillProgress),
      fortified: this.player.fortifyTimer > 0, guaranteedCrit: this.player.guaranteedCritTimer > 0,
    });
  }

  private flushHud(): void { this.forceHudSync = true; this.emitHudSnapshot(); }

  advanceDialogue(): void {
    if (!this.activeDialogue) return;
    if (this.activeDialogue.currentIndex + 1 < this.activeDialogue.lines.length) {
      this.activeDialogue.currentIndex += 1; this.audio.playUiClick(410);
    } else { this.activeDialogue = null; this.audio.playUiClick(300); }
    this.flushHud();
  }
  closeDialogue(): void { if (!this.activeDialogue) return; this.activeDialogue = null; this.flushHud(); }
  toggleDevPanel(): void { this.devPanelOpen = !this.devPanelOpen; this.flushHud(); }
  toggleSkillModal(): void { if (!this.activeDialogue) { this.skillModalOpen = !this.skillModalOpen; this.flushHud(); } }
  toggleDebug(): void { this.showDebug = !this.showDebug; this.flushHud(); }
  toggleSoundMute(): void { this.audio.toggleMute(); this.flushHud(); }

  castSkillSlot(slotIndex: 0 | 1 | 2 | 3): void {
    if (this.activeDialogue || this.skillModalOpen) return;
    const evs: CombatEvent[] = [];
    tryCastSkillSlot(slotIndex, this.player, this.dummies, this.skillProgress, this.skillCooldowns, this.skillVfxs, this.map.groundY, evs);
    this.processCombatEvents(evs);
    this.flushHud();
  }

  upgradeSkillById(skillId: string): void { if (upgradeSkill(this.skillProgress, skillId)) { this.audio.playUiClick(540); this.flushHud(); } }
  selectMorphById(skillId: string, morph: MorphChoice): void { if (selectSkillMorph(this.skillProgress, skillId, morph)) { this.audio.playUiClick(600); this.flushHud(); } }
  equipSkillSlot(slotIndex: 0 | 1 | 2, skillId: string): void { if (equipSkillToSlot(this.skillProgress, this.player.weapon, slotIndex, skillId)) { this.audio.playUiClick(460); this.flushHud(); } }
  upgradePassiveById(passiveId: string): void { if (upgradePassive(this.skillProgress, passiveId)) { this.audio.playUiClick(520); this.flushHud(); } }
  addSp(amount: number): void { this.skillProgress.sp += amount; this.spawnFloatingText(this.player.x + 16, this.player.y - 18, `+${amount} SP`, '#fde047', 1); this.flushHud(); }
  clearSkillCooldowns(): void { this.skillCooldowns = {}; this.spawnFloatingText(this.player.x + 16, this.player.y - 18, 'Xóa hồi chiêu Skill', '#38bdf8', 0.96); this.flushHud(); }
  resetAllSkillPoints(): void { resetAllSp(this.skillProgress); this.spawnFloatingText(this.player.x + 16, this.player.y - 18, 'Đã tẩy toàn bộ SP', '#f59e0b', 0.96); this.flushHud(); }

  setWeapon(weapon: WeaponType): void {
    if (this.player.weapon === weapon) return;
    this.player.weapon = weapon;
    this.player.activeSkillCast = null;
    Object.assign(this.player.attack, { active: false, phase: 'none', comboStep: 0, plungeActive: false, hitbox: null });
    this.audio.playUiClick(480);
    this.spawnFloatingText(this.player.x + this.player.width * 0.5, this.player.y - 16, WEAPONS[weapon].name, WEAPONS[weapon].accentColor, 0.95);
    this.flushHud();
  }
  setWeaponRarity(rarity: RarityTier): void {
    this.player.weaponRarity = rarity;
    const cfg = getRarityConfig(rarity);
    this.audio.playUiClick(460 + rarity * 28);
    this.spawnFloatingText(this.player.x + this.player.width * 0.5, this.player.y - 18, `Bậc ${rarity}: ${cfg.name}`, cfg.color, 0.96);
    this.flushHud();
  }
  setWeaponEnhance(enhance: number): void {
    const next = Math.max(0, Math.min(15, Math.round(enhance)));
    this.player.weaponEnhance = next;
    const cfg = getRarityConfig(this.player.weaponRarity);
    this.audio.playUiClick(500 + next * 18);
    this.spawnFloatingText(this.player.x + this.player.width * 0.5, this.player.y - 18, `Cường hóa +${next}`, next >= 11 ? '#fde68a' : cfg.color, 0.96);
    this.flushHud();
  }
  setDummyAiMode(mode: DummyAiMode): void {
    this.dummyAiMode = mode;
    if (mode === 'off') this.projectiles = this.projectiles.filter((p) => p.owner === 'player');
    this.audio.playUiClick(440);
    this.flushHud();
  }
  addCorruption(delta: number): void {
    const events: CombatEvent[] = [];
    addPlayerCorruption(this.player, delta, events, this.skillProgress, true);
    this.processCombatEvents(events);
    this.flushHud();
  }
  applyAllStatusesNearest(): void {
    const events: CombatEvent[] = [];
    applyStatusToNearestDummy(this.player, this.dummies, ALL_STATUS_TYPES, events);
    this.processCombatEvents(events);
    this.flushHud();
  }
  fillResolve(): void {
    const wasBelow = this.player.resolve < this.player.maxResolve;
    this.player.resolve = this.player.maxResolve;
    this.prevResolve = this.player.maxResolve;
    if (wasBelow) this.emitResolveFullCue();
    else this.spawnFloatingText(this.player.x + this.player.width * 0.5, this.player.y - 18, 'Đầy Chiến Ý 100/100', '#f59e0b', 1);
    this.flushHud();
  }
  setCameraZoom(zoom: number): void { this.camera.targetZoom = Math.max(C.CAMERA_ZOOM_MIN, Math.min(C.CAMERA_ZOOM_MAX, zoom)); this.flushHud(); }
  setCorruption(value: number): void { this.addCorruption(Math.max(0, Math.min(100, value)) - this.player.corruption); }
  teleportTo(presetKey: keyof typeof TELEPORT_PRESETS): void {
    const dest = TELEPORT_PRESETS[presetKey];
    Object.assign(this.player, { x: dest.x, y: dest.y, vx: 0, vy: 0, grounded: true, standingPlatformId: null, isDashing: false, dropThroughTimer: 0, activeSkillCast: null, airDashUsed: false, airHitBounces: 0, lungeVx: 0 });
    this.player.attack.plungeActive = false;
    this.activeDialogue = null;
    this.flushHud();
  }
  healAndResetDummies(): void {
    Object.assign(this.player, { hp: this.player.maxHp, mp: this.player.maxMp, stamina: this.player.maxStamina, corruption: 0, corruptionStunTimer: 0, fortifyTimer: 0, guaranteedCritTimer: 0, activeSkillCast: null, statuses: [], airDashUsed: false, airHitBounces: 0, lungeVx: 0 });
    this.dummies = createTestDummies();
    this.projectiles = []; this.slashVfxs = []; this.shockwaves = []; this.skillVfxs = []; this.skillCooldowns = {};
    this.spawnFloatingText(this.player.x + this.player.width * 0.5, this.player.y - 16, 'Đã hồi đầy & đặt lại hình nộm', '#fbbf24', 0.95);
    this.flushHud();
  }
}
