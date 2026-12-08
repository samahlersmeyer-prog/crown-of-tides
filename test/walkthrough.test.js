// Plays the whole game through the logic layer. Run: node test/walkthrough.test.js
const assert = require('assert');
const G = require('../js/game.js');

const SOLUTION = [];   // [room, step] for every step of the long ending (used by stuck.test.js)
let recording = false;
function step(s, st) {
  const [spot, verb, item] = st;
  if (recording && spot[0] !== '@' || recording && (spot === '@choose' || spot === '@sail')) SOLUTION.push([s.room, st]);
  if (spot === '@choose') { const r = G.choose(s, verb, item); assert(!r.die, `died choosing ${verb}/${item}`); if (r.go) G.enter(s, r.go); return r; }
  if (spot === '@notsummoned') { assert(!s.flags.summoned, 'wardens should block the whistle'); return {}; }
  if (spot === '@reply') { assert(G.has(s, 'reply') && G.has(s, 'ribbon'), 'Elowen should answer once you come back'); return {}; }
  if (spot === '@sail') { const r = G.travel(s, verb); assert(r.go, `could not sail to ${verb} from ${s.room}`); G.enter(s, r.go); return r; }
  const r = G.act(s, spot, verb, item);
  assert(!r.die, `died at ${s.room}/${spot}/${verb}: ${r.die}`);
  if (r.go) G.enter(s, r.go);
  return r;
}
const play = (s, steps) => { let r; for (const st of steps) r = step(s, st); return r; };

function fresh() { const s = G.newState(); G.enter(s, { to: 'beach', x: 160, y: 172 }); return s; }

function toTower(s) {
  play(s, [
    ['wreck', 'hand'], ['bottle', 'hand'], ['conch', 'hand'], ['east', 'walk'], ['board', 'look'], ['shop', 'walk'],
    ['bram', 'item', 'bottle'], ['door', 'walk'], ['inn', 'walk'], ['marla', 'talk'], ['fennick', 'talk'], ['jar', 'hand'], ['out', 'walk'],
    ['south', 'walk'], ['nell', 'item', 'token'],
    ['boat', 'walk'], ['@choose', 'ferry', 'mists'],
    ['glowcaps', 'hand'], ['cave', 'walk'], ['sibyl', 'talk'], ['sibyl', 'item', 'conch'], ['out', 'walk'],
    ['west', 'walk'], ['weft', 'item', 'glowcap'], ['stinkhorn', 'hand'], ['east', 'walk'],
    ['boat', 'walk'], ['west', 'walk'], ['inn', 'walk'], ['fennick', 'item', 'thread'], ['out', 'walk'], ['south', 'walk'],
    ['boat', 'walk'], ['@choose', 'ferry', 'clocks'],
    ['workshop', 'walk'], ['pim', 'talk'], ['door', 'walk'], ['tower', 'walk'], ['gear', 'item', 'oilcan'], ['out', 'walk'],
    ['fishmonger', 'talk'], ['workshop', 'walk'], ['pim', 'talk'], ['bench', 'hand'], ['back', 'walk'], ['forge', 'item', 'emptylantern'], ['west', 'walk'], ['door', 'walk'],
    ['boat', 'walk'], ['shore', 'walk'], ['hester', 'item', 'lantern'], ['down', 'walk']
  ]);
  assert(G.has(s, 'compass') && G.has(s, 'lantern'), 'Hester gives the map and hands the lantern back');
  assert(play(s, [['boat', 'walk']]).map, 'boat should open the map once you have it');
  play(s, [['@sail', 'sentinels']]);
  play(s, [['kelp', 'hand']]);
  const was = recording; recording = false;
  const r = play(s, [['granite', 'talk'], ['@choose', 'ask_granite', 'other']]);
  const said = r.say[0][1].includes('LEFT') ? 'left' : 'right';
  play(s, [[said === 'left' ? 'right' : 'left', 'walk']]);
  recording = was;
  // the sentinel riddle depends on the game's random layout, so the solver gets it as a function
  if (recording) SOLUTION.push(['sentbase', (st, attempt) => attempt(st, c => G.act(c, c.flags.safe, 'walk'))]);
  assert.strictEqual(s.room, 'ledge');
  assert(!play(s, [['up', 'walk']]).go, 'the goat should block the ledge');
  play(s, [['goat', 'item', 'bun'], ['up', 'walk'],
    ['chick', 'item', 'fish'], ['feathers', 'hand'], ['down', 'walk'],
    ['@sail', 'reef'],
    ['lagoon', 'item', 'whistle'], ['@notsummoned'],
    ['goggle', 'item', 'prism'], ['lugs', 'item', 'rattler'], ['snoot', 'item', 'stinkhorn'], ['lick', 'item', 'pickle'], ['grabby', 'item', 'kelp'],
    ['lagoon', 'item', 'whistle'], ['nerissa', 'talk'], ['nerissa', 'item', 'ring'],
    ['west', 'walk'], ['octopus', 'hand'], ['seaglass', 'hand'], ['east', 'walk'],
    ['@sail', 'crown'], ['west', 'walk'], ['shop', 'walk'], ['bram', 'talk'], ['@choose', 'talk_bram', 'wares'], ['bram', 'item', 'seaglass'], ['door', 'walk'],
    ['south', 'walk'], ['shore', 'walk'], ['hester', 'talk'], ['@choose', 'talk_hester', 'gull'], ['down', 'walk'],
    ['@sail', 'clocks'], ['@sail', 'crown'], ['shore', 'walk'], ['@reply'], ['down', 'walk'],
    ['west', 'walk'], ['west', 'walk'], ['west', 'walk'],
    ['door', 'item', 'whistle'], ['door', 'walk'], ['stairs', 'walk'], ['stone', 'hand'], ['keys', 'hand'],
    ['back', 'walk'], ['back', 'walk'], ['east', 'walk'], ['east', 'walk'], ['fountain', 'item', 'coin'], ['west', 'walk'], ['west', 'walk'], ['door', 'walk'], ['stairs', 'walk'], ['stairs', 'walk'],
    ['hound', 'item', 'songsheet'], ['study', 'item', 'keys'], ['study', 'walk'], ['desk', 'hand'], ['out', 'walk'],
    ['kitchen', 'walk'], ['bertha', 'item', 'ring'], ['out', 'walk'],
    ['arch', 'walk'], ['doors', 'walk'],
    ['orla', 'item', 'letter']]);
  assert(!s.flags.unmasked, 'Orla should refuse before Elowen vouches');
  play(s, [['elowen', 'item', 'ring'], ['orla', 'item', 'letter']]);
  assert.strictEqual(s.room, 'tower');
  play(s, [['varrick', 'item', 'mirror']]);
}

