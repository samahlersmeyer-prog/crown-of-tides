// Plays the whole game through the logic layer. Run: node test/walkthrough.test.js
const assert = require('assert');
const G = require('../js/game.js');

const SOLUTION = [];   // [room, step] for every step of the long ending (used by stuck.test.js)
let recording = false;
function step(s, st) {
  const [spot, verb, item] = st;
  if (recording && spot[0] !== '@' || recording && (spot === '@choose' || spot === '@sail' || spot === '@inv')) SOLUTION.push([s.room, st]);
  if (spot === '@inv') return G.invAct(s, verb, item);   // ['@inv', item, verb]: an action on something in the bag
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

const castAll = (c, o) => { let r = G.choose(c, 'spell', o); for (const i of G.RECIPE[o]) if (r.choose && r.choose.id === 'mix') r = G.choose(c, 'mix', i); return r; };
function fresh() { const s = G.newState(); G.enter(s, { to: 'beach', x: 160, y: 172 }); return s; }

function toTower(s) {
  play(s, [
    ['wreck', 'hand'], ['bottle', 'hand'], ['conch', 'hand'], ['east', 'walk'], ['board', 'look'], ['guards', 'talk'], ['spy', 'look'], ['shop', 'walk'],
    ['bram', 'item', 'bottle'], ['book', 'hand'], ['door', 'walk'], ['inn', 'walk'], ['marla', 'talk'], ['fennick', 'talk'], ['jar', 'hand'], ['out', 'walk'],
    ['@sail', 'mists'],
    ['light', 'look'], ['glowcaps', 'hand'], ['cave', 'walk'], ['sibyl', 'talk'], ['sibyl', 'item', 'conch'], ['out', 'walk'],
    ['west', 'walk'], ['weft', 'item', 'glowcap'], ['web', 'hand'], ['stinkhorn', 'hand'], ['east', 'walk'],
    ['@sail', 'crown'], ['west', 'walk'], ['inn', 'walk'], ['fennick', 'item', 'thread'], ['out', 'walk'],
    ['@sail', 'clocks'],
    ['workshop', 'walk'], ['pim', 'talk'], ['door', 'walk'], ['tower', 'walk'], ['gear', 'item', 'oilcan'], ['out', 'walk'],
    ['fishmonger', 'talk'], ['workshop', 'walk'], ['pim', 'talk'], ['bench', 'hand'], ['back', 'walk'], ['forge', 'item', 'emptylantern'], ['west', 'walk'], ['door', 'walk'],
    // the two optional isles: settle the queens, pass the archer, cut the rose, fetch Wren, free the Champion
    ['@sail', 'checker'], ['spy', 'look'], ['cup', 'look'], ['cup', 'hand'], ['poppies', 'hand'], ['chalk', 'hand'], ['redqueen', 'item', 'chalk'], ['chalk', 'hand'], ['whitequeen', 'item', 'poppy'], ['pawn', 'talk'], ['whitethrone', 'hand'],
    ['@sail', 'crown'], ['boatman', 'look'], ['west', 'walk'], ['shop', 'walk'], ['bram', 'item', 'lace'], ['door', 'walk'],
    // the Isle of Sayings: dry the Wet Blanket, meet the Bookworm, take his primer and its ingredients, win the spelling bee
    ['@sail', 'sayings'], ['blanket', 'item', 'lantern'], ['bookworm', 'talk'], ['@choose', 'talk_bookworm', 'book'], ['@choose', 'talk_bookworm', 'bye'],
    ['daisies', 'hand'], ['toadstools', 'hand'],
    ['bee', 'talk'], ['@choose', 'bee1', 'lighthouse'], ['@choose', 'bee2', 'sorcerer'], ['@choose', 'bee3', 'treasure'],
    ['@sail', 'clocks'], ['tower', 'walk'], ['gears', 'hand'], ['out', 'walk'], ['workshop', 'walk'], ['back', 'walk'], ['anvil', 'hand'], ['@choose', 'forge', 'rain'], ['west', 'walk'], ['door', 'walk'],
    ['@sail', 'thorns'], ['brook', 'item', 'icicle'], ['brook', 'walk'], ['wall', 'hand'], ['archer', 'item', 'shield'], ['gate', 'walk'], ['beast', 'talk'], ['@choose', 'talk_beast', 'wren'], ['@choose', 'talk_beast', 'bye'], ['roses', 'item', 'shears'],
    // two charms in the square: turn the Steward's raven, then rain the guards off the gate
    ['@sail', 'crown'], ['west', 'walk'], ['guards', 'talk'], ['wren', 'item', 'rose'],
    ['@inv', 'primer', 'hand'], ['@choose', 'spell', 'birds'], ['@choose', 'mix', 'thorn'], ['@choose', 'mix', 'cog'], ['@choose', 'mix', 'daisy'], ['@inv', 'primer', 'hand'], ['@choose', 'spell', 'rain'], ['@choose', 'mix', 'daisy'], ['@choose', 'mix', 'toadstool'], ['@choose', 'mix', 'chalk'],
    ['@sail', 'thorns'], ['brook', 'walk'], ['gate', 'walk'], ['briar', 'talk'], ['@choose', 'talk_briar', 'bye'],
    ['@sail', 'crown'], ['shore', 'walk'], ['hester', 'item', 'lantern'], ['down', 'walk']
  ]);
  assert(G.has(s, 'crest') && s.flags.briar_free, 'the Champion should be free and his crest in hand');
  assert(G.has(s, 'compass') && G.has(s, 'lantern') && G.has(s, 'prism'), 'Bram gives the map; Hester gives the prism and hands the lantern back');
  assert(play(s, [['boat', 'walk']]).map, 'boat should open the map once you have it');
  play(s, [['@sail', 'sentinels']]);
  play(s, [['kelp', 'hand']]);
  const was = recording; recording = false;
  const r = play(s, [['granite', 'talk'], ['@choose', 'ask_granite', 'other']]);
  const said = r.say[0][1].includes('LEFT') ? 'left' : 'right';
  // above the sentinels: three landings, each with its own puzzle for this game
  play(s, [[said === 'left' ? 'right' : 'left', 'walk']]);
  for (const id of ['land1', 'land2', 'land3']) { assert.strictEqual(s.room, 'stair'); assert.strictEqual(G.stairView(s).id, id); play(s, [[G.stoneFor(s), 'walk']]); }
  recording = was;
  // the sentinel riddle and the landings depend on the game's random layout, so the solver gets them as functions
  // (the stair is tried twice: climbed with no question asked, it stops you once first)
  if (recording) { SOLUTION.push(['sentbase', (st, attempt) => { for (let i = 0; i < 2 && st.room === 'sentbase'; i++) attempt(st, c => G.act(c, c.flags.safe, 'walk')); }]); for (let i = 0; i < 3; i++) SOLUTION.push(['stair', (st, attempt) => { if (st.room === 'stair') attempt(st, c => G.act(c, G.stoneFor(c), 'walk')); }]); }
  assert.strictEqual(s.room, 'ledge');
  assert(!play(s, [['up', 'walk']]).go, 'the goat should block the ledge');
  play(s, [['goat', 'item', 'bun'], ['up', 'walk'],
    ['chick', 'item', 'fish'], ['feathers', 'hand'], ['down', 'walk'],
    // the Drowned Court: the Oracle's word, a wisp for a guide, the toll, the riddle, and the first light of morning
    ['@sail', 'mists'], ['cave', 'walk'], ['sibyl', 'talk'], ['@choose', 'talk_oracle', 'drowned'], ['@choose', 'talk_oracle', 'bye'], ['out', 'walk'],
    ['wisp', 'item', 'lantern'], ['sand', 'hand'], ['tollman', 'item', 'ring'], ['gate', 'walk'], ['@choose', 'riddle', 'word'],
    ['bones', 'item', 'whistle'], ['treasure', 'item', 'bonekey'], ['maren', 'item', 'locket'],
    ['tideking', 'item', 'feather'], ['out', 'walk'], ['up', 'walk'],
    ['@sail', 'reef'],
    ['lagoon', 'item', 'whistle'], ['@notsummoned'],
    ['goggle', 'item', 'prism'], ['lugs', 'item', 'rattler'], ['snoot', 'item', 'stinkhorn'], ['lick', 'item', 'pickle'], ['grabby', 'item', 'kelp'],
    ['lagoon', 'item', 'whistle'], ['nerissa', 'talk'], ['nerissa', 'item', 'ring'],
    ['west', 'walk'], ['octopus', 'hand'], ['seaglass', 'hand'], ['oyster', 'item', 'guide'], ['oyster', 'hand'], ['east', 'walk'],
    ['@sail', 'crown'], ['west', 'walk'], ['shop', 'walk'], ['bram', 'talk'], ['@choose', 'talk_bram', 'wares'], ['bram', 'item', 'seaglass'], ['bram', 'item', 'pearl'], ['@choose', 'loan', 'bar'], ['door', 'walk'],
    ['south', 'walk'], ['shore', 'walk'], ['hester', 'talk'], ['@choose', 'talk_hester', 'gull'], ['down', 'walk'],
    ['@sail', 'clocks'], ['@sail', 'crown'], ['shore', 'walk'], ['@reply'], ['down', 'walk'],
    ['west', 'walk'], ['west', 'walk'], ['west', 'walk'],
    ['door', 'item', 'whistle'], ['door', 'walk']]);
  // the Warren: three forks, in the order of this game's rhyme
  { const was = recording; recording = false;
    assert(play(s, [['scrawl', 'look']]).say[1].includes('FIRST'), 'the scrawl should give the rhyme');
    let r = play(s, [['stairs', 'walk']]);
    for (let i = 0; i < 3; i++) { assert.strictEqual(r.choose && r.choose.id, 'warren'); r = step(s, ['@choose', 'warren', G.answer(s, 'warren')]); }
    assert.strictEqual(s.room, 'bullhall', 'the Warren should come out in the Bull Hall');
    for (let i = 0; i < 3; i++) play(s, [[G.plateFor(s), 'walk']]);
    assert(s.flags.bull_done, 'three plates in the rhyme\'s order backwards should still the Bull');
    recording = was;
    if (recording) SOLUTION.push(['tunnel', (st, attempt) => { if (st.flags.warren) return attempt(st, c => G.act(c, 'stairs', 'walk')); const way = [0, 1, 2]; attempt(st, c => { let r = G.act(c, 'stairs', 'walk'); for (const i of way) { if (!r.choose) break; r = G.choose(c, 'warren', G.answer(c, 'warren')); } return r; }); }]);
      if (recording) for (let i = 0; i < 3; i++) SOLUTION.push(['bullhall', (st, attempt) => { if (!st.flags.bull_done) attempt(st, c => G.act(c, G.plateFor(c), 'walk')); }]); }
  play(s, [['cage', 'item', 'shears'], ['lamp', 'hand'], ['passage', 'walk'], ['@choose', 'press', 'jam'], ['stairs', 'walk'], ['stone', 'hand'], ['keys', 'hand'],
    ['back', 'walk'], ['back', 'walk'], ['east', 'walk'], ['finn', 'talk'], ['@choose', 'talk_finnbeach', 'bye'], ['east', 'walk'], ['fountain', 'item', 'coin'], ['pedlar', 'item', 'oldlamp'], ['shop', 'walk'], ['bram', 'item', 'bar'], ['@choose', 'loan', 'draught'], ['door', 'walk'],
    ['@sail', 'mists'], ['wisp', 'item', 'lantern'], ['boat', 'item', 'draught'], ['up', 'walk'], ['@sail', 'crown'], ['west', 'walk'],
    ['west', 'walk'], ['west', 'walk'], ['door', 'walk'], ['stairs', 'walk'], ['stairs', 'walk'], ['stairs', 'walk'],
    ['hound', 'item', 'songsheet'], ['chink', 'look'], ['study', 'item', 'keys'], ['study', 'walk'], ['lamp', 'item', 'newlamp'], ['desk', 'hand'], ['out', 'walk'],
    ['kitchen', 'walk'], ['bertha', 'item', 'ring'], ['out', 'walk'],
    ['arch', 'walk'], ['tobble', 'item', 'ring'], ['tobble', 'talk'], ['@choose', 'talk_tobble', 'words'], ['@choose', 'talk_tobble', 'bye'], ['kings', 'look'],
    ['back', 'walk'], ['chink', 'look'], ['arch', 'walk'], ['armour', 'talk'], ['@choose', 'password', 'right'], ['doors', 'walk'],
    ['orla', 'item', 'letter']]);
  assert(!s.flags.unmasked, 'Orla should refuse before Elowen vouches');
  play(s, [['elowen', 'item', 'ring'], ['orla', 'item', 'letter']]);
  assert.strictEqual(s.room, 'tower');
  play(s, [['elowen', 'item', 'locket'], ['@inv', 'primer', 'hand'], ['@choose', 'spell', 'unbind'], ['@choose', 'mix', 'tear'], ['@choose', 'mix', 'blacksand'], ['@choose', 'mix', 'toadstool'], ['varrick', 'item', 'mirror'], ['@choose', 'duel1', 'high'], ['@choose', 'duel2', 'low'], ['@choose', 'duel3', 'pearl']]);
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

// The Riddle Stair and the Warren: every random layout is solvable, a wrong answer warns before it kills, and a wrong turn only costs a walk.
for (let lore = 0; lore < 3; lore++) for (let steps = 0; steps < 3; steps++) for (let count = 0; count < 3; count++) {
  const u = G.newState(); u.room = 'sentbase'; Object.assign(u.flags, { lore, steps, count });
  let r = G.act(u, u.flags.safe, 'walk'); assert(r.say && !r.go && !r.die, 'with nothing asked, even the safe stair stops you once');
  r = G.act(u, u.flags.safe, 'walk'); assert.strictEqual(r.go.to, 'stair'); G.enter(u, r.go);
  for (const id of ['land1', 'land2', 'land3']) {
    assert.strictEqual(G.stairView(u).id, id);
    const right = G.answer(u, id), ids = G.stairView(u).stones.map(x => x || 'bare');
    assert(ids.includes(right) && G.findSpot(u, 'down'), `${id}: answer ${right} must be on a stone`);
    if (id === 'land2') {   // exactly one carving is honest when the answer step holds, and never for the other two
      const B = ['gull', 'crab', 'fish'], [x, y] = [B[steps], B[(steps + 1) % 3]];
      const honest = safe => [safe === x, safe !== y, safe !== x].filter(Boolean).length;
      assert.deepStrictEqual(B.filter(b => honest(b) === 1), [right]);
    }
    const v = JSON.parse(JSON.stringify(u)), wrong = 'stone' + (ids.findIndex(o => o !== right) + 1);
    const w1 = G.act(v, wrong, 'walk'); assert(w1.say && !w1.die && !w1.go && v.room === 'stair', 'first wrong stone should warn and leave you on the landing');
    assert(G.act(v, wrong, 'walk').die, 'second wrong stone should kill');
    r = G.act(u, G.stoneFor(u), 'walk'); assert(r.go, 'the right stone should carry you on'); G.enter(u, r.go);
  }
  assert.strictEqual(u.room, 'ledge'); u.room = 'sentbase';
  assert(G.act(u, u.flags.safe, 'walk').go, 'a solved stair lets you straight up');
}
for (let route = 0; route < 6; route++) {
  const u = G.newState(); u.room = 'tunnel'; u.flags.route = route;
  let r = G.act(u, 'stairs', 'walk');
  const lost = JSON.parse(JSON.stringify(u)), bad = r.choose.options.map(o => o[0]).find(o => !['bare', 'back', G.answer(u, 'warren')].includes(o));
  const l = G.choose(lost, 'warren', bad); assert(l.say && !l.die && !l.go && !l.choose, 'a wrong turn walks you back to the start');
  const b1 = G.choose(lost, 'warren', 'bare'); assert(b1.say && !b1.die, 'the unmarked passage warns first'); assert(G.choose(lost, 'warren', 'bare').die);
  for (let i = 0; i < 3; i++) r = G.choose(u, 'warren', G.answer(u, 'warren'));
  assert(r.go && r.go.to === 'bullhall' && u.flags.warren);
  u.room = 'tunnel'; assert(G.act(u, 'stairs', 'walk').go, 'once solved, the stairs just go up');
  // the Bull Hall: the stairs are barred until three plates are pressed in the rhyme's order backwards
  u.room = 'bullhall';
  const bb = JSON.parse(JSON.stringify(u)); assert(!G.act(bb, 'stairs', 'walk').die && G.act(bb, 'stairs', 'walk').die, 'the Bull warns once, then charges');
  const w0 = JSON.parse(JSON.stringify(u)), badPlate = ['plate1', 'plate2', 'plate3', 'plate4'].find(p => p !== G.plateFor(w0));
  assert(!G.act(w0, badPlate, 'walk').die && !w0.flags.bstep, 'a wrong plate warns and resets the count');
  for (let i = 0; i < 3; i++) assert(!G.act(u, G.plateFor(u), 'walk').die);
  assert(u.flags.bull_done && G.act(u, 'stairs', 'walk').go.to === 'cellar', 'with the Bull stilled the stairs lead to the cellar');
}

// Deaths that must happen.
const NO_WARNING = [];
const dies = (room, flags, spot, verb, item) => {
  const d = G.newState(); d.room = room; Object.assign(d.flags, flags);
  if (item) d.inv.push(item);
  // every death warns once first, the riddle stair included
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
for (const id of Object.keys(G.ITEMS)) { const h = G.newState(); h.inv.push(id); for (const v of ['look', 'hand', 'talk']) { const r = G.invAct(h, id, v); assert(r.say || r.map || r.choose, `${id}/${v}`); } }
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
  assert(texts.length >= 30, 'found only ' + texts.length + ' deaths');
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
// Lines that describe something the story changes must change with it, and people are never called "it".
{ const flat = r => (r.say || []).map(l => Array.isArray(l) ? l[1] : l).join(' ');
  for (const [room, spot, verb, f] of [['clockharbor', 'clockface', 'talk', 'clock'], ['clockharbor', 'folk', 'hand', 'clock'], ['clocktower', 'pendulum', 'hand', 'clock'], ['lighthouse', 'lamp', 'talk', 'lit'], ['corridor', 'study', 'hand', 'hound']]) {
    const a = G.newState(); a.room = room; const b = G.newState(); b.room = room; b.flags[f] = true;
    if (G.findSpot(a, spot) && G.findSpot(b, spot)) assert.notStrictEqual(flat(G.act(a, spot, verb)), flat(G.act(b, spot, verb)), `${room}.${spot} ${verb} ignores ${f}`);
  }
  const e = G.newState(); e.room = 'cellar'; e.inv = ['feather'];
  assert(!/\bit (isn't|has|is)\b|Whatever that is/.test(flat(G.act(e, 'guard', 'item', 'feather'))), 'a person was called "it"');
  // a guessed stair must not hide the landing hints
  const h = G.newState(); h.room = 'sentbase'; h.inv = Object.keys(G.ITEMS).filter(i => i !== 'emptylantern');   // everything earlier done; stair guessed, first landing solved
  h.flags = new Proxy({ pts_sentq: false, land2: false, land3: false, pts_aerie: false, warn_landing: false, steps: 0, count: 0 }, { get: (o, k) => k in o ? o[k] : true });
  assert(/second landing/.test(G.hints(h).q), 'hint book stuck on the sentinels: ' + G.hints(h).q);
  // the scoreboard must accept a perfect score and a full death album
  const gs = require('fs').readFileSync(__dirname + '/../tools/scoreboard.gs', 'utf8');
  assert(+gs.match(/num\(d\.score, (\d+)\)/)[1] >= G.MAX_SCORE && +gs.match(/num\(d\.deaths, (\d+)\)/)[1] >= G.DEATHS.length, 'scoreboard.gs caps are below the game totals');
  // finger slop: a near miss on a small hotspot counts, but never drags you into the sea
  const t = G.newState(); t.room = 'beach';
  assert.strictEqual(G.hitSpot(t, 186, 150, 10).id, 'bottle'); assert.strictEqual(G.hitSpot(t, 186, 150), null);
  assert.strictEqual(G.hitSpot(t, 160, 122, 10), null, 'slop must not pull a tap onto the sea'); }
// The ferry is retired: the bottle buys the magic map, it reaches every isle at once, and old saves holding a token get the map.
{ const m = fresh(); play(m, [['bottle', 'hand'], ['east', 'walk'], ['shop', 'walk'], ['bram', 'item', 'bottle'], ['door', 'walk']]);
  assert(G.has(m, 'compass') && G.canSail(m), 'Bram should trade the map for the bottle');
  for (const isle of Object.keys(G.ISLES)) { const c = JSON.parse(JSON.stringify(m)); assert(G.travel(c, isle).go, 'the map should reach ' + isle); }
  const old = G.newState(); old.flags.traded = true; old.flags.paid = true; old.inv = ['token', 'ring'];
  G.migrate(old); assert(G.has(old, 'compass') && !old.inv.includes('token') && old.flags.compass, 'an old save with a ferry token should get the map'); }
// The optional isles: wrong gifts and trespass warn before they kill, and the crest wins Orla without the princess.
{ const c = G.newState(); c.room = 'checker'; c.inv = ['poppy', 'chalk'];
  const w1 = G.act(c, 'redqueen', 'item', 'poppy'); assert(w1.say && !w1.die); assert(G.act(c, 'redqueen', 'item', 'poppy').die, 'red to the Red Queen should kill the second time');
  assert(!G.act(c, 'whitequeen', 'item', 'chalk').die && G.has(c, 'chalk'), 'chalk to the White Queen is only a sigh');
  const g = G.newState(); g.room = 'thorngate';
  assert(!G.act(g, 'gate', 'walk').die && G.act(g, 'gate', 'walk').die, 'the archer warns once, then shoots');
  g.flags = { archer_ok: true }; assert(G.act(g, 'gate', 'walk').go);
  const r = G.newState(); r.room = 'thorngarden'; r.inv = ['shears'];
  assert(!G.act(r, 'roses', 'hand').die && G.act(r, 'roses', 'hand').die, 'taking a rose unasked warns, then kills');
  assert(!G.has(r, 'rose') && !G.act(r, 'roses', 'item', 'shears').die && !G.has(r, 'rose'), 'no rose without the Beast\'s leave');
  const o = G.newState(); o.room = 'hall'; o.inv = ['crest', 'letter'];
  assert(!o.flags.trust); G.act(o, 'orla', 'item', 'crest'); assert(o.flags.trust, 'the crest should win Orla\'s trust');
  assert(G.act(o, 'orla', 'item', 'letter').say && o.flags.unmasked, 'with the crest shown, Orla reads the letter'); }
// The Steward shows himself at the gate once, and after that his raven watches from every perch until he is beaten.
{ const v = G.newState(); v.room = 'square'; v.inv = ['ring'];
  assert(!G.findSpot(v, 'spy'), 'no raven before you have met him');
  const r = G.act(v, 'guards', 'item', 'ring'); assert(v.flags.met_varrick && r.say.some(l => Array.isArray(l) && l[0] === 'varrick'), 'Varrick should come out to the gate');
  assert(!G.act(v, 'guards', 'item', 'ring').say.some(l => Array.isArray(l) && l[0] === 'varrick'), 'only once');
  for (const room of Object.keys(G.SPY)) { v.room = room; assert(G.findSpot(v, 'spy') && G.act(v, 'spy', 'look').say, 'the raven should watch in ' + room); }
  v.flags.beaten = true; assert(!G.findSpot(v, 'spy'), 'the raven goes when its master does'); }
// The Isle of Sayings and the Drowned Court: each danger warns before it kills, and the riddle has one right answer.
{ const y = G.newState(); y.room = 'sayings';
  assert(!G.act(y, 'pond', 'walk').die && G.act(y, 'pond', 'walk').die, 'the pond warns, then drowns');
  assert(!G.findSpot(y, 'bookworm'), 'the Bookworm hides while the Early Bird is awake');
  const d = G.newState(); d.room = 'drownedshore'; d.inv = ['ring', 'coin', 'feather', 'lantern'];
  assert(!G.act(d, 'river', 'hand').die && G.act(d, 'river', 'hand').die, 'the river warns, then takes your memory');
  assert(!G.act(d, 'gate', 'walk').choose, 'no riddle before the toll'); G.act(d, 'tollman', 'item', 'coin'); assert(!d.flags.toll_paid, 'gold is no toll');
  G.act(d, 'tollman', 'item', 'ring'); assert(d.flags.toll_paid && G.has(d, 'ring'), 'the ring is offered and returned');
  const q = G.act(d, 'gate', 'walk'); assert.strictEqual(q.choose.id, 'riddle');
  const wrong = JSON.parse(JSON.stringify(d)); assert(!G.choose(wrong, 'riddle', 'heart').die && G.choose(wrong, 'riddle', 'secret').die, 'a wrong word warns, then kills');
  assert.strictEqual(G.choose(d, 'riddle', 'word').go.to, 'drownedcourt'); d.room = 'drownedcourt';
  assert(!G.act(d, 'feast', 'hand').die && G.act(d, 'feast', 'hand').die, 'the feast warns, then keeps you');
  G.act(d, 'tideking', 'item', 'lantern'); assert(!d.flags.maren_free); G.act(d, 'tideking', 'item', 'feather'); assert(d.flags.maren_free && G.has(d, 'feather'), 'the feather frees the queen and is kept');
  const m = G.newState(); m.room = 'mistshore'; m.inv = ['lantern']; assert(!G.act(m, 'wisp', 'item', 'lantern').go, 'the wisp leads nowhere until the Oracle has spoken'); }
// Spells: each needs its three ingredients and its one right place, nothing is used up, and rain opens a second way into the castle.
{ const c = G.newState(); c.room = 'beach'; c.inv = ['primer'];
  assert.strictEqual(G.invAct(c, 'primer', 'hand').choose.id, 'spell');
  assert(/still need/.test(G.choose(c, 'spell', 'rain').say[0]), 'a charm without its ingredients only lists them');
  c.inv = ['primer', 'daisy', 'toadstool', 'chalk', 'thorn', 'cog', 'tear', 'blacksand'];
  castAll(c, 'rain'); assert(!c.flags.rained, 'rain does nothing away from the square');
  castAll(c, 'birds'); assert(!c.flags.raven_turned, 'no bird to speak to before the raven follows you');
  castAll(c, 'unbind'); assert(!c.flags.elowen_unbound, 'the Unbinding waits for the tower');
  c.room = 'square'; assert(!G.act(c, 'castle', 'walk').go, 'the gate is guarded in fine weather');
  c.flags.met_varrick = true; assert(G.findSpot(c, 'spy')); castAll(c, 'birds'); assert(c.flags.raven_turned && !G.findSpot(c, 'spy'), 'Bird-Tongue turns the raven and it leaves');
  castAll(c, 'rain'); assert(c.flags.rained && c.inv.length === 8, 'rain falls and nothing is used up');
  assert.strictEqual(G.act(c, 'castle', 'walk').go.to, 'corridor', 'in the rain the gate is a second way in');
  c.room = 'tower'; castAll(c, 'unbind'); assert(c.flags.elowen_unbound);
  // the last fight: the mirror only cracks the pearl; then three exchanges, each wrong guess warned once
  c.inv.push('mirror'); let d = G.act(c, 'varrick', 'item', 'mirror'); assert(c.flags.pearl_cracked && !c.flags.beaten && d.choose.id === 'duel1');
  const lost = JSON.parse(JSON.stringify(c)), w1 = G.choose(lost, 'duel1', 'low'); assert(!w1.die && w1.choose.id === 'duel1', 'a wrong parry warns and asks again'); assert(G.choose(lost, 'duel1', 'lunge').die, 'a second wrong parry kills');
  assert.strictEqual(G.act(c, 'varrick', 'item', 'mirror').choose.id, 'duel1', 'the duel can be taken up again');
  d = G.choose(c, 'duel1', 'high'); d = G.choose(c, 'duel2', 'low'); assert.strictEqual(d.choose.id, 'duel3'); d = G.choose(c, 'duel3', 'pearl');
  assert(c.flags.beaten && d.say.some(l => /candlestick/.test(l)), 'striking the pearl ends it, and the freed princess joins in');
  // ingredients can always be picked again, so no charm can strand you
  const q = G.newState(); q.room = 'checker'; G.act(q, 'chalk', 'hand'); G.act(q, 'redqueen', 'item', 'chalk'); assert(!G.has(q, 'chalk') && G.findSpot(q, 'chalk')); G.act(q, 'chalk', 'hand'); assert(G.has(q, 'chalk'));
  assert(G.act(q, 'redqueen', 'item', 'chalk').say && G.has(q, 'chalk'), 'the Red Queen only wants one'); }
// The five: the brook warns before it scalds and only throne ice cools it; the lamp swap buys one mistake in the duel; the spy changes feathers.
{ const b = G.newState(); b.room = 'thornshore'; b.inv = ['icicle', 'kelp'];
  assert(!G.act(b, 'brook', 'walk').die && G.act(b, 'brook', 'walk').die, 'the brook warns, then scalds');
  G.act(b, 'brook', 'item', 'kelp'); assert(!b.flags.brook_cool); G.act(b, 'brook', 'item', 'icicle'); assert(b.flags.brook_cool && G.act(b, 'brook', 'walk').go.to === 'thorngate');
  const k = G.newState(); k.room = 'checker'; G.act(k, 'whitethrone', 'hand'); assert(G.has(k, 'icicle'), 'the white throne gives ice, and gives it again'); k.inv = []; G.act(k, 'whitethrone', 'hand'); assert(G.has(k, 'icicle'));
  const d = G.newState(); d.room = 'tower'; d.inv = ['mirror']; d.flags.lamp_swapped = true; G.act(d, 'varrick', 'item', 'mirror');
  const free = G.choose(d, 'duel1', 'low'); assert(!free.die && !d.flags.warn_duel && free.choose.id === 'duel1', 'the swapped lamp forgives one mistake');
  assert(d.flags.lamp_luck && G.choose(d, 'duel1', 'low').say && d.flags.warn_duel, 'but only one');
  const y = G.newState(); y.flags.met_varrick = true; const names = Object.keys(G.DISGUISE).map(r => { y.room = r; return G.findSpot(y, 'spy').name; });
  assert.strictEqual(new Set(names).size, 5, 'a different bird on every perch');
  y.room = 'beach'; const one = G.act(y, 'spy', 'look').say.join(' '); y.room = 'checker'; G.act(y, 'spy', 'look'); y.room = 'stair'; const three = G.act(y, 'spy', 'look').say.join(' ');
  assert(/Odd\./.test(one) && /changes its feathers/.test(three), 'the more disguises you spot, the surer you are');
  const c = G.newState(); c.room = 'corridor'; assert(G.act(c, 'chink', 'look').say.some(l => Array.isArray(l) && l[0] === 'varrick') && c.flags.peeked); }
// Every item needs a drawing: the bag draws each one, and a missing icon once locked it for good.
{ const art = require('fs').readFileSync(__dirname + '/../js/art.js', 'utf8'), from = art.indexOf('const items = {');
  for (const id of Object.keys(G.ITEMS)) assert(new RegExp('\\n    ' + id + ': c =>').test(art.slice(from)), 'no icon drawn for item: ' + id); }
module.exports = { SOLUTION };
if (require.main === module) console.log('walkthrough ok — long ending', s.score, 'of', G.MAX_SCORE, '| short ending', t.score);

// Three more: the lures warn then kill unless looked at first; the armour needs trust, all three words and the right order; the watch dance only for the whistle.
{ const c = G.newState(); c.room = 'checker'; c.flags.met_varrick = c.flags.spy_square = true;
  assert(G.findSpot(c, 'cup'), 'the cup appears once the watcher has been noticed'); assert(!G.act(c, 'cup', 'hand').die); assert(G.act(c, 'cup', 'hand').die, 'drinking blind kills on the second try');
  const w = G.newState(); w.room = 'checker'; w.flags.met_varrick = w.flags.spy_square = true; G.act(w, 'cup', 'look'); assert(!G.act(w, 'cup', 'hand').die && !G.findSpot(w, 'cup'), 'looked at first, the cup is poured away');
  const g = G.newState(); g.room = 'gallery'; g.inv = ['ring']; assert(!G.act(g, 'armour', 'talk').choose, 'the armour is deaf to strangers');
  G.act(g, 'tobble', 'item', 'ring'); let r = G.act(g, 'armour', 'talk'); assert(!r.choose.options.some(o => o[0] === 'right'), 'no right answer until all three words are known');
  g.flags.word_tide = g.flags.word_keeps = g.flags.word_faith = true; r = G.act(g, 'armour', 'talk'); assert(r.choose.options.some(o => o[0] === 'right'));
  assert(!G.choose(g, 'password', 'wrong1').die); assert(G.choose(g, 'password', 'wrong1').die, 'a wrong password kills on the second try');
  G.choose(g, 'password', 'right'); assert.strictEqual(G.act(g, 'armour', 'walk').go.to, 'hall');
  const d = G.newState(); d.room = 'drownedcourt'; d.inv = ['whistle', 'coin']; G.act(d, 'bones', 'item', 'coin'); assert(!G.has(d, 'bonekey')); G.act(d, 'bones', 'item', 'whistle'); G.act(d, 'treasure', 'item', 'bonekey'); assert(G.has(d, 'locket') && G.has(d, 'whistle')); }
console.log('three more ok');

// All of the above: charms are mixed in order; the loan shelf lends one thing at a time against the pearl; the Press and the forge warn, then kill.
{ const c = G.newState(); c.room = 'square'; c.inv = ['primer', 'daisy', 'toadstool', 'chalk'];
  let r = G.choose(c, 'spell', 'rain'); assert.strictEqual(r.choose.id, 'mix'); r = G.choose(c, 'mix', 'chalk'); assert(!r.choose && !c.flags.rained, 'the wrong ingredient first spoils the charm');
  castAll(c, 'rain'); assert(c.flags.rained, 'the rhyme\'s order works');
  const b = G.newState(); b.room = 'shop'; assert(!G.has(b, 'bar') && (G.choose(b, 'loan', 'bar'), !G.has(b, 'bar')), 'no pledge, no loan');
  b.inv = ['pearl']; G.act(b, 'bram', 'item', 'pearl'); G.choose(b, 'loan', 'bar'); G.choose(b, 'loan', 'draught'); assert(G.has(b, 'bar') && !G.has(b, 'draught'), 'one tool at a time');
  G.act(b, 'bram', 'item', 'bar'); G.choose(b, 'loan', 'pearl'); assert(G.has(b, 'pearl') && !G.has(b, 'bar') && !b.flags.pledged, 'the pearl comes back');
  const p = G.newState(); p.room = 'bullhall'; p.flags.bull_done = true; G.act(p, 'passage', 'walk'); assert(!G.choose(p, 'press', 'run').die); assert(G.choose(p, 'press', 'run').die);
  const f = G.newState(); f.room = 'gearworks'; f.flags.clock = true; r = G.act(f, 'anvil', 'hand'); assert(!r.choose.options.some(o => o[0] === 'rain')); r = G.choose(f, 'forge', 'fight'); assert(r.choose && !r.die); assert(G.choose(f, 'forge', 'fight').die);
  const t = G.newState(); t.room = 'drownedshore'; t.inv = ['draught']; G.act(t, 'boat', 'item', 'draught'); assert(!t.flags.ferried, 'the dead pay'); t.inv.push('pennies'); G.act(t, 'boat', 'item', 'draught'); assert(t.flags.ferried && G.has(t, 'draught')); }
console.log('all of the above ok');

// The boatman is the watcher as a man: he warns, then drowns you, unless you look first. A wrong turn deep in the Warren drops you into the Sump, which has one way out.
{ const b = G.newState(); b.room = 'docks'; b.flags.met_varrick = b.flags.spy_square = b.flags.spy_beach = true; assert(G.findSpot(b, 'boatman')); assert(!G.act(b, 'boatman', 'walk').die); assert(G.act(b, 'boatman', 'hand').die);
  const u = G.newState(); u.room = 'tunnel'; u.inv = ['lantern']; let r = G.act(u, 'stairs', 'walk'); r = G.choose(u, 'warren', G.answer(u, 'warren'));
  const bad = r.choose.options.map(o => o[0]).find(o => !['bare', 'back', G.answer(u, 'warren')].includes(o)); r = G.choose(u, 'warren', bad); assert.strictEqual(r.choose.id, 'sump');
  assert(G.choose(u, 'sump', 'wall').choose); assert(!G.choose(u, 'sump', 'light').die); assert(G.choose(JSON.parse(JSON.stringify(u)), 'sump', 'light').die); assert(!G.choose(u, 'sump', 'chain').choose && u.room === 'tunnel'); }
console.log('boatman and sump ok');
// The hint book answers for the side isle you are standing on, not only for the main road.
{ const h = G.newState(); h.flags.compass = true; const mainQ = G.hints(h).q;
  h.room = 'checker'; assert(/Checkered/.test(G.hints(h).q)); h.room = 'thorngate'; assert(/Checkered/.test(G.hints(h).q));
  h.room = 'sayings'; assert.strictEqual(G.hints(h).q, mainQ); h.inv.push('lantern'); assert(/Sayings/.test(G.hints(h).q));
  h.room = 'beach'; assert.strictEqual(G.hints(h).q, mainQ); }
console.log('side-isle hints ok');

// The chart's per-isle counts add up to the whole score, and the map can land on any Crown stop.
{ const t = G.tally(G.newState()), c = G.newState(); c.flags.compass = true;
  assert.strictEqual(Object.values(t).reduce((a, [, n]) => a + n, 0), G.MAX_SCORE, 'run node tools/chart_points.js write');
  assert.strictEqual(G.travel(c, 'crown', 'cliffs').go.to, 'cliffs'); assert.strictEqual(G.travel(c, 'crown').go.to, 'docks'); assert(!G.travel(c, 'crown', 'beach').go, 'already on the beach');
  console.log('chart counts and Crown stops ok'); }

// Every death in the album has an isle to be looked for on.
assert.deepStrictEqual(G.DEATHS.map(d => d[1]).filter(t => !G.DEATH_AT[t]), [], 'run node tools/chart_points.js write'); console.log('death album clues ok');
