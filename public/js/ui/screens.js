import { CHARACTERS, renderAvatarSVG, getCharacter } from '../art/characters.js';
import { SWATCH_LIST } from '../art/palette.js';
import { MICROGAMES } from '../games/registry.js';
import { drawQRCode } from './qrCode.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderTitleScreen(root, state, actions) {
  const prefillCode = state.prefillCode || '';
  const savedName = state.savedName || '';
  const savedAvatar = state.savedAvatar || CHARACTERS[0].id;

  root.innerHTML = `
    <div class="screen-scroll">
      <div class="container">
        <div class="title-grid">
          <!-- Hero Odd-Taxi Showcase Card -->
          <section class="panel hero-card anim-pop">
            <div class="hero-kicker">TOKYO 02:14 AM • UP TO 8 PLAYERS</div>
            <h1 class="hero-title">MIDNIGHT<br/><span class="accent">FARE</span></h1>
            <p class="hero-sub">
              Hop in a late-night Tokyo cab with up to 8 friends on phones, tablets, or laptops.
              Blast through 5-second micro-games in <strong>VS Fare Frenzy</strong> or survive until dawn in <strong>Co-op Night Shift</strong>.
            </p>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <button type="button" class="btn btn-dark btn-sm" id="btn-open-practice">Practice Lab (10 Games)</button>
              <button type="button" class="btn btn-dark btn-sm" id="btn-open-cast">Cast &amp; Art System</button>
            </div>
            <div class="hero-cast-row" aria-label="Playable characters">
              ${CHARACTERS.map(
                (c) => `
                <div class="hero-cast-badge" title="${esc(c.name)} — ${esc(c.role)}">
                  ${renderAvatarSVG(c.id, 'idle')}
                </div>
              `
              ).join('')}
            </div>
          </section>

          <!-- Action Card: Host / Join / Solo -->
          <section class="panel anim-pop" style="display:flex; flex-direction:column; gap:14px;">
            <div class="field">
              <label class="field-label" for="input-name">Passenger Name</label>
              <input id="input-name" class="input" type="text" maxlength="14" placeholder="Enter your handle..." value="${esc(savedName)}" />
            </div>

            <div class="field">
              <span class="field-label">Pick Your Passenger</span>
              <div class="avatar-picker-grid" id="title-avatar-grid">
                ${CHARACTERS.map(
                  (c) => `
                  <button type="button" class="avatar-option ${c.id === savedAvatar ? 'selected' : ''}" data-avatar="${c.id}">
                    ${renderAvatarSVG(c.id, c.id === savedAvatar ? 'happy' : 'idle')}
                    <span>${esc(c.name)}</span>
                  </button>
                `
                ).join('')}
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-top:4px;">
              <button type="button" class="btn btn-primary anim-cta" id="btn-host-room">Host Cab</button>
              <button type="button" class="btn btn-mint" id="btn-solo-bots">Solo + Bots</button>
            </div>

            <div style="border-top:2px dashed rgba(141,167,201,0.28); padding-top:12px; display:flex; flex-direction:column; gap:8px;">
              <label class="field-label" for="input-room-code">Have a Room Code?</label>
              <div style="display:flex; gap:8px;">
                <input id="input-room-code" class="input input-code" type="text" maxlength="4" placeholder="TAXI" value="${esc(prefillCode)}" autocomplete="off" />
                <button type="button" class="btn btn-cream" id="btn-join-room" style="flex-shrink:0;">Hop In</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  `;

  let selectedAvatar = savedAvatar;
  const nameInput = root.querySelector('#input-name');
  const codeInput = root.querySelector('#input-room-code');

  root.querySelectorAll('#title-avatar-grid .avatar-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedAvatar = btn.dataset.avatar;
      actions.onPickSavedAvatar(selectedAvatar);
      root.querySelectorAll('#title-avatar-grid .avatar-option').forEach((b) => {
        const isSel = b.dataset.avatar === selectedAvatar;
        b.classList.toggle('selected', isSel);
        const charId = b.dataset.avatar;
        b.innerHTML = `${renderAvatarSVG(charId, isSel ? 'happy' : 'idle')}<span>${esc(getCharacter(charId).name)}</span>`;
      });
    });
  });

  codeInput.addEventListener('input', () => {
    codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  });

  root.querySelector('#btn-host-room').addEventListener('click', () => {
    actions.onCreateRoom({ name: nameInput.value.trim(), avatar: selectedAvatar, fillBots: 0 });
  });

  root.querySelector('#btn-solo-bots').addEventListener('click', () => {
    actions.onCreateRoom({ name: nameInput.value.trim(), avatar: selectedAvatar, fillBots: 3 });
  });

  const doJoin = () => {
    const code = codeInput.value.trim().toUpperCase();
    if (code.length < 4) {
      actions.onToast('Enter a 4-character room code!', true);
      codeInput.focus();
      return;
    }
    actions.onJoinRoom({ code, name: nameInput.value.trim(), avatar: selectedAvatar });
  };

  root.querySelector('#btn-join-room').addEventListener('click', doJoin);
  codeInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') doJoin();
  });

  root.querySelector('#btn-open-cast').addEventListener('click', actions.onOpenCast);
  root.querySelector('#btn-open-practice').addEventListener('click', actions.onOpenPractice);

  if (prefillCode) {
    nameInput.focus();
  }
}

