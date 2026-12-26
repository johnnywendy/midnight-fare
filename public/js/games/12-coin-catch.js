import { seededRandom, clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'coin-catch',
  title: 'Tip Rain',
  verb: 'CATCH THE TIPS!',
  hint: 'Drag Goro’s cabbie cap to catch ¥500 gold coins!',
  controlTag: 'DRAG',
  durationMs: 6400,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const goalCoins = 4 + ctx.difficulty;
    let capX = ctx.width / 2;
    let targetX = capX;
    let caught = 0;
    let finished = false;
    let spawnTimer = 0.1;
    let capBounce = 0;
    let bootHitTimer = 0;
    const keys = new Set();
    const drops = [];

    function spawnDrop() {
      const isBad = rng() < (ctx.difficulty === 1 ? 0.2 : 0.28);
      drops.push({
        x: 36 + rng() * (ctx.width - 72),
        y: -24,
        vy: 190 + ctx.difficulty * 45 + rng() * 80,
        kind: isBad ? 'boot' : 'coin',
        rot: rng() * Math.PI * 2,
        vrot: (rng() - 0.5) * 6,
      });
    }

    return {
      onPointerDown(x) {
        targetX = x;
      },
      onPointerMove(x, _y, isDown) {
        if (isDown) targetX = x;
      },
      onKeyDown(key) {
        keys.add(key.toLowerCase());
      },
      onKeyUp(key) {
        keys.delete(key.toLowerCase());
      },
      update(dt) {
        if (bootHitTimer > 0) bootHitTimer = Math.max(0, bootHitTimer - dt);
        const kSpeed = 420;
        if (keys.has('arrowleft') || keys.has('a')) targetX -= kSpeed * dt;
        if (keys.has('arrowright') || keys.has('d')) targetX += kSpeed * dt;
        targetX = clamp(targetX, 48, ctx.width - 48);
        capX += (targetX - capX) * Math.min(1, dt * 18);
        capBounce *= Math.pow(0.001, dt);

        if (finished && ctx.mode !== 'coop') return;

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnDrop();
          spawnTimer = Math.max(0.28, 0.54 - ctx.difficulty * 0.08);
        }

        const capY = ctx.height * 0.78;
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += d.vy * dt;
          d.rot += d.vrot * dt;

          if (Math.abs(d.y - capY) < 30 && Math.abs(d.x - capX) < 54) {
            drops.splice(i, 1);
            if (d.kind === 'coin') {
              caught += 1;
              capBounce = 0.24;
              ctx.audio.playCoin(0.95 + caught * 0.08);
              ctx.fx.burst(d.x, capY - 10, ctx.palette.cabYellow, 10);
              ctx.fx.popup('+¥500!', d.x, capY - 28, ctx.palette.cabYellow, 22);
              if (ctx.mode === 'coop') {
                ctx.reportCoopProgress(1);
              }
              if (caught >= goalCoins && !finished) {
                finished = true;
                ctx.fx.hitstop(0.05);
                ctx.audio.playWin();
                ctx.fx.popup('BIG TIPPER!!', ctx.width / 2, ctx.height * 0.4, ctx.palette.mint, 30);
                if (ctx.mode !== 'coop') {
                  ctx.complete(true, ctx.timeRemainingRatio());
                }
              }
            } else {
              caught = Math.max(0, caught - 1);
              bootHitTimer = 0.6;
              ctx.audio.playFail();
              ctx.fx.shake(9, 0.22);
              ctx.fx.burst(d.x, capY, ctx.palette.meterRed, 12);
              ctx.fx.popup('SOGGY BOOT!', d.x, capY - 28, ctx.palette.meterRed, 22);
            }
            continue;
          }

          if (d.y > ctx.height + 40) {
            drops.splice(i, 1);
          }
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed * 0.3, 0.25);

        // Falling ¥500 coins & soggy boots
        for (const d of drops) {
          g.save();
          g.translate(d.x, d.y);
          g.rotate(d.rot);
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          if (d.kind === 'coin') {
            // Golden gleam aura
            g.fillStyle = 'rgba(240, 190, 66, 0.25)';
            g.beginPath();
            g.arc(0, 0, 24, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = ctx.palette.cabYellow;
            g.beginPath();
            g.arc(0, 0, 18, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = ctx.palette.cream;
            g.beginPath();
            g.arc(0, 0, 12, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = ctx.palette.ink;
            g.font = `800 15px 'JetBrains Mono', monospace`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText('¥', 0, 1);
          } else {
            g.fillStyle = '#52404B';
            roundRect(g, -12, -16, 16, 26, 4);
            g.fill();
            g.stroke();
            roundRect(g, -12, 2, 28, 12, 5);
            g.fill();
            g.stroke();
          }
          g.restore();
        }

        // Goro holding his inverted cabbie cap cleanly above his head!
        const capY = h * 0.69;
        g.save();
        g.translate(capX, capY);
        g.scale(1 + capBounce * 0.4, 1 - capBounce * 0.3);
        g.fillStyle = '#2A3442';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(0, -2, 42, 0, Math.PI);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.cabYellow;
        roundRect(g, -14, 10, 28, 10, 3);
        g.fill();
        g.stroke();
        g.fillStyle = '#19202B';
        roundRect(g, -48, -6, 96, 10, 5);
        g.fill();
        g.stroke();
        g.restore();

        const goroExpr = finished ? 'hyped' : bootHitTimer > 0 ? 'shocked' : capBounce > 0.08 ? 'happy' : 'cool';
        ctx.cast.drawHeadToken(g, 'walrus', goroExpr, capX, capY + 62, 23);

        // Top coin counter
        ctx.art.drawCelRect(g, w / 2 - 90, 14, 180, 34, 10, '#101621');
        ctx.art.drawCelText(
          g,
          ctx.mode === 'coop' ? `TIPS ×${caught}` : `TIPS ${caught} / ${goalCoins}`,
          w / 2,
          31,
          17,
          ctx.palette.cabYellow
        );
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(caught >= goalCoins, 0);
        }
      },
      destroy() {},
    };
  },
};