// Long ending: full score.
const s = fresh(); recording = true; toTower(s);
play(s, [['king', 'item', 'feather']]);
recording = false;
assert.strictEqual(s.won, 'long');
assert.strictEqual(s.score, G.MAX_SCORE, `score ${s.score} != ${G.MAX_SCORE}`);

// Short ending: leave the king asleep.
const t = fresh(); toTower(t);
assert(play(t, [['down', 'walk']]).choose);
play(t, [['@choose', 'leave', 'go']]);
assert.strictEqual(t.won, 'short');
assert.strictEqual(t.score, G.MAX_SCORE - 12);

// Both sentinel layouts work.
for (const liar of ['granite', 'basalt']) for (const safe of ['left', 'right']) {
  const u = G.newState(); u.room = 'sentbase'; u.flags.liar = liar; u.flags.safe = safe;
  for (const who of ['granite', 'basalt']) {
    delete u.flags.asked;
    const ans = G.choose(u, 'ask_' + who, 'other').say[0][1];
    assert(ans.includes((safe === 'left' ? 'right' : 'left').toUpperCase()), `${liar}/${safe}/${who}: ${ans}`);
  }
}

// Deaths that must happen.
const NO_WARNING = ['left', 'right'];
const dies = (room, flags, spot, verb, item) => {
  const d = G.newState(); d.room = room; Object.assign(d.flags, flags);
  if (item) d.inv.push(item);
  // every death but the riddle stair warns once first
  const first = G.act(d, spot, verb, item);
  if (!NO_WARNING.includes(spot)) assert(first.say && !first.die, `expected a warning first: ${room}/${spot}/${verb}`);
  assert((first.die ? first : G.act(d, spot, verb, item)).die, `expected death: ${room}/${spot}/${verb}`);
};
// Walking into danger warns once, kills on the second try, and forgets the warning when you leave the room.
const warnsThenDies = (room, flags, spot) => {
  const d = G.newState(); d.room = room; Object.assign(d.flags, flags);
  const first = G.act(d, spot, 'walk'); assert(first.say && !first.die, `expected a warning first: ${room}/${spot}`);
  assert(G.act(d, spot, 'walk').die, `expected death on the second try: ${room}/${spot}`);
  G.enter(d, { to: room, x: 160, y: 170 });
  assert(!G.act(d, spot, 'walk').die, `warning should come back after leaving: ${room}/${spot}`);
};
warnsThenDies('cliffs', { door_open: true }, 'door');
dies('square', {}, 'fountain', 'hand');
dies('mistshore', {}, 'wisp', 'walk');
dies('cellar', {}, 'guard', 'talk');
// Walking into the sea drowns you, as in the old games.
for (const r of ['beach', 'docks', 'clockharbor', 'sentbase', 'reef', 'tidepools']) warnsThenDies(r, {}, 'sea');
warnsThenDies('reef', {}, 'lagoon');
dies('hall', {}, 'varrick', 'talk');
dies('clocktower', { clock: true }, 'gear', 'hand');
dies('aerie', {}, 'feathers', 'hand');
dies('aerie', {}, 'chick', 'hand');
dies('tower', {}, 'varrick', 'item', 'feather');
dies('sentbase', { safe: 'left' }, 'right', 'walk');
dies('mistwood', {}, 'web', 'hand');
dies('reef', {}, 'lick', 'hand');
dies('mistwood', {}, 'weft', 'hand');
dies('ledge', {}, 'goat', 'hand');
warnsThenDies('corridor', {}, 'kitchen');
dies('corridor', {}, 'hound', 'hand');
warnsThenDies('gallery', {}, 'doors');
dies('gearworks', { clock: true }, 'forge', 'hand');

