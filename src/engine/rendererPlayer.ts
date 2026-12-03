import { PLAYER_VISUAL_SCALE } from '../config/constants';
import { getEnhanceVisualTier, getRarityConfig } from '../config/rarities';
import { CombatProjectile, ShockwaveVfx, SlashVfx, WeaponType } from '../types/combat';
import { Afterimage, PlayerState } from '../types/core';
import { getCorruptionPhase } from './combat';
import { computeWeaponAnimPose, drawEnhancedSlashVfxs, drawLiveWeaponSmear, WeaponAnimPose } from './weaponAnim';
import { getWeaponSprite } from './weaponSpriteCache';

const SPRITE_VIEW_W = 112;
const SPRITE_VIEW_H = 48;
const SPRITE_GRIP_X = 22;
const SPRITE_GRIP_Y = 24;

// Heroic ARPG display widths (overall visible weapon length ~66 / ~84 / 2x~44 / ~94 px)
const WEAPON_DRAW_WIDTH: Record<WeaponType, number> = {
  katana: 70,
  greatsword: 88,
  dualblades: 48,
  spear: 98,
};

function circ(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellip(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, c: string, w = 2): void {
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawPlayerAfterimage(ctx: CanvasRenderingContext2D, img: Afterimage): void {
  const alpha = Math.max(0, img.life / img.maxLife) * 0.44;
  const tint = img.tint ?? '#93c5fd';
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(img.x + img.width * 0.5, img.y + img.height);
  ctx.scale(img.facing * PLAYER_VISUAL_SCALE, PLAYER_VISUAL_SCALE);
  poly(ctx, [[-17, -4], [-10, -44], [10, -44], [13, -4]], tint);
  circ(ctx, 1, -50, 7.5, tint);
  ellip(ctx, 0, -56, 18, 3.6, tint);
  poly(ctx, [[-9, -56], [-6, -65], [7, -65], [9, -56]], tint);
  ctx.restore();
}

function drawAwakenedRuneRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  accent: string,
  secondary: string,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 1.45);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.25;
  ctx.globalAlpha = 0.78;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.rotate(-time * 2.3);
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 0.85;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    circ(ctx, Math.cos(a) * radius, Math.sin(a) * radius, 1.5, secondary);
  }
  ctx.restore();
}

function drawTipSparks(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  accent: string,
  secondary: string,
  time: number,
  count: number
): void {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const p = time * 5.2 + i * 1.75;
    const ox = tipX - 6 - ((p * 9) % 20) + Math.cos(p * 1.6) * 4;
    const oy = tipY + Math.sin(p * 2.1 + i) * 7;
    const r = 1.15 + ((i + 1) % 2) * 0.6;
    circ(ctx, ox, oy, r, i % 2 === 0 ? secondary : accent);
  }
  ctx.restore();
}

function drawSpriteAtGrip(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLImageElement | null,
  drawW: number,
  fallbackColor: string
): void {
  const scale = drawW / SPRITE_VIEW_W;
  const drawH = SPRITE_VIEW_H * scale;
  const dx = -SPRITE_GRIP_X * scale;
  const dy = -SPRITE_GRIP_Y * scale;

  if (sprite) {
    ctx.drawImage(sprite, dx, dy, drawW, drawH);
  } else {
    // 1-frame lightweight fallback while initial inline SVG decodes
    line(ctx, dx + 6, 0, dx + drawW - 2, 0, fallbackColor, 3);
  }
}

