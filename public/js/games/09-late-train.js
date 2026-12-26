import { seededRandom, clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'late-train',
  title: 'Last Yamanote',
  verb: 'HOLD THE DOOR!',
  hint: 'Press & HOLD until GREEN chime, then RELEASE!',
  controlTag: 'HOLD',
  durationMs: 5900,
  modes: ['vs', 'coop', 'survival', 'endless'],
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

        // Midnight Shinjuku station platform
        g.fillStyle = '#182433';
        g.fillRect(0, 0, w, h);

        // Platform ceiling light bar
        g.fillStyle = 'rgba(245, 239, 224, 0.12)';
        g.fillRect(0, 0, w, h * 0.12);

        // Platform yellow tactile braille warning tiles
        g.fillStyle = ctx.palette.cabYellow;
        g.fillRect(0, h * 0.82, w, 10);
        g.fillStyle = 'rgba(18, 21, 28, 0.3)';
        for (let bx = 6; bx < w; bx += 18) g.fillRect(bx, h * 0.82 + 3, 8, 4);

        // Brushed stainless-steel JR Yamanote train car
        const carY = h * 0.14;
        const carH = h * 0.68;
        ctx.art.drawCelRect(g, 16, carY, w - 32, carH, 16, '#C8D3DC');
        // Stainless-steel corrugation lines
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(22, carY + 8, w - 44, 6);

        // Overhead glowing LED destination board
        ctx.art.drawCelRect(g, 28, carY + 14, 134, 24, 6, '#0E131A', false);
        ctx.art.drawCelText(g, '山手線 SHINJUKU', 95, carY + 26, 11, ctx.palette.amber);

        // Right-side lit train window with Hana waving inside!
        const doorW = Math.min(220, w * 0.48);
        const doorH = carH * 0.84;
        const doorX = (w - doorW) / 2;
        const doorY = carY + carH - doorH;

        const rightWinX = doorX + doorW + 18;
        const rightWinW = w - 34 - rightWinX;
        if (rightWinW > 64) {
          ctx.art.drawCelRect(g, rightWinX, carY + 46, rightWinW, carH * 0.36, 10, '#2B3E52', false);
          ctx.cast.drawHeadToken(
            g,
            'alpaca',
            finished ? (passed ? 'hyped' : 'shocked') : holding ? 'happy' : 'idle',
            rightWinX + rightWinW / 2,
            carY + 46 + carH * 0.2,
            Math.min(24, rightWinW * 0.26)
          );
        }

        // Iconic lime-mint Yamanote band
        g.fillStyle = ctx.palette.mint;
        g.fillRect(19, carY + carH * 0.58, w - 38, 16);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.strokeRect(19, carY + carH * 0.58, w - 38, 16);

        // Warm lit train interior inside doorway
        g.fillStyle = '#2B3E52';
        g.fillRect(doorX, doorY, doorW, doorH);
        // Hanging train strap handles inside doorway
        g.strokeStyle = 'rgba(245,239,224,0.45)';
        g.lineWidth = 2.5;
        for (let sx = doorX + 36; sx < doorX + doorW - 24; sx += 44) {
          g.beginPath();
          g.moveTo(sx, doorY);
          g.lineTo(sx, doorY + 24);
          g.stroke();
          g.beginPath();
          g.arc(sx, doorY + 32, 8, 0, Math.PI * 2);
          g.stroke();
        }

        // Sprinting Kenji diving through the doors with his briefcase!
        const inGreen = holdProgress >= greenStart && holdProgress <= greenEnd;
        const runnerProgress = clamp(holdProgress / greenStart, 0, 1.18);
        const rx = w * 0.11 + runnerProgress * (w * 0.39);
        const ry = doorY + doorH - 36 - Math.abs(Math.sin(ctx.elapsed * 18)) * (holding ? 10 : 0);

        g.save();
        g.translate(rx, ry);
        if (holding) g.rotate(0.14);
        g.fillStyle = '#E34B42';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        roundRect(g, -14, -10, 28, 36, 7);
        g.fill();
        g.stroke();
        // Briefcase
        g.fillStyle = '#8C5B38';
        roundRect(g, 11, 4, 16, 13, 3);
        g.fill();
        g.stroke();
        const kenjiExpr = finished ? (passed ? 'hyped' : 'shocked') : inGreen ? 'happy' : 'shocked';
        ctx.cast.drawHeadToken(g, 'shiba', kenjiExpr, 0, -26, 18);
        g.restore();

        // Sliding steel doors with glass windows & yellow safety stripes
        const leafW = (doorW * (1 - doorGap)) / 2;
        for (const lx of [doorX, doorX + doorW - leafW]) {
          g.fillStyle = '#9BAAB8';
          g.fillRect(lx, doorY, leafW, doorH);
          g.strokeRect(lx, doorY, leafW, doorH);
          if (leafW > 22) {
            g.fillStyle = '#2B3E52';
            g.fillRect(lx + 6, doorY + 14, leafW - 12, doorH * 0.44);
            g.strokeRect(lx + 6, doorY + 14, leafW - 12, doorH * 0.44);
          }
        }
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
        ctx.art.drawCelRect(g, w / 2 - 102, 10, 204, 34, 10, lampColor);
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
          27,
          16,
          inGreen ? ctx.palette.ink : ctx.palette.cream
        );

        // Hold gauge
        const gx = 28;
        const gw = w - 56;
        const gy = h - 38;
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
