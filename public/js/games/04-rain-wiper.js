import { seededRandom, dist } from './baseGame.js';

export default {
  id: 'rain-wiper',
  title: 'Rain Wiper',
  verb: 'WIPE THE GLASS!',
  hint: 'Swipe across the foggy cab windshield',
  controlTag: 'SWIPE',
  durationMs: 6200,
  modes: ['vs', 'coop'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const cols = 7;
    const rows = 5;
    const spots = [];
    let cleared = 0;
    let total = 0;
    let dragging = false;
    let lastPt = null;
    let trail = [];
    let finished = false;
    let coopBucket = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        spots.push({
          nx: (c + 0.5) / cols + (rng() - 0.5) * 0.06,
          ny: 0.14 + ((r + 0.5) / rows) * 0.68 + (rng() - 0.5) * 0.04,
          rad: 26 + rng() * 14,
          hue: rng() < 0.4 ? 'rgba(242, 184, 75, 0.35)' : 'rgba(141, 167, 201, 0.45)',
          wiped: false,
        });
        total++;
      }
    }

    const goalRatio = 0.82;

    function wipeAt(x, y) {
      if (finished && ctx.mode !== 'coop') return;
      trail.push({ x, y, life: 0.25 });
      const brush = Math.max(46, Math.min(ctx.width, ctx.height) * 0.12);
      let newlyCleared = 0;

      for (const s of spots) {
        if (s.wiped) continue;
        const sx = s.nx * ctx.width;
        const sy = s.ny * ctx.height;
        if (dist(x, y, sx, sy) < brush) {
          s.wiped = true;
          cleared += 1;
          newlyCleared += 1;
        }
      }

      if (newlyCleared > 0) {
        ctx.audio.playTap(1.25);
        ctx.fx.burst(x, y, ctx.palette.periwinkle, 4);
        if (ctx.mode === 'coop') {
          const pctDelta = Math.round((newlyCleared / total) * 100);
          coopBucket += pctDelta;
          if (coopBucket >= 5) {
            ctx.reportCoopProgress(coopBucket);
            coopBucket = 0;
          }
        }
      }

      if (cleared / total >= goalRatio && !finished) {
        finished = true;
        if (ctx.mode === 'coop' && coopBucket > 0) {
          ctx.reportCoopProgress(coopBucket);
          coopBucket = 0;
        }
        ctx.audio.playWin();
        ctx.fx.burst(ctx.width / 2, ctx.height / 2, ctx.palette.mint, 20);
        ctx.fx.popup('CRYSTAL CLEAR!', ctx.width / 2, ctx.height * 0.42, ctx.palette.mint, 28);
        if (ctx.mode !== 'coop') {
          ctx.complete(true, ctx.timeRemainingRatio());
        }
      }
    }

    return {
      onPointerDown(x, y) {
        dragging = true;
        lastPt = { x, y };
        wipeAt(x, y);
      },
      onPointerMove(x, y) {
        if (!dragging) return;
        if (lastPt) {
          const steps = Math.max(1, Math.ceil(dist(lastPt.x, lastPt.y, x, y) / 20));
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            wipeAt(lastPt.x + (x - lastPt.x) * t, lastPt.y + (y - lastPt.y) * t);
          }
        }
        lastPt = { x, y };
      },
      onPointerUp() {
        dragging = false;
        lastPt = null;
      },
      update(dt) {
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Crisp Tokyo street viewed through cab windshield
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed, 0.8);

        // Foggy mist & neon bokeh droplets
        const fogOpacity = Math.max(0, 0.72 * (1 - cleared / total));
        g.fillStyle = `rgba(28, 46, 62, ${fogOpacity})`;
        g.fillRect(0, 0, w, h);

        for (const s of spots) {
          if (s.wiped) continue;
          const sx = s.nx * w;
          const sy = s.ny * h;
          g.fillStyle = s.hue;
          g.strokeStyle = 'rgba(245, 239, 224, 0.35)';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(sx, sy, s.rad, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          // Cute anime droplet shine
          g.fillStyle = 'rgba(255,255,255,0.45)';
          g.beginPath();
          g.arc(sx - s.rad * 0.3, sy - s.rad * 0.3, s.rad * 0.18, 0, Math.PI * 2);
          g.fill();
        }

        // Swipe trail
        if (trail.length > 1) {
          g.save();
          g.strokeStyle = ctx.palette.mint;
          g.lineCap = 'round';
          g.lineWidth = 10;
          g.globalAlpha = 0.65;
          g.beginPath();
          g.moveTo(trail[0].x, trail[0].y);
          for (let i = 1; i < trail.length; i++) g.lineTo(trail[i].x, trail[i].y);
          g.stroke();
          g.restore();
        }

        // Cab dashboard rim at bottom + rearview mirror at top
        g.fillStyle = '#141B24';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, h * 0.86, w, h * 0.14);
        g.beginPath();
        g.moveTo(0, h * 0.86);
        g.lineTo(w, h * 0.86);
        g.stroke();

        // Rearview mirror
        ctx.art.drawCelRect(g, w / 2 - 58, 8, 116, 26, 8, '#1F2A38');
        const pct = Math.min(100, Math.round((cleared / (total * goalRatio)) * 100));
        ctx.art.drawCelText(g, `CLEAR ${pct}%`, w / 2, h * 0.93, 18, ctx.palette.cabYellow);
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(cleared / total >= goalRatio, 0);
        }
      },
      destroy() {},
    };
  },
};