function drawHeldWeapon(
  ctx: CanvasRenderingContext2D,
  weapon: WeaponType,
  player: PlayerState,
  pose: WeaponAnimPose,
  b: number,
  time: number,
  frenzied: boolean
): void {
  const rcfg = getRarityConfig(player.weaponRarity);
  const sTier = rcfg.silhouetteTier;
  const eTier = getEnhanceVisualTier(player.weaponEnhance);
  const accent = frenzied ? '#c084fc' : rcfg.color;
  const secondary = rcfg.secondaryColor ?? '#fde68a';
  const idleTilt = !player.attack.active && !player.activeSkillCast
    ? weapon === 'greatsword' ? -0.58 : weapon === 'spear' ? -0.14 : weapon === 'katana' ? -0.18 : -0.12
    : 0;

  // Live 3-phase Smear Frame rendered from shoulder pivot before blade (clipped at floor when grounded)
  if (pose.smear) {
    ctx.save();
    const sy = -30 + b + pose.handY;
    ctx.translate(4 + pose.handX, sy);
    if (player.grounded) {
      ctx.beginPath();
      ctx.rect(-220, -220, 440, 220 - sy + 1);
      ctx.clip();
    }
    drawLiveWeaponSmear(
      ctx,
      pose.smear,
      weapon,
      frenzied,
      player.perfectDashEmpowerTimer > 0,
      player.weaponRarity,
      player.weaponEnhance
    );
    ctx.restore();
  }

  const sprite = getWeaponSprite(weapon, player.weaponRarity, eTier);
  const drawW = WEAPON_DRAW_WIDTH[weapon];
  const tipX = (SPRITE_VIEW_W - SPRITE_GRIP_X - 4) * (drawW / SPRITE_VIEW_W);

  ctx.save();
  ctx.translate(4 + pose.handX, -30 + b + pose.handY);
  ctx.rotate(pose.weaponAngle + idleTilt);
  if (pose.thrustOffset !== 0) ctx.translate(pose.thrustOffset, 0);

  // Awakened (+11..+15) spinning thin rune halo behind hilt
  if (eTier === 3) {
    drawAwakenedRuneRing(ctx, 0, 0, 12.5, accent, secondary, time);
  }

  // Katana max Sword Intent (3 seals) live golden aura along blade
  if (weapon === 'katana' && player.swordIntent >= player.maxSwordIntent) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.52)';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(tipX * 0.5, -2.5, tipX, -4.5);
    ctx.stroke();
    ctx.restore();
  }

  if (weapon === 'dualblades') {
    // Off-hand blade (drawn behind main hand) + Tier 7-9 glowing energy chain linking the two grips
    ctx.save();
    ctx.rotate(pose.offhandAngle - pose.weaponAngle);
    if (sTier === 3) {
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([2.6, 2]);
      ctx.beginPath();
      ctx.moveTo(-12, 5.5);
      ctx.quadraticCurveTo(-5, 13.5, 0, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.translate(-12, 5.5);
    ctx.scale(-1, 1);
    drawSpriteAtGrip(ctx, sprite, drawW, accent);
    ctx.restore();

    // Main-hand crescent/dagger blade
    drawSpriteAtGrip(ctx, sprite, drawW, accent);
    if (eTier >= 2) drawTipSparks(ctx, tipX, -4, accent, secondary, time, eTier === 3 ? 5 : 3);
  } else {
    drawSpriteAtGrip(ctx, sprite, drawW, accent);
    if (eTier >= 2) {
      const tipY = weapon === 'katana' ? -4 : 0;
      drawTipSparks(ctx, tipX, tipY, accent, secondary, time, eTier === 3 ? 6 : 4);
    }
  }

  ctx.restore();
}

export function drawPlayer(ctx: CanvasRenderingContext2D, player: PlayerState, time: number): void {
  const cx = player.x + player.width * 0.5;
  const bottomY = player.y + player.height;
  const phase = getCorruptionPhase(player.corruption);
  const frenzied = phase === 'frenzy';
  const pose = computeWeaponAnimPose(player, time);
  const rimCol = frenzied ? 'rgba(240, 171, 252, 0.88)' : 'rgba(226, 232, 240, 0.82)';
  const brassRim = frenzied ? 'rgba(216, 180, 254, 0.78)' : 'rgba(245, 208, 138, 0.78)';

  // Ground shadow
  ellip(ctx, cx, bottomY, 18 * player.squashX, 4.8, player.grounded ? 'rgba(0,0,0,0.48)' : 'rgba(0,0,0,0.2)');

  // Perfect Dash Empowered silver-gold aura around hunter
  if (player.perfectDashEmpowerTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.68)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, bottomY - 34, 25 + Math.sin(time * 14) * 2, 39, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Diegetic Cue: gleaming silver starburst flash behind hunter's back when Dash CD finishes
  if (player.dashReadyFlashTimer > 0) {
    const t = Math.min(1, player.dashReadyFlashTimer / 0.3);
    const fx = cx - player.facing * 17;
    const fy = bottomY - 41;
    const r = 12 * t + 3;
    ctx.save();
    ctx.globalAlpha = t * 0.92;
    line(ctx, fx - r, fy, fx + r, fy, '#e0f2fe', 2.2);
    line(ctx, fx, fy - r, fx, fy + r, '#ffffff', 2.2);
    line(ctx, fx - r * 0.6, fy - r * 0.6, fx + r * 0.6, fy + r * 0.6, '#93c5fd', 1.4);
    line(ctx, fx + r * 0.6, fy - r * 0.6, fx - r * 0.6, fy + r * 0.6, '#93c5fd', 1.4);
    circ(ctx, fx, fy, 3.2 * t + 1, '#ffffff');
    ctx.restore();
  }

  ctx.save();
  const tremor = player.corruptionStunTimer > 0 ? Math.sin(time * 55) * 3 : 0;
  // Anchor strictly at bottom-center (cx, bottomY) with 1.14x visual scale (physical hitbox untouched!)
  ctx.translate(cx + tremor, bottomY);
  if (player.invulnTimer > 0 && !player.isDashing && Math.floor(time * 24) % 2 === 0) ctx.globalAlpha = 0.58;

  let bodyLean = pose.bodyLean;
  if (player.isDashing) bodyLean = 0.24;
  else if (!player.attack.active && !player.activeSkillCast && player.grounded && Math.abs(player.vx) > 40) bodyLean = 0.08;

  ctx.scale(player.facing * player.squashX * PLAYER_VISUAL_SCALE * pose.spinScaleX, player.squashY * PLAYER_VISUAL_SCALE);
  ctx.rotate(bodyLean);

  const flash = player.hitFlashTimer > 0;
  const running = player.grounded && Math.abs(player.vx) > 20 && !player.attack.active;
  const stride = running ? Math.sin(player.walkPhase) : 0;
  const cloak = Math.max(-24, Math.min(24, player.cloakSway * player.facing + pose.cloakImpulse));
  const b = (player.grounded && !running && !player.attack.active ? Math.sin(time * 3.1) * 1.2 : 0) + pose.bodyDropY;

  // Back flowing long detective coattail + crisp silver/brass rim edge
  ctx.fillStyle = flash ? '#ffffff' : '#161b26';
  ctx.beginPath();
  ctx.moveTo(-4, -44 + b);
  ctx.quadraticCurveTo(-19 + cloak, -24 + b * 0.5, -23 + cloak * 1.35, -4);
  ctx.lineTo(-4, -7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = frenzied ? 'rgba(216, 180, 254, 0.72)' : 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Legs: grounded stride vs tucked airborne knees
  ctx.fillStyle = flash ? '#ffffff' : '#0f131c';
  if (!player.grounded && !player.isDashing) {
    ctx.fillRect(-7, -21 + b * 0.3, 6, 13);
    ctx.fillRect(2, -18 + b * 0.3, 6, 12);
    rect(ctx, -8, -10 + b * 0.3, 7, 4, '#242936');
    rect(ctx, 2, -8 + b * 0.3, 7, 4, '#242936');
  } else {
    ctx.fillRect(-7 + stride * 6.5, -18, 6, 18);
    ctx.fillRect(1 - stride * 6.5, -18, 6, 18);
    rect(ctx, -8 + stride * 6.5, -4, 8, 4, '#242936');
    rect(ctx, 1 - stride * 6.5, -4, 8, 4, '#242936');
  }

  // Layered overcoat torso + brass trench belt + occult shoulder mantle + 1.5px Rim Light
  poly(ctx, [[-11, -13 + b * 0.35], [-9, -45 + b], [10, -45 + b], [12, -13 + b * 0.35]], flash ? '#ffffff' : '#252e42');
  poly(ctx, [[-10, -44 + b], [11, -44 + b], [12, -33 + b], [-11, -33 + b]], flash ? '#ffffff' : '#1b2232');
  // Shoulder & chest rim light silhouette
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-10.5, -34 + b);
  ctx.lineTo(-9.5, -44.5 + b);
  ctx.lineTo(10.5, -44.5 + b);
  ctx.lineTo(11.5, -34 + b);
  ctx.stroke();

  rect(ctx, -10, -26 + b * 0.75, 20, 3.2, '#a67f48');
  rect(ctx, 1, -26.5 + b * 0.75, 4, 4.2, '#fde68a');

  // Flowing crimson scarf wrapping collar + trailing tail with inertia
  rect(ctx, -9, -46 + b, 19, 6, flash ? '#ffffff' : '#b91c1c');
  ctx.fillStyle = flash ? '#ffffff' : '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-8, -42 + b);
  ctx.quadraticCurveTo(-19 + cloak * 0.9, -39 + b * 0.7, -26 + cloak * 1.18, -32 + b * 0.4);
  ctx.lineTo(-21 + cloak * 1.18, -28 + b * 0.4);
  ctx.quadraticCurveTo(-14 + cloak * 0.8, -35 + b * 0.7, -7, -38 + b);
  ctx.closePath();
  ctx.fill();

  // Head & glowing eyes (Silver normally -> Violet-Crimson in Frenzy)
  circ(ctx, 1, -51 + b, 7.5, flash ? '#ffffff' : '#141924');
  const eyeColor = frenzied ? '#e879f9' : '#e0f2fe';
  rect(ctx, 3.5, -53 + b, 5.2, 2.4, eyeColor);
  if (frenzied) circ(ctx, 6, -52 + b, 5.5, 'rgba(168, 85, 247, 0.35)');

  // Wide-brim dark detective hat + brass band + crisp 1.5px Silver/Brass Rim Light
  ellip(ctx, 0, -56 + b, 19, 3.8, flash ? '#ffffff' : '#11151f');
  poly(ctx, [[-10, -56 + b], [-7, -66 + b], [8, -66 + b], [10, -56 + b]], flash ? '#ffffff' : '#11151f');
  // Rim light along top crown and upper brim edge
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-18.5, -56.4 + b);
  ctx.lineTo(-9.5, -57.8 + b);
  ctx.lineTo(-6.8, -66 + b);
  ctx.lineTo(8, -66 + b);
  ctx.lineTo(9.8, -57.8 + b);
  ctx.lineTo(18.5, -56.4 + b);
  ctx.stroke();

  rect(ctx, -9, -59 + b, 18, 2.4, '#d4a65e');
  line(ctx, -9, -59 + b, 9, -59 + b, brassRim, 1.1);
  const rib = Math.sin(time * 6) * 2.2;
  poly(ctx, [[-9, -58 + b], [-17 + cloak * 0.3, -55 + b + rib], [-15 + cloak * 0.3, -52 + b + rib], [-8, -56 + b]], '#dc2626');

  // Distinct drawn weapon in hand with 3-phase choreography & live smear
  drawHeldWeapon(ctx, player.weapon, player, pose, b, time, frenzied);

  // Plunge downward dive streak
  if (player.attack.plungeActive) {
    line(ctx, 0, -72, 0, -14, 'rgba(254, 243, 199, 0.78)', 4);
    line(ctx, -9, -60, -9, -18, 'rgba(148, 163, 184, 0.45)', 2);
    line(ctx, 9, -60, 9, -18, 'rgba(148, 163, 184, 0.45)', 2);
  }

  ctx.restore();

  // Diegetic Cue: 1-3 orbiting crimson-gold embers around body when holding Katana with Kiếm Ý stacks
  if (player.weapon === 'katana' && player.swordIntent > 0) {
    const count = Math.min(3, player.swordIntent);
    const maxIntent = count >= player.maxSwordIntent;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const ang = time * 3.6 + (i * Math.PI * 2) / count;
      const ox = cx + Math.cos(ang) * 27;
      const oy = bottomY - 36 + Math.sin(ang) * 12;
      const glowC = maxIntent ? 'rgba(251, 191, 36, 0.45)' : 'rgba(239, 68, 68, 0.42)';
      circ(ctx, ox, oy, maxIntent ? 6.5 : 5, glowC);
      poly(ctx, [[ox, oy - 4], [ox + 3, oy], [ox, oy + 4], [ox - 3, oy]], maxIntent ? '#fef08a' : '#f97316');
      circ(ctx, ox, oy, 1.6, '#ffffff');
    }
    ctx.restore();
  }
}

