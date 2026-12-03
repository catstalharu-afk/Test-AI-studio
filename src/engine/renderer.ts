import {
  INTERACT_RANGE, LOGICAL_HEIGHT, LOGICAL_WIDTH,
  PARALLAX_BASE_EXTEND, PARALLAX_FAR, PARALLAX_MID, PARALLAX_SKY,
  STAGGER_STUN_DURATION, TELEGRAPH_GLINT_LEAD_TIME, WARNING_COLORS,
} from '../config/constants';
import { CombatProjectile, ShockwaveVfx, SlashVfx } from '../types/combat';
import {
  Afterimage, CameraState, FloatingText, InteractableDef, MapDef, NearbyPrompt,
  NpcDef, Particle, Platform, PlayerState, RestLantern, TestDummy,
} from '../types/core';
import { SkillVfxEntity } from '../types/skills';
import { drawPlayer, drawPlayerAfterimage, drawProjectilesAndShockwaves, drawSlashVfxs } from './rendererPlayer';
import { drawPlayerSkillBuffs, drawSkillVfxs } from './rendererSkills';
import { drawStatusIcons } from './statusEngine';
import { drawTelegraphGlint } from './weaponAnim';

export interface RenderContextState {
  map: MapDef;
  player: PlayerState;
  dummies: TestDummy[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  afterimages: Afterimage[];
  slashVfxs: SlashVfx[];
  projectiles: CombatProjectile[];
  shockwaves: ShockwaveVfx[];
  skillVfxs: SkillVfxEntity[];
  camera: CameraState;
  nearbyPrompt: NearbyPrompt | null;
  dialogueOpen: boolean;
  showDebug: boolean;
  slowmoActive: boolean;
  time: number;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, c0: string, c1: string): void {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r1, 0, Math.PI * 2); ctx.fill();
}
function circ(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function ellip(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function poly(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, fill: string): void {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string): void {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
}
function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, c: string, w = 1.5): void {
  ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function qStroke(ctx: CanvasRenderingContext2D, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, c: string, w = 1.5): void {
  ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
}
function vGrad(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, stops: Array<[number, string]>): void {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function sRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string, lw = 1.5): void {
  ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h);
}

function calcParallaxHorizonY(map: MapDef, baseCamY: number, camY: number, py: number): number {
  return map.groundY - baseCamY * (1 - py) - camY * py;
}

export function renderGameFrame(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { map, player, dummies, particles, floatingTexts, afterimages, camera, time } = state;
  const vw = LOGICAL_WIDTH / camera.zoom;
  const vh = LOGICAL_HEIGHT / camera.zoom;
  const baseCamY = Math.max(0, map.height - vh);

  ctx.save();
  ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.save();
  if (camera.zoomPunch > 0.0001) {
    const f = (camera.zoom + camera.zoomPunch) / camera.zoom;
    ctx.translate(LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5); ctx.scale(f, f); ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.5);
  }
  ctx.scale(camera.zoom, camera.zoom);

  drawSkyAndFarParallax(ctx, map, camera, vw, vh, baseCamY, time);
  drawMidParallax(ctx, map, camera, vw, baseCamY, time);
  // Atmospheric haze layer separating midground skyline from gameplay foreground
  rect(ctx, 0, 0, vw, vh, 'rgba(11, 16, 28, 0.35)');

  ctx.translate(-Math.round(camera.x + camera.shakeOffsetX), -Math.round(camera.y + camera.shakeOffsetY));

  drawGroundMist(ctx, map, camera, time);
  drawSafeZones(ctx, map, time);
  drawGround(ctx, map, camera, time);

  // Structural supports first so characters, NPCs, and enemies always stay cleanly in front
  for (const p of map.platforms) drawPlatformSupport(ctx, p, map.groundY, time);
  for (const p of map.platforms) drawPlatform(ctx, p);
  for (const l of map.lanterns) drawRestLantern(ctx, l, time, player.inLanternZone);
  for (const n of map.npcs) drawNpc(ctx, n, player, time);
  for (const it of map.interactables) drawInteractable(ctx, it, time);
  for (const d of dummies) drawTestDummy(ctx, d, time);
  for (const img of afterimages) drawPlayerAfterimage(ctx, img);

  drawPlayer(ctx, player, time);
  drawPlayerSkillBuffs(ctx, player, time);
  ctx.save();
  ctx.beginPath(); ctx.rect(camera.x - 120, camera.y - 120, vw + 240, map.groundY - (camera.y - 120) + 2); ctx.clip();
  drawSlashVfxs(ctx, state.slashVfxs);
  ctx.restore();
  drawSkillVfxs(ctx, state.skillVfxs, time);
  drawProjectilesAndShockwaves(ctx, state.projectiles, state.shockwaves, time);

  drawParticles(ctx, particles);
  drawFloatingTexts(ctx, floatingTexts);
  if (state.nearbyPrompt && !state.dialogueOpen) drawInteractPrompt(ctx, state.nearbyPrompt, time);
  if (state.showDebug) drawDebugOverlay(ctx, state);

  ctx.restore();
  drawScreenAtmosphere(ctx, player.corruption, player.lostControlFlashTimer, state.slowmoActive, time);
  ctx.restore();
}

