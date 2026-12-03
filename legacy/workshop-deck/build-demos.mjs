// Builds the offline workshop demo slides as 1920x1080 PNGs from the screenshots in shots/.
// Run from assets/title-card:  node build-demos.mjs
import { createRequire } from 'module';
import fs from 'node:fs';
const require = createRequire('/Users/arisela/git/ai-innovate-2026/_orchestrator/');
const { chromium } = require('playwright-core');

const HEAD = `
@font-face { font-family: "Space Grotesk"; src: url("fonts/SpaceGrotesk-1.woff2") format("woff2"); font-weight: 300 700; }
@font-face { font-family: "Inter"; src: url("fonts/Inter-1.woff2") format("woff2"); font-weight: 100 900; }
@font-face { font-family: "JetBrains Mono"; src: url("fonts/JetBrainsMono-1.woff2") format("woff2"); font-weight: 100 800; }
html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; }
body { background: #0A0E1C; color: #EEF2FB; font-family: "Inter", sans-serif; box-sizing: border-box; padding: 72px 96px; display: flex; flex-direction: column; }
.top { display: flex; align-items: center; gap: 20px; font: 600 32px/1 "Space Grotesk", sans-serif; }
.top::before { content: ""; width: 12px; height: 32px; background: #FF8A3D; }
.top::after { content: ""; flex: 1; height: 2px; background: #26304D; }
.label { margin: 40px 0 0; color: #FF8A3D; font: 600 26px/1 "Space Grotesk", sans-serif; letter-spacing: .04em; }
h1 { margin: 14px 0 0; font: 700 84px/1.04 "Space Grotesk", sans-serif; letter-spacing: .005em; }
.row { margin-top: 44px; flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: center; min-height: 0; }
.shot { background: #fff; border-radius: 20px; padding: 18px; align-self: center; justify-self: center; box-shadow: 0 20px 60px rgba(0,0,0,.45); max-height: 640px; }
.shot.dark { background: #0B1020; border: 2px solid #26304D; }
.shot img { display: block; max-width: 100%; max-height: 604px; border-radius: 8px; }
ul { margin: 0; padding: 0; list-style: none; font-size: 33px; line-height: 1.34; }
li { padding-left: 40px; position: relative; margin-bottom: 26px; }
li::before { content: ""; position: absolute; left: 0; top: .62em; width: 18px; height: 3px; background: #FF8A3D; }
.accent { margin: 30px 0 0; font: 600 38px/1.2 "Space Grotesk", sans-serif; }
.accent b { color: #FF8A3D; font-weight: 600; }
/* harness + close layouts */
.cards { margin-top: 44px; flex: 1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; min-height: 0; }
.card { background: #131A2E; border: 2px solid #26304D; border-radius: 24px; padding: 40px; display: flex; flex-direction: column; }
.card .n { font: 500 26px/1 "JetBrains Mono", monospace; color: #FF8A3D; }
.card h2 { margin: 20px 0 0; font: 700 46px/1.08 "Space Grotesk", sans-serif; }
.card p { margin: 16px 0 0; color: #9AA6C4; font-size: 28px; line-height: 1.32; }
.rulebox { margin-top: 44px; flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 30px; }
.rulebox .big { font: 700 52px/1.2 "Space Grotesk", sans-serif; }
.rulebox .big code { background: #131A2E; border: 2px solid #26304D; border-radius: 10px; padding: 2px 16px; color: #FF8A3D; font-family: "JetBrains Mono", monospace; font-size: .8em; }
.rulebox .sub { color: #9AA6C4; font-size: 32px; line-height: 1.4; max-width: 30em; }
`;

const bullets = (arr) => `<ul>${arr.map((b) => `<li>${b}</li>`).join('')}</ul>`;
const shot = (img, dark) => `<div class="shot${dark ? ' dark' : ''}"><img src="${img}" alt=""></div>`;

