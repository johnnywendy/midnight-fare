import { seededRandom, clamp, dist } from './baseGame.js';

export default {
  id: 'crosswalk-dodge',
  title: 'Shibuya Dodge',
  verb: 'DODGE THE CROWD!',
  hint: 'Drag Kenji to weave through rainy umbrellas!',
  controlTag: 'DRAG',
  durationMs: 6200,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    let px = ctx.width * 0.5;
    let py = ctx.height * 0.78;
    let targetX = px;
    let targetY = py;
    const keys = new Set();
    let hit = false;
    let finished = false;
    let spawnTimer = 0;
    let nearMisses = 0;
    let closeFlash = 0;

    const umbrellaColors = ['#E34B42', '#3E6A7D', '#F5EFE0', '#7D5BA6', '#4DD0A2'];
    const walkers = [];

    function spawnWalker(initialY = -28) {
      const fromLeft = rng() < 0.28;
      const fromRight = !fromLeft && rng() < 0.35;
      const spd = 135 + ctx.difficulty * 42 + rng() * 60;
      if (fromLeft || fromRight) {
        walkers.push({
          x: fromLeft ? -26 : ctx.width + 26,
          y: ctx.height * (0.2 + rng() * 0.56),
          vx: (fromLeft ? 1 : -1) * spd * 0.88,
          vy: (rng() - 0.5) * 38,
          r: 22 + rng() * 6,
          color: umbrellaColors[Math.floor(rng() * umbrellaColors.length)],
          spin: rng() * Math.PI * 2,
          grazed: false,
        });
      } else {
        walkers.push({
          x: 34 + rng() * (ctx.width - 68),
          y: initialY,
          vx: (rng() - 0.5) * 42,
          vy: spd,
          r: 22 + rng() * 6,
          color: umbrellaColors[Math.floor(rng() * umbrellaColors.length)],
          spin: rng() * Math.PI * 2,
          grazed: false,
        });
      }
    }

    for (let i = 0; i < 4 + ctx.difficulty; i++) {
      spawnWalker(-10 - i * 48);
    }

    return {
      onPointerDown(x, y) {
        targetX = x;
        targetY = y;
      },
      onPointerMove(x, y, isDown) {
        if (isDown) {
          targetX = x;
          targetY = y;
        }
      },
      onKeyDown(key) {
        keys.add(key.toLowerCase());
      },
      onKeyUp(key) {
        keys.delete(key.toLowerCase());
      },
      update(dt) {
        if (closeFlash > 0) closeFlash = Math.max(0, closeFlash - dt);
        if (finished) return;

        const kSpeed = 360;
        if (keys.has('arrowleft') || keys.has('a')) targetX -= kSpeed * dt;
        if (keys.has('arrowright') || keys.has('d')) targetX += kSpeed * dt;
        if (keys.has('arrowup') || keys.has('w')) targetY -= kSpeed * dt;
        if (keys.has('arrowdown') || keys.has('s')) targetY += kSpeed * dt;

        targetX = clamp(targetX, 26, ctx.width - 26);
        targetY = clamp(targetY, 34, ctx.height - 26);
        px += (targetX - px) * Math.min(1, dt * 18);
        py += (targetY - py) * Math.min(1, dt * 18);

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnWalker(-26);
          spawnTimer = Math.max(0.24, 0.58 - ctx.difficulty * 0.11);
        }

        const playerR = 17;
        for (const u of walkers) {
          u.x += u.vx * dt;
          u.y += u.vy * dt;
          u.spin += dt * 1.4;
          const d = dist(px, py, u.x, u.y);
          if (d < playerR + u.r - 6) {
            hit = true;
            finished = true;
            ctx.fx.hitstop(0.06);
            ctx.audio.playFail();
            ctx.fx.shake(12, 0.3);
            ctx.fx.burst(px, py, ctx.palette.meterRed, 18);
            ctx.fx.popup('BUMPED!', px, py - 24, ctx.palette.meterRed, 28);
            ctx.complete(false, 0);
            break;
          } else if (!u.grazed && d < playerR + u.r + 14) {
            u.grazed = true;
            nearMisses += 1;
            closeFlash = 0.45;
            ctx.audio.playCoin(1.2);
            ctx.fx.burst((px + u.x) / 2, (py + u.y) / 2, ctx.palette.cabYellow, 6);
            ctx.fx.popup('CLOSE!', px, py - 24, ctx.palette.cabYellow, 18);
          }
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Wet Shibuya scramble asphalt
        g.fillStyle = '#192330';
        g.fillRect(0, 0, w, h);

        // Glowing Shibuya neon billboard wash along top & bottom edges
        const topGlow = g.createLinearGradient(0, 0, 0, 80);
        topGlow.addColorStop(0, 'rgba(240, 190, 66, 0.22)');
        topGlow.addColorStop(1, 'rgba(240, 190, 66, 0)');
        g.fillStyle = topGlow;
        g.fillRect(0, 0, w, 80);

        // Iconic criss-cross diagonal Shibuya zebra stripes
        g.save();
        g.fillStyle = 'rgba(245, 239, 224, 0.16)';
        g.translate(w / 2, h / 2);
        g.rotate(-0.26);
        for (let sx = -w; sx < w; sx += 54) g.fillRect(sx, -h, 24, h * 2);
        g.rotate(0.52);
        g.fillStyle = 'rgba(245, 239, 224, 0.08)';
        for (let sx = -w; sx < w; sx += 64) g.fillRect(sx, -h, 20, h * 2);
        g.restore();

        // Ambient rain puddle ripples
        g.strokeStyle = 'rgba(141, 167, 201, 0.24)';
        g.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const rp = (ctx.elapsed * 0.9 + i * 0.37) % 1;
          const rx = ((i * 197 + 90) % Math.max(120, w - 60)) + 30;
          const ry = ((i * 131 + 70) % Math.max(120, h - 60)) + 30;
          g.globalAlpha = (1 - rp) * 0.42;
          g.beginPath();
          g.arc(rx, ry, 6 + rp * 26, 0, Math.PI * 2);
          g.stroke();
        }
        g.globalAlpha = 1;

        // Player: Kenji the Shiba Courier weaving through the crowd!
        g.save();
        g.translate(px, py);
        // Golden glowing ring around Kenji so player ALWAYS spots themselves instantly!
        g.fillStyle = 'rgba(240, 190, 66, 0.3)';
        g.beginPath();
        g.arc(0, 0, 26, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = hit ? ctx.palette.meterRed : ctx.palette.cabYellow;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(0, 0, 22, 0, Math.PI * 2);
        g.stroke();
        const kenjiExpr = hit ? 'shocked' : closeFlash > 0 ? 'hyped' : 'cool';
        ctx.cast.drawHeadToken(g, 'shiba', kenjiExpr, 0, 0, 19);
        g.restore();

        // Commuters with cel-shaded umbrellas
        for (const u of walkers) {
          g.save();
          g.translate(u.x, u.y);
          g.fillStyle = 'rgba(10,14,20,0.42)';
          g.beginPath();
          g.arc(5, 6, u.r, 0, Math.PI * 2);
          g.fill();

          g.rotate(u.spin);
          g.fillStyle = u.color;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(0, 0, u.r, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          g.lineWidth = 2;
          for (let s = 0; s < 6; s++) {
            const a = (s / 6) * Math.PI * 2;
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(Math.cos(a) * u.r, Math.sin(a) * u.r);
            g.stroke();
          }
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.arc(0, 0, 3.5, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }

        // Shibuya Crossing LED Walk Signal badge at top-left
        ctx.art.drawCelRect(g, 12, 12, 86, 30, 8, '#0D131C', false);
        ctx.art.drawCelText(g, '渋谷 WALK', 55, 27, 13, ctx.palette.mint);

        ctx.art.drawCelText(
          g,
          nearMisses > 0 ? `CLOSE CALLS ×${nearMisses}` : 'DRAG KENJI TO DODGE!',
          w / 2,
          26,
          17,
          nearMisses > 0 ? ctx.palette.cabYellow : ctx.palette.cream
        );
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.audio.playWin();
          ctx.fx.burst(px, py, ctx.palette.mint, 18);
          ctx.fx.popup('CLEAR!', px, py - 24, ctx.palette.mint, 28);
          ctx.complete(true, Math.min(1, 0.55 + nearMisses * 0.08));
        }
      },
      destroy() {},
    };
  },
};
