/**
 * Moteur de règles du 421 (Variante Bar : Mac / Zanzi / Nénette / Cul sec)
 *
 * Hiérarchie (du plus fort au plus faible) :
 *  1. 421 (4-2-1)                 -> Cul sec !
 *  2. Mac 7 à Mac 2 (1-1-1, 6-1-1..2-1-1) -> 7 à 2 gorgées
 *  3. Zanzi de 6 à 2 (6-6-6..2-2-2)       -> 6 à 2 gorgées
 *  4. Suites (6-5-4 > 5-4-3 > 4-3-2 > 3-2-1) -> 2 gorgées
 *  5. Nombres simples (665 .. 322)        -> 1 gorgée
 *  6. Nénette (2-2-1)                     -> +2 gorgées immédiates au lancer, plus faible figure (1 gorgée)
 */

export const MAX_ROLLS_FIRST_PLAYER = 3;
export const NENETTE_INSTANT_SIPS = 2;

export const HIERARCHY_TABLE = [
  { name: '421', combo: '4-2-1', penalty: 'Cul sec !', category: '421' },
  { name: 'Mac 7', combo: '1-1-1', penalty: '7 gorgées', category: 'mac' },
  { name: 'Mac 6', combo: '6-1-1', penalty: '6 gorgées', category: 'mac' },
  { name: 'Mac 5', combo: '5-1-1', penalty: '5 gorgées', category: 'mac' },
  { name: 'Mac 4', combo: '4-1-1', penalty: '4 gorgées', category: 'mac' },
  { name: 'Mac 3', combo: '3-1-1', penalty: '3 gorgées', category: 'mac' },
  { name: 'Mac 2', combo: '2-1-1', penalty: '2 gorgées', category: 'mac' },
  { name: 'Zanzi de 6', combo: '6-6-6', penalty: '6 gorgées', category: 'zanzi' },
  { name: 'Zanzi de 5', combo: '5-5-5', penalty: '5 gorgées', category: 'zanzi' },
  { name: 'Zanzi de 4', combo: '4-4-4', penalty: '4 gorgées', category: 'zanzi' },
  { name: 'Zanzi de 3', combo: '3-3-3', penalty: '3 gorgées', category: 'zanzi' },
  { name: 'Zanzi de 2', combo: '2-2-2', penalty: '2 gorgées', category: 'zanzi' },
  { name: 'Suite au 6', combo: '6-5-4', penalty: '2 gorgées', category: 'suite' },
  { name: 'Suite au 5', combo: '5-4-3', penalty: '2 gorgées', category: 'suite' },
  { name: 'Suite au 4', combo: '4-3-2', penalty: '2 gorgées', category: 'suite' },
  { name: 'Suite au 3', combo: '3-2-1', penalty: '2 gorgées', category: 'suite' },
  { name: 'Nombre simple', combo: '6-6-5 … 3-2-2', penalty: '1 gorgée', category: 'nombre' },
  { name: 'Nénette', combo: '2-2-1', penalty: '+2 gorgées direct !', category: 'nenette' },
];

/**
 * Trie 3 dés du plus grand au plus petit.
 * @param {number[]} dice
 * @returns {number[]}
 */
export function sortDiceDesc(dice) {
  return [...dice].sort((a, b) => b - a);
}

/**
 * Lance un dé équilibré (1 à 6).
 * @param {() => number} rng
 * @returns {number}
 */
export function rollDie(rng = Math.random) {
  return Math.floor(rng() * 6) + 1;
}

/**
 * Évalue une main de 3 dés selon les règles personnalisées.
 * @param {number[]} dice
 */
