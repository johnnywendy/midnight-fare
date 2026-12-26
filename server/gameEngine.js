import { CONFIG, getGearForRound } from './config.js';
import { buildMatchDeck } from './microgameCatalog.js';
import { BotController } from './botController.js';

const QUIPS = {
  vsGood: [
    'Meter is climbing fast tonight.',
    'Keep the change, kid.',
    'Smooth driving down Shinjuku.',
    'Not a single scratch on the bumper.',
    'You read Tokyo like a map.',
  ],
  vsChaos: [
    'Who spilled ramen in the backseat?!',
    'Watch the curb! That mirror costs extra.',
    'Everybody hold on — green light!',
    'Tough crowd at 2 AM.',
  ],
  coopPass: [
    'Crew kept the cab rolling!',
    'Clean teamwork. Next stop coming up.',
    'Nobody gets left at the crosswalk tonight.',
    'Solid shift — dawn is getting closer.',
  ],
  coopFail: [
    'Oof... the engine coughed on that one.',
    'Lost a cab heart! Tighten up, crew.',
    'Dispatcher is NOT gonna like this.',
  ],
  speedUp: [
    'Shifting gears! Expressway ahead!',
    'Hold your hats — meter is going double-time!',
  ],
  boss: [
    'Black sedan on our tail — shake ’em off!',
    'Final fare of the night! Give it everything!',
  ],
};

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export class GameEngine {
  constructor(roomManager, sendFn) {
    this.rooms = roomManager;
    this.send = sendFn;
    this.bots = new BotController();
  }

  broadcast(room, message) {
    const payload = JSON.stringify(message);
    for (const p of room.players) {
      if (!p.isBot && p.ws && p.ws.readyState === 1) {
        try {
          p.ws.send(payload);
        } catch {
          // Ignore broken socket; close handler will clean up
        }
      }
    }
  }

  broadcastRoomState(room) {
    this.broadcast(room, {
      type: 'room_state',
      room: this.rooms.serializeRoom(room),
      serverNow: Date.now(),
    });
  }

  startMatch(room, requesterId) {
    if (room.hostId !== requesterId) return false;
    if (room.phase !== 'LOBBY' && room.phase !== 'PODIUM') return false;

    this.rooms.clearRoomTimers(room);
    this.bots.clearRoom(room.code);

    const lengthCfg =
      CONFIG.GAME_LENGTHS[room.settings.length] || CONFIG.GAME_LENGTHS.standard;
    const deck = buildMatchDeck(
      lengthCfg.normalRounds,
      lengthCfg.includeBoss,
      room.settings.mode
    );

    for (const p of room.players) {
      p.score = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.wins = 0;
      p.losses = 0;
      p.totalSpeedBonus = 0;
      p.coopContribution = 0;
      p.roundStatus = 'idle';
      p.lastDelta = 0;
      p.expression = 'idle';
    }

    room.match = {
      mode: room.settings.mode,
      deck,
      roundIndex: -1,
      hearts: CONFIG.COOP_MAX_HEARTS,
      crewClears: 0,
      lastGear: 1,
      currentRound: null,
      finishedEarly: false,
    };

    room.lastActivityAt = Date.now();
    this._startNextRound(room);
    return true;
  }

  returnToLobby(room, requesterId) {
    if (room.hostId !== requesterId) return false;
    this.rooms.clearRoomTimers(room);
    this.bots.clearRoom(room.code);
    room.phase = 'LOBBY';
    room.match = null;
    for (const p of room.players) {
      p.roundStatus = 'idle';
      p.expression = 'idle';
      p.lastDelta = 0;
    }
    this.broadcastRoomState(room);
    return true;
  }

  _schedule(room, fn, delayMs) {
    const t = setTimeout(() => {
      if (!this.rooms.getRoom(room.code)) return;
      fn();
    }, delayMs);
    room.timers.push(t);
    return t;
  }

  _startNextRound(room) {
    const match = room.match;
    if (!match) return;

    this.rooms.clearRoomTimers(room);
    this.bots.clearRoom(room.code);

    match.roundIndex += 1;

    // Check match completion conditions
    if (
      match.roundIndex >= match.deck.length ||
      (match.mode === 'coop' && match.hearts <= 0)
    ) {
      this._finishMatch(room);
      return;
    }

    const game = match.deck[match.roundIndex];
    const gearInfo = getGearForRound(match.roundIndex, game.isBoss);
    const gearChanged =
      match.roundIndex > 0 && !game.isBoss && gearInfo.gear > match.lastGear;
    match.lastGear = gearInfo.gear;

    const scaledDurationMs = Math.max(
      3600,
      Math.round(game.durationMs / gearInfo.speedMultiplier)
    );
    const activeCount = Math.max(1, room.players.length);

    const coopGoal =
      match.mode === 'coop' && game.coopStyle === 'shared-gauge'
        ? Math.max(1, Math.round((game.coopPerPlayerTarget || 10) * activeCount))
        : 0;

    const coopQuota =
      match.mode === 'coop' && game.coopStyle === 'quota'
        ? activeCount <= 2
          ? activeCount
          : Math.max(2, Math.ceil(activeCount * CONFIG.SCORING.COOP_QUOTA_RATIO))
        : 0;

    const district =
      CONFIG.DISTRICTS[match.roundIndex % CONFIG.DISTRICTS.length];
    const seed = Math.floor(Math.random() * 1_000_000_000);

    for (const p of room.players) {
      p.roundStatus = 'playing';
      p.lastDelta = 0;
      p.expression = 'idle';
    }

    const briefingMs = game.isBoss
      ? CONFIG.TIMINGS.BOSS_BRIEFING_MS
      : gearChanged
        ? CONFIG.TIMINGS.SPEEDUP_BRIEFING_MS
        : CONFIG.TIMINGS.BRIEFING_MS;

    const startAtServerMs = Date.now() + briefingMs;

    match.currentRound = {
      index: match.roundIndex,
      game,
      seed,
      district,
      gear: gearInfo.gear,
      gearLabel: gearInfo.label,
      speedMultiplier: gearInfo.speedMultiplier,
      difficulty: gearInfo.difficulty,
      gearChanged,
      durationMs: scaledDurationMs,
      startAtServerMs,
      endAtServerMs: startAtServerMs + scaledDurationMs,
      coopStyle: game.coopStyle,
      coopProgress: 0,
      coopGoal,
      coopQuota,
      results: new Map(), // playerId -> { success, speedRatio, atMs }
      resolved: false,
    };

    room.phase = 'BRIEFING';
    this.broadcast(room, {
      type: 'round_briefing',
      serverNow: Date.now(),
      briefingMs,
      round: {
        index: match.roundIndex,
        total: match.deck.length,
        game,
        seed,
        district,
        gear: gearInfo.gear,
        gearLabel: gearInfo.label,
        speedMultiplier: gearInfo.speedMultiplier,
        difficulty: gearInfo.difficulty,
        gearChanged,
        durationMs: scaledDurationMs,
        startAtServerMs,
        coopStyle: game.coopStyle,
        coopGoal,
        coopQuota,
        quip: game.isBoss
          ? pick(QUIPS.boss)
          : gearChanged
            ? pick(QUIPS.speedUp)
            : null,
      },
      room: this.rooms.serializeRoom(room),
    });

    this._schedule(room, () => this._beginPlaying(room), briefingMs);
  }

  _beginPlaying(room) {
    const round = room.match?.currentRound;
    if (!round || round.resolved) return;

    room.phase = 'PLAYING';
    this.broadcast(room, {
      type: 'round_start',
      serverNow: Date.now(),
      roundIndex: round.index,
      durationMs: round.durationMs,
      endAtServerMs: Date.now() + round.durationMs,
    });

    this.bots.scheduleRound(
      room,
      round,
      (botId, delta) => this.handleCoopProgress(room, botId, delta),
      (botId, success, speedRatio) =>
        this.handlePlayerResult(room, botId, { success, speedRatio })
    );

    this._schedule(
      room,
      () => this._resolveRound(room),
      round.durationMs + CONFIG.TIMINGS.GRACE_RESULT_MS
    );
  }

  handleCoopProgress(room, playerId, rawDelta) {
    const round = room.match?.currentRound;
    if (!round || round.resolved || room.phase !== 'PLAYING') return;
    if (room.match.mode !== 'coop' || round.coopStyle !== 'shared-gauge') return;

    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    const delta = Math.max(0, Math.min(35, Number(rawDelta) || 0));
    if (delta <= 0) return;

    round.coopProgress = Math.min(round.coopGoal, round.coopProgress + delta);
    player.coopContribution += delta;

    this.broadcast(room, {
      type: 'coop_update',
      playerId,
      delta,
      coopProgress: round.coopProgress,
      coopGoal: round.coopGoal,
    });

    // If crew filled the shared bar early, celebrate & resolve shortly!
    if (round.coopProgress >= round.coopGoal && !round.coopCompletedEarly) {
      round.coopCompletedEarly = true;
      for (const p of room.players) {
        if (!round.results.has(p.id)) {
          const remaining = Math.max(0, round.endAtServerMs - Date.now());
          const ratio = Math.min(1, remaining / round.durationMs);
          round.results.set(p.id, { success: true, speedRatio: ratio, atMs: Date.now() });
          p.roundStatus = 'won';
          p.expression = 'happy';
        }
      }
      this.broadcast(room, {
        type: 'coop_cleared',
        coopProgress: round.coopProgress,
        coopGoal: round.coopGoal,
      });
      this._schedule(room, () => this._resolveRound(room), 650);
    }
  }

  handlePlayerResult(room, playerId, { success, speedRatio }) {
    const round = room.match?.currentRound;
    if (!round || round.resolved || room.phase !== 'PLAYING') return;

    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;
    if (round.results.has(playerId)) return;

    const isWin = Boolean(success);
    const clampedSpeed = Math.max(0, Math.min(1, Number(speedRatio) || 0));
    round.results.set(playerId, {
      success: isWin,
      speedRatio: clampedSpeed,
      atMs: Date.now(),
    });

    player.roundStatus = isWin ? 'won' : 'lost';
    player.expression = isWin ? 'happy' : 'shocked';

    this.broadcast(room, {
      type: 'player_round_status',
      playerId,
      status: player.roundStatus,
      expression: player.expression,
    });

    // In VS or Quota Co-op, if every active player has reported, wrap up promptly
    const activePlayers = room.players.filter((p) => p.isBot || p.connected);
    const allReported = activePlayers.every((p) => round.results.has(p.id));
    if (allReported && round.coopStyle !== 'shared-gauge') {
      this._schedule(room, () => this._resolveRound(room), 550);
    }
  }

  _resolveRound(room) {
    const match = room.match;
    const round = match?.currentRound;
    if (!round || round.resolved) return;

    round.resolved = true;
    this.rooms.clearRoomTimers(room);
    this.bots.clearRoom(room.code);
    room.phase = 'INTERMISSION';

    const mult = round.game.isBoss ? CONFIG.SCORING.BOSS_MULTIPLIER : 1;
    let crewPassed = false;
    let passedCount = 0;

    if (match.mode === 'coop') {
      if (round.coopStyle === 'shared-gauge') {
        crewPassed = round.coopProgress >= round.coopGoal;
        passedCount = crewPassed ? room.players.length : 0;
      } else {
        for (const p of room.players) {
          const res = round.results.get(p.id);
          if (res?.success) passedCount += 1;
        }
        crewPassed = passedCount >= round.coopQuota;
      }

      if (crewPassed) {
        match.crewClears += 1;
      } else {
        match.hearts = Math.max(0, match.hearts - 1);
      }

      for (const p of room.players) {
        const res = round.results.get(p.id);
        const personalWin =
          round.coopStyle === 'shared-gauge' ? crewPassed : Boolean(res?.success);
        if (personalWin) {
          p.wins += 1;
          p.streak += 1;
          p.bestStreak = Math.max(p.bestStreak, p.streak);
        } else {
          p.losses += 1;
          p.streak = 0;
        }

        const gained = crewPassed
          ? Math.round(
              (CONFIG.SCORING.BASE_CLEAR_FARE + (personalWin ? 150 : 0)) * mult
            )
          : 0;
        p.score += gained;
        p.lastDelta = gained;
        p.roundStatus = personalWin ? 'won' : 'lost';
        p.expression = crewPassed ? 'happy' : 'shocked';
      }
    } else {
      // VS Mode (Fare Frenzy)
      for (const p of room.players) {
        const res = round.results.get(p.id);
        if (res?.success) {
          passedCount += 1;
          p.wins += 1;
          p.streak += 1;
          p.bestStreak = Math.max(p.bestStreak, p.streak);
          const speedTip = Math.round(res.speedRatio * CONFIG.SCORING.MAX_SPEED_TIP);
          const streakBonus = Math.min(
            CONFIG.SCORING.MAX_STREAK_BONUS,
            Math.max(0, p.streak - 1) * CONFIG.SCORING.STREAK_BONUS_PER
          );
          const gained = (CONFIG.SCORING.BASE_CLEAR_FARE + speedTip + streakBonus) * mult;
          p.score += gained;
          p.totalSpeedBonus += speedTip;
          p.lastDelta = gained;
          p.roundStatus = 'won';
          p.expression = p.streak >= 3 ? 'cool' : 'happy';
        } else {
          p.losses += 1;
          p.streak = 0;
          p.lastDelta = 0;
          p.roundStatus = 'lost';
          p.expression = 'shocked';
        }
      }
    }

    // Pick a speaker character for the anime intermission dialogue bubble
    const speakerPool =
      room.players.filter((p) => p.roundStatus === 'won').length > 0
        ? room.players.filter((p) => p.roundStatus === 'won')
        : room.players;
    const speaker = pick(speakerPool);

    const quip =
      match.mode === 'coop'
        ? crewPassed
          ? pick(QUIPS.coopPass)
          : pick(QUIPS.coopFail)
        : passedCount >= Math.ceil(room.players.length / 2)
          ? pick(QUIPS.vsGood)
          : pick(QUIPS.vsChaos);

    this.broadcast(room, {
      type: 'round_intermission',
      serverNow: Date.now(),
      intermissionMs: CONFIG.TIMINGS.INTERMISSION_MS,
      summary: {
        roundIndex: round.index,
        totalRounds: match.deck.length,
        gameTitle: round.game.title,
        isBoss: round.game.isBoss,
        mode: match.mode,
        crewPassed,
        passedCount,
        totalPlayers: room.players.length,
        coopProgress: round.coopProgress,
        coopGoal: round.coopGoal,
        coopQuota: round.coopQuota,
        hearts: match.hearts,
        maxHearts: CONFIG.COOP_MAX_HEARTS,
        speaker: speaker
          ? { id: speaker.id, name: speaker.name, avatar: speaker.avatar, expression: speaker.expression }
          : null,
        quip,
      },
      room: this.rooms.serializeRoom(room),
    });

    this._schedule(
      room,
      () => this._startNextRound(room),
      CONFIG.TIMINGS.INTERMISSION_MS
    );
  }

  _finishMatch(room) {
    const match = room.match;
    if (!match) return;

    this.rooms.clearRoomTimers(room);
    this.bots.clearRoom(room.code);
    room.phase = 'PODIUM';

    const ranked = [...room.players].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.bestStreak - a.bestStreak;
    });

    // Assign fun Odd-Taxi style superlative awards
    const awards = [];
    if (ranked.length > 0) {
      const mvp = ranked[0];
      awards.push({
        title: match.mode === 'coop' ? 'Shift Captain' : 'Midnight High Roller',
        playerId: mvp.id,
        playerName: mvp.name,
        avatar: mvp.avatar,
        detail: `¥${mvp.score.toLocaleString()} fare`,
      });

      const fastest = [...room.players].sort(
        (a, b) => b.totalSpeedBonus - a.totalSpeedBonus
      )[0];
      if (fastest && fastest.totalSpeedBonus > 0) {
        awards.push({
          title: 'Lead Foot',
          playerId: fastest.id,
          playerName: fastest.name,
          avatar: fastest.avatar,
          detail: `+¥${fastest.totalSpeedBonus} speed tips`,
        });
      }

      const streaker = [...room.players].sort(
        (a, b) => b.bestStreak - a.bestStreak
      )[0];
      if (streaker && streaker.bestStreak >= 2) {
        awards.push({
          title: 'Smooth Operator',
          playerId: streaker.id,
          playerName: streaker.name,
          avatar: streaker.avatar,
          detail: `${streaker.bestStreak}x win streak`,
        });
      }

      if (match.mode === 'coop') {
        const carry = [...room.players].sort(
          (a, b) => b.coopContribution - a.coopContribution
        )[0];
        if (carry && carry.coopContribution > 0) {
          awards.push({
            title: 'Night Shift Carry',
            playerId: carry.id,
            playerName: carry.name,
            avatar: carry.avatar,
            detail: `${Math.round(carry.coopContribution)} crew points`,
          });
        }
      }
    }

    const coopVictory = match.mode === 'coop' && match.hearts > 0;
    let coopGrade = 'C';
    if (match.mode === 'coop') {
      if (!coopVictory) coopGrade = 'F';
      else if (match.hearts === CONFIG.COOP_MAX_HEARTS) coopGrade = 'S';
      else if (match.hearts >= 3) coopGrade = 'A';
      else if (match.hearts >= 2) coopGrade = 'B';
    }

    for (let i = 0; i < ranked.length; i++) {
      ranked[i].expression =
        match.mode === 'coop'
          ? coopVictory
            ? 'cool'
            : 'shocked'
          : i === 0
            ? 'cool'
            : i < 3
              ? 'happy'
              : 'idle';
    }

    this.broadcast(room, {
      type: 'match_podium',
      serverNow: Date.now(),
      podium: {
        mode: match.mode,
        coopVictory,
        coopGrade,
        heartsLeft: match.hearts,
        maxHearts: CONFIG.COOP_MAX_HEARTS,
        crewClears: match.crewClears,
        totalRounds: match.deck.length,
        ranked: ranked.map((p, idx) => ({
          rank: idx + 1,
          id: p.id,
          name: p.name,
          avatar: p.avatar,
          isBot: p.isBot,
          score: p.score,
          wins: p.wins,
          losses: p.losses,
          bestStreak: p.bestStreak,
          expression: p.expression,
        })),
        awards,
      },
      room: this.rooms.serializeRoom(room),
    });
  }
}
