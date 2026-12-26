import brakeCheck from './01-brake-check.js';
import ramenRush from './02-ramen-rush.js';
import vendingJam from './03-vending-jam.js';
import rainWiper from './04-rain-wiper.js';
import crosswalkDodge from './05-crosswalk-dodge.js';
import meterMatch from './06-meter-match.js';
import karaokeBeat from './07-karaoke-beat.js';
import strayCat from './08-stray-cat.js';
import lateTrain from './09-late-train.js';
import midnightChase from './10-midnight-chase.js';

/**
 * Plug-and-play client micro-game registry.
 * To add a new micro-game, import it above and append it to MICROGAMES.
 */
export const MICROGAMES = [
  brakeCheck,
  ramenRush,
  vendingJam,
  rainWiper,
  crosswalkDodge,
  meterMatch,
  karaokeBeat,
  strayCat,
  lateTrain,
  midnightChase,
];

const BY_ID = new Map(MICROGAMES.map((g) => [g.id, g]));

export function getMicrogame(id) {
  return BY_ID.get(id) || MICROGAMES[0];
}
