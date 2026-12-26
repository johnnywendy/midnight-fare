import { seededRandom } from './baseGame.js';

export default {
  id: 'karaoke-beat',
  title: 'Midnight Karaoke',
  verb: 'HIT THE NOTES!',
  hint: 'Tap anywhere when the golden ring hits the mic!',
  controlTag: 'RHYTHM',
  durationMs: 6800,
  modes: ['vs', 'coop'],
  coopStyle: 'quota',
  isBoss: false,

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    const noteCount = ctx.difficulty === 1 ? 3 : 4;
    const approachTime = ctx.difficulty === 1 ? 1.05 : ctx.difficulty === 2 ? 0.88 : 0.76;
    const spacing = (ctx.durationMs / 1000 - 1.3) / noteCount;

    const notes = [];
    for (let i = 0; i < noteCount; i++) {
      notes.push({
        hitAt: 1.05 + i * spacing,
        nx: 0.25 + rng() * 0.5,
        ny: 0.32 + rng() * 0.36,
        state: 'pending', // 'pending' | 'hit' | 'miss'
        label: ['♪', '♫', '★', '♪'][i % 4],
      });
    }

    let hits = 0;
    let misses = 0;
    let finished = false;
    const needHits = Math.max(2, noteCount - 1);

    function checkCompletion() {
      if (finished) return;
      if (hits >= needHits && notes.every((n) => n.state !== 'pending')) {
        finished = true;
        ctx.audio.playWin();
        ctx.complete(true, Math.max(0.25, ctx.timeRemainingRatio()));
      } else if (misses > noteCount - needHits) {
        finished = true;
        ctx.audio.playFail();
        ctx.complete(false, 0);
      } else if (notes.every((n) => n.state !== 'pending')) {
        finished = true;
        const ok = hits >= needHits;
        if (ok) ctx.audio.playWin();
        else ctx.audio.playFail();
        ctx.complete(ok, ok ? 0.35 : 0);
      }
    }

    function tapBeat() {
      if (finished) return;
      // Find closest pending note
      let best = null;
      let bestErr = Infinity;
      for (const n of notes) {
        if (n.state !== 'pending') continue;
        const err = Math.abs(ctx.elapsed - n.hitAt);
        if (err < bestErr) {
          bestErr = err;
          best = n;
        }
      }
      if (!best) return;

      const x = best.nx * ctx.width;
      const y = best.ny * ctx.height;
      if (bestErr <= 0.26) {
        best.state = 'hit';
        hits += 1;
        ctx.audio.playTap(1.15 + hits * 0.15);
        ctx.fx.burst(x, y, ctx.palette.mint, 14);
        ctx.fx.popup(bestErr < 0.11 ? 'PERFECT!' : 'NICE!', x, y - 24, ctx.palette.mint, 24);
      } else if (bestErr <= 0.55) {
        best.state = 'miss';
        misses += 1;
        ctx.audio.playFail();
        ctx.fx.shake(7, 0.18);
        ctx.fx.popup('OFF BEAT!', x, y - 24, ctx.palette.meterRed, 22);
      }
      checkCompletion();
    }

    return {
      onPointerDown() {
        tapBeat();
      },
      onKeyDown(key) {
        if (key === ' ' || key === 'Enter') tapBeat();
      },
      update() {
        if (finished) return;
        for (const n of notes) {
          if (n.state === 'pending' && ctx.elapsed > n.hitAt + 0.28) {
            n.state = 'miss';
            misses += 1;
            ctx.audio.playFail();
            ctx.fx.popup('MISS!', n.nx * ctx.width, n.ny * ctx.height - 20, ctx.palette.meterRed, 22);
            checkCompletion();
          }
        }
      },
      render(g) {
        const w = ctx.width;
        const h = ctx.height;

        // Moody Ginza snack-bar karaoke booth
        const bg = g.createRadialGradient(w / 2, h * 0.35, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
        bg.addColorStop(0, '#3D2744');
        bg.addColorStop(0.6, '#1E1A30');
        bg.addColorStop(1, '#101420');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);

        // Rotating soft disco beams
        g.save();
        g.translate(w / 2, 0);
        for (let i = 0; i < 6; i++) {
          const a = Math.sin(ctx.elapsed * 1.4 + i) * 0.5 + (i - 2.5) * 0.28;
          g.fillStyle = i % 2 === 0 ? 'rgba(240,190,66,0.08)' : 'rgba(77,208,162,0.07)';
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.sin(a - 0.08) * h * 1.3, h * 1.2);
          g.lineTo(Math.sin(a + 0.08) * h * 1.3, h * 1.2);
          g.closePath();
          g.fill();
        }
        g.restore();

        // Retro lyric bar at bottom
        ctx.art.drawCelRect(g, 20, h - 54, w - 40, 38, 10, '#121824');
        ctx.art.drawCelText(g, `HITS: ${hits} / ${needHits}`, w / 2, h - 35, 16, ctx.palette.cabYellow);

        // Draw active & upcoming rhythm rings
        for (const n of notes) {
          const dt = n.hitAt - ctx.elapsed;
          if (dt > approachTime || n.state !== 'pending') continue;

          const x = n.nx * w;
          const y = n.ny * h;
          const baseR = 34;
          const prog = Math.max(0, dt / approachTime);
          const outerR = baseR + prog * 74;

          // Target mic circle
          g.fillStyle = Math.abs(dt) <= 0.18 ? ctx.palette.cabYellow : '#26384C';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(x, y, baseR, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          ctx.art.drawCelText(g, n.label, x, y + 2, 26, ctx.palette.cream);

          // Shrinking golden approach ring
          g.strokeStyle = Math.abs(dt) <= 0.18 ? ctx.palette.mint : ctx.palette.cabYellow;
          g.lineWidth = 5;
          g.beginPath();
          g.arc(x, y, outerR, 0, Math.PI * 2);
          g.stroke();
        }
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(hits >= needHits, 0);
        }
      },
      destroy() {},
    };
  },
};
