import { STAGE_ART } from './art/stageArt.js';
import { CHARACTERS } from './art/characters.js';
import { soundEngine } from './audio/soundEngine.js';
import { socketClient } from './net/socketClient.js';
import { getMicrogame } from './games/registry.js';
import { MicrogameHost } from './ui/microgameHost.js';
import {
  renderTitleScreen,
  renderLobbyScreen,
  renderCastArtScreen,
  renderPracticeLabScreen,
  renderGameShell,
  updatePlayersStrip,
  renderBriefingOverlay,
  renderIntermissionOverlay,
  renderPodiumScreen,
} from './ui/screens.js';

const screenRoot = document.getElementById('screen-root');
const bgCanvas = document.getElementById('bg-canvas');
const connPill = document.getElementById('conn-pill');
const connLabel = connPill.querySelector('.conn-label');
const soundBtn = document.getElementById('btn-sound');
const soundIcon = document.getElementById('sound-icon');
const homeBtn = document.getElementById('btn-home-logo');
const toastStack = document.getElementById('toast-stack');

const state = {
  view: 'title', // 'title' | 'cast' | 'practice' | 'practice-play' | 'lobby' | 'game' | 'podium'
  savedName: localStorage.getItem('mf_name') || '',
  savedAvatar: localStorage.getItem('mf_avatar') || CHARACTERS[0].id,
  prefillCode: new URLSearchParams(window.location.search).get('room')?.toUpperCase().slice(0, 4) || '',
  room: null,
  myPlayerId: null,
  token: null,
  activeRound: null,
  podium: null,
  emotes: new Map(),
  bgActive: true,
};

let microgameHost = null;
let briefingTimer = null;