function drawSkyAndFarParallax(
  ctx: CanvasRenderingContext2D, map: MapDef, camera: CameraState,
  vw: number, vh: number, baseCamY: number, time: number
): void {
  vGrad(ctx, 0, 0, vw, vh, [[0, '#070a12'], [0.46, '#101827'], [0.82, '#1a2434'], [1, '#121822']]);

  // Silver moon (px = 0.02, py = 0.0: fixed vertically in sky)
  const skyHorizonY = calcParallaxHorizonY(map, baseCamY, camera.y, PARALLAX_SKY.y);
  const moonX = vw * 0.75 - camera.x * PARALLAX_SKY.x;
  const moonY = Math.max(86, skyHorizonY - 430);
  glow(ctx, moonX, moonY, 16, 190, 'rgba(226, 232, 240, 0.34)', 'rgba(15, 23, 42, 0)');
  circ(ctx, moonX, moonY, 40, '#e2e8f0');
  const drift = Math.sin(time * 0.25) * 32;
  ellip(ctx, moonX - 24 + drift, moonY + 14, 118, 12, 'rgba(17, 25, 40, 0.52)');
  ellip(ctx, moonX + 34 - drift * 0.7, moonY - 16, 92, 9, 'rgba(17, 25, 40, 0.42)');
  ellip(ctx, moonX - 75 + drift * 0.5, moonY + 26, 140, 14, 'rgba(26, 36, 52, 0.34)');

  // Far Skyline (px = 0.15, py = 0.18): Clocktowers & Eastern Pavilions
  const tileW = 640;
  const farOffset = -((((camera.x * PARALLAX_FAR.x) % tileW) + tileW) % tileW);
  const hy = calcParallaxHorizonY(map, baseCamY, camera.y, PARALLAX_FAR.y);
  for (let bx = farOffset - tileW; bx < vw + tileW; bx += tileW) {
    rect(ctx, bx + 36, hy - 220, 62, 222, '#0d1421');
    poly(ctx, [[bx + 30, hy - 220], [bx + 67, hy - 275], [bx + 104, hy - 220]], '#0d1421');
    circ(ctx, bx + 67, hy - 182, 14, 'rgba(245, 193, 108, 0.38)');
    rect(ctx, bx + 124, hy - 140, 88, 142, '#0d1421');
    rect(ctx, bx + 146, hy - 205, 18, 65, '#0d1421');
    rect(ctx, bx + 180, hy - 188, 14, 48, '#0d1421');
    rect(ctx, bx + 266, hy - 155, 76, 157, '#0d1421');
    rect(ctx, bx + 301, hy - 228, 6, 36, '#0d1421');
    for (const [ey, ew, topW, h] of [[115, 62, 44, 23], [155, 54, 28, 41]]) {
      ctx.fillStyle = '#0d1421';
      ctx.beginPath();
      ctx.moveTo(bx + 304 - ew, hy - ey);
      ctx.quadraticCurveTo(bx + 304, hy - ey - 22, bx + 304 + ew, hy - ey);
      ctx.lineTo(bx + 304 + topW, hy - ey - h);
      ctx.lineTo(bx + 304 - topW, hy - ey - h);
      ctx.closePath();
      ctx.fill();
    }
    rect(ctx, bx + 412, hy - 118, 130, 120, '#0d1421');
    circ(ctx, bx + 477, hy - 118, 44, '#0d1421');
    rect(ctx, bx + 568, hy - 175, 42, 177, '#0d1421');
    poly(ctx, [[bx + 554, hy - 175], [bx + 589, hy - 208], [bx + 624, hy - 175]], '#0d1421');
  }
  // Extended 260px dark foundation skirt + horizon mist below far skyline
  rect(ctx, 0, hy - 1, vw, PARALLAX_BASE_EXTEND + 2, '#0d1421');
  vGrad(ctx, 0, hy - 135, vw, 135 + PARALLAX_BASE_EXTEND, [
    [0, 'rgba(148, 163, 184, 0)'], [0.45, 'rgba(24, 34, 50, 0.62)'], [1, 'rgba(13, 20, 33, 0.96)'],
  ]);
}

