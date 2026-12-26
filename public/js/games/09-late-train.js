import { seededRandom, clamp } from './baseGame.js';

export default {
  id: 'late-train',
  title: 'Last Yamanote',
  verb: 'HOLD THE DOOR!',
  hint: 'Press & HOLD until GREEN chime, then RELEASE!',
  controlTag: 'HOLD',
  durationMs: 5900,
  modes: ['vs', 'coop', 'survival'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const totalSec = ctx.durationMs / 1000;
    const greenStart = 0.44 + rng() * 0.14;
    const greenEnd = Math.min(0.92, greenStart + (ctx.difficulty === 1 ? 0.28 : ctx.difficulty === 2 ? 0.22 : 0.17));

    let holding = false;
    let everHeld = false;
    let holdProgress = 0;
    let doorGap = 0.72;
    let finished = false;
    let passed = false;
    let enteredGreenSound = false;

    function startHold() {
      if (finished) return;
      holding = true;
      everHeld = true;
      ctx.audio.playTap(0.9);
    }

    function releaseHold() {
      if (!holding || finished) return;
      holding = false;
      finished = true;
      passed = holdProgress >= greenStart && holdProgress <= greenEnd;
      ctx.fx.hitstop(0.055);
      if (passed) {
        ctx.audio.playWin();
        ctx.fx.burst(ctx.width / 2, ctx.height * 0.5, ctx.palette.mint, 24);
        ctx.fx.popup('MADE THE TRAIN!', ctx.width / 2, ctx.height * 0.35, ctx.palette.mint, 28);
      } else {
        ctx.audio.playFail();
        ctx.fx.shake(10, 0.25);
        ctx.fx.popup(
          holdProgress < greenStart ? 'TOO EARLY!' : 'DOOR PINCHED!',
          ctx.width / 2,
          ctx.height * 0.35,
          ctx.palette.meterRed,
          26
        );
      }
      ctx.complete(passed, passed ? ctx.timeRemainingRatio() : 0);
    }

    return {
      onPointerDown() {
        startHold();
      },
      onPointerUp() {
        releaseHold();
      },
      onKeyDown(key) {
        if (key === ' ' || key === 'Enter') startHold();
      },
      onKeyUp(key) {
        if (key === ' ' || key === 'Enter') releaseHold();
      },
      update(dt) {
        if (finished) {
          doorGap = Math.max(0, doorGap - dt * 2.6);
          return;
        }
        if (holding) {
          holdProgress = Math.min(1, holdProgress + dt / (totalSec * 0.68));
          doorGap = Math.min(0.95, doorGap + dt * 1.45);
          if (!enteredGreenSound && holdProgress >= greenStart) {
            enteredGreenSound = true;
            ctx.audio.playYamanoteChime();
          }
          if (holdProgress >= 0.99) {
            releaseHold();
          }
        } else {
          doorGap = Math.max(0.18, doorGap - dt * 0.38);
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        g.fillStyle = '#182433';
        g.fillRect(0, 0, w, h);

        // Platform yellow tactile warning tiles
        g.fillStyle = ctx.palette.cabYellow;
        g.fillRect(0, h * 0.82, w, 10);

        // Yamanote steel train car
        const carY = h * 0.14;
        const carH = h * 0.68;
        ctx.art.drawCelRect(g, 18, carY, w - 36, carH, 16, '#C8D3DC');
        // Overhead glowing LED destination board
        ctx.art.drawCelRect(g, 30, carY + 12, 134, 24, 6, '#0E131A', false);
        ctx.art.drawCelText(g, '山手線 SHINJUKU', 97, carY + 24, 11, ctx.palette.amber);
        g.fillStyle = ctx.palette.mint;
        g.fillRect(21, carY + carH * 0.58, w - 42, 16);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.strokeRect(21, carY + carH * 0.58, w - 42, 16);

        const doorW = Math.min(240, w * 0.54);
        const doorH = carH * 0.84;
        const doorX = (w - doorW) / 2;
        const doorY = carY + carH - doorH;

        g.fillStyle = '#2B3E52';
        g.fillRect(doorX, doorY, doorW, doorH);

        // Sprinting commuter diving in with briefcase
        const inGreen = holdProgress >= greenStart && holdProgress <= greenEnd;
        const runnerProgress = clamp(holdProgress / greenStart, 0, 1.2);
        const rx = w * 0.1 + runnerProgress * (w * 0.4);
        const ry = doorY + doorH - 36 - Math.abs(Math.sin(ctx.elapsed * 18)) * (holding ? 10 : 0);

        g.save();
        g.translate(rx, ry);
        if (holding) g.rotate(0.14);
        g.fillStyle = ctx.palette.cabYellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, -28, 15, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#2B3B4E';
        g.fillRect(-13, -12, 26, 36);
        g.strokeRect(-13, -12, 26, 36);
        // Briefcase
        g.fillStyle = '#8C5B38';
        g.fillRect(10, 2, 16, 12);
        g.strokeRect(10, 2, 16, 12);
        g.restore();

        // Sliding doors with warning yellow inner stripe
        const leafW = (doorW * (1 - doorGap)) / 2;
        g.fillStyle = '#9BAAB8';
        g.fillRect(doorX, doorY, leafW, doorH);
        g.strokeRect(doorX, doorY, leafW, doorH);
        g.fillRect(doorX + doorW - leafW, doorY, leafW, doorH);
        g.strokeRect(doorX + doorW - leafW, doorY, leafW, doorH);
        if (leafW > 8) {
          g.fillStyle = ctx.palette.cabYellow;
          g.fillRect(doorX + leafW - 5, doorY, 5, doorH);
          g.fillRect(doorX + doorW - leafW, doorY, 5, doorH);
        }

        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.strokeRect(doorX, doorY, doorW, doorH);

        // Chime lamp
        const lampColor = inGreen
          ? ctx.palette.mint
          : holdProgress > greenEnd
            ? ctx.palette.meterRed
            : holding
              ? ctx.palette.amber
              : '#3A4A5C';
        ctx.art.drawCelRect(g, w / 2 - 102, 12, 204, 34, 10, lampColor);
        ctx.art.drawCelText(
          g,
          !everHeld
            ? 'PRESS & HOLD!'
            : inGreen
              ? 'RELEASE NOW!!'
              : holdProgress > greenEnd
                ? 'CLOSING!'
                : 'HOLDING...',
          w / 2,
          29,
          16,
          inGreen ? ctx.palette.ink : ctx.palette.cream
        );

        // Hold gauge
        const gx = 28;
        const gw = w - 56;
        const gy = h - 40;
        ctx.art.drawCelRect(g, gx, gy, gw, 24, 8, '#0F1622', false);
        g.fillStyle = 'rgba(77, 208, 162, 0.5)';
        g.fillRect(gx + greenStart * gw, gy + 2, (greenEnd - greenStart) * gw, 20);
        g.fillStyle = inGreen ? ctx.palette.mint : ctx.palette.cabYellow;
        g.fillRect(gx + 2, gy + 4, holdProgress * (gw - 4), 16);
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
