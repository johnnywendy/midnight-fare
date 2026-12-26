/**
 * Server-side micro-game catalog.
 * Keep IDs synchronized with public/js/games/registry.js.
 */
export const MICROGAME_CATALOG = [
  {
    id: 'brake-check',
    title: 'Brake Check',
    verb: 'STOP AT THE LINE!',
    hint: 'Tap once inside the crosswalk zone',
    controlTag: 'TAP',
    durationMs: 5800,
    modes: ['vs', 'coop'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'ramen-rush',
    title: 'Ramen Rush',
    verb: 'SERVE THE BOWL!',
    hint: 'Tap the requested toppings in order',
    controlTag: 'TAP',
    durationMs: 6800,
    modes: ['vs', 'coop'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 3,
    isBoss: false,
  },
  {
    id: 'vending-jam',
    title: 'Vending Jam',
    verb: 'SHAKE IT LOOSE!',
    hint: 'Tap fast to drop the midnight coffee',
    controlTag: 'MASH',
    durationMs: 5600,
    modes: ['vs', 'coop'],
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
    durationMs: 6200,
    modes: ['vs', 'coop'],
    coopStyle: 'shared-gauge',
    coopPerPlayerTarget: 100,
    isBoss: false,
  },
  {
    id: 'crosswalk-dodge',
    title: 'Shibuya Dodge',
    verb: 'DODGE THE CROWD!',
    hint: 'Drag to weave through umbrellas',
    controlTag: 'DRAG',
    durationMs: 6400,
    modes: ['vs', 'coop'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'meter-match',
    title: 'Exact Fare',
    verb: 'LOCK THE METER!',
    hint: 'Stop the spinning fare inside gold',
    controlTag: 'TAP',
    durationMs: 5800,
    modes: ['vs', 'coop'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'karaoke-beat',
    title: 'Midnight Karaoke',
    verb: 'HIT THE NOTES!',
    hint: 'Tap as each golden ring hits the mic',
    controlTag: 'RHYTHM',
    durationMs: 6800,
    modes: ['vs', 'coop'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'stray-cat',
    title: 'Alley Calico',
    verb: 'SPOT THE CALICO!',
    hint: 'Find the calico cat peeking from crates',
    controlTag: 'TAP',
    durationMs: 6200,
    modes: ['vs', 'coop'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'late-train',
    title: 'Last Yamanote',
    verb: 'HOLD THE DOOR!',
    hint: 'Hold until the green chime, then release!',
    controlTag: 'HOLD',
    durationMs: 6000,
    modes: ['vs', 'coop'],
    coopStyle: 'quota',
    isBoss: false,
  },
  {
    id: 'midnight-chase',
    title: 'Midnight Escape',
    verb: 'SHAKE THE TAIL!',
    hint: 'Steer lanes, grab boost & outrun the sedan!',
    controlTag: 'BOSS',
    durationMs: 11200,
    modes: ['vs', 'coop'],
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

export function buildMatchDeck(normalCount, includeBoss, mode) {
  const eligible = MICROGAME_CATALOG.filter(
    (g) => !g.isBoss && g.modes.includes(mode)
  );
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

  if (includeBoss) {
    const bosses = MICROGAME_CATALOG.filter(
      (g) => g.isBoss && g.modes.includes(mode)
    );
    if (bosses.length > 0) {
      deck.push(bosses[Math.floor(Math.random() * bosses.length)]);
    }
  }
  return deck;
}