function drawMidParallax(
  ctx: CanvasRenderingContext2D, map: MapDef, camera: CameraState,
  vw: number, baseCamY: number, time: number
): void {
  // Midground (px = 0.42, py = 0.45): Brick buildings, gaslamps, paper lantern strings
  const tileW = 520;
  const midOffset = -((((camera.x * PARALLAX_MID.x) % tileW) + tileW) % tileW);
  const baseY = calcParallaxHorizonY(map, baseCamY, camera.y, PARALLAX_MID.y);
  let repIdx = 0;

  for (let bx = midOffset - tileW; bx < vw + tileW; bx += tileW, repIdx++) {
    rect(ctx, bx + 18, baseY - 260, 175, 262, '#141a26');
    rect(ctx, bx + 18, baseY - 268, 175, 10, '#1b2231');

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const wx = bx + 40 + col * 48; const wy = baseY - 225 + row * 68;
        const wc = `rgba(245, 176, 76, ${(0.25 + 0.06 * Math.sin(time * 2.2 + col * 1.7 + row)).toFixed(2)})`;
        rect(ctx, wx, wy, 24, 38, wc); circ(ctx, wx + 12, wy, 12, wc);
      }
    }

    rect(ctx, bx + 245, baseY - 195, 160, 197, '#161c28');
    ctx.fillStyle = '#1e2738';
    ctx.beginPath(); ctx.moveTo(bx + 224, baseY - 192); ctx.quadraticCurveTo(bx + 325, baseY - 224, bx + 426, baseY - 192);
    ctx.lineTo(bx + 412, baseY - 178); ctx.lineTo(bx + 238, baseY - 178); ctx.closePath(); ctx.fill();

    const postX = bx + 218;
    rect(ctx, postX - 3, baseY - 165, 6, 167, '#252d3c'); rect(ctx, postX - 10, baseY - 168, 20, 6, '#252d3c');
    glow(ctx, postX, baseY - 174, 3, 58, 'rgba(251, 191, 36, 0.55)', 'rgba(251, 191, 36, 0)');
    rect(ctx, postX - 4, baseY - 180, 8, 12, '#fde68a');
    qStroke(ctx, bx + 190, baseY - 210, bx + 325, baseY - 155, bx + 480, baseY - 205, 'rgba(139, 107, 61, 0.45)', 1.5);

    for (const [i, [ox, oy]] of ([[248, 184], [325, 172], [402, 184]] as const).entries()) {
      const lx = bx + ox + Math.sin(time * 1.9 + i * 1.3 + repIdx) * 3; const ly = baseY - oy + 10;
      glow(ctx, lx, ly, 2, 34, 'rgba(220, 38, 38, 0.42)', 'rgba(220, 38, 38, 0)');
      ellip(ctx, lx, ly, 7, 10, '#b91c1c'); rect(ctx, lx - 4, ly - 11, 8, 2, '#f59e0b'); rect(ctx, lx - 3, ly + 10, 6, 2, '#f59e0b');
    }
  }
  rect(ctx, 0, baseY - 1, vw, PARALLAX_BASE_EXTEND + 2, '#131924');
  vGrad(ctx, 0, baseY - 56, vw, 56 + PARALLAX_BASE_EXTEND, [
    [0, 'rgba(19, 25, 36, 0)'], [0.28, 'rgba(19, 25, 36, 0.65)'], [1, 'rgba(9, 12, 18, 0.98)'],
  ]);
}

function drawGroundMist(ctx: CanvasRenderingContext2D, map: MapDef, camera: CameraState, time: number): void {
  vGrad(ctx, camera.x - 100, map.groundY - 120, LOGICAL_WIDTH / camera.zoom + 200, 120, [
    [0, 'rgba(148, 163, 184, 0)'], [1, 'rgba(148, 163, 184, 0.14)'],
  ]);
  for (let i = 0; i < 8; i++) {
    const rx = ((i * 440 + time * (16 + (i % 3) * 6)) % (map.width + 400)) - 200;
    ellip(ctx, rx, map.groundY - 18 - (i % 2) * 16, 170, 22, 'rgba(203, 213, 225, 0.06)');
  }
}

function drawSafeZones(ctx: CanvasRenderingContext2D, map: MapDef, time: number): void {
  for (const z of map.safeZones) {
    const bx = z.x + z.width;
    const py = map.groundY;
    vGrad(ctx, z.x, py - 70, z.width, 70, [[0, 'rgba(217, 155, 67, 0)'], [1, 'rgba(217, 155, 67, 0.12)']]);

    rect(ctx, bx - 16, py - 14, 32, 14, '#3b2e1e');
    rect(ctx, bx - 9, py - 126, 18, 114, '#6c5231');
    rect(ctx, bx - 13, py - 132, 26, 10, '#a6824c');
    rect(ctx, bx - 11, py - 70, 22, 6, '#a6824c');
    glow(ctx, bx, py - 144, 4, 54, 'rgba(251, 191, 36, 0.55)', 'rgba(251, 191, 36, 0)');
    rect(ctx, bx - 5, py - 150, 10, 14, '#fbbf24');

    const fl = Math.sin(time * 4.2) * 3;
    poly(ctx, [[bx - 5, py - 114], [bx + 5, py - 114], [bx + 7 + fl, py - 76], [bx - 3 + fl, py - 76]], '#eab308');
    line(ctx, bx, py - 108, bx + fl * 0.6, py - 84, '#991b1b', 1.4);
    line(ctx, bx - 3, py - 100, bx + 4, py - 96, '#991b1b', 1.4);

    ctx.font = '600 11px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(230, 197, 138, 0.8)';
    ctx.fillText('RANH GIỚI AN TOÀN', bx, py - 166);
  }
}

