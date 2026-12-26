import { seededRandom, pointInRect, lerp } from './baseGame.js';

export default {
  id: 'stray-cat',
  title: 'Alley Calico',
  verb: 'SPOT THE CALICO!',
  hint: 'Tap Mimi the calico cat peeking from the crates',
  controlTag: 'TAP',
  durationMs: 6000,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const totalCrates = 6;
    const calicoIdx = Math.floor(rng() * totalCrates);
    const decoyCoats = ['#222732', '#6C7A89', '#8A6240', '#2E3A4A', '#4B5563'];

    const crates = [];
    for (let i = 0; i < totalCrates; i++) {
      crates.push({
        idx: i,
        slot: i,
        fromSlot: i,
        isCalico: i === calicoIdx,
        coat: decoyCoats[i % decoyCoats.length],
        phase: rng() * Math.PI * 2,
        peekSpeed: 2.3 + ctx.difficulty * 0.72 + rng() * 0.6,
        wrongFlash: 0,
        rect: { x: 0, y: 0, w: 0, h: 0 },
      });
    }

    let swapped = false;
    let swapAnim = 1;
    let strikes = 0;
    let finished = false;
    let passed = false;

    function slotRect(slotIdx) {
      const cols = 3;
      const rows = 2;
      const colPad = 16;
      const rowPad = 44;
      const cw = Math.min(156, (ctx.width - colPad * (cols + 1)) / cols);
      const ch = Math.min(96, (ctx.height - 116 - rowPad) / rows);
      const gridW = cw * cols + colPad * (cols - 1);
      const gridH = ch * rows + rowPad * (rows - 1);
      const sx = (ctx.width - gridW) / 2;
      const sy = (ctx.height - gridH) / 2 + 24;
      const col = slotIdx % cols;
      const row = Math.floor(slotIdx / cols);
      return {
        x: sx + col * (cw + colPad),
        y: sy + row * (ch + rowPad),
        w: cw,
        h: ch,
      };
    }

    function layoutCrates() {
      const ease = 1 - Math.pow(1 - swapAnim, 3);
      crates.forEach((c) => {
        const a = slotRect(c.fromSlot);
        const b = slotRect(c.slot);
        c.rect = {
          x: lerp(a.x, b.x, ease),
          y: lerp(a.y, b.y, ease),
          w: b.w,
          h: b.h,
        };
      });
    }

    return {
      onPointerDown(x, y) {
        if (finished) return;
        layoutCrates();
        for (const c of crates) {
          if (pointInRect(x, y, c.rect.x - 6, c.rect.y - 44, c.rect.w + 12, c.rect.h + 50)) {
            if (c.isCalico) {
              finished = true;
              passed = true;
              ctx.fx.hitstop(0.05);
              ctx.audio.playWin();
              ctx.fx.burst(c.rect.x + c.rect.w / 2, c.rect.y, ctx.palette.mint, 22);
              ctx.fx.popup('FOUND MIMI!', c.rect.x + c.rect.w / 2, c.rect.y - 26, ctx.palette.mint, 28);
              ctx.complete(true, ctx.timeRemainingRatio());
            } else {
              strikes += 1;
              c.wrongFlash = 0.5;
              ctx.audio.playFail();
              ctx.fx.shake(8, 0.2);
              ctx.fx.popup('DECOY CAT!', c.rect.x + c.rect.w / 2, c.rect.y - 16, ctx.palette.meterRed, 20);
              if (strikes >= 2) {
                finished = true;
                ctx.complete(false, 0);
              }
            }
            break;
          }
        }
      },
      update(dt) {
        if (ctx.difficulty >= 2 && !swapped && !finished && ctx.elapsed >= 1.35) {
          swapped = true;
          swapAnim = 0;
          const other = crates[(calicoIdx + 2) % totalCrates];
          const calico = crates[calicoIdx];
          calico.fromSlot = calico.slot;
          other.fromSlot = other.slot;
          const tmp = calico.slot;
          calico.slot = other.slot;
          other.slot = tmp;
          ctx.audio.playSlash();
        }
        if (swapAnim < 1) {
          swapAnim = Math.min(1, swapAnim + dt * 2.8);
        }
        for (const c of crates) {
          if (c.wrongFlash > 0) c.wrongFlash = Math.max(0, c.wrongFlash - dt);
        }
      },
      render(g) {
        layoutCrates();
        const w = ctx.width;
        const h = ctx.height;

        // Back-alley brick texture & sodium streetlamp cone
        g.fillStyle = '#131C28';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(245, 239, 224, 0.04)';
        g.lineWidth = 2;
        for (let by = 24; by < h; by += 28) {
          g.beginPath();
          g.moveTo(0, by);
          g.lineTo(w, by);
          g.stroke();
        }

        const flicker = 0.26 + Math.sin(ctx.elapsed * 22) * 0.025;
        const lamp = g.createRadialGradient(w * 0.5, 0, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.65);
        lamp.addColorStop(0, `rgba(242, 184, 75, ${flicker})`);
        lamp.addColorStop(1, 'rgba(15, 22, 34, 0)');
        g.fillStyle = lamp;
        g.fillRect(0, 0, w, h);

        // Detective Taka searching the alley in top-left!
        const takaExpr = finished ? (passed ? 'hyped' : 'shocked') : strikes > 0 ? 'shocked' : 'idle';
        ctx.cast.drawInset(g, 'crow', takaExpr, 12, 10, w < 440 ? 48 : 56, {
          tilt: -0.05,
          label: 'TAKA',
          badgeColor: ctx.palette.periwinkle,
        });

        ctx.art.drawCelText(g, 'SPOT MIMI THE CALICO!', w / 2 + 16, 28, 17, ctx.palette.cabYellow);

        for (const c of crates) {
          const { x, y, w: cw, h: ch } = c.rect;
          const peek = finished && c.isCalico
            ? 1
            : 0.48 + 0.52 * (0.5 + 0.5 * Math.sin(ctx.elapsed * c.peekSpeed + c.phase));
          const catY = y + 10 - peek * 34;

          if (c.isCalico) {
            // Mimi's real Odd Taxi calico portrait peeking cheekily from behind the crate!
            ctx.cast.drawHeadToken(g, 'calico', finished ? 'hyped' : 'happy', x + cw / 2, catY, 24);
          } else {
            drawDecoyCatHead(g, x + cw / 2, catY, 22, c.coat, ctx.palette);
          }

          // Japanese beer/milk crate foreground
          const crateFill = c.wrongFlash > 0 ? ctx.palette.meterRed : '#294454';
          ctx.art.drawCelRect(g, x, y + 14, cw, ch - 14, 10, crateFill);

          g.fillStyle = 'rgba(18, 21, 28, 0.35)';
          g.fillRect(x + 12, y + 26, cw - 24, 10);
          g.fillRect(x + 12, y + 44, cw - 24, 10);
          // Crate stencil mark
          ctx.art.drawCelText(g, '酒', x + cw / 2, y + ch - 16, 13, 'rgba(245, 239, 224, 0.38)');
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

function drawDecoyCatHead(g, cx, cy, r, coat, palette) {
  g.save();
  g.strokeStyle = palette.ink;
  g.lineWidth = 2.8;

  g.fillStyle = coat;
  g.beginPath();
  g.moveTo(cx - r * 0.8, cy - r * 0.2);
  g.lineTo(cx - r * 0.9, cy - r * 1.25);
  g.lineTo(cx - r * 0.15, cy - r * 0.75);
  g.closePath();
  g.fill();
  g.stroke();

  g.beginPath();
  g.moveTo(cx + r * 0.8, cy - r * 0.2);
  g.lineTo(cx + r * 0.9, cy - r * 1.25);
  g.lineTo(cx + r * 0.15, cy - r * 0.75);
  g.closePath();
  g.fill();
  g.stroke();

  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  g.fillStyle = palette.cabYellow;
  g.beginPath();
  g.arc(cx - 7, cy - 2, 3.8, 0, Math.PI * 2);
  g.arc(cx + 7, cy - 2, 3.8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = palette.ink;
  g.beginPath();
  g.arc(cx - 7, cy - 2, 1.7, 0, Math.PI * 2);
  g.arc(cx + 7, cy - 2, 1.7, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
