import { seededRandom, clamp, dist } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'ticket-gate',
  title: 'Rush Hour Gate',
  verb: 'TAP THE IC CARD!',
  hint: 'Drag your mint IC card onto the glowing blue scanner!',
  controlTag: 'DRAG',
  durationMs: 5600,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    let cardX = ctx.width * (0.2 + rng() * 0.22);
    let cardY = ctx.height * 0.78;
    let dragging = false;
    let finished = false;
    let gateOpen = 0;
    let padPhase = rng() * Math.PI * 2;
    const keys = new Set();

    function getPadPos() {
      const sway = ctx.difficulty >= 2 ? Math.sin(ctx.elapsed * (1.8 + ctx.difficulty * 0.7) + padPhase) * (ctx.width * 0.14) : 0;
      return {
        x: clamp(ctx.width * 0.68 + sway, ctx.width * 0.48, ctx.width - 78),
        y: ctx.height * 0.44,
      };
    }

    function checkScan() {
      if (finished) return;
      const pad = getPadPos();
      if (dist(cardX, cardY, pad.x, pad.y) < 52) {
        finished = true;
        ctx.fx.hitstop(0.055);
        ctx.audio.playBeepIC();
        ctx.audio.playWin();
        ctx.fx.burst(pad.x, pad.y, ctx.palette.mint, 22);
        ctx.fx.popup('PI-PIP! GO!!', pad.x, pad.y - 36, ctx.palette.mint, 28);
        ctx.complete(true, ctx.timeRemainingRatio());
      }
    }

    return {
      onPointerDown(x, y) {
        if (finished) return;
        dragging = true;
        cardX = x;
        cardY = y;
        checkScan();
      },
      onPointerMove(x, y, isDown) {
        if (finished || (!dragging && !isDown)) return;
        cardX = clamp(x, 36, ctx.width - 36);
        cardY = clamp(y, 36, ctx.height - 36);
        checkScan();
      },
      onPointerUp() {
        dragging = false;
      },
      onKeyDown(key) {
        keys.add(key.toLowerCase());
      },
      onKeyUp(key) {
        keys.delete(key.toLowerCase());
      },
      update(dt) {
        if (finished) {
          gateOpen = Math.min(1, gateOpen + dt * 5);
          return;
        }
        const kSpd = 380;
        if (keys.has('arrowleft') || keys.has('a')) cardX -= kSpd * dt;
        if (keys.has('arrowright') || keys.has('d')) cardX += kSpd * dt;
        if (keys.has('arrowup') || keys.has('w')) cardY -= kSpd * dt;
        if (keys.has('arrowdown') || keys.has('s')) cardY += kSpd * dt;
        cardX = clamp(cardX, 36, ctx.width - 36);
        cardY = clamp(cardY, 36, ctx.height - 36);
        checkScan();
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Tokyo station tile concourse
        g.fillStyle = '#182433';
        g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(245, 239, 224, 0.06)';
        for (let y = 0; y < h; y += 44) g.fillRect(0, y, w, 2);

        const pad = getPadPos();
        const gateW = Math.min(260, w * 0.62);
        const leftPillarX = pad.x - gateW + 30;
        const pillarY = h * 0.24;
        const pillarH = h * 0.44;

        // Left & right brushed steel ticket gate pillars
        ctx.art.drawCelRect(g, leftPillarX, pillarY, 54, pillarH, 10, '#8FA1B3');
        ctx.art.drawCelRect(g, pad.x - 36, pillarY, 72, pillarH, 10, '#A5B6C7');

        // Closing crimson gate flaps (swing open mint green on scan!)
        const flapLen = (gateW - 96) * (1 - gateOpen) * 0.5;
        if (flapLen > 4) {
          ctx.art.drawCelRect(g, leftPillarX + 54, pillarY + pillarH * 0.38, flapLen, 22, 6, ctx.palette.meterRed, false);
          ctx.art.drawCelRect(g, pad.x - 36 - flapLen, pillarY + pillarH * 0.38, flapLen, 22, 6, ctx.palette.meterRed, false);
        }

        // Overhead green/red arrow indicator
        ctx.art.drawCelRect(g, (leftPillarX + pad.x) / 2 - 44, pillarY - 46, 88, 34, 8, '#0D131C');
        ctx.art.drawCelText(
          g,
          finished ? '▲ OPEN' : 'IC ONLY',
          (leftPillarX + pad.x) / 2,
          pillarY - 29,
          15,
          finished ? ctx.palette.mint : ctx.palette.cabYellow
        );

        // Glowing cyan IC Card Reader Pad on right pillar
        const pulse = 1 + Math.sin(ctx.elapsed * 10) * 0.09;
        g.save();
        g.translate(pad.x, pad.y);
        g.scale(pulse, pulse);
        g.fillStyle = finished ? ctx.palette.mint : '#4FD1F0';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        roundRect(g, -30, -34, 60, 68, 10);
        g.fill();
        g.stroke();
        ctx.art.drawCelText(g, 'IC', 0, -4, 22, ctx.palette.ink);
        ctx.art.drawCelText(g, 'TOUCH', 0, 18, 10, ctx.palette.ink);
        g.restore();

        // Dashed guide arrow from IC card to pad before scan
        if (!finished) {
          g.save();
          g.setLineDash([8, 8]);
          g.strokeStyle = 'rgba(77, 208, 162, 0.45)';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(cardX, cardY);
          g.lineTo(pad.x, pad.y);
          g.stroke();
          g.restore();
        }

        // Draggable Suica-style Mint IC Card
        g.save();
        g.translate(cardX, cardY);
        g.rotate(dragging ? -0.08 : 0.04);
        ctx.art.drawCelRect(g, -44, -28, 88, 56, 9, ctx.palette.mint);
        g.fillStyle = ctx.palette.cream;
        g.fillRect(-36, -16, 22, 16);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2;
        g.strokeRect(-36, -16, 22, 16);
        ctx.art.drawCelText(g, 'CAB-IC', 10, 4, 14, ctx.palette.ink);
        g.restore();
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.audio.playFail();
          ctx.fx.shake(10, 0.24);
          ctx.fx.popup('GATE CLOSED!', ctx.width / 2, ctx.height * 0.4, ctx.palette.meterRed, 28);
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