// Every exit points at a real room; walk targets and arrivals sit inside walk boxes.
const inBox = (w, x, y) => x >= w[0] && x <= w[2] && y >= w[1] && y <= w[3];
for (const [id, room] of Object.entries(G.ROOMS)) {
  for (const sp of room.spots) {
    if (sp.at) assert(inBox(room.walk, ...sp.at), `${id}/${sp.id} walk target outside walk box`);
    if (sp.exit) assert(G.ROOMS[sp.exit.to], `${id}/${sp.id} -> unknown ${sp.exit.to}`);
  }
}

// Magic map: works from any outdoor screen, never indoors.
{
  const m = G.newState(); m.flags.compass = true; m.inv.push('compass');
  m.room = 'cliffs'; assert(G.travel(m, 'reef').go, 'map should work on the cliffs');
  m.room = 'shop'; assert(!G.travel(m, 'reef').go, 'map should not work indoors');
  m.room = 'tower'; assert(!G.travel(m, 'reef').go, 'map should not work in the tower');
  m.room = 'square'; assert(G.act(m, 'board', 'item', 'compass').map, 'using the map on anything outdoors opens it');
}

// Pathfinding: every walk target and arrival is free, and reachable from every arrival point without crossing a block.
for (const [id, room] of Object.entries(G.ROOMS)) {
  const targets = room.spots.filter(sp => sp.at).map(sp => sp.at);
  const starts = [];
  for (const [rid, r] of Object.entries(G.ROOMS)) for (const sp of r.spots) if (sp.exit && sp.exit.to === id) { const st = G.newState(); G.enter(st, sp.exit); starts.push([st.x, st.y]); }
  for (const [x, y] of targets.concat(starts)) assert(G.freeAt(id, x, y), `${id}: point ${x},${y} is inside a block`);
  for (const [sx, sy] of starts) for (const [tx, ty] of targets) {
    const pts = G.path(id, sx, sy, tx, ty), last = pts[pts.length - 1];
    assert(Math.hypot(last[0] - tx, last[1] - ty) < 1, `${id}: path to ${tx},${ty} ends at ${last}`);
    let px = sx, py = sy;
    for (const [qx, qy] of pts) { for (let i = 1; i <= 20; i++) assert(G.freeAt(id, px + (qx - px) * i / 20, py + (qy - py) * i / 20) || i < 2, `${id}: path crosses a block`); px = qx; py = qy; }
  }
}

// Every item answers Look/Hand/Talk; hints exist at every stage of the long walkthrough.
for (const id of Object.keys(G.ITEMS)) { const h = G.newState(); h.inv.push(id); for (const v of ['look', 'hand', 'talk']) { const r = G.invAct(h, id, v); assert(r.say || r.map, `${id}/${v}`); } }
assert.strictEqual(G.newState().inv.length, 0);
{ const h = fresh(); const seen = new Set(); seen.add(G.hints(h).q); toTower(h); seen.add(G.hints(h).q); assert(seen.size === 2 && G.hints(h).answer.includes('Feather')); }

