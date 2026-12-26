/**
 * Simulates realistic AI passenger behavior for optional bot seats so
 * 1–7 human players can enjoy full 8-player cab chaos or test immediately.
 */
export class BotController {
  constructor() {
    this.timers = new Map();
  }

  scheduleRound(room, round, onProgress, onFinish) {
    this.clearRoom(room.code);
    const botTimers = [];
    const bots = room.players.filter((p) => p.isBot);
    if (bots.length === 0) return;

    const duration = round.durationMs;
    const isSharedCoop =
      room.settings.mode === 'coop' && round.game.coopStyle === 'shared-gauge';

    for (const bot of bots) {
      // Base skill tuned by gear so bots feel fair and exciting
      const winChance =
        round.gear === 1 ? 0.78 : round.gear === 2 ? 0.68 : 0.6;
      const willWin = Math.random() < winChance;

      if (isSharedCoop) {
        const target = round.game.coopPerPlayerTarget || 10;
        const steps = Math.min(8, Math.max(3, Math.round(target / 2)));
        const stepAmount = Math.max(1, Math.round((target * (willWin ? 1.05 : 0.65)) / steps));
        for (let s = 1; s <= steps; s++) {
          const delay = Math.round(
            (duration * 0.14) + ((duration * 0.68) * (s / steps)) + (Math.random() * 260 - 130)
          );
          const t = setTimeout(() => {
            onProgress(bot.id, stepAmount);
          }, Math.max(250, Math.min(duration - 300, delay)));
          botTimers.push(t);
        }
      }

      const finishDelay = willWin
        ? Math.round(duration * (0.38 + Math.random() * 0.44))
        : Math.round(duration * (0.65 + Math.random() * 0.28));

      const finishTimer = setTimeout(() => {
        const speedRatio = willWin
          ? Math.max(0.05, Math.min(0.95, 1 - finishDelay / duration))
          : 0;
        onFinish(bot.id, willWin, speedRatio);
      }, Math.max(400, Math.min(duration - 180, finishDelay)));

      botTimers.push(finishTimer);
    }

    this.timers.set(room.code, botTimers);
  }

  clearRoom(roomCode) {
    const existing = this.timers.get(roomCode);
    if (existing) {
      for (const t of existing) clearTimeout(t);
      this.timers.delete(roomCode);
    }
  }
}
