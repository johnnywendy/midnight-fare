import { PALETTE } from './palette.js';

/**
 * Lightweight comic particles, stamp popups, and screen shake for Canvas micro-games.
 */
export class StageFX {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.flashColor = null;
    this.flashAlpha = 0;
  }

  burst(x, y, color = PALETTE.cabYellow, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 80 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 5 + Math.random() * 6,
        color,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  popup(text, x, y, color = PALETTE.cabYellow, size = 26) {
    this.popups.push({
      text,
      x,
      y,
      color,
      size,
      life: 0.72,
      maxLife: 0.72,
    });
  }

  shake(mag = 8, duration = 0.22) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  flash(color = PALETTE.cream, alpha = 0.35) {
    this.flashColor = color;
    this.flashAlpha = alpha;
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMag = 0;
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 380 * dt;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y -= 55 * dt;
    }
  }

  applyShake(g) {
    if (this.shakeTime <= 0) return;
    const dx = (Math.random() - 0.5) * 2 * this.shakeMag;
    const dy = (Math.random() - 0.5) * 2 * this.shakeMag;
    g.translate(dx, dy);
  }

  render(g, w, h) {
    for (const p of this.particles) {
      const ratio = Math.max(0, p.life / p.maxLife);
      g.save();
      g.globalAlpha = ratio;
      g.fillStyle = p.color;
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = 2;
      const s = p.size * (0.4 + ratio * 0.6);
      g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      g.strokeRect(p.x - s / 2, p.y - s / 2, s, s);
      g.restore();
    }

    for (const pop of this.popups) {
      const ratio = Math.max(0, pop.life / pop.maxLife);
      g.save();
      g.globalAlpha = Math.min(1, ratio * 1.6);
      g.font = `800 ${pop.size}px 'Space Grotesk', system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.strokeStyle = PALETTE.ink;
      g.strokeText(pop.text, pop.x, pop.y);
      g.fillStyle = pop.color;
      g.fillText(pop.text, pop.x, pop.y);
      g.restore();
    }

    if (this.flashAlpha > 0 && this.flashColor) {
      g.save();
      g.globalAlpha = this.flashAlpha;
      g.fillStyle = this.flashColor;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
  }
}
