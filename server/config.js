export const CONFIG = {
  MAX_PLAYERS: 8,
  ROOM_CODE_LENGTH: 4,
  ROOM_CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  COOP_MAX_HEARTS: 4,
  SURVIVAL_HEARTS: 3,
  RECONNECT_GRACE_MS: 45_000,
  ROOM_IDLE_TTL_MS: 15 * 60_000,
  WS_HEARTBEAT_MS: 25_000,

  TIMINGS: {
    BRIEFING_MS: 1900,
    SPEEDUP_BRIEFING_MS: 2550,
    BOSS_BRIEFING_MS: 2750,
    INTERMISSION_MS: 2800,
    GRACE_RESULT_MS: 500,
  },

  GAME_LENGTHS: {
    quick: { label: 'Short Ride', normalRounds: 6, includeBoss: true },
    standard: { label: 'Midnight Shift', normalRounds: 9, includeBoss: true },
    marathon: { label: 'Until Dawn', normalRounds: 13, includeBoss: true },
  },

  MUTATORS: {
    standard: { label: 'Classic', desc: 'Balanced gears & surprise twists' },
    fever: { label: 'Fever Night', desc: 'Wild 2× / Turbo / Heal every stop' },
    chaos: { label: 'Turbo Chaos', desc: 'Starts fast at Gear 2!' },
    'boss-rush': { label: 'Boss Rush', desc: 'Extra high-stakes Boss stages' },
  },

  SCORING: {
    BASE_CLEAR_FARE: 500,
    MAX_SPEED_TIP: 350,
    STREAK_BONUS_PER: 120,
    MAX_STREAK_BONUS: 480,
    PERFECT_CAB_BONUS: 150,
    BOSS_MULTIPLIER: 2,
    COOP_QUOTA_RATIO: 0.65,
  },

  CHARACTER_IDS: [
    'walrus',
    'alpaca',
    'shiba',
    'calico',
    'crow',
    'capybara',
    'redpanda',
    'crane',
  ],

  BOT_PROFILES: [
    { name: 'Odokawa', avatar: 'walrus' },
    { name: 'Shirakawa', avatar: 'alpaca' },
    { name: 'Dobu', avatar: 'shiba' },
    { name: 'Nikaido', avatar: 'calico' },
    { name: 'Kuroda', avatar: 'crow' },
    { name: 'Taeko', avatar: 'capybara' },
    { name: 'Tanaka', avatar: 'redpanda' },
    { name: 'Yano', avatar: 'crane' },
  ],

  DISTRICTS: [
    'Shinjuku Alley',
    'Shibuya Scramble',
    'Shimokitazawa',
    'Asakusa Lanterns',
    'Roppongi Overpass',
    'Ginza Neon',
    'Ueno Underpass',
    'Ikebukuro Cross',
    'Akihabara Strip',
    'Odaiba Pier',
    'Rainbow Bridge',
    'Tokyo Tower',
    'Yoyogi Tunnel',
    'Dawn Expressway',
  ],
};

export function getGearForRound(roundIndex, isBoss = false, mutator = 'standard') {
  const effectiveIdx = mutator === 'chaos' ? roundIndex + 3 : roundIndex;
  if (isBoss) {
    return { gear: 4, speedMultiplier: 1.15, difficulty: 3, label: 'FINAL FARE' };
  }
  if (effectiveIdx < 3) {
    return { gear: 1, speedMultiplier: 1.0, difficulty: 1, label: 'GEAR 1' };
  }
  if (effectiveIdx < 6) {
    return { gear: 2, speedMultiplier: 1.17, difficulty: 2, label: 'GEAR 2' };
  }
  if (effectiveIdx < 9) {
    return { gear: 3, speedMultiplier: 1.32, difficulty: 3, label: 'GEAR 3' };
  }
  if (effectiveIdx < 13) {
    return { gear: 4, speedMultiplier: 1.44, difficulty: 3, label: 'OVERDRIVE' };
  }
  if (effectiveIdx < 18) {
    return { gear: 5, speedMultiplier: 1.56, difficulty: 3, label: 'HYPERDRIVE' };
  }
  return { gear: 6, speedMultiplier: 1.68, difficulty: 3, label: 'LIGHTSPEED' };
}