function drawGround(ctx: CanvasRenderingContext2D, map: MapDef, camera: CameraState, time: number): void {
  const startX = Math.max(0, Math.floor(camera.x / 48) * 48 - 48);
  const endX = Math.min(map.width, camera.x + LOGICAL_WIDTH / camera.zoom + 96);

  vGrad(ctx, 0, map.groundY, map.width, map.height - map.groundY, [
    [0, '#272f3d'], [0.14, '#1b212d'], [1, '#090c12'],
  ]);
  rect(ctx, startX, map.groundY, endX - startX, 4, '#475569');
  rect(ctx, startX, map.groundY, endX - startX, 1.5, 'rgba(226, 232, 240, 0.28)');

  ctx.strokeStyle = 'rgba(10, 14, 22, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(startX, map.groundY + 26);
  ctx.lineTo(endX, map.groundY + 26);
  for (let x = startX; x < endX; x += 48) {
    ctx.moveTo(x, map.groundY + 4);
    ctx.lineTo(x, map.groundY + 26);
    ctx.moveTo(x + 24, map.groundY + 26);
    ctx.lineTo(x + 24, map.groundY + 52);
  }
  ctx.stroke();

  for (let i = 0; i < map.lanterns.length; i++) {
    const l = map.lanterns[i];
    const shimmer = (0.24 + 0.06 * Math.sin(time * 3.1 + i)).toFixed(2);
    const refl = ctx.createRadialGradient(l.x, map.groundY + 8, 8, l.x, map.groundY + 8, 120);
    refl.addColorStop(0, `rgba(251, 191, 36, ${shimmer})`);
    refl.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = refl;
    ctx.fillRect(l.x - 120, map.groundY, 240, 18);
  }
}

function drawPlatformSupport(ctx: CanvasRenderingContext2D, p: Platform, groundY: number, time: number): void {
  if (p.support === 'floating') return;
  const lx = p.x + 22;
  const rx = p.x + p.width - 22;

  if (p.support === 'scaffolding' || p.support === 'pillar') {
    const topY = p.y + p.height;
    const h = groundY - topY;
    if (h <= 0) return;
    const postW = p.support === 'pillar' ? 12 : 8;
    const postCol = p.style === 'wood' ? '#2c2017' : '#1e2430';
    const rimCol = p.style === 'wood' ? '#523b29' : '#4a5568';
    const braceCol = p.style === 'wood' ? 'rgba(138, 102, 68, 0.34)' : 'rgba(148, 163, 184, 0.28)';

    // Diagonal cross-bracing behind posts (scaffolding) + horizontal tie-beam
    if (p.support === 'scaffolding') {
      const midY = topY + h * 0.48;
      line(ctx, lx, topY + 6, rx, groundY - 6, braceCol, 1.5);
      line(ctx, rx, topY + 6, lx, groundY - 6, braceCol, 1.5);
      line(ctx, lx, midY, rx, midY, braceCol, 1.8);
    }
    for (const px of [lx, rx]) {
      rect(ctx, px - postW * 0.5, topY, postW, h, postCol);
      rect(ctx, px - postW * 0.5, topY, 2, h, rimCol);
      rect(ctx, px - 8, topY, 16, 5, '#171c26');
      rect(ctx, px - 12, groundY - 7, 24, 7, '#293140');
      rect(ctx, px - 12, groundY - 7, 24, 2, '#475569');
    }
    return;
  }

  // Hanging crane chains/cables reaching straight up off-screen (y = -200)
  const topY = -200;
  const sway = Math.sin(time * 1.4 + p.x * 0.01) * 2.2;
  const midY = (topY + p.y) * 0.5;
  for (const ax of [lx, rx]) {
    qStroke(ctx, ax, topY, ax + sway, midY, ax, p.y, '#334155', 3);
    ctx.setLineDash([7, 7]);
    qStroke(ctx, ax, topY, ax + sway, midY, ax, p.y, 'rgba(203, 213, 225, 0.35)', 1.4);
    ctx.setLineDash([]);
    // Shackle & metal clamp gripping the platform deck
    rect(ctx, ax - 6, p.y - 8, 12, 10, '#3b4556');
    rect(ctx, ax - 8, p.y - 2, 16, 5, '#8b6b3d');
    circ(ctx, ax, p.y - 4, 2.2, '#e2e8f0');
  }
}

