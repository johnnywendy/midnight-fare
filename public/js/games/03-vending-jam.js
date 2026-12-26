import { roundRect } from '../art/stageArt.js';

export default {
  id: 'vending-jam',
  title: 'Vending Jam',
  verb: 'SHAKE IT LOOSE!',
  hint: 'Mash tap fast to drop the hot coffee!',
  controlTag: 'MASH',
  durationMs: 5600,
  modes: ['vs', 'coop'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const targetTaps = 11 + ctx.difficulty * 3;
    let taps = 0;
    let wobble = 0;
    let canDropY = 0;
    let finished = false;

    function hit(x, y) {
      if (finished && ctx.mode !== 'coop') return;
      taps += 1;
      wobble = (taps % 2 === 0 ? 1 : -1) * 14;
      ctx.audio.playTap(0.9 + Math.min(0.6, taps * 0.03));
      ctx.fx.shake(4, 0.08);
      ctx.fx.burst(x, y, ctx.palette.cabYellow, 6);

      if (ctx.mode === 'coop') {
        ctx.reportCoopProgress(1);
      }

      if (taps >= targetTaps && !finished) {
        finished = true;
        ctx.audio.playWin();
        ctx.fx.burst(ctx.width / 2, ctx.height * 0.72, ctx.palette.mint, 22);
        ctx.fx.popup('CLUNK! GOT IT!', ctx.width / 2, ctx.height * 0.3, ctx.palette.mint, 28);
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
        wobble *= Math.pow(0.0008, dt);
        if (finished) {
          canDropY = Math.min(1, canDropY + dt * 4.5);
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed * 0.15, 0.1);

        const mw = Math.min(240, w * 0.58);
        const mh = Math.min(340, h * 0.74);
        const mx = (w - mw) / 2;
        const my = (h - mh) / 2 + 8;

        // Warm puddle glow underneath vending machine
        g.fillStyle = 'rgba(245, 239, 224, 0.14)';
        g.beginPath();
        g.ellipse(w / 2, my + mh + 6, mw * 0.85, 20, 0, 0, Math.PI * 2);
        g.fill();

        g.save();
        g.translate(w / 2, my + mh);
        g.rotate((wobble * Math.PI) / 180 * 0.45);
        g.translate(-w / 2, -(my + mh));

        // Machine body (Tokyo retro cream & crimson)
        ctx.art.drawCelRect(g, mx, my, mw, mh, 14, '#E34B42');
        // Cel highlight left
        g.fillStyle = 'rgba(245, 239, 224, 0.15)';
        g.fillRect(mx + 6, my + 8, 16, mh - 16);

        // Glowing glass showcase
        const gx = mx + 16;
        const gy = my + 18;
        const gw = mw - 32;
        const gh = mh * 0.48;
        ctx.art.drawCelRect(g, gx, gy, gw, gh, 8, '#EAF4F4', false);

        // Shelves & cans
        const rows = 2;
        for (let r = 0; r < rows; r++) {
          const sy = gy + (r + 1) * (gh / (rows + 0.5));
          g.fillStyle = ctx.palette.ink;
          g.fillRect(gx + 6, sy, gw - 12, 4);
          for (let c = 0; c < 4; c++) {
            const cx = gx + 14 + c * ((gw - 28) / 3.4);
            const isStuck = r === 1 && c === 2;
            const dropOffset = isStuck ? (finished ? canDropY * 95 : Math.min(18, (taps / targetTaps) * 18)) : 0;
            g.save();
            g.translate(cx, sy - 24 + dropOffset);
            if (isStuck && !finished) g.rotate(0.24 + wobble * 0.02);
            g.fillStyle = isStuck ? ctx.palette.cabYellow : c % 2 === 0 ? '#3E6A7D' : '#4DD0A2';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.4;
            roundRect(g, 0, 0, 22, 26, 4);
            g.fill();
            g.stroke();
            g.restore();
          }
        }

        // Control panel & meter bar
        const py = gy + gh + 14;
        ctx.art.drawCelRect(g, gx, py, gw, 32, 8, '#141E2E', false);
        const ratio = Math.min(1, taps / targetTaps);
        g.fillStyle = ratio >= 1 ? ctx.palette.mint : ctx.palette.cabYellow;
        roundRect(g, gx + 4, py + 4, (gw - 8) * ratio, 24, 5);
        g.fill();
        ctx.art.drawCelText(
          g,
          ctx.mode === 'coop' ? `${taps} SHAKES!` : `${Math.min(taps, targetTaps)} / ${targetTaps}`,
          w / 2,
          py + 17,
          15,
          ctx.palette.cream
        );

        // Dispenser slot
        const dy = my + mh - 56;
        ctx.art.drawCelRect(g, gx, dy, gw, 38, 8, '#12151C', false);
        if (finished && canDropY > 0.7) {
          g.fillStyle = ctx.palette.cabYellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          roundRect(g, w / 2 - 14, dy + 8, 28, 22, 4);
          g.fill();
          g.stroke();
        }

        g.restore();

        ctx.art.drawCelText(g, 'TAP FAST!', w / 2, 26, 22, ctx.palette.cabYellow);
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
