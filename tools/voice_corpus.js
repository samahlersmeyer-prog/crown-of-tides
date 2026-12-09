#!/usr/bin/env node
// Collects every line the game can say, with its speaker, by playing it: the full walkthrough, then many
// random games, and in every state reached it tries each verb on each hotspot, each item on each hotspot,
// every bag action and every choice. Writes tools/voice_corpus.json: [{ k, who, text }].
// The key k is the same hash the engine computes at play time (see voiceKey in js/engine.js).
const fs = require('fs'), path = require('path');
const G = require('../js/game.js');
const { SOLUTION } = require('../test/walkthrough.test.js');
const key = (who, text) => { let h = 2166136261; for (const ch of who + '|' + text) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const lines = new Map();
const note = r => { for (const l of (r && r.say) || []) { const who = Array.isArray(l) ? l[0] : 'narrator', text = Array.isArray(l) ? l[1] : l; if (typeof text === 'string' && text.trim()) lines.set(key(who, text), { who, text }); } if (r && r.die) lines.set(key('narrator', r.die), { who: 'narrator', text: r.die }); };
const clone = s => { const c = JSON.parse(JSON.stringify(s)); return c; };
const enterNote = (s, go) => { const t = G.enter(s, go); note({ say: t || [] }); };
let rs = 7; const rand = () => (rs = (rs * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const seen = new Set();
function probe(s) {   // everything you could click in this state, each tried on a throwaway copy
  const sig = s.room + '|' + Object.keys(s.flags).filter(k => s.flags[k] === true).sort().join(',') + '|' + s.inv.slice().sort().join(',');
  if (seen.has(sig)) return; seen.add(sig);
  const spots = G.spotsIn(s, s.room);
  const chase = (c, r, depth) => { note(r); if (r && r.go) enterNote(c, r.go); if (r && r.choose && depth < 3) for (const [o] of r.choose.options) { const d = clone(c); let q; try { q = G.choose(d, r.choose.id, o); } catch (e) { continue; } chase(d, q, depth + 1); } };
  for (const sp of spots) {
    for (const v of ['look', 'hand', 'talk', 'walk']) { const c = clone(s); try { chase(c, G.act(c, sp.id, v), 0); } catch (e) {} }
    for (const i of s.inv) { const c = clone(s); try { chase(c, G.act(c, sp.id, 'item', i), 0); } catch (e) {} }
  }
  for (const i of s.inv) { for (const v of ['look', 'hand', 'talk']) { const c = clone(s); try { chase(c, G.invAct(c, i, v), 0); } catch (e) {} } for (const j of s.inv) if (i < j) note(G.invAct(clone(s), i, 'item', j)); }
}
// 1) the walkthrough, probing at every step
{ const s = G.newState(); enterNote(s, { to: 'beach', x: 160, y: 172 });
  const attempt = (st, fn, chooser) => { let r = fn(st); for (let i = 0; i < 8 && r; i++) { note(r); if (r.go) enterNote(st, r.go); if (r.choose && chooser) r = G.choose(st, r.choose.id, chooser(r.choose)); else break; } };
  for (const [room, st] of SOLUTION) { probe(s);
    if (typeof st === 'function') st(s, attempt); else if (st[0] === '@choose') attempt(s, c => G.choose(c, st[1], st[2])); else if (st[0] === '@sail') attempt(s, c => G.travel(c, st[1])); else if (st[0] === '@inv') attempt(s, c => G.invAct(c, st[1], st[2])); else attempt(s, c => G.act(c, st[0], st[1], st[2])); }
  probe(s); }
// 2) random games from many seeds, probing as they go
for (let g = 0; g < 400; g++) {
  const s = G.newState(rand); enterNote(s, { to: 'beach', x: 160, y: 172 });
  // give random games a head start in items so late rooms get visited
  for (let n = 0; n < 260; n++) {
    if (n % 6 === 0) probe(s);
    const spots = G.spotsIn(s, s.room); if (!spots.length) break;
    const sp = spots[Math.floor(rand() * spots.length)], roll = rand();
    let r; const c = clone(s);
    try { r = roll < 0.45 ? G.act(c, sp.id, 'walk') : roll < 0.6 ? G.act(c, sp.id, 'hand') : roll < 0.7 ? G.act(c, sp.id, 'talk') : roll < 0.9 && s.inv.length ? G.act(c, sp.id, 'item', s.inv[Math.floor(rand() * s.inv.length)]) : G.canSail(c) ? G.travel(c, Object.keys(G.ISLES)[Math.floor(rand() * Object.keys(G.ISLES).length)]) : G.act(c, sp.id, 'look'); } catch (e) { continue; }
    if (!r || r.die) { note(r); continue; }
    note(r); Object.assign(s, c); if (r.go) enterNote(s, r.go);
    for (let d = 0; r.choose && d < 4; d++) { const o = r.choose.options[Math.floor(rand() * r.choose.options.length)][0]; const c2 = clone(s); try { r = G.choose(c2, r.choose.id, o); } catch (e) { break; } note(r); if (r.die) break; Object.assign(s, c2); if (r.go) enterNote(s, r.go); }
  }
}
// 3) the room descriptions the engine reads out when you look at nothing in particular
{ const src = fs.readFileSync(path.join(__dirname, '../js/engine.js'), 'utf8'), from = src.indexOf('const DESC = {'), to = src.indexOf('\n  };', from);
  const DESC = new Function('return ' + src.slice(from + 'const DESC = '.length, to) + '\n}')();
  note({ say: Object.values(DESC) });
  // 4) the engine's own narrator lines: the intro, the Help card for each icon, and its few one-liners
  const lit = (start, close) => { const a = src.indexOf(start); return new Function('return ' + src.slice(a + start.length - 1, src.indexOf('\n  ' + close + ';', a)) + close)(); };
  note({ say: lit('const INTRO = [', ']').flatMap(x => x[1]).concat(Object.values(lit('const HELP = {', '}')),
    [1, 2, 3].map(i => `Game saved to Slot ${i}.`), [...Array(11)].map((_, i) => `Volume ${i}.`),
    ['Game restored.', 'Very well.', 'You don\'t have a map.', 'The magic map\'s ink won\'t move indoors. It needs open sky.',
      'You close your hand on empty air. It is not worth keeping.', 'You address nobody in particular. Nobody in particular replies.', 'You hold it out to nothing at all. Nothing at all is not interested.',
      'You are back in the Long Gallery, with the wedding still ahead of you and the whole of the isles behind. Whatever you missed is still out there.']) }); }
// Each run draws one set of the puzzles that differ from game to game (the stair's numbers, the liar, the route), so lines from
// earlier runs are kept: run it a few times and every variant gets a voice. A line no longer in the game only costs an unused clip.
try { for (const l of JSON.parse(fs.readFileSync(path.join(__dirname, 'voice_corpus.json'), 'utf8'))) if (!lines.has(l.k)) lines.set(l.k, { who: l.who, text: l.text }); } catch (e) {}
const out = [...lines.entries()].map(([k, v]) => ({ k, who: v.who, text: v.text }));
fs.writeFileSync(path.join(__dirname, 'voice_corpus.json'), JSON.stringify(out));
const by = {}; out.forEach(l => by[l.who] = (by[l.who] || 0) + 1);
console.log(out.length, 'lines,', out.reduce((a, l) => a + l.text.length, 0), 'characters,', seen.size, 'states probed'); console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([w, n]) => w + ':' + n).join(' '));