export function renderLobbyScreen(root, state, actions) {
  const { room, myPlayerId, emotes } = state;
  const me = room.players.find((p) => p.id === myPlayerId);
  const isHost = room.hostId === myPlayerId;
  const inviteUrl = `${window.location.origin}/?room=${room.code}`;
  const humanTakenAvatars = new Set(
    room.players.filter((p) => p.id !== myPlayerId && !p.isBot).map((p) => p.avatar)
  );

  const slots = [];
  for (let i = 0; i < 8; i++) {
    const p = room.players[i];
    if (p) {
      const isMe = p.id === myPlayerId;
      const emoteText = emotes.get(p.id);
      slots.push(`
        <div class="seat-card ${isMe ? 'is-me' : ''}">
          ${emoteText ? `<div class="seat-emote-pop">${esc(emoteText)}</div>` : ''}
          ${isHost && p.isBot ? `<button type="button" class="seat-remove-bot" data-remove-bot="${p.id}" title="Remove bot">×</button>` : ''}
          <div class="seat-avatar">${renderAvatarSVG(p.avatar, p.expression || 'idle')}</div>
          <div class="seat-name">${esc(p.name)}</div>
          <div class="seat-tags">
            ${p.isHost ? `<span class="tag tag-host">HOST</span>` : ''}
            ${isMe ? `<span class="tag tag-you">YOU</span>` : ''}
            ${p.isBot ? `<span class="tag tag-bot">BOT</span>` : ''}
            ${!p.isBot && !p.connected ? `<span class="tag tag-off">BRB</span>` : ''}
          </div>
        </div>
      `);
    } else {
      slots.push(`<div class="seat-card is-empty">SEAT ${i + 1}<br/>OPEN</div>`);
    }
  }

  root.innerHTML = `
    <div class="screen-scroll">
      <div class="container">
        <div class="lobby-grid">
          <!-- Left: Room Code, QR Share, 8-Seat Manifest -->
          <section class="panel" style="display:flex; flex-direction:column; gap:14px;">
            <div class="meter-box">
              <div>
                <div class="meter-label">CAB ROOM CODE</div>
                <div class="meter-digits">${esc(room.code)}</div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end;">
                <button type="button" class="btn btn-primary btn-sm" id="btn-share-link">Share / Copy Link</button>
                <button type="button" class="btn btn-dark btn-sm" id="btn-leave-room">Leave</button>
              </div>
            </div>

            <div class="qr-wrap">
              <canvas id="lobby-qr" class="qr-canvas" width="92" height="92" aria-label="Room invite QR code"></canvas>
              <div style="min-width:0; flex:1;">
                <div style="font-family:var(--font-display); font-weight:800; font-size:0.98rem;">SCAN TO JOIN ON PHONE</div>
                <div style="font-size:0.8rem; opacity:0.8; margin:3px 0 6px;">Up to 8 players on phones, tablets, or laptops — no login needed.</div>
                <div style="font-family:var(--font-mono); font-size:0.7rem; word-break:break-all; background:rgba(18,21,28,0.08); padding:4px 7px; border-radius:6px;">${esc(inviteUrl)}</div>
              </div>
            </div>

            <div>
              <div class="panel-title">
                <span>PASSENGER MANIFEST (${room.players.length}/8)</span>
                ${isHost && room.players.length < 8
                  ? `<button type="button" class="btn btn-dark btn-sm" id="btn-add-bot">+ Add Bot</button>`
                  : ''}
              </div>
              <div class="roster-grid">${slots.join('')}</div>
            </div>

            <div class="emote-bar">
              <span class="field-label" style="align-self:center; margin-right:4px;">HONK:</span>
              ${['Ready!', 'Let’s roll!', 'Co-op?', 'VS me!', 'Nice ride'].map(
                (txt) => `<button type="button" class="emote-chip" data-emote="${esc(txt)}">${esc(txt)}</button>`
              ).join('')}
            </div>
          </section>

          <!-- Right: Mode Controls + My Character Picker -->
          <section class="panel" style="display:flex; flex-direction:column; gap:14px;">
            <div class="panel-title"><span>RIDE SETTINGS</span>${!isHost ? `<span class="tag tag-host">HOST CONTROLS</span>` : ''}</div>

            <div class="field">
              <span class="field-label">Game Mode</span>
              <div class="seg-control">
                <button type="button" class="seg-btn ${room.settings.mode === 'vs' ? 'active' : ''}" data-mode="vs" ${!isHost ? 'disabled' : ''}>
                  VS: FARE FRENZY
                  <small>Highest ¥ fare wins</small>
                </button>
                <button type="button" class="seg-btn ${room.settings.mode === 'coop' ? 'active-mint' : ''}" data-mode="coop" ${!isHost ? 'disabled' : ''}>
                  CO-OP: NIGHT SHIFT
                  <small>4 shared hearts to dawn</small>
                </button>
              </div>
            </div>

            <div class="field">
              <span class="field-label">Shift Length</span>
              <div class="seg-control seg-control-3">
                <button type="button" class="seg-btn ${room.settings.length === 'quick' ? 'active' : ''}" data-length="quick" ${!isHost ? 'disabled' : ''}>
                  Short<small>6 stops</small>
                </button>
                <button type="button" class="seg-btn ${room.settings.length === 'standard' ? 'active' : ''}" data-length="standard" ${!isHost ? 'disabled' : ''}>
                  Standard<small>9 stops</small>
                </button>
                <button type="button" class="seg-btn ${room.settings.length === 'marathon' ? 'active' : ''}" data-length="marathon" ${!isHost ? 'disabled' : ''}>
                  Dawn<small>12 stops</small>
                </button>
              </div>
            </div>

            <div class="field">
              <span class="field-label">Your Character</span>
              <div class="avatar-picker-grid">
                ${CHARACTERS.map((c) => {
                  const isMine = me?.avatar === c.id;
                  const taken = humanTakenAvatars.has(c.id);
                  return `
                    <button type="button" class="avatar-option ${isMine ? 'selected' : ''} ${taken ? 'taken' : ''}" data-pick-avatar="${c.id}" ${taken ? 'disabled' : ''}>
                      ${renderAvatarSVG(c.id, isMine ? 'happy' : 'idle')}
                      <span>${esc(c.name)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            ${isHost
              ? `<button type="button" class="btn btn-primary btn-block anim-cta" id="btn-start-match">
                  Start ${room.settings.mode === 'coop' ? 'Co-op Night Shift' : 'VS Fare Frenzy'} →
                 </button>`
              : `<div class="panel-cream" style="padding:12px; text-align:center; font-weight:800; font-size:0.9rem;">
                  Waiting for host to flip the taxi meter...
                 </div>`
            }
          </section>
        </div>
      </div>
    </div>
  `;

  const qrCanvas = root.querySelector('#lobby-qr');
  if (qrCanvas) {
    drawQRCode(qrCanvas, inviteUrl);
  }

  root.querySelector('#btn-share-link')?.addEventListener('click', () => {
    actions.onShareInvite(room.code, inviteUrl);
  });
  root.querySelector('#btn-leave-room')?.addEventListener('click', actions.onLeaveRoom);
  root.querySelector('#btn-add-bot')?.addEventListener('click', actions.onAddBot);
  root.querySelectorAll('[data-remove-bot]').forEach((b) => {
    b.addEventListener('click', () => actions.onRemoveBot(b.dataset.removeBot));
  });
  root.querySelectorAll('[data-mode]').forEach((b) => {
    b.addEventListener('click', () => actions.onUpdateSettings({ mode: b.dataset.mode }));
  });
  root.querySelectorAll('[data-length]').forEach((b) => {
    b.addEventListener('click', () => actions.onUpdateSettings({ length: b.dataset.length }));
  });
  root.querySelectorAll('[data-pick-avatar]').forEach((b) => {
    b.addEventListener('click', () => actions.onUpdateAvatar(b.dataset.pickAvatar));
  });
  root.querySelectorAll('[data-emote]').forEach((b) => {
    b.addEventListener('click', () => actions.onSendEmote(b.dataset.emote));
  });
  root.querySelector('#btn-start-match')?.addEventListener('click', actions.onStartMatch);
}

export function renderCastArtScreen(root, actions) {
  let activeExpr = 'idle';

  const draw = () => {
    root.innerHTML = `
      <div class="screen-scroll">
        <div class="container">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <div>
              <h2 style="margin:0; font-family:var(--font-display); font-size:1.6rem;">CAST &amp; ART SYSTEM</h2>
              <div style="color:var(--text-muted); font-size:0.86rem;">Odd Taxi–inspired midnight neo-noir cel-shading &amp; expressive character system</div>
            </div>
            <button type="button" class="btn btn-cream btn-sm" id="btn-back-home">← Back</button>
          </div>

          <section class="panel" style="display:flex; flex-direction:column; gap:12px;">
            <div class="panel-title">
              <span>LIVE EXPRESSION TESTER</span>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${['idle', 'happy', 'shocked', 'cool'].map(
                  (ex) => `<button type="button" class="btn btn-sm ${activeExpr === ex ? 'btn-primary' : 'btn-dark'}" data-expr="${ex}">${ex.toUpperCase()}</button>`
                ).join('')}
              </div>
            </div>
            <div class="cast-grid">
              ${CHARACTERS.map(
                (c) => `
                <div class="seat-card" style="align-items:stretch; text-align:left; padding:12px;">
                  <div style="display:flex; gap:10px; align-items:center;">
                    <div class="seat-avatar" style="width:68px; height:68px; flex-shrink:0;">
                      ${renderAvatarSVG(c.id, activeExpr)}
                    </div>
                    <div>
                      <div style="font-family:var(--font-display); font-size:1.05rem;">${esc(c.name)}</div>
                      <div style="font-family:var(--font-mono); font-size:0.7rem; color:var(--cab-yellow);">${esc(c.species)} • ${esc(c.role)}</div>
                    </div>
                  </div>
                  <div style="font-size:0.8rem; color:var(--text-muted); margin-top:6px; line-height:1.35;">${esc(c.tagline)}</div>
                </div>
              `
              ).join('')}
            </div>
          </section>

          <section class="panel">
            <div class="panel-title"><span>TOKYO MIDNIGHT PALETTE TOKENS</span></div>
            <div class="swatch-row">
              ${SWATCH_LIST.map(
                (s) => `
                <div class="swatch">
                  <span class="swatch-chip" style="background:${s.hex};"></span>
                  <span><strong>${esc(s.name)}</strong> ${s.hex}</span>
                </div>
              `
              ).join('')}
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('#btn-back-home').addEventListener('click', actions.onBackHome);
    root.querySelectorAll('[data-expr]').forEach((b) => {
      b.addEventListener('click', () => {
        activeExpr = b.dataset.expr;
        draw();
      });
    });
  };

  draw();
}

