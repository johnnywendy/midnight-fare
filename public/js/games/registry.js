import brakeCheck from './01-brake-check.js';
import ramenRush from './02-ramen-rush.js';
import vendingJam from './03-vending-jam.js';
import rainWiper from './04-rain-wiper.js';
import crosswalkDodge from './05-crosswalk-dodge.js';
import meterMatch from './06-meter-match.js';
import karaokeBeat from './07-karaoke-beat.js';
import strayCat from './08-stray-cat.js';
import lateTrain from './09-late-train.js';
import noodleSlurp from './11-noodle-slurp.js';
import coinCatch from './12-coin-catch.js';
import neonSwitch from './13-neon-switch.js';
import cabSprint from './14-cab-sprint.js';
import bentoSlice from './15-bento-slice.js';
import crosswalkPhoto from './17-crosswalk-photo.js';
import ticketGate from './18-ticket-gate.js';
import capsuleGacha from './19-capsule-gacha.js';
import taiyakiFlip from './20-taiyaki-flip.js';
import midnightChase from './10-midnight-chase.js';
import tokyoTowerBoss from './16-tokyo-tower-boss.js';

/**
 * Plug-and-play client micro-game registry (20 games: 18 regular + 2 Boss Finales).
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
  noodleSlurp,
  coinCatch,
  neonSwitch,
  cabSprint,
  bentoSlice,
  crosswalkPhoto,
  ticketGate,
  capsuleGacha,
  taiyakiFlip,
  midnightChase,
  tokyoTowerBoss,
];

const BY_ID = new Map(MICROGAMES.map((g) => [g.id, g]));

export function getMicrogame(id) {
  return BY_ID.get(id) || MICROGAMES[0];
}
