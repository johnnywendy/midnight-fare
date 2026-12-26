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
        cook: -0.25 - rng() * 0.7 - i * 0.25,
        rate: 0.28 + ctx.difficulty * 0.055 + rng() * 0.06,
        state: 'cooking',
        flipAnim: 0,
        rect: { x: 0, y: 0, w: 0, h: 0 },
      });
    }

    let flippedCount = 0;
    let burntAny = false;
    let finished = false;

    function layoutMolds() {
      const cols = count === 3 ? 3 : 2;
      const rows = count === 3 ? 1 : 2;
      const pad = 16;
      const maxW = Math.min(480, ctx.width - 36);
      const maxH = Math.min(265, ctx.height - 122);
      const mw = (maxW - pad * (cols - 1)) / cols;
      const mh = Math.min(126, (maxH - pad * (rows - 1)) / rows);
      const sx = (ctx.width - (mw * cols + pad * (cols - 1))) / 2;
      const sy = (ctx.height - (mh * rows + pad * (rows - 1))) / 2 + 24;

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
            burntAny = true;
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

        // Warm late-night cast-iron yatai street grill
        g.fillStyle = '#1E1A22';
        g.fillRect(0, 0, w, h);
        const coal = g.createRadialGradient(w / 2, h * 0.65, 30, w / 2, h * 0.65, Math.max(w, h) * 0.6);
        coal.addColorStop(0, 'rgba(227, 75, 66, 0.3)');
        coal.addColorStop(1, 'rgba(30, 26, 34, 0)');
        g.fillStyle = coal;
        g.fillRect(0, 0, w, h);

        // Hana cheering at the Taiyaki stall in top-left!
        const hanaSize = w < 440 ? 48 : 56;
        const hanaExpr = burntAny ? 'shocked' : finished ? 'hyped' : flippedCount > 0 ? 'happy' : 'idle';
        ctx.cast.drawInset(g, 'alpaca', hanaExpr, 12, 10, hanaSize, {
          tilt: -0.05,
          label: 'TAIYAKI',
          badgeColor: ctx.palette.cabYellow,
        });

        for (const m of molds) {
          const { x, y, w: mw, h: mh } = m.rect;
          const isGolden = m.state === 'cooking' && m.cook >= 0.52 && m.cook <= 0.98;

          ctx.art.drawCelRect(
            g,
            x,
            y,
            mw,
            mh,
            14,
            m.state === 'flipped' ? '#233D36' : isGolden ? '#3F321B' : '#252A34'
          );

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
          const rx = Math.min(44, mw * 0.34);
          const ry = Math.min(25, mh * 0.25);
          // Fish body + tail
          g.beginPath();
          g.ellipse(-6, 0, rx, ry, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.beginPath();
          g.moveTo(Math.min(34, mw * 0.25), 0);
          g.lineTo(Math.min(50, mw * 0.41), -15);
          g.lineTo(Math.min(50, mw * 0.41), 15);
          g.closePath();
          g.fill();
          g.stroke();
          // Embossed waffle scale arcs
          g.strokeStyle = 'rgba(18, 21, 28, 0.32)';
          g.lineWidth = 2;
          for (let sx = -8; sx <= 12; sx += 10) {
            g.beginPath();
            g.arc(sx, -4, 5, -Math.PI * 0.4, Math.PI * 0.4);
            g.stroke();
            g.beginPath();
            g.arc(sx, 6, 5, -Math.PI * 0.4, Math.PI * 0.4);
            g.stroke();
          }
          // Cute fish eye
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.arc(-Math.min(24, mw * 0.19), -5, 3.5, 0, Math.PI * 2);
          g.fill();
          g.restore();

          // Cook progress bar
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
          w / 2 + 16,
          26,
          18,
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
