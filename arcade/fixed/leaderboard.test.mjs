// Tests for the leaderboard rules. Run them with:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, topScores, toScore, BOARD_SIZE, MAX_NAME, MAX_SCORE } from './leaderboard.mjs';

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

test('a long name is cut and an empty name becomes Player', () => {
  const list = [];
  assert.equal(addScore(list, 'Bartholomew the Third', '50').name.length, MAX_NAME);
  assert.equal(addScore(list, '   ', '50').name, 'Player');
});

test('a score of 104 is above a score of 97', () => {
  const list = [];
  addScore(list, 'Leo', '97');
  addScore(list, 'Max', '9');
  addScore(list, 'Mia', '104');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Mia', 'Leo', 'Max']);
});

test('a score is kept as a number', () => {
  const list = [];
  assert.equal(addScore(list, 'Mia', '104').score, 104);
});

test('a score that no round can give is not added', () => {
  const list = [];
  for (const bad of ['-5', 'abc', '', '12.5', '999999', String(MAX_SCORE + 1), null]) assert.equal(addScore(list, 'X', bad), null);
  assert.equal(list.length, 0);
  assert.equal(toScore(String(MAX_SCORE)), MAX_SCORE);
});
