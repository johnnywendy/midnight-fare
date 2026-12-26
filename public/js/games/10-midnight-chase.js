import { seededRandom, clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

/**
 * BOSS #1: High-stakes Tokyo Shuto Expressway Chase!
 * Dodge traffic cones across 3 lanes while hitting Gold Boosts to shake the chasing black sedan.
 */
export default {
  id: 'midnight-chase',
  title: 'Midnight Escape',
  verb: 'SHAKE THE TAIL!',
  hint: 'Steer lanes, dodge cones & hit GOLD BOOSTS!',
  controlTag: 'BOSS',
  durationMs: 10800,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: true,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    let laneX = 1;
    let carLanePos = 1;
    let escapePct = 18;
    let finished = false;
    let speed = 350;
    let turboTimer = 0;
    let spawnTimer = 0.22;
    let coopBucket = 0;
    let hitFlash = 0;

    const entities = [];

    function spawnRow() {
      const boostLane = Math.floor(rng() * 3);
      const coneLane = (boostLane + 1 + Math.floor(rng() * 2)) % 3;
      entities.push({ lane: boostLane, y: -40, kind: 'boost', hit: false });
      entities.push({ lane: coneLane, y: -40, kind: 'cone', hit: false });
      if (rng() < 0.44) {
        const thirdLane = 3 - boostLane - coneLane;
        entities.push({ lane: thirdLane, y: -40, kind: 'cone', hit: false });
      }
    }

    function setLaneFromX(x) {
      const roadW = Math.min(390, ctx.width * 0.82);
      const roadX = (ctx.width - roadW) / 2;
      const rel = clamp((x - roadX) / roadW, 0, 0.999);
      laneX = Math.floor(rel * 3);
    }

    function addEscape(delta) {
      escapePct = clamp(escapePct + delta, 0, 100);
      if (ctx.mode === 'coop' && delta > 0) {
        coopBucket += delta;
        if (coopBucket >= 6) {
          ctx.reportCoopProgress(Math.round(coopBucket));
          coopBucket = 0;
        }
      }
      if (escapePct >= 100 && !finished) {
        finished = true;
        if (ctx.mode === 'coop' && coopBucket > 0) {
          ctx.reportCoopProgress(Math.round(coopBucket));
          coopBucket = 0;
        }
        ctx.fx.hitstop(0.065);
        ctx.audio.playWin();
        ctx.fx.burst(ctx.width / 2, ctx.height * 0.4, ctx.palette.mint, 30);
        ctx.fx.popup('ESCAPED!!', ctx.width / 2, ctx.height * 0.35, ctx.palette.mint, 34);
        if (ctx.mode !== 'coop') {
          ctx.complete(true, ctx.timeRemainingRatio());
        }
      }
    }

    return {
      onPointerDown(x) {
        setLaneFromX(x);
      },
      onPointerMove(x, _y, isDown) {
        if (isDown) setLaneFromX(x);
      },
      onKeyDown(key) {
        const k = key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') laneX = Math.max(0, laneX - 1);
        if (k === 'arrowright' || k === 'd') laneX = Math.min(2, laneX + 1);
      },
      update(dt) {
        if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt);
        if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - dt);
        carLanePos += (laneX - carLanePos) * Math.min(1, dt * 18);

        if (finished && ctx.mode !== 'coop') return;

        const curSpeed = speed + (turboTimer > 0 ? 180 : 0);
        addEscape(dt * (turboTimer > 0 ? 7.5 : 4.5));

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnRow();
          spawnTimer = 0.7;
        }

        const carY = ctx.height * 0.72;
        for (let i = entities.length - 1; i >= 0; i--) {
          const e = entities[i];
          e.y += curSpeed * dt;

          if (!e.hit && Math.abs(e.y - carY) < 34 && Math.abs(e.lane - carLanePos) < 0.44) {
            e.hit = true;
            const roadW = Math.min(390, ctx.width * 0.82);
            const roadX = (ctx.width - roadW) / 2;
            const ex = roadX + (e.lane + 0.5) * (roadW / 3);

            if (e.kind === 'boost') {
              turboTimer = 0.55;
              ctx.audio.playCoin(1.3);
              ctx.fx.burst(ex, carY, ctx.palette.cabYellow, 16);
              ctx.fx.popup('TURBO!!', ex, carY - 32, ctx.palette.cabYellow, 24);
              addEscape(14);
            } else {
              hitFlash = 0.35;
              turboTimer = 0;
              ctx.fx.hitstop(0.05);
              ctx.audio.playFail();
              ctx.fx.shake(11, 0.25);
              ctx.fx.burst(ex, carY, ctx.palette.meterRed, 16);
              ctx.fx.popup('CRASH!', ex, carY - 30, ctx.palette.meterRed, 24);
              escapePct = Math.max(6, escapePct - 16);
            }
          }

          if (e.y > ctx.height + 60) {
            entities.splice(i, 1);
          }
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        g.fillStyle = '#0F1724';
        g.fillRect(0, 0, w, h);

        const roadW = Math.min(390, w * 0.82);
        const roadX = (w - roadW) / 2;
        const laneW = roadW / 3;

        g.fillStyle = '#1E2836';
        g.fillRect(roadX, 0, roadW, h);
        g.fillStyle = ctx.palette.amber;
        g.fillRect(roadX - 6, 0, 6, h);
        g.fillRect(roadX + roadW, 0, 6, h);

        const curSpeed = speed + (turboTimer > 0 ? 180 : 0);
        const dashOffset = (ctx.elapsed * curSpeed) % 64;
        g.fillStyle = 'rgba(245, 239, 224, 0.45)';
        for (let l = 1; l <= 2; l++) {
          const lx = roadX + l * laneW - 3;
          for (let y = -64 + dashOffset; y < h + 64; y += 64) {
            g.fillRect(lx, y, 6, 30);
          }
        }

        if (turboTimer > 0) {
          ctx.art.drawSpeedlines(g, w, h, 0.24, ctx.palette.cabYellow);
        }

        for (const e of entities) {
          if (e.hit) continue;
          const ex = roadX + (e.lane + 0.5) * laneW;
          if (e.kind === 'boost') {
            g.save();
            g.translate(ex, e.y);
            g.fillStyle = ctx.palette.cabYellow;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(0, -22);
            g.lineTo(22, 8);
            g.lineTo(8, 8);
            g.lineTo(8, 22);
            g.lineTo(-8, 22);
            g.lineTo(-8, 8);
            g.lineTo(-22, 8);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
          } else {
            g.save();
            g.translate(ex, e.y);
            g.fillStyle = ctx.palette.meterRed;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(0, -20);
            g.lineTo(18, 16);
            g.lineTo(-18, 16);
            g.closePath();
            g.fill();
            g.stroke();
            g.fillStyle = ctx.palette.cream;
            g.fillRect(-9, 0, 18, 6);
            g.restore();
          }
        }

        const carX = roadX + (carLanePos + 0.5) * laneW;
        const carY = h * 0.72;
        const tilt = clamp((laneX - carLanePos) * 0.24, -0.22, 0.22);
        drawTopDownCar(
          g,
          carX,
          carY,
          hitFlash > 0 ? ctx.palette.meterRed : ctx.palette.cabYellow,
          true,
          ctx.palette,
          tilt,
          turboTimer > 0
        );

        // Chasing mysterious black sedan with high-beam flash
        const chaserY = carY + 62 + (escapePct / 100) * 140;
        const chaserX = carX + Math.sin(ctx.elapsed * 3.8) * 14;
        drawTopDownCar(g, chaserX, chaserY, '#1C222D', false, ctx.palette, 0, false);

        // Goro intense driver inset on left side of expressway (desktop & tablet)
        if (w > 460) {
          const goroExpr = hitFlash > 0 ? 'shocked' : turboTimer > 0 || finished ? 'hyped' : 'cool';
          ctx.cast.drawInset(g, 'walrus', goroExpr, 12, 12, 62, {
            tilt: -0.04,
            label: 'GORO',
          });
          // Green Shuto Expressway highway shield on right
          ctx.art.drawCelRect(g, w - 104, 12, 92, 40, 8, '#1E6B4B');
          ctx.art.drawCelText(g, '首都高', w - 58, 25, 13, ctx.palette.cream);
          ctx.art.drawCelText(g, 'C1 LOOP', w - 58, 41, 10, ctx.palette.cabYellow);
        }

        // Escape progress meter
        const barW = Math.min(310, w - 44);
        const bx = (w - barW) / 2;
        ctx.art.drawCelRect(g, bx, 12, barW, 28, 10, '#101621');
        g.fillStyle = escapePct >= 100 ? ctx.palette.mint : ctx.palette.cabYellow;
        roundRect(g, bx + 4, 16, (barW - 8) * (escapePct / 100), 20, 6);
        g.fill();
        ctx.art.drawCelText(g, `ESCAPE ${Math.round(escapePct)}%`, w / 2, 27, 14, ctx.palette.cream);
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(escapePct >= 85, 0);
        }
      },
      destroy() {},
    };
  },
};

