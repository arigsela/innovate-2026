// Tests for the leaderboard rules. Run them with:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, topScores, parseScore, BOARD_SIZE, MAX_NAME, MAX_SCORE, MAX_KEPT } from './leaderboard.mjs';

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

test('scores with different numbers of digits are sorted by size, not by text', () => {
  const list = [];
  addScore(list, 'Max', '9');
  addScore(list, 'Leo', '97');
  addScore(list, 'Sam', '112');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Sam', 'Leo', 'Max']);
});

test('a saved score is stored as a number', () => {
  const list = [];
  assert.equal(addScore(list, 'Ana', '104').score, 104);
});

test('only whole scores from 0 to MAX_SCORE are accepted', () => {
  assert.equal(parseScore('104'), 104);
  assert.equal(parseScore('0'), 0);
  assert.equal(parseScore(String(MAX_SCORE)), MAX_SCORE);
  for (const bad of ['', '   ', 'abc', 'NaN', '-5', '1.5', '1e9', String(MAX_SCORE + 1), '999999999', undefined]) {
    assert.equal(parseScore(bad), null, `should refuse ${JSON.stringify(bad)}`);
  }
});

test('addScore refuses a bad score and does not save it', () => {
  const list = [];
  assert.throws(() => addScore(list, 'Eve', '999999999'));
  assert.throws(() => addScore(list, 'Eve', 'abc'));
  assert.equal(list.length, 0);
});

test('the list keeps only the best MAX_KEPT scores', () => {
  const list = [];
  for (let i = 0; i < MAX_KEPT + 50; i++) addScore(list, 'P', String(i % 2000));
  assert.equal(list.length, MAX_KEPT);
  assert.ok(list.every((e) => e.score >= 50));
});

test('a long name is cut and an empty name becomes Player', () => {
  const list = [];
  assert.equal(addScore(list, 'Bartholomew the Third', '50').name.length, MAX_NAME);
  assert.equal(addScore(list, '   ', '50').name, 'Player');
});