export function drawSlashVfxs(ctx: CanvasRenderingContext2D, slashVfxs: SlashVfx[]): void {
  drawEnhancedSlashVfxs(ctx, slashVfxs);
}

export function drawProjectilesAndShockwaves(
  ctx: CanvasRenderingContext2D,
  projectiles: CombatProjectile[],
  shockwaves: ShockwaveVfx[],
  time: number
): void {
  for (const w of shockwaves) {
    const t = Math.max(0, w.life / w.maxLife);
    const curR = w.radius + (w.maxRadius - w.radius) * (1 - t);
    ctx.save();
    ctx.globalAlpha = t * 0.82;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 3.5 * t + 1;
    ctx.beginPath();
    ctx.arc(w.x, w.y, curR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.kind === 'sword_wave') {
      ctx.scale(p.facing, 1);
      const grad = ctx.createLinearGradient(-12, 0, 20, 0);
      grad.addColorStop(0, 'rgba(239, 68, 68, 0.15)');
      grad.addColorStop(0.6, '#ef4444');
      grad.addColorStop(1, '#fef08a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.arc(-12, 0, 20, Math.PI * 0.4, -Math.PI * 0.4, true);
      ctx.closePath();
      ctx.fill();
    } else {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 2.1);
      g.addColorStop(0, 'rgba(233, 213, 255, 0.95)');
      g.addColorStop(0.45, 'rgba(168, 85, 247, 0.72)');
      g.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.85, time * 8, time * 8 + Math.PI * 1.2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
