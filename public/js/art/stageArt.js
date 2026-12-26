import { PALETTE } from './palette.js';

const NEON_SIGNS = ['深夜', '麺', '酒', '運', '喫茶', '音'];

/**
 * Reusable Odd Taxi–inspired Canvas 2D art toolkit (v3).
 * Features wet-asphalt neon reflections, distant Tokyo Tower & expressway arches,
 * vertical Japanese shop signs, floating amber bokeh, and cab interior POV transit.
 */
export const STAGE_ART = {
  drawNightBackdrop(g, w, h, t = 0, speed = 1) {
    // Deep indigo-to-teal Tokyo night sky
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0B111C');
    sky.addColorStop(0.48, '#162438');
    sky.addColorStop(0.75, '#21384A');
    sky.addColorStop(1, '#121924');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // Warm sodium city-glow horizon haze
    const horizonY = h * 0.72;
    const haze = g.createLinearGradient(0, horizonY - 120, 0, horizonY);
    haze.addColorStop(0, 'rgba(242, 159, 56, 0)');
    haze.addColorStop(1, 'rgba(242, 159, 56, 0.14)');
    g.fillStyle = haze;
    g.fillRect(0, horizonY - 120, w, 120);

    // Crisp cel-shaded moon with soft halo
    g.save();
    g.fillStyle = 'rgba(245, 239, 224, 0.07)';
    g.beginPath();
    g.arc(w * 0.82, h * 0.19, Math.min(w, h) * 0.17, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#F5EFE0';
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(w * 0.82, h * 0.19, Math.min(w, h) * 0.052, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Distant iconic Tokyo Tower silhouette on horizon
    const towerX = w * 0.72 - ((t * 5 * speed) % (w + 180)) * 0.06;
    g.fillStyle = '#19283B';
    g.beginPath();
    g.moveTo(towerX, horizonY - 165);
    g.lineTo(towerX + 20, horizonY);
    g.lineTo(towerX - 20, horizonY);
    g.closePath();
    g.fill();
    // Blinking red aviation beacon at tip
    if (Math.sin(t * 4.2) > -0.2) {
      g.fillStyle = PALETTE.meterRed;
      g.beginPath();
      g.arc(towerX, horizonY - 167, 3.5, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // Far skyline parallax
    const farScroll = (t * 22 * speed) % 240;
    g.fillStyle = '#121E2E';
    for (let x = -farScroll - 240; x < w + 240; x += 60) {
      const idx = Math.abs(Math.floor((x + farScroll + 2400) / 60));
      const bh = 55 + ((idx * 37) % 98);
      const bw = 48 + ((idx * 19) % 24);
      g.fillRect(x, horizonY - bh, bw, bh);
      g.fillStyle = idx % 3 === 0 ? 'rgba(240,190,66,0.34)' : 'rgba(77,208,162,0.2)';
      for (let wy = horizonY - bh + 10; wy < horizonY - 12; wy += 14) {
        if ((idx + wy) % 2 === 0) {
          g.fillRect(x + 8, wy, 7, 5);
          g.fillRect(x + 22, wy, 7, 5);
        }
      }
      g.fillStyle = '#121E2E';
    }

    // Elevated Shuto Expressway overpass silhouette
    const overY = horizonY - 46;
    g.fillStyle = '#141D2A';
    g.fillRect(0, overY, w, 12);
    g.fillStyle = 'rgba(242, 184, 75, 0.35)';
    const lampScroll = (t * 44 * speed) % 90;
    for (let lx = -lampScroll; lx < w + 90; lx += 90) {
      g.fillRect(lx, overY - 4, 8, 4);
    }

    // Midground cel-shaded Tokyo buildings + glowing vertical Japanese signs
    const midScroll = (t * 58 * speed) % 320;
    const reflections = [];
    for (let i = -1; i < Math.ceil(w / 160) + 3; i++) {
      const bx = i * 160 - (midScroll % 160);
      const seed = Math.abs(i + Math.floor(midScroll / 160));
      const bh = 88 + ((seed * 53) % 92);
      const bw = 128;

      g.fillStyle = '#1B2D3F';
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = 2.5;
      g.fillRect(bx, horizonY - bh, bw, bh);
      g.strokeRect(bx, horizonY - bh, bw, bh);

      // Cel shadow slice on right edge
      g.fillStyle = 'rgba(18, 21, 28, 0.3)';
      g.fillRect(bx + bw - 22, horizonY - bh, 22, bh);

      // Warm lit ground-floor izakaya / konbini awning
      g.fillStyle = seed % 2 === 0 ? 'rgba(240, 190, 66, 0.22)' : 'rgba(77, 208, 162, 0.18)';
      g.fillRect(bx + 12, horizonY - 26, bw - 38, 20);
      g.strokeRect(bx + 12, horizonY - 26, bw - 38, 20);

      // Vertical Japanese neon sign
      const signColor =
        seed % 3 === 0
          ? PALETTE.amber
          : seed % 3 === 1
            ? PALETTE.meterRed
            : PALETTE.mint;
      const sx = bx + bw - 13;
      const sy = horizonY - bh + 16;
      g.fillStyle = signColor;
      g.fillRect(sx, sy, 18, 48);
      g.strokeRect(sx, sy, 18, 48);

      // Crisp tiny kanji glyph inside sign
      g.fillStyle = PALETTE.ink;
      g.font = `800 11px sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const label = NEON_SIGNS[seed % NEON_SIGNS.length];
      g.fillText(label[0], sx + 9, sy + 16);
      if (label[1]) g.fillText(label[1], sx + 9, sy + 33);

      reflections.push({ x: sx + 9, color: signColor });
    }

    // Utility poles & sagging power lines
    const poleScroll = (t * 110 * speed) % 260;
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 2;
    for (let x = -poleScroll; x < w + 260; x += 260) {
      g.fillStyle = '#131A23';
      g.fillRect(x, horizonY - 140, 7, 146);
      g.fillRect(x - 16, horizonY - 124, 39, 5);
      g.beginPath();
      g.moveTo(x + 3, horizonY - 120);
      g.quadraticCurveTo(x + 130, horizonY - 96, x + 263, horizonY - 120);
      g.stroke();
    }

    // Wet Tokyo asphalt road + shimmer reflections of neon signs!
    g.fillStyle = '#141C27';
    g.fillRect(0, horizonY, w, h - horizonY);
    g.fillStyle = '#233344';
    g.fillRect(0, horizonY, w, 6);

    g.save();
    for (const ref of reflections) {
      g.fillStyle = ref.color;
      g.globalAlpha = 0.14;
      for (let ry = 0; ry < 4; ry++) {
        const rw = 26 - ry * 4 + Math.sin(t * 7 + ry + ref.x * 0.05) * 4;
        g.fillRect(ref.x - rw / 2, horizonY + 10 + ry * 12, rw, 5);
      }
    }
    g.restore();

    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, horizonY);
    g.lineTo(w, horizonY);
    g.stroke();

    // Dashed amber road line
    const dashScroll = (t * 240 * speed) % 72;
    g.fillStyle = PALETTE.cabYellow;
    for (let x = -dashScroll; x < w + 72; x += 72) {
      g.fillRect(x, horizonY + (h - horizonY) * 0.46, 36, 5);
    }

    // Floating warm midnight bokeh orbs
    g.save();
    for (let i = 0; i < 8; i++) {
      const bx = ((i * 173 - t * (16 + (i % 3) * 8) * speed) % (w + 80) + (w + 80)) % (w + 80) - 40;
      const by = h * (0.14 + ((i * 29) % 45) / 100);
      const r = 6 + (i % 3) * 5;
      g.fillStyle = i % 2 === 0 ? 'rgba(242, 184, 75, 0.09)' : 'rgba(77, 208, 162, 0.07)';
      g.beginPath();
      g.arc(bx, by, r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // Diagonal midnight drizzle
    g.strokeStyle = 'rgba(141, 167, 201, 0.17)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = 0; i < 30; i++) {
      const rx = ((i * 97 + t * 145) % (w + 60)) - 30;
      const ry = ((i * 61 + t * 390) % (h + 40)) - 20;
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
    const cone = g.createLinearGradient(82, 4, 250, 26);
    cone.addColorStop(0, 'rgba(242, 184, 75, 0.48)');
    cone.addColorStop(1, 'rgba(242, 184, 75, 0)');
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(82, -2);
    g.lineTo(250, -24);
    g.lineTo(250, 36);
    g.lineTo(82, 16);
    g.closePath();
    g.fill();

    if (braking) {
      g.fillStyle = 'rgba(227, 75, 66, 0.58)';
      g.beginPath();
      g.arc(-84, 4, 28, 0, Math.PI * 2);
      g.fill();
    }

    // Ground shadow
    g.fillStyle = 'rgba(10, 14, 20, 0.58)';
    g.beginPath();
    g.ellipse(0, 29, 86, 9, 0, 0, Math.PI * 2);
    g.fill();

    // Glowing roof lantern ("TAXI")
    g.fillStyle = 'rgba(240, 190, 66, 0.25)';
    g.beginPath();
    g.arc(-1, -36, 22, 0, Math.PI * 2);
    g.fill();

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

    // Windows with warm cel reflection slash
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

    // Window diagonal glare
    g.strokeStyle = 'rgba(245, 239, 224, 0.24)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(10, -22);
    g.lineTo(19, -12);
    g.moveTo(-26, -22);
    g.lineTo(-17, -12);
    g.stroke();

    // Lower body
    g.fillStyle = PALETTE.cabYellow;
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 3;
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

    // Side mirror
    g.fillStyle = PALETTE.cabYellow;
    roundRect(g, 38, -14, 9, 7, 2);
    g.fill();
    g.stroke();

    // Headlight & taillight
    g.fillStyle = PALETTE.cream;
    roundRect(g, 76, -4, 9, 12, 3);
    g.fill();
    g.stroke();

    g.fillStyle = braking ? '#FF594F' : PALETTE.meterRed;
    roundRect(g, -85, -4, 9, 12, 3);
    g.fill();
    g.stroke();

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
    const isDarkFill =
      fill === PALETTE.ink ||
      fill === '#10151C' ||
      fill === '#0D131D' ||
      fill === '#121821' ||
      fill === '#000' ||
      fill === '#000000';
    if (!isDarkFill) {
      g.lineWidth = Math.max(4, size * 0.18);
      g.lineJoin = 'round';
      g.strokeStyle = PALETTE.ink;
      g.strokeText(text, x, y);
    }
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

  drawCabInteriorTransit(
    g,
    w,
    h,
    t = 0,
    { speed = 1, mood = 'normal', gear = 1, stopIndex = 0, totalStops = 10, fare = 0 } = {}
  ) {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.68);
    sky.addColorStop(0, mood === 'boss' ? '#260E16' : '#0B121F');
    sky.addColorStop(1, mood === 'pass' ? '#193B3B' : mood === 'fail' ? '#381920' : '#1E344A');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // Perspective Tokyo highway vanishing point with gentle curve sway
    const curve = Math.sin(t * 1.4) * 28;
    const vx = w * 0.5 + curve;
    const vy = h * 0.51;
    g.fillStyle = '#141C28';
    g.beginPath();
    g.moveTo(0, h * 0.8);
    g.lineTo(vx - 38, vy);
    g.lineTo(vx + 38, vy);
    g.lineTo(w, h * 0.8);
    g.closePath();
    g.fill();

    // Receding streetlights & neon pillars
    const pillarSpeed = 1.65 * speed;
    for (let i = 0; i < 7; i++) {
      const z = (t * pillarSpeed + i / 7) % 1;
      const scale = Math.pow(z, 2.1);
      const lx = vx - 38 - scale * (w * 0.58);
      const rx = vx + 38 + scale * (w * 0.58);
      const py = vy + scale * (h * 0.34);
      const lampR = 2 + scale * 14;
      const color = mood === 'boss' ? PALETTE.meterRed : i % 2 === 0 ? PALETTE.amber : PALETTE.mint;

      g.fillStyle = color;
      g.globalAlpha = Math.min(0.88, scale * 1.25);
      g.beginPath();
      g.arc(lx, py - scale * 124, lampR, 0, Math.PI * 2);
      g.arc(rx, py - scale * 124, lampR, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }

    // Center road dashes
    g.fillStyle = PALETTE.cabYellow;
    for (let i = 0; i < 6; i++) {
      const z = (t * pillarSpeed * 1.45 + i / 6) % 1;
      const s = Math.pow(z, 2.2);
      const dw = 3 + s * 14;
      const dh = 4 + s * 28;
      g.fillRect(vx - dw / 2, vy + s * (h * 0.34), dw, dh);
    }

    if (mood === 'speedup' || mood === 'boss' || gear >= 3) {
      STAGE_ART.drawSpeedlines(
        g,
        w,
        h,
        mood === 'boss' ? 0.26 : 0.16,
        mood === 'boss' ? PALETTE.meterRed : PALETTE.cabYellow
      );
    }

    // Windshield A-pillars
    g.fillStyle = '#131A23';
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

    // Rearview mirror + swaying lucky origami charm
    const mirrorW = Math.min(134, w * 0.28);
    STAGE_ART.drawCelRect(g, w * 0.5 - mirrorW / 2, 10, mirrorW, 28, 8, '#1B2533', false);
    const sway = Math.sin(t * 4.5 * speed) * 0.28 - curve * 0.006;
    g.save();
    g.translate(w * 0.5, 38);
    g.rotate(sway);
    g.strokeStyle = PALETTE.cream;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 24);
    g.stroke();
    g.fillStyle = PALETTE.cabYellow;
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(0, 20);
    g.lineTo(10, 30);
    g.lineTo(0, 40);
    g.lineTo(-10, 30);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();

    // Curved Odd Taxi dashboard silhouette + steering wheel turning with road curve
    const dashY = h * 0.75 + Math.sin(t * 14 * speed) * 1.4;
    g.fillStyle = '#18212E';
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-10, h + 10);
    g.lineTo(-10, dashY + 12);
    g.quadraticCurveTo(w * 0.5, dashY - 14, w + 10, dashY + 12);
    g.lineTo(w + 10, h + 10);
    g.closePath();
    g.fill();
    g.stroke();

    // Steering wheel top arc on left/right (Japanese RHD taxi -> right side!)
    g.save();
    g.translate(w * 0.78, dashY + 42);
    g.rotate(curve * 0.012);
    g.strokeStyle = '#0D1117';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(0, 0, 56, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke();
    g.strokeStyle = '#334154';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 0, 56, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
    g.restore();

    // Route progress GPS line on left of dashboard
    const gpsW = Math.min(160, w * 0.3);
    const gpsX = Math.max(18, w * 0.12);
    const gpsY = dashY + 12;
    STAGE_ART.drawCelRect(g, gpsX, gpsY, gpsW, 30, 8, '#0D1520', false);
    const prog = totalStops > 1 ? Math.min(1, stopIndex / Math.max(1, totalStops - 1)) : 0;
    g.strokeStyle = PALETTE.teal500;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(gpsX + 12, gpsY + 15);
    g.lineTo(gpsX + gpsW - 12, gpsY + 15);
    g.stroke();
    g.strokeStyle = PALETTE.mint;
    g.beginPath();
    g.moveTo(gpsX + 12, gpsY + 15);
    g.lineTo(gpsX + 12 + (gpsW - 24) * prog, gpsY + 15);
    g.stroke();
    // Tiny yellow cab blip moving along route
    g.fillStyle = PALETTE.cabYellow;
    g.beginPath();
    g.arc(gpsX + 12 + (gpsW - 24) * prog, gpsY + 15, 5, 0, Math.PI * 2);
    g.fill();

    // Center glowing crimson Taxi Meter pod showing live Gear + Fare
    const podW = 128;
    STAGE_ART.drawCelRect(g, w * 0.5 - podW / 2, dashY + 8, podW, 36, 8, '#0A0D12', false);
    g.fillStyle = mood === 'pass' ? PALETTE.mint : PALETTE.meterRed;
    g.font = `800 13px 'JetBrains Mono', monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`G${gear} • ¥${fare.toLocaleString()}`, w * 0.5, dashY + 26);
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
