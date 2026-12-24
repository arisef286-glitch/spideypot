/*
 * SPIDEYPOT — engine.test.js
 * ------------------------------------------------------------------
 * These tests are like a robot referee. They play the game in fast
 * forward and check that the rules behave correctly every time.
 * Run them with:  npm test
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const DATA = require('../web/js/data.js');
const Engine = require('../web/js/engine.js');

/* A little helper that resolves the current wave and moves on when
 * the game is not finished yet. */
function playWave(game, nodeIds) {
  nodeIds.forEach(function (nodeId) {
    const result = Engine.toggleTrap(game, nodeId);
    assert.equal(result.ok, true, 'expected to place a trap on ' + nodeId);
  });
  const report = Engine.resolveWave(game);
  if (game.phase === 'waveClear') {
    Engine.advanceWave(game);
  }
  return report;
}

test('data: six servers and five balanced waves', function () {
  assert.equal(DATA.NODES.length, 6);
  assert.equal(DATA.WAVES.length, 5);
  assert.deepEqual(DATA.WAVES.map(function (w) { return w.attacks.length; }), [3, 3, 4, 3, 4]);
  assert.equal(DATA.WAVES.reduce(function (sum, w) { return sum + w.attacks.length; }, 0), 17);

  const nodeIds = DATA.NODES.map(function (n) { return n.id; });
  assert.equal(new Set(nodeIds).size, 6);

  DATA.WAVES.forEach(function (wave, index) {
    assert.equal(wave.number, index + 1);
    assert.ok(wave.traps > 0 && wave.traps <= DATA.NODES.length);
    assert.ok(wave.timeLimit > 0);
    assert.ok(wave.attacks.length >= wave.traps, 'a wave should never have fewer attacks than traps');

    const targets = wave.attacks.map(function (attack) { return attack.nodeId; });
    assert.equal(new Set(targets).size, targets.length, 'each wave should target different servers');

    wave.attacks.forEach(function (attack) {
      const node = DATA.NODES.find(function (n) { return n.id === attack.nodeId; });
      assert.ok(node, 'attack points to a real server: ' + attack.nodeId);
      const clue = attack.clue.toLowerCase();
      const serviceMentioned = clue.includes(node.service.toLowerCase());
      const portMentioned = clue.includes('port ' + node.port) || clue.includes(String(node.port));
      assert.ok(serviceMentioned || portMentioned, 'clue must name its service or port: ' + attack.clue);
    });
  });
});

test('flag: decodes to UR THE WINNER', function () {
  assert.equal(Engine.getFlag(), 'UR THE WINNER');
});

test('setup: new game starts fresh with 100 shield', function () {
  const game = Engine.createGame();
  assert.equal(game.mode, 'timed');
  assert.equal(game.phase, 'planning');
  assert.equal(game.waveIndex, 0);
  assert.equal(game.shield, 100);
  assert.equal(game.score, 0);
  assert.deepEqual(game.trapped, []);
  assert.equal(Engine.remainingTraps(game), 3);
  assert.equal(Engine.getWave(game).title, 'First Webs');
});

test('setup: chill mode is remembered', function () {
  const game = Engine.createGame({ mode: 'chill' });
  assert.equal(game.mode, 'chill');
});

test('traps: place, remove, limit and reject bad input', function () {
  const game = Engine.createGame();

  assert.deepEqual(Engine.toggleTrap(game, 'library'), { ok: true, action: 'placed' });
  assert.deepEqual(Engine.toggleTrap(game, 'bugle'), { ok: true, action: 'placed' });
  assert.deepEqual(Engine.toggleTrap(game, 'subway'), { ok: true, action: 'placed' });
  assert.equal(Engine.remainingTraps(game), 0);

  assert.deepEqual(Engine.toggleTrap(game, 'bank'), { ok: false, reason: 'no-traps-left' });
  assert.deepEqual(Engine.toggleTrap(game, 'atlantis'), { ok: false, reason: 'unknown-node' });

  assert.deepEqual(Engine.toggleTrap(game, 'bugle'), { ok: true, action: 'removed' });
  assert.equal(Engine.remainingTraps(game), 1);
  assert.deepEqual(Engine.toggleTrap(game, 'bank'), { ok: true, action: 'placed' });
  assert.equal(game.trapped.length, 3);
});

test('resolve: needs at least one trap and a planning phase', function () {
  const game = Engine.createGame();
  assert.throws(function () { Engine.resolveWave(game); }, /at least one honeypot/i);
  assert.throws(function () { Engine.advanceWave(game); }, /not ready/i);
});

