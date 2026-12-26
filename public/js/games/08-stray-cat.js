import { seededRandom, pointInRect } from './baseGame.js';

export default {
  id: 'stray-cat',
  title: 'Alley Calico',
  verb: 'SPOT THE CALICO!',
  hint: 'Tap the tricolor calico cat peeking from the crates',
  controlTag: 'TAP',
  durationMs: 6200,
  modes: ['vs', 'coop'],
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
        isCalico: i === calicoIdx,
        coat: decoyCoats[i % decoyCoats.length],
        phase: rng() * Math.PI * 2,
        peekSpeed: 2.2 + ctx.difficulty * 0.7 + rng() * 0.6,
        wrongFlash: 0,
        rect: { x: 0, y: 0, w: 0, h: 0 },
      });
    }

    let strikes = 0;
    let finished = false;

    function layoutCrates() {
      const cols = 3;
      const rows = 2;
      const pad = 16;
      const cw = Math.min(160, (ctx.width - pad * (cols + 1)) / cols);
      const ch = Math.min(115, (ctx.height - 96 - pad * (rows + 1)) / rows);
      const gridW = cw * cols + pad * (cols - 1);
      const gridH = ch * rows + pad * (rows - 1);
      const sx = (ctx.width - gridW) / 2;
      const sy = (ctx.height - gridH) / 2 + 24;

      crates.forEach((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        c.rect = {
          x: sx + col * (cw + pad),
          y: sy + row * (ch + pad),
          w: cw,
          h: ch,
        };
      });
    }

    return {
      onPointerDown(x, y) {
        if (finished) return;
        layoutCrates();
        for (const c of crates) {
          // Generous hit area including cat head peeking above crate
          if (pointInRect(x, y, c.rect.x - 6, c.rect.y - 42, c.rect.w + 12, c.rect.h + 48)) {
            if (c.isCalico) {
              finished = true;
              ctx.audio.playWin();
              ctx.fx.burst(c.rect.x + c.rect.w / 2, c.rect.y, ctx.palette.mint, 20);
              ctx.fx.popup('FOUND MIMI!', c.rect.x + c.rect.w / 2, c.rect.y - 26, ctx.palette.mint, 28);
              ctx.complete(true, ctx.timeRemainingRatio());
            } else {
              strikes += 1;
              c.wrongFlash = 0.5;
              ctx.audio.playFail();
              ctx.fx.shake(8, 0.2);
              ctx.fx.popup('NOT CALICO!', c.rect.x + c.rect.w / 2, c.rect.y - 16, ctx.palette.meterRed, 20);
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
        for (const c of crates) {
          if (c.wrongFlash > 0) c.wrongFlash = Math.max(0, c.wrongFlash - dt);
        }
      },
      render(g) {
        layoutCrates();
        const w = ctx.width;
        const h = ctx.height;

        // Back-alley brick wall & sodium streetlamp cone
        g.fillStyle = '#141E2B';
        g.fillRect(0, 0, w, h);
        const lamp = g.createRadialGradient(w * 0.5, 0, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.65);
        lamp.addColorStop(0, 'rgba(242, 184, 75, 0.25)');
        lamp.addColorStop(1, 'rgba(15, 22, 34, 0)');
        g.fillStyle = lamp;
        g.fillRect(0, 0, w, h);

        ctx.art.drawCelText(g, 'TAP THE TRICOLOR CALICO!', w / 2, 26, 18, ctx.palette.cabYellow);

        for (const c of crates) {
          const { x, y, w: cw, h: ch } = c.rect;
          const peek = finished && c.isCalico
            ? 1
            : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(ctx.elapsed * c.peekSpeed + c.phase));
          const catY = y + 10 - peek * 34;

          // Draw peeking cat head behind crate rim
          drawCatHead(g, x + cw / 2, catY, 24, c.isCalico, c.coat, ctx.palette);

          // Milk crate foreground (cel-shaded teal/sand)
          const crateFill = c.wrongFlash > 0 ? ctx.palette.meterRed : '#294454';
          ctx.art.drawCelRect(g, x, y + 14, cw, ch - 14, 10, crateFill);

          // Crate slats
          g.fillStyle = 'rgba(18, 21, 28, 0.35)';
          g.fillRect(x + 12, y + 28, cw - 24, 10);
          g.fillRect(x + 12, y + 48, cw - 24, 10);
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

function drawCatHead(g, cx, cy, r, isCalico, coat, palette) {
  g.save();
  g.strokeStyle = palette.ink;
  g.lineWidth = 2.8;

  // Pointy cat ears
  g.fillStyle = isCalico ? palette.cream : coat;
  g.beginPath();
  g.moveTo(cx - r * 0.8, cy - r * 0.2);
  g.lineTo(cx - r * 0.9, cy - r * 1.25);
  g.lineTo(cx - r * 0.15, cy - r * 0.75);
  g.closePath();
  g.fill();
  g.stroke();

  g.fillStyle = isCalico ? '#22262E' : coat;
  g.beginPath();
  g.moveTo(cx + r * 0.8, cy - r * 0.2);
  g.lineTo(cx + r * 0.9, cy - r * 1.25);
  g.lineTo(cx + r * 0.15, cy - r * 0.75);
  g.closePath();
  g.fill();
  g.stroke();

  // Head circle
  g.fillStyle = isCalico ? palette.cream : coat;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  if (isCalico) {
    // Distinct orange & espresso calico patches
    g.save();
    g.beginPath();
    g.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = '#E68A32';
    g.beginPath();
    g.arc(cx - r * 0.65, cy - r * 0.2, r * 0.72, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#20242C';
    g.beginPath();
    g.arc(cx + r * 0.68, cy - r * 0.35, r * 0.62, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Redraw clean outer outline
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }

  // Glowing anime eyes
  g.fillStyle = isCalico ? palette.mint : palette.cabYellow;
  g.beginPath();
  g.arc(cx - 8, cy - 2, 4, 0, Math.PI * 2);
  g.arc(cx + 8, cy - 2, 4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = palette.ink;
  g.beginPath();
  g.arc(cx - 8, cy - 2, 1.8, 0, Math.PI * 2);
  g.arc(cx + 8, cy - 2, 1.8, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