export function evaluateRoll(dice) {
  if (!Array.isArray(dice) || dice.length !== 3) {
    throw new Error('Une main doit contenir exactement 3 dés.');
  }
  const sorted = sortDiceDesc(dice);
  const [a, b, c] = sorted;
  const key = `${a}-${b}-${c}`;

  // 1. 421
  if (a === 4 && b === 2 && c === 1) {
    return {
      id: '421',
      name: '421',
      shortName: '421',
      category: '421',
      rank: 1000,
      sips: 0,
      isCulSec: true,
      isNenette: false,
      sortedDice: sorted,
      penaltyLabel: 'Cul sec !',
    };
  }

  // 2. Mac 7 (1-1-1)
  if (a === 1 && b === 1 && c === 1) {
    return {
      id: 'mac-7',
      name: 'Mac 7',
      shortName: 'Mac 7',
      category: 'mac',
      rank: 907,
      sips: 7,
      isCulSec: false,
      isNenette: false,
      sortedDice: sorted,
      penaltyLabel: '7 gorgées',
    };
  }

  // 3. Mac 6 à Mac 2 (X-1-1 avec X entre 2 et 6)
  if (b === 1 && c === 1 && a >= 2 && a <= 6) {
    return {
      id: `mac-${a}`,
      name: `Mac ${a}`,
      shortName: `Mac ${a}`,
      category: 'mac',
      rank: 900 + a,
      sips: a,
      isCulSec: false,
      isNenette: false,
      sortedDice: sorted,
      penaltyLabel: `${a} gorgées`,
    };
  }

  // 4. Zanzi de 6 à Zanzi de 2 (brelans, toujours sous les Macs)
  if (a === b && b === c && a >= 2 && a <= 6) {
    return {
      id: `zanzi-${a}`,
      name: `Zanzi de ${a}`,
      shortName: `Zanzi ${a}`,
      category: 'zanzi',
      rank: 800 + a,
      sips: a,
      isCulSec: false,
      isNenette: false,
      sortedDice: sorted,
      penaltyLabel: `${a} gorgées`,
    };
  }

  // 5. Suites (6-5-4 > 5-4-3 > 4-3-2 > 3-2-1)
  if (a === b + 1 && b === c + 1) {
    return {
      id: `suite-${a}`,
      name: `Suite au ${a}`,
      shortName: `Suite ${a}-${b}-${c}`,
      category: 'suite',
      rank: 700 + a,
      sips: 2,
      isCulSec: false,
      isNenette: false,
      sortedDice: sorted,
      penaltyLabel: '2 gorgées',
    };
  }

  // 6. Nénette (2-2-1)
  if (a === 2 && b === 2 && c === 1) {
    return {
      id: 'nenette',
      name: 'Nénette',
      shortName: 'Nénette',
      category: 'nenette',
      rank: 0,
      sips: 1,
      isCulSec: false,
      isNenette: true,
      sortedDice: sorted,
      penaltyLabel: '1 gorgée (+2 direct)',
    };
  }

  // 7. Nombres simples (665 .. 322)
  const numericValue = a * 100 + b * 10 + c;
  return {
    id: `nombre-${numericValue}`,
    name: `${a}-${b}-${c}`,
    shortName: `${numericValue}`,
    category: 'nombre',
    rank: numericValue, // entre 322 et 665, strictement < 703 (Suite au 3) et > 0 (Nénette)
    sips: 1,
    isCulSec: false,
    isNenette: false,
    sortedDice: sorted,
    penaltyLabel: '1 gorgée',
  };
}

/**
 * Compare deux évaluations.
 * > 0 si a est plus fort que b, < 0 si a est plus faible, 0 si égalité.
 */
export function compareEvaluations(a, b) {
  return a.rank - b.rank;
}

/**
 * Formate l'annonce orale d'un score ("Mac 5 en 1 coup", "Suite au 6 en 2 coups").
 */
export function formatCallout(evaluation, rollsUsed) {
  const coupLabel = rollsUsed === 1 ? 'en 1 coup' : `en ${rollsUsed} coups`;
  return `${evaluation.name} ${coupLabel}`;
}

/**
 * Détermine les gagnants, perdants et pénalités d'une série de résultats.
 * @param {Array<{ playerId: string, evaluation: ReturnType<typeof evaluateRoll>, rollsUsed: number }>} entries
 * @param {ReturnType<typeof evaluateRoll> | null} lockedBestEvaluation - En départage, conserve la meilleure figure de la manche initiale.
 */
