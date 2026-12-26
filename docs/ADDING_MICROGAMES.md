# Adding New Micro-Games, Characters & Modes

Midnight Fare is architected so new micro-games, characters, and difficulty tweaks can be added with minimal boilerplate.

---

## Adding a New Micro-Game (3 Steps)

### Step 1: Create the Micro-Game Module
Add a new file in `public/js/games/XX-your-game.js` exporting a default micro-game descriptor:

```js
import { seededRandom, clamp } from './baseGame.js';

export default {
  id: 'my-microgame',            // Unique slug matching server/microgameCatalog.js
  title: 'Late Night Tip',       // Display title in practice mode & recaps
  verb: 'DROP THE COINS!',       // 2-4 word anime action banner (uppercase)
  hint: 'Tap fast before the cab pulls away',
  controlTag: 'TAP',             // TAP | MASH | SWIPE | DRAG | HOLD | RHYTHM
  durationMs: 5800,              // Base duration at Gear 1 (scaled down automatically at higher gears)
  modes: ['vs', 'coop'],         // Supported modes
  coopStyle: 'shared-gauge',     // 'shared-gauge' (team fills shared goal) or 'quota' (% of players must clear)
  isBoss: false,                 // Set true for finale boss micro-games

  mount(ctx) {
    const rng = seededRandom(ctx.seed);
    let progress = 0;
    const goal = 6 + ctx.difficulty * 2;
    let finished = false;

    return {
      onPointerDown(x, y) {
        if (finished) return;
        progress += 1;
        ctx.audio.playTap();
        ctx.fx.burst(x, y, ctx.palette.cabYellow, 8);
        if (ctx.mode === 'coop' && ctx.coopStyle === 'shared-gauge') {
          ctx.reportCoopProgress(1);
        }
        if (progress >= goal && ctx.mode !== 'coop') {
          finished = true;
          ctx.complete(true, ctx.timeRemainingRatio());
        }
      },
      update(dt) {
        // Advance animations / physics
      },
      render(g) {
        ctx.art.drawNightBackdrop(g, ctx.width, ctx.height, ctx.elapsed);
        // Draw cel-shaded props using ctx.art helpers & ctx.palette tokens
      },
      onTimeout() {
        if (!finished) {
          finished = true;
          ctx.complete(progress >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
```

### Step 2: Register on the Client
Import and add your module to `MICROGAMES` in `public/js/games/registry.js`.

### Step 3: Register Metadata on the Server
Add a matching entry to `MICROGAME_CATALOG` in `server/microgameCatalog.js` with `id`, `title`, `verb`, `durationMs`, `modes`, `coopStyle`, `isBoss`, and optional `coopPerPlayerTarget` (for `shared-gauge` games).

That's it! Your micro-game automatically appears in:
- VS Mode rotations
- Co-op Mode rotations (with automatic 1–8 player scaling)
- Solo Practice / Micro-Game Selector (for instant playtesting)
- Bot AI simulation

---

## Adding a New Character
Add a new entry to `CHARACTERS` in `public/js/art/characters.js` with an `id`, `name`, `species`, `role`, `accent`, `coat`, `tagline`, and an SVG head renderer supporting `expr` (`'idle' | 'happy' | 'shocked' | 'cool'`). The lobby picker, HUD portraits, bots, and podium automatically pick it up.

---

## Tuning Pacing & Difficulty
All timing, gear speeds, scoring formulas, and Co-op life counts live in `server/config.js`.
