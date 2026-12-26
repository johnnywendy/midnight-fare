import { clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'cab-sprint',
  title: 'Flag The Cab',
  verb: 'RUN! LEFT-RIGHT!',
  hint: 'Alternate LEFT & RIGHT taps to catch the cab!',
  controlTag: 'MASH',
  durationMs: 6000,
  modes: ['vs', 'coop', 'survival'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const goalSteps = 12 + ctx.difficulty * 3;
    let steps = 0;
    let nextSide = 'left'; // 'left' | 'right'
    let runnerXRatio = 0.14;
    let cabXRatio = 0.72;
    let strideAnim = 0;
    let finished = false;

    function tapSide(side, x, y) {
      if (finished && ctx.mode !== 'coop') return;
      if (side === nextSide) {
        steps += 1;
        nextSide = side === 'left' ? 'right' : 'left';
        strideAnim = 1;
        ctx.audio.playTap(side === 'left' ? 0.92 : 1.12);
        ctx.fx.burst(x, y, ctx.palette.cabYellow, 5);
        ctx.fx.burst(runnerXRatio * ctx.width, ctx.height * 0.67, ctx.palette.periwinkle, 5);
        if (ctx.mode === 'coop') {
          ctx.reportCoopProgress(1);
        }
        if (steps >= goalSteps && !finished) {
          finished = true;
          ctx.fx.hitstop(0.055);
          ctx.audio.playHorn();
          ctx.audio.playWin();
          ctx.fx.burst(cabXRatio * ctx.width, ctx.height * 0.6, ctx.palette.mint, 22);
          ctx.fx.popup('CAUGHT IT!!', ctx.width / 2, ctx.height * 0.34, ctx.palette.mint, 32);
          if (ctx.mode !== 'coop') {
            ctx.complete(true, ctx.timeRemainingRatio());
          }
        }
      } else {
        ctx.audio.playClick();
        ctx.fx.shake(4, 0.08);
      }
    }

    return {
      onPointerDown(x, y) {
        const side = x < ctx.width / 2 ? 'left' : 'right';
        tapSide(side, x, y);
      },
      onKeyDown(key) {
        const k = key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') tapSide('left', ctx.width * 0.25, ctx.height * 0.8);
        if (k === 'arrowright' || k === 'd') tapSide('right', ctx.width * 0.75, ctx.height * 0.8);
      },
      update(dt) {
        strideAnim = Math.max(0, strideAnim - dt * 6);
        const progress = clamp(steps / goalSteps, 0, 1);
        const targetRunner = 0.14 + progress * 0.56;
        runnerXRatio += (targetRunner - runnerXRatio) * Math.min(1, dt * 14);
        if (!finished) {
          cabXRatio = 0.74 + Math.sin(ctx.elapsed * 3) * 0.015;
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed, 0.55 + strideAnim * 1.4);

        const roadY = h * 0.64;

        // Waiting Taxi up ahead with roof lantern blinking
        const cabScale = clamp(w / 760, 0.56, 0.92);
        ctx.art.drawTaxiSide(g, cabXRatio * w, roadY, cabScale, ctx.elapsed, finished);

        // Sprinting commuter waving arm!
        const rx = runnerXRatio * w;
        const ry = roadY + 12 - strideAnim * 10;
        g.save();
        g.translate(rx, ry);
        g.rotate(0.15);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        // Legs pumping
        const legSwing = Math.sin(steps * 2.2) * 14;
        g.beginPath();
        g.moveTo(0, 6);
        g.lineTo(-legSwing, 26);
        g.moveTo(0, 6);
        g.lineTo(legSwing, 26);
        g.stroke();
        // Coat torso
        g.fillStyle = ctx.palette.mint;
        roundRect(g, -12, -18, 24, 28, 7);
        g.fill();
        g.stroke();
        // Waving arm raised high
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(8, -12);
        g.lineTo(20, -34 - Math.sin(ctx.elapsed * 18) * 6);
        g.stroke();
        // Head
        g.fillStyle = ctx.palette.cream;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, -28, 13, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Giant Dual-Thumb Left/Right Foot Pedals at bottom
        const pad = 14;
        const bh = Math.min(84, h * 0.22);
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 12;

        const leftHot = nextSide === 'left';
        ctx.art.drawCelRect(g, pad, by, bw, bh, 14, leftHot ? ctx.palette.cabYellow : '#223347');
        ctx.art.drawCelText(g, '◀ LEFT', pad + bw / 2, by + bh / 2 + 1, 20, leftHot ? ctx.palette.ink : ctx.palette.periwinkle);

        const rightHot = nextSide === 'right';
        ctx.art.drawCelRect(g, pad * 2 + bw, by, bw, bh, 14, rightHot ? ctx.palette.cabYellow : '#223347');
        ctx.art.drawCelText(g, 'RIGHT ▶', pad * 2 + bw + bw / 2, by + bh / 2 + 1, 20, rightHot ? ctx.palette.ink : ctx.palette.periwinkle);

        // Top stride counter
        ctx.art.drawCelText(
          g,
          ctx.mode === 'coop' ? `${steps} STRIDES!` : `${Math.min(steps, goalSteps)} / ${goalSteps} STEPS`,
          w / 2,
          24,
          19,
          ctx.palette.cabYellow
        );
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(steps >= goalSteps, 0);
        }
      },
      destroy() {},
    };
  },
};
