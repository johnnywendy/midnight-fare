import { seededRandom, pointInRect } from './baseGame.js';

const SYMBOLS = ['運', '酒', '麺', '夜', '車', '星', '音', '福', '灯'];

export default {
  id: 'neon-switch',
  title: 'Neon Fixer',
  verb: 'LIGHT THE SIGN!',
  hint: 'Tap every DARK neon tile to light up the alley!',
  controlTag: 'TAP',
  durationMs: 5700,
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const cols = 3;
    const rows = ctx.difficulty === 1 ? 2 : 3;
    const total = cols * rows;
    const tiles = [];

    let darkCount = 0;
    for (let i = 0; i < total; i++) {
      const startOff = rng() < 0.62;
      if (startOff) darkCount++;
      tiles.push({
        sym: SYMBOLS[i % SYMBOLS.length],
        color: i % 3 === 0 ? ctx.palette.cabYellow : i % 3 === 1 ? ctx.palette.mint : ctx.palette.meterRed,
        on: !startOff,
        flash: 0,
        rect: { x: 0, y: 0, w: 0, h: 0 },
      });
    }
    for (let i = 0; i < total && darkCount < 3; i++) {
      if (tiles[i].on) {
        tiles[i].on = false;
        darkCount++;
      }
    }

    let finished = false;
    let shortTimer = 0;

    function layoutTiles() {
      const pad = 14;
      const maxW = Math.min(410, ctx.width - 48);
      const maxH = Math.min(295, ctx.height - 104);
      const tw = (maxW - pad * (cols - 1)) / cols;
      const th = (maxH - pad * (rows - 1)) / rows;
      const sx = (ctx.width - maxW) / 2;
      const sy = (ctx.height - maxH) / 2 + 24;

      tiles.forEach((t, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        t.rect = {
          x: sx + c * (tw + pad),
          y: sy + r * (th + pad),
          w: tw,
          h: th,
        };
      });
    }

    return {
      onPointerDown(x, y) {
        if (finished) return;
        layoutTiles();
        for (const t of tiles) {
          if (pointInRect(x, y, t.rect.x, t.rect.y, t.rect.w, t.rect.h)) {
            const cx = t.rect.x + t.rect.w / 2;
            const cy = t.rect.y + t.rect.h / 2;
            if (!t.on) {
              t.on = true;
              t.flash = 0.4;
              ctx.audio.playCoin(1.1);
              ctx.fx.burst(cx, cy, t.color, 10);
              if (tiles.every((tile) => tile.on)) {
                finished = true;
                ctx.fx.hitstop(0.055);
                ctx.audio.playWin();
                ctx.fx.popup('ALL LIT UP!!', ctx.width / 2, ctx.height * 0.25, ctx.palette.mint, 32);
                ctx.complete(true, ctx.timeRemainingRatio());
              }
            } else if (ctx.difficulty >= 3) {
              t.on = false;
              shortTimer = 0.5;
              ctx.audio.playFail();
              ctx.fx.shake(6, 0.14);
              ctx.fx.popup('SHORTED!', cx, cy - 12, ctx.palette.meterRed, 18);
            }
            break;
          }
        }
      },
      update(dt) {
        if (shortTimer > 0) shortTimer = Math.max(0, shortTimer - dt);
        for (const t of tiles) {
          if (t.flash > 0) t.flash = Math.max(0, t.flash - dt);
        }
      },
      render(g) {
        layoutTiles();
        const w = ctx.width;
        const h = ctx.height;

        const litRatio = tiles.filter((t) => t.on).length / total;
        g.fillStyle = '#0D131D';
        g.fillRect(0, 0, w, h);

        // Rainy Kabukicho brick wall lines + ambient alley glow
        g.strokeStyle = 'rgba(245, 239, 224, 0.045)';
        g.lineWidth = 2;
        for (let by = 24; by < h; by += 26) {
          g.beginPath();
          g.moveTo(0, by);
          g.lineTo(w, by);
          g.stroke();
        }

        const glow = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.65);
        glow.addColorStop(0, `rgba(240, 190, 66, ${0.07 + litRatio * 0.3})`);
        glow.addColorStop(1, 'rgba(13, 19, 29, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);

        // Sora the Jazz Crane cameo in top-left corner reacting to the neon glow!
        const soraExpr = finished ? 'hyped' : shortTimer > 0 ? 'shocked' : litRatio > 0.6 ? 'cool' : 'idle';
        ctx.cast.drawInset(g, 'crane', soraExpr, 12, 10, w < 440 ? 46 : 54, {
          tilt: -0.04,
          label: 'SORA',
          badgeColor: ctx.palette.mint,
        });

        // Steel signboard mounting brackets & frame
        const first = tiles[0].rect;
        const last = tiles[tiles.length - 1].rect;
        const fx = first.x - 14;
        const fy = first.y - 14;
        const fw = last.x + last.w - first.x + 28;
        const fh = last.y + last.h - first.y + 28;

        // Mounting steel rods to wall
        g.fillStyle = '#2B3646';
        g.fillRect(fx - 26, fy + 24, 26, 8);
        g.fillRect(fx - 26, fy + fh - 32, 26, 8);
        g.fillRect(fx + fw, fy + 24, 26, 8);
        g.fillRect(fx + fw, fy + fh - 32, 26, 8);

        ctx.art.drawCelRect(g, fx, fy, fw, fh, 16, '#1B2534');

        for (const t of tiles) {
          const { x, y, w: tw, h: th } = t.rect;
          if (t.on) {
            g.save();
            g.shadowColor = t.color;
            g.shadowBlur = 16;
            ctx.art.drawCelRect(g, x, y, tw, th, 12, t.color, false);
            g.restore();
            g.fillStyle = 'rgba(255,255,255,0.24)';
            g.fillRect(x + 6, y + 6, tw - 12, 8);
          } else {
            ctx.art.drawCelRect(g, x, y, tw, th, 12, '#111824', false);
          }
          const fontSize = Math.min(34, th * 0.48);
          if (t.on) {
            g.save();
            g.fillStyle = ctx.palette.ink;
            g.font = `800 ${fontSize}px 'Space Grotesk', sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(t.sym, x + tw / 2, y + th / 2 + 2);
            g.restore();
          } else {
            ctx.art.drawCelText(g, t.sym, x + tw / 2, y + th / 2 + 2, fontSize, '#465D78');
            ctx.art.drawCelText(g, 'TAP', x + tw / 2, y + th - 12, 11, ctx.palette.cabYellow);
          }
        }

        const remaining = tiles.filter((t) => !t.on).length;
        ctx.art.drawCelText(
          g,
          remaining === 0 ? 'OPEN FOR BUSINESS!' : `TAP ${remaining} DARK ${remaining === 1 ? 'TUBE' : 'TUBES'}!`,
          w / 2 + 16,
          26,
          17,
          remaining === 0 ? ctx.palette.mint : ctx.palette.cabYellow
        );
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(tiles.every((t) => t.on), 0);
        }
      },
      destroy() {},
    };
  },
};
