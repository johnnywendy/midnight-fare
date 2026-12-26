import { clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'capsule-gacha',
  title: 'Gacha Crank',
  verb: 'CRANK THE GACHA!',
  hint: 'Spin the chrome dial clockwise (or swipe around it)!',
  controlTag: 'SWIPE',
  durationMs: 5800,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const targetTurns = ctx.difficulty === 1 ? 2.0 : ctx.difficulty === 2 ? 2.6 : 3.2;
    let totalRadians = 0;
    let dialAngle = 0;
    let dragging = false;
    let lastAngle = null;
    let finished = false;
    let capsuleDrop = 0;
    let crankTickBucket = 0;
    let coopBucket = 0;

    function getDialCenter() {
      return { x: ctx.width * 0.5, y: ctx.height * 0.63 };
    }

    function addSpin(radDelta) {
      if (finished && ctx.mode !== 'coop') return;
      const clamped = clamp(Math.abs(radDelta), 0, 0.65);
      totalRadians += clamped;
      dialAngle += clamped;
      crankTickBucket += clamped;
      if (crankTickBucket >= 0.45) {
        crankTickBucket = 0;
        ctx.audio.playCrank();
        const c = getDialCenter();
        ctx.fx.burst(c.x, c.y, ctx.palette.cabYellow, 4);
      }

      if (ctx.mode === 'coop') {
        coopBucket += (clamped / (Math.PI * 2 * targetTurns)) * 100;
        if (coopBucket >= 8) {
          ctx.reportCoopProgress(Math.round(coopBucket));
          coopBucket = 0;
        }
      }

      if (totalRadians >= Math.PI * 2 * targetTurns && !finished) {
        finished = true;
        if (ctx.mode === 'coop' && coopBucket > 0) {
          ctx.reportCoopProgress(Math.round(coopBucket));
          coopBucket = 0;
        }
        ctx.fx.hitstop(0.06);
        ctx.audio.playCoin(1.25);
        ctx.audio.playWin();
        ctx.fx.burst(ctx.width * 0.5, ctx.height * 0.84, ctx.palette.cabYellow, 26);
        ctx.fx.popup('RARE GOLDEN DODO!!', ctx.width * 0.5, ctx.height * 0.28, ctx.palette.cabYellow, 28);
        if (ctx.mode !== 'coop') {
          ctx.complete(true, ctx.timeRemainingRatio());
        } else {
          // Keep cranking extra capsules in Co-op!
          totalRadians = 0;
          finished = false;
        }
      }
    }

    return {
      onPointerDown(x, y) {
        dragging = true;
        const c = getDialCenter();
        lastAngle = Math.atan2(y - c.y, x - c.x);
      },
      onPointerMove(x, y, isDown) {
        if (!dragging && !isDown) return;
        const c = getDialCenter();
        const ang = Math.atan2(y - c.y, x - c.x);
        if (lastAngle !== null) {
          let diff = ang - lastAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) > 0.03) {
            addSpin(diff);
            lastAngle = ang;
          }
        } else {
          lastAngle = ang;
        }
      },
      onPointerUp() {
        dragging = false;
        lastAngle = null;
      },
      onKeyDown(key) {
        if ([' ', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(key)) {
          addSpin(0.62);
        }
      },
      update(dt) {
        if (finished) {
          capsuleDrop = Math.min(1, capsuleDrop + dt * 4.5);
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed * 0.12, 0.1);

        const mw = Math.min(270, w * 0.66);
        const mh = Math.min(350, h * 0.82);
        const mx = (w - mw) / 2;
        const my = (h - mh) / 2 + 10;

        // Classic Tokyo Gachapon Machine Body (cream & crimson)
        ctx.art.drawCelRect(g, mx, my, mw, mh, 18, ctx.palette.cream);
        // Crimson lower panel
        ctx.art.drawCelRect(g, mx + 6, my + mh * 0.44, mw - 12, mh * 0.54, 12, ctx.palette.meterRed, false);

        // Upper clear globe window with colorful capsules!
        const gx = mx + 16;
        const gy = my + 16;
        const gw = mw - 32;
        const gh = mh * 0.36;
        ctx.art.drawCelRect(g, gx, gy, gw, gh, 12, '#DDEEF2', false);

        const caps = [
          [0.2, 0.68, ctx.palette.mint],
          [0.44, 0.72, ctx.palette.cabYellow],
          [0.7, 0.66, ctx.palette.meterRed],
          [0.32, 0.42, '#4FD1F0'],
          [0.58, 0.44, ctx.palette.cabYellow],
          [0.82, 0.56, ctx.palette.amber],
        ];
        for (const [cx, cy, col] of caps) {
          const x = gx + cx * gw;
          const y = gy + cy * gh + Math.sin(dialAngle * 2 + cx * 8) * 3;
          g.fillStyle = col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(x, y, 16, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.cream;
          g.beginPath();
          g.arc(x, y, 16, 0, Math.PI);
          g.fill();
          g.stroke();
        }

        // Chunky Spinning Chrome Crank Handle
        const c = getDialCenter();
        const r = Math.min(54, mw * 0.22);

        // Circular spin arrow hint
        g.save();
        g.strokeStyle = ctx.palette.cabYellow;
        g.lineWidth = 4;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.arc(c.x, c.y, r + 16, ctx.elapsed * 2, ctx.elapsed * 2 + Math.PI * 1.4);
        g.stroke();
        g.restore();

        // Dial base
        g.fillStyle = '#E5ECF2';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(c.x, c.y, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Rotating crank grip bar
        g.save();
        g.translate(c.x, c.y);
        g.rotate(dialAngle);
        ctx.art.drawCelRect(g, -r + 6, -12, (r - 6) * 2, 24, 10, ctx.palette.cabYellow, false);
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.arc(r - 18, 0, 5, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Dispenser tray + popping golden capsule
        const ty = my + mh - 48;
        ctx.art.drawCelRect(g, mx + mw * 0.28, ty, mw * 0.44, 34, 8, '#12151C', false);
        if (finished) {
          g.fillStyle = ctx.palette.cabYellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(w / 2, ty + 16 + (1 - capsuleDrop) * -14, 15, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        const pct = Math.min(100, Math.round((totalRadians / (Math.PI * 2 * targetTurns)) * 100));
        ctx.art.drawCelText(g, `SPIN DIAL ${pct}%`, w / 2, 24, 19, ctx.palette.cabYellow);
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(totalRadians >= Math.PI * 2 * targetTurns * 0.92, 0);
        }
      },
      destroy() {},
    };
  },
};
