import { STAGE_ART } from './art/stageArt.js';
import { CHARACTERS, renderAvatarSVG } from './art/characters.js';
import { soundEngine } from './audio/soundEngine.js';
import { socketClient } from './net/socketClient.js';
import { getMicrogame, MICROGAMES } from './games/registry.js';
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

function loadJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || '') || fallback;
  } catch {
    return fallback;
  }
}

function computeTotalStars(mastery) {
  return MICROGAMES.reduce((sum, g) => sum + (mastery[g.id] || 0), 0);
}

const initialMastery = loadJSON('mf_mastery', {});
const initialCareer = loadJSON('mf_career', { bestFare: 0, matches: 0 });
initialCareer.totalStars = computeTotalStars(initialMastery);

const state = {
  view: 'title',
  savedName: localStorage.getItem('mf_name') || '',
  savedAvatar: localStorage.getItem('mf_avatar') || CHARACTERS[0].id,
  prefillCode: new URLSearchParams(window.location.search).get('room')?.toUpperCase().slice(0, 4) || '',
  mastery: initialMastery,
  career: initialCareer,
  room: null,
  myPlayerId: null,
  token: null,
  activeRound: null,
  podium: null,
  emotes: new Map(),
  bgActive: true,
};

let microgameHost = null;
let briefingTimers = [];

function recordMastery(gameId, gearCleared) {
  const prev = state.mastery[gameId] || 0;
  if (gearCleared > prev) {
    state.mastery[gameId] = Math.min(3, gearCleared);
    localStorage.setItem('mf_mastery', JSON.stringify(state.mastery));
    state.career.totalStars = computeTotalStars(state.mastery);
  }
}

function recordCareerFare(fare) {
  state.career.matches = (state.career.matches || 0) + 1;
  if (fare > (state.career.bestFare || 0)) {
    state.career.bestFare = fare;
  }
  localStorage.setItem('mf_career', JSON.stringify({
    bestFare: state.career.bestFare,
    matches: state.career.matches,
  }));
}

