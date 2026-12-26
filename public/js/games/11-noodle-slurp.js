import { clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'noodle-slurp',
  title: 'Midnight Slurp',
  verb: 'SLURP IT UP!',
  hint: 'Swipe UP repeatedly to slurp the udon!',
  controlTag: 'SWIPE',
  durationMs: 5800,
  modes: ['vs', 'coop', 'survival'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    let pct = 0; // 0..100
    let finished = false;
    let lastY = null;
    let dragging = false;
    let slurpKick = 0;
    let coopBucket = 0;
    const gainScale = ctx.difficulty === 1 ? 0.32 : ctx.difficulty === 2 ? 0.25 : 0.21;

    function addSlurp(amount, fxX, fxY) {
      if (finished && ctx.mode !== 'coop') return;
      pct = clamp(pct + amount, 0, 100);
      slurpKick = 1;
      if (ctx.mode === 'coop') {
        coopBucket += amount;
        if (coopBucket >= 8) {
          ctx.reportCoopProgress(Math.round(coopBucket));
          coopBucket = 0;
        }
      }
      if (Math.random() < 0.45) {
        ctx.fx.burst(fxX, fxY, ctx.palette.cabYellow, 4);
      }
      if (pct >= 100 && !finished) {
        finished = true;
        if (ctx.mode === 'coop' && coopBucket > 0) {
          ctx.reportCoopProgress(Math.round(coopBucket));
          coopBucket = 0;
        }
        ctx.fx.hitstop(0.055);
        ctx.audio.playWin();
        ctx.fx.burst(ctx.width / 2, ctx.height * 0.28, ctx.palette.mint, 24);
        ctx.fx.popup('DELICIOUS!!', ctx.width / 2, ctx.height * 0.36, ctx.palette.mint, 32);
        if (ctx.mode !== 'coop') {
          ctx.complete(true, ctx.timeRemainingRatio());
        } else {
          // Reset noodle for extra Co-op carry slurping!
          pct = 15;
          finished = false;
        }
      }
    }

    return {
      onPointerDown(_x, y) {
        dragging = true;
        lastY = y;
      },
      onPointerMove(x, y, isDown) {
        if (!isDown || !dragging || lastY === null) return;
        const dy = lastY - y; // positive when swiping UP
        if (dy > 8) {
          const delta = Math.min(20, dy * gainScale);
          ctx.audio.playSlash();
          addSlurp(delta, x, y);
          lastY = y;
        } else if (dy < -18) {
          lastY = y;
        }
      },
      onPointerUp() {
        dragging = false;
        lastY = null;
      },
      onKeyDown(key) {
        if (key === 'ArrowUp' || key === 'w' || key === 'W' || key === ' ') {
          ctx.audio.playSlash();
          addSlurp(14, ctx.width / 2, ctx.height * 0.5);
        }
      },
      update(dt) {
        slurpKick = Math.max(0, slurpKick - dt * 5);
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Cozy midnight noodle shop wall
        g.fillStyle = '#1B2536';
        g.fillRect(0, 0, w, h);
        // Warm paper lantern glow
        const glow = g.createRadialGradient(w / 2, h * 0.2, 20, w / 2, h * 0.45, Math.max(w, h) * 0.65);
        glow.addColorStop(0, 'rgba(242, 184, 75, 0.25)');
        glow.addColorStop(1, 'rgba(15, 22, 34, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);

        // Animated UP arrows cue on left & right
        const arrowBob = ((ctx.elapsed * 90) % 44);
        g.save();
        g.globalAlpha = 0.42;
        ctx.art.drawCelText(g, '▲', w * 0.16, h * 0.6 - arrowBob, 28, ctx.palette.cabYellow);
        ctx.art.drawCelText(g, '▲', w * 0.84, h * 0.6 - arrowBob, 28, ctx.palette.cabYellow);
        g.restore();

        // Steaming bowl at bottom
        const bx = w / 2;
        const by = h * 0.84;
        const br = Math.min(110, w * 0.28);
        g.fillStyle = '#E34B42';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI);
        g.closePath();
        g.fill();
        g.stroke();

        g.fillStyle = '#D9933B';
        g.beginPath();
        g.ellipse(bx, by, br, br * 0.34, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Wiggly thick golden udon strands hanging from top mouth down into bowl!
        const remaining = 1 - pct / 100;
        const strandBottomY = h * 0.14 + remaining * (by - h * 0.14);
        const strands = [-18, 0, 18];

        for (let i = 0; i < strands.length; i++) {
          const ox = strands[i];
          const wiggle = Math.sin(ctx.elapsed * (12 + slurpKick * 18) + i * 1.4) * (10 + slurpKick * 12);
          g.save();
          g.lineCap = 'round';
          // Espresso ink outline
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 18;
          g.beginPath();
          g.moveTo(bx + ox * 0.6, h * 0.1);
          g.quadraticCurveTo(bx + ox + wiggle, (h * 0.1 + strandBottomY) / 2, bx + ox * 0.8 - wiggle * 0.5, strandBottomY);
          g.stroke();
          // Golden udon noodle fill
          g.strokeStyle = '#F7DF9C';
          g.lineWidth = 11;
          g.stroke();
          g.restore();
        }

        // Chopsticks gripping at top
        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx - 120, h * 0.08);
        g.lineTo(bx + 46, h * 0.15);
        g.moveTo(bx - 120, h * 0.16);
        g.lineTo(bx + 46, h * 0.17);
        g.stroke();
        g.strokeStyle = '#C97A42';
        g.lineWidth = 6;
        g.stroke();
        g.restore();

        // Progress gauge pill
        const bw = Math.min(260, w - 48);
        ctx.art.drawCelRect(g, (w - bw) / 2, 16, bw, 30, 10, '#101621');
        g.fillStyle = pct >= 100 ? ctx.palette.mint : ctx.palette.cabYellow;
        roundRect(g, (w - bw) / 2 + 4, 20, (bw - 8) * (pct / 100), 22, 6);
        g.fill();
        ctx.art.drawCelText(g, `SLURP ${Math.round(pct)}%`, w / 2, 31, 15, ctx.palette.cream);
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(pct >= 92, 0);
        }
      },
      destroy() {},
    };
  },
};
