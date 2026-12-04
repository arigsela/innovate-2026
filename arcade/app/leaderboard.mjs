// The leaderboard rules for Tap Rush. The server uses them. They do not touch the network,
// so they are easy to test: see leaderboard.test.mjs.

export const MAX_NAME = 12;   // letters kept from a player's name
export const BOARD_SIZE = 10; // how many scores the board shows
export const MAX_SCORE = 2000; // the highest score a round can give
export const MAX_ENTRIES = 100; // the most scores kept in memory

// A score must be a whole number of digits from 0 to MAX_SCORE. Text such as "-5",
// "1e9", "Infinity" or "" is refused.
export function isValidScore(score) {
  return typeof score === 'string' && /^\d{1,6}$/.test(score) && Number(score) <= MAX_SCORE;
}

// The best scores first.
const byBest = (a, b) => (a.score < b.score ? 1 : -1);

// Adds one score to the list and gives back the new entry. Only the best MAX_ENTRIES are kept.
export function addScore(list, name, score) {
  const entry = { name: String(name).trim().slice(0, MAX_NAME) || 'Player', score: Number(score), at: Date.now() };
  list.push(entry);
  if (list.length > MAX_ENTRIES) {
    const keep = [...list].sort(byBest).slice(0, MAX_ENTRIES);
    list.length = 0;
    list.push(...keep);
  }
  return entry;
}

// The board: the best scores first.
export function topScores(list) {
  return [...list].sort(byBest).slice(0, BOARD_SIZE);
}
