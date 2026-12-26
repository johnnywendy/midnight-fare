import { seededRandom, pointInRect } from './baseGame.js';

const SYMBOLS = ['運', '酒', '麺', '夜', '車', '星', '音', '福', '灯'];

export default {
  id: 'neon-switch',
  title: 'Neon Fixer',
  verb: 'LIGHT THE SIGN!',
  hint: 'Tap every DARK neon tile to light up the alley!',
  controlTag: 'TAP',
  durationMs: 5700,
  modes: ['vs', 'coop', 'survival'],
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
    // Guarantee at least 3 dark tiles
    for (let i = 0; i < total && darkCount < 3; i++) {
      if (tiles[i].on) {
        tiles[i].on = false;
        darkCount++;
      }
    }

    let finished = false;

    function layoutTiles() {
      const pad = 14;
      const maxW = Math.min(420, ctx.width - 40);
      const maxH = Math.min(310, ctx.height - 98);
      const tw = (maxW - pad * (cols - 1)) / cols;
      const th = (maxH - pad * (rows - 1)) / rows;
      const sx = (ctx.width - maxW) / 2;
      const sy = (ctx.height - maxH) / 2 + 20;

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
              // Gear 3 twist: tapping an already lit tile shorts it back OFF!
              t.on = false;
              ctx.audio.playFail();
              ctx.fx.shake(6, 0.14);
              ctx.fx.popup('SHORTED!', cx, cy - 12, ctx.palette.meterRed, 18);
            }
            break;
          }
        }
      },
      update(dt) {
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

        // Ambient glow brightens alley as more tubes turn ON!
        const glow = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.65);
        glow.addColorStop(0, `rgba(240, 190, 66, ${0.06 + litRatio * 0.28})`);
        glow.addColorStop(1, 'rgba(13, 19, 29, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);

        // Outer rusted Tokyo neon signboard frame
        const first = tiles[0].rect;
        const last = tiles[tiles.length - 1].rect;
        ctx.art.drawCelRect(
          g,
          first.x - 14,
          first.y - 14,
          last.x + last.w - first.x + 28,
          last.y + last.h - first.y + 28,
          16,
          '#1B2534'
        );

        for (const t of tiles) {
          const { x, y, w: tw, h: th } = t.rect;
          ctx.art.drawCelRect(g, x, y, tw, th, 12, t.on ? t.color : '#111824', false);
          if (t.on) {
            g.save();
            g.fillStyle = 'rgba(255,255,255,0.22)';
            g.fillRect(x + 6, y + 6, tw - 12, 8);
            g.restore();
          }
          ctx.art.drawCelText(
            g,
            t.sym,
            x + tw / 2,
            y + th / 2 + 2,
            Math.min(34, th * 0.48),
            t.on ? ctx.palette.ink : '#334458'
          );
          if (!t.on) {
            ctx.art.drawCelText(g, 'TAP', x + tw / 2, y + th - 12, 11, ctx.palette.periwinkle);
          }
        }

        const remaining = tiles.filter((t) => !t.on).length;
        ctx.art.drawCelText(
          g,
          remaining === 0 ? 'OPEN FOR BUSINESS!' : `TAP ${remaining} DARK ${remaining === 1 ? 'TUBE' : 'TUBES'}!`,
          w / 2,
          24,
          18,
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
