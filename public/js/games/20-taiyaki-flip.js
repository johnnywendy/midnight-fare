import { seededRandom, pointInRect } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

export default {
  id: 'taiyaki-flip',
  title: 'Taiyaki Flip',
  verb: 'FLIP THE TAIYAKI!',
  hint: 'Tap each sizzling fish right when it turns GOLDEN!',
  controlTag: 'TAP',
  durationMs: 6200,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const count = ctx.difficulty === 1 ? 3 : 4;
    const molds = [];
    for (let i = 0; i < count; i++) {
      molds.push({
        idx: i,
        cook: -0.25 - rng() * 0.7 - i * 0.25, // cooks up to 1.0 (golden 0.55..0.95, burnt > 1.0)
        rate: 0.28 + ctx.difficulty * 0.055 + rng() * 0.06,
        state: 'cooking', // 'cooking' | 'flipped' | 'burnt'
        flipAnim: 0,
        rect: { x: 0, y: 0, w: 0, h: 0 },
      });
    }

    let flippedCount = 0;
    let finished = false;

    function layoutMolds() {
      const cols = count === 3 ? 3 : 2;
      const rows = count === 3 ? 1 : 2;
      const pad = 16;
      const maxW = Math.min(480, ctx.width - 36);
      const maxH = Math.min(280, ctx.height - 110);
      const mw = (maxW - pad * (cols - 1)) / cols;
      const mh = Math.min(130, (maxH - pad * (rows - 1)) / rows);
      const sx = (ctx.width - (mw * cols + pad * (cols - 1))) / 2;
      const sy = (ctx.height - (mh * rows + pad * (rows - 1))) / 2 + 16;

      molds.forEach((m, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        m.rect = { x: sx + c * (mw + pad), y: sy + r * (mh + pad), w: mw, h: mh };
      });
    }

    function resetMoldForCoop(m) {
      m.cook = -0.1;
      m.state = 'cooking';
      m.flipAnim = 0;
    }

    function tapMold(m) {
      if (finished && ctx.mode !== 'coop') return;
      if (m.state !== 'cooking') return;
      const cx = m.rect.x + m.rect.w / 2;
      const cy = m.rect.y + m.rect.h / 2;

      if (m.cook >= 0.52 && m.cook <= 0.98) {
        m.state = 'flipped';
        m.flipAnim = 1;
        flippedCount += 1;
        ctx.audio.playSizzle();
        ctx.audio.playCoin(1 + flippedCount * 0.1);
        ctx.fx.burst(cx, cy, ctx.palette.cabYellow, 14);
        ctx.fx.popup('GOLDEN!!', cx, cy - 22, ctx.palette.cabYellow, 24);

        if (ctx.mode === 'coop') {
          ctx.reportCoopProgress(1);
          setTimeout(() => resetMoldForCoop(m), 520);
        } else if (flippedCount >= count) {
          finished = true;
          ctx.fx.hitstop(0.055);
          ctx.audio.playWin();
          ctx.fx.popup('CRISPY PERFECTION!', ctx.width / 2, ctx.height * 0.24, ctx.palette.mint, 28);
          ctx.complete(true, ctx.timeRemainingRatio());
        }
      } else if (m.cook < 0.52) {
        ctx.audio.playClick();
        ctx.fx.shake(5, 0.12);
        ctx.fx.popup('RAW BATTER!', cx, cy - 16, ctx.palette.periwinkle, 18);
      }
    }

    return {
      onPointerDown(x, y) {
        layoutMolds();
        for (const m of molds) {
          if (pointInRect(x, y, m.rect.x, m.rect.y, m.rect.w, m.rect.h)) {
            tapMold(m);
            break;
          }
        }
      },
      onKeyDown(key) {
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < molds.length) {
          layoutMolds();
          tapMold(molds[idx]);
        }
      },
      update(dt) {
        if (finished && ctx.mode !== 'coop') return;
        for (const m of molds) {
          if (m.flipAnim > 0) m.flipAnim = Math.max(0, m.flipAnim - dt * 3);
          if (m.state !== 'cooking') continue;
          m.cook += m.rate * dt;
          if (m.cook > 1.0) {
            m.state = 'burnt';
            ctx.audio.playFail();
            ctx.fx.shake(9, 0.22);
            ctx.fx.popup('BURNT!!', m.rect.x + m.rect.w / 2, m.rect.y + 10, ctx.palette.meterRed, 24);
            if (ctx.mode !== 'coop') {
              finished = true;
              ctx.complete(false, 0);
            } else {
              setTimeout(() => resetMoldForCoop(m), 600);
            }
          }
        }
      },
      render(g) {
        layoutMolds();
        const w = ctx.width;
        const h = ctx.height;

        // Warm late-night cast-iron street stall grill
        g.fillStyle = '#1E1A22';
        g.fillRect(0, 0, w, h);
        // Glowing ember coals beneath grill
        const coal = g.createRadialGradient(w / 2, h * 0.65, 30, w / 2, h * 0.65, Math.max(w, h) * 0.6);
        coal.addColorStop(0, 'rgba(227, 75, 66, 0.28)');
        coal.addColorStop(1, 'rgba(30, 26, 34, 0)');
        g.fillStyle = coal;
        g.fillRect(0, 0, w, h);

        for (const m of molds) {
          const { x, y, w: mw, h: mh } = m.rect;
          const isGolden = m.state === 'cooking' && m.cook >= 0.52 && m.cook <= 0.98;

          // Iron mold tray
          ctx.art.drawCelRect(
            g,
            x,
            y,
            mw,
            mh,
            14,
            m.state === 'flipped' ? '#233D36' : isGolden ? '#3F321B' : '#252A34'
          );

          // Draw cel-shaded Fish-Shaped Taiyaki!
          const cx = x + mw / 2;
          const cy = y + mh / 2 - m.flipAnim * 24;
          const fishColor =
            m.state === 'burnt'
              ? '#242022'
              : m.state === 'flipped'
                ? ctx.palette.mint
                : isGolden
                  ? ctx.palette.cabYellow
                  : '#EFE3C2';

          g.save();
          g.translate(cx, cy);
          if (isGolden) {
            const s = 1 + Math.sin(ctx.elapsed * 18) * 0.05;
            g.scale(s, s);
          }
          g.fillStyle = fishColor;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          // Fish body ellipse + tail fin
          g.beginPath();
          g.ellipse(-6, 0, Math.min(44, mw * 0.34), Math.min(26, mh * 0.26), 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.beginPath();
          g.moveTo(Math.min(34, mw * 0.25), 0);
          g.lineTo(Math.min(52, mw * 0.42), -16);
          g.lineTo(Math.min(52, mw * 0.42), 16);
          g.closePath();
          g.fill();
          g.stroke();
          // Cute fish eye
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.arc(-Math.min(24, mw * 0.19), -5, 3.5, 0, Math.PI * 2);
          g.fill();
          g.restore();

          // Cook heat progress bar at bottom of mold
          if (m.state === 'cooking') {
            const bx = x + 12;
            const bw = mw - 24;
            const by = y + mh - 16;
            g.fillStyle = '#0F131A';
            roundRect(g, bx, by, bw, 8, 4);
            g.fill();
            g.fillStyle = 'rgba(240, 190, 66, 0.38)';
            g.fillRect(bx + bw * 0.52, by, bw * 0.46, 8);
            const prog = Math.max(0, Math.min(1, m.cook));
            g.fillStyle = isGolden ? ctx.palette.cabYellow : ctx.palette.cream;
            roundRect(g, bx, by, bw * prog, 8, 4);
            g.fill();
          }

          if (isGolden) {
            ctx.art.drawCelText(g, 'FLIP!!', cx, y + 18, 16, ctx.palette.cabYellow);
          } else if (m.state === 'flipped') {
            ctx.art.drawCelText(g, '✓ NICE!', cx, y + 18, 16, ctx.palette.mint);
          }
        }

        ctx.art.drawCelText(
          g,
          ctx.mode === 'coop' ? `FLIPPED ×${flippedCount}` : `FLIP GOLDEN: ${flippedCount}/${count}`,
          w / 2,
          24,
          19,
          ctx.palette.cabYellow
        );
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(flippedCount >= count, 0);
        }
      },
      destroy() {},
    };
  },
};
