// The leaderboard rules for Tap Rush. The server uses them. They do not touch the network,
// so they are easy to test: see leaderboard.test.mjs.

export const MAX_NAME = 12;   // letters kept from a player's name
export const BOARD_SIZE = 10; // how many scores the board shows
export const MAX_SCORE = 1000; // the highest score the server accepts

// True only for a whole number from 0 to MAX_SCORE, given as text like "104".
export function validScore(text) {
  return /^\d{1,4}$/.test(String(text ?? '')) && Number(text) <= MAX_SCORE;
}

// Adds one score to the list and gives back the new entry.
export function addScore(list, name, score) {
  const entry = { name: String(name).trim().slice(0, MAX_NAME) || 'Player', score: Number(score), at: Date.now() };
  list.push(entry);
  return entry;
}

// The board: the best scores first.
export function topScores(list) {
  return [...list].sort((a, b) => b.score - a.score).slice(0, BOARD_SIZE);
}
