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
  modes: ['vs', 'coop', 'survival', 'endless'],
  coopStyle: 'shared-gauge',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const orderLen = ctx.difficulty === 1 ? 3 : ctx.difficulty === 2 ? 4 : 5;
    let order = [];
    let step = 0;
    let bowlsServed = 0;
    let finished = false;
    let wrongTimer = 0;
    let happyTimer = 0;
    let bowlToppings = [];
    let flying = [];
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
      const pad = 10;
      const count = TOPPINGS.length;
      const bw = Math.min(130, (ctx.width - pad * (count + 1)) / count);
      const totalW = bw * count + pad * (count - 1);
      const startX = (ctx.width - totalW) / 2;
      const bh = Math.min(88, ctx.height * 0.21);
      const y = ctx.height - bh - 12;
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
        bowlSquash = 0.24;
        happyTimer = 0.45;
        ctx.audio.playSizzle();
        ctx.audio.playTap(1 + step * 0.12);
        ctx.fx.burst(cx, cy, ctx.palette.cabYellow, 8);

        const bx = ctx.width / 2;
        const by = ctx.height * 0.54;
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
          ctx.fx.hitstop(0.055);
          ctx.audio.playWin();
          ctx.fx.burst(ctx.width / 2, ctx.height * 0.52, ctx.palette.mint, 22);
          ctx.fx.popup('ORDER UP!!', ctx.width / 2, ctx.height * 0.4, ctx.palette.mint, 30);
          if (ctx.mode !== 'coop') {
            finished = true;
            ctx.complete(true, ctx.timeRemainingRatio());
          } else {
            nextOrder();
          }
        }
      } else {
        wrongTimer = 0.5;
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
        if (wrongTimer > 0) wrongTimer = Math.max(0, wrongTimer - dt);
        if (happyTimer > 0) happyTimer = Math.max(0, happyTimer - dt);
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

        // Warm late-night ramen yatai kitchen wall
        g.fillStyle = '#1B2432';
        g.fillRect(0, 0, w, h);
        // Subtle slatted wooden wall paneling
        g.fillStyle = 'rgba(240, 190, 66, 0.04)';
        for (let wx = 0; wx < w; wx += 36) g.fillRect(wx, 0, 14, h * 0.58);

        // Glowing crimson paper izakaya lanterns swaying on left & right
        drawLantern(g, 34, 70, ctx.elapsed, '麺', ctx.palette);
        drawLantern(g, w - 34, 70, ctx.elapsed + 1.2, '酒', ctx.palette);

        // Noren indigo cloth curtain panels at top
        const norenH = 38;
        for (let i = 0; i < 6; i++) {
          const nw = w / 6;
          g.fillStyle = i % 2 === 0 ? '#243D4B' : '#2C4959';
          g.fillRect(i * nw + 2, 0, nw - 4, norenH);
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.strokeRect(i * nw + 2, 0, nw - 4, norenH);
        }

        // Poko the Capybara Ramen Master cooking right behind the counter!
        const pokoExpr = finished ? 'hyped' : wrongTimer > 0 ? 'shocked' : happyTimer > 0 ? 'happy' : 'idle';
        const pokoSize = w < 440 ? 64 : 84;
        const pokoX = Math.max(12, w * 0.14 - pokoSize / 2);
        const pokoY = h * 0.56 - pokoSize + 10 + Math.sin(ctx.elapsed * 5) * 2;
        ctx.cast.drawInset(g, 'capybara', pokoExpr, pokoX, pokoY, pokoSize, {
          tilt: -0.04,
          label: 'CHEF POKO',
          badgeColor: ctx.palette.cabYellow,
        });

        // Warm cypress wood ramen counter with wood-grain stripes
        g.fillStyle = '#8C5B38';
        g.fillRect(0, h * 0.56, w, h * 0.44);
        g.fillStyle = '#A87148';
        g.fillRect(0, h * 0.56, w, 14);
        g.fillStyle = 'rgba(18, 21, 28, 0.14)';
        g.fillRect(0, h * 0.56 + 14, w, 8);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, h * 0.56);
        g.lineTo(w, h * 0.56);
        g.stroke();

        // Paper Order Ticket pinned to noren
        const ticketW = Math.min(w - 92, order.length * 60 + 36);
        const ticketX = (w - ticketW) / 2;
        const ticketY = 46;
        ctx.art.drawCelRect(g, ticketX, ticketY, ticketW, 66, 12, ctx.palette.cream);

        for (let i = 0; i < order.length; i++) {
          const item = order[i];
          const ix = ticketX + 26 + i * ((ticketW - 52) / Math.max(1, order.length - 1));
          const iy = ticketY + 33;
          const done = i < step;
          const active = i === step;

          if (active) {
            const bob = Math.sin(ctx.elapsed * 12) * 3;
            g.fillStyle = ctx.palette.cabYellow;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(ix, iy, 23, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.art.drawCelText(g, '▼', ix, ticketY - 7 + bob, 13, ctx.palette.cabYellow);
          }

          drawToppingIcon(g, item, ix, iy, 15, ctx.palette.ink);

          if (done) {
            g.fillStyle = 'rgba(77, 208, 162, 0.88)';
            g.beginPath();
            g.arc(ix, iy, 16, 0, Math.PI * 2);
            g.fill();
            ctx.art.drawCelText(g, '✓', ix, iy + 1, 17, ctx.palette.ink);
          }
        }

        // Steaming Ramen Bowl with simmering broth ripples & chopsticks
        const bx = w / 2 + (w > 460 ? 24 : 18);
        const by = h * 0.54;
        const br = Math.min(78, w * 0.21);

        g.save();
        g.translate(bx, by + 6);
        g.scale(1 + bowlSquash * 0.35, 1 - bowlSquash * 0.25);
        g.translate(-bx, -(by + 6));

        // Steam wisps
        g.strokeStyle = 'rgba(245, 239, 224, 0.44)';
        g.lineWidth = 3;
        for (let s = -1; s <= 1; s++) {
          const sx = bx + s * 26;
          const wave = Math.sin(ctx.elapsed * 5.5 + s) * 6;
          g.beginPath();
          g.moveTo(sx, by - br * 0.5);
          g.quadraticCurveTo(sx + wave, by - br * 0.88, sx - wave, by - br * 1.15);
          g.stroke();
        }

        // Ceramic bowl with classic gold rim accent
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

        // Swirling golden noodles inside broth
        g.strokeStyle = '#F7DF9C';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(bx, by + 8, br * 0.68, br * 0.22, 0, 0.2, Math.PI * 1.6);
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

        // Flying toppings arc
        for (const f of flying) {
          const x = lerp(f.sx, f.tx, f.p);
          const y = lerp(f.sy, f.ty, f.p) - Math.sin(f.p * Math.PI) * 85;
          drawToppingIcon(g, f.topping, x, y, 20, ctx.palette.ink);
        }

        if (ctx.mode === 'coop' && bowlsServed > 0) {
          ctx.art.drawCelText(g, `${bowlsServed} BOWLS SERVED`, bx, by + br + 10, 15, ctx.palette.cabYellow);
        }

        // Chunky tactile topping bowls
        for (let i = 0; i < buttons.length; i++) {
          const b = buttons[i];
          const isNext = order[step]?.id === b.topping.id && !finished;
          ctx.art.drawCelRect(g, b.x, b.y, b.w, b.h, 14, isNext ? '#243D4B' : ctx.palette.night850);
          drawToppingIcon(g, b.topping, b.x + b.w / 2, b.y + b.h * 0.4, 22, ctx.palette.ink);
          ctx.art.drawCelText(g, b.topping.label, b.x + b.w / 2, b.y + b.h - 15, 13, ctx.palette.cream);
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

function drawLantern(g, x, y, t, sym, palette) {
  g.save();
  g.translate(x, y - 24);
  g.rotate(Math.sin(t * 2.2) * 0.08);
  g.fillStyle = 'rgba(227, 75, 66, 0.24)';
  g.beginPath();
  g.arc(0, 24, 30, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = palette.meterRed;
  g.strokeStyle = palette.ink;
  g.lineWidth = 2.6;
  g.beginPath();
  g.ellipse(0, 24, 15, 21, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = palette.ink;
  g.fillRect(-9, 2, 18, 5);
  g.fillRect(-9, 43, 18, 5);
  g.fillStyle = palette.cream;
  g.font = `800 13px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(sym, 0, 24);
  g.restore();
}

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
