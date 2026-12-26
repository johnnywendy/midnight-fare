import { seededRandom, pointInRect, lerp } from './baseGame.js';
import { roundRect } from '../art/stageArt.js';

const TOPPINGS = [
  { id: 'egg', label: 'EGG', color: '#F5EFE0', inner: '#F29F38' },
  { id: 'pork', label: 'PORK', color: '#C97254', inner: '#E8A587' },
  { id: 'naruto', label: 'SWIRL', color: '#FFF8EB', inner: '#E34B42' },
  { id: 'nori', label: 'NORI', color: '#243D37', inner: '#3E6B5C' },
];

export default {
  id: 'ramen-rush',
  title: 'Ramen Rush',
  verb: 'SERVE THE BOWL!',
  hint: 'Tap the order toppings from left to right',
  controlTag: 'TAP',
  durationMs: 6800,
  modes: ['vs', 'coop', 'survival'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const orderLen = ctx.difficulty === 1 ? 3 : ctx.difficulty === 2 ? 4 : 5;
    let order = [];
    let step = 0;
    let bowlsServed = 0;
    let finished = false;
    let bowlToppings = [];
    let flying = []; // arcing toppings in flight
    let bowlSquash = 0;
    let buttons = [];

    function nextOrder() {
      order = [];
      for (let i = 0; i < orderLen; i++) {
        order.push(TOPPINGS[Math.floor(rng() * TOPPINGS.length)]);
      }
      step = 0;
      bowlToppings = [];
    }
    nextOrder();

    function computeButtons() {
      const pad = 12;
      const count = TOPPINGS.length;
      const bw = Math.min(130, (ctx.width - pad * (count + 1)) / count);
      const totalW = bw * count + pad * (count - 1);
      const startX = (ctx.width - totalW) / 2;
      const bh = Math.min(92, ctx.height * 0.22);
      const y = ctx.height - bh - 14;
      buttons = TOPPINGS.map((t, idx) => ({
        topping: t,
        x: startX + idx * (bw + pad),
        y,
        w: bw,
        h: bh,
      }));
    }

    function pickTopping(t, cx, cy) {
      if (finished) return;
      const expected = order[step];
      if (t.id === expected.id) {
        const slotIdx = step;
        step += 1;
        bowlSquash = 0.22;
        ctx.audio.playSizzle();
        ctx.audio.playTap(1 + step * 0.12);
        ctx.fx.burst(cx, cy, ctx.palette.cabYellow, 8);

        // Launch flying topping arc into the bowl
        const bx = ctx.width / 2;
        const by = ctx.height * 0.53;
        const ang = (slotIdx / Math.max(1, orderLen)) * Math.PI * 2;
        flying.push({
          topping: t,
          sx: cx,
          sy: cy,
          tx: bx + Math.cos(ang) * 32,
          ty: by + 4 + Math.sin(ang) * 14,
          p: 0,
        });

        if (ctx.mode === 'coop') {
          ctx.reportCoopProgress(1);
        }

        if (step >= order.length) {
          bowlsServed += 1;
          ctx.fx.hitstop(0.05);
          ctx.audio.playWin();
          ctx.fx.burst(ctx.width / 2, ctx.height * 0.52, ctx.palette.mint, 20);
          ctx.fx.popup('ORDER UP!!', ctx.width / 2, ctx.height * 0.4, ctx.palette.mint, 30);
          if (ctx.mode !== 'coop') {
            finished = true;
            ctx.complete(true, ctx.timeRemainingRatio());
          } else {
            nextOrder();
          }
        }
      } else {
        ctx.audio.playFail();
        ctx.fx.shake(8, 0.2);
        ctx.fx.popup('WRONG!', cx, cy - 16, ctx.palette.meterRed, 22);
      }
    }

    return {
      onPointerDown(x, y) {
        computeButtons();
        for (const b of buttons) {
          if (pointInRect(x, y, b.x, b.y, b.w, b.h)) {
            pickTopping(b.topping, b.x + b.w / 2, b.y + b.h / 2);
            break;
          }
        }
      },
      onKeyDown(key) {
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < TOPPINGS.length) {
          computeButtons();
          const b = buttons[idx];
          pickTopping(b.topping, b.x + b.w / 2, b.y + b.h / 2);
        }
      },
      update(dt) {
        bowlSquash *= Math.pow(0.001, dt);
        for (let i = flying.length - 1; i >= 0; i--) {
          const f = flying[i];
          f.p += dt * 5.2;
          if (f.p >= 1) {
            bowlToppings.push(f.topping);
            flying.splice(i, 1);
          }
        }
      },
      render(g) {
        computeButtons();
        const w = ctx.width;
        const h = ctx.height;

        g.fillStyle = '#1A2433';
        g.fillRect(0, 0, w, h);

        // Noren curtain top
        const norenH = 40;
        for (let i = 0; i < 6; i++) {
          const nw = w / 6;
          g.fillStyle = i % 2 === 0 ? '#243D4B' : '#2C4959';
          g.fillRect(i * nw + 2, 0, nw - 4, norenH);
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.strokeRect(i * nw + 2, 0, nw - 4, norenH);
        }

        // Warm wood counter
        g.fillStyle = '#8C5B38';
        g.fillRect(0, h * 0.56, w, h * 0.44);
        g.fillStyle = '#A66F47';
        g.fillRect(0, h * 0.56, w, 14);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, h * 0.56);
        g.lineTo(w, h * 0.56);
        g.stroke();

        // Order Ticket
        const ticketW = Math.min(w - 24, order.length * 64 + 34);
        const ticketX = (w - ticketW) / 2;
        const ticketY = 50;
        ctx.art.drawCelRect(g, ticketX, ticketY, ticketW, 68, 12, ctx.palette.cream);

        for (let i = 0; i < order.length; i++) {
          const item = order[i];
          const ix = ticketX + 26 + i * ((ticketW - 52) / Math.max(1, order.length - 1));
          const iy = ticketY + 34;
          const done = i < step;
          const active = i === step;

          if (active) {
            const bob = Math.sin(ctx.elapsed * 12) * 3;
            g.fillStyle = ctx.palette.cabYellow;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(ix, iy, 24, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.art.drawCelText(g, '▼', ix, ticketY - 8 + bob, 14, ctx.palette.cabYellow);
          }

          drawToppingIcon(g, item, ix, iy, 16, ctx.palette.ink);

          if (done) {
            g.fillStyle = 'rgba(77, 208, 162, 0.88)';
            g.beginPath();
            g.arc(ix, iy, 17, 0, Math.PI * 2);
            g.fill();
            ctx.art.drawCelText(g, '✓', ix, iy + 1, 18, ctx.palette.ink);
          }
        }

        // Steaming Ramen Bowl with squash-and-stretch impact
        const bx = w / 2;
        const by = h * 0.53;
        const br = Math.min(82, w * 0.22);

        g.save();
        g.translate(bx, by + 6);
        g.scale(1 + bowlSquash * 0.35, 1 - bowlSquash * 0.25);
        g.translate(-bx, -(by + 6));

        // Steam
        g.strokeStyle = 'rgba(245, 239, 224, 0.4)';
        g.lineWidth = 3;
        for (let s = -1; s <= 1; s++) {
          const sx = bx + s * 28;
          const wave = Math.sin(ctx.elapsed * 5.5 + s) * 6;
          g.beginPath();
          g.moveTo(sx, by - br * 0.55);
          g.quadraticCurveTo(sx + wave, by - br * 0.9, sx - wave, by - br * 1.18);
          g.stroke();
        }

        g.fillStyle = '#E34B42';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(bx, by + 6, br, 0, Math.PI);
        g.closePath();
        g.fill();
        g.stroke();

        g.fillStyle = '#D9933B';
        g.beginPath();
        g.ellipse(bx, by + 6, br, br * 0.42, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        bowlToppings.forEach((t, idx) => {
          const ang = (idx / Math.max(1, orderLen)) * Math.PI * 2;
          drawToppingIcon(
            g,
            t,
            bx + Math.cos(ang) * (br * 0.42),
            by + 4 + Math.sin(ang) * (br * 0.16),
            16,
            ctx.palette.ink
          );
        });
        g.restore();

        // Render flying toppings in parabolic arc
        for (const f of flying) {
          const x = lerp(f.sx, f.tx, f.p);
          const y = lerp(f.sy, f.ty, f.p) - Math.sin(f.p * Math.PI) * 85;
          drawToppingIcon(g, f.topping, x, y, 20, ctx.palette.ink);
        }

        if (ctx.mode === 'coop' && bowlsServed > 0) {
          ctx.art.drawCelText(g, `${bowlsServed} BOWLS SERVED`, bx, by + br + 12, 16, ctx.palette.cabYellow);
        }

        // Chunky Topping Buttons
        for (let i = 0; i < buttons.length; i++) {
          const b = buttons[i];
          ctx.art.drawCelRect(g, b.x, b.y, b.w, b.h, 14, ctx.palette.night850);
          drawToppingIcon(g, b.topping, b.x + b.w / 2, b.y + b.h * 0.4, 22, ctx.palette.ink);
          ctx.art.drawCelText(g, b.topping.label, b.x + b.w / 2, b.y + b.h - 16, 14, ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(bowlsServed > 0, 0);
        }
      },
      destroy() {},
    };
  },
};

function drawToppingIcon(g, item, x, y, r, ink) {
  g.save();
  g.strokeStyle = ink;
  g.lineWidth = 2.6;
  if (item.id === 'egg') {
    g.fillStyle = item.color;
    g.beginPath();
    g.ellipse(x, y, r * 0.9, r * 1.1, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = item.inner;
    g.beginPath();
    g.arc(x, y + r * 0.15, r * 0.48, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  } else if (item.id === 'pork') {
    g.fillStyle = item.color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = item.inner;
    g.beginPath();
    g.arc(x, y, r * 0.62, 0, Math.PI * 2);
    g.fill();
  } else if (item.id === 'naruto') {
    g.fillStyle = item.color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = item.inner;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, r * 0.45, 0, Math.PI * 1.7);
    g.stroke();
  } else {
    g.fillStyle = item.color;
    roundRect(g, x - r * 0.85, y - r * 0.95, r * 1.7, r * 1.9, 4);
    g.fill();
    g.stroke();
    g.fillStyle = item.inner;
    g.fillRect(x - r * 0.55, y - r * 0.6, r * 1.1, 3);
    g.fillRect(x - r * 0.55, y, r * 1.1, 3);
  }
  g.restore();
}
