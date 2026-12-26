import { seededRandom, clamp, dist } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'crosswalk-photo',
  title: 'Snap The Scoop',
  verb: 'SNAP THE SCOOP!',
  hint: 'Frame the mystery suspect in GREEN & tap to shoot!',
  controlTag: 'TAP',
  durationMs: 5800,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    let vx = ctx.width * 0.5;
    let vy = ctx.height * 0.5;
    let tx = ctx.width * (0.25 + rng() * 0.5);
    let ty = ctx.height * (0.3 + rng() * 0.38);
    let tvx = (rng() < 0.5 ? -1 : 1) * (105 + ctx.difficulty * 42);
    let tvy = (rng() - 0.5) * (75 + ctx.difficulty * 28);
    let finished = false;
    let passed = false;
    let polaroidAnim = 0;
    const keys = new Set();

    function isLocked() {
      return dist(vx, vy, tx, ty) <= (ctx.difficulty === 1 ? 64 : ctx.difficulty === 2 ? 54 : 46);
    }

    function shoot(x, y) {
      if (finished) return;
      vx = x;
      vy = y;
      finished = true;
      passed = isLocked();
      ctx.audio.playShutter();
      ctx.fx.hitstop(0.06);
      ctx.fx.flash(ctx.palette.cream, 0.72);
      if (passed) {
        ctx.audio.playWin();
        ctx.fx.burst(tx, ty, ctx.palette.mint, 22);
        ctx.fx.popup('FRONT PAGE!!', ctx.width / 2, ctx.height * 0.25, ctx.palette.mint, 32);
      } else {
        ctx.audio.playFail();
        ctx.fx.shake(10, 0.25);
        ctx.fx.popup('BLURRY SHOT!', ctx.width / 2, ctx.height * 0.25, ctx.palette.meterRed, 28);
      }
      ctx.complete(passed, passed ? ctx.timeRemainingRatio() : 0);
    }

    return {
      onPointerDown(x, y) {
        vx = x;
        vy = y;
        if (isLocked()) {
          shoot(x, y);
        }
      },
      onPointerMove(x, y, isDown) {
        if (finished) return;
        vx = x;
        vy = y;
        if (isDown && isLocked()) {
          // Allow drag-to-aim then release OR instant snap when tapping target
        }
      },
      onPointerUp(x, y) {
        if (finished) return;
        shoot(x, y);
      },
      onKeyDown(key) {
        keys.add(key.toLowerCase());
        if (key === ' ' || key === 'Enter') shoot(vx, vy);
      },
      onKeyUp(key) {
        keys.delete(key.toLowerCase());
      },
      update(dt) {
        if (finished) {
          polaroidAnim = Math.min(1, polaroidAnim + dt * 4);
          return;
        }
        const kSpd = 380;
        if (keys.has('arrowleft') || keys.has('a')) vx -= kSpd * dt;
        if (keys.has('arrowright') || keys.has('d')) vx += kSpd * dt;
        if (keys.has('arrowup') || keys.has('w')) vy -= kSpd * dt;
        if (keys.has('arrowdown') || keys.has('s')) vy += kSpd * dt;
        vx = clamp(vx, 36, ctx.width - 36);
        vy = clamp(vy, 36, ctx.height - 36);

        tx += tvx * dt;
        ty += tvy * dt;
        if (tx < 56 || tx > ctx.width - 56) tvx *= -1;
        if (ty < 72 || ty > ctx.height - 72) tvy *= -1;
        tx = clamp(tx, 56, ctx.width - 56);
        ty = clamp(ty, 72, ctx.height - 72);
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed * 0.25, 0.2);

        // Mystery Trench-Coat Suspect dashing across the alley!
        g.save();
        g.translate(tx, ty);
        const bob = Math.abs(Math.sin(ctx.elapsed * 14)) * 6;
        g.translate(0, -bob);
        // Spotlight aura around suspect
        g.fillStyle = 'rgba(240, 190, 66, 0.22)';
        g.beginPath();
        g.arc(0, 0, 38, 0, Math.PI * 2);
        g.fill();
        // Fedora + trench silhouette
        g.fillStyle = '#B89F7A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        roundRect(g, -18, 2, 36, 30, 8);
        g.fill();
        g.stroke();
        g.fillStyle = '#2A3242';
        g.beginPath();
        g.arc(0, -10, 16, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Hat brim
        g.fillStyle = '#181E28';
        roundRect(g, -22, -24, 44, 7, 3);
        g.fill();
        g.stroke();
        roundRect(g, -13, -34, 26, 12, 4);
        g.fill();
        g.stroke();
        // Glowing golden eyes!
        g.fillStyle = ctx.palette.cabYellow;
        g.beginPath();
        g.arc(-6, -10, 3, 0, Math.PI * 2);
        g.arc(6, -10, 3, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Camera Viewfinder HUD
        const locked = isLocked();
        const box = 112;
        const fx = vx - box / 2;
        const fy = vy - box / 2;

        g.save();
        g.strokeStyle = locked ? ctx.palette.mint : ctx.palette.cabYellow;
        g.lineWidth = locked ? 5 : 3.5;
        const corner = 24;
        // 4 viewfinder corner brackets
        const corners = [
          [fx, fy, 1, 1],
          [fx + box, fy, -1, 1],
          [fx, fy + box, 1, -1],
          [fx + box, fy + box, -1, -1],
        ];
        for (const [cx, cy, dx, dy] of corners) {
          g.beginPath();
          g.moveTo(cx + dx * corner, cy);
          g.lineTo(cx, cy);
          g.lineTo(cx, cy + dy * corner);
          g.stroke();
        }
        // Center crosshair
        g.beginPath();
        g.moveTo(vx - 10, vy);
        g.lineTo(vx + 10, vy);
        g.moveTo(vx, vy - 10);
        g.lineTo(vx, vy + 10);
        g.stroke();
        g.restore();

        // Camera REC indicator
        ctx.art.drawCelRect(g, 14, 14, 114, 30, 8, '#101621', false);
        g.fillStyle = ctx.palette.meterRed;
        g.beginPath();
        g.arc(28, 29, 5, 0, Math.PI * 2);
        g.fill();
        ctx.art.drawCelText(g, locked ? 'LOCKED!' : 'AIM & TAP', 76, 29, 13, locked ? ctx.palette.mint : ctx.palette.cream);

        // Tilted Polaroid frame when snapped!
        if (finished && passed) {
          g.save();
          g.translate(w / 2, h / 2);
          g.rotate(-0.08 * polaroidAnim);
          g.scale(0.85 + polaroidAnim * 0.15, 0.85 + polaroidAnim * 0.15);
          ctx.art.drawCelRect(g, -90, -86, 180, 178, 8, ctx.palette.cream);
          ctx.art.drawCelRect(g, -76, -72, 152, 116, 4, '#1B2A3C', false);
          ctx.art.drawCelText(g, 'EXCLUSIVE!!', 0, 68, 20, ctx.palette.meterRed);
          g.restore();
        }
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
