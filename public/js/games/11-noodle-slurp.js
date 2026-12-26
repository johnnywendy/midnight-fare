import { clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'noodle-slurp',
  title: 'Midnight Slurp',
  verb: 'SLURP IT UP!',
  hint: 'Swipe UP repeatedly to slurp the udon!',
  controlTag: 'SWIPE',
  durationMs: 5800,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    let pct = 0;
    let finished = false;
    let lastY = null;
    let dragging = false;
    let slurpKick = 0;
    let coopBucket = 0;
    const gainScale = ctx.difficulty === 1 ? 0.34 : ctx.difficulty === 2 ? 0.27 : 0.22;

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
      if (Math.random() < 0.5) {
        ctx.fx.burst(fxX, fxY, ctx.palette.cabYellow, 5);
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
        ctx.fx.popup('DELICIOUS!!', ctx.width / 2, ctx.height * 0.42, ctx.palette.mint, 32);
        if (ctx.mode !== 'coop') {
          ctx.complete(true, ctx.timeRemainingRatio());
        } else {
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
        const dy = lastY - y;
        if (dy > 8) {
          const delta = Math.min(20, dy * gainScale);
          ctx.audio.playSizzle();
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
          ctx.audio.playSizzle();
          addSlurp(15, ctx.width / 2, ctx.height * 0.5);
        }
      },
      update(dt) {
        slurpKick = Math.max(0, slurpKick - dt * 5);
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Warm late-night noodle bar interior
        g.fillStyle = '#1B2536';
        g.fillRect(0, 0, w, h);
        const glow = g.createRadialGradient(w / 2, h * 0.25, 20, w / 2, h * 0.48, Math.max(w, h) * 0.65);
        glow.addColorStop(0, 'rgba(242, 184, 75, 0.26)');
        glow.addColorStop(1, 'rgba(15, 22, 34, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);

        // Chef Poko cheering from bottom-left!
        const pokoSize = w < 440 ? 50 : 66;
        ctx.cast.drawInset(g, 'capybara', finished ? 'hyped' : slurpKick > 0.2 ? 'happy' : 'idle', 12, h - pokoSize - 16, pokoSize, {
          tilt: -0.05,
          label: 'POKO',
        });

        // Animated UP arrows cue on left & right
        const arrowBob = (ctx.elapsed * 96) % 46;
        g.save();
        g.globalAlpha = 0.48;
        ctx.art.drawCelText(g, '▲', w * 0.2, h * 0.58 - arrowBob, 26, ctx.palette.cabYellow);
        ctx.art.drawCelText(g, '▲', w * 0.8, h * 0.58 - arrowBob, 26, ctx.palette.cabYellow);
        g.restore();

        // Steaming decorated udon bowl at bottom
        const bx = w / 2;
        const by = h * 0.84;
        const br = Math.min(108, w * 0.27);
        g.fillStyle = '#E34B42';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI);
        g.closePath();
        g.fill();
        g.stroke();

        // Broth ellipse + animated ripple ring
        g.fillStyle = '#D9933B';
        g.beginPath();
        g.ellipse(bx, by, br, br * 0.34, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = 'rgba(245, 239, 224, 0.45)';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(bx, by, br * (0.4 + slurpKick * 0.22), br * 0.14, 0, 0, Math.PI * 2);
        g.stroke();

        // Wiggly thick golden udon strands slurping up toward Riku!
        const topAnchorY = h * 0.22;
        const remaining = 1 - pct / 100;
        const strandBottomY = topAnchorY + remaining * (by - topAnchorY);
        const strands = [-16, 0, 16];

        for (let i = 0; i < strands.length; i++) {
          const ox = strands[i];
          const wiggle = Math.sin(ctx.elapsed * (12 + slurpKick * 18) + i * 1.4) * (10 + slurpKick * 12);
          g.save();
          g.lineCap = 'round';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 17;
          g.beginPath();
          g.moveTo(bx + ox * 0.5, topAnchorY);
          g.quadraticCurveTo(bx + ox + wiggle, (topAnchorY + strandBottomY) / 2, bx + ox * 0.7 - wiggle * 0.5, strandBottomY);
          g.stroke();
          g.strokeStyle = '#F7DF9C';
          g.lineWidth = 10;
          g.stroke();
          g.restore();
        }

        // Chopsticks lifting udon
        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx - 120, topAnchorY - 12);
        g.lineTo(bx + 42, topAnchorY + 8);
        g.moveTo(bx - 120, topAnchorY + 12);
        g.lineTo(bx + 42, topAnchorY + 14);
        g.stroke();
        g.strokeStyle = '#C97A42';
        g.lineWidth = 5.5;
        g.stroke();
        g.restore();

        // Hungry Riku right at the top slurping the noodles!
        const rikuR = w < 440 ? 28 : 34;
        const rikuExpr = finished ? 'hyped' : slurpKick > 0.2 ? 'happy' : 'idle';
        ctx.cast.drawHeadToken(g, 'redpanda', rikuExpr, bx, topAnchorY - 12 + slurpKick * 4, rikuR);

        // Progress gauge pill at top-right / top-left cleanly clear of Riku
        const bw = Math.min(180, w * 0.42);
        ctx.art.drawCelRect(g, w - bw - 14, 14, bw, 30, 10, '#101621');
        g.fillStyle = pct >= 100 ? ctx.palette.mint : ctx.palette.cabYellow;
        roundRect(g, w - bw - 10, 18, (bw - 8) * (pct / 100), 22, 6);
        g.fill();
        ctx.art.drawCelText(g, `SLURP ${Math.round(pct)}%`, w - bw / 2 - 14, 29, 14, ctx.palette.cream);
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
