import { seededRandom } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'meter-match',
  title: 'Exact Fare',
  verb: 'LOCK THE METER!',
  hint: 'Tap when the glowing needle enters GOLD',
  controlTag: 'TAP',
  durationMs: 5600,
  modes: ['vs', 'coop', 'survival'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const zoneSize = ctx.difficulty === 1 ? 0.24 : ctx.difficulty === 2 ? 0.18 : 0.14;
    const zoneStart = 0.2 + rng() * (0.6 - zoneSize);
    const zoneEnd = zoneStart + zoneSize;
    const zoneMid = (zoneStart + zoneEnd) / 2;
    const sweepSpeed = 1.05 + ctx.difficulty * 0.28;

    let phase = rng() * Math.PI;
    let needle = 0.5;
    let locked = false;
    let passed = false;

    function lock() {
      if (locked) return;
      locked = true;
      passed = needle >= zoneStart && needle <= zoneEnd;
      const bullseye = Math.abs(needle - zoneMid) <= zoneSize * 0.22;
      const cx = ctx.width / 2;
      const cy = ctx.height * 0.5;
      ctx.fx.hitstop(0.055);
      if (passed) {
        ctx.audio.playCoin(bullseye ? 1.25 : 1);
        ctx.audio.playWin();
        ctx.fx.burst(cx, cy, bullseye ? ctx.palette.cabYellow : ctx.palette.mint, 22);
        ctx.fx.popup(
          bullseye ? 'BULLSEYE FARE!!' : 'EXACT FARE!',
          cx,
          cy - 44,
          bullseye ? ctx.palette.cabYellow : ctx.palette.mint,
          30
        );
      } else {
        ctx.audio.playFail();
        ctx.fx.shake(10, 0.25);
        ctx.fx.popup('MISSED!', cx, cy - 44, ctx.palette.meterRed, 28);
      }
      ctx.complete(passed, passed ? Math.min(1, ctx.timeRemainingRatio() + (bullseye ? 0.16 : 0)) : 0);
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

        g.fillStyle = '#141B26';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#1C2636';
        g.fillRect(0, 0, w, h * 0.22);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(0, h * 0.22);
        g.lineTo(w, h * 0.22);
        g.stroke();

        // Glowing analog cab status lamp ("HIRED" / "PAID")
        const lampFill = locked ? (passed ? ctx.palette.mint : ctx.palette.meterRed) : ctx.palette.meterRed;
        ctx.art.drawCelRect(g, w / 2 - 64, 14, 128, 30, 8, lampFill);
        ctx.art.drawCelText(g, locked ? (passed ? 'PAID!' : 'OVER!') : 'HIRED', w / 2, 29, 15, ctx.palette.ink);

        // Retro Taxi Meter Housing
        const mw = Math.min(460, w - 32);
        const mh = Math.min(250, h * 0.62);
        const mx = (w - mw) / 2;
        const my = (h - mh) / 2 + 16;

        ctx.art.drawCelRect(g, mx, my, mw, mh, 18, '#232F3F');

        // Crimson LED readout screen
        const sx = mx + 20;
        const sy = my + 20;
        const sw = mw - 40;
        const sh = 66;
        ctx.art.drawCelRect(g, sx, sy, sw, sh, 10, '#0B0E13', false);

        const displayedYen = 420 + Math.round(needle * 180) * 10;
        const targetYen = 420 + Math.round(zoneMid * 180) * 10;
        const inZoneNow = needle >= zoneStart && needle <= zoneEnd;
        g.save();
        g.font = `800 ${Math.min(34, sw * 0.095)}px 'JetBrains Mono', monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = locked
          ? passed
            ? ctx.palette.mint
            : ctx.palette.meterRed
          : inZoneNow
            ? ctx.palette.cabYellow
            : ctx.palette.meterRed;
        g.fillText(`¥${displayedYen}`, w / 2, sy + sh / 2);
        g.restore();

        // Meter Gauge Track
        const tx = sx;
        const ty = sy + sh + 34;
        const tw = sw;
        const th = 40;
        ctx.art.drawCelRect(g, tx, ty, tw, th, 10, '#0F1622', false);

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

        // Center bullseye notch
        g.fillStyle = ctx.palette.cream;
        g.fillRect(tx + zoneMid * tw - 2, ty + 5, 4, th - 10);

        // Sweeping Pointer Needle
        const nx = tx + needle * tw;
        g.fillStyle = inZoneNow && !locked ? ctx.palette.mint : ctx.palette.cream;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        roundRect(g, nx - 7, ty - 10, 14, th + 20, 5);
        g.fill();
        g.stroke();

        ctx.art.drawCelText(g, `TARGET ~¥${targetYen}`, w / 2, ty + th + 28, 16, ctx.palette.cabYellow);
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