function showToast(message, isError = false) {
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = message;
  toastStack.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function spawnFloatingSticker(avatarId, text) {
  const layer = document.getElementById('reaction-layer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'floating-sticker';
  el.style.left = `${14 + Math.random() * 58}%`;
  el.innerHTML = `<span class="floating-sticker-ava">${renderAvatarSVG(avatarId || 'walrus', 'happy')}</span><span></span>`;
  el.querySelector('span:last-child').textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function spawnCoopSpark(name, delta) {
  const wrap = document.getElementById('coop-bar-wrap');
  if (!wrap || wrap.style.display === 'none') return;
  const el = document.createElement('div');
  el.className = 'coop-spark';
  el.textContent = `+${delta} ${name}`;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function startBackgroundCanvas() {
  const g = bgCanvas.getContext('2d');
  const t0 = performance.now();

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

function clearBriefingTimers() {
  for (const t of briefingTimers) clearTimeout(t);
  briefingTimers = [];
}

function cleanupGameHost() {
  clearBriefingTimers();
  if (microgameHost) {
    microgameHost.unmount();
    microgameHost = null;
  }
}

function runBeatPips(briefingMs) {
  clearBriefingTimers();
  const step = Math.max(320, Math.floor(briefingMs / 3.4));
  [1, 2].forEach((idx) => {
    const t = setTimeout(() => {
      const pips = document.querySelectorAll('#beat-pips .beat-pip');
      if (pips[idx]) pips[idx].classList.add('lit');
      soundEngine.playCountdown(false);
    }, step * idx);
    briefingTimers.push(t);
  });
}

// --- Practice Lab Runner ---
function launchPracticeGame(gameId) {
  soundEngine.unlock();
  soundEngine.startGroove(1.0, 1);
  cleanupGameHost();
  state.view = 'practice-play';
  state.bgActive = false;
  document.getElementById('app')?.classList.add('in-game');

  const game = getMicrogame(gameId);
  renderGameShell(screenRoot, { isPractice: true });

  const stopEl = document.getElementById('hud-stop');
  const gearEl = document.getElementById('hud-gear');
  const scoreEl = document.getElementById('hud-score');
  const overlayEl = document.getElementById('stage-overlay');
  const clearSlot = document.getElementById('early-clear-slot');
  const canvas = document.getElementById('game-canvas');
  const timerFill = document.getElementById('timer-fill');

  stopEl.textContent = game.title.toUpperCase();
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
    clearSlot.innerHTML = '';
    gearEl.textContent = `GEAR ${difficulty}`;
    soundEngine.setTempo(1 + (difficulty - 1) * 0.16, difficulty);
    microgameHost.startTransitScene({
      speed: 1 + (difficulty - 1) * 0.3,
      mood: game.isBoss ? 'boss' : difficulty >= 3 ? 'speedup' : 'normal',
      gear: difficulty,
    });
    renderBriefingOverlay(overlayEl, {
      district: 'Practice Drive',
      gearLabel: `GEAR ${difficulty}`,
      gearChanged: difficulty > 1,
      game,
      quip: null,
    });
    soundEngine.playBriefingJingle();
    runBeatPips(1500);

    const t = setTimeout(() => {
      overlayEl.style.display = 'none';
      soundEngine.playCountdown(true);
      microgameHost.mount(game, {
        seed: Math.floor(Math.random() * 1e9),
        difficulty,
        mode: 'vs',
        durationMs: Math.round(game.durationMs / (1 + (difficulty - 1) * 0.14)),
        onComplete({ success }) {
          if (success) recordMastery(game.id, difficulty);
          setTimeout(() => {
            if (state.view !== 'practice-play') return;
            microgameHost.startTransitScene({
              speed: 1,
              mood: success ? 'pass' : 'fail',
              gear: difficulty,
            });
            overlayEl.style.display = 'flex';
            const stars = state.mastery[game.id] || 0;
            overlayEl.innerHTML = `
              <div class="stamp-badge ${success ? 'stamp-pass' : 'stamp-fail'} anim-stamp">
                ${success ? `GEAR ${difficulty} CLEAR!` : 'TRY AGAIN!'}
              </div>
              <div class="mastery-stars" style="font-size:1.4rem; margin-top:10px;">
                ${[1, 2, 3].map((n) => `<span class="${n <= stars ? '' : 'dim'}">★</span>`).join('')}
              </div>
              <div style="display:flex; gap:10px; margin-top:16px;">
                <button type="button" class="btn btn-primary btn-sm" id="btn-pr-again">
                  ${success && difficulty < 3 ? `Next: Gear ${difficulty + 1}` : `Replay Gear ${difficulty}`}
                </button>
                <button type="button" class="btn btn-cream btn-sm" id="btn-pr-list">All Games</button>
              </div>
            `;
            overlayEl.querySelector('#btn-pr-again').addEventListener('click', () => {
              runRound(success ? Math.min(3, difficulty + 1) : difficulty);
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
    briefingTimers.push(t);
  }

  runRound(1);
}

// --- Actions ---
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
        // Fall through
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
  onFillBots() {
    soundEngine.playJoin();
    socketClient.send({ type: 'fill_bots' });
  },
  async onCopyText(text, successMsg) {
    soundEngine.playClick();
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg || 'Copied!');
    } catch {
      showToast('Copied summary ready!');
    }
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

  if (stopEl) {
    stopEl.textContent =
      match.mode === 'endless'
        ? `STOP #${match.roundIndex + 1} ∞`
        : `STOP ${match.roundIndex + 1}/${match.totalRounds}`;
  }
  if (gearEl) {
    gearEl.textContent = match.gearLabel || `GEAR ${match.gear}`;
    gearEl.className = `hud-pill ${round?.game?.isBoss ? 'hud-pill-boss' : 'hud-pill-gear'}`;
  }
  if (distEl && window.innerWidth > 580) {
    distEl.style.display = 'inline-block';
    distEl.textContent = match.district;
  }

  const me = room.players.find((p) => p.id === state.myPlayerId);

  if (heartsEl) {
    if (match.mode === 'coop') {
      heartsEl.style.display = 'inline-flex';
      let html = '';
      for (let i = 0; i < match.maxHearts; i++) {
        html += `<span class="${i < match.hearts ? '' : 'heart-off'}">❤️</span>`;
      }
      heartsEl.innerHTML = html;
    } else if ((match.mode === 'survival' || match.mode === 'endless') && me) {
      heartsEl.style.display = 'inline-flex';
      let html = '';
      for (let i = 0; i < match.maxHearts; i++) {
        html += `<span class="${i < (me.hearts ?? 0) ? '' : 'heart-off'}">❤️</span>`;
      }
      heartsEl.innerHTML = html;
    } else {
      heartsEl.style.display = 'none';
    }
  }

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

  updatePlayersStrip(stripEl, room.players, state.myPlayerId, match.mode);
}

function renderCurrentView() {
  const inGame = state.view === 'game' || state.view === 'practice-play';
  state.bgActive = !inGame;
  document.getElementById('app')?.classList.toggle('in-game', inGame);
  if (state.view === 'title') {
    renderTitleScreen(screenRoot, state, actions);
  } else if (state.view === 'cast') {
    renderCastArtScreen(screenRoot, actions);
  } else if (state.view === 'practice') {
    renderPracticeLabScreen(screenRoot, state, actions);
  } else if (state.view === 'lobby' && state.room) {
    renderLobbyScreen(screenRoot, state, actions);
  } else if (state.view === 'podium' && state.podium && state.room) {
    renderPodiumScreen(screenRoot, state, actions);
  }
}

// --- WebSocket Event Loop ---
socketClient.onMessage((msg) => {
  switch (msg.type) {
    case '_socket_open': {
      const hasDirectPractice = new URLSearchParams(window.location.search).has('practice');
      const savedCode = sessionStorage.getItem('mf_room');
      const savedToken = sessionStorage.getItem('mf_token');
      if (savedCode && savedToken && !hasDirectPractice && state.view !== 'title' && state.view !== 'practice-play') {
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
      } else if (state.view === 'podium') {
        renderCurrentView();
      } else if (state.view === 'game') {
        updateGameHud(msg.room, state.activeRound);
      }
      break;

    case 'player_emote':
      state.emotes.set(msg.playerId, msg.text);
      if (state.view === 'lobby') {
        renderCurrentView();
      } else if (state.view === 'game') {
        spawnFloatingSticker(msg.avatar, `${msg.playerName}: ${msg.text}`);
      }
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
        document.getElementById('app')?.classList.add('in-game');
        renderGameShell(screenRoot);
      }

      const canvas = document.getElementById('game-canvas');
      const timerFill = document.getElementById('timer-fill');
      const overlayEl = document.getElementById('stage-overlay');
      const clearSlot = document.getElementById('early-clear-slot');
      if (clearSlot) clearSlot.innerHTML = '';

      if (!microgameHost && canvas) {
        microgameHost = new MicrogameHost({ canvas, timerFillEl: timerFill });
      }
      const meBrief = msg.room.players.find((p) => p.id === state.myPlayerId);
      microgameHost?.startTransitScene({
        speed: msg.round.speedMultiplier || 1,
        mood: msg.round.game.isBoss ? 'boss' : msg.round.gearChanged ? 'speedup' : 'normal',
        gear: msg.round.gear || 1,
        stopIndex: msg.round.index || 0,
        totalStops: msg.round.total || 10,
        fare: meBrief?.score || 0,
      });

      if (timerFill) {
        timerFill.style.transform = 'scaleX(1)';
        timerFill.classList.remove('urgent');
      }

      const me = msg.room.players.find((p) => p.id === state.myPlayerId);
      updateGameHud(msg.room, msg.round);
      renderBriefingOverlay(overlayEl, msg.round, { isGhost: Boolean(me?.eliminated) });
      runBeatPips(msg.briefingMs || 1950);

      if (msg.round.game.isBoss) {
        soundEngine.playBossAlert();
      } else if (msg.round.fever) {
        soundEngine.playFever();
      } else if (msg.round.gearChanged) {
        soundEngine.playSpeedUp();
      } else {
        soundEngine.playBriefingJingle();
      }
      soundEngine.startGroove(msg.round.speedMultiplier || 1.0, msg.round.gear || 1);
      break;
    }

    case 'round_start': {
      clearBriefingTimers();
      const round = state.activeRound;
      if (!round || !microgameHost || !state.room) break;
      const overlayEl = document.getElementById('stage-overlay');
      const clearSlot = document.getElementById('early-clear-slot');
      if (clearSlot) clearSlot.innerHTML = '';

      const me = state.room.players.find((p) => p.id === state.myPlayerId);
      if (me?.eliminated) {
        // Eliminated survival spectator watches transit cab + sends hype stickers!
        if (overlayEl) {
          overlayEl.style.display = 'flex';
          overlayEl.innerHTML = `
            <div class="verb-banner anim-pop" style="max-width:340px;">
              <div class="verb-kicker">BACKSEAT SPECTATOR 👻</div>
              <div class="verb-text" style="font-size:1.45rem;">CHEER THE SURVIVORS!</div>
              <div class="emote-bar" style="margin-top:10px; justify-content:center;">
                ${['🔥 GO!', '😱 WATCH OUT!', '🚕 HONK!', '💨 FASTER!'].map(
                  (txt) => `<button type="button" class="emote-chip" data-ghost-emote="${txt}">${txt}</button>`
                ).join('')}
              </div>
            </div>
          `;
          overlayEl.querySelectorAll('[data-ghost-emote]').forEach((b) => {
            b.addEventListener('click', () => actions.onSendEmote(b.dataset.ghostEmote));
          });
        }
        break;
      }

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
          if (clearSlot && state.room.players.length > 1) {
            clearSlot.innerHTML = `<div class="early-clear-pill ${success ? '' : 'lost'}">${
              success ? '✓ CLEAR! WAITING FOR CREW...' : '✕ MISSED! WAITING FOR CREW...'
            }</div>`;
          }
        },
      });
      break;
    }

    case 'coop_update': {
      if (!state.room?.match) break;
      state.room.match.coopProgress = msg.coopProgress;
      state.room.match.coopGoal = msg.coopGoal;
      updateGameHud(state.room, state.activeRound);
      if (msg.playerId !== state.myPlayerId && msg.playerName) {
        spawnCoopSpark(msg.playerName, msg.delta);
      }
      break;
    }

    case 'coop_cleared': {
      soundEngine.playWin();
      const clearSlot = document.getElementById('early-clear-slot');
      if (clearSlot) {
        clearSlot.innerHTML = `<div class="early-clear-pill">★ CREW GAUGE 100% CLEAR!! ★</div>`;
      }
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
      clearBriefingTimers();
      state.room = msg.room;
      const clearSlot = document.getElementById('early-clear-slot');
      if (clearSlot) clearSlot.innerHTML = '';

      const me = msg.room.players.find((p) => p.id === state.myPlayerId);
      const passed = msg.summary.mode === 'coop' ? msg.summary.crewPassed : me?.roundStatus === 'won';

      microgameHost?.startTransitScene({
        speed: state.activeRound?.speedMultiplier || 1,
        mood: passed ? 'pass' : 'fail',
        gear: state.activeRound?.gear || 1,
        stopIndex: msg.summary.roundIndex || 0,
        totalStops: msg.summary.totalRounds || 10,
        fare: me?.score || 0,
      });

      updateGameHud(msg.room, state.activeRound);
      const overlayEl = document.getElementById('stage-overlay');
      if (overlayEl) {
        renderIntermissionOverlay(overlayEl, msg.summary, msg.room, state.myPlayerId, actions.onSendEmote);
      }
      if (msg.summary.perfectCab) {
        soundEngine.playPerfectCab();
      } else if (msg.summary.mode === 'coop') {
        if (msg.summary.crewPassed) soundEngine.playWin();
        else soundEngine.playFail();
      }
      break;
    }

    case 'match_podium': {
      cleanupGameHost();
      soundEngine.setTempo(1.0, 1);
      const victory = msg.podium.mode === 'coop' ? msg.podium.coopVictory : true;
      soundEngine.playPodiumFanfare(victory);

      const me = msg.room.players.find((p) => p.id === state.myPlayerId);
      if (me) recordCareerFare(me.score);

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

startBackgroundCanvas();
renderCurrentView();
socketClient.connect();

const directPractice = new URLSearchParams(window.location.search).get('practice');
if (directPractice) {
  setTimeout(() => launchPracticeGame(directPractice), 120);
}
