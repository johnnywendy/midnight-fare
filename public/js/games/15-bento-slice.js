import { seededRandom, dist } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'bento-slice',
  title: 'Midnight Sushi',
  verb: 'SLICE THE ROLLS!',
  hint: 'Swipe across sushi rolls — dodge green wasabi bombs!',
  controlTag: 'SWIPE',
  durationMs: 6300,
  modes: ['vs', 'coop', 'survival'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const goalSlices = 3 + ctx.difficulty;
    let sliced = 0;
    let finished = false;
    let dragging = false;
    let bladeTrail = [];
    let spawnTimer = 0.15;
    const items = []; // { x, y, vx, vy, r, kind: 'sushi'|'wasabi', fill, sliced, rot, vrot }
    const halves = [];

    function launchItem() {
      const isWasabi = rng() < (ctx.difficulty === 1 ? 0.22 : 0.3);
      const fromLeft = rng() < 0.5;
      const startX = fromLeft
        ? ctx.width * (0.16 + rng() * 0.28)
        : ctx.width * (0.56 + rng() * 0.28);
      items.push({
        x: startX,
        y: ctx.height + 26,
        vx: (fromLeft ? 1 : -1) * (55 + rng() * 95),
        vy: -(ctx.height * 0.92 + 190 + rng() * 110),
        r: isWasabi ? 26 : 30,
        kind: isWasabi ? 'wasabi' : 'sushi',
        fill: rng() < 0.5 ? '#E34B42' : '#F29F38',
        sliced: false,
        rot: rng() * Math.PI,
        vrot: (rng() - 0.5) * 4,
      });
    }

    function slashAt(x, y) {
      if (finished) return;
      bladeTrail.push({ x, y, life: 0.22 });
      for (const it of items) {
        if (it.sliced) continue;
        if (dist(x, y, it.x, it.y) < it.r + 18) {
          it.sliced = true;
          if (it.kind === 'wasabi') {
            finished = true;
            ctx.fx.hitstop(0.07);
            ctx.audio.playFail();
            ctx.fx.shake(14, 0.32);
            ctx.fx.burst(it.x, it.y, '#6AE05E', 22);
            ctx.fx.popup('SPICY!!', it.x, it.y - 24, '#6AE05E', 32);
            ctx.complete(false, 0);
            return;
          }
          sliced += 1;
          ctx.fx.hitstop(0.035);
          ctx.audio.playSlash();
          ctx.audio.playCoin(0.95 + sliced * 0.1);
          ctx.fx.burst(it.x, it.y, it.fill, 12);
          ctx.fx.popup('SLICE!', it.x, it.y - 24, ctx.palette.cabYellow, 24);
          // Spawn two flying sushi halves
          halves.push(
            { x: it.x - 10, y: it.y, vx: it.vx - 95, vy: it.vy - 40, r: it.r * 0.72, fill: it.fill, life: 0.7 },
            { x: it.x + 10, y: it.y, vx: it.vx + 95, vy: it.vy - 20, r: it.r * 0.72, fill: it.fill, life: 0.7 }
          );

          if (sliced >= goalSlices && !finished) {
            finished = true;
            ctx.audio.playWin();
            ctx.fx.popup('OMAKASE!!', ctx.width / 2, ctx.height * 0.35, ctx.palette.mint, 32);
            ctx.complete(true, ctx.timeRemainingRatio());
          }
        }
      }
    }

    return {
      onPointerDown(x, y) {
        dragging = true;
        slashAt(x, y);
      },
      onPointerMove(x, y, isDown) {
        if (isDown || dragging) slashAt(x, y);
      },
      onPointerUp() {
        dragging = false;
      },
      update(dt) {
        for (let i = bladeTrail.length - 1; i >= 0; i--) {
          bladeTrail[i].life -= dt;
          if (bladeTrail[i].life <= 0) bladeTrail.splice(i, 1);
        }

        if (!finished) {
          spawnTimer -= dt;
          if (spawnTimer <= 0) {
            launchItem();
            if (rng() < 0.4) launchItem();
            spawnTimer = Math.max(0.45, 0.78 - ctx.difficulty * 0.08);
          }
        }

        const gravity = 580;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.x += it.vx * dt;
          it.y += it.vy * dt;
          it.vy += gravity * dt;
          it.rot += it.vrot * dt;
          if (it.y > ctx.height + 80) items.splice(i, 1);
        }

        for (let i = halves.length - 1; i >= 0; i--) {
          const hf = halves[i];
          hf.life -= dt;
          hf.x += hf.vx * dt;
          hf.y += hf.vy * dt;
          hf.vy += gravity * dt;
          if (hf.life <= 0) halves.splice(i, 1);
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Warm late-night cypress sushi counter backdrop
        g.fillStyle = '#202B3A';
        g.fillRect(0, 0, w, h);
        // Bamboo mat slats
        g.fillStyle = '#334354';
        for (let sy = 54; sy < h - 20; sy += 26) {
          g.fillRect(16, sy, w - 32, 12);
        }

        // Flying sliced sushi halves
        for (const hf of halves) {
          g.save();
          g.globalAlpha = Math.min(1, hf.life * 2);
          g.fillStyle = ctx.palette.cream;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(hf.x, hf.y, hf.r, 0, Math.PI);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = hf.fill;
          g.beginPath();
          g.arc(hf.x, hf.y, hf.r * 0.45, 0, Math.PI);
          g.fill();
          g.restore();
        }

        // Active sushi rolls & wasabi bombs
        for (const it of items) {
          if (it.sliced) continue;
          g.save();
          g.translate(it.x, it.y);
          g.rotate(it.rot);
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          if (it.kind === 'sushi') {
            // Nori outer ring
            g.fillStyle = '#1E332E';
            g.beginPath();
            g.arc(0, 0, it.r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            // Rice inner
            g.fillStyle = ctx.palette.cream;
            g.beginPath();
            g.arc(0, 0, it.r * 0.78, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            // Salmon / Tuna center
            g.fillStyle = it.fill;
            roundRect(g, -it.r * 0.38, -it.r * 0.38, it.r * 0.76, it.r * 0.76, 6);
            g.fill();
            g.stroke();
          } else {
            // Spicy Wasabi Bomb (spiky neon green lump with X!)
            g.fillStyle = '#5FD156';
            g.beginPath();
            g.arc(0, 0, it.r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.art.drawCelText(g, '✕', 0, 2, 24, ctx.palette.ink);
          }
          g.restore();
        }

        // Katana swipe slash trail
        if (bladeTrail.length > 1) {
          g.save();
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.strokeStyle = ctx.palette.cream;
          g.lineWidth = 9;
          g.beginPath();
          g.moveTo(bladeTrail[0].x, bladeTrail[0].y);
          for (let i = 1; i < bladeTrail.length; i++) g.lineTo(bladeTrail[i].x, bladeTrail[i].y);
          g.stroke();
          g.strokeStyle = ctx.palette.cabYellow;
          g.lineWidth = 4;
          g.stroke();
          g.restore();
        }

        ctx.art.drawCelRect(g, w / 2 - 96, 12, 192, 34, 10, '#101621');
        ctx.art.drawCelText(g, `SLICED ${sliced} / ${goalSlices}`, w / 2, 29, 17, ctx.palette.cabYellow);
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(sliced >= goalSlices, 0);
        }
      },
      destroy() {},
    };
  },
};