export function resolveEntries(entries, lockedBestEvaluation = null) {
  if (!entries.length) {
    throw new Error('Aucun résultat à résoudre.');
  }

  let best = entries[0].evaluation;
  let worst = entries[0].evaluation;

  for (const entry of entries) {
    if (compareEvaluations(entry.evaluation, best) > 0) {
      best = entry.evaluation;
    }
    if (compareEvaluations(entry.evaluation, worst) < 0) {
      worst = entry.evaluation;
    }
  }

  const winnerIds = entries
    .filter((e) => e.evaluation.rank === best.rank)
    .map((e) => e.playerId);

  const loserIds = entries
    .filter((e) => e.evaluation.rank === worst.rank)
    .map((e) => e.playerId);

  // En départage, la pénalité vient de la meilleure figure de la manche principale
  // (sauf si quelqu'un fait encore plus fort pendant le départage ? Non, on garde la figure de la manche,
  //  comme au bar : le départage ne sert qu'à savoir qui boit les gorgées déjà en jeu).
  const penaltySource = lockedBestEvaluation || best;

  return {
    bestEvaluation: penaltySource,
    localBestEvaluation: best,
    worstEvaluation: worst,
    winnerIds,
    loserIds,
    isTieForLoser: loserIds.length > 1,
    penalty: {
      isCulSec: penaltySource.isCulSec,
      sips: penaltySource.isCulSec ? 0 : penaltySource.sips,
      label: penaltySource.isCulSec
        ? 'Cul sec !'
        : `${penaltySource.sips} gorgée${penaltySource.sips > 1 ? 's' : ''}`,
    },
  };
}

/**
 * Choisit quels indices de dés (0..2) un bot devrait garder pour maximiser ses chances.
 * @param {number[]} dice
 * @returns {boolean[]} tableau de 3 booléens (true = gardé)
 */
export function chooseBotKeeps(dice) {
  const evalNow = evaluateRoll(dice);
  // Si déjà une grosse figure, on garde tout
  if (evalNow.category === '421' || evalNow.category === 'mac') {
    return [true, true, true];
  }

  const keeps = [false, false, false];
  const counts = new Map();
  dice.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));

  // 1. Deux 1 -> on les garde TOUJOURS pour chasser Mac (ou Mac 7) !
  if ((counts.get(1) || 0) === 2) {
    return dice.map((v) => v === 1);
  }

  // 2. Deux éléments de 4-2-1 distincts (4&2, 4&1, 2&1) -> on tente le 421 !
  const has4 = dice.includes(4);
  const has2 = dice.includes(2);
  const has1 = dice.includes(1);
  if ((has4 && has2) || (has4 && has1) || (has2 && has1)) {
    const targetValues = [];
    if (has4) targetValues.push(4);
    if (has2) targetValues.push(2);
    if (has1) targetValues.push(1);
    const used = new Set();
    return dice.map((v) => {
      if (targetValues.includes(v) && !used.has(v)) {
        used.add(v);
        return true;
      }
      return false;
    });
  }

  // 3. Un seul 1 -> on garde le 1 (très fort : ouvre 421 et tous les Macs)
  if (has1) {
    let keptOne = false;
    return dice.map((v) => {
      if (v === 1 && !keptOne) {
        keptOne = true;
        return true;
      }
      return false;
    });
  }

  // 4. Paire élevée (5-5 ou 6-6 ou 4-4) -> on chasse le Zanzi !
  for (const val of [6, 5, 4, 3]) {
    if ((counts.get(val) || 0) === 2) {
      return dice.map((v) => v === val);
    }
  }

  // 5. Deux dés consécutifs hauts (6-5, 5-4) -> tentative de suite
  if (dice.includes(6) && dice.includes(5)) {
    const used = new Set();
    return dice.map((v) => {
      if ((v === 6 || v === 5) && !used.has(v)) {
        used.add(v);
        return true;
      }
      return false;
    });
  }

  // 6. Sinon on garde le 4 ou le 2 pour tenter 421, ou le 6 pour un bon nombre
  if (has4) {
    let done = false;
    return dice.map((v) => {
      if (v === 4 && !done) {
        done = true;
        return true;
      }
      return false;
    });
  }
  if (dice.includes(6)) {
    let done = false;
    return dice.map((v) => {
      if (v === 6 && !done) {
        done = true;
        return true;
      }
      return false;
    });
  }

  return keeps;
}

