import { seededRandom, dist, clamp } from './baseGame.js';

export default {
  id: 'rain-wiper',
  title: 'Rain Wiper',
  verb: 'WIPE THE GLASS!',
  hint: 'Swipe across the foggy cab windshield',
  controlTag: 'SWIPE',
  durationMs: 6100,
  modes: ['vs', 'coop', 'survival', 'endless'],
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
    let wiperAngle = -0.6;
    let targetWiperAngle = -0.6;
    let finished = false;
    let coopBucket = 0;
    let slashCooldown = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        spots.push({
          nx: (c + 0.5) / cols + (rng() - 0.5) * 0.06,
          ny: 0.14 + ((r + 0.5) / rows) * 0.68 + (rng() - 0.5) * 0.04,
          rad: 26 + rng() * 14,
          hue:
            rng() < 0.35
              ? 'rgba(242, 184, 75, 0.44)'
              : rng() < 0.68
                ? 'rgba(141, 167, 201, 0.52)'
                : 'rgba(227, 75, 66, 0.34)',
          wiped: false,
        });
        total++;
      }
    }

    const goalRatio = 0.8;

    function wipeAt(x, y) {
      if (finished && ctx.mode !== 'coop') return;
      trail.push({ x, y, life: 0.28 });
      targetWiperAngle = clamp((x / Math.max(1, ctx.width) - 0.5) * 2.2, -1.1, 1.1);
      const brush = Math.max(52, Math.min(ctx.width, ctx.height) * 0.135);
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
        if (slashCooldown <= 0) {
          ctx.audio.playSlash();
          slashCooldown = 0.14;
        }
        ctx.fx.burst(x, y, ctx.palette.periwinkle, 5);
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
        ctx.fx.hitstop(0.05);
        ctx.audio.playWin();
        ctx.fx.burst(ctx.width / 2, ctx.height / 2, ctx.palette.mint, 24);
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
          const steps = Math.max(1, Math.ceil(dist(lastPt.x, lastPt.y, x, y) / 18));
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
        if (slashCooldown > 0) slashCooldown = Math.max(0, slashCooldown - dt);
        wiperAngle += (targetWiperAngle - wiperAngle) * Math.min(1, dt * 15);
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed, 0.88);

        const fogOpacity = Math.max(0, 0.74 * (1 - cleared / total));
        g.fillStyle = `rgba(22, 40, 56, ${fogOpacity})`;
        g.fillRect(0, 0, w, h);

        for (const s of spots) {
          if (s.wiped) continue;
          const sx = s.nx * w;
          const sy = s.ny * h;
          g.fillStyle = s.hue;
          g.strokeStyle = 'rgba(245, 239, 224, 0.42)';
          g.lineWidth = 2.2;
          g.beginPath();
          g.arc(sx, sy, s.rad, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          g.fillStyle = 'rgba(255,255,255,0.5)';
          g.beginPath();
          g.arc(sx - s.rad * 0.3, sy - s.rad * 0.3, s.rad * 0.18, 0, Math.PI * 2);
          g.fill();
        }

        // Dual synchronized mechanical cab windshield wiper blades!
        for (const pivotX of [w * 0.34, w * 0.68]) {
          g.save();
          g.translate(pivotX, h * 0.87);
          g.rotate(wiperAngle);
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 8;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -h * 0.64);
          g.stroke();
          g.strokeStyle = '#53677A';
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(0, -10);
          g.lineTo(0, -h * 0.62);
          g.stroke();
          g.restore();
        }

        // Swipe squeegee trail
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

        // Cab dashboard + glowing analog dials
        g.fillStyle = '#141B24';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, h * 0.85, w, h * 0.15);
        g.beginPath();
        g.moveTo(0, h * 0.85);
        g.lineTo(w, h * 0.85);
        g.stroke();

        // Glowing rearview mirror with Goro's eyes reflecting inside!
        const mirW = 140;
        ctx.art.drawCelRect(g, w / 2 - mirW / 2, 8, mirW, 38, 9, '#1B2533');
        const goroExpr = finished ? 'cool' : cleared / total > 0.4 ? 'idle' : 'shocked';
        ctx.cast.drawHeadToken(g, 'walrus', goroExpr, w / 2 - 36, 27, 15);
        ctx.art.drawCelText(g, finished ? 'CLEAR!' : 'SO FOGGY', w / 2 + 18, 27, 13, finished ? ctx.palette.mint : ctx.palette.cream);

        const pct = Math.min(100, Math.round((cleared / (total * goalRatio)) * 100));
        ctx.art.drawCelText(g, `WIPED ${pct}%`, w / 2, h * 0.925, 18, ctx.palette.cabYellow);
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
