import { roundRect } from '../art/stageArt.js';

export default {
  id: 'vending-jam',
  title: 'Vending Jam',
  verb: 'SHAKE IT LOOSE!',
  hint: 'Mash tap fast to drop the hot coffee!',
  controlTag: 'MASH',
  durationMs: 5500,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const targetTaps = 11 + ctx.difficulty * 3;
    let taps = 0;
    let wobble = 0;
    let squash = 0;
    let canDropY = 0;
    let finished = false;

    function hit(x, y) {
      if (finished && ctx.mode !== 'coop') return;
      taps += 1;
      wobble = (taps % 2 === 0 ? 1 : -1) * 15;
      squash = 0.14;
      ctx.audio.playCrank();
      ctx.audio.playTap(0.88 + Math.min(0.68, taps * 0.035));
      ctx.fx.shake(4.5, 0.08);
      ctx.fx.burst(x, y, taps % 2 === 0 ? ctx.palette.cabYellow : ctx.palette.cream, 7);

      if (ctx.mode === 'coop') {
        ctx.reportCoopProgress(1);
      }

      if (taps >= targetTaps && !finished) {
        finished = true;
        ctx.fx.hitstop(0.06);
        ctx.audio.playCoin(1.1);
        ctx.audio.playWin();
        ctx.fx.burst(ctx.width / 2, ctx.height * 0.72, ctx.palette.mint, 24);
        ctx.fx.popup('CLUNK! GOT IT!', ctx.width / 2, ctx.height * 0.28, ctx.palette.mint, 28);
        if (ctx.mode !== 'coop') {
          ctx.complete(true, ctx.timeRemainingRatio());
        }
      }
    }

    return {
      onPointerDown(x, y) {
        hit(x, y);
      },
      onKeyDown(key) {
        if (key === ' ' || key === 'Enter') {
          hit(ctx.width / 2, ctx.height / 2);
        }
      },
      update(dt) {
        wobble *= Math.pow(0.0005, dt);
        squash *= Math.pow(0.0004, dt);
        if (finished) {
          canDropY = Math.min(1, canDropY + dt * 5.2);
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed * 0.15, 0.1);

        // Shinjuku brick alley backdrop glow behind vending machine
        const mw = Math.min(238, w * 0.56);
        const mh = Math.min(342, h * 0.76);
        const mx = (w - mw) / 2 + (w > 480 ? 22 : 0);
        const my = (h - mh) / 2 + 12;

        // Warm bright vending light spill onto wet alley pavement!
        const spill = g.createRadialGradient(mx + mw / 2, my + mh * 0.35, 20, mx + mw / 2, my + mh * 0.5, mw * 1.15);
        spill.addColorStop(0, 'rgba(245, 239, 224, 0.22)');
        spill.addColorStop(1, 'rgba(15, 22, 34, 0)');
        g.fillStyle = spill;
        g.fillRect(0, 0, w, h);

        // Riku the Red Panda standing beside machine shaking it!
        const rikuSize = w < 440 ? 52 : 70;
        const rikuX = Math.max(10, mx - rikuSize - 14);
        const rikuY = my + mh - rikuSize - 14 - Math.abs(wobble) * 0.4;
        const rikuExpr = finished ? 'hyped' : taps > 0 ? 'shocked' : 'idle';
        ctx.cast.drawInset(g, 'redpanda', rikuExpr, rikuX, rikuY, rikuSize, {
          tilt: wobble * 0.012,
          label: 'RIKU',
          badgeColor: ctx.palette.amber,
        });

        // Light puddle on wet street
        g.fillStyle = 'rgba(245, 239, 224, 0.18)';
        g.beginPath();
        g.ellipse(mx + mw / 2, my + mh + 6, mw * 0.88, 22, 0, 0, Math.PI * 2);
        g.fill();

        g.save();
        g.translate(mx + mw / 2, my + mh);
        g.rotate(((wobble * Math.PI) / 180) * 0.45);
        g.scale(1 + squash * 0.5, 1 - squash * 0.42);
        g.translate(-(mx + mw / 2), -(my + mh));

        ctx.art.drawCelRect(g, mx, my, mw, mh, 14, '#E34B42');
        g.fillStyle = 'rgba(245, 239, 224, 0.16)';
        g.fillRect(mx + 6, my + 8, 16, mh - 16);

        // Glowing glass showcase
        const gx = mx + 16;
        const gy = my + 16;
        const gw = mw - 32;
        const gh = mh * 0.48;
        ctx.art.drawCelRect(g, gx, gy, gw, gh, 8, '#EAF4F4', false);

        for (let r = 0; r < 2; r++) {
          const sy = gy + (r + 1) * (gh / 2.45);
          g.fillStyle = ctx.palette.ink;
          g.fillRect(gx + 6, sy, gw - 12, 4);
          // Authentic Japanese COLD blue / HOT red rail labels
          g.fillStyle = r === 0 ? '#3E8EC4' : '#E34B42';
          g.fillRect(gx + 8, sy + 5, gw - 16, 11);
          g.fillStyle = ctx.palette.cream;
          g.font = `800 8px sans-serif`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(r === 0 ? 'つめた〜い COLD ¥130' : 'あったか〜い HOT ¥140', gx + gw / 2, sy + 10.5);

          for (let c = 0; c < 4; c++) {
            const cx = gx + 14 + c * ((gw - 28) / 3.4);
            const isStuck = r === 1 && c === 2;
            const dropOffset = isStuck
              ? finished
                ? canDropY * 98
                : Math.min(8, (taps / targetTaps) * 8)
              : 0;
            g.save();
            g.translate(cx, sy - 27 + dropOffset);
            if (isStuck && !finished) g.rotate(0.2 + wobble * 0.022);
            g.fillStyle = isStuck ? ctx.palette.cabYellow : c % 2 === 0 ? '#3E6A7D' : '#4DD0A2';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.4;
            roundRect(g, 0, 0, 22, 24, 4);
            g.fill();
            g.stroke();
            if (isStuck) {
              g.fillStyle = ctx.palette.meterRed;
              g.fillRect(3, 7, 16, 6);
            }
            g.restore();
          }
        }

        // Shake Meter Bar
        const py = gy + gh + 16;
        ctx.art.drawCelRect(g, gx, py, gw, 32, 8, '#141E2E', false);
        const ratio = Math.min(1, taps / targetTaps);
        g.fillStyle = ratio >= 1 ? ctx.palette.mint : ctx.palette.cabYellow;
        roundRect(g, gx + 4, py + 4, (gw - 8) * ratio, 24, 5);
        g.fill();
        ctx.art.drawCelText(
          g,
          ctx.mode === 'coop' ? `${taps} SHAKES!` : `${Math.min(taps, targetTaps)} / ${targetTaps}`,
          mx + mw / 2,
          py + 17,
          15,
          ctx.palette.cream
        );

        // Dispenser slot + coin glow
        const dy = my + mh - 56;
        ctx.art.drawCelRect(g, gx, dy, gw, 38, 8, '#12151C', false);
        if (finished && canDropY > 0.65) {
          const bounce = Math.abs(Math.sin(ctx.elapsed * 12)) * 4;
          g.fillStyle = ctx.palette.cabYellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          roundRect(g, mx + mw / 2 - 14, dy + 8 - bounce, 28, 22, 4);
          g.fill();
          g.stroke();
        }

        g.restore();

        // Draw Riku's speech bubble on top layer so it never clips behind machine
        if (w > 460) {
          ctx.cast.drawSpeech(
            g,
            finished ? 'GOT IT!!' : taps > 4 ? 'ALMOST!!' : 'STUCK?!',
            rikuX + rikuSize / 2,
            rikuY - 24,
            { tailSide: 'center', maxWidth: 108 }
          );
        }

        ctx.art.drawCelText(g, 'MASH TAP FAST!', w / 2, 22, 20, ctx.palette.cabYellow);
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(taps >= targetTaps, 0);
        }
      },
      destroy() {},
    };
  },
};