/**
 * Décide si un bot s'arrête maintenant ou relance certains dés.
 * @param {{
 *   dice: number[],
 *   rollsUsed: number,
 *   maxRolls: number,
 *   isFirstPlayer: boolean,
 *   currentWorstRank: number | null,
 *   playersRemainingAfter: number
 * }} ctx
 * @returns {{ action: 'validate' } | { action: 'reroll', keeps: boolean[] }}
 */
export function decideBotTurn(ctx) {
  const { dice, rollsUsed, maxRolls, isFirstPlayer, currentWorstRank, playersRemainingAfter } = ctx;
  const ev = evaluateRoll(dice);

  // Plus de lancers disponibles -> validation obligatoire
  if (rollsUsed >= maxRolls) {
    return { action: 'validate' };
  }

  // 421 -> arrêt immédiat !
  if (ev.category === '421') {
    return { action: 'validate' };
  }

  // Premier joueur : il peut mettre la pression "en 1 coup" s'il a un beau score
  if (isFirstPlayer) {
    if (rollsUsed === 1) {
      // Mac 3+ ou Zanzi 4+ ou Suite au 6 en 1 coup -> on valide pour bloquer tout le monde à 1 coup !
      if (ev.category === 'mac' && ev.sips >= 3) return { action: 'validate' };
      if (ev.category === 'zanzi' && ev.sips >= 4) return { action: 'validate' };
      if (ev.id === 'suite-6') return { action: 'validate' };
    }
    if (rollsUsed === 2) {
      // Au 2e coup, on valide dès Mac 2+, Zanzi 2+ ou n'importe quelle suite
      if (ev.category === 'mac' || ev.category === 'zanzi' || ev.category === 'suite') {
        return { action: 'validate' };
      }
    }
    return { action: 'reroll', keeps: chooseBotKeeps(dice) };
  }

  // Joueur suivant :
  // Si c'est le DERNIER joueur et qu'il bat déjà strictement le pire score actuel -> il est sauvé, il valide !
  if (playersRemainingAfter === 0 && currentWorstRank !== null && ev.rank > currentWorstRank) {
    return { action: 'validate' };
  }

  // S'il reste des joueurs derrière :
  // - S'il bat déjà le pire score avec au moins un bon nombre (550+) ou une figure -> il valide tranquillement
  if (currentWorstRank !== null && ev.rank > currentWorstRank) {
    if (ev.category !== 'nombre' || ev.rank >= 543) {
      return { action: 'validate' };
    }
  }

  // S'il a un Mac, un Zanzi 3+ ou une Suite -> il valide
  if (ev.category === 'mac' || (ev.category === 'zanzi' && ev.sips >= 3) || ev.category === 'suite') {
    return { action: 'validate' };
  }

  return { action: 'reroll', keeps: chooseBotKeeps(dice) };
}

/**
 * Classe d'état complète de la partie.
 */
