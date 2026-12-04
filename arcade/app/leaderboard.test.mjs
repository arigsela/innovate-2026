// Tests for the leaderboard rules. Run them with:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, topScores, validScore, BOARD_SIZE, MAX_NAME, MAX_SCORE } from './leaderboard.mjs';

test('a score must be a whole number from 0 to the maximum', () => {
  for (const good of ['0', '104', String(MAX_SCORE)]) assert.equal(validScore(good), true, good);
  for (const bad of ['', 'abc', '-5', '1.5', 'Infinity', 'NaN', String(MAX_SCORE + 1), '999999', undefined]) {
    assert.equal(validScore(bad), false, String(bad));
  }
});

test('the best score is first', () => {
  const list = [];
  addScore(list, 'Ana', '45');
  addScore(list, 'Ben', '72');
  addScore(list, 'Cy', '30');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Ben', 'Ana', 'Cy']);
});

test('scores are compared as numbers, so 112 beats 9', () => {
  const list = [];
  addScore(list, 'Max', '9');
  addScore(list, 'Sam', '112');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Sam', 'Max']);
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
