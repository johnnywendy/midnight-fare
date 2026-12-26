import { seededRandom, clamp } from './baseGame.js';

export default {
  id: 'brake-check',
  title: 'Brake Check',
  verb: 'STOP AT THE LINE!',
  hint: 'Tap anywhere to brake inside the gold zone',
  controlTag: 'TAP',
  durationMs: 5600,
  modes: ['vs', 'coop', 'survival'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const wetRoad = ctx.difficulty >= 3;
    const zoneWidthRatio = ctx.difficulty === 1 ? 0.25 : ctx.difficulty === 2 ? 0.2 : 0.17;
    const zoneCenterRatio = 0.64 + rng() * 0.14;
    const baseSpeed = 0.35 + ctx.difficulty * 0.08;
    const brakeDecel = wetRoad ? 1.25 : 1.72;

    let carXRatio = 0.07;
    let speed = baseSpeed;
    let braking = false;
    let brakeStartX = null;
    let settled = false;
    let passed = false;

    function triggerBrake() {
      if (braking || settled) return;
      braking = true;
      brakeStartX = carXRatio;
      ctx.audio.playScreech();
      ctx.fx.shake(7, 0.2);
      const px = carXRatio * ctx.width;
      const py = ctx.height * 0.72;
      ctx.fx.burst(px + 24, py + 24, ctx.palette.meterRed, 12);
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
          speed = Math.max(0, speed - dt * brakeDecel);
          carXRatio += speed * dt;
          if (Math.random() < 0.5 && speed > 0.05) {
            ctx.fx.burst(carXRatio * ctx.width - 36, ctx.height * 0.72 + 34, ctx.palette.amber, 2);
          }
          if (speed <= 0.002) {
            settled = true;
            const half = zoneWidthRatio / 2;
            const frontBumper = carXRatio + 0.07;
            const distFromCenter = Math.abs(frontBumper - zoneCenterRatio);
            passed = distFromCenter <= half;
            const bullseye = distFromCenter <= half * 0.38;

            const px = clamp(frontBumper * ctx.width, 90, ctx.width - 90);
            const py = ctx.height * 0.56;
            ctx.fx.hitstop(0.055);
            if (passed) {
              ctx.audio.playWin();
              ctx.fx.burst(px, py + 20, bullseye ? ctx.palette.cabYellow : ctx.palette.mint, 20);
              ctx.fx.popup(
                bullseye ? 'PERFECT STOP!!' : 'SMOOTH STOP!',
                px,
                py - 18,
                bullseye ? ctx.palette.cabYellow : ctx.palette.mint,
                28
              );
            } else {
              ctx.audio.playFail();
              ctx.fx.shake(11, 0.28);
              ctx.fx.popup(
                frontBumper < zoneCenterRatio - half ? 'TOO SHORT!' : 'OVERSHOT!',
                px,
                py - 18,
                ctx.palette.meterRed,
                28
              );
            }
            ctx.complete(passed, passed ? Math.min(1, ctx.timeRemainingRatio() + (bullseye ? 0.15 : 0)) : 0);
          }
        } else {
          carXRatio += speed * dt;
          if (carXRatio > 0.96) {
            settled = true;
            passed = false;
            ctx.audio.playFail();
            ctx.fx.shake(10, 0.25);
            ctx.fx.popup('RAN THE RED!', ctx.width * 0.62, ctx.height * 0.48, ctx.palette.meterRed, 28);
            ctx.complete(false, 0);
          }
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;
        ctx.art.drawNightBackdrop(g, w, h, ctx.elapsed, braking ? speed * 2.2 : 1.15);

        const roadY = h * 0.72;
        const zoneW = w * zoneWidthRatio;
        const zoneX = w * zoneCenterRatio - zoneW / 2;

        // Traffic light pole at end of crosswalk
        const poleX = zoneX + zoneW + 18;
        g.fillStyle = '#19222E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(poleX, roadY - 148, 10, 152);
        g.strokeRect(poleX, roadY - 148, 10, 152);

        ctx.art.drawCelRect(g, poleX - 24, roadY - 156, 40, 76, 8, '#1E2736');
        const pulse = 0.28 + Math.sin(ctx.elapsed * 14) * 0.12;
        g.fillStyle = `rgba(227, 75, 66, ${pulse})`;
        g.beginPath();
        g.arc(poleX - 4, roadY - 134, 24, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = ctx.palette.meterRed;
        g.beginPath();
        g.arc(poleX - 4, roadY - 134, 10, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#332C22';
        g.beginPath();
        g.arc(poleX - 4, roadY - 104, 8, 0, Math.PI * 2);
        g.fill();

        // Golden Stop Zone + bullseye center band
        g.save();
        g.fillStyle = settled
          ? passed
            ? 'rgba(77, 208, 162, 0.42)'
            : 'rgba(227, 75, 66, 0.34)'
          : 'rgba(240, 190, 66, 0.3)';
        g.fillRect(zoneX, roadY + 2, zoneW, h - roadY - 2);
        if (!settled) {
          g.fillStyle = 'rgba(240, 190, 66, 0.25)';
          g.fillRect(zoneX + zoneW * 0.34, roadY + 4, zoneW * 0.32, h - roadY - 8);
        }
        g.strokeStyle = settled
          ? passed
            ? ctx.palette.mint
            : ctx.palette.meterRed
          : ctx.palette.cabYellow;
        g.lineWidth = 4;
        g.strokeRect(zoneX, roadY + 4, zoneW, h - roadY - 8);

        // Zebra crosswalk
        g.fillStyle = 'rgba(245, 239, 224, 0.74)';
        for (let sy = roadY + 12; sy < h - 12; sy += 22) {
          g.fillRect(zoneX + zoneW + 6, sy, 34, 11);
        }

        // Tire skid marks while braking
        if (brakeStartX !== null) {
          g.fillStyle = 'rgba(10, 12, 16, 0.72)';
          const sx = Math.max(0, brakeStartX * w - 42);
          const sw = Math.max(4, (carXRatio - brakeStartX) * w + 10);
          g.fillRect(sx, roadY + 36, sw, 5);
          g.fillRect(sx + 16, roadY + 44, sw, 5);
        }
        g.restore();

        ctx.art.drawCelText(g, 'STOP ZONE', zoneX + zoneW / 2, roadY - 22, 17, ctx.palette.cabYellow);

        // Taxi
        const cabScale = clamp(w / 720, 0.62, 1.02);
        ctx.art.drawTaxiSide(g, carXRatio * w, roadY + 18, cabScale, braking ? 0 : ctx.elapsed, braking);

        if (wetRoad) {
          ctx.art.drawCelRect(g, 14, 14, 118, 30, 8, ctx.palette.teal600);
          ctx.art.drawCelText(g, 'WET ROAD!', 73, 30, 13, ctx.palette.cream);
        }

        // Live speedometer pod
        const kmh = Math.round(speed * 145);
        ctx.art.drawCelRect(g, w - 106, 14, 92, 32, 8, '#0D131C', false);
        ctx.art.drawCelText(g, `${kmh} km/h`, w - 60, 30, 14, braking ? ctx.palette.meterRed : ctx.palette.cabYellow);

        if (!braking) {
          const bw = Math.min(204, w * 0.5);
          const bx = (w - bw) / 2;
          const by = 22;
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
