// The leaderboard rules for Tap Rush. The server uses them. They do not touch the network,
// so they are easy to test: see leaderboard.test.mjs.

export const MAX_NAME = 12;   // letters kept from a player's name
export const BOARD_SIZE = 10; // how many scores the board shows
export const MAX_SCORE = 1000; // the highest score the server accepts
export const MAX_STORED = 500; // the most scores kept in memory

// True only for text that is a whole number from 0 to MAX_SCORE, with 1 to 4 digits.
export function isValidScore(text) {
  return typeof text === 'string' && /^\d{1,4}$/.test(text) && Number(text) <= MAX_SCORE;
}

// Adds one score to the list and gives back the new entry.
export function addScore(list, name, score) {
  const entry = { name: String(name).trim().slice(0, MAX_NAME) || 'Player', score: Number(score), at: Date.now() };
  list.push(entry);
  if (list.length > MAX_STORED) { list.sort((a, b) => b.score - a.score); list.length = MAX_STORED; }
  return entry;
}

// The board: the best scores first.
export function topScores(list) {
  return [...list].sort((a, b) => (a.score < b.score ? 1 : -1)).slice(0, BOARD_SIZE);
}
