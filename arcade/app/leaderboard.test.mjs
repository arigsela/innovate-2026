// Tests for the leaderboard rules. Run them with:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, topScores, isValidScore, BOARD_SIZE, MAX_NAME, MAX_SCORE } from './leaderboard.mjs';

test('only whole numbers from 0 to 1000 are valid scores', () => {
  for (const ok of ['0', '97', '112', String(MAX_SCORE)]) assert.equal(isValidScore(ok), true, ok);
  for (const bad of [null, '', '-5', '1.5', 'abc', '1e3', '1001', '99999']) assert.equal(isValidScore(bad), false, String(bad));
});

test('the best score is first', () => {
  const list = [];
  addScore(list, 'Ana', '45');
  addScore(list, 'Ben', '72');
  addScore(list, 'Cy', '30');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Ben', 'Ana', 'Cy']);
});

test('the board shows at most ten scores', () => {
  const list = [];
  for (let i = 0; i < 15; i++) addScore(list, `P${i}`, String(20 + i));
  assert.equal(topScores(list).length, BOARD_SIZE);
});

test('scores are compared as numbers, so 112 beats 97 and 97 beats 9', () => {
  const list = [];
  addScore(list, 'Max', '9');
  addScore(list, 'Leo', '97');
  addScore(list, 'Sam', '112');
  assert.deepEqual(topScores(list).map((e) => e.score), [112, 97, 9]);
});

test('a long name is cut and an empty name becomes Player', () => {
  const list = [];
  assert.equal(addScore(list, 'Bartholomew the Third', '50').name.length, MAX_NAME);
  assert.equal(addScore(list, '   ', '50').name, 'Player');
});
