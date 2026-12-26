import { clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'cab-sprint',
  title: 'Flag The Cab',
  verb: 'RUN! LEFT-RIGHT!',
  hint: 'Alternate LEFT & RIGHT taps to catch Goro’s cab!',
  controlTag: 'MASH',
  durationMs: 6000,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const goalSteps = 12 + ctx.difficulty * 3;
    let steps = 0;
    let nextSide = 'left';
    let runnerXRatio = 0.14;
    let cabXRatio = 0.76;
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
        const targetRunner = 0.14 + progress * 0.52;
        runnerXRatio += (targetRunner - runnerXRatio) * Math.min(1, dt * 14);
        if (!finished) {
          cabXRatio = 0.76 + Math.sin(ctx.elapsed * 3) * 0.014;
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed, 0.55 + strideAnim * 1.6);

        const roadY = h * 0.62;

        // Goro cameo in top-right watching in side mirror!
        const goroSize = w < 440 ? 48 : 58;
        const goroExpr = finished ? 'hyped' : steps > goalSteps * 0.6 ? 'happy' : 'idle';
        ctx.cast.drawInset(g, 'walrus', goroExpr, w - goroSize - 12, 10, goroSize, {
          tilt: 0.05,
          label: 'GORO',
        });
        if (w > 460 && (finished || steps > 2)) {
          ctx.cast.drawSpeech(
            g,
            finished ? 'Hop in!' : 'Hurry up!',
            w - goroSize - 64,
            34,
            { tailSide: 'right', maxWidth: 105 }
          );
        }

        // Waiting Taxi up ahead with blinking amber hazard lights
        const cabScale = clamp(w / 760, 0.56, 0.92);
        ctx.art.drawTaxiSide(g, cabXRatio * w, roadY, cabScale, ctx.elapsed, finished);
        if (Math.sin(ctx.elapsed * 12) > 0) {
          g.fillStyle = 'rgba(240, 190, 66, 0.45)';
          g.beginPath();
          g.arc(cabXRatio * w - 70 * cabScale, roadY, 16, 0, Math.PI * 2);
          g.fill();
        }

        // Sprinting Kenji in crimson bomber jacket waving his arm!
        const rx = runnerXRatio * w;
        const ry = roadY + 12 - strideAnim * 10;
        g.save();
        g.translate(rx, ry);
        g.rotate(0.14);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        const legSwing = Math.sin(steps * 2.2) * 14;
        g.beginPath();
        g.moveTo(0, 6);
        g.lineTo(-legSwing, 26);
        g.moveTo(0, 6);
        g.lineTo(legSwing, 26);
        g.stroke();
        // Crimson bomber jacket torso
        g.fillStyle = '#E34B42';
        roundRect(g, -13, -16, 26, 28, 7);
        g.fill();
        g.stroke();
        // Waving arm raised high
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(8, -10);
        g.lineTo(22, -34 - Math.sin(ctx.elapsed * 18) * 6);
        g.stroke();
        // Kenji's live Shiba head token!
        ctx.cast.drawHeadToken(g, 'shiba', finished ? 'hyped' : 'shocked', 0, -30, 18);
        g.restore();

        // Giant Dual-Thumb Left/Right Foot Pedals at bottom
        const pad = 14;
        const bh = Math.min(82, h * 0.22);
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 12;

        const leftHot = nextSide === 'left';
        ctx.art.drawCelRect(g, pad, by, bw, bh, 14, leftHot ? ctx.palette.cabYellow : '#223347');
        ctx.art.drawCelText(g, '◀ LEFT', pad + bw / 2, by + bh / 2 + 1, 20, leftHot ? ctx.palette.ink : ctx.palette.periwinkle);

        const rightHot = nextSide === 'right';
        ctx.art.drawCelRect(g, pad * 2 + bw, by, bw, bh, 14, rightHot ? ctx.palette.cabYellow : '#223347');
        ctx.art.drawCelText(g, 'RIGHT ▶', pad * 2 + bw + bw / 2, by + bh / 2 + 1, 20, rightHot ? ctx.palette.ink : ctx.palette.periwinkle);

        ctx.art.drawCelText(
          g,
          ctx.mode === 'coop' ? `${steps} STRIDES!` : `${Math.min(steps, goalSteps)} / ${goalSteps} STEPS`,
          w / 2 - 20,
          26,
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