// --- Toast helper ---
function showToast(message, isError = false) {
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = message;
  toastStack.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// --- Persistent Midnight Tokyo Parallax Backdrop ---
function startBackgroundCanvas() {
  const g = bgCanvas.getContext('2d');
  let t0 = performance.now();

  function resizeBg() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    bgCanvas.width = Math.round(window.innerWidth * dpr);
    bgCanvas.height = Math.round(window.innerHeight * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeBg();
  window.addEventListener('resize', resizeBg);

  function frame(now) {
    if (state.bgActive) {
      const t = (now - t0) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;
      STAGE_ART.drawNightBackdrop(g, w, h, t, 0.72);
      STAGE_ART.drawTaxiSide(g, w * 0.24, h * 0.78, Math.min(1, w / 860), t, false);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// --- Top bar controls ---
soundBtn.addEventListener('click', () => {
  const enabled = soundEngine.toggleMute();
  soundIcon.textContent = enabled ? '♪ ON' : '♪ OFF';
  if (enabled) soundEngine.playClick();
});

homeBtn.addEventListener('click', () => {
  soundEngine.playClick();
  if (state.room) {
    socketClient.send({ type: 'leave_room' });
    clearRoomSession();
  }
  cleanupGameHost();
  state.view = 'title';
  renderCurrentView();
});

socketClient.onStatus((status) => {
  connPill.dataset.state = status;
  connLabel.textContent =
    status === 'connected' ? 'DISPATCH LIVE' : status === 'connecting' ? 'CONNECTING' : 'RECONNECTING';
});

function saveRoomSession(code, token) {
  sessionStorage.setItem('mf_room', code);
  sessionStorage.setItem('mf_token', token);
}

function clearRoomSession() {
  sessionStorage.removeItem('mf_room');
  sessionStorage.removeItem('mf_token');
  state.room = null;
  state.myPlayerId = null;
  state.token = null;
  state.activeRound = null;
  state.podium = null;
  soundEngine.stopGroove();
  const url = new URL(window.location.href);
  url.searchParams.delete('room');
  window.history.replaceState({}, '', url.pathname);
}

function cleanupGameHost() {
  clearTimeout(briefingTimer);
  if (microgameHost) {
    microgameHost.unmount();
    microgameHost = null;
  }
}

// --- Practice Lab Runner (Instant local testing for any micro-game) ---
function launchPracticeGame(gameId) {
  soundEngine.unlock();
  soundEngine.startGroove(1.0);
  cleanupGameHost();
  state.view = 'practice-play';
  state.bgActive = false;

  const game = getMicrogame(gameId);
  renderGameShell(screenRoot, { isPractice: true });

  const stopEl = document.getElementById('hud-stop');
  const gearEl = document.getElementById('hud-gear');
  const scoreEl = document.getElementById('hud-score');
  const overlayEl = document.getElementById('stage-overlay');
  const canvas = document.getElementById('game-canvas');
  const timerFill = document.getElementById('timer-fill');

  stopEl.textContent = game.title.toUpperCase();
  gearEl.textContent = 'PRACTICE';
  scoreEl.textContent = game.controlTag;

  document.getElementById('btn-exit-practice').addEventListener('click', () => {
    soundEngine.playClick();
    soundEngine.stopGroove();
    cleanupGameHost();
    state.view = 'practice';
    renderCurrentView();
  });

  microgameHost = new MicrogameHost({ canvas, timerFillEl: timerFill });

  function runRound(difficulty = 1) {
    renderBriefingOverlay(overlayEl, {
      district: 'Practice Drive',
      gearLabel: `GEAR ${difficulty}`,
      gearChanged: false,
      game,
      quip: null,
    });
    soundEngine.playCountdown(false);

    briefingTimer = setTimeout(() => {
      overlayEl.style.display = 'none';
      soundEngine.playCountdown(true);
      microgameHost.mount(game, {
        seed: Math.floor(Math.random() * 1e9),
        difficulty,
        mode: 'vs',
        durationMs: game.durationMs,
        onComplete({ success }) {
          setTimeout(() => {
            if (state.view !== 'practice-play') return;
            overlayEl.style.display = 'flex';
            overlayEl.innerHTML = `
              <div class="stamp-badge ${success ? 'stamp-pass' : 'stamp-fail'} anim-stamp">
                ${success ? 'CLEAR!' : 'TRY AGAIN!'}
              </div>
              <div style="display:flex; gap:10px; margin-top:18px;">
                <button type="button" class="btn btn-primary btn-sm" id="btn-pr-again">Replay (Faster)</button>
                <button type="button" class="btn btn-cream btn-sm" id="btn-pr-list">All Games</button>
              </div>
            `;
            overlayEl.querySelector('#btn-pr-again').addEventListener('click', () => {
              runRound(Math.min(3, difficulty + (success ? 1 : 0)));
            });
            overlayEl.querySelector('#btn-pr-list').addEventListener('click', () => {
              soundEngine.stopGroove();
              cleanupGameHost();
              state.view = 'practice';
              renderCurrentView();
            });
          }, 550);
        },
      });
    }, 1500);
  }

  runRound(1);
}

// --- View Actions ---
const actions = {
  onPickSavedAvatar(avatar) {
    state.savedAvatar = avatar;
    localStorage.setItem('mf_avatar', avatar);
    soundEngine.playClick();
  },
  onToast: showToast,
  onCreateRoom({ name, avatar, fillBots }) {
    soundEngine.unlock();
    soundEngine.playHorn();
    if (name) {
      state.savedName = name;
      localStorage.setItem('mf_name', name);
    }
    state.savedAvatar = avatar;
    localStorage.setItem('mf_avatar', avatar);
    socketClient.send({ type: 'create_room', name, avatar, fillBots });
  },
  onJoinRoom({ code, name, avatar }) {
    soundEngine.unlock();
    soundEngine.playClick();
    if (name) {
      state.savedName = name;
      localStorage.setItem('mf_name', name);
    }
    state.savedAvatar = avatar;
    localStorage.setItem('mf_avatar', avatar);
    socketClient.send({ type: 'join_room', code, name, avatar });
  },
  onOpenCast() {
    soundEngine.playClick();
    state.view = 'cast';
    renderCurrentView();
  },
  onOpenPractice() {
    soundEngine.playClick();
    state.view = 'practice';
    renderCurrentView();
  },
  onBackHome() {
    soundEngine.playClick();
    state.view = 'title';
    renderCurrentView();
  },
  onLaunchPractice: launchPracticeGame,
  async onShareInvite(code, url) {
    soundEngine.playClick();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join Midnight Fare — Cab ${code}`,
          text: `Hop into my Midnight Fare party game! Room code: ${code}`,
          url,
        });
        return;
      } catch {
        // Fall through to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Invite link copied! Room ${code}`);
    } catch {
      showToast(`Share code: ${code}`);
    }
  },
  onLeaveRoom() {
    soundEngine.playClick();
    socketClient.send({ type: 'leave_room' });
    clearRoomSession();
    cleanupGameHost();
    state.view = 'title';
    renderCurrentView();
  },
  onAddBot() {
    soundEngine.playClick();
    socketClient.send({ type: 'add_bot' });
  },
  onRemoveBot(botId) {
    soundEngine.playClick();
    socketClient.send({ type: 'remove_bot', botId });
  },
  onUpdateSettings(patch) {
    soundEngine.playClick();
    socketClient.send({ type: 'update_settings', ...patch });
  },
  onUpdateAvatar(avatar) {
    soundEngine.playClick();
    state.savedAvatar = avatar;
    localStorage.setItem('mf_avatar', avatar);
    socketClient.send({ type: 'update_profile', avatar });
  },
  onSendEmote(text) {
    soundEngine.playHorn();
    socketClient.send({ type: 'emote', text });
  },
  onStartMatch() {
    soundEngine.unlock();
    soundEngine.playHorn();
    socketClient.send({ type: 'start_match' });
  },
  onPlayAgain() {
    soundEngine.playHorn();
    socketClient.send({ type: 'start_match' });
  },
  onBackLobby() {
    soundEngine.playClick();
    socketClient.send({ type: 'return_lobby' });
  },
};

function updateGameHud(room, round = null) {
  const stopEl = document.getElementById('hud-stop');
  const gearEl = document.getElementById('hud-gear');
  const distEl = document.getElementById('hud-district');
  const heartsEl = document.getElementById('hud-hearts');
  const scoreEl = document.getElementById('hud-score');
  const coopWrap = document.getElementById('coop-bar-wrap');
  const coopLabel = document.getElementById('coop-bar-label');
  const coopFill = document.getElementById('coop-bar-fill');
  const stripEl = document.getElementById('players-strip');

  const match = room.match;
  if (!match) return;

  if (stopEl) stopEl.textContent = `STOP ${match.roundIndex + 1}/${match.totalRounds}`;
  if (gearEl) {
    gearEl.textContent = match.gearLabel || `GEAR ${match.gear}`;
    gearEl.className = `hud-pill ${round?.game?.isBoss ? 'hud-pill-boss' : 'hud-pill-gear'}`;
  }
  if (distEl && window.innerWidth > 540) {
    distEl.style.display = 'inline-block';
    distEl.textContent = match.district;
  }

  if (heartsEl) {
    if (match.mode === 'coop') {
      heartsEl.style.display = 'inline-flex';
      let html = '';
      for (let i = 0; i < match.maxHearts; i++) {
        html += `<span class="${i < match.hearts ? '' : 'heart-off'}">❤️</span>`;
      }
      heartsEl.innerHTML = html;
    } else {
      heartsEl.style.display = 'none';
    }
  }

  const me = room.players.find((p) => p.id === state.myPlayerId);
  if (scoreEl && me) {
    scoreEl.textContent = `¥${me.score.toLocaleString()}`;
  }

  if (coopWrap) {
    if (match.mode === 'coop' && match.coopGoal > 0) {
      coopWrap.style.display = 'flex';
      const pct = Math.min(100, Math.round((match.coopProgress / match.coopGoal) * 100));
      coopLabel.textContent = `CREW GAUGE ${pct}%`;
      coopFill.style.width = `${pct}%`;
    } else if (match.mode === 'coop' && match.coopQuota > 0) {
      coopWrap.style.display = 'flex';
      const cleared = room.players.filter((p) => p.roundStatus === 'won').length;
      const pct = Math.min(100, Math.round((cleared / match.coopQuota) * 100));
      coopLabel.textContent = `CREW QUOTA ${cleared}/${match.coopQuota}`;
      coopFill.style.width = `${pct}%`;
    } else {
      coopWrap.style.display = 'none';
    }
  }

  updatePlayersStrip(stripEl, room.players, state.myPlayerId);
}

function renderCurrentView() {
  state.bgActive = state.view !== 'game' && state.view !== 'practice-play';
  if (state.view === 'title') {
    renderTitleScreen(screenRoot, state, actions);
  } else if (state.view === 'cast') {
    renderCastArtScreen(screenRoot, actions);
  } else if (state.view === 'practice') {
    renderPracticeLabScreen(screenRoot, actions);
  } else if (state.view === 'lobby' && state.room) {
    renderLobbyScreen(screenRoot, state, actions);
  } else if (state.view === 'podium' && state.podium && state.room) {
    renderPodiumScreen(screenRoot, state, actions);
  }
}

// --- Server WebSocket Event Handling ---
socketClient.onMessage((msg) => {
  switch (msg.type) {
    case '_socket_open': {
      // Attempt automatic rejoin if we had an active room session
      const savedCode = sessionStorage.getItem('mf_room');
      const savedToken = sessionStorage.getItem('mf_token');
      if (savedCode && savedToken && state.view !== 'title') {
        socketClient.send({
          type: 'join_room',
          code: savedCode,
          token: savedToken,
          name: state.savedName,
          avatar: state.savedAvatar,
        });
      }
      break;
    }

    case 'error_msg':
      showToast(msg.message, true);
      if (msg.message.includes('not found')) {
        clearRoomSession();
        state.view = 'title';
        renderCurrentView();
      }
      break;

    case 'joined_room':
      state.room = msg.room;
      state.myPlayerId = msg.playerId;
      state.token = msg.token;
      saveRoomSession(msg.room.code, msg.token);
      soundEngine.playJoin();

      // Put room code cleanly in URL so copying address bar also invites friends
      const url = new URL(window.location.href);
      url.searchParams.set('room', msg.room.code);
      window.history.replaceState({}, '', url.toString());

      if (msg.room.phase === 'LOBBY') {
        state.view = 'lobby';
        renderCurrentView();
      }
      break;

    case 'room_state':
      state.room = msg.room;
      if (msg.room.phase === 'LOBBY') {
        cleanupGameHost();
        soundEngine.stopGroove();
        state.view = 'lobby';
        renderCurrentView();
      } else if (state.view === 'game') {
        updateGameHud(msg.room, state.activeRound);
      }
      break;

    case 'player_emote':
      state.emotes.set(msg.playerId, msg.text);
      if (state.view === 'lobby') renderCurrentView();
      setTimeout(() => {
        if (state.emotes.get(msg.playerId) === msg.text) {
          state.emotes.delete(msg.playerId);
          if (state.view === 'lobby') renderCurrentView();
        }
      }, 2400);
      break;

    case 'round_briefing': {
      state.room = msg.room;
      state.activeRound = msg.round;
      state.bgActive = false;

      if (state.view !== 'game') {
        state.view = 'game';
        renderGameShell(screenRoot);
      }

      const canvas = document.getElementById('game-canvas');
      const timerFill = document.getElementById('timer-fill');
      const overlayEl = document.getElementById('stage-overlay');

      if (!microgameHost && canvas) {
        microgameHost = new MicrogameHost({ canvas, timerFillEl: timerFill });
      } else {
        microgameHost?.unmount();
      }

      if (timerFill) {
        timerFill.style.transform = 'scaleX(1)';
        timerFill.classList.remove('urgent');
      }

      updateGameHud(msg.room, msg.round);
      renderBriefingOverlay(overlayEl, msg.round);

      if (msg.round.game.isBoss) {
        soundEngine.playBossAlert();
      } else if (msg.round.gearChanged) {
        soundEngine.playSpeedUp();
      } else {
        soundEngine.playCountdown(false);
      }
      soundEngine.startGroove(msg.round.speedMultiplier || 1.0);
      break;
    }

    case 'round_start': {
      const round = state.activeRound;
      if (!round || !microgameHost) break;
      const overlayEl = document.getElementById('stage-overlay');
      if (overlayEl) overlayEl.style.display = 'none';

      soundEngine.playCountdown(true);
      const gameModule = getMicrogame(round.game.id);
      microgameHost.mount(gameModule, {
        seed: round.seed,
        difficulty: round.difficulty,
        mode: state.room.match.mode,
        durationMs: msg.durationMs,
        onCoopProgress(delta) {
          socketClient.send({ type: 'coop_progress', delta });
        },
        onComplete({ success, speedRatio }) {
          socketClient.send({ type: 'round_result', success, speedRatio });
        },
      });
      break;
    }

    case 'coop_update': {
      if (!state.room?.match) break;
      state.room.match.coopProgress = msg.coopProgress;
      state.room.match.coopGoal = msg.coopGoal;
      updateGameHud(state.room, state.activeRound);
      break;
    }

    case 'coop_cleared': {
      soundEngine.playWin();
      break;
    }

    case 'player_round_status': {
      if (!state.room) break;
      const p = state.room.players.find((x) => x.id === msg.playerId);
      if (p) {
        p.roundStatus = msg.status;
        p.expression = msg.expression;
        updateGameHud(state.room, state.activeRound);
      }
      break;
    }

    case 'round_intermission': {
      state.room = msg.room;
      microgameHost?.unmount();
      updateGameHud(msg.room, state.activeRound);
      const overlayEl = document.getElementById('stage-overlay');
      if (overlayEl) {
        renderIntermissionOverlay(overlayEl, msg.summary, msg.room, state.myPlayerId);
      }
      if (msg.summary.mode === 'coop') {
        if (msg.summary.crewPassed) soundEngine.playWin();
        else soundEngine.playFail();
      }
      break;
    }

    case 'match_podium': {
      cleanupGameHost();
      soundEngine.setTempo(1.0);
      soundEngine.playWin();
      state.room = msg.room;
      state.podium = msg.podium;
      state.view = 'podium';
      renderCurrentView();
      break;
    }

    default:
      break;
  }
});

// Boot application
startBackgroundCanvas();
renderCurrentView();
socketClient.connect();
