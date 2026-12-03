// Tap Rush: the game and the board on the page. The server keeps the scores.
const $ = (id) => document.getElementById(id);
const ROUND_SECONDS = 10;
const BASE_POINTS = 5;      // every tap
const FAST_MS = 450;        // a tap faster than this
const FAST_BONUS = 3;       // gets these extra points

let score = 0, endsAt = 0, shownAt = 0, timer = 0;

// Puts the dot somewhere new in the arena.
function moveDot() {
  const arena = $('arena'), dot = $('dot');
  dot.style.left = `${Math.random() * (arena.clientWidth - 64)}px`;
  dot.style.top = `${Math.random() * (arena.clientHeight - 64)}px`;
  shownAt = Date.now();
}

function startRound() {
  score = 0; endsAt = Date.now() + ROUND_SECONDS * 1000;
  $('score').textContent = '0'; $('msg').textContent = '';
  $('start').style.display = 'none'; $('save').style.display = 'none'; $('dot').style.display = 'block';
  moveDot();
  timer = setInterval(tick, 50);
}

function tick() {
  const left = Math.max(0, endsAt - Date.now());
  $('time').textContent = (left / 1000).toFixed(1);
  if (left > 0) return;
  clearInterval(timer);
  $('dot').style.display = 'none'; $('start').style.display = 'block'; $('start').textContent = 'Play again ▶';
  $('save').style.display = 'flex'; $('name').focus();
  $('msg').textContent = `Time! You scored ${score}.`;
}

$('dot').addEventListener('click', () => {
  score += BASE_POINTS + (Date.now() - shownAt < FAST_MS ? FAST_BONUS : 0);
  $('score').textContent = String(score);
  moveDot();
});
$('start').addEventListener('click', startRound);

// The board: one row for each score the server sends, best first.
function drawBoard(list) {
  const board = $('board');
  board.textContent = '';
  list.forEach((entry, i) => {
    const row = document.createElement('li');
    for (const [cls, text] of [['', `${i + 1}`], ['', entry.name], ['pts', entry.score]]) {
      const cell = document.createElement('span');
      cell.className = cls; cell.textContent = text;
      row.append(cell);
    }
    board.append(row);
  });
}
async function loadBoard() {
  const res = await fetch('api/scores').catch(() => null);
  if (res && res.ok) drawBoard(await res.json());
}

// A finished round goes to the server as a form: name and score.
$('save').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = new URLSearchParams({ name: $('name').value, score: $('score').textContent });
  const res = await fetch('api/scores', { method: 'POST', body: form }).catch(() => null);
  if (!res || !res.ok) { $('msg').textContent = 'Could not save the score. Play a round and try again.'; return; }
  drawBoard((await res.json()).board);
  $('save').style.display = 'none';
  $('msg').textContent = 'Saved. Check the board!';
});

// The coach's link at the bottom of the page empties the board after an event.
// The coach types the key. It is not written anywhere in this code.
$('coach').addEventListener('click', () => { $('coachform').hidden = !$('coachform').hidden; if (!$('coachform').hidden) $('coachkey').focus(); });
$('coachform').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('api/admin/reset', { method: 'POST', headers: { 'x-admin-key': $('coachkey').value } }).catch(() => null);
  $('coachkey').value = '';
  $('msg').textContent = res && res.ok ? 'The board was reset.' : 'Could not reset the board. Check the key.';
  if (res && res.ok) $('coachform').hidden = true;
  loadBoard();
});

async function showVersion() {
  const res = await fetch('api/health').catch(() => null);
  if (res && res.ok) { const h = await res.json(); $('version').textContent = `Version ${h.version} · up ${h.upSeconds} s`; }
}

loadBoard(); showVersion();
setInterval(loadBoard, 3000);