export class Game421 {
  /**
   * @param {Array<{ id?: string, name: string, isBot: boolean, avatar?: string }>} playersConfig
   * @param {() => number} rng
   */
  constructor(playersConfig, rng = Math.random) {
    if (!playersConfig || playersConfig.length < 2) {
      throw new Error('Il faut au moins 2 joueurs pour jouer au 421.');
    }
    this.rng = rng;
    this.players = playersConfig.map((p, idx) => ({
      id: p.id || `p-${idx + 1}`,
      name: p.name.trim() || `Joueur ${idx + 1}`,
      isBot: Boolean(p.isBot),
      avatar: p.avatar || ['🍺', '🍷', '🥃', '🍹', '🍸', '🥂', '🍻', '🎲'][idx % 8],
      sips: 0,
      culsSecs: 0,
      nenettes: 0,
      roundsLost: 0,
      bestRank: -1,
      bestHandName: '—',
    }));

    this.roundNumber = 0;
    this.starterIndex = 0;
    this.history = [];
    this.phase = 'idle'; // 'playing' | 'tiebreaker' | 'round_summary'

    this.turnOrder = [];
    this.currentTurnPos = 0;
    this.maxRollsThisRound = MAX_ROLLS_FIRST_PLAYER;
    this.roundEntries = []; // résultats de la manche principale
    this.tiebreakerEntries = []; // résultats du départage en cours
    this.tiebreakerLevel = 0;
    this.lockedBestEvaluation = null; // meilleure figure de la manche principale (pour la pénalité en départage)
    this.lastRoundSummary = null;

    this.currentDice = [4, 2, 1];
    this.kept = [false, false, false];
    this.rollsUsed = 0;
    this.hasRolledThisTurn = false;
    this.lastRollEvent = null; // { type: 'nenette' | '421' | null, playerId, ... }
  }

  getPlayer(playerId) {
    return this.players.find((p) => p.id === playerId);
  }

  getCurrentPlayer() {
    if (this.phase !== 'playing' && this.phase !== 'tiebreaker') return null;
    const id = this.turnOrder[this.currentTurnPos];
    return this.getPlayer(id);
  }

  getActiveEntries() {
    return this.phase === 'tiebreaker' ? this.tiebreakerEntries : this.roundEntries;
  }

  isFirstPlayerOfRound() {
    return this.phase === 'playing' && this.currentTurnPos === 0;
  }

  getAllowedRollsForCurrentPlayer() {
    if (this.phase === 'tiebreaker') return 1;
    if (this.isFirstPlayerOfRound()) return MAX_ROLLS_FIRST_PLAYER;
    return this.maxRollsThisRound;
  }

  /**
   * Démarre une nouvelle manche.
   */
  startNewRound() {
    this.roundNumber += 1;
    this.phase = 'playing';
    this.maxRollsThisRound = MAX_ROLLS_FIRST_PLAYER;
    this.roundEntries = [];
    this.tiebreakerEntries = [];
    this.tiebreakerLevel = 0;
    this.lockedBestEvaluation = null;
    this.lastRoundSummary = null;

    // Ordre des joueurs en commençant par starterIndex
    const n = this.players.length;
    this.turnOrder = [];
    for (let i = 0; i < n; i++) {
      this.turnOrder.push(this.players[(this.starterIndex + i) % n].id);
    }
    this.currentTurnPos = 0;
    this._resetTurnState();
    return this.getSnapshot();
  }

  _resetTurnState() {
    this.currentDice = [1, 1, 1];
    this.kept = [false, false, false];
    this.rollsUsed = 0;
    this.hasRolledThisTurn = false;
    this.lastRollEvent = null;
  }

  /**
   * Verrouille ou déverrouille un dé (uniquement entre deux lancers).
   */
  toggleKeep(index) {
    if (this.phase !== 'playing') return false;
    if (!this.hasRolledThisTurn) return false;
    if (this.rollsUsed >= this.getAllowedRollsForCurrentPlayer()) return false;
    if (index < 0 || index > 2) return false;

    this.kept[index] = !this.kept[index];
    return true;
  }

  setKeeps(keepsArray) {
    if (this.phase !== 'playing' || !this.hasRolledThisTurn) return false;
    if (this.rollsUsed >= this.getAllowedRollsForCurrentPlayer()) return false;
    this.kept = [Boolean(keepsArray[0]), Boolean(keepsArray[1]), Boolean(keepsArray[2])];
    return true;
  }

