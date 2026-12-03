import { WARNING_COLORS } from '../config/constants';
import { PlayerState } from '../types/core';
import { SkillVfxEntity } from '../types/skills';

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, c0: string, c1: string): void {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r1, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlayerSkillBuffs(ctx: CanvasRenderingContext2D, player: PlayerState, time: number): void {
  const cx = player.x + player.width * 0.5;
  const cy = player.y + player.height * 0.52;

  if (player.fortifyTimer > 0) {
    ctx.save();
    glow(ctx, cx, cy, 8, 44, 'rgba(245,158,11,0.28)', 'rgba(245,158,11,0)');
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = time * 1.4 + (i * Math.PI) / 3;
      const hx = cx + Math.cos(ang) * 28;
      const hy = cy + Math.sin(ang) * 32;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  if (player.guaranteedCritTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, player.y - 10, 6 + Math.sin(time * 14) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(cx, player.y - 16);
    ctx.lineTo(cx + 3.5, player.y - 10);
    ctx.lineTo(cx, player.y - 4);
    ctx.lineTo(cx - 3.5, player.y - 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawSkillVfxs(ctx: CanvasRenderingContext2D, vfxs: SkillVfxEntity[], time: number): void {
  for (const v of vfxs) {
    if (v.delay > 0) {
      // Subtle ghostly preview marker for delayed afterimage slash
      if (v.kind === 'afterimage_slash') {
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.translate(v.x, v.y);
        ctx.scale(v.facing, 1);
        ctx.fillStyle = v.corrupted ? '#c084fc' : '#38bdf8';
        ctx.fillRect(-10, -28, 20, 52);
        ctx.restore();
      }
      continue;
    }

    const t = Math.max(0, Math.min(1, v.life / Math.max(0.05, v.maxLife)));
    const pCol = v.corrupted ? '#c084fc' : v.color;
    const sCol = v.corrupted ? '#f43f5e' : v.secondaryColor;

    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.35);

    switch (v.kind) {
      case 'wave': {
        ctx.translate(v.x, v.y);
        ctx.scale(v.facing, 1);
        if (v.morph === 'B') {
          // Piercing fast gold lance beam
          const g = ctx.createLinearGradient(-28, 0, 34, 0);
          g.addColorStop(0, 'rgba(255,255,255,0)');
          g.addColorStop(0.55, pCol);
          g.addColorStop(1, '#ffffff');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-28, -4);
          ctx.lineTo(36, 0);
          ctx.lineTo(-28, 4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = sCol;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else {
          const rad = v.morph === 'A' ? 38 : 30;
          const g = ctx.createLinearGradient(-14, 0, rad, 0);
          g.addColorStop(0, 'rgba(255,255,255,0.08)');
          g.addColorStop(0.55, pCol);
          g.addColorStop(1, '#ffffff');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, rad, -Math.PI * 0.48, Math.PI * 0.48);
          ctx.arc(-13, 0, rad - 11, Math.PI * 0.43, -Math.PI * 0.43, true);
          ctx.closePath();
          ctx.fill();
          if (v.morph === 'A') {
            glow(ctx, 8, 0, 4, rad * 1.1, 'rgba(249,115,22,0.34)', 'rgba(249,115,22,0)');
          }
        }
        break;
      }

      case 'afterimage_slash':
      case 'flurry_burst': {
        ctx.translate(v.x, v.y);
        ctx.scale(v.facing, 1);
        const count = v.kind === 'flurry_burst' ? 4 : 2;
        for (let i = 0; i < count; i++) {
          const yOff = (i - (count - 1) * 0.5) * 11;
          ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : pCol;
          ctx.lineWidth = (3.4 - i * 0.3) * t + 1;
          ctx.beginPath();
          ctx.moveTo(-v.width * 0.42, yOff - 14);
          ctx.quadraticCurveTo(v.width * 0.1, yOff, v.width * 0.52, yOff + 14);
          ctx.stroke();
        }
        break;
      }

      case 'ward_ring':
      case 'chime_wave': {
        const curR = v.radius * (0.45 + 0.55 * (1 - t));
        glow(ctx, v.x, v.y, curR * 0.25, curR, `${pCol}44`, `${pCol}00`);
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 3.2 * t + 1;
        ctx.beginPath();
        ctx.arc(v.x, v.y, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([7, 5]);
        ctx.strokeStyle = sCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(v.x, v.y, curR * 0.72, time * 3, time * 3 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      }

      case 'ground_wave': {
        ctx.translate(v.x, v.y);
        ctx.scale(v.facing, 1);
        ctx.fillStyle = pCol;
        ctx.beginPath();
        ctx.moveTo(-26, 20);
        ctx.lineTo(-10, -24);
        ctx.lineTo(6, -6);
        ctx.lineTo(22, -32);
        ctx.lineTo(34, 20);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = sCol;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'whirlwind': {
        ctx.translate(v.x, v.y);
        const rot = time * 18 * v.facing;
        for (let k = 0; k < 2; k++) {
          ctx.save();
          ctx.rotate(rot + k * Math.PI);
          ctx.strokeStyle = k === 0 ? pCol : sCol;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(0, 0, v.radius * 0.85, -0.4, Math.PI * 0.75);
          ctx.stroke();
          ctx.restore();
        }
        glow(ctx, 0, 0, 6, v.radius, `${pCol}30`, `${pCol}00`);
        break;
      }

      case 'bell_zone': {
        const pulse = 0.7 + 0.3 * Math.sin(time * 16);
        ctx.fillStyle = `${pCol}26`;
        ctx.beginPath();
        ctx.ellipse(v.x, v.y, v.radius, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = sCol;
        ctx.lineWidth = 2.4 * pulse;
        ctx.beginPath();
        ctx.ellipse(v.x, v.y, v.radius * pulse, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'monolith': {
        // Cửu U Trấn Hồn Bi — giant brass stele with fluttering crimson Daoist seal
        ctx.translate(v.x, v.y);
        const bw = v.width;
        const bh = v.height;
        glow(ctx, 0, 0, 12, bw * 1.15, `${pCol}40`, `${pCol}00`);
        ctx.fillStyle = '#2d2317';
        ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 3;
        ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
        // Crimson Daoist seal down center
        ctx.fillStyle = sCol;
        ctx.fillRect(-9, -bh * 0.35, 18, bh * 0.66);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -bh * 0.28);
        ctx.lineTo(0, bh * 0.22);
        ctx.moveTo(-6, -bh * 0.1);
        ctx.lineTo(6, -bh * 0.04);
        ctx.moveTo(-6, bh * 0.06);
        ctx.lineTo(6, bh * 0.12);
        ctx.stroke();
        break;
      }

      case 'smoke_bomb': {
        glow(ctx, v.x, v.y, 6, v.radius, `${pCol}55`, `${pCol}00`);
        ctx.strokeStyle = sCol;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.radius * 0.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      }

      case 'dagger': {
        ctx.translate(v.x, v.y);
        ctx.rotate(Math.atan2(v.vy, v.vx) + (v.boomerang ? time * 24 : 0));
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-9, -4.5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-9, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        break;
      }

      case 'steam_trail': {
        glow(ctx, v.x, v.y, 4, v.radius, `${pCol}50`, `${pCol}00`);
        ctx.strokeStyle = sCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(v.x, v.y, v.radius, v.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'spear_stake': {
        ctx.translate(v.x, v.y);
        ctx.strokeStyle = '#c49b5f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-12 * v.facing, -54);
        ctx.lineTo(0, 6);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        ctx.lineTo(2, 12);
        ctx.lineTo(6, -6);
        ctx.closePath();
        ctx.fill();
        if (v.morph === 'A') {
          // Crackling brass-cyan lightning arc
          ctx.strokeStyle = pCol;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-v.radius * 0.7, -10);
          ctx.lineTo(-10, -28);
          ctx.lineTo(8, -12);
          ctx.lineTo(v.radius * 0.7, -24);
          ctx.stroke();
        }
        break;
      }

      case 'ult_cross': {
        // Thất Tinh Trảm Quỷ — 5 glowing diagonal spatial sword cuts
        ctx.translate(v.x, v.y);
        const w = v.width * 0.5;
        const h = v.height * 0.5;
        const cuts: Array<[number, number, number, number]> = [
          [-w, -h * 0.8, w, h * 0.8],
          [w, -h * 0.8, -w, h * 0.8],
          [-w * 0.9, 0, w * 0.9, -h * 0.35],
          [-w * 0.7, h * 0.65, w * 0.85, -h * 0.4],
          [-w * 0.4, -h, w * 0.5, h],
        ];
        for (const [x1, y1, x2, y2] of cuts) {
          ctx.strokeStyle = pCol;
          ctx.lineWidth = 10 * t;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.2 * t;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        break;
      }

      case 'ult_net': {
        // Dạ Sát Huyết Vực — 8 crimson criss-cross slashes + blood moon flash
        ctx.translate(v.x, v.y);
        glow(ctx, 0, 0, 12, v.width * 0.65, 'rgba(239,68,68,0.34)', 'rgba(239,68,68,0)');
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4 + 0.2;
          const r = v.width * 0.55;
          ctx.strokeStyle = i % 2 === 0 ? pCol : sCol;
          ctx.lineWidth = 5 * t;
          ctx.beginPath();
          ctx.moveTo(-Math.cos(ang) * r, -Math.sin(ang) * r * 0.62);
          ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r * 0.62);
          ctx.stroke();
        }
        break;
      }

      case 'ult_beam': {
        // Long Hơi Phán Thiên Thương — massive golden-white steam lance beam across screen
        const bx = v.facing > 0 ? v.x : v.x - v.width;
        const bh = v.height * (0.45 + 0.55 * t);
        ctx.fillStyle = `${pCol}55`;
        ctx.fillRect(bx, v.y - bh * 0.65, v.width, bh * 1.3);
        ctx.fillStyle = sCol;
        ctx.fillRect(bx, v.y - bh * 0.36, v.width, bh * 0.72);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, v.y - bh * 0.16, v.width, bh * 0.32);
        // Brass chime shockwave rings along the beam
        ctx.strokeStyle = WARNING_COLORS.weakpoint;
        ctx.lineWidth = 2.4;
        for (let k = 0; k < 4; k++) {
          const rx = v.x + v.facing * (55 + k * 140);
          ctx.beginPath();
          ctx.ellipse(rx, v.y, 10, bh * 0.75, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
    }

    ctx.restore();
  }
}
