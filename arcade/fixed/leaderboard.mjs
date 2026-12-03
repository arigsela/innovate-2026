// The leaderboard rules for Tap Rush. The server uses them. They do not touch the network,
// so they are easy to test: see leaderboard.test.mjs.

export const MAX_NAME = 12;   // letters kept from a player's name
export const BOARD_SIZE = 10; // how many scores the board shows
export const MAX_SCORE = 500; // more than anyone can tap in one 10-second round

// A score arrives as text, from a form or from the starter file. This turns it into a whole
// number, or null when it is not a score a round can give.
export function toScore(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) return null;
  const n = Number(text);
  return n <= MAX_SCORE ? n : null;
}

// Adds one score to the list and gives back the new entry. A score that is not a whole
// number from 0 to MAX_SCORE is not added, and the answer is null.
export function addScore(list, name, score) {
  const points = toScore(score);
  if (points === null) return null;
  const entry = { name: String(name).trim().slice(0, MAX_NAME) || 'Player', score: points, at: Date.now() };
  list.push(entry);
  return entry;
}

// The board: the best scores first. Scores are numbers, so 104 is above 97.
// With the same score, the one that was saved first stays on top.
export function topScores(list) {
  return [...list].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, BOARD_SIZE);
}
