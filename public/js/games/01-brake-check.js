import { seededRandom, clamp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'brake-check',
  title: 'Brake Check',
  verb: 'STOP AT THE LINE!',
  hint: 'Tap anywhere to brake inside the gold zone',
  controlTag: 'TAP',
  durationMs: 5800,
  modes: ['vs', 'coop'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const zoneWidthRatio = ctx.difficulty === 1 ? 0.25 : ctx.difficulty === 2 ? 0.2 : 0.16;
    const zoneCenterRatio = 0.64 + rng() * 0.14;
    const baseSpeed = 0.34 + ctx.difficulty * 0.08;

    let carXRatio = 0.08;
    let speed = baseSpeed;
    let braking = false;
    let settled = false;
    let passed = false;

    function triggerBrake() {
      if (braking || settled) return;
      braking = true;
      ctx.audio.playHorn();
      ctx.fx.shake(6, 0.18);
      const px = carXRatio * ctx.width;
      const py = ctx.height * 0.72;
      ctx.fx.burst(px + 30, py + 15, ctx.palette.meterRed, 10);
    }

    return {
      onPointerDown() {
        triggerBrake();
      },
      onKeyDown(key) {
        if (key === ' ' || key === 'Enter') triggerBrake();
      },
      update(dt) {
        if (settled) return;
        if (braking) {
          speed = Math.max(0, speed - dt * 1.65);
          carXRatio += speed * dt;
          if (speed <= 0.002) {
            settled = true;
            const half = zoneWidthRatio / 2;
            const frontBumper = carXRatio + 0.07;
            passed =
              frontBumper >= zoneCenterRatio - half &&
              frontBumper <= zoneCenterRatio + half;

            const px = frontBumper * ctx.width;
            const py = ctx.height * 0.6;
            if (passed) {
              ctx.audio.playWin();
              ctx.fx.burst(px, py, ctx.palette.mint, 18);
              ctx.fx.popup('SMOOTH STOP!', px, py - 24, ctx.palette.mint, 28);
            } else {
              ctx.audio.playFail();
              ctx.fx.shake(10, 0.28);
              ctx.fx.popup(
                frontBumper < zoneCenterRatio - half ? 'TOO SHORT!' : 'OVERSHOT!',
                clamp(px, 100, ctx.width - 100),
                py - 24,
                ctx.palette.meterRed,
                28
              );
            }
            ctx.complete(passed, passed ? ctx.timeRemainingRatio() : 0);
          }
        } else {
          carXRatio += speed * dt;
          if (carXRatio > 0.96) {
            settled = true;
            passed = false;
            ctx.audio.playFail();
            ctx.fx.shake(10, 0.25);
            ctx.fx.popup('RAN THE RED!', ctx.width * 0.65, ctx.height * 0.5, ctx.palette.meterRed, 28);
            ctx.complete(false, 0);
          }
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed, braking ? speed * 2.2 : 1.1);

        const roadY = h * 0.72;
        const zoneW = w * zoneWidthRatio;
        const zoneX = w * zoneCenterRatio - zoneW / 2;

        // Traffic light pole at end of crosswalk
        const poleX = zoneX + zoneW + 18;
        g.fillStyle = '#19222E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(poleX, roadY - 145, 10, 148);
        g.strokeRect(poleX, roadY - 145, 10, 148);

        // Signal box
        ctx.art.drawCelRect(g, poleX - 24, roadY - 154, 40, 74, 8, '#1E2736');
        // Glowing red light
        g.fillStyle = ctx.palette.meterRed;
        g.beginPath();
        g.arc(poleX - 4, roadY - 132, 10, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(227, 75, 66, 0.35)';
        g.beginPath();
        g.arc(poleX - 4, roadY - 132, 22, 0, Math.PI * 2);
        g.fill();
        // Dim amber/green
        g.fillStyle = '#332C22';
        g.beginPath();
        g.arc(poleX - 4, roadY - 102, 8, 0, Math.PI * 2);
        g.fill();

        // Golden Stop Zone on wet asphalt
        g.save();
        g.fillStyle = settled
          ? passed
            ? 'rgba(77, 208, 162, 0.4)'
            : 'rgba(227, 75, 66, 0.32)'
          : 'rgba(240, 190, 66, 0.32)';
        g.fillRect(zoneX, roadY + 2, zoneW, h - roadY - 2);
        g.strokeStyle = settled
          ? passed
            ? ctx.palette.mint
            : ctx.palette.meterRed
          : ctx.palette.cabYellow;
        g.lineWidth = 4;
        g.strokeRect(zoneX, roadY + 4, zoneW, h - roadY - 8);

        // Zebra crosswalk stripes right after stop zone
        g.fillStyle = 'rgba(245, 239, 224, 0.72)';
        for (let sy = roadY + 12; sy < h - 12; sy += 22) {
          g.fillRect(zoneX + zoneW + 6, sy, 34, 11);
        }
        g.restore();

        // Stop Zone label
        ctx.art.drawCelText(g, 'STOP ZONE', zoneX + zoneW / 2, roadY - 22, 18, ctx.palette.cabYellow);

        // Taxi
        const cabScale = clamp(w / 720, 0.62, 1.02);
        ctx.art.drawTaxiSide(g, carXRatio * w, roadY + 18, cabScale, braking ? 0 : ctx.elapsed, braking);

        // Big touch-friendly brake pedal hint
        if (!braking) {
          const bw = Math.min(200, w * 0.48);
          const bx = (w - bw) / 2;
          const by = 26;
          ctx.art.drawCelRect(g, bx, by, bw, 46, 12, ctx.palette.meterRed);
          ctx.art.drawCelText(g, 'TAP TO BRAKE!', w / 2, by + 24, 18, ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!settled) {
          settled = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