function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform): void {
  const pal =
    p.style === 'wood'
      ? ['#4a3525', '#8a6547', 'rgba(254,240,215,0.68)', '#291d14']
      : p.style === 'brass'
        ? ['#5c4627', '#c49654', 'rgba(254,243,199,0.82)', '#8b6b3d']
        : ['#334155', '#64748b', 'rgba(226,232,240,0.75)', '#1e293b'];

  rect(ctx, p.x, p.y, p.width, p.height, pal[0]);
  rect(ctx, p.x, p.y, p.width, 4, pal[1]);
  rect(ctx, p.x, p.y, p.width, 1.8, pal[2]);
  rect(ctx, p.x, p.y + p.height - 2, p.width, 2, 'rgba(7, 10, 16, 0.72)');

  if (p.style === 'brass') {
    ctx.strokeStyle = pal[3];
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = p.x + 10; x < p.x + p.width - 22; x += 24) {
      ctx.moveTo(x, p.y + 6);
      ctx.lineTo(x + 12, p.y + p.height - 3);
      ctx.lineTo(x + 24, p.y + 6);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = pal[3];
    const step = p.style === 'wood' ? 36 : 42;
    for (let x = p.x + step; x < p.x + p.width - 10; x += step) ctx.fillRect(x, p.y + 2, 2, p.height - 2);
  }
  circ(ctx, p.x + 7, p.y + p.height * 0.5, 1.8, '#c49b5f');
  circ(ctx, p.x + p.width - 7, p.y + p.height * 0.5, 1.8, '#c49b5f');
}

function drawRestLantern(ctx: CanvasRenderingContext2D, l: RestLantern, time: number, inside: boolean): void {
  const glowR = l.radius * (1 + 0.04 * Math.sin(time * 2.8));
  glow(ctx, l.x, l.y - 62, 12, glowR, inside ? 'rgba(251,191,36,0.36)' : 'rgba(245,158,11,0.22)', 'rgba(217,119,6,0)');
  ctx.strokeStyle = inside ? 'rgba(251, 191, 36, 0.58)' : 'rgba(196, 155, 95, 0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(l.x, l.y - 2, l.radius * 0.85, 8, 0, 0, Math.PI * 2); ctx.stroke();
  rect(ctx, l.x - 16, l.y - 10, 32, 10, '#29231d'); rect(ctx, l.x - 4, l.y - 118, 8, 110, '#4c3b28');
  qStroke(ctx, l.x, l.y - 114, l.x + 14, l.y - 134, l.x + 26, l.y - 118, '#8b6b3d', 3);
  const sway = Math.sin(time * 2.1) * 2.5; const hx = l.x + 26 + sway; const hy = l.y - 98;
  line(ctx, l.x + 26, l.y - 118, hx, hy - 14, '#c49b5f', 1.5);
  ellip(ctx, hx, hy, 12, 16, '#d97706'); ellip(ctx, hx, hy, 6, 10, '#fef08a');
  rect(ctx, hx - 10, hy - 17, 20, 4, '#291e14'); rect(ctx, hx - 8, hy + 14, 16, 4, '#291e14');
  line(ctx, hx, hy + 18, hx + sway * 1.4, hy + 30, '#dc2626', 2);
}

function drawNpc(ctx: CanvasRenderingContext2D, npc: NpcDef, player: PlayerState, time: number): void {
  const b = Math.sin(time * 2.4) * 1.5;
  const staffX = (player.x + player.width * 0.5 < npc.x ? -1 : 1) * 15;
  ctx.save();
  ctx.translate(npc.x, npc.y);
  ellip(ctx, 0, -1, 18, 5, 'rgba(0,0,0,0.42)');
  poly(ctx, [[-14, -4], [-10, -44 + b], [10, -44 + b], [16, -4]], '#252a36');
  rect(ctx, -10, -43 + b, 20, 6, npc.colorAccent);
  circ(ctx, 0, -51 + b, 7, '#d6c3a5');
  poly(ctx, [[-20, -54 + b], [0, -67 + b], [20, -54 + b]], '#3d3326');
  ctx.strokeStyle = '#8b6b3d';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  line(ctx, staffX, -2, staffX, -58, '#6b4f35', 3);
  circ(ctx, staffX, -58, 3.5, '#fbbf24');
  ctx.font = '500 11px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(231, 226, 213, 0.86)';
  ctx.fillText(npc.name, 0, -72 + b);
  ctx.restore();
}

function drawInteractable(ctx: CanvasRenderingContext2D, item: InteractableDef, time: number): void {
  ctx.save();
  ctx.translate(item.x, item.y);
  rect(ctx, -15, -22, 30, 22, '#3b2c20');
  sRect(ctx, -15, -22, 30, 22, '#6e5237', 1.5);
  rect(ctx, -10, -27, 20, 6, '#e7dcc8');
  rect(ctx, -2, -27, 4, 6, '#991b1b');
  glow(ctx, 0, -30, 2, 26, item.interacted ? 'rgba(196,155,95,0.3)' : 'rgba(6,182,212,0.45)', 'rgba(6,182,212,0)');
  const r = item.interacted ? 4 : 5 + (0.45 + 0.35 * Math.sin(time * 3.8)) * 2.5;
  poly(ctx, [[0, -32 - r], [r * 0.55, -32], [0, -32 + r], [-r * 0.55, -32]], item.interacted ? 'rgba(196,155,95,0.55)' : WARNING_COLORS.mechanism);
  ctx.restore();
}

