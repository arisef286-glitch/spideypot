/*
 * SPIDEYPOT — engine.js
 * ------------------------------------------------------------------
 * This is the "rulebook" of the game. It knows nothing about buttons,
 * colours, or animations. It only answers questions like:
 *   - Can I place another trap?
 *   - What happens when the wave resolves?
 *   - Did the player win or lose?
 *
 * Keeping the rules separate from the screen means we can test the
 * game automatically with Node.js, and the browser just draws the
 * results the engine returns.
 */
(function (root) {
  'use strict';

  const DATA = root.SpideyData || (typeof require === 'function' ? require('./data.js') : null);
  const CONFIG = DATA.CONFIG;

  /* Create a fresh game. mode is 'timed' or 'chill'. */
  function createGame(options) {
    const settings = options || {};
    return {
      mode: settings.mode === 'chill' ? 'chill' : 'timed',
      phase: 'planning',        // planning -> waveClear / victory / defeat
      waveIndex: 0,
      shield: CONFIG.startingShield,
      score: 0,
      combo: 0,
      bestCombo: 0,
      catches: 0,
      breaches: 0,
      attacksSeen: 0,
      perfectWaves: 0,
      trapped: [],              // node ids with a honeypot this wave
      lastResult: null,
      history: []
    };
  }

  function getWave(game) {
    return DATA.WAVES[game.waveIndex];
  }

  function getNode(nodeId) {
    return DATA.NODES.find(function (node) {
      return node.id === nodeId;
    });
  }

  function getTotalAttacks() {
    return DATA.WAVES.reduce(function (sum, wave) {
      return sum + wave.attacks.length;
    }, 0);
  }

  function remainingTraps(game) {
    return getWave(game).traps - game.trapped.length;
  }

  /* Add a trap to a node, or remove it if the node already has one.
   * Returns { ok, action, reason } so the screen knows what happened. */
  function toggleTrap(game, nodeId) {
    if (game.phase !== 'planning') {
      return { ok: false, reason: 'not-planning' };
    }
    if (!getNode(nodeId)) {
      return { ok: false, reason: 'unknown-node' };
    }

    const alreadyTrapped = game.trapped.indexOf(nodeId) !== -1;
    if (alreadyTrapped) {
      game.trapped = game.trapped.filter(function (id) {
        return id !== nodeId;
      });
      return { ok: true, action: 'removed' };
    }

    if (remainingTraps(game) <= 0) {
      return { ok: false, reason: 'no-traps-left' };
    }

    game.trapped.push(nodeId);
    return { ok: true, action: 'placed' };
  }

  /* Resolve every attack in the current wave, one by one.
   * Caught attacks earn points and build a combo.
   * Missed attacks reset the combo and hurt the city shield. */
  function resolveWave(game) {
    if (game.phase !== 'planning') {
      throw new Error('A wave is already being resolved.');
    }
    if (game.trapped.length === 0) {
      throw new Error('Place at least one honeypot before springing the trap.');
    }

    const wave = getWave(game);
    const entries = [];
    let pointsEarned = 0;
    let perfect = true;

    wave.attacks.forEach(function (attack) {
      const node = getNode(attack.nodeId);
      const caught = game.trapped.indexOf(attack.nodeId) !== -1;
      const shieldBefore = game.shield;
      let points = 0;

      if (caught) {
        game.combo += 1;
        game.bestCombo = Math.max(game.bestCombo, game.combo);
        points = CONFIG.baseCatch +
          (attack.critical ? CONFIG.criticalBonus : 0) +
          (game.combo - 1) * CONFIG.comboBonus;
        game.score += points;
        pointsEarned += points;
        game.catches += 1;
      } else {
        perfect = false;
        game.combo = 0;
        game.breaches += 1;
        const damage = attack.critical ? CONFIG.criticalDamage : CONFIG.normalDamage;
        game.shield = Math.max(0, game.shield - damage);
      }

      entries.push({
        bot: attack.bot,
        clue: attack.clue,
        critical: attack.critical,
        nodeId: attack.nodeId,
        nodeName: node.name,
        service: node.service,
        port: node.port,
        caught: caught,
        points: points,
        shieldBefore: shieldBefore,
        shieldAfter: game.shield,
        scoreAfter: game.score,
        comboAfter: game.combo
      });
    });

    let bonus = 0;
    if (perfect) {
      bonus = CONFIG.perfectBonus;
      game.score += bonus;
      pointsEarned += bonus;
      game.perfectWaves += 1;
    }

    game.attacksSeen += wave.attacks.length;

    if (game.shield <= 0) {
      game.phase = 'defeat';
    } else if (game.waveIndex >= DATA.WAVES.length - 1) {
      game.phase = 'victory';
    } else {
      game.phase = 'waveClear';
    }

    const result = {
      waveNumber: wave.number,
      waveTitle: wave.title,
      entries: entries,
      bonus: bonus,
      pointsEarned: pointsEarned,
      perfect: perfect,
      shieldAfter: game.shield,
      scoreAfter: game.score,
      phase: game.phase,
      catches: entries.filter(function (entry) { return entry.caught; }).length,
      breaches: entries.filter(function (entry) { return !entry.caught; }).length
    };

    game.lastResult = result;
    game.history.push(result);
    return result;
  }

  /* Move from the wave report to the next planning phase. */
  function advanceWave(game) {
    if (game.phase !== 'waveClear') {
      throw new Error('The next wave is not ready yet.');
    }
    game.waveIndex += 1;
    game.trapped = [];
    game.lastResult = null;
    game.phase = 'planning';
    return getWave(game);
  }

  function accuracy(game) {
    const attempts = game.catches + game.breaches;
    return attempts === 0 ? 0 : Math.round((game.catches / attempts) * 100);
  }

  /* A fun end-of-game title based on how well the player defended. */
  function getRank(game) {
    const percent = accuracy(game);
    if (percent >= 85 && game.shield >= 60) {
      return { title: 'SPECTACULAR', line: 'The city did not even break a sweat.' };
    }
    if (percent >= 70) {
      return { title: 'AMAZING', line: 'Sharp eyes and quick webs. The bots never had a chance.' };
    }
    return { title: 'FRIENDLY NEIGHBORHOOD HERO', line: 'The city is safe because you kept swinging.' };
  }

  /* Base64 decoding works in browsers (atob) and Node.js (Buffer). */
  function decodeBase64(encoded) {
    if (typeof atob === 'function') {
      return atob(encoded);
    }
    return Buffer.from(encoded, 'base64').toString('utf8');
  }

  /* The secret flag is only decoded when the victory screen asks for it. */
  function getFlag() {
    return decodeBase64(DATA.FLAG_PARTS.join(''));
  }

  const api = {
    createGame: createGame,
    getWave: getWave,
    getNode: getNode,
    getTotalAttacks: getTotalAttacks,
    remainingTraps: remainingTraps,
    toggleTrap: toggleTrap,
    resolveWave: resolveWave,
    advanceWave: advanceWave,
    accuracy: accuracy,
    getRank: getRank,
    getFlag: getFlag
  };

  root.SpideyEngine = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
