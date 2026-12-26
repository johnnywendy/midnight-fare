import { seededRandom } from './baseGame.js';

export default {
  id: 'karaoke-beat',
  title: 'Midnight Karaoke',
  verb: 'HIT THE NOTES!',
  hint: 'Tap anywhere when the golden ring hits the mic!',
  controlTag: 'RHYTHM',
  durationMs: 6600,
  modes: ['vs', 'coop', 'survival'],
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
        hitAt: 1.0 + i * spacing,
        nx: 0.24 + rng() * 0.52,
        ny: 0.3 + rng() * 0.36,
        state: 'pending',
        label: ['♪', '♫', '★', '♪'][i % 4],
      });
    }

    let hits = 0;
    let misses = 0;
    let finished = false;
    let eqPulse = 0;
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
      if (bestErr <= 0.27) {
        best.state = 'hit';
        hits += 1;
        eqPulse = 1;
        const perfect = bestErr < 0.11;
        if (perfect) ctx.fx.hitstop(0.04);
        ctx.audio.playCoin(0.95 + hits * 0.14);
        ctx.fx.burst(x, y, perfect ? ctx.palette.cabYellow : ctx.palette.mint, 16);
        ctx.fx.popup(perfect ? 'PERFECT!!' : 'NICE!', x, y - 24, perfect ? ctx.palette.cabYellow : ctx.palette.mint, 26);
      } else if (bestErr <= 0.56) {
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
      update(dt) {
        eqPulse = Math.max(0, eqPulse - dt * 3);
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

        const bg = g.createRadialGradient(w / 2, h * 0.35, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
        bg.addColorStop(0, '#3D2744');
        bg.addColorStop(0.6, '#1E1A30');
        bg.addColorStop(1, '#101420');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);

        // Spinning vinyl record silhouette behind stage
        g.save();
        g.translate(w / 2, h * 0.44);
        g.rotate(ctx.elapsed * 1.6);
        g.fillStyle = 'rgba(18, 21, 28, 0.45)';
        g.beginPath();
        g.arc(0, 0, Math.min(w, h) * 0.32, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(240, 190, 66, 0.16)';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(0, 0, Math.min(w, h) * 0.24, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = 'rgba(227, 75, 66, 0.35)';
        g.beginPath();
        g.arc(0, 0, Math.min(w, h) * 0.09, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Spotlight beams
        g.save();
        g.translate(w / 2, 0);
        for (let i = 0; i < 6; i++) {
          const a = Math.sin(ctx.elapsed * 1.5 + i) * 0.5 + (i - 2.5) * 0.28;
          g.fillStyle = i % 2 === 0 ? 'rgba(240,190,66,0.08)' : 'rgba(77,208,162,0.07)';
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.sin(a - 0.08) * h * 1.3, h * 1.2);
          g.lineTo(Math.sin(a + 0.08) * h * 1.3, h * 1.2);
          g.closePath();
          g.fill();
        }
        g.restore();

        // Bouncing retro equalizer bars behind lyric box
        const bars = 14;
        const bw = (w - 48) / bars;
        for (let i = 0; i < bars; i++) {
          const bh = 14 + Math.abs(Math.sin(ctx.elapsed * 7 + i * 0.8)) * (26 + eqPulse * 34);
          g.fillStyle = i % 2 === 0 ? 'rgba(240, 190, 66, 0.26)' : 'rgba(77, 208, 162, 0.24)';
          g.fillRect(24 + i * bw + 3, h - 58 - bh, bw - 6, bh);
        }

        // Retro lyric bar
        ctx.art.drawCelRect(g, 20, h - 54, w - 40, 38, 10, '#121824');
        ctx.art.drawCelText(g, `♪ MIDNIGHT TAXI ♪   HITS ${hits}/${needHits}`, w / 2, h - 35, 15, ctx.palette.cabYellow);

        // Rhythm rings
        for (const n of notes) {
          const dt = n.hitAt - ctx.elapsed;
          if (dt > approachTime || n.state !== 'pending') continue;

          const x = n.nx * w;
          const y = n.ny * h;
          const baseR = 35;
          const prog = Math.max(0, dt / approachTime);
          const outerR = baseR + prog * 76;
          const inWindow = Math.abs(dt) <= 0.2;

          g.fillStyle = inWindow ? ctx.palette.cabYellow : '#26384C';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(x, y, baseR, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          ctx.art.drawCelText(g, n.label, x, y + 2, 26, inWindow ? ctx.palette.ink : ctx.palette.cream);

          g.strokeStyle = inWindow ? ctx.palette.mint : ctx.palette.cabYellow;
          g.lineWidth = inWindow ? 6 : 4.5;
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
