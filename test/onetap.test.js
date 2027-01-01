// One-tap check: a plain tap never picks a verb that warns or kills (unless walking there already did), over random play.
// Run: node test/onetap.test.js [games]. ONETAP=1 node test/e2e.browser.js plays the whole game through one-tap in a browser.
const assert = require('assert');
const G = require('../js/game.js');
const clone = s => JSON.parse(JSON.stringify(s));
let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = a => a[Math.floor(rnd() * a.length)];
const VERBS = ['walk', 'look', 'hand', 'talk', 'item'];

let checked = 0;
function check(s) {
  for (const sp of G.spotsIn(s, s.room)) {
    const v = G.smartVerb(s, sp.id); checked++;
    assert(['walk', 'look', 'hand', 'talk'].includes(v));
    if (v === 'walk') continue;   // walking keeps exactly the meaning it had before one-tap
    const c = clone(s), r = G.act(c, sp.id, v);
    assert(!r.die, `one tap would kill: ${s.room}.${sp.id} ${v}`);
    assert(!Object.keys(c.flags).some(k => k.startsWith('warn_') && !s.flags[k]), `one tap would walk into a warning: ${s.room}.${sp.id} ${v}`);
    assert.deepStrictEqual(G.act(clone(s), sp.id, 'walk'), {}, 'one tap replaced a walk that meant something');
  }
}
function step(s) {
  const c = clone(s); let r;
  const k = rnd(), spots = G.spotsIn(c, c.room);
  if (k < 0.08) r = G.travel(c, pick(Object.keys(G.ISLES)));
  else if (!spots.length) return;
  else r = G.act(c, pick(spots).id, pick(VERBS), c.inv.length ? pick(c.inv) : undefined);
  for (let i = 0; r && i < 6; i++) { if (r.die) return; if (r.go) G.enter(c, r.go); if (!r.choose) break; r = G.choose(c, r.choose.id, pick(r.choose.options)[0]); }
  Object.assign(s, c);
}
const games = +process.argv[2] || 300;
for (let g = 0; g < games; g++) {
  seed = g + 1; const s = G.newState(rnd); G.enter(s, { to: 'beach', x: 160, y: 172 });
  for (let i = 0; i < 120 && !s.won; i++) { check(s); step(s); }
}
console.log(`one-tap ok — ${games} random games, ${checked} taps checked, none warns or kills`);
