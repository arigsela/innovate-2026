// Tests for the leaderboard rules. Run them with:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, topScores, isValidScore, BOARD_SIZE, MAX_NAME, MAX_STORED } from './leaderboard.mjs';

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

test('scores with one, two and three digits are ranked by size', () => {
  const list = [];
  addScore(list, 'Max', '9');
  addScore(list, 'Leo', '97');
  addScore(list, 'Sam', '112');
  addScore(list, 'Ivy', '5');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Sam', 'Leo', 'Max', 'Ivy']);
});

test('only whole numbers from 0 to 1000 are valid scores', () => {
  for (const ok of ['0', '5', '104', '1000']) assert.equal(isValidScore(ok), true, ok);
  for (const bad of ['', 'abc', '-1', '1.5', '1e3', ' 5', '1001', '99999', null, undefined]) {
    assert.equal(isValidScore(bad), false, String(bad));
  }
});

test('the list keeps only the best MAX_STORED scores', () => {
  const list = [];
  for (let i = 0; i < 600; i++) addScore(list, `P${i}`, String(i));
  assert.equal(list.length, MAX_STORED);
  assert.equal(Math.min(...list.map((e) => e.score)), 600 - MAX_STORED);
});

test('a long name is cut and an empty name becomes Player', () => {
  const list = [];
  assert.equal(addScore(list, 'Bartholomew the Third', '50').name.length, MAX_NAME);
  assert.equal(addScore(list, '   ', '50').name, 'Player');
});
