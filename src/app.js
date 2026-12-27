import {
  Game421,
  HIERARCHY_TABLE,
  formatCallout,
  evaluateRoll,
} from './engine.js';
import { sound } from './sound.js';

const STORAGE_PLAYERS_KEY = 'jeu421_players_v1';
const AVATARS = ['🍺', '🍷', '🥃', '🍹', '🍸', '🥂', '🍻', '🎲', '🦊', '🐻', '🦁', '🐙'];
const BOT_NAMES = ['Léo', 'Camille', 'Théo', 'Chloé', 'Max', 'Inès', 'Lucas', 'Nina'];

// Positions des points (grille 3x3 : indices 0..8) pour chaque face de dé 1..6
const PIP_MAP = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// État UI
let setupPlayers = loadSavedPlayers();
let game = null;
let isAnimatingRoll = false;
let botTimerId = null;
let toastTimerId = null;

// Références DOM
const el = {
  setupScreen: document.getElementById('setup-screen'),
  gameScreen: document.getElementById('game-screen'),
  playersSetupList: document.getElementById('players-setup-list'),
  btnAddPlayer: document.getElementById('btn-add-player'),
  btnStartGame: document.getElementById('btn-start-game'),
  btnRules: document.getElementById('btn-rules'),
  btnSound: document.getElementById('btn-sound'),
  btnSetup: document.getElementById('btn-setup'),

  playersStrip: document.getElementById('players-strip'),
  roundPill: document.getElementById('round-pill'),
  capPill: document.getElementById('cap-pill'),
  turnPlayerTitle: document.getElementById('turn-player-title'),
  turnSubtitle: document.getElementById('turn-subtitle'),
  rollDots: document.getElementById('roll-dots'),
  diceRow: document.getElementById('dice-row'),
  evalReadout: document.getElementById('eval-readout'),
  btnRoll: document.getElementById('btn-roll'),
  btnValidate: document.getElementById('btn-validate'),

  eventToast: document.getElementById('event-toast'),

  summaryModal: document.getElementById('summary-modal'),
  summaryTitle: document.getElementById('summary-title'),
  verdictBox: document.getElementById('verdict-box'),
  verdictAvatar: document.getElementById('verdict-avatar'),
  verdictPlayer: document.getElementById('verdict-player'),
  verdictPenalty: document.getElementById('verdict-penalty'),
  verdictReason: document.getElementById('verdict-reason'),
  summaryEntries: document.getElementById('summary-entries'),
  btnNextRound: document.getElementById('btn-next-round'),

  rulesModal: document.getElementById('rules-modal'),
  btnCloseRules: document.getElementById('btn-close-rules'),
  tabRules: document.getElementById('tab-rules'),
  tabHistory: document.getElementById('tab-history'),
  panelRules: document.getElementById('panel-rules'),
  panelHistory: document.getElementById('panel-history'),
  hierarchyTbody: document.getElementById('hierarchy-tbody'),
  historyList: document.getElementById('history-list'),
};

/* ==========================================================================
   Initialisation
   ========================================================================== */

function loadSavedPlayers() {
  try {
    const raw = localStorage.getItem(STORAGE_PLAYERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 2) {
        return parsed.slice(0, 8);
      }
    }
  } catch {
    // ignore
  }
  return [
    { name: 'Arnaud', isBot: false, avatar: '🍺' },
    { name: 'Léo', isBot: true, avatar: '🥃' },
    { name: 'Camille', isBot: true, avatar: '🍷' },
    { name: 'Théo', isBot: true, avatar: '🍹' },
  ];
}

function saveSetupPlayers() {
  try {
    localStorage.setItem(STORAGE_PLAYERS_KEY, JSON.stringify(setupPlayers));
  } catch {
    // ignore
  }
}

