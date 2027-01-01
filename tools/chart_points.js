// Works out which isle every point award and every death belongs to (sea chart counts, death album clues), and writes both tables into js/game.js.
// It plays the recorded solution and a few hundred random games and notes the room each award lands in.
// Run after adding, moving or re-valuing any pts(): node tools/chart_points.js
const fs = require('fs'), path = require('path');
const log = console.log; console.log = () => {};
const G = require('../js/game.js'), { SOLUTION } = require('../test/walkthrough.test.js');
console.log = log;
const file = path.join(__dirname, '../js/game.js'), src = fs.readFileSync(file, 'utf8');
const worth = {}; for (const m of src.matchAll(/pts\(s, '([a-z0-9_]+)', (\d+)\)/gi)) worth[m[1]] = +m[2];
const clone = s => JSON.parse(JSON.stringify(s)), at = {}, deathAt = {};
// Every way to die from here: try each verb and each carried item on everything in the room, twice over for the ones that warn first,
// and every answer to any question that comes up, and note which isle each death belongs to (for the clues in the death album).
const fatal = (c, r) => { if (r && r.die) { const title = G.deathTitle(r.die); if (title) deathAt[title] = G.ROOMS[c.room].isle; } return r; };
function askAll(c, ch, depth) {
  if (!ch || depth > 3) return;
  for (const [o] of ch.options) { const d = clone(c); let r; try { r = fatal(d, G.choose(d, ch.id, o)); if (r && !r.die && !r.go) r = fatal(d, G.choose(d, ch.id, o)); } catch (e) { continue; } if (r && r.choose && !r.die) askAll(d, r.choose, depth + 1); }
}
const probed = new Set();
function deaths(s) {
  const key = s.room + '|' + s.inv.join() + '|' + Object.keys(s.flags).length; if (probed.has(key)) return; probed.add(key);
  for (const sp of G.spotsIn(s, s.room)) for (const [v, it] of [['walk'], ['look'], ['hand'], ['talk'], ...s.inv.map(i => ['item', i])]) {
    const c = clone(s); let r; try { r = fatal(c, G.act(c, sp.id, v, it)); if (r && !r.die && !r.go && !r.choose) r = fatal(c, G.act(c, sp.id, v, it)); } catch (e) { continue; }
    if (r && r.choose && !r.die) askAll(c, r.choose, 0);
  }
}
let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, pick = a => a[Math.floor(rnd() * a.length)];
const keys = s => Object.keys(s.flags).filter(k => k.startsWith('pts_'));
// run one action and its follow-ups, crediting each new award to the isle of the room it happened in
function run(s, fn, chooser) {
  const c = clone(s); let r = fn(c), had = new Set(keys(s)), score = s.score;
  const credit = () => { const fresh = keys(c).filter(k => !had.has(k)); for (const k of fresh) { had.add(k); const id = k.slice(4), n = worth[id] || (fresh.length === 1 ? c.score - score : 0); if (!n) throw new Error('cannot value ' + id); at[id] = [G.ROOMS[c.room].isle, n]; } score = c.score; };
  for (let i = 0; r && i < 6; i++) { credit(); if (r.die) return false; if (r.go) { G.enter(c, r.go); credit(); } if (!r.choose) break; const o = chooser && chooser(r.choose); if (!o) break; r = G.choose(c, r.choose.id, o); }
  credit(); Object.assign(s, c); deaths(s); return true;
}
function goTo(s, room) {
  if (s.room === room) return true;
  const seen = new Set([s.room]); let fr = [clone(s)];
  while (fr.length) { const nx = []; for (const st of fr) {
    const mv = G.spotsIn(st, st.room).map(sp => [c => G.act(c, sp.id, 'walk'), null]);
    for (const isle of Object.keys(G.ISLES)) { mv.push([c => G.travel(c, isle), null]); mv.push([c => G.act(c, 'boat', 'walk'), isle]); }
    for (const [fn, f] of mv) { const c = clone(st); if (!run(c, fn, ch => f && ch.options.some(o => o[0] === f) ? f : null) || seen.has(c.room)) continue; seen.add(c.room); if (c.room === room) { Object.assign(s, c); return true; } nx.push(c); }
  } fr = nx; }
  return false;
}
const attempt = (s, fn, ch) => run(s, fn, ch);
for (const sd of [7, 11, 23]) {   // the recorded solution, under a few draws of the per-game puzzles
  seed = sd; const s = G.newState(rnd); run(s, c => ({ go: { to: 'beach', x: 160, y: 172 } }));
  for (const [room, st] of SOLUTION) { if (s.won) break; if (!goTo(s, room)) continue;
    if (typeof st === 'function') st(s, attempt); else if (st[0] === '@choose') run(s, c => G.choose(c, st[1], st[2])); else if (st[0] === '@sail') run(s, c => G.travel(c, st[1])); else if (st[0] === '@inv') run(s, c => G.invAct(c, st[1], st[2])); else run(s, c => G.act(c, st[0], st[1], st[2])); }
}
for (let g = 0; g < 300; g++) {   // and random play, for awards the solution reaches another way
  seed = g + 1; const s = G.newState(rnd); run(s, () => ({ go: { to: 'beach', x: 160, y: 172 } }));
  for (let i = 0; i < 400 && !s.won; i++) { const k = rnd(), spots = G.spotsIn(s, s.room);
    if (k < 0.06) run(s, c => G.travel(c, pick(Object.keys(G.ISLES)))); else if (k < 0.12 && s.inv.length) run(s, c => G.invAct(c, pick(c.inv), pick(['look', 'hand', 'talk', 'item']), pick(c.inv)));
    else if (spots.length) run(s, c => G.act(c, pick(spots).id, pick(['walk', 'look', 'hand', 'talk', 'item']), c.inv.length ? pick(c.inv) : undefined), ch => pick(ch.options)[0]); }
}
const by = {}; for (const [id, [isle, n]] of Object.entries(at)) (by[isle] = by[isle] || {})[id] = n;
const total = Object.values(at).reduce((a, [, n]) => a + n, 0), missing = Object.keys(worth).filter(k => !at[k]);
log(Object.entries(by).map(([k, v]) => `${k}: ${Object.values(v).reduce((a, b) => a + b, 0)} in ${Object.keys(v).length}`).join(' | '));
Object.assign(deathAt, Object.fromEntries(Object.entries({ 'Mind the Gap': 'crown', 'Uninvited Guest': 'crown' }).filter(([t]) => !deathAt[t])));   // two the search does not reach: the dark tunnel off the cliffs, and the gallery doors
log(`deaths placed: ${Object.keys(deathAt).length} of ${G.DEATHS.length}; not found: ${G.DEATHS.map(d => d[1]).filter(t => !deathAt[t]).join(', ') || 'none'}`);
log(`awards placed: ${Object.keys(at).length}, worth ${total} of ${G.MAX_SCORE}; in the code but never reached: ${missing.join(', ') || 'none'}`);
if (process.argv[2] === 'write') {
  const line = '  const PTS_AT = ' + JSON.stringify(by).replace(/"/g, '') + ';   // generated by tools/chart_points.js';
  if (!/^  const PTS_AT = .*$/m.test(src)) throw new Error('no PTS_AT line in js/game.js');
  const line2 = '  const DEATH_AT = ' + JSON.stringify(deathAt) + ';   // generated by tools/chart_points.js';
  if (!/^  const DEATH_AT = .*$/m.test(src)) throw new Error('no DEATH_AT line in js/game.js');
  fs.writeFileSync(file, src.replace(/^  const PTS_AT = .*$/m, line).replace(/^  const DEATH_AT = .*$/m, line2)); log('written');
}
