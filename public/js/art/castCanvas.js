import { CHARACTERS, renderAvatarSVG, getCharacter } from './characters.js';
import { PALETTE } from './palette.js';
import { roundRect } from './stageArt.js';

const imageCache = new Map();

function getCachedAvatarImage(charId, expr = 'idle') {
  const key = `${charId}:${expr}`;
  let entry = imageCache.get(key);
  if (entry) return entry;

  const svg = renderAvatarSVG(charId, expr).trim();
  const img = new Image();
  entry = { img, loaded: false };
  img.onload = () => {
    entry.loaded = true;
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  imageCache.set(key, entry);
  return entry;
}

/**
 * Pre-warm SVG -> Image cache for all 8 Odd Taxi characters across all 5 expressions
 * so character cameos appear instantaneously inside Canvas micro-games with zero pop-in.
 */
export function prewarmCastCache() {
  const exprs = ['idle', 'happy', 'hyped', 'shocked', 'cool'];
  for (const c of CHARACTERS) {
    for (const ex of exprs) {
      getCachedAvatarImage(c.id, ex);
    }
  }
}

export const CAST_CANVAS = {
  /**
   * Draws an Odd Taxi anime reaction panel / character cameo box right inside a micro-game.
   */
  drawInset(g, charId, expr, x, y, size = 64, { tilt = -0.05, label = '', badgeColor = PALETTE.cabYellow } = {}) {
    const entry = getCachedAvatarImage(charId, expr);
    const char = getCharacter(charId);

    g.save();
    g.translate(x + size / 2, y + size / 2);
    g.rotate(tilt);

    // Comic hard ink drop shadow
    g.fillStyle = PALETTE.ink;
    roundRect(g, -size / 2 + 4, -size / 2 + 4, size, size, 12);
    g.fill();

    // Clipped avatar portrait
    g.save();
    roundRect(g, -size / 2, -size / 2, size, size, 12);
    g.clip();
    g.fillStyle = char.bg;
    g.fillRect(-size / 2, -size / 2, size, size);
    if (entry.loaded) {
      g.drawImage(entry.img, -size / 2, -size / 2, size, size);
    }
    g.restore();

    // Crisp cel-ink border
    g.strokeStyle = expr === 'hyped' ? PALETTE.cabYellow : PALETTE.ink;
    g.lineWidth = 3.2;
    roundRect(g, -size / 2, -size / 2, size, size, 12);
    g.stroke();

    if (label) {
      const lw = Math.max(size * 0.9, label.length * 7.5 + 14);
      g.fillStyle = badgeColor;
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = 2.2;
      roundRect(g, -lw / 2, size / 2 - 10, lw, 18, 6);
      g.fill();
      g.stroke();
      g.fillStyle = PALETTE.ink;
      g.font = `800 10px 'JetBrains Mono', monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, 0, size / 2 - 1);
    }

    g.restore();
  },

  /**
   * Draws a character head inside a circular cel-shaded token (great on top of animated bodies!).
   */
  drawHeadToken(g, charId, expr, cx, cy, r = 22) {
    const entry = getCachedAvatarImage(charId, expr);
    const char = getCharacter(charId);
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = char.bg;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (entry.loaded) {
      g.drawImage(entry.img, cx - r * 1.12, cy - r * 1.05, r * 2.24, r * 2.24);
    }
    g.restore();

    g.save();
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  },

  /**
   * Draws a crisp Odd Taxi paper-cream comic speech bubble on Canvas.
   */
  drawSpeech(g, text, cx, cy, { tailSide = 'left', maxWidth = 190 } = {}) {
    g.save();
    g.font = `800 12px 'Plus Jakarta Sans', system-ui, sans-serif`;
    const textW = Math.min(maxWidth, g.measureText(text).width + 20);
    const bh = 28;
    const x = cx - textW / 2;
    const y = cy - bh / 2;

    // Shadow
    g.fillStyle = PALETTE.ink;
    roundRect(g, x + 3, y + 3, textW, bh, 10);
    g.fill();

    // Bubble body
    g.fillStyle = PALETTE.cream;
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 2.6;
    roundRect(g, x, y, textW, bh, 10);
    g.fill();
    g.stroke();

    // Small pointed tail
    const tx = tailSide === 'left' ? x + 14 : tailSide === 'right' ? x + textW - 14 : cx;
    g.beginPath();
    g.moveTo(tx - 5, y + bh - 1);
    g.lineTo(tx, y + bh + 7);
    g.lineTo(tx + 6, y + bh - 1);
    g.closePath();
    g.fillStyle = PALETTE.cream;
    g.fill();
    g.stroke();

    g.fillStyle = PALETTE.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, cx, cy + 0.5);
    g.restore();
  },

  /**
   * Draws glowing late-night Tokyo neon tube text with soft halo.
   */
  drawNeonText(g, text, x, y, size = 22, color = PALETTE.cabYellow) {
    g.save();
    g.font = `800 ${size}px 'Space Grotesk', system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = color;
    g.shadowBlur = 14;
    g.lineWidth = 4;
    g.strokeStyle = PALETTE.ink;
    g.strokeText(text, x, y);
    g.fillStyle = color;
    g.fillText(text, x, y);
    g.restore();
  },
};