function drawTestDummy(ctx: CanvasRenderingContext2D, d: TestDummy, time: number): void {
  const cx = d.x + d.width * 0.5;
  const bottomY = d.y + d.height;
  ctx.save();
  if (d.hp <= 0) {
    ctx.globalAlpha = 0.28;
    ctx.setLineDash([4, 4]);
    sRect(ctx, d.x, d.y, d.width, d.height, '#94a3b8', 1.5);
    ctx.restore();
    return;
  }

  // Telegraph attack visual indicators (Red #EF4444 ground slash / Purple #A855F7 aerial charge)
  const tg = d.telegraph;
  if (tg.phase === 'windup') {
    const prog = Math.max(0, Math.min(1, 1 - tg.timer / Math.max(0.05, tg.maxTimer)));
    if (d.type === 'aerial') {
      const cy = d.y + d.height * 0.5;
      glow(ctx, cx, cy, 4, 34 + prog * 14, 'rgba(168,85,247,0.52)', 'rgba(168,85,247,0)');
      ctx.strokeStyle = WARNING_COLORS.corruption;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 32 - prog * 14, 0, Math.PI * 2);
      ctx.stroke();
      poly(ctx, [[cx, d.y - 36], [cx + 5, d.y - 30], [cx, d.y - 24], [cx - 5, d.y - 30]], WARNING_COLORS.corruption);
    } else {
      const sx = tg.facing > 0 ? d.x + d.width - 8 : d.x - 82 + 8;
      const sy = d.y + 8;
      rect(ctx, sx, sy, 82, 44, `rgba(239,68,68,${(0.14 + prog * 0.26).toFixed(2)})`);
      ctx.setLineDash([5, 4]);
      sRect(ctx, sx, sy, 82, 44, WARNING_COLORS.damage, 1.8);
      ctx.setLineDash([]);
      rect(ctx, sx, sy + 41, 82 * prog, 3, WARNING_COLORS.damage);
      poly(ctx, [[cx, d.y - 38], [cx + 6, d.y - 31], [cx, d.y - 24], [cx - 6, d.y - 31]], WARNING_COLORS.damage);
    }
  } else if (tg.phase === 'active' && tg.hitbox) {
    const hb = tg.hitbox;
    rect(ctx, hb.x, hb.y, hb.width, hb.height, 'rgba(239,68,68,0.34)');
    line(ctx, hb.x + 4, hb.y + hb.height * 0.5, hb.x + hb.width - 4, hb.y + hb.height * 0.5, '#fecaca', 4);
    sRect(ctx, hb.x, hb.y, hb.width, hb.height, WARNING_COLORS.damage, 2);
  }

  const flash = d.hitFlashTimer > 0;
  const stunned = d.stunTimer > 0;
  const wobble = stunned ? Math.sin(time * 16) * 2.2 : 0;
  const sq = d.squashTimer > 0 ? d.squashTimer / 0.12 : 0;
  const windupProg = tg.phase === 'windup' ? Math.max(0, Math.min(1, 1 - tg.timer / Math.max(0.05, tg.maxTimer))) : 0;

  if (d.type === 'aerial') {
    const swell = tg.phase === 'windup' ? 1 + Math.sin(windupProg * Math.PI) * 0.17 : 1;
    ctx.translate(cx + wobble, d.y + d.height * 0.5);
    ctx.scale(swell * (1 + 0.22 * sq), swell * (1 - 0.18 * sq));
    if (d.hitTilt !== 0) ctx.rotate(d.hitTilt);
    glow(ctx, 0, 0, 4, 34, 'rgba(168,85,247,0.32)', 'rgba(168,85,247,0)');
    const spinW = 14 + Math.sin(time * (stunned ? 6 : 22)) * 8;
    line(ctx, -spinW, -20, spinW, -20, '#c49b5f', 2.5);
    ellip(ctx, 0, 0, 15, 17, flash ? '#ffffff' : '#581c87');
    ctx.strokeStyle = stunned ? WARNING_COLORS.weakpoint : '#c49b5f'; ctx.lineWidth = 2; ctx.stroke();
    circ(ctx, d.facing * 5, -1, 4.5, flash ? '#fef08a' : '#f59e0b');
    const wave = Math.sin(time * 6 + d.hoverPhase) * 4;
    rect(ctx, -6 + wave * 0.5, 16, 4, 14, '#eab308'); rect(ctx, 3 - wave * 0.5, 16, 4, 12, '#eab308');
  } else {
    ellip(ctx, cx, bottomY, 16, 4.5, 'rgba(0,0,0,0.42)');
    const bob = stunned ? 0 : Math.abs(Math.sin(time * 7 + d.hoverPhase)) * 2.5;
    const coilShift = tg.phase === 'windup' ? -tg.facing * windupProg * 6.5 : 0;
    const coilTilt = tg.phase === 'windup' ? -tg.facing * windupProg * 0.24 : 0;
    ctx.translate(cx + wobble + coilShift, bottomY - bob);
    if (sq > 0) ctx.scale(1 + 0.22 * sq, 1 - 0.18 * sq);
    if (d.hitTilt !== 0 || coilTilt !== 0) ctx.rotate(d.hitTilt + coilTilt);
    const legC = flash ? '#ffffff' : '#2a2f3a';
    rect(ctx, -10, -16, 7, 16, legC); rect(ctx, 3, -16, 7, 16, legC);
    rect(ctx, -14, -44, 28, 30, flash ? '#ffffff' : d.type === 'ground' ? '#4b3626' : '#323a4a');
    sRect(ctx, -14, -44, 28, 30, stunned ? WARNING_COLORS.weakpoint : '#8b6b3d', 1.6);
    const pauld = flash ? '#ffffff' : d.type === 'ground' ? '#991b1b' : '#6c5231';
    rect(ctx, -17, -44, 8, 10, pauld); rect(ctx, 9, -44, 8, 10, pauld);
    rect(ctx, -10, -58, 20, 14, flash ? '#ffffff' : '#232834');
    rect(ctx, d.facing > 0 ? 1 : -8, -53, 7, 3, tg.phase === 'windup' ? WARNING_COLORS.damage : '#f59e0b');
    rect(ctx, -2.5, -59, 5, 11, '#eab308');
    // Raised dummy blade coiled back during windup
    if (tg.phase === 'windup') {
      line(ctx, tg.facing * 8, -32, -tg.facing * 18, -56, '#cbd5e1', 3);
      line(ctx, -tg.facing * 18, -56, -tg.facing * 20, -60, WARNING_COLORS.damage, 2);
    }
  }
  ctx.restore();

  // Exact 0.12s Telegraph Glint (4-Point Star) for Perfect Dash reflex timing
  if (tg.phase === 'windup' && tg.timer <= TELEGRAPH_GLINT_LEAD_TIME && tg.timer > 0) {
    const glintT = 1 - tg.timer / TELEGRAPH_GLINT_LEAD_TIME;
    const gx = d.type === 'aerial' ? cx : cx - tg.facing * 22;
    const gy = d.type === 'aerial' ? d.y + d.height * 0.5 : bottomY - 58;
    drawTelegraphGlint(ctx, gx, gy, d.type === 'aerial' ? WARNING_COLORS.corruption : WARNING_COLORS.damage, 0.55 + glintT * 0.45);
  }

  // Orbiting gold stun stars above head when Stagger Broken
  if (stunned) {
    for (let s = 0; s < 3; s++) {
      const ang = time * 5.2 + (s * Math.PI * 2) / 3;
      const sx = cx + Math.cos(ang) * 16;
      const sy = d.y - 4 + Math.sin(ang) * 4;
      poly(ctx, [[sx, sy - 3.5], [sx + 3, sy], [sx, sy + 3.5], [sx - 3, sy]], WARNING_COLORS.weakpoint);
    }
  }

  // HP bar + Gold Stagger bar + crisp geometric 5-status icons
  const showBars = d.hp < d.maxHp || d.stagger < d.maxStagger || stunned || d.statuses.length > 0;
  if (showBars) {
    const bx = cx - 23;
    const by = d.y - 20;
    rect(ctx, bx - 1, by - 1, 48, 7, 'rgba(13,16,23,0.9)');
    rect(ctx, bx, by, 46 * Math.max(0, d.hp / d.maxHp), 5, '#dc2626');
    sRect(ctx, bx - 1, by - 1, 48, 7, '#8b6b3d', 1);

    if (d.maxStagger > 0) {
      const sby = by + 7;
      rect(ctx, bx - 1, sby, 48, 4.5, 'rgba(13,16,23,0.92)');
      const pct = stunned ? Math.max(0, d.stunTimer / STAGGER_STUN_DURATION) : Math.max(0, d.stagger / d.maxStagger);
      rect(ctx, bx, sby + 0.75, 46 * pct, 3, stunned ? '#fef08a' : WARNING_COLORS.weakpoint);
    }
    if (d.statuses.length > 0) drawStatusIcons(ctx, d.statuses, cx, by - 19);
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    if (!p.active) continue;
    const t = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = p.alpha * t;
    circ(ctx, p.x, p.y, p.size * (p.kind === 'spark' ? 0.6 + t * 0.6 : 1), p.color);
  }
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  ctx.save();
  ctx.textAlign = 'center';
  for (const ft of texts) {
    ctx.globalAlpha = Math.min(1, Math.max(0, ft.life / ft.maxLife) * 1.4);
    ctx.font = `700 ${Math.round(15 * ft.scale)}px "Be Vietnam Pro", sans-serif`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(8,10,15,0.9)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}

