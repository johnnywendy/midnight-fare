import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import { CONFIG } from './server/config.js';
import { MICROGAME_CATALOG } from './server/microgameCatalog.js';
import { RoomManager } from './server/roomManager.js';
import { GameEngine } from './server/gameEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const roomManager = new RoomManager();
const gameEngine = new GameEngine(roomManager);

app.use(express.json());
app.use(
  express.static(path.join(__dirname, 'public'), {
    etag: true,
    maxAge: 0,
  })
);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    rooms: roomManager.rooms.size,
    games: MICROGAME_CATALOG.length,
    uptimeSec: Math.round(process.uptime()),
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json({ games: MICROGAME_CATALOG, maxPlayers: CONFIG.MAX_PLAYERS });
});

app.get('/api/room/:code', (req, res) => {
  const room = roomManager.getRoom(req.params.code);
  if (!room) {
    return res.status(404).json({ exists: false });
  }
  return res.json({
    exists: true,
    code: room.code,
    phase: room.phase,
    playerCount: room.players.length,
    maxPlayers: CONFIG.MAX_PLAYERS,
    mode: room.settings.mode,
  });
});

// Fallback to SPA shell for any unknown non-API route
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/ws')) {
    return next();
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function send(ws, payload) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.roomCode = null;
  ws.playerId = null;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'ping') {
      send(ws, { type: 'pong', serverNow: Date.now(), clientSent: msg.clientSent });
      return;
    }

    if (msg.type === 'create_room') {
      // Leave any previous room cleanly
      if (ws.roomCode && ws.playerId) {
        const prev = roomManager.getRoom(ws.roomCode);
        if (prev) {
          roomManager.removePlayer(prev, ws.playerId);
          gameEngine.broadcastRoomState(prev);
        }
      }

      const { room, player } = roomManager.createRoom(msg.name, msg.avatar, ws);
      ws.roomCode = room.code;
      ws.playerId = player.id;

      // Optional solo/quick-fill bots if requested
      if (['coop', 'vs', 'survival', 'endless'].includes(msg.initialMode)) {
        room.settings.mode = msg.initialMode;
      }
      if (Number(msg.fillBots) > 0) {
        const count = Math.min(CONFIG.MAX_PLAYERS - 1, Number(msg.fillBots));
        for (let i = 0; i < count; i++) {
          roomManager.addBot(room, player.id);
        }
      }

      send(ws, {
        type: 'joined_room',
        playerId: player.id,
        token: player.token,
        room: roomManager.serializeRoom(room),
        serverNow: Date.now(),
      });
      return;
    }

    if (msg.type === 'join_room') {
      const result = roomManager.joinRoom(
        msg.code,
        msg.name,
        msg.avatar,
        ws,
        msg.token || null
      );
      if (result.error) {
        send(ws, { type: 'error_msg', message: result.error });
        return;
      }

      const { room, player, reconnected } = result;
      ws.roomCode = room.code;
      ws.playerId = player.id;

      send(ws, {
        type: 'joined_room',
        playerId: player.id,
        token: player.token,
        reconnected,
        room: roomManager.serializeRoom(room),
        serverNow: Date.now(),
      });
      gameEngine.broadcastRoomState(room);
      return;
    }

    const room = roomManager.getRoom(ws.roomCode);
    if (!room || !ws.playerId) return;

    switch (msg.type) {
      case 'update_profile':
        if (roomManager.updatePlayerProfile(room, ws.playerId, msg)) {
          gameEngine.broadcastRoomState(room);
        }
        break;

      case 'update_settings':
        if (roomManager.updateSettings(room, ws.playerId, msg)) {
          gameEngine.broadcastRoomState(room);
        }
        break;

      case 'add_bot':
        if (roomManager.addBot(room, ws.playerId)) {
          gameEngine.broadcastRoomState(room);
        }
        break;

      case 'fill_bots': {
        let added = false;
        while (room.players.length < CONFIG.MAX_PLAYERS) {
          if (!roomManager.addBot(room, ws.playerId)) break;
          added = true;
        }
        if (added) gameEngine.broadcastRoomState(room);
        break;
      }

      case 'remove_bot':
        if (roomManager.removeBot(room, ws.playerId, msg.botId || null)) {
          gameEngine.broadcastRoomState(room);
        }
        break;

      case 'start_match':
        gameEngine.startMatch(room, ws.playerId);
        break;

      case 'return_lobby':
        gameEngine.returnToLobby(room, ws.playerId);
        break;

      case 'coop_progress':
        gameEngine.handleCoopProgress(room, ws.playerId, msg.delta);
        break;

      case 'round_result':
        gameEngine.handlePlayerResult(room, ws.playerId, {
          success: msg.success,
          speedRatio: msg.speedRatio,
        });
        break;

      case 'emote': {
        const sender = room.players.find((p) => p.id === ws.playerId);
        if (sender && typeof msg.text === 'string') {
          const text = msg.text.slice(0, 26);
          gameEngine.broadcast(room, {
            type: 'player_emote',
            playerId: sender.id,
            playerName: sender.name,
            avatar: sender.avatar,
            text,
          });
        }
        break;
      }

      case 'leave_room':
        roomManager.removePlayer(room, ws.playerId);
        ws.roomCode = null;
        ws.playerId = null;
        if (roomManager.getRoom(room.code)) {
          gameEngine.broadcastRoomState(room);
        }
        break;

      default:
        break;
    }
  });

  ws.on('close', () => {
    if (!ws.roomCode || !ws.playerId) return;
    const room = roomManager.getRoom(ws.roomCode);
    if (!room) return;
    roomManager.handleDisconnect(room, ws.playerId, (r) => {
      if (roomManager.getRoom(r.code)) {
        gameEngine.broadcastRoomState(r);
      }
    });
    gameEngine.broadcastRoomState(room);
  });
});

// Keep WebSocket connections alive across mobile networks & Cloud Run proxies
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, CONFIG.WS_HEARTBEAT_MS);
heartbeat.unref?.();

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

server.listen(PORT, HOST, () => {
  console.log(`Midnight Fare cab dispatcher running at http://localhost:${PORT}`);
});
