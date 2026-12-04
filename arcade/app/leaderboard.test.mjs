// Tests for the leaderboard rules. Run them with:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, topScores, parseScore, BOARD_SIZE, MAX_NAME } from './leaderboard.mjs';

test('parseScore keeps whole numbers from 0 to the maximum and refuses the rest', () => {
  assert.equal(parseScore('0'), 0);
  assert.equal(parseScore('104'), 104);
  for (const bad of ['', '  ', 'abc', '-5', '2.5', '2001', null, undefined]) {
    assert.equal(parseScore(bad), null, `should refuse ${JSON.stringify(bad)}`);
  }
});

test('the best score is first', () => {
  const list = [];
  addScore(list, 'Ana', '45');
  addScore(list, 'Ben', '72');
  addScore(list, 'Cy', '30');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Ben', 'Ana', 'Cy']);
});

test('scores with different numbers of digits sort by value, not as text', () => {
  const list = [];
  addScore(list, 'Max', '9');
  addScore(list, 'Leo', '97');
  addScore(list, 'Sam', '112');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Sam', 'Leo', 'Max']);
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