function drawInteractPrompt(ctx: CanvasRenderingContext2D, prompt: NearbyPrompt, time: number): void {
  const px = prompt.x;
  const by = prompt.y + Math.sin(time * 4.5) * 3 - 26;
  const text = `[F] ${prompt.actionText}`;
  ctx.save();
  ctx.font = '600 12px "Be Vietnam Pro", sans-serif';
  const boxW = ctx.measureText(text).width + 22;
  const bx = px - boxW * 0.5;
  rect(ctx, bx, by, boxW, 26, 'rgba(13,16,23,0.92)');
  sRect(ctx, bx, by, boxW, 26, '#c49b5f', 1.4);
  poly(ctx, [[px - 5, by + 26], [px + 5, by + 26], [px, by + 31]], '#c49b5f');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f5e8ce';
  ctx.fillText(text, px, by + 13.5);
  ctx.restore();
}

function drawDebugOverlay(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { map, player, dummies } = state;
  ctx.save();
  for (const z of map.safeZones) {
    rect(ctx, z.x, 0, z.width, map.groundY, 'rgba(16,185,129,0.16)');
    ctx.setLineDash([6, 4]); sRect(ctx, z.x + 1, 1, z.width - 2, map.groundY - 2, '#10b981', 2); ctx.setLineDash([]);
  }
  for (const p of map.platforms) {
    rect(ctx, p.x, p.y, p.width, p.height, 'rgba(56,189,248,0.14)');
    sRect(ctx, p.x, p.y, p.width, p.height, '#38bdf8', 2);
  }
  ctx.strokeStyle = 'rgba(6,182,212,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
  const rings: Array<[number, number, number]> = [
    ...map.lanterns.map((l): [number, number, number] => [l.x, l.y - 42, l.radius]),
    [player.x + player.width * 0.5, player.y + player.height * 0.5, INTERACT_RANGE],
  ];
  for (const [rx, ry, rr] of rings) { ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke(); }
  ctx.setLineDash([]);
  for (const d of dummies) {
    if (d.hp <= 0) continue;
    sRect(ctx, d.x, d.y, d.width, d.height, WARNING_COLORS.damage, 2);
    if (d.telegraph.hitbox) sRect(ctx, d.telegraph.hitbox.x, d.telegraph.hitbox.y, d.telegraph.hitbox.width, d.telegraph.hitbox.height, WARNING_COLORS.damage, 2);
  }
  for (const pr of state.projectiles) sRect(ctx, pr.x - pr.radius, pr.y - pr.radius, pr.radius * 2, pr.radius * 2, pr.owner === 'player' ? WARNING_COLORS.weakpoint : WARNING_COLORS.corruption, 1.8);
  if (player.attack.active && player.attack.hitbox) {
    const hb = player.attack.hitbox;
    rect(ctx, hb.x, hb.y, hb.width, hb.height, 'rgba(239,68,68,0.28)');
    sRect(ctx, hb.x, hb.y, hb.width, hb.height, WARNING_COLORS.damage, 2);
  }
  sRect(ctx, player.x, player.y, player.width, player.height, '#22c55e', 2);
  ctx.restore();
}

