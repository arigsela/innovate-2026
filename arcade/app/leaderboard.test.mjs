// Tests for the leaderboard rules. Run them with:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, topScores, parseScore, BOARD_SIZE, MAX_NAME, MAX_KEPT, MAX_SCORE } from './leaderboard.mjs';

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

test('scores with different digit counts are ranked by number, not text', () => {
  const list = [];
  addScore(list, 'Max', '9');
  addScore(list, 'Sam', '112');
  assert.equal(typeof addScore(list, 'Ivy', '76').score, 'number');
  assert.deepEqual(topScores(list).map((e) => e.name), ['Sam', 'Ivy', 'Max']);
});

test('parseScore accepts only whole numbers from 0 to MAX_SCORE', () => {
  assert.equal(parseScore('112'), 112);
  assert.equal(parseScore(' 0 '), 0);
  for (const bad of [null, '', 'abc', '-5', '1e9', '1.5', '99999', String(MAX_SCORE + 1)]) {
    assert.equal(parseScore(bad), null, `${JSON.stringify(bad)} should be refused`);
  }
});

test('the list keeps only the best MAX_KEPT scores, so it cannot grow without end', () => {
  const list = [];
  for (let i = 0; i < MAX_KEPT + 50; i++) addScore(list, 'P', String(i % 2000));
  assert.ok(list.length <= MAX_KEPT, `kept ${list.length}`);
  addScore(list, 'Top', String(MAX_SCORE));
  assert.equal(topScores(list)[0].name, 'Top');
});

test('a long name is cut and an empty name becomes Player', () => {
  const list = [];
  assert.equal(addScore(list, 'Bartholomew the Third', '50').name.length, MAX_NAME);
  assert.equal(addScore(list, '   ', '50').name, 'Player');
});