// Every conversation topic answers and loops back to its menu, early and late in the game.
for (const s0 of [fresh(), (() => { const z = fresh(); toTower(z); return z; })()]) {
  for (const [room, spot] of [['shop', 'bram'], ['inn', 'marla'], ['inn', 'fennick'], ['docks', 'nell'], ['oracle', 'sibyl'], ['lighthouse', 'hester'], ['reef', 'nerissa'], ['kitchen', 'bertha']]) {
    const s1 = JSON.parse(JSON.stringify(s0)); s1.room = room; s1.flags.summoned = true; s1.flags.got_mirror = true; s1.flags.lit = true; s1.flags.got_tabard = true; s1.flags.got_bun = true; s1.flags.pts_oracle = true;
    const r = G.act(s1, spot, 'talk'); assert(r.choose, `${room}/${spot} should open a topic menu`);
    for (const [opt] of r.choose.options) { const a = G.choose(s1, r.choose.id, opt); if (opt !== 'bye') assert(a.say || a.choose, `${spot}/${opt}`); }
  }
}
// The ribbon is an alternative to the ring for Elowen and Bertha.
{ const z = G.newState(); z.room = 'hall'; z.inv.push('ribbon'); G.act(z, 'elowen', 'item', 'ribbon'); assert(z.flags.trust); }
{ const z = G.newState(); z.room = 'kitchen'; z.inv.push('ribbon'); G.act(z, 'bertha', 'item', 'ribbon'); assert(G.has(z, 'tabard')); }
// Bram has an opinion on everything.
{ const z = G.newState(); z.room = 'shop'; for (const id of Object.keys(G.ITEMS)) { if (['bottle', 'seaglass', 'compass'].includes(id)) continue; z.inv = [id]; const r = G.act(z, 'bram', 'item', id); assert(r.say && !/Not much call/.test(r.say[0][1]), 'Bram has nothing to say about ' + id); } }

// Every death in the source has exactly one album title, and every title is used.
{ const src = require('fs').readFileSync(__dirname + '/../js/game.js', 'utf8'), used = new Set();
  const texts = src.split('\n').filter(l => /die: '|brink\(s, '\w+', '|death \|\| '|LAGOON_DEATH = '/.test(l)).map(l => l.slice(l.search(/die: |brink\(|LAGOON_DEATH = /)).replace(/\\'/g, "'"));
  assert.strictEqual(src.split('\n').filter(l => /\{ die: /.test(l)).length, 2, 'a death that does not warn first (only brink itself and the riddle stair may)');
  assert(texts.length >= 28, 'found only ' + texts.length + ' deaths');
  for (const x of texts) { const hits = G.DEATHS.filter(([k]) => x.includes(k)); assert.strictEqual(hits.length, 1, 'death needs exactly one title: ' + x.slice(0, 60)); used.add(hits[0][1]); }
  assert.strictEqual(used.size, G.DEATHS.length, 'unused death titles'); }
// The narrator has its own line for every click: no hotspot or item may fall back to a stock reply.
{ const stock = Object.values(G.DEFAULTS), flat = r => (r.say || []).map(l => Array.isArray(l) ? l[1] : l);
  for (const [rid, room] of Object.entries(G.ROOMS)) for (const sp of room.spots) for (const v of ['look', 'hand', 'talk']) {
    const st = G.newState(); st.room = rid; if (!G.findSpot(st, sp.id)) continue;
    const r = G.act(st, sp.id, v);
    assert(r.die || r.go || r.choose || r.map || (flat(r).length && !flat(r).some(x => stock.includes(x))), `stock reply: ${v} ${rid}.${sp.id}`);
  }
  for (const id of Object.keys(G.ITEMS)) {
    const st = G.newState(); st.inv = [id];
    for (const v of ['hand', 'talk']) assert(!/^(You turn it over in your hands|Talking to your belongings)/.test(flat(G.invAct(st, id, v))[0] || ''), `stock reply: ${v} on item ${id}`);
    st.room = 'beach'; assert(!stock.includes(flat(G.act(st, 'wreck', 'item', id))[0]) || id === 'compass', `stock reply: ${id} used on something`);
  } }
module.exports = { SOLUTION };
if (require.main === module) console.log('walkthrough ok — long ending', s.score, 'of', G.MAX_SCORE, '| short ending', t.score);
