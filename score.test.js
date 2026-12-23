// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { points, standings, isOver } from './score.js';

const hand = (nums, mods = []) => ({ nums, mods, bust: false, typed: null });

test('scores a hand in rulebook order', () => {
  assert.equal(points(hand([11, 5, 12], [4])), 32); // rulebook page 5
  assert.equal(points(hand([12, 11, 7, 6], ['x2', 10])), 82);
  assert.equal(points(hand([0, 1, 2, 3, 4, 5, 6])), 36); // Flip 7 adds 15
  assert.equal(points(hand([12, 11, 10, 9, 8, 7, 6], ['x2', 2, 4, 6, 8, 10])), 171); // bonus is not doubled
  assert.equal(points(hand([], ['x2'])), 0);
  assert.equal(points(hand([], [8])), 8);
  assert.equal(points({ ...hand([12, 11]), bust: true }), 0);
});

test('ends the game on the highest total, and plays on after a tie', () => {
  const typed = (n) => ({ ...hand([]), typed: n });
  const game = { target: 200, players: [{ id: 'a' }, { id: 'b' }], rounds: [{ a: typed(150), b: typed(199) }] };
  assert.equal(isOver(game), false);
  game.rounds.push({ a: typed(60), b: typed(11) });
  assert.equal(isOver(game), true);
  assert.deepEqual(standings(game).map((p) => p.rank), [1, 1]);
  game.continuedAt = 2;
  assert.equal(isOver(game), false);
  game.rounds.push({ a: typed(0), b: typed(5) });
  assert.equal(isOver(game), true);
  assert.equal(standings(game)[0].id, 'b');
});
