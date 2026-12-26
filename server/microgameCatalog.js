/**
 * Server-side micro-game catalog (20 games: 18 regular + 2 Boss Finales).
 * Keep IDs synchronized with public/js/games/registry.js.
 */
export const MICROGAME_CATALOG = [
  {
    id: 'brake-check',
    title: 'Brake Check',
    verb: 'STOP AT THE LINE!',
    hint: 'Tap once inside the gold crosswalk zone',
    controlTag: 'TAP',
    durationMs: 5600,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'ramen-rush',
    title: 'Ramen Rush',
    verb: 'SERVE THE BOWL!',
    hint: 'Tap the order toppings from left to right',
    controlTag: 'TAP',
    durationMs: 6800,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 3,
    isBoss: false,
  },
  {
    id: 'vending-jam',
    title: 'Vending Jam',
    verb: 'SHAKE IT LOOSE!',
    hint: 'Mash tap fast to drop the hot coffee',
    controlTag: 'MASH',
    durationMs: 5500,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 12,
    isBoss: false,
  },
  {
    id: 'rain-wiper',
    title: 'Rain Wiper',
    verb: 'WIPE THE GLASS!',
    hint: 'Rub across the foggy windshield',
    controlTag: 'SWIPE',
    durationMs: 6100,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 100,
    isBoss: false,
  },
  {
    id: 'crosswalk-dodge',
    title: 'Shibuya Dodge',
    verb: 'DODGE THE CROWD!',
    hint: 'Drag to weave through rainy umbrellas',
    controlTag: 'DRAG',
    durationMs: 6200,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'meter-match',
    title: 'Exact Fare',
    verb: 'LOCK THE METER!',
    hint: 'Tap when the glowing needle enters GOLD',
    controlTag: 'TAP',
    durationMs: 5600,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'karaoke-beat',
    title: 'Midnight Karaoke',
    verb: 'HIT THE NOTES!',
    hint: 'Tap as each golden ring hits the mic',
    controlTag: 'RHYTHM',
    durationMs: 6600,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'stray-cat',
    title: 'Alley Calico',
    verb: 'SPOT THE CALICO!',
    hint: 'Tap the tricolor calico cat peeking out',
    controlTag: 'TAP',
    durationMs: 6000,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'late-train',
    title: 'Last Yamanote',
    verb: 'HOLD THE DOOR!',
    hint: 'Hold until GREEN chime, then release!',
    controlTag: 'HOLD',
    durationMs: 5900,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'noodle-slurp',
    title: 'Midnight Slurp',
    verb: 'SLURP IT UP!',
    hint: 'Swipe UP repeatedly to slurp the udon!',
    controlTag: 'SWIPE',
    durationMs: 5800,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 100,
    isBoss: false,
  },
  {
    id: 'coin-catch',
    title: 'Tip Rain',
    verb: 'CATCH THE TIPS!',
    hint: 'Drag the cabbie cap to catch gold coins!',
    controlTag: 'DRAG',
    durationMs: 6400,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 5,
    isBoss: false,
  },
  {
    id: 'neon-switch',
    title: 'Neon Fixer',
    verb: 'LIGHT THE SIGN!',
    hint: 'Tap every dark neon tube to light the alley!',
    controlTag: 'TAP',
    durationMs: 5700,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'cab-sprint',
    title: 'Flag The Cab',
    verb: 'RUN! LEFT-RIGHT!',
    hint: 'Alternate LEFT & RIGHT taps to catch the cab!',
    controlTag: 'MASH',
    durationMs: 6000,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 14,
    isBoss: false,
  },
  {
    id: 'bento-slice',
    title: 'Midnight Sushi',
    verb: 'SLICE THE ROLLS!',
    hint: 'Swipe through sushi rolls — avoid wasabi bombs!',
    controlTag: 'SWIPE',
    durationMs: 6300,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'crosswalk-photo',
    title: 'Snap The Scoop',
    verb: 'SNAP THE SCOOP!',
    hint: 'Frame the mystery suspect in GREEN & tap!',
    controlTag: 'TAP',
    durationMs: 5800,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'ticket-gate',
    title: 'Rush Hour Gate',
    verb: 'TAP THE IC CARD!',
    hint: 'Drag your mint IC card onto the blue pad!',
    controlTag: 'DRAG',
    durationMs: 5600,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'capsule-gacha',
    title: 'Gacha Crank',
    verb: 'CRANK THE GACHA!',
    hint: 'Spin the chrome dial to drop the rare capsule!',
    controlTag: 'SWIPE',
    durationMs: 5800,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 100,
    isBoss: false,
  },
  {
    id: 'taiyaki-flip',
    title: 'Taiyaki Flip',
    verb: 'FLIP THE TAIYAKI!',
    hint: 'Tap each sizzling fish when it turns GOLDEN!',
    controlTag: 'TAP',
    durationMs: 6200,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 4,
    isBoss: false,
  },
  {
    id: 'midnight-chase',
    title: 'Midnight Escape',
    verb: 'SHAKE THE TAIL!',
    hint: 'Steer lanes, dodge cones & hit GOLD BOOSTS!',
    controlTag: 'BOSS',
    durationMs: 10800,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 100,
    isBoss: true,
  },
  {
    id: 'tokyo-tower-boss',
    title: 'Storm Dash',
    verb: 'OUTRUN THE STORM!',
    hint: 'Phase 1: WIPE mist • Phase 2: MASH TURBO!',
    controlTag: 'BOSS',
    durationMs: 11200,
    modes: ['vs', 'coop', 'survival', 'endless'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 100,
    isBoss: true,
  },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildMatchDeck(normalCount, includeBoss, mode, mutator = 'standard') {
  const eligible = MICROGAME_CATALOG.filter(
    (g) => !g.isBoss && g.modes.includes(mode)
  );
  const bosses = MICROGAME_CATALOG.filter(
    (g) => g.isBoss && g.modes.includes(mode)
  );

  if (mutator === 'boss-rush' && bosses.length > 0) {
    const deck = [];
    const regBag = shuffle(eligible);
    for (let i = 0; i < normalCount; i++) {
      if (i % 2 === 1) {
        deck.push(bosses[Math.floor(i / 2) % bosses.length]);
      } else {
        deck.push(regBag[i % regBag.length]);
      }
    }
    deck.push(bosses[Math.floor(Math.random() * bosses.length)]);
    return deck;
  }

  const deck = [];
  let bag = [];
  while (deck.length < normalCount) {
    if (bag.length === 0) {
      bag = shuffle(eligible);
      if (deck.length > 0 && bag[0].id === deck[deck.length - 1].id && bag.length > 1) {
        [bag[0], bag[1]] = [bag[1], bag[0]];
      }
    }
    deck.push(bag.shift());
  }

  if (includeBoss && bosses.length > 0) {
    deck.push(bosses[Math.floor(Math.random() * bosses.length)]);
  }
  return deck;
}

export function pickNextEndlessGame(roundIndex, lastGameId) {
  const bosses = MICROGAME_CATALOG.filter((g) => g.isBoss);
  if (roundIndex > 0 && (roundIndex + 1) % 6 === 0 && bosses.length > 0) {
    return bosses[Math.floor(roundIndex / 6) % bosses.length];
  }
  const pool = MICROGAME_CATALOG.filter((g) => !g.isBoss && g.id !== lastGameId);
  return pool[Math.floor(Math.random() * pool.length)] || MICROGAME_CATALOG[0];
}
