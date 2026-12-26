import { seededRandom, dist, clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

/**
 * BOSS #2: Outrun The Midnight Typhoon across Rainbow Bridge!
 * Phase 1 (0-50%): SWIPE to clear lightning storm mist off the cab windshield!
 * Phase 2 (50-100%): MASH TAP to hit TURBO OVERDRIVE across Rainbow Bridge into sunrise!
 */
export default {
  id: 'tokyo-tower-boss',
  title: 'Storm Dash',
  verb: 'OUTRUN THE STORM!',
  hint: 'Phase 1: WIPE storm mist • Phase 2: MASH TURBO!',
  controlTag: 'BOSS',
  durationMs: 11200,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: true,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    let phase = 1;
    let progress = 0;
    let finished = false;
    let dragging = false;
    let coopBucket = 0;
    let lightningFlash = 0;
    let nextLightning = 1.1;
    let turboPunch = 0;

    const drops = [];
    for (let i = 0; i < 18; i++) {
      drops.push({
        nx: 0.14 + rng() * 0.72,
        ny: 0.2 + rng() * 0.52,
        r: 28 + rng() * 14,
        wiped: false,
      });
    }
    let wipedCount = 0;

    function addProgress(delta) {
      progress = clamp(progress + delta, 0, 100);
      if (ctx.mode === 'coop' && delta > 0) {
        coopBucket += delta;
        if (coopBucket >= 6) {
          ctx.reportCoopProgress(Math.round(coopBucket));
          coopBucket = 0;
        }
      }
      if (progress >= 100 && !finished) {
        finished = true;
        if (ctx.mode === 'coop' && coopBucket > 0) {
          ctx.reportCoopProgress(Math.round(coopBucket));
          coopBucket = 0;
        }
        ctx.fx.hitstop(0.07);
        ctx.audio.playWin();
        ctx.fx.popup('DAWN REACHED!!', ctx.width / 2, ctx.height * 0.34, ctx.palette.cabYellow, 34);
        if (ctx.mode !== 'coop') {
          ctx.complete(true, ctx.timeRemainingRatio());
        }
      }
    }

    function wipeAt(x, y) {
      if (phase !== 1) return;
      const brush = Math.max(54, Math.min(ctx.width, ctx.height) * 0.14);
      let clearedNow = 0;
      for (const d of drops) {
        if (d.wiped) continue;
        if (dist(x, y, d.nx * ctx.width, d.ny * ctx.height) < brush) {
          d.wiped = true;
          wipedCount++;
          clearedNow++;
        }
      }
      if (clearedNow > 0) {
        ctx.audio.playSlash();
        ctx.fx.burst(x, y, ctx.palette.periwinkle, 6);
        addProgress((clearedNow / drops.length) * 50);
        if (wipedCount >= Math.ceil(drops.length * 0.78)) {
          phase = 2;
          progress = Math.max(50, progress);
          ctx.fx.hitstop(0.06);
          ctx.audio.playSpeedUp();
          ctx.fx.flash(ctx.palette.cabYellow, 0.35);
          ctx.fx.popup('PHASE 2: MASH TURBO!!', ctx.width / 2, ctx.height * 0.4, ctx.palette.cabYellow, 28);
        }
      }
    }

    function mashTurbo(x, y) {
      if (phase !== 2 || (finished && ctx.mode !== 'coop')) return;
      turboPunch = 1;
      ctx.audio.playTap(1.0 + (progress - 50) * 0.012);
      ctx.fx.shake(5, 0.08);
      ctx.fx.burst(x, y, ctx.palette.cabYellow, 8);
      addProgress(ctx.difficulty >= 3 ? 4.4 : 5.2);
    }

    return {
      onPointerDown(x, y) {
        dragging = true;
        if (phase === 1) wipeAt(x, y);
        else mashTurbo(x, y);
      },
      onPointerMove(x, y, isDown) {
        if (phase === 1 && (isDown || dragging)) wipeAt(x, y);
      },
      onPointerUp() {
        dragging = false;
      },
      onKeyDown(key) {
        if (key === ' ' || key === 'Enter') {
          if (phase === 2) mashTurbo(ctx.width / 2, ctx.height * 0.6);
        }
      },
      update(dt) {
        turboPunch = Math.max(0, turboPunch - dt * 6);
        if (lightningFlash > 0) lightningFlash = Math.max(0, lightningFlash - dt * 3);
        nextLightning -= dt;
        if (nextLightning <= 0 && phase === 1) {
          lightningFlash = 0.8;
          nextLightning = 1.6 + rng() * 1.4;
          ctx.fx.shake(4, 0.12);
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Sky transitions from midnight typhoon -> glowing Tokyo sunrise!
        const dawn = clamp((progress - 50) / 50, 0, 1);
        const sky = g.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, dawn > 0.3 ? '#2B2B4B' : '#0B121E');
        sky.addColorStop(0.65, dawn > 0.3 ? '#D97B48' : '#1B2D40');
        sky.addColorStop(1, dawn > 0.3 ? '#F0BE42' : '#243D4B');
        g.fillStyle = sky;
        g.fillRect(0, 0, w, h);

        // Rising golden sunrise disc in Phase 2
        if (dawn > 0.05) {
          g.fillStyle = `rgba(240, 190, 66, ${dawn * 0.45})`;
          g.beginPath();
          g.arc(w * 0.5, h * 0.72 - dawn * 40, 88, 0, Math.PI * 2);
          g.fill();
        }

        // Branching anime lightning bolt during storm flashes
        if (lightningFlash > 0.2 && phase === 1) {
          g.save();
          g.strokeStyle = ctx.palette.cream;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(w * 0.72, 0);
          g.lineTo(w * 0.66, h * 0.22);
          g.lineTo(w * 0.71, h * 0.28);
          g.lineTo(w * 0.62, h * 0.56);
          g.stroke();
          g.restore();
        }

        // Iconic Red/White Tokyo Tower + Rainbow Bridge suspension cables!
        const tx = w * 0.5;
        const baseY = h * 0.74;
        g.save();
        g.strokeStyle = 'rgba(245, 239, 224, 0.28)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(0, baseY);
        g.quadraticCurveTo(w * 0.25, baseY - 95, tx, baseY - 12);
        g.quadraticCurveTo(w * 0.75, baseY - 95, w, baseY);
        g.stroke();

        g.fillStyle = '#E34B42';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(tx, baseY - 175 - dawn * 40);
        g.lineTo(tx + 38, baseY);
        g.lineTo(tx - 38, baseY);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.cream;
        g.fillRect(tx - 20, baseY - 95, 40, 18);
        g.strokeRect(tx - 20, baseY - 95, 40, 18);
        g.restore();

        // Rainbow Bridge expressway road & cab
        g.fillStyle = '#18212E';
        g.fillRect(0, baseY, w, h - baseY);
        ctx.art.drawTaxiSide(
          g,
          w * (0.22 + (progress / 100) * 0.52),
          baseY + 14,
          clamp(w / 720, 0.62, 0.96),
          ctx.elapsed * (phase === 2 ? 2.4 : 1),
          false
        );

        if (phase === 1) {
          g.fillStyle = 'rgba(18, 30, 44, 0.56)';
          g.fillRect(0, 0, w, h);
          for (const d of drops) {
            if (d.wiped) continue;
            g.fillStyle = 'rgba(141, 167, 201, 0.56)';
            g.strokeStyle = ctx.palette.cream;
            g.lineWidth = 2.2;
            g.beginPath();
            g.arc(d.nx * w, d.ny * h, d.r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          if (lightningFlash > 0) {
            g.fillStyle = `rgba(245, 239, 224, ${lightningFlash * 0.35})`;
            g.fillRect(0, 0, w, h);
          }
          ctx.art.drawCelText(g, 'PHASE 1: SWIPE STORM MIST!', w / 2, h - 26, 18, ctx.palette.cabYellow);
        } else {
          ctx.art.drawSpeedlines(g, w, h, 0.22 + turboPunch * 0.16, ctx.palette.cabYellow);
          const bw = Math.min(280, w - 48);
          const bh = 66;
          const bx = (w - bw) / 2;
          const by = h - bh - 16 + turboPunch * 4;
          ctx.art.drawCelRect(g, bx, by, bw, bh, 16, ctx.palette.cabYellow);
          ctx.art.drawCelText(g, '⚡ MASH TURBO! ⚡', w / 2, by + bh / 2 + 1, 22, ctx.palette.ink);
        }

        // Goro & Mimi hype crew cameos flanking the sunrise progress bar!
        const cameoSize = w < 440 ? 44 : 56;
        const crewExpr = phase === 1 ? 'shocked' : 'hyped';
        ctx.cast.drawInset(g, 'walrus', crewExpr, 10, 10, cameoSize, { tilt: -0.04, label: 'GORO' });
        ctx.cast.drawInset(g, 'calico', crewExpr, w - cameoSize - 10, 10, cameoSize, {
          tilt: 0.04,
          label: 'MIMI',
          badgeColor: ctx.palette.cabYellow,
        });

        // Boss Dawn Progress Bar
        const pbW = Math.min(280, w - cameoSize * 2 - 36);
        const pbX = (w - pbW) / 2;
        ctx.art.drawCelRect(g, pbX, 14, pbW, 28, 10, '#101621');
        g.fillStyle = progress >= 100 ? ctx.palette.mint : phase === 2 ? ctx.palette.cabYellow : ctx.palette.periwinkle;
        roundRect(g, pbX + 4, 18, (pbW - 8) * (progress / 100), 20, 6);
        g.fill();
        ctx.art.drawCelText(g, `SUNRISE ${Math.round(progress)}%`, w / 2, 28, 13, ctx.palette.cream);
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(progress >= 90, 0);
        }
      },
      destroy() {},
    };
  },
};
