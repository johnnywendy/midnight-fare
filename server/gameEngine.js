import { CONFIG, getGearForRound } from './config.js';
import { buildMatchDeck, pickNextEndlessGame } from './microgameCatalog.js';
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
  coopHeal: ['Pit stop tune-up! +1 Cab Heart restored!'],
  perfectCab: ['Flawless cab! Every single passenger nailed it!'],
  wipeout: ['Total wipeout!! Did everyone fall asleep in the back?!'],
  survivalElim: [
    'Someone just got dropped at the curb!',
    'Down a passenger — seats are clearing out!',
    'Only the sharpest night-owls stay in this cab.',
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
  constructor(roomManager) {
    this.rooms = roomManager;
    this.bots = new BotController();
  }

  broadcast(room, message) {
    const payload = JSON.stringify(message);
    for (const p of room.players) {
      if (!p.isBot && p.ws && p.ws.readyState === 1) {
        try {
          p.ws.send(payload);
        } catch {
          // Ignore broken socket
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

    const mode = room.settings.mode;
    const mutator = room.settings.mutator || 'standard';
    const lengthCfg =
      CONFIG.GAME_LENGTHS[room.settings.length] || CONFIG.GAME_LENGTHS.standard;
    const deck =
      mode === 'endless'
        ? []
        : buildMatchDeck(lengthCfg.normalRounds, lengthCfg.includeBoss, mode, mutator);

    for (const p of room.players) {
      p.score = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.wins = 0;
      p.losses = 0;
      p.totalSpeedBonus = 0;
      p.coopContribution = 0;
      p.hearts = CONFIG.SURVIVAL_HEARTS;
      p.eliminated = false;
      p.eliminatedRound = null;
      p.roundStatus = 'idle';
      p.lastDelta = 0;
      p.expression = 'idle';
    }

    room.match = {
      mode,
      mutator,
      deck,
      roundIndex: -1,
      lastGameId: null,
      hearts: CONFIG.COOP_MAX_HEARTS,
      crewClears: 0,
      lastGear: mutator === 'chaos' ? 2 : 1,
      leaderId: null,
      currentRound: null,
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
      p.eliminated = false;
      p.hearts = CONFIG.SURVIVAL_HEARTS;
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

  _rollFeverEvent(match, roundIndex, isBoss) {
    if (isBoss || roundIndex < 1) return null;
    const forceFever = match.mutator === 'fever';

    if (match.mode === 'coop' && match.hearts <= 2 && Math.random() < (forceFever ? 0.65 : 0.45)) {
      return {
        id: 'HEART_STOP',
        label: 'PIT STOP HEAL',
        detail: 'Clear to restore +1 ❤️!',
      };
    }

    const chance = forceFever ? 0.92 : roundIndex < 2 ? 0 : 0.28;
    if (Math.random() > chance) return null;

    if (Math.random() < 0.55) {
      return {
        id: 'DOUBLE_FARE',
        label: 'GOLDEN HOUR 2×',
        detail: 'Double ¥ Fare this stop!',
      };
    }
    return {
      id: 'TURBO_SHIFT',
      label: 'TURBO SHIFT!',
      detail: 'Faster clock • +¥300 bonus!',
    };
  }

  _startNextRound(room) {
    const match = room.match;
    if (!match) return;

    this.rooms.clearRoomTimers(room);
    this.bots.clearRoom(room.code);

    // Check Survival & Endless elimination termination
    if (match.mode === 'survival' || match.mode === 'endless') {
      const alive = room.players.filter((p) => !p.eliminated);
      if (match.mode === 'survival' && room.players.length > 1 && alive.length <= 1) {
        this._finishMatch(room);
        return;
      }
      if (alive.length === 0) {
        this._finishMatch(room);
        return;
      }
    }

    match.roundIndex += 1;

    if (match.mode === 'endless') {
      const nextGame = pickNextEndlessGame(match.roundIndex, match.lastGameId);
      match.deck.push(nextGame);
      match.lastGameId = nextGame.id;
    } else if (
      match.roundIndex >= match.deck.length ||
      (match.mode === 'coop' && match.hearts <= 0)
    ) {
      this._finishMatch(room);
      return;
    }

    const game = match.deck[match.roundIndex];
    const gearInfo = getGearForRound(match.roundIndex, game.isBoss, match.mutator);
    const gearChanged =
      match.roundIndex > 0 && !game.isBoss && gearInfo.gear > match.lastGear;
    match.lastGear = gearInfo.gear;

    const fever = this._rollFeverEvent(match, match.roundIndex, game.isBoss);
    const turboBoost = fever?.id === 'TURBO_SHIFT' ? 1.15 : 1.0;

    const scaledDurationMs = Math.max(
      3200,
      Math.round(game.durationMs / (gearInfo.speedMultiplier * turboBoost))
    );

    const activePlayers = room.players.filter((p) => !p.eliminated);
    const activeCount = Math.max(1, activePlayers.length);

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
      p.roundStatus = p.eliminated ? 'ghost' : 'playing';
      p.lastDelta = 0;
      p.expression = p.eliminated ? 'shocked' : p.streak >= 3 ? 'hyped' : 'idle';
    }

    const briefingMs = game.isBoss
      ? CONFIG.TIMINGS.BOSS_BRIEFING_MS
      : gearChanged || fever
        ? CONFIG.TIMINGS.SPEEDUP_BRIEFING_MS
        : CONFIG.TIMINGS.BRIEFING_MS;

    const startAtServerMs = Date.now() + briefingMs;

    match.currentRound = {
      index: match.roundIndex,
      game,
      seed,
      district,
      fever,
      gear: gearInfo.gear,
      gearLabel: gearInfo.label,
      speedMultiplier: gearInfo.speedMultiplier * turboBoost,
      difficulty: gearInfo.difficulty,
      gearChanged,
      durationMs: scaledDurationMs,
      startAtServerMs,
      endAtServerMs: startAtServerMs + scaledDurationMs,
      coopStyle: game.coopStyle,
      coopProgress: 0,
      coopGoal,
      coopQuota,
      results: new Map(),
      resolved: false,
    };

    room.phase = 'BRIEFING';
    this.broadcast(room, {
      type: 'round_briefing',
      serverNow: Date.now(),
      briefingMs,
      round: {
        index: match.roundIndex,
        total: match.mode === 'endless' ? 0 : match.deck.length,
        game,
        seed,
        district,
        fever,
        gear: gearInfo.gear,
        gearLabel: gearInfo.label,
        speedMultiplier: gearInfo.speedMultiplier * turboBoost,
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
    if (!player || player.eliminated) return;

    const delta = Math.max(0, Math.min(35, Number(rawDelta) || 0));
    if (delta <= 0) return;

    round.coopProgress = Math.min(round.coopGoal, round.coopProgress + delta);
    player.coopContribution += delta;

    this.broadcast(room, {
      type: 'coop_update',
      playerId,
      playerName: player.name,
      avatar: player.avatar,
      delta,
      coopProgress: round.coopProgress,
      coopGoal: round.coopGoal,
    });

    if (round.coopProgress >= round.coopGoal && !round.coopCompletedEarly) {
      round.coopCompletedEarly = true;
      for (const p of room.players) {
        if (!round.results.has(p.id)) {
          const remaining = Math.max(0, round.endAtServerMs - Date.now());
          const ratio = Math.min(1, remaining / round.durationMs);
          round.results.set(p.id, { success: true, speedRatio: ratio, atMs: Date.now() });
          p.roundStatus = 'won';
          p.expression = 'hyped';
        }
      }
      this.broadcast(room, {
        type: 'coop_cleared',
        coopProgress: round.coopProgress,
        coopGoal: round.coopGoal,
      });
      this._schedule(room, () => this._resolveRound(room), 580);
    }
  }

  handlePlayerResult(room, playerId, { success, speedRatio }) {
    const round = room.match?.currentRound;
    if (!round || round.resolved || room.phase !== 'PLAYING') return;

    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.eliminated) return;
    if (round.results.has(playerId)) return;

    const isWin = Boolean(success);
    const clampedSpeed = Math.max(0, Math.min(1, Number(speedRatio) || 0));
    round.results.set(playerId, {
      success: isWin,
      speedRatio: clampedSpeed,
      atMs: Date.now(),
    });

    player.roundStatus = isWin ? 'won' : 'lost';
    player.expression = isWin ? (player.streak >= 2 ? 'hyped' : 'happy') : 'shocked';

    this.broadcast(room, {
      type: 'player_round_status',
      playerId,
      playerName: player.name,
      avatar: player.avatar,
      status: player.roundStatus,
      expression: player.expression,
    });

    const activePlayers = room.players.filter(
      (p) => !p.eliminated && (p.isBot || p.connected)
    );
    const allReported = activePlayers.every((p) => round.results.has(p.id));
    if (allReported && round.coopStyle !== 'shared-gauge') {
      this._schedule(room, () => this._resolveRound(room), 460);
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

    let mult = round.game.isBoss ? CONFIG.SCORING.BOSS_MULTIPLIER : 1;
    if (round.fever?.id === 'DOUBLE_FARE') mult *= 2;
    const turboBonus = round.fever?.id === 'TURBO_SHIFT' ? 300 : 0;

    let crewPassed = false;
    let passedCount = 0;
    let healedHeart = false;
    let perfectCab = false;
    const newlyEliminated = [];
    const activeThisRound = room.players.filter((p) => !p.eliminated);

    if (match.mode === 'coop') {
      if (round.coopStyle === 'shared-gauge') {
        crewPassed = round.coopProgress >= round.coopGoal;
        passedCount = crewPassed ? activeThisRound.length : 0;
      } else {
        for (const p of activeThisRound) {
          if (round.results.get(p.id)?.success) passedCount += 1;
        }
        crewPassed = passedCount >= round.coopQuota;
      }

      if (crewPassed) {
        match.crewClears += 1;
        if (round.fever?.id === 'HEART_STOP' && match.hearts < CONFIG.COOP_MAX_HEARTS) {
          match.hearts += 1;
          healedHeart = true;
        }
        if (activeThisRound.length >= 2 && passedCount === activeThisRound.length) {
          perfectCab = true;
        }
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
              (CONFIG.SCORING.BASE_CLEAR_FARE +
                (personalWin ? 150 : 0) +
                turboBonus +
                (perfectCab ? CONFIG.SCORING.PERFECT_CAB_BONUS : 0)) *
                mult
            )
          : 0;
        p.score += gained;
        p.lastDelta = gained;
        p.roundStatus = personalWin ? 'won' : 'lost';
        p.expression = crewPassed ? (p.streak >= 3 ? 'hyped' : 'happy') : 'shocked';
      }
    } else {
      // VS, Survival, and Endless modes
      for (const p of room.players) {
        if (p.eliminated) {
          p.roundStatus = 'ghost';
          p.lastDelta = 0;
          continue;
        }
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
          const gained =
            (CONFIG.SCORING.BASE_CLEAR_FARE + speedTip + streakBonus + turboBonus) * mult;
          p.score += gained;
          p.totalSpeedBonus += speedTip;
          p.lastDelta = gained;
          p.roundStatus = 'won';
          p.expression = p.streak >= 3 ? 'hyped' : 'happy';
        } else {
          p.losses += 1;
          p.streak = 0;
          p.lastDelta = 0;
          p.roundStatus = 'lost';
          p.expression = 'shocked';
          if (match.mode === 'survival' || match.mode === 'endless') {
            p.hearts = Math.max(0, p.hearts - 1);
            if (p.hearts === 0) {
              p.eliminated = true;
              p.eliminatedRound = round.index;
              newlyEliminated.push(p.name);
            }
          }
        }
      }

      if (activeThisRound.length >= 2 && passedCount === activeThisRound.length) {
        perfectCab = true;
        for (const p of activeThisRound) {
          p.score += CONFIG.SCORING.PERFECT_CAB_BONUS;
          p.lastDelta += CONFIG.SCORING.PERFECT_CAB_BONUS;
          p.expression = 'hyped';
        }
      }
    }

    // Compute Mid-Match Party Drama Callout!
    let dramaBadge = null;
    const totalWipeout = activeThisRound.length >= 2 && passedCount === 0;
    const sortedLeaders = [...room.players].sort((a, b) => b.score - a.score);
    const newLeader = sortedLeaders[0];
    const leadChanged =
      room.players.length >= 2 &&
      match.roundIndex >= 1 &&
      newLeader &&
      newLeader.score > 0 &&
      match.leaderId &&
      match.leaderId !== newLeader.id;
    if (newLeader && newLeader.score > 0) match.leaderId = newLeader.id;

    const hotStreaker = [...room.players]
      .filter((p) => p.streak >= 3)
      .sort((a, b) => b.streak - a.streak)[0];

    if (perfectCab) {
      dramaBadge = { kind: 'perfect', text: `✨ PERFECT CAB! ALL CLEAR +¥${CONFIG.SCORING.PERFECT_CAB_BONUS}!` };
    } else if (totalWipeout) {
      dramaBadge = { kind: 'wipeout', text: '💀 TOTAL WIPEOUT! NOBODY CLEARED!' };
    } else if (leadChanged) {
      dramaBadge = { kind: 'leader', text: `👑 NEW LEADER: ${newLeader.name}!` };
    } else if (hotStreaker) {
      dramaBadge = { kind: 'streak', text: `🔥 ${hotStreaker.name} ON A ${hotStreaker.streak}× STREAK!` };
    }

    const speakerPool =
      room.players.filter((p) => p.roundStatus === 'won').length > 0
        ? room.players.filter((p) => p.roundStatus === 'won')
        : room.players;
    const speaker = pick(speakerPool);

    let quip;
    if (perfectCab) {
      quip = pick(QUIPS.perfectCab);
    } else if (totalWipeout) {
      quip = pick(QUIPS.wipeout);
    } else if (match.mode === 'coop') {
      quip = healedHeart
        ? pick(QUIPS.coopHeal)
        : crewPassed
          ? pick(QUIPS.coopPass)
          : pick(QUIPS.coopFail);
    } else if ((match.mode === 'survival' || match.mode === 'endless') && newlyEliminated.length > 0) {
      quip = pick(QUIPS.survivalElim);
    } else {
      quip =
        passedCount >= Math.ceil(room.players.length / 2)
          ? pick(QUIPS.vsGood)
          : pick(QUIPS.vsChaos);
    }

    this.broadcast(room, {
      type: 'round_intermission',
      serverNow: Date.now(),
      intermissionMs: CONFIG.TIMINGS.INTERMISSION_MS,
      summary: {
        roundIndex: round.index,
        totalRounds: match.mode === 'endless' ? 0 : match.deck.length,
        gameTitle: round.game.title,
        isBoss: round.game.isBoss,
        fever: round.fever,
        healedHeart,
        perfectCab,
        dramaBadge,
        newlyEliminated,
        mode: match.mode,
        crewPassed,
        passedCount,
        totalPlayers: activeThisRound.length,
        coopProgress: round.coopProgress,
        coopGoal: round.coopGoal,
        coopQuota: round.coopQuota,
        hearts: match.hearts,
        maxHearts: CONFIG.COOP_MAX_HEARTS,
        speaker: speaker
          ? {
              id: speaker.id,
              name: speaker.name,
              avatar: speaker.avatar,
              expression: speaker.expression,
            }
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
      if (match.mode === 'survival' || match.mode === 'endless') {
        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
        if (a.eliminated && b.eliminated && b.eliminatedRound !== a.eliminatedRound) {
          return (b.eliminatedRound ?? -1) - (a.eliminatedRound ?? -1);
        }
        if (b.hearts !== a.hearts) return b.hearts - a.hearts;
      }
      if (b.score !== a.score) return b.score - a.score;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.bestStreak - a.bestStreak;
    });

    const awards = [];
    if (ranked.length > 0) {
      const mvp = ranked[0];
      awards.push({
        title:
          match.mode === 'coop'
            ? 'Shift Captain'
            : match.mode === 'survival'
              ? 'Last Cab Standing'
              : match.mode === 'endless'
                ? 'Endless Legend'
                : 'Midnight High Roller',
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
            ? 'hyped'
            : 'shocked'
          : i === 0
            ? 'hyped'
            : i < 3
              ? 'happy'
              : 'idle';
    }

    this.broadcast(room, {
      type: 'match_podium',
      serverNow: Date.now(),
      podium: {
        mode: match.mode,
        roomCode: room.code,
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
          hearts: p.hearts,
          eliminated: p.eliminated,
          bestStreak: p.bestStreak,
          expression: p.expression,
        })),
        awards,
      },
      room: this.rooms.serializeRoom(room),
    });
  }
}
