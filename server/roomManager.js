import crypto from 'node:crypto';
import { CONFIG } from './config.js';

function randomRoomCode(existingCodes) {
  for (let attempt = 0; attempt < 200; attempt++) {
    let code = '';
    for (let i = 0; i < CONFIG.ROOM_CODE_LENGTH; i++) {
      code += CONFIG.ROOM_CODE_ALPHABET[
        Math.floor(Math.random() * CONFIG.ROOM_CODE_ALPHABET.length)
      ];
    }
    if (!existingCodes.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function sanitizeName(name, fallback) {
  const cleaned = String(name || '')
    .replace(/[^\p{L}\p{N}\s._-]/gu, '')
    .trim()
    .slice(0, 14);
  return cleaned || fallback;
}

export class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.cleanupInterval = setInterval(() => this.pruneIdleRooms(), 60_000);
    this.cleanupInterval.unref?.();
  }

  createRoom(hostName, avatarId, ws) {
    const code = randomRoomCode(this.rooms);
    const player = this._createPlayer({
      name: sanitizeName(hostName, 'Driver 1'),
      avatar: CONFIG.CHARACTER_IDS.includes(avatarId) ? avatarId : CONFIG.CHARACTER_IDS[0],
      ws,
      isHost: true,
      isBot: false,
    });

    const room = {
      code,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      phase: 'LOBBY',
      hostId: player.id,
      players: [player],
      settings: {
        mode: 'vs', // 'vs' | 'coop' | 'survival' | 'endless'
        length: 'standard', // 'quick' | 'standard' | 'marathon'
        mutator: 'standard', // 'standard' | 'fever' | 'chaos' | 'boss-rush'
      },
      match: null,
      timers: [],
    };

    this.rooms.set(code, room);
    return { room, player };
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(String(code).trim().toUpperCase()) || null;
  }

  joinRoom(code, name, avatarId, ws, reconnectToken = null) {
    const room = this.getRoom(code);
    if (!room) {
      return { error: 'Room not found. Double-check the 4-letter cab code.' };
    }

    room.lastActivityAt = Date.now();

    if (reconnectToken) {
      const existing = room.players.find(
        (p) => !p.isBot && p.token === reconnectToken
      );
      if (existing) {
        if (existing.disconnectTimer) {
          clearTimeout(existing.disconnectTimer);
          existing.disconnectTimer = null;
        }
        existing.ws = ws;
        existing.connected = true;
        return { room, player: existing, reconnected: true };
      }
    }

    if (room.phase !== 'LOBBY') {
      return { error: 'This cab is already mid-shift! Wait for the next ride.' };
    }

    if (room.players.length >= CONFIG.MAX_PLAYERS) {
      const botIndex = room.players.findIndex((p) => p.isBot);
      if (botIndex !== -1) {
        room.players.splice(botIndex, 1);
      } else {
        return { error: 'This cab is full (8/8 passengers).' };
      }
    }

    const usedAvatars = new Set(room.players.map((p) => p.avatar));
    const chosenAvatar =
      avatarId && CONFIG.CHARACTER_IDS.includes(avatarId) && !usedAvatars.has(avatarId)
        ? avatarId
        : CONFIG.CHARACTER_IDS.find((id) => !usedAvatars.has(id)) || CONFIG.CHARACTER_IDS[0];

    const seatNum = room.players.length + 1;
    const player = this._createPlayer({
      name: sanitizeName(name, `Rider ${seatNum}`),
      avatar: chosenAvatar,
      ws,
      isHost: false,
      isBot: false,
    });

    room.players.push(player);
    return { room, player, reconnected: false };
  }

  _createPlayer({ name, avatar, ws, isHost, isBot }) {
    return {
      id: crypto.randomUUID().slice(0, 8),
      token: isBot ? null : crypto.randomBytes(12).toString('hex'),
      name,
      avatar,
      ws,
      isHost,
      isBot,
      connected: true,
      disconnectTimer: null,
      score: 0,
      streak: 0,
      bestStreak: 0,
      wins: 0,
      losses: 0,
      totalSpeedBonus: 0,
      coopContribution: 0,
      hearts: CONFIG.SURVIVAL_HEARTS,
      eliminated: false,
      eliminatedRound: null,
      roundStatus: 'idle',
      lastDelta: 0,
      expression: 'idle',
    };
  }

  updatePlayerProfile(room, playerId, { name, avatar }) {
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return false;

    if (typeof name === 'string') {
      player.name = sanitizeName(name, player.name);
    }
    if (avatar && CONFIG.CHARACTER_IDS.includes(avatar)) {
      const takenByOther = room.players.find(
        (p) => p.id !== playerId && p.avatar === avatar
      );
      if (!takenByOther) {
        player.avatar = avatar;
      } else if (takenByOther.isBot) {
        takenByOther.avatar = player.avatar;
        player.avatar = avatar;
      }
    }
    room.lastActivityAt = Date.now();
    return true;
  }

  updateSettings(room, playerId, settings) {
    if (room.hostId !== playerId || (room.phase !== 'LOBBY' && room.phase !== 'PODIUM')) {
      return false;
    }
    if (['vs', 'coop', 'survival', 'endless'].includes(settings.mode)) {
      room.settings.mode = settings.mode;
    }
    if (settings.length && CONFIG.GAME_LENGTHS[settings.length]) {
      room.settings.length = settings.length;
    }
    if (settings.mutator && CONFIG.MUTATORS[settings.mutator]) {
      room.settings.mutator = settings.mutator;
    }
    room.lastActivityAt = Date.now();
    return true;
  }

  addBot(room, playerId) {
    if (room.hostId !== playerId || room.phase !== 'LOBBY') return false;
    if (room.players.length >= CONFIG.MAX_PLAYERS) return false;

    const usedAvatars = new Set(room.players.map((p) => p.avatar));
    const usedNames = new Set(room.players.map((p) => p.name));
    const profile =
      CONFIG.BOT_PROFILES.find((b) => !usedAvatars.has(b.avatar)) ||
      CONFIG.BOT_PROFILES.find((b) => !usedNames.has(b.name)) || {
        name: `Bot ${room.players.length + 1}`,
        avatar: CONFIG.CHARACTER_IDS.find((id) => !usedAvatars.has(id)) || 'walrus',
      };

    const bot = this._createPlayer({
      name: usedNames.has(profile.name) ? `${profile.name} II` : profile.name,
      avatar: usedAvatars.has(profile.avatar)
        ? CONFIG.CHARACTER_IDS.find((id) => !usedAvatars.has(id)) || profile.avatar
        : profile.avatar,
      ws: null,
      isHost: false,
      isBot: true,
    });
    room.players.push(bot);
    room.lastActivityAt = Date.now();
    return true;
  }

  removeBot(room, playerId, botId = null) {
    if (room.hostId !== playerId || room.phase !== 'LOBBY') return false;
    const idx = botId
      ? room.players.findIndex((p) => p.isBot && p.id === botId)
      : room.players.map((p) => p.isBot).lastIndexOf(true);
    if (idx === -1) return false;
    room.players.splice(idx, 1);
    room.lastActivityAt = Date.now();
    return true;
  }

  handleDisconnect(room, playerId, onPermanentLeave) {
    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.isBot) return;

    player.connected = false;
    player.ws = null;

    const grace = room.phase === 'LOBBY' ? 12_000 : CONFIG.RECONNECT_GRACE_MS;
    player.disconnectTimer = setTimeout(() => {
      this.removePlayer(room, playerId);
      onPermanentLeave?.(room);
    }, grace);
  }

  removePlayer(room, playerId) {
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return false;
    const [removed] = room.players.splice(idx, 1);
    if (removed.disconnectTimer) clearTimeout(removed.disconnectTimer);

    const humansLeft = room.players.filter((p) => !p.isBot);
    if (humansLeft.length === 0) {
      this.clearRoomTimers(room);
      this.rooms.delete(room.code);
      return true;
    }

    if (room.hostId === playerId) {
      const nextHost = humansLeft.find((p) => p.connected) || humansLeft[0];
      room.hostId = nextHost.id;
      for (const p of room.players) {
        p.isHost = p.id === room.hostId;
      }
    }
    return true;
  }

  clearRoomTimers(room) {
    if (!room) return;
    for (const t of room.timers) clearTimeout(t);
    room.timers = [];
  }

  pruneIdleRooms() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const anyConnectedHuman = room.players.some((p) => !p.isBot && p.connected);
      if (!anyConnectedHuman && now - room.lastActivityAt > CONFIG.ROOM_IDLE_TTL_MS) {
        this.clearRoomTimers(room);
        this.rooms.delete(code);
      }
    }
  }

  serializeRoom(room) {
    return {
      code: room.code,
      phase: room.phase,
      hostId: room.hostId,
      settings: room.settings,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        isHost: p.isHost,
        isBot: p.isBot,
        connected: p.connected,
        score: p.score,
        streak: p.streak,
        wins: p.wins,
        losses: p.losses,
        hearts: p.hearts,
        eliminated: p.eliminated,
        roundStatus: p.roundStatus,
        lastDelta: p.lastDelta,
        expression: p.expression,
      })),
      match: room.match
        ? {
            mode: room.match.mode,
            roundIndex: room.match.roundIndex,
            totalRounds: room.match.deck.length,
            gear: room.match.currentRound?.gear || 1,
            gearLabel: room.match.currentRound?.gearLabel || 'GEAR 1',
            district: room.match.currentRound?.district || CONFIG.DISTRICTS[0],
            fever: room.match.currentRound?.fever || null,
            hearts: room.match.hearts,
            maxHearts:
              room.match.mode === 'survival' || room.match.mode === 'endless'
                ? CONFIG.SURVIVAL_HEARTS
                : CONFIG.COOP_MAX_HEARTS,
            mutator: room.match.mutator || 'standard',
            crewClears: room.match.crewClears,
            coopProgress: room.match.currentRound?.coopProgress || 0,
            coopGoal: room.match.currentRound?.coopGoal || 0,
            coopQuota: room.match.currentRound?.coopQuota || 0,
          }
        : null,
    };
  }
}
