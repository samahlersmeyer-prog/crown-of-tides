#!/usr/bin/env node
// Writes guide.html: every hint the game knows, in the order of the full walkthrough, grouped by place, with the answers
// folded shut, plus the whole solution step by step. Run it after changing puzzles: node tools/hint_book.js
const fs = require('fs'), path = require('path'), G = require('../js/game.js');
const hints = [], steps = []; let done = false, opts = {};
const isle = s => (G.ISLES[G.ROOMS[s.room].isle] || { name: 'Under the sea' }).name;
const the = n => /^(the |[A-Z])/.test(n) ? n : 'the ' + n;
const VERB = { walk: 'Walk to', look: 'Look at', hand: 'Use the Hand on', talk: 'Talk to' };
const note = s => { if (done) return; try { const h = G.hints(s); if (h && !hints.some(x => x.q === h.q)) hints.push({ where: isle(s), room: G.ROOMS[s.room].name, ...h }); } catch (e) {} };
const add = (s, text, room) => { if (!done && (!steps.length || steps[steps.length - 1].text !== text)) steps.push({ where: isle(s), room: room || G.ROOMS[s.room].name, text }); };
const wrap = (k, say) => { const o = G[k]; G[k] = (...a) => { const s = a[0], room = G.ROOMS[s.room] && G.ROOMS[s.room].name; note(s); const t = !done && say(...a); const r = o(...a); if (t) add(s, t, room); if (r && r.choose) opts = Object.fromEntries(r.choose.options); if (s.won) done = true; return r; }; };
wrap('act', (s, id, verb, item) => {
  const sp = G.findSpot(s, id); if (!sp) return null;
  if (s.room === 'stair' && /^stone/.test(id)) return 'Step on the stone that answers the tablet. It is different in every game; the Hint Book in the game names it.';
  if (s.room === 'bullhall' && /^plate/.test(id)) return 'Step on three floor plates in the order of the rhyme, backwards. The rhyme is different in every game.';
  if (s.room === 'sentbase' && (id === 'left' || id === 'right')) return 'Take the path the sentinels\' answer really points to (one always lies). Different in every game.';
  return verb === 'item' ? `Use the ${G.ITEMS[item].name.toLowerCase()} on ${the(sp.name)}` : `${VERB[verb]} ${the(sp.name)}`;
});
wrap('choose', (s, id, o) => id === 'warren' ? 'At each fork, take the turning the scratched rhyme names. Three forks; different in every game.' : o === 'bye' ? null : `Choose: ${String(opts[o] || o).replace(/\.$/, '')}`);
wrap('travel', (s, k) => `Open the magic map and sail to ${G.ISLES[k].name}`);
wrap('invAct', (s, item, verb) => `In the bag: ${verb === 'hand' ? 'use the Hand on' : verb === 'look' ? 'look at' : 'talk to'} the ${G.ITEMS[item].name.toLowerCase()}`);
const log = console.log; console.log = () => {}; require('../test/walkthrough.test.js'); console.log = log;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const group = (rows, key) => rows.reduce((m, r) => { const last = m[m.length - 1]; if (last && last[0] === r[key]) last[1].push(r); else m.push([r[key], [r]]); return m; }, []);
const places = [...new Set(hints.map(h => h.where))];
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Crown of Tides: Hint Guide</title>
<style>
@font-face { font-family: 'Fell'; src: url('fonts/im-fell-english-latin-400-normal.woff2') format('woff2'); font-display: swap; }
@font-face { font-family: 'Cinzel'; src: url('fonts/cinzel-latin-700-normal.woff2') format('woff2'); font-weight: 700; font-display: swap; }
:root { --night: #0d1424; --deep: #16213a; --gold: #e2b23a; --parch: #f3e7c9; --ink: #2a1c10; --rust: #8c1d26; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--night); color: var(--parch); font: 18px/1.5 'Fell', Georgia, serif; -webkit-text-size-adjust: 100%; }
main { max-width: 680px; margin: 0 auto; padding: 20px 16px 60px; }
h1, h2 { font-family: 'Cinzel', serif; color: var(--gold); letter-spacing: .03em; line-height: 1.2; }
h1 { font-size: 28px; margin: 8px 0 4px; } h2 { font-size: 20px; margin: 34px 0 10px; border-bottom: 1px solid #3a4666; padding-bottom: 6px; }
a { color: var(--gold); }
.lead { margin: 0 0 14px; opacity: .9; }
nav { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 4px; }
nav a { text-decoration: none; border: 1px solid #5a4a22; border-radius: 6px; padding: 9px 12px; min-height: 44px; display: inline-flex; align-items: center; background: var(--deep); }
details { background: var(--parch); color: var(--ink); border-radius: 8px; margin: 8px 0; }
summary { cursor: pointer; padding: 13px 14px; min-height: 44px; font-weight: bold; list-style-position: outside; margin-left: 22px; padding-left: 4px; }
details > div { padding: 0 14px 12px; }
details details { background: #e6d6ae; margin: 8px 0 0; }
details details summary { font-weight: normal; color: var(--rust); }
.room { font-size: 14px; opacity: .7; font-weight: normal; display: block; }
ol { padding-left: 26px; margin: 6px 0 0; } li { margin: 5px 0; }
.sol h3 { font: bold 16px 'Fell', Georgia, serif; margin: 14px 0 2px; color: var(--rust); }
:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
</style></head><body><main>
<a href="./">&larr; Back to the game</a>
<h1>Crown of Tides: Hint Guide</h1>
<p class="lead">Stuck? Find the question you are asking. Each one opens to a nudge first; the full answer is folded inside it, so you only see as much as you want. Questions run in the order of the story.</p>
<p class="lead">In the game, the <b>Hint</b> button gives the one hint that fits where you are right now.</p>
<nav>${places.map((p, i) => `<a href="#p${i}">${esc(p)}</a>`).join('')}<a href="#solution">Full solution</a></nav>
${places.map((p, i) => `<h2 id="p${i}">${esc(p)}</h2>\n` + hints.filter(h => h.where === p).map(h => `<details><summary>${esc(h.q)}</summary><div><p>${esc(h.nudge)}</p><details><summary>Just tell me</summary><div><p>${esc(h.answer)}</p></div></details></div></details>`).join('\n')).join('\n')}
<h2 id="solution">Full solution, step by step</h2>
<p class="lead">Every step to the happiest ending and all ${G.MAX_SCORE} points. This is the whole game with nothing left to find, so open it last.</p>
<details class="sol"><summary>Show me everything</summary><div>
${group(steps, 'where').map(([w, rows]) => `<h3>${esc(w)}</h3>` + group(rows, 'room').map(([r, rs]) => `<p><b>${esc(r)}</b></p><ol>${rs.map(x => `<li>${esc(x.text)}</li>`).join('')}</ol>`).join('')).join('\n')}
</div></details>
</main></body></html>
`;
fs.writeFileSync(path.join(__dirname, '..', 'guide.html'), html);
console.log(`guide.html: ${hints.length} hints in ${places.length} places, ${steps.length} solution steps`);