export function renderPracticeLabScreen(root, actions) {
  root.innerHTML = `
    <div class="screen-scroll">
      <div class="container">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <div>
            <h2 style="margin:0; font-family:var(--font-display); font-size:1.6rem;">PRACTICE LAB</h2>
            <div style="color:var(--text-muted); font-size:0.86rem;">Jump straight into any micro-game to warm up or playtest new modules</div>
          </div>
          <button type="button" class="btn btn-cream btn-sm" id="btn-back-home">← Back</button>
        </div>

        <div class="practice-grid">
          ${MICROGAMES.map(
            (g, i) => `
            <div class="panel" style="padding:14px; display:flex; flex-direction:column; gap:8px; justify-content:space-between;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                  <span class="tag ${g.isBoss ? 'tag-off' : 'tag-host'}">${g.isBoss ? 'BOSS FINALE' : `#${String(i + 1).padStart(2, '0')} ${g.controlTag}`}</span>
                  <span style="font-family:var(--font-mono); font-size:0.68rem; color:var(--mint);">${g.coopStyle === 'shared-gauge' ? 'CO-OP GAUGE' : 'QUOTA'}</span>
                </div>
                <div style="font-family:var(--font-display); font-size:1.1rem;">${esc(g.title)}</div>
                <div style="font-size:0.8rem; color:var(--cab-yellow); font-weight:800; margin-top:2px;">${esc(g.verb)}</div>
                <div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">${esc(g.hint)}</div>
              </div>
              <button type="button" class="btn btn-primary btn-sm btn-block" data-play-game="${g.id}">Play Now</button>
            </div>
          `
          ).join('')}
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-back-home').addEventListener('click', actions.onBackHome);
  root.querySelectorAll('[data-play-game]').forEach((b) => {
    b.addEventListener('click', () => actions.onLaunchPractice(b.dataset.playGame));
  });
}

export function renderGameShell(root, { isPractice = false } = {}) {
  root.innerHTML = `
    <div class="game-shell">
      <div class="hud-bar" id="hud-bar">
        <div class="hud-group">
          <span class="hud-pill" id="hud-stop">STOP 1/9</span>
          <span class="hud-pill hud-pill-gear" id="hud-gear">GEAR 1</span>
          <span class="hud-pill" id="hud-district" style="display:none;">SHINJUKU</span>
        </div>
        <div class="hud-group">
          <div class="hearts-row" id="hud-hearts" style="display:none;"></div>
          <span class="hud-pill" id="hud-score">¥0</span>
          ${isPractice ? `<button type="button" class="btn btn-dark btn-sm" id="btn-exit-practice">Exit</button>` : ''}
        </div>
      </div>

      <div class="coop-bar-wrap" id="coop-bar-wrap" style="display:none;">
        <span class="coop-bar-label" id="coop-bar-label">CREW GAUGE 0%</span>
        <div class="coop-bar-track"><div class="coop-bar-fill" id="coop-bar-fill"></div></div>
      </div>

      <div class="timer-track">
        <div class="timer-fill" id="timer-fill"></div>
      </div>

      <div class="game-stage-wrap">
        <canvas id="game-canvas" class="game-canvas"></canvas>
        <div id="stage-overlay" class="stage-overlay" style="display:none;"></div>
      </div>

      <div class="players-strip" id="players-strip"></div>
    </div>
  `;
}

export function updatePlayersStrip(stripEl, players, myPlayerId) {
  if (!stripEl) return;
  stripEl.innerHTML = players
    .map(
      (p) => `
      <div class="mini-rider ${p.roundStatus || ''} ${p.id === myPlayerId ? 'me' : ''}">
        <div class="mini-rider-avatar">${renderAvatarSVG(p.avatar, p.expression || 'idle')}</div>
        <div class="mini-rider-info">
          <span class="mini-rider-name">${esc(p.name)}</span>
          <span class="mini-rider-fare">¥${p.score.toLocaleString()}</span>
        </div>
      </div>
    `
    )
    .join('');
}

export function renderBriefingOverlay(overlayEl, round) {
  overlayEl.style.display = 'flex';
  overlayEl.classList.remove('transparent');
  overlayEl.innerHTML = `
    ${round.gearChanged ? `<div class="speedup-ribbon anim-stamp">⚡ SPEED UP! ${esc(round.gearLabel)} ⚡</div>` : ''}
    ${round.game.isBoss ? `<div class="speedup-ribbon anim-stamp" style="background:var(--meter-red); color:var(--cream);">★ BOSS FINAL FARE (2×) ★</div>` : ''}
    <div class="verb-banner ${round.game.isBoss ? 'boss' : ''} anim-verb">
      <div class="verb-kicker">${esc(round.district)} • ${esc(round.game.controlTag)}</div>
      <div class="verb-text">${esc(round.game.verb)}</div>
      <div class="verb-hint">${esc(round.game.hint)}</div>
    </div>
    ${round.quip ? `<div class="speech-bubble anim-pop" style="margin-top:14px;">“${esc(round.quip)}”</div>` : ''}
  `;
}

export function renderIntermissionOverlay(overlayEl, summary, room, myPlayerId) {
  const me = room.players.find((p) => p.id === myPlayerId);
  const iWon = summary.mode === 'coop' ? summary.crewPassed : me?.roundStatus === 'won';
  const stampText =
    summary.mode === 'coop'
      ? summary.crewPassed
        ? 'CREW CLEAR!'
        : 'HEART LOST!'
      : iWon
        ? `CLEAR! +¥${me?.lastDelta || 0}`
        : 'MISSED!';

  const subLine =
    summary.mode === 'coop'
      ? summary.coopGoal > 0
        ? `Crew Gauge: ${Math.min(100, Math.round((summary.coopProgress / summary.coopGoal) * 100))}% • ${summary.hearts}/${summary.maxHearts} Hearts`
        : `${summary.passedCount}/${summary.totalPlayers} Passed (Need ${summary.coopQuota}) • ${summary.hearts}/${summary.maxHearts} Hearts`
      : `${summary.passedCount}/${summary.totalPlayers} passengers cleared ${summary.gameTitle}`;

  overlayEl.style.display = 'flex';
  overlayEl.classList.remove('transparent');
  overlayEl.innerHTML = `
    <div class="stamp-badge ${iWon ? 'stamp-pass' : 'stamp-fail'} anim-stamp">${esc(stampText)}</div>
    <div style="margin-top:10px; font-family:var(--font-mono); font-size:0.82rem; color:var(--cab-yellow); font-weight:800;">
      ${esc(subLine)}
    </div>
    ${summary.speaker
      ? `
      <div style="display:flex; align-items:center; gap:12px; margin-top:16px; max-width:420px;">
        <div class="seat-avatar anim-cab" style="width:66px; height:66px; flex-shrink:0;">
          ${renderAvatarSVG(summary.speaker.avatar, summary.speaker.expression || 'idle')}
        </div>
        <div class="speech-bubble anim-pop" style="text-align:left;">
          <div style="font-family:var(--font-mono); font-size:0.68rem; opacity:0.65; margin-bottom:2px;">${esc(summary.speaker.name)}</div>
          “${esc(summary.quip)}”
        </div>
      </div>`
      : ''
    }
  `;
}

export function renderPodiumScreen(root, state, actions) {
  const { podium, room, myPlayerId } = state;
  const isHost = room.hostId === myPlayerId;

  const headerTitle =
    podium.mode === 'coop'
      ? podium.coopVictory
        ? `DAWN BREAKS! GRADE ${podium.coopGrade}`
        : 'OUT OF GAS IN SHINJUKU!'
      : `${podium.ranked[0]?.name || 'DRIVER'} TAKES THE FARE!`;

  const headerSub =
    podium.mode === 'coop'
      ? `${podium.crewClears}/${podium.totalRounds} stops cleared • ${podium.heartsLeft}/${podium.maxHearts} Cab Hearts remaining`
      : `Final Fare Standings across ${podium.totalRounds} midnight stops`;

  root.innerHTML = `
    <div class="screen-scroll">
      <div class="container container-narrow">
        <section class="panel hero-card anim-pop" style="text-align:center;">
          <div class="hero-kicker">${podium.mode === 'coop' ? 'NIGHT SHIFT COMPLETE' : 'FARE FRENZY FINAL'}</div>
          <h2 class="hero-title" style="font-size:clamp(1.6rem, 5vw, 2.3rem);">${esc(headerTitle)}</h2>
          <p class="hero-sub" style="margin:8px auto 0;">${esc(headerSub)}</p>
        </section>

        <section class="panel" style="display:flex; flex-direction:column; gap:8px;">
          <div class="panel-title"><span>FINAL PASSENGER MANIFEST</span></div>
          ${podium.ranked
            .map(
              (r) => `
            <div class="podium-row rank-${r.rank}">
              <div class="rank-medal">#${r.rank}</div>
              <div class="seat-avatar" style="width:48px; height:48px; flex-shrink:0;">
                ${renderAvatarSVG(r.avatar, r.expression || 'idle')}
              </div>
              <div style="flex:1; min-width:0;">
                <div style="font-weight:800; font-size:0.95rem;">
                  ${esc(r.name)} ${r.id === myPlayerId ? '<span class="tag tag-you">YOU</span>' : ''} ${r.isBot ? '<span class="tag tag-bot">BOT</span>' : ''}
                </div>
                <div style="font-family:var(--font-mono); font-size:0.72rem; color:var(--text-muted);">
                  ${r.wins} clears • ${r.bestStreak}x best streak
                </div>
              </div>
              <div style="font-family:var(--font-mono); font-weight:800; font-size:1rem; color:var(--cab-yellow);">
                ¥${r.score.toLocaleString()}
              </div>
            </div>
          `
            )
            .join('')}
        </section>

        ${podium.awards.length > 0
          ? `
          <section class="panel">
            <div class="panel-title"><span>MIDNIGHT SUPERLATIVES</span></div>
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap:10px;">
              ${podium.awards
                .map(
                  (a) => `
                <div class="seat-card" style="padding:10px;">
                  <div style="font-family:var(--font-mono); font-size:0.68rem; color:var(--cab-yellow); font-weight:800; text-transform:uppercase;">★ ${esc(a.title)}</div>
                  <div style="font-weight:800; font-size:0.92rem;">${esc(a.playerName)}</div>
                  <div style="font-size:0.74rem; color:var(--mint); font-family:var(--font-mono);">${esc(a.detail)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </section>`
          : ''
        }

        <div style="display:grid; grid-template-columns: ${isHost ? '1fr 1fr' : '1fr'}; gap:10px;">
          ${isHost
            ? `<button type="button" class="btn btn-primary anim-cta" id="btn-play-again">Run It Back</button>
               <button type="button" class="btn btn-dark" id="btn-back-lobby">Back to Lobby</button>`
            : `<button type="button" class="btn btn-dark" id="btn-leave-podium">Leave Cab</button>`
          }
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-play-again')?.addEventListener('click', actions.onPlayAgain);
  root.querySelector('#btn-back-lobby')?.addEventListener('click', actions.onBackLobby);
  root.querySelector('#btn-leave-podium')?.addEventListener('click', actions.onLeaveRoom);
}