function page(body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${HEAD}</style></head><body>${body}</body></html>`;
}

function imgSlide(s) {
  const left = s.side === 'left' ? shot(s.img, s.dark) : `<div>${bullets(s.bullets)}${s.accent ? `<p class="accent">${s.accent}</p>` : ''}</div>`;
  const right = s.side === 'left' ? `<div>${bullets(s.bullets)}${s.accent ? `<p class="accent">${s.accent}</p>` : ''}</div>` : shot(s.img, s.dark);
  return page(`<div class="top">FCS Innovation Academy</div><p class="label">${s.label}</p><h1>${s.title}</h1><div class="row">${left}${right}</div>`);
}

const SLIDES = [
  { name: 'build', side: 'right', dark: true, img: 'shots/wheel.png', label: 'Demo 1 · Build', title: 'One sentence → an app',
    bullets: ['The prompt: “an app that spins a wheel of participants to land on one.”', 'The AI wrote the whole page: the wheel, the spin, the winner, the look.', 'Nobody typed any HTML or JavaScript.'],
    accent: '<b>You describe it. The AI builds it.</b>' },
  { name: 'harness', type: 'rule', label: 'Demo 1 · The harness', title: 'Same prompt. Different result.',
    big: 'The team rules say: put text on the page with <code>textContent</code>, never <code>innerHTML</code>.',
    sub: 'With the harness on, the AI follows your team’s rules — safe by default, same dark theme, same footer. Off, it just answers the prompt. One file of rules changes every page it builds.' },
  { name: 'attack', side: 'right', dark: true, img: 'shots/wheel-attack.png', label: 'Demo 2 · Safe or not',
    title: 'The same attack, typed in',
    bullets: ['Someone pastes code into the box instead of a name.', 'This page is safe: names go in with <code style="color:#FF8A3D">textContent</code>, so the code only shows as text.', 'A page that used <code style="color:#FF8A3D">innerHTML</code> would run it — that is how a profile card gets taken over.'],
    accent: 'The AI warned about it. <b>Nobody reads the warning.</b>' },
  { name: 'debug', side: 'left', img: 'shots/invoice.png', label: 'Demo 3 · Debug', title: 'Describe the bug, get the fix',
    bullets: ['“It’s broken” → the AI has to guess.', 'Steps, what you expected, what happened → the AI fixes the real bug.', 'The same habit helps a human teammate too.'],
    accent: '<b>A good bug report is a skill, not a trick.</b>' },
  { name: 'explain', side: 'right', img: 'shots/snackshack.png', label: 'Demo 4 · Explain', title: 'Explain code nobody here wrote',
    bullets: ['This snack shop hides its price rules inside the code.', 'Ask the AI what it does — and to point to the file and line as proof.', 'With the right skill it even flags a password left in the page.'],
    accent: '<b>Always ask for proof.</b>' },
  { name: 'security', side: 'left', dark: true, img: 'shots/club-injection.png', label: 'Demo 5 · Security', title: 'Claude as a security reviewer',
    bullets: ['Type <code style="color:#FF8A3D">’ OR ’1’=’1’ --</code> in the search box and every record spills out.', 'Ask Claude to review it: it proves the hole and rates it HIGH.', 'Then it writes the fix: keep typed text as data (a “?” parameter).'],
    accent: '<b>Find it. Prove it. Fix it.</b>' },
  { name: 'close', type: 'close', label: 'To take with you', title: 'Three habits' },
];

async function main() {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const s of SLIDES) {
    let html;
    if (s.type === 'rule') {
      html = page(`<div class="top">FCS Innovation Academy</div><p class="label">${s.label}</p><h1>${s.title}</h1>`
        + `<div class="rulebox"><div class="big">${s.big}</div><div class="sub">${s.sub}</div></div>`);
    } else if (s.type === 'close') {
      const cards = [
        ['01', 'Say what you want', 'Exactly, not as a wish. A vague ask gets a guess.'],
        ['02', 'Give it rules', 'A harness: your team writes the rules once and the AI follows them every time.'],
        ['03', 'Check the work', 'Run the requirements check and the security review. The AI is fast, and it can be confidently wrong.'],
      ];
      html = page(`<div class="top">FCS Innovation Academy</div><p class="label">${s.label}</p><h1>${s.title}</h1>`
        + `<div class="cards">${cards.map(([n, h, t]) => `<div class="card"><div class="n">${n}</div><h2>${h}</h2><p>${t}</p></div>`).join('')}</div>`
        + `<p class="accent" style="margin-top:36px">Use them on your own spring project: <b>write what it must do, give it your rules, then check it.</b></p>`);
    } else {
      html = imgSlide(s);
    }
    fs.writeFileSync('_slide.html', html);
    await p.goto(`file://${process.cwd()}/_slide.html`);
    await p.waitForTimeout(500);
    const over = await p.evaluate(() => document.documentElement.scrollHeight > 1080 || document.documentElement.scrollWidth > 1920);
    await p.screenshot({ path: `${s.name}.png` });
    console.log(`${s.name}.png`, over ? 'OVERFLOW!' : 'ok');
  }
  fs.unlinkSync('_slide.html');
  await b.close();
}
main();