function renderHierarchyTable() {
  el.hierarchyTbody.innerHTML = HIERARCHY_TABLE.map(
    (row, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><span class="hand-badge cat-${row.category}">${row.name}</span></td>
        <td class="combo-mono">${row.combo}</td>
        <td>${row.penalty}</td>
      </tr>
    `
  ).join('');
}

function updateSoundButton() {
  const muted = sound.isMuted();
  el.btnSound.textContent = muted ? '🔇 Muet' : '🔊 Son';
}

/* ==========================================================================
   Écran de configuration (Setup)
   ========================================================================== */

function renderSetupList() {
  el.playersSetupList.innerHTML = '';

  setupPlayers.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'player-setup-row';

    const avatarBtn = document.createElement('button');
    avatarBtn.type = 'button';
    avatarBtn.className = 'avatar-pick';
    avatarBtn.textContent = p.avatar;
    avatarBtn.title = 'Changer d’icône';
    avatarBtn.addEventListener('click', () => {
      const nextIdx = (AVATARS.indexOf(p.avatar) + 1) % AVATARS.length;
      p.avatar = AVATARS[nextIdx];
      avatarBtn.textContent = p.avatar;
      saveSetupPlayers();
    });

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'player-name-input';
    nameInput.value = p.name;
    nameInput.maxLength = 18;
    nameInput.placeholder = `Joueur ${idx + 1}`;
    nameInput.addEventListener('input', (e) => {
      p.name = e.target.value;
      saveSetupPlayers();
    });

    const roleBtn = document.createElement('button');
    roleBtn.type = 'button';
    roleBtn.className = `role-toggle ${p.isBot ? 'is-bot' : ''}`;
    roleBtn.textContent = p.isBot ? '🤖 Bot' : '👤 Humain';
    roleBtn.addEventListener('click', () => {
      p.isBot = !p.isBot;
      saveSetupPlayers();
      renderSetupList();
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-player-btn';
    removeBtn.textContent = '✕';
    removeBtn.title = 'Retirer ce joueur';
    removeBtn.disabled = setupPlayers.length <= 2;
    removeBtn.addEventListener('click', () => {
      if (setupPlayers.length <= 2) return;
      setupPlayers.splice(idx, 1);
      saveSetupPlayers();
      renderSetupList();
    });

    row.append(avatarBtn, nameInput, roleBtn, removeBtn);
    el.playersSetupList.appendChild(row);
  });

  el.btnAddPlayer.disabled = setupPlayers.length >= 8;
}

function applyPreset(preset) {
  if (preset === 'solo') {
    setupPlayers = [
      { name: 'Moi', isBot: false, avatar: '🍺' },
      { name: 'Léo', isBot: true, avatar: '🥃' },
      { name: 'Camille', isBot: true, avatar: '🍷' },
      { name: 'Théo', isBot: true, avatar: '🍹' },
    ];
  } else if (preset === 'friends') {
    setupPlayers = [
      { name: 'Joueur 1', isBot: false, avatar: '🍺' },
      { name: 'Joueur 2', isBot: false, avatar: '🍷' },
      { name: 'Joueur 3', isBot: false, avatar: '🍹' },
    ];
  } else if (preset === 'mix') {
    setupPlayers = [
      { name: 'Joueur 1', isBot: false, avatar: '🍺' },
      { name: 'Joueur 2', isBot: false, avatar: '🥂' },
      { name: 'Léo', isBot: true, avatar: '🥃' },
      { name: 'Chloé', isBot: true, avatar: '🍸' },
    ];
  }
  saveSetupPlayers();
  renderSetupList();
}

/* ==========================================================================
   Rendu de la table de jeu
   ========================================================================== */

function clearBotTimer() {
  if (botTimerId !== null) {
    clearTimeout(botTimerId);
    botTimerId = null;
  }
}

function showToast(message, variant = 'nenette', durationMs = 2800) {
  if (toastTimerId) clearTimeout(toastTimerId);
  el.eventToast.textContent = message;
  el.eventToast.className = `event-toast ${variant} visible`;
  toastTimerId = setTimeout(() => {
    el.eventToast.classList.remove('visible');
  }, durationMs);
}

function buildDiceDOM() {
  el.diceRow.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const slot = document.createElement('div');
    slot.className = 'die-slot';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'die-btn waiting';
    btn.dataset.index = String(i);
    btn.setAttribute('aria-label', `Dé ${i + 1}`);

    for (let p = 0; p < 9; p++) {
      const pip = document.createElement('span');
      pip.className = 'pip';
      btn.appendChild(pip);
    }

    btn.addEventListener('click', () => handleDieClick(i));

    const tag = document.createElement('span');
    tag.className = 'die-keep-tag';
    tag.textContent = 'Libre';

    slot.append(btn, tag);
    el.diceRow.appendChild(slot);
  }
}

function paintDieFace(dieBtn, value) {
  const pips = dieBtn.querySelectorAll('.pip');
  const activeIndices = PIP_MAP[value] || [];
  pips.forEach((pip, idx) => {
    const visible = activeIndices.includes(idx);
    pip.classList.toggle('visible', visible);
    pip.classList.toggle('pip-one', value === 1 && idx === 4);
  });
}

function renderPlayersStrip(snap) {
  const entries = snap.phase === 'tiebreaker' ? snap.tiebreakerEntries : snap.roundEntries;
  const entryMap = new Map(entries.map((e) => [e.playerId, e]));

  let bestRank = -Infinity;
  let worstRank = Infinity;
  entries.forEach((e) => {
    if (e.evaluation.rank > bestRank) bestRank = e.evaluation.rank;
    if (e.evaluation.rank < worstRank) worstRank = e.evaluation.rank;
  });

  el.playersStrip.innerHTML = snap.players
    .map((p) => {
      const isActive =
        snap.currentPlayer &&
        snap.currentPlayer.id === p.id &&
        (snap.phase === 'playing' || snap.phase === 'tiebreaker');
      const inTiebreaker = snap.phase !== 'tiebreaker' || snap.turnOrder.includes(p.id);
      const entry = entryMap.get(p.id);

      let statusClass = '';
      if (entry && entries.length >= 2) {
        if (entry.evaluation.rank === bestRank && bestRank !== worstRank) {
          statusClass = 'is-current-best';
        } else if (entry.evaluation.rank === worstRank && bestRank !== worstRank) {
          statusClass = 'is-current-worst';
        }
      }

      const handHtml = entry
        ? `
          <span class="hand-badge cat-${entry.evaluation.category}">${entry.evaluation.shortName}</span>
          <span class="hand-rolls">${entry.rollsUsed} coup${entry.rollsUsed > 1 ? 's' : ''}</span>
        `
        : isActive
        ? `<span class="hand-badge">En cours…</span><span class="hand-rolls"></span>`
        : !inTiebreaker
        ? `<span class="hand-badge">Sauvé</span><span class="hand-rolls"></span>`
        : `<span class="hand-badge">En attente</span><span class="hand-rolls"></span>`;

      const culSecHtml =
        p.culsSecs > 0
          ? `<span class="stat-chip culsec" title="Culs secs">🥃 ${p.culsSecs}</span>`
          : '';

      return `
        <article class="player-card ${isActive ? 'active' : ''} ${!inTiebreaker ? 'inactive-tiebreaker' : ''} ${statusClass}">
          <div class="player-card-top">
            <div class="player-identity">
              <span class="player-avatar">${p.avatar}</span>
              <span class="player-name">${escapeHtml(p.name)}</span>
            </div>
            ${p.isBot ? '<span class="bot-pill">BOT</span>' : ''}
          </div>
          <div class="player-hand-row">${handHtml}</div>
          <div class="player-stats-row">
            <span class="stat-chip" title="Gorgées bues">🍺 ${p.sips}</span>
            ${culSecHtml}
          </div>
        </article>
      `;
    })
    .join('');
}

function renderTable(snap) {
  el.roundPill.textContent =
    snap.phase === 'tiebreaker'
      ? `Manche ${snap.roundNumber} · Départage #${snap.tiebreakerLevel}`
      : `Manche ${snap.roundNumber}`;

  if (snap.phase === 'tiebreaker') {
    const stake = snap.lockedBestEvaluation
      ? `${snap.lockedBestEvaluation.name} (${snap.lockedBestEvaluation.penaltyLabel})`
      : '';
    el.capPill.className = 'cap-pill tiebreaker';
    el.capPill.textContent = `⚡ 1 lancer sec · En jeu : ${stake}`;
  } else if (snap.currentTurnPos === 0) {
    el.capPill.className = 'cap-pill';
    el.capPill.textContent = `1er joueur · jusqu'à ${snap.allowedRolls} coups`;
  } else {
    el.capPill.className = 'cap-pill locked';
    el.capPill.textContent = `Max ${snap.maxRollsThisRound} coup${snap.maxRollsThisRound > 1 ? 's' : ''}`;
  }

  const player = snap.currentPlayer;
  if (!player) return;

  const isHumanTurn = !player.isBot;
  const remaining = snap.allowedRolls - snap.rollsUsed;

  el.turnPlayerTitle.textContent = `${player.avatar} Tour de ${player.name}`;

  if (player.isBot) {
    el.turnSubtitle.textContent = snap.hasRolledThisTurn
      ? 'Le bot observe ses dés…'
      : 'Le bot s’apprête à lancer…';
  } else if (!snap.hasRolledThisTurn) {
    el.turnSubtitle.textContent =
      snap.phase === 'tiebreaker'
        ? 'Départage : 1 seul lancer sec pour te sauver !'
        : snap.currentTurnPos === 0
        ? 'Lance les dés ! Tu fixes le nombre de coups max de la manche.'
        : `Tu as droit à ${snap.allowedRolls} lancer${snap.allowedRolls > 1 ? 's' : ''} maximum.`;
  } else if (remaining > 0) {
    el.turnSubtitle.textContent =
      'Clique sur les dés à garder de côté, relance, ou valide ta figure.';
  } else {
    el.turnSubtitle.textContent = 'Dernier lancer effectué — valide pour passer au suivant !';
  }

  // Points de lancers utilisés
  el.rollDots.innerHTML = Array.from({ length: snap.allowedRolls }, (_, i) => {
    const used = i < snap.rollsUsed;
    return `<span class="roll-dot ${used ? 'used' : ''}" title="Lancer ${i + 1}"></span>`;
  }).join('');

  // Dés
  const canToggleKeep =
    isHumanTurn &&
    !isAnimatingRoll &&
    snap.phase === 'playing' &&
    snap.hasRolledThisTurn &&
    remaining > 0;

  const slots = el.diceRow.querySelectorAll('.die-slot');
  slots.forEach((slot, i) => {
    const dieBtn = slot.querySelector('.die-btn');
    const tag = slot.querySelector('.die-keep-tag');
    const val = snap.currentDice[i];
    const isKept = snap.kept[i];

    paintDieFace(dieBtn, val);
    dieBtn.classList.toggle('waiting', !snap.hasRolledThisTurn);
    dieBtn.classList.toggle('kept', snap.hasRolledThisTurn && isKept);
    dieBtn.disabled = !canToggleKeep;

    if (!snap.hasRolledThisTurn) {
      tag.textContent = 'Prêt';
      tag.classList.remove('kept');
    } else if (isKept) {
      tag.textContent = 'Gardé';
      tag.classList.add('kept');
    } else if (remaining > 0 && snap.phase === 'playing') {
      tag.textContent = 'À relancer';
      tag.classList.remove('kept');
    } else {
      tag.textContent = 'Final';
      tag.classList.remove('kept');
    }
  });

  // Lecture de la figure courante
  if (!snap.hasRolledThisTurn) {
    el.evalReadout.innerHTML = `<div class="eval-hint">${
      isHumanTurn ? 'Appuie sur « Lancer les dés » (ou Espace)' : 'Lancer automatique du bot…'
    }</div>`;
  } else if (snap.currentEvaluation) {
    const ev = snap.currentEvaluation;
    el.evalReadout.innerHTML = `
      <div class="eval-pill cat-${ev.category}">
        <span>${ev.name}</span>
        <span class="eval-penalty">${ev.penaltyLabel}</span>
      </div>
      <div class="eval-hint">${formatCallout(ev, snap.rollsUsed)}</div>
    `;
  }

  // Boutons d'action
  const canRoll = isHumanTurn && !isAnimatingRoll && game.canRoll();
  const canValidate = isHumanTurn && !isAnimatingRoll && game.canValidate();

  if (!snap.hasRolledThisTurn) {
    el.btnRoll.classList.remove('hidden');
    el.btnRoll.disabled = !canRoll;
    el.btnRoll.textContent =
      snap.phase === 'tiebreaker' ? '⚡ Lancer sec (départage)' : '🎲 Lancer les dés';
    el.btnValidate.classList.add('hidden');
  } else {
    if (remaining > 0) {
      el.btnRoll.classList.remove('hidden');
      el.btnRoll.disabled = !canRoll;
      const toReroll = snap.kept.filter((k) => !k).length;
      el.btnRoll.textContent =
        toReroll === 0
          ? 'Débloque un dé pour relancer'
          : `🎲 Relancer ${toReroll} dé${toReroll > 1 ? 's' : ''} (${remaining} restant${remaining > 1 ? 's' : ''})`;
    } else {
      el.btnRoll.classList.add('hidden');
    }

    el.btnValidate.classList.remove('hidden');
    el.btnValidate.disabled = !canValidate;
    const callout = snap.currentEvaluation
      ? formatCallout(snap.currentEvaluation, snap.rollsUsed)
      : 'Valider';
    el.btnValidate.textContent = `✅ Valider « ${callout} »`;
  }
}

function renderHistoryList() {
  if (!game || game.history.length === 0) {
    el.historyList.innerHTML =
      '<div class="history-empty">Aucune manche terminée pour le moment.<br/>À vos dés ! 🎲</div>';
    return;
  }

  el.historyList.innerHTML = game.history
    .map((h) => {
      const tieNote = h.hadTiebreaker ? ' • après départage' : '';
      return `
        <div class="history-item">
          <div class="history-item-top">
            <span>Manche ${h.roundNumber} — ${h.loserAvatar} ${escapeHtml(h.loserName)}</span>
            <span>${h.penalty.isCulSec ? '🔥 Cul sec !' : `🍺 ${h.penalty.label}`}</span>
          </div>
          <div class="history-item-sub">
            Meilleure figure : <strong>${h.bestEvaluation.name}</strong>${tieNote}
          </div>
        </div>
      `;
    })
    .join('');
}

function renderSummaryModal(summary) {
  el.summaryTitle.textContent = `Fin de la manche ${summary.roundNumber}`;
  el.verdictBox.classList.toggle('culsec', summary.penalty.isCulSec);
  el.verdictAvatar.textContent = summary.loserAvatar;
  el.verdictPlayer.textContent = summary.penalty.isCulSec
    ? `${summary.loserName} fait cul sec !`
    : `${summary.loserName} boit !`;
  el.verdictPenalty.textContent = summary.penalty.isCulSec
    ? '🔥 CUL SEC !'
    : `🍺 ${summary.penalty.label}`;

  el.verdictReason.textContent = summary.hadTiebreaker
    ? `Perdu au départage — meilleure figure de la manche : ${summary.bestEvaluation.name}.`
    : `Plus faible score de la manche face au ${summary.bestEvaluation.name}.`;

  const sortedMain = [...summary.entries].sort(
    (a, b) => b.evaluation.rank - a.evaluation.rank
  );

  const formatEntryBadge = (e) => {
    const diceStr = e.dice.slice().sort((x, y) => y - x).join('-');
    return e.evaluation.category === 'nombre'
      ? diceStr
      : `${e.evaluation.name} · ${diceStr}`;
  };

  let html = '<div class="summary-subhead">Classement de la manche</div>';
  html += sortedMain
    .map((e) => {
      const isLoser = !summary.hadTiebreaker && e.playerId === summary.loserId;
      const isWinner = e.evaluation.rank === summary.bestEvaluation.rank;
      return `
        <div class="summary-row ${isLoser ? 'is-loser' : ''} ${isWinner ? 'is-winner' : ''}">
          <span><strong>${escapeHtml(e.playerName)}</strong> <small>(${e.rollsUsed} coup${e.rollsUsed > 1 ? 's' : ''})</small></span>
          <span class="hand-badge cat-${e.evaluation.category}">${formatEntryBadge(e)}</span>
        </div>
      `;
    })
    .join('');

  if (summary.hadTiebreaker && summary.tiebreakerEntries.length > 0) {
    const sortedTie = [...summary.tiebreakerEntries].sort(
      (a, b) => b.evaluation.rank - a.evaluation.rank
    );
    html += '<div class="summary-subhead">⚡ Départage final</div>';
    html += sortedTie
      .map((e) => {
        const isLoser = e.playerId === summary.loserId;
        return `
          <div class="summary-row ${isLoser ? 'is-loser' : ''}">
            <span><strong>${escapeHtml(e.playerName)}</strong></span>
            <span class="hand-badge cat-${e.evaluation.category}">${formatEntryBadge(e)}</span>
          </div>
        `;
      })
      .join('');
  }

  el.summaryEntries.innerHTML = html;
  el.btnNextRound.textContent = `🎲 Manche suivante (${summary.loserName} commence)`;
  el.summaryModal.classList.remove('hidden');
}

function renderAll() {
  if (!game) return;
  const snap = game.getSnapshot();
  renderPlayersStrip(snap);
  renderTable(snap);
  renderHistoryList();
}

/* ==========================================================================
   Actions de jeu & Animations
   ========================================================================== */

function startGameFromSetup() {
  clearBotTimer();
  const cleanPlayers = setupPlayers.map((p, idx) => ({
    name: (p.name || '').trim() || `Joueur ${idx + 1}`,
    isBot: p.isBot,
    avatar: p.avatar,
  }));
  saveSetupPlayers();

  game = new Game421(cleanPlayers);
  game.startNewRound();

  el.setupScreen.classList.add('hidden');
  el.gameScreen.classList.remove('hidden');
  el.btnSetup.classList.remove('hidden');
  el.summaryModal.classList.add('hidden');

  buildDiceDOM();
  renderAll();
  maybeScheduleBot();
}

function handleDieClick(index) {
  if (!game || isAnimatingRoll) return;
  const current = game.getCurrentPlayer();
  if (!current || current.isBot) return;

  if (game.toggleKeep(index)) {
    sound.playDieToggle(game.kept[index]);
    renderAll();
  }
}

function performRoll() {
  if (!game || isAnimatingRoll || !game.canRoll()) return;

  isAnimatingRoll = true;
  const result = game.roll();
  sound.playDiceRoll(result.rolledIndices.length);

  // Lance l'animation visuelle sur les dés relancés
  const dieButtons = el.diceRow.querySelectorAll('.die-btn');
  result.rolledIndices.forEach((idx) => {
    const btn = dieButtons[idx];
    btn.classList.remove('rolling', 'waiting');
    void btn.offsetWidth; // reflow
    btn.classList.add('rolling');
  });

  // Scramble rapide pendant l'animation
  let ticks = 0;
  const scrambleInterval = setInterval(() => {
    ticks += 1;
    result.rolledIndices.forEach((idx) => {
      paintDieFace(dieButtons[idx], Math.floor(Math.random() * 6) + 1);
    });
    if (ticks >= 6) {
      clearInterval(scrambleInterval);
    }
  }, 55);

  setTimeout(() => {
    clearInterval(scrambleInterval);
    result.rolledIndices.forEach((idx) => {
      dieButtons[idx].classList.remove('rolling');
    });
    isAnimatingRoll = false;

    // Événements spéciaux (Nénette / 421)
    if (result.specialEvent) {
      if (result.specialEvent.type === 'nenette') {
        sound.playNenette();
        const cont = result.specialEvent.canContinue
          ? ' Il peut encore relancer !'
          : ' Et plus de lancer restant…';
        showToast(
          `😱 Nénette ! ${result.specialEvent.playerName} boit 2 gorgées direct !${cont}`,
          'nenette',
          3400
        );
      } else if (result.specialEvent.type === '421') {
        sound.play421();
        showToast(
          `🔥 421 par ${result.specialEvent.playerName} ! Quelqu'un va faire CUL SEC !`,
          'four21',
          3400
        );
      }
    }

    renderAll();
    maybeScheduleBot();
  }, 460);
}

function performValidate() {
  if (!game || isAnimatingRoll || !game.canValidate()) return;

  sound.playValidate();
  const outcome = game.validateTurn();

  if (outcome.status === 'next_player') {
    renderAll();
    maybeScheduleBot();
    return;
  }

  if (outcome.status === 'tiebreaker_started') {
    const names = outcome.tiedPlayerIds
      .map((id) => game.getPlayer(id)?.name)
      .filter(Boolean)
      .join(' & ');
    showToast(
      `⚡ Égalité ! Départage en 1 lancer sec entre ${names} !`,
      'tiebreaker',
      3500
    );
    renderAll();
    maybeScheduleBot();
    return;
  }

  if (outcome.status === 'round_complete') {
    sound.playRoundEnd();
    renderAll();
    renderSummaryModal(outcome.summary);
  }
}

function maybeScheduleBot() {
  clearBotTimer();
  if (!game || isAnimatingRoll) return;
  if (game.phase !== 'playing' && game.phase !== 'tiebreaker') return;

  const current = game.getCurrentPlayer();
  if (!current || !current.isBot) return;

  if (!game.hasRolledThisTurn) {
    botTimerId = setTimeout(() => {
      performRoll();
    }, 680);
    return;
  }

  const decision = game.getBotDecision();
  if (decision.action === 'validate') {
    botTimerId = setTimeout(() => {
      performValidate();
    }, 950);
  } else {
    // Le bot sélectionne les dés qu'il garde, pause courte pour que le joueur voie son choix, puis relance
    botTimerId = setTimeout(() => {
      game.setKeeps(decision.keeps);
      if (decision.keeps.some(Boolean)) {
        sound.playDieToggle(true);
      }
      renderAll();
      botTimerId = setTimeout(() => {
        performRoll();
      }, 650);
    }, 750);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ==========================================================================
   Événements & Raccourcis clavier (Mac)
   ========================================================================== */

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
});

el.btnAddPlayer.addEventListener('click', () => {
  if (setupPlayers.length >= 8) return;
  const idx = setupPlayers.length;
  const usedNames = new Set(setupPlayers.map((p) => p.name));
  const nextName =
    BOT_NAMES.find((n) => !usedNames.has(n)) || `Joueur ${idx + 1}`;
  setupPlayers.push({
    name: nextName,
    isBot: false,
    avatar: AVATARS[idx % AVATARS.length],
  });
  saveSetupPlayers();
  renderSetupList();
});

el.btnStartGame.addEventListener('click', startGameFromSetup);

el.btnRoll.addEventListener('click', () => {
  const current = game?.getCurrentPlayer();
  if (current && !current.isBot) performRoll();
});

el.btnValidate.addEventListener('click', () => {
  const current = game?.getCurrentPlayer();
  if (current && !current.isBot) performValidate();
});

el.btnNextRound.addEventListener('click', () => {
  if (!game) return;
  el.summaryModal.classList.add('hidden');
  game.startNewRound();
  renderAll();
  maybeScheduleBot();
});

el.btnSound.addEventListener('click', () => {
  sound.toggleMute();
  updateSoundButton();
});

el.btnSetup.addEventListener('click', () => {
  clearBotTimer();
  el.summaryModal.classList.add('hidden');
  el.gameScreen.classList.add('hidden');
  el.setupScreen.classList.remove('hidden');
  el.btnSetup.classList.add('hidden');
  renderSetupList();
});

// Modale Barème / Historique
function openRulesModal(tab = 'rules') {
  renderHistoryList();
  const isRules = tab === 'rules';
  el.tabRules.classList.toggle('active', isRules);
  el.tabHistory.classList.toggle('active', !isRules);
  el.panelRules.classList.toggle('hidden', !isRules);
  el.panelHistory.classList.toggle('hidden', isRules);
  el.rulesModal.classList.remove('hidden');
}

el.btnRules.addEventListener('click', () => openRulesModal('rules'));
el.btnCloseRules.addEventListener('click', () => el.rulesModal.classList.add('hidden'));
el.rulesModal.addEventListener('click', (e) => {
  if (e.target === el.rulesModal) el.rulesModal.classList.add('hidden');
});
el.tabRules.addEventListener('click', () => openRulesModal('rules'));
el.tabHistory.addEventListener('click', () => openRulesModal('history'));

// Raccourcis clavier pour Mac
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

  if (e.key === 'Escape') {
    el.rulesModal.classList.add('hidden');
    return;
  }

  if (!el.rulesModal.classList.contains('hidden')) return;

  if (!el.summaryModal.classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      el.btnNextRound.click();
    }
    return;
  }

  if (!game || el.gameScreen.classList.contains('hidden')) return;
  const current = game.getCurrentPlayer();
  if (!current || current.isBot || isAnimatingRoll) return;

  if (e.key === ' ') {
    e.preventDefault();
    if (game.canRoll()) {
      performRoll();
    } else if (game.canValidate()) {
      performValidate();
    }
  } else if (e.key === 'Enter') {
    if (game.canValidate()) {
      e.preventDefault();
      performValidate();
    }
  } else if (e.key === '1' || e.key === '2' || e.key === '3') {
    handleDieClick(Number(e.key) - 1);
  }
});

// Enregistrement Service Worker PWA (silencieux si ouvert en file://)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Démarrage initial
renderHierarchyTable();
updateSoundButton();
renderSetupList();

// Expose pour le debug/inspection console si besoin
window.__421 = {
  getGame: () => game,
  evaluateRoll,
};
