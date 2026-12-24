/*
 * SPIDEYPOT — app.js
 * ------------------------------------------------------------------
 * This is the "director" of the game. It connects the rulebook
 * (engine.js) to the screen (index.html + styles.css).
 *
 * Its jobs:
 *   1. Show and hide the four screens: home, game, victory, defeat.
 *   2. Build the server cards and the threat feed from data.js.
 *   3. Run the countdown timer.
 *   4. Show the after-action report, sounds, confetti and the flag.
 *   5. Remember settings and the best score in localStorage.
 */
(function () {
  'use strict';

  const DATA = window.SpideyData;
  const Engine = window.SpideyEngine;
  const Sound = window.SpideySound;
  const STORAGE_KEY = 'spideypot-save-v1';
  const SHARE_URL = 'https://arisef286-glitch.github.io/spideypot/';
  const reduceMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* Tiny helpers to find elements and make safe text. */
  function $(id) {
    return document.getElementById(id);
  }

  function formatNumber(value) {
    return Number(value).toLocaleString('en-US');
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name, extraClass) {
    return '<svg class="icon ' + (extraClass || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>';
  }

  /* Everything that changes while the app is open lives in "state". */
  const state = {
    screen: 'home',
    game: null,
    timeLeft: 0,
    paused: false,
    helpOpen: false,
    resultOpen: false,
    resolving: false,
    resultTimers: [],
    tickTimer: null,
    expiredNotified: false,
    lastTick: 0,
    lastSecond: 0,
    lastFocused: null,
    toastTimer: null,
    shakeTimer: null,
    flagTimer: null,
    flagTimers: [],
    confettiFrame: null,
    confettiTimeout: null,
    shown: { shield: 100, score: 0, combo: 0 }
  };

  /* These preferences survive a page reload (stored on this device). */
  const prefs = {
    sound: true,
    chill: false,
    bestScore: 0
  };

  /* Collect the page elements once, so we do not search again and again. */
  const el = {
    brandHome: $('brand-home'),
    soundToggle: $('sound-toggle'),
    soundIcon: $('sound-icon'),
    helpOpen: $('help-open'),
    topBestChip: $('top-best-chip'),
    topBest: $('top-best'),
    screens: {
      home: $('screen-home'),
      game: $('screen-game'),
      victory: $('screen-victory'),
      defeat: $('screen-defeat')
    },
    startBtn: $('start-btn'),
    homeHelpBtn: $('home-help-btn'),
    chillToggle: $('chill-toggle'),
    homeBest: $('home-best'),
    homeBestScore: $('home-best-score'),
    hudWave: $('hud-wave'),
    hudWaveName: $('hud-wave-name'),
    shieldFill: $('shield-fill'),
    hudShield: $('hud-shield'),
    hudScore: $('hud-score'),
    hudCombo: $('hud-combo'),
    hudStreak: document.querySelector('.hud-streak'),
    pauseBtn: $('pause-btn'),
    pauseIcon: $('pause-icon'),
    waveTitle: $('wave-title'),
    waveSubtitle: $('wave-subtitle'),
    threatCount: $('threat-count'),
    threatFeed: $('threat-feed'),
    trapPips: $('trap-pips'),
    trapMeterHint: $('trap-meter-hint'),
    trapMeter: document.querySelector('.trap-meter'),
    fieldTip: $('field-tip'),
    timerRow: $('timer-row'),
    timerLabel: $('timer-label'),
    timerText: $('timer-text'),
    timerTrack: $('timer-track'),
    timerFill: $('timer-fill'),
    nodeGrid: $('node-grid'),
    pauseOverlay: $('pause-overlay'),
    pauseResume: $('pause-resume'),
    actionHint: $('action-hint'),
    launchBtn: $('launch-btn'),
    flagText: $('flag-text'),
    victoryBlurb: $('victory-blurb'),
    victoryRank: $('victory-rank'),
    victoryRankLine: $('victory-rank-line'),
    victoryScore: $('victory-score'),
    victoryShield: $('victory-shield'),
    victoryCatches: $('victory-catches'),
    victoryStreak: $('victory-streak'),
    victoryAgainBtn: $('victory-again-btn'),
    shareBtn: $('share-btn'),
    victoryHomeBtn: $('victory-home-btn'),
    defeatScore: $('defeat-score'),
    defeatWaves: $('defeat-waves'),
    defeatCatches: $('defeat-catches'),
    defeatAccuracy: $('defeat-accuracy'),
    defeatRetryBtn: $('defeat-retry-btn'),
    defeatHomeBtn: $('defeat-home-btn'),
    helpModal: $('help-modal'),
    helpClose: $('help-close'),
    helpGotIt: $('help-gotit'),
    resultModal: $('result-modal'),
    resultCard: document.querySelector('#result-modal .modal-card'),
    resultTitle: $('result-title'),
    resultSub: $('result-sub'),
    resultRows: $('result-rows'),
    resultSummary: $('result-summary'),
    resultPoints: $('result-points'),
    resultShield: $('result-shield'),
    resultStreak: $('result-streak'),
    resultContinue: $('result-continue'),
    confetti: $('confetti'),
    toast: $('toast'),
    announcer: $('sr-announcer')
  };

  /* ================================================================
     SAVED PREFERENCES
     ================================================================ */
  function loadPrefs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (typeof saved.sound === 'boolean') {
          prefs.sound = saved.sound;
        }
        if (typeof saved.chill === 'boolean') {
          prefs.chill = saved.chill;
        }
        if (typeof saved.bestScore === 'number' && Number.isFinite(saved.bestScore)) {
          prefs.bestScore = Math.max(0, Math.floor(saved.bestScore));
        }
      }
    } catch (error) {
      // Private browsing or file:// can block storage. The game still works!
    }
    Sound.setEnabled(prefs.sound);
    el.chillToggle.checked = prefs.chill;
    renderSoundUi();
    renderBest();
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (error) {
      // If storage is blocked, settings simply last until the page closes.
    }
  }

  function renderBest() {
    const hasBest = prefs.bestScore > 0;
    el.homeBest.hidden = !hasBest;
    el.topBestChip.hidden = state.screen === 'home' || !hasBest;
    if (hasBest) {
      el.homeBestScore.textContent = formatNumber(prefs.bestScore);
      el.topBest.textContent = formatNumber(prefs.bestScore);
    }
  }

  /* Returns true when this run beat the old best score. */
  function updateBestScore() {
    if (!state.game) {
      return false;
    }
    if (state.game.score > prefs.bestScore) {
      prefs.bestScore = state.game.score;
      savePrefs();
      renderBest();
      return true;
    }
    return false;
  }

  /* ================================================================
     SOUND BUTTON
     ================================================================ */
  function renderSoundUi() {
    el.soundIcon.setAttribute('href', prefs.sound ? '#i-sound-on' : '#i-sound-off');
    el.soundToggle.setAttribute('aria-pressed', String(prefs.sound));
    el.soundToggle.setAttribute('aria-label', prefs.sound ? 'Turn sound off' : 'Turn sound on');
    el.soundToggle.classList.toggle('is-muted', !prefs.sound);
  }

  function toggleSound() {
    prefs.sound = !prefs.sound;
    Sound.setEnabled(prefs.sound);
    savePrefs();
    renderSoundUi();
    if (prefs.sound) {
      Sound.unlock();
      Sound.play('click');
      showToast('Sound on. Your spider-sense can hear again!');
    } else {
      showToast('Sound muted.');
    }
  }

  /* ================================================================
     SMALL FEEDBACK HELPERS: toast and screen-reader messages
     ================================================================ */
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('is-visible');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      el.toast.classList.remove('is-visible');
    }, 2600);
  }

  function announce(message) {
    el.announcer.textContent = message;
  }

  /* ================================================================
     SCREENS
     ================================================================ */
  function showScreen(name) {
    Object.keys(el.screens).forEach(function (key) {
      el.screens[key].classList.toggle('hidden', key !== name);
    });
    state.screen = name;
    document.body.dataset.screen = name;
    renderBest();
    window.scrollTo(0, 0);
  }

  function goHome() {
    Sound.play('click');
    resetRoundUi();
    state.game = null;
    showScreen('home');
    announce('SpideyPot home screen.');
  }

  /* ================================================================
     BUILDING THE SERVER CARDS (only once)
     ================================================================ */
  function buildNodes() {
    el.nodeGrid.innerHTML = DATA.NODES.map(function (node, index) {
      const key = index + 1;
      const label = 'Server ' + key + ': ' + node.name + ', ' + node.service + ' on port ' + node.port +
        '. ' + node.blurb + '. Press ' + key + ' to arm or remove a honeypot.';
      return (
        '<button type="button" class="node-card" data-node="' + node.id + '" style="--node-color:' + node.color + '; --card-index:' + index + '" ' +
          'aria-pressed="false" aria-label="' + escapeHtml(label) + '">' +
          '<span class="node-web-bg" aria-hidden="true">' +
            '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.4">' +
              '<path d="M120 0L0 88M120 0L35 120M120 0L100 120M120 0L0 46M120 0L120 110M120 0L0 120"/>' +
              '<path d="M102 0Q94 24 72 32M82 0Q68 48 28 60M58 0Q42 70 0 86M34 0Q24 44 0 52"/>' +
            '</svg>' +
          '</span>' +
          '<span class="node-top">' +
            '<span class="node-index">' + key + '</span>' +
            '<span class="node-service">' + escapeHtml(node.service) + ' <b>:' + node.port + '</b></span>' +
          '</span>' +
          '<span class="node-mid">' +
            '<span class="node-icon">' + icon(node.icon) + '</span>' +
            '<span class="node-copy">' +
              '<span class="node-name">' + escapeHtml(node.name) + '</span>' +
              '<span class="node-blurb">' + escapeHtml(node.blurb) + '</span>' +
            '</span>' +
          '</span>' +
          '<span class="node-foot">' +
            '<span class="node-state node-state--real"><i></i> REAL SERVER</span>' +
            '<span class="node-state node-state--armed">' + icon('web') + ' HONEYPOT ARMED</span>' +
          '</span>' +
        '</button>'
      );
    }).join('');
  }

  function getNodeCards() {
    return Array.prototype.slice.call(el.nodeGrid.querySelectorAll('.node-card'));
  }

  function clearNodeMarks() {
    getNodeCards().forEach(function (card) {
      card.classList.remove('is-result-caught', 'is-result-breached');
    });
  }

  function markNodeResult(nodeId, caught) {
    const card = el.nodeGrid.querySelector('.node-card[data-node="' + nodeId + '"]');
    if (card) {
      card.classList.add(caught ? 'is-result-caught' : 'is-result-breached');
    }
  }

  function renderNodes() {
    if (!state.game) {
      return;
    }
    const planning = state.game.phase === 'planning' && !state.resolving;
    const noTrapsLeft = Engine.remainingTraps(state.game) <= 0;
    el.nodeGrid.classList.toggle('is-locked', !planning);
    el.nodeGrid.classList.toggle('is-full', noTrapsLeft);

    getNodeCards().forEach(function (card) {
      const trapped = state.game.trapped.indexOf(card.dataset.node) !== -1;
      card.classList.toggle('is-trapped', trapped);
      card.setAttribute('aria-pressed', String(trapped));
    });
  }

  /* ================================================================
     RENDERING THE GAME SCREEN
     ================================================================ */
  function renderThreatFeed(wave) {
    el.threatFeed.innerHTML = wave.attacks.map(function (attack, index) {
      const status = attack.critical
        ? '<span class="crit-tag">' + icon('alert') + ' CRITICAL &middot; &minus;30</span>'
        : '<span class="dmg-tag">&minus;20 shield if missed</span>';
      return (
        '<article class="threat' + (attack.critical ? ' threat--critical' : '') + '" style="--delay:' + (index * 70) + 'ms">' +
          '<div class="threat-top">' +
            '<span class="bot-tag">' + icon('bot') + ' ' + escapeHtml(attack.bot) + '</span>' +
            status +
          '</div>' +
          '<p class="threat-clue">' + escapeHtml(attack.clue) + '</p>' +
        '</article>'
      );
    }).join('');
  }

  function renderHud(values) {
    if (!state.game) {
      return;
    }
    const shown = values || {
      shield: state.game.shield,
      score: state.game.score,
      combo: state.game.combo
    };
    const wave = Engine.getWave(state.game);
    const shieldPercent = Math.max(0, Math.min(100, shown.shield));

    el.hudWave.innerHTML = wave.number + '<span>/' + DATA.WAVES.length + '</span>';
    el.hudWaveName.textContent = wave.title;
    el.hudShield.textContent = String(shown.shield);
    el.shieldFill.style.width = shieldPercent + '%';
    el.shieldFill.classList.toggle('is-low', shown.shield <= 30);
    el.shieldFill.classList.toggle('is-mid', shown.shield > 30 && shown.shield <= 60);
    el.hudScore.textContent = formatNumber(shown.score);
    el.hudCombo.textContent = '\u00d7' + shown.combo;
    el.hudStreak.classList.toggle('is-hot', shown.combo >= 3);
  }

  function renderTraps() {
    if (!state.game) {
      return;
    }
    const wave = Engine.getWave(state.game);
    const used = state.game.trapped.length;
    const total = wave.traps;
    const left = total - used;

    let pips = '';
    for (let i = 0; i < total; i += 1) {
      pips += '<span class="trap-pip' + (i < used ? ' is-used' : '') + '">' + icon('web') + '</span>';
    }
    el.trapPips.innerHTML = pips;

    if (used === 0) {
      el.trapMeterHint.textContent = total + ' left \u2014 click a card to arm';
      el.actionHint.textContent = 'Pick a server card to arm your first honeypot.';
    } else if (left === 0) {
      el.trapMeterHint.textContent = 'All ' + total + ' traps armed \u2014 remove one to move it';
      el.actionHint.textContent = 'All traps are armed. Spring the web when you are ready!';
    } else {
      el.trapMeterHint.textContent = used + ' armed, ' + left + ' left';
      el.actionHint.textContent = used + ' of ' + total + ' traps armed. Arm ' + left + ' more, or spring the web now.';
    }
  }

  function updateControls() {
    if (!state.game) {
      el.pauseBtn.disabled = true;
      el.launchBtn.disabled = true;
      return;
    }
    const planning = state.game.phase === 'planning' && state.screen === 'game';
    const canPause = planning && !state.resolving && !state.helpOpen;
    el.pauseBtn.disabled = !canPause;
    el.pauseIcon.setAttribute('href', state.paused ? '#i-play' : '#i-pause');
    el.pauseBtn.setAttribute('aria-label', state.paused ? 'Resume timer' : 'Pause timer');
    el.pauseBtn.title = state.paused ? 'Resume timer (P)' : 'Pause timer (P)';

    el.launchBtn.disabled = !planning || state.resolving || state.paused || state.helpOpen || state.game.trapped.length === 0;
    el.pauseOverlay.classList.toggle('hidden', !(state.paused && planning && !state.resolving));
  }

  function renderTimer() {
    if (!state.game) {
      return;
    }
    const wave = Engine.getWave(state.game);
    const chill = state.game.mode === 'chill';
    el.timerRow.classList.toggle('is-chill', chill);

    if (chill) {
      el.timerLabel.textContent = 'CHILL MODE';
      el.timerText.textContent = '\u221e';
      el.timerFill.style.width = '100%';
      el.timerFill.classList.remove('is-warning', 'is-danger');
      el.timerRow.classList.remove('is-warning', 'is-danger');
      el.timerTrack.removeAttribute('aria-valuenow');
      el.timerTrack.setAttribute('aria-valuetext', 'No timer in Chill Mode');
      return;
    }

    const seconds = Math.max(0, Math.ceil(state.timeLeft));
    const percent = Math.max(0, Math.min(100, (state.timeLeft / wave.timeLimit) * 100));
    el.timerLabel.textContent = 'THREAT WINDOW';
    el.timerText.textContent = '0:' + String(seconds).padStart(2, '0');
    el.timerFill.style.width = percent + '%';
    el.timerFill.classList.toggle('is-warning', seconds <= 15 && seconds > 8);
    el.timerFill.classList.toggle('is-danger', seconds <= 8);
    el.timerRow.classList.toggle('is-warning', seconds <= 15 && seconds > 8);
    el.timerRow.classList.toggle('is-danger', seconds <= 8);
    el.timerTrack.setAttribute('aria-valuemax', String(wave.timeLimit));
    el.timerTrack.setAttribute('aria-valuenow', String(seconds));
    el.timerTrack.setAttribute('aria-valuetext', seconds + ' seconds left');
  }

  function renderGameFull() {
    if (!state.game) {
      return;
    }
    const wave = Engine.getWave(state.game);
    clearNodeMarks();
    el.waveTitle.textContent = wave.title;
    el.waveSubtitle.textContent = wave.subtitle;
    el.threatCount.textContent = wave.attacks.length + (wave.attacks.length === 1 ? ' attack' : ' attacks');
    el.fieldTip.textContent = wave.tip;
    renderThreatFeed(wave);
    renderHud();
    renderTraps();
    renderNodes();
    updateControls();
    renderTimer();
  }

  /* ================================================================
     TIMER
     ================================================================ */
  function startTimer() {
    window.clearInterval(state.tickTimer);
    state.timeLeft = Engine.getWave(state.game).timeLimit;
    state.lastTick = performance.now();
    state.lastSecond = Math.ceil(state.timeLeft);
    state.paused = false;
    state.expiredNotified = false;
    state.tickTimer = window.setInterval(tick, 100);
    renderTimer();
    updateControls();
  }

  function tick() {
    if (!state.game || state.screen !== 'game' || state.game.phase !== 'planning' || state.resolving) {
      return;
    }
    const now = performance.now();
    const elapsed = (now - state.lastTick) / 1000;
    state.lastTick = now;

    if (state.paused || state.helpOpen || state.game.mode === 'chill') {
      return;
    }

    state.timeLeft = Math.max(0, state.timeLeft - elapsed);
    const seconds = Math.ceil(state.timeLeft);
    if (seconds !== state.lastSecond) {
      state.lastSecond = seconds;
      if (seconds <= 5 && seconds > 0) {
        Sound.play('tick');
      }
    }
    renderTimer();

    if (state.timeLeft <= 0) {
      if (state.game.trapped.length > 0) {
        launchWave(true);
      } else if (!state.expiredNotified) {
        // Time ran out before any trap was armed. Stay friendly: ask the
        // player to arm one honeypot, then the wave launches automatically.
        state.expiredNotified = true;
        Sound.play('deny');
        showToast('Time\u2019s up! Arm one honeypot to spring the web.');
        announce('Time is up. Arm one honeypot to spring the web.');
      }
    }
  }

  /* ================================================================
     STARTING A GAME
     ================================================================ */
  function resetRoundUi() {
    window.clearInterval(state.tickTimer);
    state.tickTimer = null;
    clearResultTimers();
    clearFlagReveal();
    stopConfetti();
    state.paused = false;
    state.resolving = false;
    state.resultOpen = false;
    state.helpOpen = false;
    el.resultModal.classList.add('hidden');
    el.helpModal.classList.add('hidden');
    el.pauseOverlay.classList.add('hidden');
    document.body.classList.remove('modal-open');
  }

  function startGame() {
    Sound.unlock();
    Sound.play('click');
    resetRoundUi();
    state.game = Engine.createGame({ mode: prefs.chill ? 'chill' : 'timed' });
    state.shown = { shield: state.game.shield, score: state.game.score, combo: state.game.combo };
    showScreen('game');
    renderGameFull();
    startTimer();
    const wave = Engine.getWave(state.game);
    announce('Wave ' + wave.number + ' of ' + DATA.WAVES.length + ': ' + wave.title + '. ' + wave.attacks.length + ' attacks incoming.');
  }

  /* ================================================================
     ARMING TRAPS
     ================================================================ */
  function handleNodeClick(nodeId) {
    if (!state.game || state.screen !== 'game' || state.game.phase !== 'planning' ||
        state.resolving || state.paused || state.resultOpen || state.helpOpen) {
      return;
    }
    const result = Engine.toggleTrap(state.game, nodeId);
    if (!result.ok) {
      if (result.reason === 'no-traps-left') {
        Sound.play('deny');
        showToast('All web traps are armed. Click an armed server to free one up first!');
        el.trapMeter.classList.remove('is-shaking');
        // A tiny timeout restarts the CSS animation when clicked again quickly.
        window.clearTimeout(state.shakeTimer);
        state.shakeTimer = window.setTimeout(function () {
          el.trapMeter.classList.add('is-shaking');
        }, 0);
      }
      return;
    }

    const node = Engine.getNode(nodeId);
    const left = Engine.remainingTraps(state.game);
    if (result.action === 'placed') {
      Sound.play('trap');
      showToast('Honeypot armed on ' + node.name + '. ' + left + ' trap' + (left === 1 ? '' : 's') + ' left.');
      announce('Honeypot armed on ' + node.name + '. ' + left + ' traps left.');
    } else {
      Sound.play('untrap');
      showToast('Honeypot removed from ' + node.name + '.');
      announce('Honeypot removed from ' + node.name + '.');
    }
    renderTraps();
    renderNodes();
    updateControls();
  }

  /* ================================================================
     PAUSE
     ================================================================ */
  function setPaused(value, options) {
    const opts = options || {};
    if (!state.game || state.screen !== 'game' || state.game.phase !== 'planning' || state.resolving) {
      return;
    }
    const next = Boolean(value);
    if (state.paused === next) {
      return;
    }
    state.paused = next;
    state.lastTick = performance.now();
    updateControls();
    renderNodes();
    if (next) {
      announce('Timer paused.');
      if (!opts.silent) {
        el.pauseResume.focus({ preventScroll: true });
      }
    } else {
      announce('Timer running.');
      if (!opts.silent) {
        el.pauseBtn.focus({ preventScroll: true });
      }
    }
  }

  /* ================================================================
     LAUNCHING A WAVE + AFTER-ACTION REPORT
     ================================================================ */
  function launchWave(auto) {
    if (!state.game || state.game.phase !== 'planning' || state.screen !== 'game' ||
        state.resolving || state.paused || state.helpOpen) {
      return;
    }
    if (state.game.trapped.length === 0) {
      if (!auto) {
        Sound.play('deny');
        showToast('Arm at least one honeypot before springing the web!');
      }
      return;
    }

    window.clearInterval(state.tickTimer);
    state.tickTimer = null;
    state.resolving = true;
    state.paused = false;
    state.shown = { shield: state.game.shield, score: state.game.score, combo: state.game.combo };
    Sound.unlock();
    Sound.play('launch');

    const report = Engine.resolveWave(state.game);
    updateControls();
    renderNodes();
    showResult(report);
  }

  function clearResultTimers() {
    state.resultTimers.forEach(function (timer) {
      window.clearTimeout(timer);
    });
    state.resultTimers = [];
  }

  function showResult(report) {
    state.resultOpen = true;
    state.resolving = true;
    document.body.classList.add('modal-open');

    el.resultTitle.textContent = 'WAVE ' + report.waveNumber + ' REPORT';
    el.resultSub.textContent = report.breaches === 0
      ? 'Clean sweep! Every bot landed in a honeypot.'
      : report.catches + ' trapped, ' + report.breaches + ' broke through. Here is what happened.';
    el.resultRows.innerHTML = '';
    el.resultSummary.classList.add('hidden');
    el.resultSummary.classList.remove('is-popping');
    el.resultPoints.textContent = '+0';
    el.resultShield.textContent = String(state.shown.shield);
    el.resultStreak.textContent = '\u00d7' + state.shown.combo;
    el.resultContinue.disabled = true;
    el.resultContinue.textContent = 'RESOLVING\u2026';
    el.resultModal.classList.remove('hidden');
    el.resultCard.focus({ preventScroll: true });

    const step = reduceMotion ? 90 : 600;
    const bonusStep = reduceMotion ? 60 : 380;
    let delay = reduceMotion ? 60 : 420;

    report.entries.forEach(function (entry) {
      const timer = window.setTimeout(function () {
        appendResultRow(entry);
        state.shown = { shield: entry.shieldAfter, score: entry.scoreAfter, combo: entry.comboAfter };
        renderHud(state.shown);
        markNodeResult(entry.nodeId, entry.caught);
        if (entry.caught) {
          Sound.play('catch');
          announce('Caught ' + entry.bot + ' at ' + entry.nodeName + '. ' + entry.points + ' points.');
        } else {
          Sound.play('breach');
          announce('Breach at ' + entry.nodeName + '. ' + (entry.critical ? 30 : 20) + ' shield lost.');
        }
      }, delay);
      state.resultTimers.push(timer);
      delay += step;
    });

    const finishTimer = window.setTimeout(function () {
      if (report.bonus > 0) {
        appendBonusRow(report.bonus);
      }
      state.shown = { shield: report.shieldAfter, score: report.scoreAfter, combo: state.game.combo };
      renderHud(state.shown);

      el.resultPoints.textContent = '+' + formatNumber(report.pointsEarned);
      el.resultShield.textContent = String(report.shieldAfter);
      el.resultStreak.textContent = '\u00d7' + state.game.combo;
      el.resultSummary.classList.remove('hidden');
      el.resultSummary.classList.add('is-popping');

      let continueLabel = 'CONTINUE';
      if (report.phase === 'waveClear') {
        continueLabel = (report.waveNumber >= DATA.WAVES.length - 1) ? 'FACE THE FINAL WAVE' : 'NEXT WAVE';
      } else if (report.phase === 'victory') {
        continueLabel = 'UNLOCK THE HIDDEN FLAG';
      } else if (report.phase === 'defeat') {
        continueLabel = 'SEE WHAT HAPPENED';
      }
      el.resultContinue.innerHTML = escapeHtml(continueLabel) + ' ' + icon('arrow-right');
      el.resultContinue.disabled = false;
      el.resultContinue.focus({ preventScroll: true });
    }, delay + bonusStep);
    state.resultTimers.push(finishTimer);
  }

  function appendResultRow(entry) {
    const row = document.createElement('div');
    row.className = 'result-row ' + (entry.caught ? 'result-row--caught' : 'result-row--breached');
    const delta = entry.caught
      ? '+' + formatNumber(entry.points)
      : '\u2212' + (entry.critical ? 30 : 20);
    const deltaLabel = entry.caught ? 'pts' : 'shield';
    const verdict = entry.caught ? 'TRAPPED' : 'BREACHED';
    const tag = entry.critical ? ' &middot; CRITICAL' : '';

    row.innerHTML =
      '<span class="result-icon">' + icon(entry.caught ? 'check' : 'x') + '</span>' +
      '<span class="result-text">' +
        '<span class="result-target">' + escapeHtml(entry.nodeName) + ' <small>' + escapeHtml(entry.service) + ' :' + entry.port + '</small></span>' +
        '<span class="result-bot">' + icon('bot') + ' ' + escapeHtml(entry.bot) + tag + '</span>' +
      '</span>' +
      '<span class="result-verdict">' + verdict + '</span>' +
      '<span class="result-delta"><strong>' + delta + '</strong><small>' + deltaLabel + '</small></span>';

    el.resultRows.appendChild(row);
    el.resultRows.scrollTop = el.resultRows.scrollHeight;
  }

  function appendBonusRow(bonus) {
    const row = document.createElement('div');
    row.className = 'result-bonus';
    row.innerHTML = icon('star') + ' <span>PERFECT WAVE BONUS</span> <strong>+' + formatNumber(bonus) + '</strong>';
    el.resultRows.appendChild(row);
    el.resultRows.scrollTop = el.resultRows.scrollHeight;
  }

  function continueFromResult() {
    if (el.resultContinue.disabled || !state.game) {
      return;
    }
    clearResultTimers();
    el.resultModal.classList.add('hidden');
    document.body.classList.remove('modal-open');
    state.resultOpen = false;
    state.resolving = false;
    Sound.play('click');

    const phase = state.game.phase;
    if (phase === 'waveClear') {
      const nextWave = Engine.advanceWave(state.game);
      renderGameFull();
      startTimer();
      const firstCard = el.nodeGrid.querySelector('.node-card');
      if (firstCard) {
        firstCard.focus({ preventScroll: true });
      }
      announce('Wave ' + nextWave.number + ' of ' + DATA.WAVES.length + ': ' + nextWave.title + '. ' + nextWave.attacks.length + ' attacks incoming.');
    } else if (phase === 'victory') {
      showVictory();
    } else {
      showDefeat();
    }
  }

  /* ================================================================
     VICTORY SCREEN + THE HIDDEN FLAG
     ================================================================ */
  function showVictory() {
    window.clearInterval(state.tickTimer);
    state.tickTimer = null;
    const game = state.game;
    const flag = Engine.getFlag();
    const rank = Engine.getRank(game);
    const isNewBest = updateBestScore();

    el.victoryRank.textContent = rank.title;
    el.victoryRankLine.textContent = rank.line;
    el.victoryScore.textContent = formatNumber(game.score);
    el.victoryShield.textContent = String(game.shield);
    el.victoryCatches.textContent = game.catches + '/' + Engine.getTotalAttacks();
    el.victoryStreak.textContent = '\u00d7' + game.bestCombo;
    el.victoryBlurb.textContent = isNewBest
      ? 'New best score! The city is safe, the bots are stuck in your web, and the flag is yours.'
      : 'The city is safe, the bots are stuck in your web, and the flag is yours.';

    showScreen('victory');
    Sound.play('win');
    revealFlag(flag);
    announce('Victory! The hidden flag is ' + flag + '. Rank: ' + rank.title + '.');

    window.clearTimeout(state.confettiTimeout);
    state.confettiTimeout = window.setTimeout(function () {
      launchConfetti(4200);
    }, reduceMotion ? 0 : 250);
  }

  function clearFlagReveal() {
    if (state.flagTimer) {
      window.clearInterval(state.flagTimer);
      state.flagTimer = null;
    }
    state.flagTimers.forEach(function (timer) {
      window.clearTimeout(timer);
    });
    state.flagTimers = [];
  }

  /* The flag is never written in the HTML. It is decoded by engine.js
   * and "decrypted" on screen one letter at a time. */
  function revealFlag(flag) {
    clearFlagReveal();
    el.flagText.classList.remove('is-revealed');

    if (reduceMotion) {
      el.flagText.textContent = flag;
      el.flagText.classList.add('is-revealed');
      return;
    }

    const noise = '!@#$%&?<>[]{}=+*';
    let tickNumber = 0;
    el.flagText.textContent = '';

    state.flagTimer = window.setInterval(function () {
      tickNumber += 1;
      const revealed = Math.floor(tickNumber * 1.25);
      let text = '';
      for (let i = 0; i < flag.length; i += 1) {
        if (flag[i] === ' ') {
          text += ' ';
        } else if (i < revealed) {
          text += flag[i];
        } else {
          text += noise[Math.floor(Math.random() * noise.length)];
        }
      }
      el.flagText.textContent = text;

      if (revealed >= flag.length) {
        window.clearInterval(state.flagTimer);
        state.flagTimer = null;
        el.flagText.textContent = flag;
        el.flagText.classList.add('is-revealed');
        launchConfetti(2600);
      }
    }, 42);
  }

  /* ================================================================
     DEFEAT SCREEN
     ================================================================ */
  function showDefeat() {
    window.clearInterval(state.tickTimer);
    state.tickTimer = null;
    const game = state.game;
    updateBestScore();

    el.defeatScore.textContent = formatNumber(game.score);
    el.defeatWaves.textContent = game.waveIndex + '/' + DATA.WAVES.length;
    el.defeatCatches.textContent = game.catches + '/' + game.attacksSeen;
    el.defeatAccuracy.textContent = Engine.accuracy(game) + '%';

    showScreen('defeat');
    Sound.play('lose');
    announce('Defeat. The city shield reached zero on wave ' + (game.waveIndex + 1) + '. Press Retry Mission to try again.');
  }

  /* ================================================================
     SHARE RESULT
     ================================================================ */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      // Fall through to the old-fashioned copy method below.
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch (error) {
      return false;
    }
  }

  async function shareResult() {
    if (!state.game) {
      return;
    }
    const rank = Engine.getRank(state.game);
    const message = 'I defended the city in SPIDEYPOT! Score: ' + formatNumber(state.game.score) +
      ' | Rank: ' + rank.title + ' | City shield: ' + state.game.shield +
      ' | Bots trapped: ' + state.game.catches + '/' + Engine.getTotalAttacks() +
      '. Can you unlock the hidden flag? ' + SHARE_URL;
    const ok = await copyText(message);
    if (ok) {
      Sound.play('click');
      showToast('Result copied! Challenge a friend to beat your score.');
    } else {
      showToast('Could not copy automatically. You can copy the score from the screen!');
    }
  }

  /* ================================================================
     CONFETTI (drawn on a canvas with JavaScript)
     ================================================================ */
  const CONFETTI_COLORS = ['#e62429', '#1e5bff', '#ffd447', '#ffffff', '#4dc7ff', '#ff6464'];

  function drawConfettiPiece(ctx, piece) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rotation);
    ctx.fillStyle = piece.color;

    if (piece.shape === 'web') {
      ctx.strokeStyle = piece.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.moveTo(0, -7);
      ctx.lineTo(0, 7);
      ctx.moveTo(-5, -5);
      ctx.lineTo(5, 5);
      ctx.moveTo(5, -5);
      ctx.lineTo(-5, 5);
      ctx.stroke();
    } else {
      ctx.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
    }
    ctx.restore();
  }

  function stopConfetti() {
    window.clearTimeout(state.confettiTimeout);
    state.confettiTimeout = null;
    if (state.confettiFrame) {
      window.cancelAnimationFrame(state.confettiFrame);
      state.confettiFrame = null;
    }
    const ctx = el.confetti.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, el.confetti.width, el.confetti.height);
    }
  }

  function launchConfetti(duration) {
    if (reduceMotion || !el.confetti) {
      return;
    }
    stopConfetti();

    const canvas = el.confetti;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.max(70, Math.min(170, Math.floor(width / 8)));
    const pieces = [];
    for (let i = 0; i < count; i += 1) {
      pieces.push({
        x: Math.random() * width,
        y: -30 - Math.random() * height * 0.75,
        width: 6 + Math.random() * 8,
        height: 10 + Math.random() * 9,
        vx: (Math.random() - 0.5) * 1.7,
        vy: 2.2 + Math.random() * 3.2,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        sway: Math.random() * Math.PI * 2,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        shape: Math.random() < 0.18 ? 'web' : 'rect'
      });
    }

    const started = performance.now();
    function frame(now) {
      const age = now - started;
      ctx.clearRect(0, 0, width, height);
      pieces.forEach(function (piece) {
        piece.x += piece.vx + Math.sin(now / 650 + piece.sway) * 0.8;
        piece.y += piece.vy;
        piece.rotation += piece.vr;
        if (piece.y > height + 30) {
          piece.y = -25;
          piece.x = Math.random() * width;
        }
        drawConfettiPiece(ctx, piece);
      });

      if (age < duration) {
        state.confettiFrame = window.requestAnimationFrame(frame);
      } else {
        stopConfetti();
      }
    }
    state.confettiFrame = window.requestAnimationFrame(frame);
  }

  /* ================================================================
     HOW TO PLAY MODAL
     ================================================================ */
  function openHelp() {
    if (state.helpOpen || state.resultOpen) {
      return;
    }
    Sound.play('click');
    state.helpOpen = true;
    state.lastFocused = document.activeElement;
    state.lastTick = performance.now();
    el.helpModal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    updateControls();
    el.helpClose.focus({ preventScroll: true });
  }

  function closeHelp() {
    if (!state.helpOpen) {
      return;
    }
    state.helpOpen = false;
    el.helpModal.classList.add('hidden');
    if (!state.resultOpen) {
      document.body.classList.remove('modal-open');
    }
    state.lastTick = performance.now();
    updateControls();
    Sound.play('click');
    if (state.lastFocused && typeof state.lastFocused.focus === 'function' && document.contains(state.lastFocused)) {
      state.lastFocused.focus({ preventScroll: true });
    }
    state.lastFocused = null;
  }

  /* ================================================================
     KEYBOARD SHORTCUTS + FOCUS TRAP
     ================================================================ */
  function activeModal() {
    if (state.helpOpen) {
      return el.helpModal;
    }
    if (state.resultOpen) {
      return el.resultModal;
    }
    return null;
  }

  function handleKeydown(event) {
    // Escape closes the help modal or pauses/unpauses during planning.
    if (event.key === 'Escape') {
      if (state.helpOpen) {
        event.preventDefault();
        closeHelp();
      } else if (!state.resultOpen && state.screen === 'game' && state.game &&
                 state.game.phase === 'planning' && !state.resolving) {
        setPaused(!state.paused);
      }
      return;
    }

    // Keep Tab inside an open pop-up so keyboard users never get lost.
    if (event.key === 'Tab') {
      const modal = activeModal();
      if (!modal) {
        return;
      }
      const focusable = Array.prototype.slice.call(
        modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter(function (node) {
        return node.offsetParent !== null;
      });
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    if (state.helpOpen || state.resultOpen) {
      return;
    }
    if (state.screen !== 'game' || !state.game || state.game.phase !== 'planning' || state.resolving) {
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) {
      return;
    }

    if (/^[1-6]$/.test(event.key)) {
      const node = DATA.NODES[Number(event.key) - 1];
      if (node) {
        event.preventDefault();
        handleNodeClick(node.id);
      }
    } else if (event.key.toLowerCase() === 'p') {
      event.preventDefault();
      setPaused(!state.paused);
    }
  }

  /* ================================================================
     EVENT WIRING
     ================================================================ */
  function bindEvents() {
    el.brandHome.addEventListener('click', goHome);
    el.startBtn.addEventListener('click', startGame);
    el.homeHelpBtn.addEventListener('click', openHelp);
    el.helpOpen.addEventListener('click', openHelp);
    el.helpClose.addEventListener('click', closeHelp);
    el.helpGotIt.addEventListener('click', closeHelp);
    el.helpModal.addEventListener('click', function (event) {
      if (event.target === el.helpModal) {
        closeHelp();
      }
    });

    el.soundToggle.addEventListener('click', toggleSound);
    el.chillToggle.addEventListener('change', function () {
      prefs.chill = el.chillToggle.checked;
      savePrefs();
      Sound.unlock();
      Sound.play('click');
      showToast(prefs.chill ? 'Chill Mode on. Take all the time you need, hero.' : 'Chill Mode off. The countdown is back!');
    });

    el.nodeGrid.addEventListener('click', function (event) {
      const card = event.target.closest('.node-card');
      if (card) {
        handleNodeClick(card.dataset.node);
      }
    });

    el.launchBtn.addEventListener('click', function () {
      launchWave(false);
    });
    el.pauseBtn.addEventListener('click', function () {
      setPaused(!state.paused);
    });
    el.pauseResume.addEventListener('click', function () {
      setPaused(false);
    });
    el.resultContinue.addEventListener('click', continueFromResult);

    el.victoryAgainBtn.addEventListener('click', startGame);
    el.defeatRetryBtn.addEventListener('click', startGame);
    el.victoryHomeBtn.addEventListener('click', goHome);
    el.defeatHomeBtn.addEventListener('click', goHome);
    el.shareBtn.addEventListener('click', shareResult);

    document.addEventListener('keydown', handleKeydown);

    // Auto-pause when the player switches tabs or apps mid-wave.
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.screen === 'game' && state.game &&
          state.game.phase === 'planning' && !state.resolving && !state.paused && !state.helpOpen) {
        setPaused(true, { silent: true });
      }
    });

    // Browsers need one real click or tap before they allow audio.
    document.addEventListener('pointerdown', function () {
      Sound.unlock();
    }, { once: true });
  }

  /* ================================================================
     OFFLINE SUPPORT FOR THE WEB VERSION (service worker)
     ================================================================ */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      return;
    }
    if (window.location.protocol !== 'https:' && window.location.protocol !== 'http:') {
      return;
    }
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {
        // Offline support is a bonus. The game still runs if it fails.
      });
    });
  }

  /* ================================================================
     START THE SHOW
     ================================================================ */
  function init() {
    buildNodes();
    el.resultCard.setAttribute('tabindex', '-1');
    el.resultRows.setAttribute('aria-live', 'polite');
    bindEvents();
    loadPrefs();
    showScreen('home');
    registerServiceWorker();
  }

  init();
})();
