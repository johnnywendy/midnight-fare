import { PALETTE } from './palette.js';

/**
 * Reusable Odd Taxi–inspired Canvas 2D art toolkit.
 * All micro-games and background canvases share these primitives for cohesive cel-shading.
 */
export const STAGE_ART = {
  drawNightBackdrop(g, w, h, t = 0, speed = 1) {
    // Deep indigo-to-teal Tokyo night sky
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0E1522');
    sky.addColorStop(0.58, '#19293D');
    sky.addColorStop(1, '#233B4B');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // Subtle moon / haze
    g.save();
    g.fillStyle = 'rgba(245, 239, 224, 0.08)';
    g.beginPath();
    g.arc(w * 0.82, h * 0.2, Math.min(w, h) * 0.16, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#F5EFE0';
    g.beginPath();
    g.arc(w * 0.82, h * 0.2, Math.min(w, h) * 0.055, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const horizonY = h * 0.72;

    // Far skyline parallax
    const farScroll = (t * 22 * speed) % 240;
    g.fillStyle = '#132030';
    for (let x = -farScroll - 240; x < w + 240; x += 60) {
      const idx = Math.abs(Math.floor((x + farScroll + 2400) / 60));
      const bh = 55 + ((idx * 37) % 95);
      const bw = 48 + ((idx * 19) % 24);
      g.fillRect(x, horizonY - bh, bw, bh);
      // Warm distant windows
      g.fillStyle = idx % 3 === 0 ? 'rgba(240,190,66,0.32)' : 'rgba(77,208,162,0.18)';
      for (let wy = horizonY - bh + 10; wy < horizonY - 12; wy += 14) {
        if ((idx + wy) % 2 === 0) {
          g.fillRect(x + 8, wy, 7, 5);
          g.fillRect(x + 22, wy, 7, 5);
        }
      }
      g.fillStyle = '#132030';
    }

    // Midground buildings with cel-ink outlines + vertical neon Tokyo signs
    const midScroll = (t * 58 * speed) % 320;
    for (let i = -1; i < Math.ceil(w / 160) + 3; i++) {
      const bx = i * 160 - (midScroll % 160);
      const seed = Math.abs(i + Math.floor(midScroll / 160));
      const bh = 90 + ((seed * 53) % 90);
      const bw = 128;

      g.fillStyle = '#1B2D3E';
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = 2.5;
      g.fillRect(bx, horizonY - bh, bw, bh);
      g.strokeRect(bx, horizonY - bh, bw, bh);

      // Cel shadow strip on right edge
      g.fillStyle = 'rgba(18, 21, 28, 0.28)';
      g.fillRect(bx + bw - 22, horizonY - bh, 22, bh);

      // Glowing sign box
      const signColor =
        seed % 3 === 0
          ? PALETTE.amber
          : seed % 3 === 1
            ? PALETTE.meterRed
            : PALETTE.mint;
      g.fillStyle = signColor;
      g.fillRect(bx + bw - 12, horizonY - bh + 16, 16, 46);
      g.strokeRect(bx + bw - 12, horizonY - bh + 16, 16, 46);
    }

    // Utility poles & sagging power lines (classic anime neighborhood signature)
    const poleScroll = (t * 110 * speed) % 260;
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 2;
    for (let x = -poleScroll; x < w + 260; x += 260) {
      g.fillStyle = '#141B24';
      g.fillRect(x, horizonY - 138, 7, 145);
      g.fillRect(x - 16, horizonY - 122, 39, 5);
      // Sagging wire to next pole
      g.beginPath();
      g.moveTo(x + 3, horizonY - 118);
      g.quadraticCurveTo(x + 130, horizonY - 96, x + 263, horizonY - 118);
      g.stroke();
    }

    // Wet Tokyo asphalt road
    g.fillStyle = '#161E29';
    g.fillRect(0, horizonY, w, h - horizonY);
    g.fillStyle = '#243342';
    g.fillRect(0, horizonY, w, 6);
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, horizonY);
    g.lineTo(w, horizonY);
    g.stroke();

    // Dashed amber road center line
    const dashScroll = (t * 240 * speed) % 72;
    g.fillStyle = PALETTE.cabYellow;
    for (let x = -dashScroll; x < w + 72; x += 72) {
      g.fillRect(x, horizonY + (h - horizonY) * 0.45, 36, 5);
    }

    // Subtle diagonal midnight drizzle
    g.strokeStyle = 'rgba(141, 167, 201, 0.16)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = 0; i < 28; i++) {
      const rx = ((i * 97 + t * 140) % (w + 60)) - 30;
      const ry = ((i * 61 + t * 380) % (h + 40)) - 20;
      g.moveTo(rx, ry);
      g.lineTo(rx - 6, ry + 18);
    }
    g.stroke();
  },

  drawTaxiSide(g, x, y, scale = 1, t = 0, braking = false) {
    g.save();
    const bounce = Math.sin(t * 16) * 1.4;
    g.translate(x, y + bounce);
    g.scale(scale, scale);

    // Headlight cone
    const cone = g.createLinearGradient(82, 4, 240, 26);
    cone.addColorStop(0, 'rgba(242, 184, 75, 0.46)');
    cone.addColorStop(1, 'rgba(242, 184, 75, 0)');
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(82, -2);
    g.lineTo(240, -24);
    g.lineTo(240, 34);
    g.lineTo(82, 16);
    g.closePath();
    g.fill();

    // Brake light glow
    if (braking) {
      g.fillStyle = 'rgba(227, 75, 66, 0.55)';
      g.beginPath();
      g.arc(-84, 4, 26, 0, Math.PI * 2);
      g.fill();
    }

    // Ground shadow
    g.fillStyle = 'rgba(10, 14, 20, 0.55)';
    g.beginPath();
    g.ellipse(0, 29, 86, 9, 0, 0, Math.PI * 2);
    g.fill();

    // Taxi roof lantern ("TAXI")
    g.fillStyle = PALETTE.cream;
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 3;
    roundRect(g, -18, -42, 34, 13, 4);
    g.fill();
    g.stroke();
    g.fillStyle = PALETTE.meterRed;
    g.fillRect(-10, -38, 18, 5);

    // Cabin upper
    g.fillStyle = PALETTE.cabYellow;
    g.beginPath();
    g.moveTo(-54, -8);
    g.lineTo(-34, -30);
    g.lineTo(28, -30);
    g.lineTo(50, -8);
    g.closePath();
    g.fill();
    g.stroke();

    // Windows (dark slate teal + cel glare)
    g.fillStyle = '#203647';
    g.beginPath();
    g.moveTo(-44, -9);
    g.lineTo(-29, -25);
    g.lineTo(-2, -25);
    g.lineTo(-2, -9);
    g.closePath();
    g.fill();
    g.stroke();

    g.beginPath();
    g.moveTo(4, -9);
    g.lineTo(4, -25);
    g.lineTo(25, -25);
    g.lineTo(42, -9);
    g.closePath();
    g.fill();
    g.stroke();

    // Lower body
    g.fillStyle = PALETTE.cabYellow;
    roundRect(g, -82, -10, 166, 32, 9);
    g.fill();
    g.stroke();

    // Classic Tokyo checker stripe
    g.fillStyle = PALETTE.ink;
    for (let cx = -72; cx < 72; cx += 16) {
      g.fillRect(cx, 3, 8, 5);
    }
    g.fillStyle = PALETTE.cabYellowDark;
    g.fillRect(-79, 13, 160, 7);

    // Headlight & taillight
    g.fillStyle = PALETTE.cream;
    roundRect(g, 76, -4, 9, 12, 3);
    g.fill();
    g.stroke();

    g.fillStyle = braking ? '#FF594F' : PALETTE.meterRed;
    roundRect(g, -85, -4, 9, 12, 3);
    g.fill();
    g.stroke();

    // Wheels
    drawWheel(g, -48, 22, 15, t * 14);
    drawWheel(g, 48, 22, 15, t * 14);

    g.restore();
  },

  drawCelRect(g, x, y, w, h, r, fill, shadow = true) {
    g.save();
    if (shadow) {
      g.fillStyle = PALETTE.ink;
      roundRect(g, x + 4, y + 4, w, h, r);
      g.fill();
    }
    g.fillStyle = fill;
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 3;
    roundRect(g, x, y, w, h, r);
    g.fill();
    g.stroke();
    g.restore();
  },

  drawCelText(g, text, x, y, size = 28, fill = PALETTE.cream, align = 'center') {
    g.save();
    g.font = `800 ${size}px 'Space Grotesk', system-ui, sans-serif`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.lineWidth = Math.max(4, size * 0.18);
    g.lineJoin = 'round';
    g.strokeStyle = PALETTE.ink;
    g.strokeText(text, x, y);
    g.fillStyle = fill;
    g.fillText(text, x, y);
    g.restore();
  },

  drawSpeedlines(g, w, h, alpha = 0.22, color = PALETTE.cream) {
    g.save();
    g.strokeStyle = color;
    g.globalAlpha = alpha;
    g.lineWidth = 2.5;
    const cx = w / 2;
    const cy = h / 2;
    const rOut = Math.hypot(w, h) * 0.6;
    const rIn = Math.min(w, h) * 0.34;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      g.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      g.stroke();
    }
    g.restore();
  },

  drawCabInteriorTransit(g, w, h, t = 0, { speed = 1, mood = 'normal', gear = 1 } = {}) {
    // Windshield outer night highway view rushing toward camera
    const sky = g.createLinearGradient(0, 0, 0, h * 0.68);
    sky.addColorStop(0, mood === 'boss' ? '#240F17' : '#0C1420');
    sky.addColorStop(1, mood === 'pass' ? '#1A3A3A' : mood === 'fail' ? '#361A20' : '#1E3348');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // Vanishing point Tokyo expressway perspective
    const vx = w * 0.5;
    const vy = h * 0.52;
    g.fillStyle = '#151D29';
    g.beginPath();
    g.moveTo(0, h * 0.8);
    g.lineTo(vx - 36, vy);
    g.lineTo(vx + 36, vy);
    g.lineTo(w, h * 0.8);
    g.closePath();
    g.fill();

    // Glowing receding streetlights & neon highway pillars
    const pillarSpeed = 1.6 * speed;
    for (let i = 0; i < 6; i++) {
      const z = ((t * pillarSpeed + i / 6) % 1);
      const scale = Math.pow(z, 2.1);
      const lx = vx - 36 - scale * (w * 0.56);
      const rx = vx + 36 + scale * (w * 0.56);
      const py = vy + scale * (h * 0.32);
      const lampR = 2 + scale * 13;
      const color = mood === 'boss' ? PALETTE.meterRed : i % 2 === 0 ? PALETTE.amber : PALETTE.mint;

      g.fillStyle = color;
      g.globalAlpha = Math.min(0.85, scale * 1.2);
      g.beginPath();
      g.arc(lx, py - scale * 120, lampR, 0, Math.PI * 2);
      g.arc(rx, py - scale * 120, lampR, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }

    // Center road dashes rushing toward driver
    g.fillStyle = PALETTE.cabYellow;
    for (let i = 0; i < 6; i++) {
      const z = ((t * pillarSpeed * 1.4 + i / 6) % 1);
      const s = Math.pow(z, 2.2);
      const dw = 3 + s * 14;
      const dh = 4 + s * 28;
      g.fillRect(vx - dw / 2, vy + s * (h * 0.34), dw, dh);
    }

    if (mood === 'speedup' || mood === 'boss' || gear >= 3) {
      STAGE_ART.drawSpeedlines(g, w, h, mood === 'boss' ? 0.25 : 0.16, mood === 'boss' ? PALETTE.meterRed : PALETTE.cabYellow);
    }

    // Cab windshield frame pillars (left & right A-pillars)
    g.fillStyle = '#141B24';
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w * 0.08, 0);
    g.lineTo(w * 0.03, h * 0.76);
    g.lineTo(0, h * 0.76);
    g.closePath();
    g.fill();
    g.stroke();

    g.beginPath();
    g.moveTo(w, 0);
    g.lineTo(w * 0.92, 0);
    g.lineTo(w * 0.97, h * 0.76);
    g.lineTo(w, h * 0.76);
    g.closePath();
    g.fill();
    g.stroke();

    // Rearview mirror + swaying lucky charm
    const mirrorW = Math.min(130, w * 0.28);
    STAGE_ART.drawCelRect(g, vx - mirrorW / 2, 10, mirrorW, 28, 8, '#1B2533', false);
    const sway = Math.sin(t * 4.5 * speed) * 0.26;
    g.save();
    g.translate(vx, 38);
    g.rotate(sway);
    g.strokeStyle = PALETTE.cream;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 26);
    g.stroke();
    // Tiny origami taxi charm
    g.fillStyle = PALETTE.cabYellow;
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(0, 22);
    g.lineTo(10, 32);
    g.lineTo(0, 42);
    g.lineTo(-10, 32);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();

    // Curved Odd Taxi dashboard silhouette at bottom
    const dashY = h * 0.76 + Math.sin(t * 14 * speed) * 1.5;
    g.fillStyle = '#18212E';
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-10, h + 10);
    g.lineTo(-10, dashY + 12);
    g.quadraticCurveTo(vx, dashY - 14, w + 10, dashY + 12);
    g.lineTo(w + 10, h + 10);
    g.closePath();
    g.fill();
    g.stroke();

    // Glowing crimson taxi meter pod on dashboard
    STAGE_ART.drawCelRect(g, vx - 56, dashY + 8, 112, 34, 8, '#0A0D12', false);
    g.fillStyle = mood === 'pass' ? PALETTE.mint : PALETTE.meterRed;
    g.font = `800 15px 'JetBrains Mono', monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`GEAR ${gear}`, vx, dashY + 26);
  },
};

function drawWheel(g, x, y, r, angle) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#181E26';
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  g.fillStyle = '#C5CED9';
  g.beginPath();
  g.arc(0, 0, r * 0.52, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  g.rotate(angle);
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-r * 0.4, 0);
  g.lineTo(r * 0.4, 0);
  g.stroke();
  g.restore();
}

export function roundRect(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}