test('wave 1 perfect defence: combos, scoring and bonus', function () {
  const game = Engine.createGame();
  ['library', 'bugle', 'subway'].forEach(function (id) {
    Engine.toggleTrap(game, id);
  });

  const report = Engine.resolveWave(game);

  assert.equal(report.phase, 'waveClear');
  assert.equal(report.perfect, true);
  assert.equal(report.breaches, 0);
  assert.equal(report.catches, 3);
  assert.deepEqual(report.entries.map(function (e) { return e.caught; }), [true, true, true]);
  assert.deepEqual(report.entries.map(function (e) { return e.points; }), [100, 125, 150]);
  assert.equal(report.bonus, 150);
  assert.equal(report.pointsEarned, 525);
  assert.equal(game.score, 525);
  assert.equal(game.shield, 100);
  assert.equal(game.combo, 3);
  assert.equal(game.bestCombo, 3);
  assert.equal(game.perfectWaves, 1);

  assert.equal(Engine.toggleTrap(game, 'bank').ok, false);
  assert.throws(function () { Engine.resolveWave(game); }, /already being resolved/i);

  const nextWave = Engine.advanceWave(game);
  assert.equal(nextWave.number, 2);
  assert.equal(game.waveIndex, 1);
  assert.deepEqual(game.trapped, []);
  assert.equal(game.lastResult, null);
  assert.equal(Engine.remainingTraps(game), 3);
});

test('breach: missed attacks cost shield and reset the combo', function () {
  const game = Engine.createGame();
  Engine.toggleTrap(game, 'library');
  const report = Engine.resolveWave(game);

  assert.equal(report.perfect, false);
  assert.equal(report.catches, 1);
  assert.equal(report.breaches, 2);
  assert.equal(report.bonus, 0);
  assert.equal(report.pointsEarned, 100);
  assert.equal(game.score, 100);
  assert.equal(game.shield, 60);
  assert.equal(game.combo, 0);
  assert.deepEqual(report.entries.map(function (e) { return e.shieldAfter; }), [100, 80, 60]);
});

test('critical attack: costs 30 shield and breaks the combo chain', function () {
  const game = Engine.createGame();
  playWave(game, ['library', 'bugle', 'subway']); // 525 points, shield 100

  const report = playWave(game, ['oscorp', 'docks']); // bank (critical) is left open
  assert.equal(report.phase, 'waveClear');
  assert.deepEqual(report.entries.map(function (e) { return e.caught; }), [true, false, true]);
  assert.equal(report.entries[1].critical, true);
  assert.equal(report.entries[1].shieldAfter, 70);
  assert.deepEqual(report.entries.map(function (e) { return e.points; }), [175, 0, 100]);
  assert.equal(report.pointsEarned, 275);
  assert.equal(game.shield, 70);
  assert.equal(game.score, 800);
  assert.equal(game.combo, 1);
});

test('full campaign: smart play survives forced misses and unlocks the flag', function () {
  const game = Engine.createGame();
  playWave(game, ['library', 'bugle', 'subway']);       // wave 1: perfect
  playWave(game, ['oscorp', 'bank', 'docks']);          // wave 2: perfect
  const wave3 = playWave(game, ['subway', 'bugle', 'docks']); // library gets through
  assert.equal(wave3.breaches, 1);
  assert.equal(game.shield, 80);
  playWave(game, ['bank', 'oscorp', 'docks']);          // wave 4: perfect
  const wave5 = playWave(game, ['bugle', 'subway', 'bank']);  // library gets through again

  assert.equal(wave5.phase, 'victory');
  assert.equal(game.phase, 'victory');
  assert.equal(game.shield, 60);
  assert.equal(game.catches, 15);
  assert.equal(game.breaches, 2);
  assert.equal(game.attacksSeen, 17);
  assert.equal(Engine.accuracy(game), 88);
  assert.equal(Engine.getRank(game).title, 'SPECTACULAR');
  assert.equal(Engine.getFlag(), 'UR THE WINNER');
  assert.throws(function () { Engine.advanceWave(game); }, /not ready/i);
});

test('defeat: the city falls when shield reaches zero', function () {
  const game = Engine.createGame();
  const report1 = playWave(game, ['oscorp']); // every wave-1 attack lands
  assert.equal(report1.phase, 'waveClear');
  assert.equal(game.shield, 40);

  const report2 = playWave(game, ['library']); // every wave-2 attack lands
  assert.equal(report2.phase, 'defeat');
  assert.equal(game.phase, 'defeat');
  assert.equal(game.shield, 0);
  assert.ok(report2.entries[report2.entries.length - 1].shieldAfter === 0);
  assert.notEqual(Engine.getRank(game).title, 'SPECTACULAR');
});
