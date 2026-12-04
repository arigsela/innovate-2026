// The leaderboard rules for Tap Rush. The server uses them. They do not touch the network,
// so they are easy to test: see leaderboard.test.mjs.

export const MAX_NAME = 12;   // letters kept from a player's name
export const BOARD_SIZE = 10; // how many scores the board shows
export const MAX_SCORE = 2000; // the highest score a round can give

// Reads a score sent by the browser. Gives back a whole number from 0 to MAX_SCORE,
// or null when the text is anything else (empty, words, negative, decimal, too big).
export function parseScore(text) {
  if (typeof text !== 'string' || text.trim() === '') return null;
  const n = Number(text);
  return Number.isInteger(n) && n >= 0 && n <= MAX_SCORE ? n : null;
}

// Adds one score to the list and gives back the new entry.
export function addScore(list, name, score) {
  const entry = { name: String(name).trim().slice(0, MAX_NAME) || 'Player', score: Number(score), at: Date.now() };
  list.push(entry);
  return entry;
}

// The board: the best scores first.
export function topScores(list) {
  return [...list].sort((a, b) => (a.score < b.score ? 1 : -1)).slice(0, BOARD_SIZE);
}
