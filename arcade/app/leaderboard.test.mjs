// Tests for the leaderboard rules. Run them with:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, topScores, isValidScore, BOARD_SIZE, MAX_NAME, MAX_SCORE, MAX_ENTRIES } from './leaderboard.mjs';

test('only whole numbers from 0 to MAX_SCORE are valid scores', () => {
  for (const ok of ['0', '104', String(MAX_SCORE)]) assert.equal(isValidScore(ok), true, ok);
  for (const bad of ['-5', '1e9', 'Infinity', 'NaN', '', '1.5', String(MAX_SCORE + 1), '9999999', null, undefined]) {
    assert.equal(isValidScore(bad), false, String(bad));
  }
});

test('the list keeps only the best MAX_ENTRIES scores', () => {
  const list = [];
  for (let i = 0; i < MAX_ENTRIES + 50; i++) addScore(list, `P${i}`, String(i));
  assert.equal(list.length, MAX_ENTRIES);
  assert.equal(Math.min(...list.map((e) => e.score)), 50);
});

test('the best score is first', () => {
  const list = [];
  addScore(list, 'Ana', '45');
  addScore(list, 'Ben', '72');
  addScore(list, 'Cy', '30');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Ben', 'Ana', 'Cy']);
});

test('scores with different digit counts sort by number, not text', () => {
  const list = [];
  addScore(list, 'Max', '9');
  addScore(list, 'Sam', '112');
  addScore(list, 'Zoe', '88');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Sam', 'Zoe', 'Max']);
});

test('the board shows at most ten scores', () => {
  const list = [];
  for (let i = 0; i < 15; i++) addScore(list, `P${i}`, String(20 + i));
  assert.equal(topScores(list).length, BOARD_SIZE);
});

test('a long name is cut and an empty name becomes Player', () => {
  const list = [];
  assert.equal(addScore(list, 'Bartholomew the Third', '50').name.length, MAX_NAME);
  assert.equal(addScore(list, '   ', '50').name, 'Player');
});
