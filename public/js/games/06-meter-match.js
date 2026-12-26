import { seededRandom } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'meter-match',
  title: 'Exact Fare',
  verb: 'LOCK THE METER!',
  hint: 'Tap when the glowing needle enters GOLD',
  controlTag: 'TAP',
  durationMs: 5600,
  modes: ['vs', 'coop', 'survival', 'endless'],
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
    let leverAnim = 0;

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
        if (locked) {
          leverAnim = Math.min(1, leverAnim + dt * 7);
          return;
        }
        phase += dt * sweepSpeed * Math.PI;
        needle = 0.5 + 0.48 * Math.sin(phase);
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Warm late-night taxi cab interior backdrop
        g.fillStyle = '#131A24';
        g.fillRect(0, 0, w, h);
        // Windshield night sky strip at top with drifting streetlights
        g.fillStyle = '#1C2A3C';
        g.fillRect(0, 0, w, h * 0.22);
        for (let i = 0; i < 6; i++) {
          const lx = ((i * 150 + ctx.elapsed * 90) % (w + 60)) - 30;
          g.fillStyle = i % 2 === 0 ? 'rgba(242, 184, 75, 0.35)' : 'rgba(227, 75, 66, 0.28)';
          g.beginPath();
          g.arc(lx, h * 0.11, 10, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(0, h * 0.22);
        g.lineTo(w, h * 0.22);
        g.stroke();

        // Goro (driver) & Sora (passenger) live reaction cameos flanking the top bar!
        const inset = w < 440 ? 48 : 60;
        const goroExpr = locked ? (passed ? 'hyped' : 'shocked') : 'idle';
        const soraExpr = locked ? (passed ? 'cool' : 'shocked') : 'idle';
        ctx.cast.drawInset(g, 'walrus', goroExpr, 12, 10, inset, { tilt: -0.05, label: 'GORO' });
        ctx.cast.drawInset(g, 'crane', soraExpr, w - inset - 12, 10, inset, {
          tilt: 0.05,
          label: 'SORA',
          badgeColor: ctx.palette.mint,
        });

        // Glowing analog cab status lamp ("HIRED" / "PAID")
        const lampFill = locked ? (passed ? ctx.palette.mint : ctx.palette.meterRed) : ctx.palette.meterRed;
        ctx.art.drawCelRect(g, w / 2 - 64, 14, 128, 30, 8, lampFill);
        ctx.art.drawCelText(g, locked ? (passed ? 'PAID!' : 'OVER!') : '賃走 HIRED', w / 2, 29, 14, locked && passed ? ctx.palette.ink : ctx.palette.cream);

        // Retro Taxi Meter Housing + Mechanical Flag Lever on right side
        const mw = Math.min(430, w - 58);
        const mh = Math.min(244, h * 0.6);
        const mx = (w - mw) / 2 - 8;
        const my = (h - mh) / 2 + 20;

        // Mechanical lever arm snapping down on lock!
        g.save();
        g.translate(mx + mw, my + mh * 0.45);
        g.rotate(-0.6 + leverAnim * 1.1);
        g.fillStyle = '#9BAAB8';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        roundRect(g, -4, -52, 10, 56, 4);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.meterRed;
        g.beginPath();
        g.arc(1, -54, 12, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        ctx.art.drawCelRect(g, mx, my, mw, mh, 18, '#232F3F');
        // Wood-grain dashboard accent strip
        g.fillStyle = '#6B462C';
        g.fillRect(mx + 12, my + mh - 14, mw - 24, 6);

        // Crimson LED readout screen
        const sx = mx + 20;
        const sy = my + 18;
        const sw = mw - 40;
        const sh = 64;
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
        g.fillText(`¥${displayedYen}`, mx + mw / 2, sy + sh / 2);
        g.restore();

        // Meter Gauge Track
        const tx = sx;
        const ty = sy + sh + 32;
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

        // Bullseye center notch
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

        ctx.art.drawCelText(g, `TARGET ~¥${targetYen}`, mx + mw / 2, ty + th + 28, 16, ctx.palette.cabYellow);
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
