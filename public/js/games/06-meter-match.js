import { seededRandom } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'meter-match',
  title: 'Exact Fare',
  verb: 'LOCK THE METER!',
  hint: 'Tap when the glowing needle enters GOLD',
  controlTag: 'TAP',
  durationMs: 5800,
  modes: ['vs', 'coop'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const zoneSize = ctx.difficulty === 1 ? 0.24 : ctx.difficulty === 2 ? 0.18 : 0.14;
    const zoneStart = 0.2 + rng() * (0.6 - zoneSize);
    const zoneEnd = zoneStart + zoneSize;
    const sweepSpeed = 1.05 + ctx.difficulty * 0.28;

    let phase = rng() * Math.PI;
    let needle = 0.5;
    let locked = false;
    let passed = false;

    function lock() {
      if (locked) return;
      locked = true;
      passed = needle >= zoneStart && needle <= zoneEnd;
      const cx = ctx.width / 2;
      const cy = ctx.height * 0.5;
      if (passed) {
        ctx.audio.playWin();
        ctx.fx.burst(cx, cy, ctx.palette.cabYellow, 20);
        ctx.fx.popup('EXACT FARE!', cx, cy - 42, ctx.palette.mint, 30);
      } else {
        ctx.audio.playFail();
        ctx.fx.shake(9, 0.25);
        ctx.fx.popup('MISSED!', cx, cy - 42, ctx.palette.meterRed, 28);
      }
      ctx.complete(passed, passed ? ctx.timeRemainingRatio() : 0);
    }

    return {
      onPointerDown() {
        lock();
      },
      onKeyDown(key) {
        if (key === ' ' || key === 'Enter') lock();
      },
      update(dt) {
        if (locked) return;
        phase += dt * sweepSpeed * Math.PI;
        needle = 0.5 + 0.48 * Math.sin(phase);
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Cab dashboard interior backdrop
        g.fillStyle = '#141B26';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#1C2636';
        g.fillRect(0, 0, w, h * 0.24);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(0, h * 0.24);
        g.lineTo(w, h * 0.24);
        g.stroke();

        // Retro Taxi Meter Housing
        const mw = Math.min(460, w - 32);
        const mh = Math.min(250, h * 0.62);
        const mx = (w - mw) / 2;
        const my = (h - mh) / 2 + 12;

        ctx.art.drawCelRect(g, mx, my, mw, mh, 18, '#232F3F');

        // Crimson LED readout screen
        const sx = mx + 20;
        const sy = my + 20;
        const sw = mw - 40;
        const sh = 66;
        ctx.art.drawCelRect(g, sx, sy, sw, sh, 10, '#0B0E13', false);

        const displayedYen = 420 + Math.round(needle * 180) * 10;
        const targetYen = 420 + Math.round(((zoneStart + zoneEnd) / 2) * 180) * 10;
        g.save();
        g.font = `800 ${Math.min(34, sw * 0.095)}px 'JetBrains Mono', monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = locked
          ? passed
            ? ctx.palette.mint
            : ctx.palette.meterRed
          : ctx.palette.meterRed;
        g.fillText(`¥${displayedYen}`, w / 2, sy + sh / 2);
        g.restore();

        // Meter Gauge Track
        const tx = sx;
        const ty = sy + sh + 34;
        const tw = sw;
        const th = 38;
        ctx.art.drawCelRect(g, tx, ty, tw, th, 10, '#0F1622', false);

        // Golden exact fare target slice
        const zx = tx + zoneStart * tw;
        const zw = (zoneEnd - zoneStart) * tw;
        g.fillStyle = locked
          ? passed
            ? ctx.palette.mint
            : ctx.palette.meterRed
          : ctx.palette.cabYellow;
        roundRect(g, zx, ty + 3, zw, th - 6, 6);
        g.fill();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.stroke();

        // Sweeping Pointer Needle
        const nx = tx + needle * tw;
        g.fillStyle = ctx.palette.cream;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        roundRect(g, nx - 7, ty - 10, 14, th + 20, 5);
        g.fill();
        g.stroke();

        ctx.art.drawCelText(g, `TARGET ~¥${targetYen}`, w / 2, ty + th + 28, 16, ctx.palette.cabYellow);
        if (!locked) {
          ctx.art.drawCelText(g, 'TAP TO LOCK!', w / 2, my - 18, 20, ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!locked) {
          locked = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