  canRoll() {
    if (this.phase !== 'playing' && this.phase !== 'tiebreaker') return false;
    if (this.rollsUsed >= this.getAllowedRollsForCurrentPlayer()) return false;
    // Si on a déjà lancé et que les 3 dés sont gardés, on ne peut pas "relancer 0 dé"
    if (this.hasRolledThisTurn && this.kept.every(Boolean)) return false;
    return true;
  }

  canValidate() {
    if (this.phase !== 'playing' && this.phase !== 'tiebreaker') return false;
    return this.hasRolledThisTurn;
  }

  /**
   * Effectue un lancer pour le joueur courant.
   * @param {number[] | null} forcedDice - Optionnel (pour les tests déterministes)
   */
  roll(forcedDice = null) {
    if (!this.canRoll()) {
      throw new Error('Impossible de lancer les dés maintenant.');
    }

    const rolledIndices = [];
    const nextDice = [...this.currentDice];

    for (let i = 0; i < 3; i++) {
      if (!this.hasRolledThisTurn || !this.kept[i]) {
        nextDice[i] = forcedDice ? forcedDice[i] : rollDie(this.rng);
        rolledIndices.push(i);
      }
    }

    this.currentDice = nextDice;
    this.rollsUsed += 1;
    this.hasRolledThisTurn = true;

    const evaluation = evaluateRoll(this.currentDice);
    const player = this.getCurrentPlayer();

    // Règle spéciale Nénette (2-2-1) : +2 gorgées IMMÉDIATES, puis le joueur continue s'il lui reste des lancers
    let specialEvent = null;
    if (evaluation.isNenette) {
      player.sips += NENETTE_INSTANT_SIPS;
      player.nenettes += 1;
      specialEvent = {
        type: 'nenette',
        playerId: player.id,
        playerName: player.name,
        sips: NENETTE_INSTANT_SIPS,
        canContinue: this.rollsUsed < this.getAllowedRollsForCurrentPlayer(),
      };
    } else if (evaluation.category === '421') {
      specialEvent = {
        type: '421',
        playerId: player.id,
        playerName: player.name,
      };
    }

    this.lastRollEvent = specialEvent;

    return {
      dice: [...this.currentDice],
      rolledIndices,
      rollsUsed: this.rollsUsed,
      allowedRolls: this.getAllowedRollsForCurrentPlayer(),
      evaluation,
      specialEvent,
    };
  }

