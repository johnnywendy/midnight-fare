import { PALETTE } from './palette.js';

/**
 * Juicy comic FX toolkit v3: cel particles, confetti ribbons, touch ripples,
 * live drag/swipe trails, hold-ring feedback, edge-glow borders, hitstop,
 * spring popups, and screen shake.
 */
export class StageFX {
  constructor() {
    this.particles = [];
    this.ripples = [];
    this.trail = [];
    this.popups = [];
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.flashColor = null;
    this.flashAlpha = 0;
    this.edgeColor = null;
    this.edgeAlpha = 0;
    this.hitstopTime = 0;
    this.speedlineAlpha = 0;
  }

  addTrailPoint(x, y) {
    this.trail.push({ x, y, life: 0.18, maxLife: 0.18 });
    if (this.trail.length > 20) this.trail.shift();
  }

  edgeGlow(color = PALETTE.mint, alpha = 0.72) {
    this.edgeColor = color;
    this.edgeAlpha = alpha;
  }

  burst(x, y, color = PALETTE.cabYellow, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 90 + Math.random() * 235;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
        color,
        life: 0.44 + Math.random() * 0.28,
        maxLife: 0.72,
      });
    }
  }

  celebrate(w, h) {
    const colors = [PALETTE.cabYellow, PALETTE.mint, PALETTE.cream, PALETTE.amber, PALETTE.meterRed];
    for (let i = 0; i < 32; i++) {
      this.particles.push({
        x: w * (0.12 + Math.random() * 0.76),
        y: h * (0.24 + Math.random() * 0.25),
        vx: (Math.random() - 0.5) * 340,
        vy: -140 - Math.random() * 230,
        size: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 14,
        color: colors[i % colors.length],
        life: 0.8 + Math.random() * 0.45,
        maxLife: 1.25,
      });
    }
    this.speedlineAlpha = 0.3;
    this.flash(PALETTE.mint, 0.22);
    this.edgeGlow(PALETTE.mint, 0.85);
  }

  ripple(x, y, color = PALETTE.cabYellow) {
    this.ripples.push({
      x,
      y,
      r: 8,
      maxR: 50,
      color,
      life: 0.28,
      maxLife: 0.28,
    });
  }

  popup(text, x, y, color = PALETTE.cabYellow, size = 26) {
    this.popups.push({
      text,
      x,
      y,
      color,
      size,
      life: 0.76,
      maxLife: 0.76,
    });
  }

  shake(mag = 8, duration = 0.22) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  hitstop(duration = 0.055) {
    this.hitstopTime = Math.max(this.hitstopTime, duration);
  }

  flash(color = PALETTE.cream, alpha = 0.32) {
    this.flashColor = color;
    this.flashAlpha = alpha;
  }

  consumeHitstop(dt) {
    if (this.hitstopTime > 0) {
      this.hitstopTime = Math.max(0, this.hitstopTime - dt);
      return true;
    }
    return false;
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMag = 0;
    }
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.1);
    if (this.edgeAlpha > 0) this.edgeAlpha = Math.max(0, this.edgeAlpha - dt * 1.15);
    if (this.speedlineAlpha > 0) this.speedlineAlpha = Math.max(0, this.speedlineAlpha - dt * 0.6);

    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.life -= dt;
      if (rp.life <= 0) {
        this.ripples.splice(i, 1);
        continue;
      }
      const prog = 1 - rp.life / rp.maxLife;
      rp.r = 8 + prog * (rp.maxR - 8);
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
      p.vy += 420 * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y -= 62 * dt;
    }
  }

  applyShake(g) {
    if (this.shakeTime <= 0) return;
    const dx = (Math.random() - 0.5) * 2 * this.shakeMag;
    const dy = (Math.random() - 0.5) * 2 * this.shakeMag;
    g.translate(dx, dy);
  }

  render(g, w, h) {
    // Celebratory speedlines
    if (this.speedlineAlpha > 0.01) {
      g.save();
      g.strokeStyle = PALETTE.cabYellow;
      g.globalAlpha = this.speedlineAlpha;
      g.lineWidth = 3;
      const cx = w / 2;
      const cy = h / 2;
      const rIn = Math.min(w, h) * 0.36;
      const rOut = Math.hypot(w, h) * 0.6;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        g.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        g.stroke();
      }
      g.restore();
    }

    // Glowing tactile pointer drag/swipe trail
    if (this.trail.length > 1) {
      g.save();
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        const ratio = Math.max(0, b.life / b.maxLife);
        g.globalAlpha = ratio * 0.52;
        g.strokeStyle = PALETTE.cabYellow;
        g.lineWidth = 2 + ratio * 7;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
      }
      g.restore();
    }

    // Touch ripples
    for (const rp of this.ripples) {
      const ratio = Math.max(0, rp.life / rp.maxLife);
      g.save();
      g.globalAlpha = ratio * 0.85;
      g.strokeStyle = rp.color;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // Cel particles
    for (const p of this.particles) {
      const ratio = Math.max(0, p.life / p.maxLife);
      g.save();
      g.globalAlpha = Math.min(1, ratio * 1.4);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = 2;
      const s = p.size * (0.45 + ratio * 0.55);
      g.fillRect(-s / 2, -s / 2, s, s * 0.72);
      g.strokeRect(-s / 2, -s / 2, s, s * 0.72);
      g.restore();
    }

    // Spring comic popups
    for (const pop of this.popups) {
      const ratio = Math.max(0, pop.life / pop.maxLife);
      const age = 1 - ratio;
      const popScale =
        age < 0.14
          ? 0.6 + (age / 0.14) * 0.55
          : age < 0.25
            ? 1.15 - ((age - 0.14) / 0.11) * 0.15
            : 1;
      g.save();
      g.globalAlpha = Math.min(1, ratio * 1.8);
      g.translate(pop.x, pop.y);
      g.scale(popScale, popScale);
      g.font = `800 ${pop.size}px 'Space Grotesk', system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 5.5;
      g.lineJoin = 'round';
      g.strokeStyle = PALETTE.ink;
      g.strokeText(pop.text, 0, 0);
      g.fillStyle = pop.color;
      g.fillText(pop.text, 0, 0);
      g.restore();
    }

    // Screen-edge tactile border pulse (mint on clear / red on miss)
    if (this.edgeAlpha > 0.01 && this.edgeColor) {
      g.save();
      g.globalAlpha = this.edgeAlpha;
      g.strokeStyle = this.edgeColor;
      g.lineWidth = 14;
      g.strokeRect(4, 4, w - 8, h - 8);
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
