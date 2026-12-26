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
      const shiftX = ctx.width > 480 ? 22 : 0;
      return { x: ctx.width * 0.5 + shiftX, y: ctx.height * 0.63 };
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
        ctx.fx.burst(getDialCenter().x, ctx.height * 0.84, ctx.palette.cabYellow, 26);
        ctx.fx.popup('RARE GOLDEN DODO!!', ctx.width * 0.5, ctx.height * 0.28, ctx.palette.cabYellow, 28);
        if (ctx.mode !== 'coop') {
          ctx.complete(true, ctx.timeRemainingRatio());
        } else {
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

        const c = getDialCenter();
        const mw = Math.min(266, w * 0.62);
        const mh = Math.min(350, h * 0.82);
        const mx = c.x - mw / 2;
        const my = (h - mh) / 2 + 12;

        // Hana cheering beside the Akihabara Gachapon machine!
        const hanaSize = w < 440 ? 50 : 70;
        const hanaX = Math.max(10, mx - hanaSize - 14);
        const hanaY = my + mh - hanaSize - 16;
        const hanaExpr = finished ? 'hyped' : totalRadians > 1 ? 'happy' : 'idle';
        ctx.cast.drawInset(g, 'alpaca', hanaExpr, hanaX, hanaY, hanaSize, {
          tilt: -0.05,
          label: 'HANA',
          badgeColor: ctx.palette.mint,
        });

        // Gachapon Machine Body (cream & crimson)
        ctx.art.drawCelRect(g, mx, my, mw, mh, 18, ctx.palette.cream);
        ctx.art.drawCelRect(g, mx + 6, my + mh * 0.44, mw - 12, mh * 0.54, 12, ctx.palette.meterRed, false);

        // Upper clear globe window with colorful capsules + diagonal glass glare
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
        // Glass shine slash
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(gx + 14, gy + 30);
        g.lineTo(gx + 34, gy + 10);
        g.stroke();

        // ¥300 Akihabara price badge
        ctx.art.drawCelRect(g, mx + mw - 64, my + mh * 0.46, 52, 22, 6, ctx.palette.cabYellow, false);
        g.fillStyle = ctx.palette.ink;
        g.font = `800 11px 'JetBrains Mono', monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('¥300', mx + mw - 38, my + mh * 0.46 + 11);

        // Spinning Chrome Crank Handle
        const r = Math.min(54, mw * 0.22);
        g.save();
        g.strokeStyle = ctx.palette.cabYellow;
        g.lineWidth = 4;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.arc(c.x, c.y, r + 16, ctx.elapsed * 2, ctx.elapsed * 2 + Math.PI * 1.4);
        g.stroke();
        g.restore();

        g.fillStyle = '#E5ECF2';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(c.x, c.y, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();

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
          g.arc(c.x, ty + 16 + (1 - capsuleDrop) * -14, 15, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        if (w > 460) {
          ctx.cast.drawSpeech(
            g,
            finished ? 'GOLDEN!!' : 'Spin it!',
            hanaX + hanaSize / 2,
            hanaY - 24,
            { tailSide: 'center', maxWidth: 100 }
          );
        }

        const pct = Math.min(100, Math.round((totalRadians / (Math.PI * 2 * targetTurns)) * 100));
        ctx.art.drawCelText(g, `SPIN DIAL ${pct}%`, w / 2, 22, 19, ctx.palette.cabYellow);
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