function drawScreenAtmosphere(ctx: CanvasRenderingContext2D, corruption: number, lostControlFlash: number, slowmoActive: boolean, time: number): void {
  glow(ctx, LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.48, LOGICAL_HEIGHT * 0.36, LOGICAL_WIDTH * 0.65, 'rgba(0,0,0,0)', 'rgba(5,7,12,0.48)');
  if (corruption >= 50) {
    const pulse = (0.24 + 0.1 * Math.sin(time * 5.2)).toFixed(3);
    glow(ctx, LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5, LOGICAL_HEIGHT * 0.22, LOGICAL_WIDTH * 0.6, 'rgba(168,85,247,0)', `rgba(168,85,247,${pulse})`);
  } else if (corruption > 5) {
    glow(ctx, LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5, LOGICAL_HEIGHT * 0.28, LOGICAL_WIDTH * 0.64, 'rgba(168,85,247,0)', `rgba(168,85,247,${((corruption / 50) * 0.14).toFixed(3)})`);
  }
  if (lostControlFlash > 0) rect(ctx, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, `rgba(168, 85, 247, ${Math.min(0.5, (lostControlFlash / 0.65) * 0.5).toFixed(3)})`);
  if (slowmoActive) {
    glow(ctx, LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5, LOGICAL_HEIGHT * 0.28, LOGICAL_WIDTH * 0.64, 'rgba(253,230,138,0)', 'rgba(253,230,138,0.22)');
    sRect(ctx, 4, 4, LOGICAL_WIDTH - 8, LOGICAL_HEIGHT - 8, 'rgba(253, 230, 138, 0.35)', 2);
  }
}