  /**
   * Valide la main du joueur courant et passe au suivant (ou clôt la manche / lance un départage).
   */
  validateTurn() {
    if (!this.canValidate()) {
      throw new Error('Le joueur doit lancer les dés avant de valider.');
    }

    const player = this.getCurrentPlayer();
    const evaluation = evaluateRoll(this.currentDice);

    // Mise à jour de la meilleure main historique du joueur
    if (evaluation.rank > player.bestRank) {
      player.bestRank = evaluation.rank;
      player.bestHandName = evaluation.name;
    }

    // Si c'est le 1er joueur de la manche principale, il fixe le nombre max de lancers !
    if (this.isFirstPlayerOfRound()) {
      this.maxRollsThisRound = this.rollsUsed;
    }

    const entry = {
      playerId: player.id,
      playerName: player.name,
      dice: [...this.currentDice],
      evaluation,
      rollsUsed: this.rollsUsed,
      callout: formatCallout(evaluation, this.rollsUsed),
    };

    if (this.phase === 'tiebreaker') {
      this.tiebreakerEntries.push(entry);
    } else {
      this.roundEntries.push(entry);
    }

    // Y a-t-il un joueur suivant ?
    if (this.currentTurnPos + 1 < this.turnOrder.length) {
      this.currentTurnPos += 1;
      this._resetTurnState();
      return {
        status: 'next_player',
        validatedEntry: entry,
        nextPlayer: this.getCurrentPlayer(),
      };
    }

    // Tous les joueurs du tour courant ont joué -> résolution !
    const entriesToResolve =
      this.phase === 'tiebreaker' ? this.tiebreakerEntries : this.roundEntries;
    const resolution = resolveEntries(entriesToResolve, this.lockedBestEvaluation);

    if (resolution.isTieForLoser) {
      // Départage entre les ex-æquo les plus faibles (1 lancer sec chacun)
      if (!this.lockedBestEvaluation) {
        this.lockedBestEvaluation = resolution.bestEvaluation;
      }
      this.phase = 'tiebreaker';
      this.tiebreakerLevel += 1;
      this.turnOrder = [...resolution.loserIds];
      this.tiebreakerEntries = [];
      this.currentTurnPos = 0;
      this._resetTurnState();

      return {
        status: 'tiebreaker_started',
        validatedEntry: entry,
        tiedPlayerIds: [...resolution.loserIds],
        penaltyAtStake: resolution.penalty,
        bestEvaluation: this.lockedBestEvaluation,
        tiebreakerLevel: this.tiebreakerLevel,
      };
    }

    // Un seul perdant -> fin de manche !
    const loserId = resolution.loserIds[0];
    const loser = this.getPlayer(loserId);

    if (resolution.penalty.isCulSec) {
      loser.culsSecs += 1;
    } else {
      loser.sips += resolution.penalty.sips;
    }
    loser.roundsLost += 1;

    // Le perdant commence la manche suivante
    this.starterIndex = this.players.findIndex((p) => p.id === loserId);
    this.phase = 'round_summary';

    const summary = {
      roundNumber: this.roundNumber,
      loserId,
      loserName: loser.name,
      loserAvatar: loser.avatar,
      winnerIds: resolution.winnerIds,
      bestEvaluation: resolution.bestEvaluation,
      worstEvaluation: resolution.worstEvaluation,
      penalty: resolution.penalty,
      hadTiebreaker: this.tiebreakerLevel > 0,
      entries: [...this.roundEntries],
      tiebreakerEntries: [...this.tiebreakerEntries],
    };

    this.lastRoundSummary = summary;
    this.history.unshift(summary);

    return {
      status: 'round_complete',
      validatedEntry: entry,
      summary,
    };
  }

  /**
   * Calcule la décision du bot courant (si c'est un bot et qu'il a déjà fait au moins 1 lancer).
   */
  getBotDecision() {
    const entries = this.getActiveEntries();
    let currentWorstRank = null;
    for (const e of entries) {
      if (currentWorstRank === null || e.evaluation.rank < currentWorstRank) {
        currentWorstRank = e.evaluation.rank;
      }
    }

    return decideBotTurn({
      dice: this.currentDice,
      rollsUsed: this.rollsUsed,
      maxRolls: this.getAllowedRollsForCurrentPlayer(),
      isFirstPlayer: this.isFirstPlayerOfRound(),
      currentWorstRank,
      playersRemainingAfter: this.turnOrder.length - 1 - this.currentTurnPos,
    });
  }

  getSnapshot() {
    const currentPlayer = this.getCurrentPlayer();
    const currentEvaluation = this.hasRolledThisTurn ? evaluateRoll(this.currentDice) : null;
    return {
      roundNumber: this.roundNumber,
      phase: this.phase,
      players: this.players.map((p) => ({ ...p })),
      turnOrder: [...this.turnOrder],
      currentTurnPos: this.currentTurnPos,
      currentPlayer: currentPlayer ? { ...currentPlayer } : null,
      maxRollsThisRound: this.maxRollsThisRound,
      allowedRolls: this.getAllowedRollsForCurrentPlayer(),
      rollsUsed: this.rollsUsed,
      hasRolledThisTurn: this.hasRolledThisTurn,
      currentDice: [...this.currentDice],
      kept: [...this.kept],
      currentEvaluation,
      roundEntries: [...this.roundEntries],
      tiebreakerEntries: [...this.tiebreakerEntries],
      tiebreakerLevel: this.tiebreakerLevel,
      lockedBestEvaluation: this.lockedBestEvaluation,
      lastRoundSummary: this.lastRoundSummary,
      lastRollEvent: this.lastRollEvent,
      history: [...this.history],
    };
  }
}