function drawTopDownCar(g, x, y, bodyColor, isTaxi, palette, tilt = 0, turbo = false) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);

  if (turbo) {
    g.fillStyle = palette.amber;
    g.beginPath();
    g.moveTo(-10, 34);
    g.lineTo(-4, 62 + Math.random() * 14);
    g.lineTo(2, 34);
    g.closePath();
    g.fill();
    g.fillStyle = palette.cabYellow;
    g.beginPath();
    g.moveTo(2, 34);
    g.lineTo(8, 56 + Math.random() * 14);
    g.lineTo(14, 34);
    g.closePath();
    g.fill();
  }

  const beam = g.createLinearGradient(0, -34, 0, -110);
  beam.addColorStop(0, isTaxi ? 'rgba(242, 184, 75, 0.36)' : 'rgba(227, 75, 66, 0.5)');
  beam.addColorStop(1, 'rgba(242, 184, 75, 0)');
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(-18, -32);
  g.lineTo(-34, -108);
  g.lineTo(34, -108);
  g.lineTo(18, -32);
  g.closePath();
  g.fill();

  g.fillStyle = bodyColor;
  g.strokeStyle = palette.ink;
  g.lineWidth = 3;
  roundRect(g, -22, -34, 44, 68, 10);
  g.fill();
  g.stroke();

  g.fillStyle = '#243D4B';
  roundRect(g, -16, -16, 32, 14, 4);
  g.fill();
  g.stroke();
  roundRect(g, -15, 10, 30, 10, 3);
  g.fill();
  g.stroke();

  if (isTaxi) {
    g.fillStyle = palette.cream;
    roundRect(g, -9, -1, 18, 8, 3);
    g.fill();
    g.stroke();
  }
  g.restore();
}
