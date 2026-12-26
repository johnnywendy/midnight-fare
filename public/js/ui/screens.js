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

const CONTROL_GLYPHS = {
  TAP: '👆 TAP!',
  MASH: '⚡ MASH FAST!',
  SWIPE: '✋ SWIPE!',
  DRAG: '🕹️ DRAG!',
  HOLD: '✊ HOLD & RELEASE!',
  RHYTHM: '🎵 TAP ON BEAT!',
  BOSS: '★ BOSS STAGE ★',
};

export function renderTitleScreen(root, state, actions) {
  const prefillCode = state.prefillCode || '';
  const savedName = state.savedName || '';
  const savedAvatar = state.savedAvatar || CHARACTERS[0].id;
  const stats = state.career || { bestFare: 0, matches: 0, totalStars: 0 };
  const initialChar = getCharacter(savedAvatar);

  root.innerHTML = `
    <div class="screen-scroll">
      <div class="container">
        <div class="title-grid">
          <section class="panel hero-card anim-pop">
            <div class="hero-kicker">TOKYO 02:14 AM • ${MICROGAMES.length} GAMES • UP TO 8 PLAYERS</div>
            <h1 class="hero-title">MIDNIGHT<br/><span class="accent">FARE</span></h1>
            <p class="hero-sub">
              Jump into a late-night Tokyo cab with up to 8 friends on phones, tablets, or laptops.
              Play <strong>VS Fare Frenzy</strong>, <strong>Co-op Night Shift</strong>, <strong>Survival</strong>, or <strong>Endless Rush</strong>!
            </p>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <button type="button" class="btn btn-dark btn-sm" id="btn-open-practice">Practice Lab (${MICROGAMES.length} Games)</button>
              <button type="button" class="btn btn-dark btn-sm" id="btn-open-cast">Cast &amp; Art System</button>
            </div>
            ${stats.bestFare > 0 || stats.totalStars > 0
              ? `<div class="career-strip">
                  <span>BEST FARE: ¥${stats.bestFare.toLocaleString()}</span>
                  <span>•</span>
                  <span>LAB STARS: ★ ${stats.totalStars}/${MICROGAMES.length * 3}</span>
                </div>`
              : ''
            }
            <div class="hero-cast-row" aria-label="Playable characters" id="hero-cast-row">
              ${CHARACTERS.map(
                (c) => `
                <button type="button" class="hero-cast-badge ${c.id === initialChar.id ? 'active' : ''}" data-hero-char="${c.id}" aria-label="${esc(c.name)} — ${esc(c.role)}" title="${esc(c.name)} — ${esc(c.role)}">
                  ${renderAvatarSVG(c.id, c.id === initialChar.id ? 'hyped' : 'idle')}
                </button>
              `
              ).join('')}
            </div>
            <div class="hero-banter" id="hero-banter">
              <span class="tag tag-host">${esc(initialChar.name)} • ${esc(initialChar.role)}</span>
              <span>“${esc(initialChar.tagline)}”</span>
            </div>
          </section>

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
                  <button type="button" class="avatar-option ${c.id === savedAvatar ? 'selected' : ''}" data-avatar="${c.id}" aria-label="Select ${esc(c.name)}">
                    ${renderAvatarSVG(c.id, c.id === savedAvatar ? 'hyped' : 'idle')}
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
  const banterEl = root.querySelector('#hero-banter');

  function syncAvatarSelection(charId) {
    selectedAvatar = charId;
    const char = getCharacter(charId);
    actions.onPickSavedAvatar(charId);
    root.querySelectorAll('#title-avatar-grid .avatar-option').forEach((b) => {
      const isSel = b.dataset.avatar === charId;
      b.classList.toggle('selected', isSel);
      b.innerHTML = `${renderAvatarSVG(b.dataset.avatar, isSel ? 'hyped' : 'idle')}<span>${esc(getCharacter(b.dataset.avatar).name)}</span>`;
    });
    root.querySelectorAll('[data-hero-char]').forEach((b) => {
      const active = b.dataset.heroChar === charId;
      b.classList.toggle('active', active);
      b.innerHTML = renderAvatarSVG(b.dataset.heroChar, active ? 'hyped' : 'idle');
    });
    if (banterEl) {
      banterEl.innerHTML = `<span class="tag tag-host">${esc(char.name)} • ${esc(char.role)}</span><span>“${esc(char.tagline)}”</span>`;
    }
  }

  root.querySelectorAll('#title-avatar-grid .avatar-option').forEach((btn) => {
    btn.addEventListener('click', () => syncAvatarSelection(btn.dataset.avatar));
  });

  root.querySelectorAll('[data-hero-char]').forEach((btn) => {
    btn.addEventListener('click', () => syncAvatarSelection(btn.dataset.heroChar));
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
  const mutator = room.settings.mutator || 'standard';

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
          <div class="seat-avatar">${renderAvatarSVG(p.avatar, emoteText ? 'hyped' : p.expression || 'idle')}</div>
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

  const startLabel =
    room.settings.mode === 'coop'
      ? 'Start Co-op Night Shift →'
      : room.settings.mode === 'survival'
        ? 'Start Survival Last Cab →'
        : room.settings.mode === 'endless'
          ? 'Start Endless Rush →'
          : 'Start VS Fare Frenzy →';

  root.innerHTML = `
    <div class="screen-scroll">
      <div class="container">
        <div class="lobby-grid">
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
                  ? `<div style="display:flex; gap:6px;">
                       <button type="button" class="btn btn-dark btn-sm" id="btn-add-bot">+ Bot</button>
                       <button type="button" class="btn btn-dark btn-sm" id="btn-fill-bots">Fill 8</button>
                     </div>`
                  : ''}
              </div>
              <div class="roster-grid">${slots.join('')}</div>
            </div>

            <div class="emote-bar">
              <span class="field-label" style="align-self:center; margin-right:4px;">HONK:</span>
              ${['🚕 HONK!', '🔥 Ready!', '🍜 Ramen time', '😱 Co-op?', '👑 VS me!'].map(
                (txt) => `<button type="button" class="emote-chip" data-emote="${esc(txt)}">${esc(txt)}</button>`
              ).join('')}
            </div>
          </section>

          <section class="panel" style="display:flex; flex-direction:column; gap:13px;">
            <div class="panel-title"><span>RIDE SETTINGS</span>${!isHost ? `<span class="tag tag-host">HOST CONTROLS</span>` : ''}</div>

            <div class="field">
              <span class="field-label">Party Mode</span>
              <div class="seg-control">
                <button type="button" class="seg-btn ${room.settings.mode === 'vs' ? 'active' : ''}" data-mode="vs" ${!isHost ? 'disabled' : ''}>
                  VS FRENZY
                  <small>Most ¥ wins</small>
                </button>
                <button type="button" class="seg-btn ${room.settings.mode === 'coop' ? 'active-mint' : ''}" data-mode="coop" ${!isHost ? 'disabled' : ''}>
                  CO-OP SHIFT
                  <small>4 team hearts</small>
                </button>
                <button type="button" class="seg-btn ${room.settings.mode === 'survival' ? 'active-red' : ''}" data-mode="survival" ${!isHost ? 'disabled' : ''}>
                  SURVIVAL
                  <small>3 lives KO</small>
                </button>
                <button type="button" class="seg-btn ${room.settings.mode === 'endless' ? 'active-purple' : ''}" data-mode="endless" ${!isHost ? 'disabled' : ''}>
                  ENDLESS RUSH
                  <small>Infinite gears!</small>
                </button>
              </div>
            </div>

            ${room.settings.mode !== 'endless'
              ? `<div class="field">
                  <span class="field-label">Shift Length</span>
                  <div class="seg-control seg-control-3">
                    <button type="button" class="seg-btn ${room.settings.length === 'quick' ? 'active' : ''}" data-length="quick" ${!isHost ? 'disabled' : ''}>
                      Short<small>7 stops</small>
                    </button>
                    <button type="button" class="seg-btn ${room.settings.length === 'standard' ? 'active' : ''}" data-length="standard" ${!isHost ? 'disabled' : ''}>
                      Standard<small>10 stops</small>
                    </button>
                    <button type="button" class="seg-btn ${room.settings.length === 'marathon' ? 'active' : ''}" data-length="marathon" ${!isHost ? 'disabled' : ''}>
                      Dawn<small>14 stops</small>
                    </button>
                  </div>
                </div>`
              : ''
            }

            <div class="field">
              <span class="field-label">Party Mutator</span>
              <div class="mutator-row">
                <button type="button" class="seg-btn ${mutator === 'standard' ? 'active' : ''}" data-mutator="standard" ${!isHost ? 'disabled' : ''}>
                  Classic<small>Balanced</small>
                </button>
                <button type="button" class="seg-btn ${mutator === 'fever' ? 'active' : ''}" data-mutator="fever" ${!isHost ? 'disabled' : ''}>
                  Fever Night<small>Every stop 2×/Heal</small>
                </button>
                <button type="button" class="seg-btn ${mutator === 'chaos' ? 'active-red' : ''}" data-mutator="chaos" ${!isHost ? 'disabled' : ''}>
                  Turbo Chaos<small>Start at Gear 2!</small>
                </button>
                <button type="button" class="seg-btn ${mutator === 'boss-rush' ? 'active-purple' : ''}" data-mutator="boss-rush" ${!isHost ? 'disabled' : ''}>
                  Boss Rush<small>Extra Boss stages</small>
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
                      ${renderAvatarSVG(c.id, isMine ? 'hyped' : 'idle')}
                      <span>${esc(c.name)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            ${isHost
              ? `<button type="button" class="btn btn-primary btn-block anim-cta" id="btn-start-match">${startLabel}</button>`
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
  root.querySelector('#btn-fill-bots')?.addEventListener('click', actions.onFillBots);
  root.querySelectorAll('[data-remove-bot]').forEach((b) => {
    b.addEventListener('click', () => actions.onRemoveBot(b.dataset.removeBot));
  });
  root.querySelectorAll('[data-mode]').forEach((b) => {
    b.addEventListener('click', () => actions.onUpdateSettings({ mode: b.dataset.mode }));
  });
  root.querySelectorAll('[data-length]').forEach((b) => {
    b.addEventListener('click', () => actions.onUpdateSettings({ length: b.dataset.length }));
  });
  root.querySelectorAll('[data-mutator]').forEach((b) => {
    b.addEventListener('click', () => actions.onUpdateSettings({ mutator: b.dataset.mutator }));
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
              <div style="color:var(--text-muted); font-size:0.86rem;">Odd Taxi–inspired midnight neo-noir cel-shading &amp; 5-expression character system</div>
            </div>
            <button type="button" class="btn btn-cream btn-sm" id="btn-back-home">← Back</button>
          </div>

          <section class="panel" style="display:flex; flex-direction:column; gap:12px;">
            <div class="panel-title">
              <span>LIVE EXPRESSION TESTER</span>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${['idle', 'happy', 'hyped', 'shocked', 'cool'].map(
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

export function renderPracticeLabScreen(root, state, actions) {
  let activeFilter = 'ALL';
  const mastery = state.mastery || {};
  const totalEarned = MICROGAMES.reduce((acc, g) => acc + (mastery[g.id] || 0), 0);

  const draw = () => {
    const filtered =
      activeFilter === 'ALL'
        ? MICROGAMES
        : MICROGAMES.filter((g) => g.controlTag === activeFilter);

    root.innerHTML = `
      <div class="screen-scroll">
        <div class="container">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <div>
              <h2 style="margin:0; font-family:var(--font-display); font-size:1.6rem;">PRACTICE LAB (${MICROGAMES.length} GAMES)</h2>
              <div style="color:var(--text-muted); font-size:0.86rem;">Clear Gear 1, 2 &amp; 3 to earn ★ ★ ★ Mastery Stars (${totalEarned}/${MICROGAMES.length * 3})</div>
            </div>
            <button type="button" class="btn btn-cream btn-sm" id="btn-back-home">← Back</button>
          </div>

          <div class="filter-bar">
            ${['ALL', 'TAP', 'SWIPE', 'DRAG', 'MASH', 'HOLD', 'RHYTHM', 'BOSS'].map(
              (f) => `<button type="button" class="btn btn-sm ${activeFilter === f ? 'btn-primary' : 'btn-dark'}" data-filter="${f}">${f}</button>`
            ).join('')}
          </div>

          <div class="practice-grid">
            ${filtered.map((g) => {
              const idx = MICROGAMES.indexOf(g);
              const stars = mastery[g.id] || 0;
              return `
              <div class="panel" style="padding:14px; display:flex; flex-direction:column; gap:8px; justify-content:space-between;">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                    <span class="tag ${g.isBoss ? 'tag-off' : 'tag-host'}">${g.isBoss ? 'BOSS FINALE' : `#${String(idx + 1).padStart(2, '0')} ${g.controlTag}`}</span>
                    <span class="mastery-stars" title="${stars}/3 Gear Stars">
                      ${[1, 2, 3].map((n) => `<span class="${n <= stars ? '' : 'dim'}">★</span>`).join('')}
                    </span>
                  </div>
                  <div style="font-family:var(--font-display); font-size:1.1rem;">${esc(g.title)}</div>
                  <div style="font-size:0.8rem; color:var(--cab-yellow); font-weight:800; margin-top:2px;">${esc(g.verb)}</div>
                  <div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">${esc(g.hint)}</div>
                </div>
                <button type="button" class="btn btn-primary btn-sm btn-block" data-play-game="${g.id}">Play Now</button>
              </div>
            `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-back-home').addEventListener('click', actions.onBackHome);
    root.querySelectorAll('[data-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        activeFilter = b.dataset.filter;
        draw();
      });
    });
    root.querySelectorAll('[data-play-game]').forEach((b) => {
      b.addEventListener('click', () => actions.onLaunchPractice(b.dataset.playGame));
    });
  };

  draw();
}

export function renderGameShell(root, { isPractice = false } = {}) {
  root.innerHTML = `
    <div class="game-shell">
      <div class="hud-bar" id="hud-bar">
        <div class="hud-group">
          <span class="hud-pill" id="hud-stop">STOP 1/10</span>
          <span class="hud-pill hud-pill-gear" id="hud-gear">GEAR 1</span>
          <span class="hud-pill" id="hud-district" style="display:none;">SHINJUKU</span>
        </div>
        <div class="hud-group">
          <div class="hearts-row" id="hud-hearts" style="display:none;"></div>
          <span class="hud-pill" id="hud-score">¥0</span>
          ${isPractice ? `<button type="button" class="btn btn-dark btn-sm" id="btn-exit-practice">Exit</button>` : ''}
        </div>
      </div>

      <div class="coop-bar-wrap" id="coop-bar-wrap" style="display:none; position:relative;">
        <span class="coop-bar-label" id="coop-bar-label">CREW GAUGE 0%</span>
        <div class="coop-bar-track"><div class="coop-bar-fill" id="coop-bar-fill"></div></div>
      </div>

      <div class="timer-track">
        <div class="timer-fill" id="timer-fill"></div>
      </div>

      <div class="game-stage-wrap">
        <canvas id="game-canvas" class="game-canvas"></canvas>
        <div id="early-clear-slot"></div>
        <div id="stage-overlay" class="stage-overlay" style="display:none;"></div>
        <div id="reaction-layer" class="reaction-layer"></div>
      </div>

      <div class="players-strip" id="players-strip"></div>
    </div>
  `;
}

export function updatePlayersStrip(stripEl, players, myPlayerId, mode = 'vs') {
  if (!stripEl) return;
  stripEl.innerHTML = players
    .map((p) => {
      const sub =
        mode === 'survival' || mode === 'endless'
          ? p.eliminated
            ? 'OUT 👻'
            : '❤️'.repeat(Math.max(0, p.hearts ?? 0))
          : `¥${p.score.toLocaleString()}`;
      return `
      <div class="mini-rider ${p.roundStatus || ''} ${p.eliminated ? 'ghost' : ''} ${p.id === myPlayerId ? 'me' : ''}">
        <div class="mini-rider-avatar">${renderAvatarSVG(p.avatar, p.expression || 'idle')}</div>
        <div class="mini-rider-info">
          <span class="mini-rider-name">${esc(p.name)}</span>
          <span class="mini-rider-fare">${sub}</span>
        </div>
      </div>
    `;
    })
    .join('');
}

export function renderBriefingOverlay(overlayEl, round, { isGhost = false } = {}) {
  const glyph = CONTROL_GLYPHS[round.game.controlTag] || `👆 ${round.game.controlTag}`;
  overlayEl.style.display = 'flex';
  overlayEl.classList.remove('transparent');
  overlayEl.innerHTML = `
    ${round.gearChanged ? `<div class="speedup-ribbon anim-stamp">⚡ SPEED UP! ${esc(round.gearLabel)} ⚡</div>` : ''}
    ${round.game.isBoss ? `<div class="speedup-ribbon anim-stamp" style="background:var(--meter-red); color:var(--cream);">★ BOSS FINAL FARE (2×) ★</div>` : ''}
    ${round.fever ? `<div class="fever-ribbon anim-stamp">✨ ${esc(round.fever.label)}: ${esc(round.fever.detail)}</div>` : ''}
    <div class="verb-banner ${round.game.isBoss ? 'boss' : ''} anim-manga">
      <div class="control-glyph-pill anim-glyph">${esc(glyph)}</div>
      <div class="verb-kicker">${esc(round.district)}</div>
      <div class="verb-text">${esc(round.game.verb)}</div>
      <div class="verb-hint">${isGhost ? '👻 Eliminated — cheer on the remaining riders!' : esc(round.game.hint)}</div>
      <div class="beat-pips" id="beat-pips">
        <span class="beat-pip lit"></span>
        <span class="beat-pip"></span>
        <span class="beat-pip"></span>
      </div>
    </div>
    ${round.quip ? `<div class="speech-bubble anim-pop" style="margin-top:12px;">“${esc(round.quip)}”</div>` : ''}
  `;
}

export function renderIntermissionOverlay(overlayEl, summary, room, myPlayerId, onSendEmote) {
  const me = room.players.find((p) => p.id === myPlayerId);
  const iWon = summary.mode === 'coop' ? summary.crewPassed : me?.roundStatus === 'won';
  const stampText =
    summary.mode === 'coop'
      ? summary.healedHeart
        ? 'CREW CLEAR! +1 ❤️'
        : summary.crewPassed
          ? 'CREW CLEAR!'
          : 'HEART LOST!'
      : me?.eliminated
        ? 'BACKSEAT GHOST 👻'
        : iWon
          ? `CLEAR! +¥${me?.lastDelta || 0}`
          : summary.mode === 'survival' || summary.mode === 'endless'
            ? 'MISS! -1 ❤️'
            : 'MISSED!';

  const subLine =
    summary.mode === 'coop'
      ? summary.coopGoal > 0
        ? `Crew Gauge: ${Math.min(100, Math.round((summary.coopProgress / summary.coopGoal) * 100))}% • ${summary.hearts}/${summary.maxHearts} Hearts`
        : `${summary.passedCount}/${summary.totalPlayers} Passed (Need ${summary.coopQuota}) • ${summary.hearts}/${summary.maxHearts} Hearts`
      : summary.newlyEliminated?.length > 0
        ? `Eliminated: ${summary.newlyEliminated.join(', ')}`
        : `${summary.passedCount}/${summary.totalPlayers} riders cleared ${summary.gameTitle}`;

  overlayEl.style.display = 'flex';
  overlayEl.classList.remove('transparent');
  overlayEl.innerHTML = `
    <div class="stamp-badge ${iWon ? 'stamp-pass' : 'stamp-fail'} anim-stamp">${esc(stampText)}</div>
    ${summary.dramaBadge
      ? `<div class="drama-pill ${esc(summary.dramaBadge.kind)} anim-pop">${esc(summary.dramaBadge.text)}</div>`
      : ''
    }
    <div style="margin-top:8px; font-family:var(--font-mono); font-size:0.8rem; color:var(--cab-yellow); font-weight:800;">
      ${esc(subLine)}
    </div>
    ${summary.speaker
      ? `
      <div style="display:flex; align-items:center; gap:12px; margin-top:12px; max-width:420px;">
        <div class="seat-avatar anim-cab" style="width:62px; height:62px; flex-shrink:0;">
          ${renderAvatarSVG(summary.speaker.avatar, summary.speaker.expression || 'idle')}
        </div>
        <div class="speech-bubble anim-pop" style="text-align:left;">
          <div style="font-family:var(--font-mono); font-size:0.68rem; opacity:0.65; margin-bottom:2px;">${esc(summary.speaker.name)}</div>
          “${esc(summary.quip)}”
        </div>
      </div>`
      : ''
    }
    <div class="emote-bar" style="margin-top:12px; justify-content:center;">
      ${['🔥 NICE!', '😱 CLOSE!', '💨 FAST!', '🚕 HONK!'].map(
        (txt) => `<button type="button" class="emote-chip" data-live-emote="${esc(txt)}">${esc(txt)}</button>`
      ).join('')}
    </div>
  `;

  overlayEl.querySelectorAll('[data-live-emote]').forEach((btn) => {
    btn.addEventListener('click', () => onSendEmote?.(btn.dataset.liveEmote));
  });
}

export function renderPodiumScreen(root, state, actions) {
  const { podium, room, myPlayerId } = state;
  const isHost = room.hostId === myPlayerId;
  const top = podium.ranked;

  const headerTitle =
    podium.mode === 'coop'
      ? podium.coopVictory
        ? `DAWN BREAKS! GRADE ${podium.coopGrade}`
        : 'OUT OF GAS IN SHINJUKU!'
      : podium.mode === 'survival'
        ? `${top[0]?.name || 'DRIVER'} SURVIVES THE NIGHT!`
        : podium.mode === 'endless'
          ? `REACHED STOP #${podium.totalRounds}!`
          : `${top[0]?.name || 'DRIVER'} TAKES THE FARE!`;

  const headerSub =
    podium.mode === 'coop'
      ? `${podium.crewClears}/${podium.totalRounds} stops cleared • ${podium.heartsLeft}/${podium.maxHearts} Cab Hearts remaining`
      : `Final standings across ${podium.totalRounds} midnight stops`;

  const podiumStageHtml =
    top.length >= 2
      ? `
      <div class="podium-stage">
        ${top[1]
          ? `<div class="podium-col">
               <div class="seat-avatar" style="width:58px; height:58px;">${renderAvatarSVG(top[1].avatar, 'happy')}</div>
               <div class="podium-pillar p2">
                 <strong style="font-size:0.85rem;">#2 ${esc(top[1].name)}</strong>
                 <span style="font-family:var(--font-mono); font-size:0.72rem;">¥${top[1].score.toLocaleString()}</span>
               </div>
             </div>`
          : '<div></div>'
        }
        <div class="podium-col">
          <div class="podium-crown">👑</div>
          <div class="seat-avatar anim-cab" style="width:70px; height:70px; border-color:var(--cab-yellow);">${renderAvatarSVG(top[0].avatar, 'hyped')}</div>
          <div class="podium-pillar p1">
            <strong style="font-size:0.95rem;">#1 ${esc(top[0].name)}</strong>
            <span style="font-family:var(--font-mono); font-size:0.78rem; font-weight:800;">¥${top[0].score.toLocaleString()}</span>
          </div>
        </div>
        ${top[2]
          ? `<div class="podium-col">
               <div class="seat-avatar" style="width:54px; height:54px;">${renderAvatarSVG(top[2].avatar, 'happy')}</div>
               <div class="podium-pillar p3">
                 <strong style="font-size:0.82rem;">#3 ${esc(top[2].name)}</strong>
                 <span style="font-family:var(--font-mono); font-size:0.7rem;">¥${top[2].score.toLocaleString()}</span>
               </div>
             </div>`
          : '<div></div>'
        }
      </div>`
      : '';

  root.innerHTML = `
    <div class="screen-scroll">
      <div class="container container-narrow">
        <section class="panel hero-card anim-pop" style="text-align:center;">
          <div class="hero-kicker">${
            podium.mode === 'coop'
              ? 'NIGHT SHIFT COMPLETE'
              : podium.mode === 'survival'
                ? 'LAST CAB STANDING'
                : podium.mode === 'endless'
                  ? 'ENDLESS RUSH COMPLETE'
                  : 'FARE FRENZY FINAL'
          }</div>
          <h2 class="hero-title" style="font-size:clamp(1.6rem, 5vw, 2.3rem);">${esc(headerTitle)}</h2>
          <p class="hero-sub" style="margin:8px auto 0;">${esc(headerSub)}</p>
          ${podiumStageHtml}
          <div style="margin-top:12px;">
            <button type="button" class="btn btn-cream btn-sm" id="btn-copy-recap">📋 Copy Party Scorecard</button>
          </div>
        </section>

        <section class="panel" style="display:flex; flex-direction:column; gap:8px;">
          <div class="panel-title"><span>FINAL PASSENGER MANIFEST</span></div>
          ${top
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
                  ${r.wins} clears • ${r.bestStreak}x streak${podium.mode === 'survival' || podium.mode === 'endless' ? (r.eliminated ? ' • KO' : ` • ${'❤️'.repeat(r.hearts)}`) : ''}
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
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap:10px;">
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

        ${isHost
          ? `
          <div class="panel" style="padding:12px;">
            <div class="field-label" style="margin-bottom:6px;">SWITCH MODE FOR REMATCH</div>
            <div class="seg-control">
              <button type="button" class="seg-btn ${room.settings.mode === 'vs' ? 'active' : ''}" data-podium-mode="vs">VS Frenzy</button>
              <button type="button" class="seg-btn ${room.settings.mode === 'coop' ? 'active-mint' : ''}" data-podium-mode="coop">Co-op Shift</button>
              <button type="button" class="seg-btn ${room.settings.mode === 'survival' ? 'active-red' : ''}" data-podium-mode="survival">Survival</button>
              <button type="button" class="seg-btn ${room.settings.mode === 'endless' ? 'active-purple' : ''}" data-podium-mode="endless">Endless Rush</button>
            </div>
          </div>`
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

  root.querySelector('#btn-copy-recap')?.addEventListener('click', () => {
    const medals = ['🥇', '🥈', '🥉'];
    const lines = [
      `🚕 MIDNIGHT FARE (${podium.mode.toUpperCase()} • ${podium.totalRounds} stops)`,
      ...top.slice(0, 4).map((r, i) => `${medals[i] || `#${i + 1}`} ${r.name} — ¥${r.score.toLocaleString()} (${r.wins} clears)`),
      `Play: ${window.location.origin}`,
    ];
    actions.onCopyText(lines.join('\n'), 'Party scorecard copied to clipboard!');
  });
  root.querySelectorAll('[data-podium-mode]').forEach((b) => {
    b.addEventListener('click', () => actions.onUpdateSettings({ mode: b.dataset.podiumMode }));
  });
  root.querySelector('#btn-play-again')?.addEventListener('click', actions.onPlayAgain);
  root.querySelector('#btn-back-lobby')?.addEventListener('click', actions.onBackLobby);
  root.querySelector('#btn-leave-podium')?.addEventListener('click', actions.onLeaveRoom);
}
