export const CONFIG = {
  MAX_PLAYERS: 8,
  ROOM_CODE_LENGTH: 4,
  ROOM_CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  COOP_MAX_HEARTS: 4,
  RECONNECT_GRACE_MS: 45_000,
  ROOM_IDLE_TTL_MS: 15 * 60_000,
  WS_HEARTBEAT_MS: 25_000,

  TIMINGS: {
    BRIEFING_MS: 2300,
    SPEEDUP_BRIEFING_MS: 3000,
    BOSS_BRIEFING_MS: 3200,
    INTERMISSION_MS: 3400,
    GRACE_RESULT_MS: 550,
  },

  GAME_LENGTHS: {
    quick: { label: 'Short Ride', normalRounds: 5, includeBoss: true },
    standard: { label: 'Midnight Shift', normalRounds: 8, includeBoss: true },
    marathon: { label: 'Until Dawn', normalRounds: 11, includeBoss: true },
  },

  SCORING: {
    BASE_CLEAR_FARE: 500,
    MAX_SPEED_TIP: 300,
    STREAK_BONUS_PER: 100,
    MAX_STREAK_BONUS: 400,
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
    'Akihabara Backstreet',
    'Odaiba Pier',
    'Rainbow Expressway',
    'Tokyo Dawn Loop',
  ],
};

export function getGearForRound(roundIndex, isBoss = false) {
  if (isBoss) {
    return { gear: 4, speedMultiplier: 1.15, difficulty: 3, label: 'FINAL FARE' };
  }
  if (roundIndex < 3) {
    return { gear: 1, speedMultiplier: 1.0, difficulty: 1, label: 'GEAR 1' };
  }
  if (roundIndex < 6) {
    return { gear: 2, speedMultiplier: 1.16, difficulty: 2, label: 'GEAR 2' };
  }
  if (roundIndex < 9) {
    return { gear: 3, speedMultiplier: 1.3, difficulty: 3, label: 'GEAR 3' };
  }
  return { gear: 4, speedMultiplier: 1.42, difficulty: 3, label: 'OVERDRIVE' };
}
