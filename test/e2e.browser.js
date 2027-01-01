// Plays the whole long ending in a real browser at phone size, through the real taps:
// icon bar, bag, sea chart, choice panels. Needs Playwright and a server on the repo root.
// Run: python3 -m http.server 8765 &   then   node test/e2e.browser.js [http://localhost:8765/]
const { chromium } = require('playwright');
const { SOLUTION } = require('./walkthrough.test.js');
const URL = process.argv[2] || 'http://localhost:8765/';

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(URL);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cot_speed', '5'); localStorage.setItem('cot_talk', 'text'); localStorage.setItem('cot_music', 'off'); localStorage.setItem('cot_sound', 'off'); });
  await p.reload(); await p.waitForTimeout(500);
  // Watch the game from outside: keep the live state and count every action the engine really performs.
  await p.evaluate(() => {
    const G = window.Game; window.__n = 0;
    for (const k of ['act', 'choose', 'travel', 'invAct']) { const o = G[k]; G[k] = (...a) => { const r = o(...a); window.__n++; if (r && r.choose) window.__ch = r.choose; return r; }; }
    const ns = G.newState; G.newState = (...a) => (window.__s = ns(...a));
  });
  await p.click('#t-new'); await p.waitForTimeout(400); await p.click('#intro-skip');
  const settle = async () => {   // turn pages until nothing is left to read
    for (let quiet = 0, i = 0; quiet < 3 && i < 80; i++) {
      if (await p.isVisible('#death')) throw new Error('died: ' + await p.textContent('#death-text'));
      if (await p.isVisible('#msg')) { await p.click('#msg'); quiet = 0; await p.waitForTimeout(120); } else { quiet++; await p.waitForTimeout(160); }
    }
  };
  const acted = async n0 => { for (let i = 0; i < 120; i++) { if (await p.evaluate(() => window.__n) > n0) return; if (await p.isVisible('#msg')) await p.click('#msg'); await p.waitForTimeout(150); } throw new Error('the game never performed the action'); };
  await settle();
  const tapSpot = async id => {
    const pt = await p.evaluate(id => { const G = window.Game, s = window.__s, sp = G.findSpot(s, id); if (!sp) return null; const [x, y, w, h] = sp.rect;
      for (let j = 1; j < 8; j++) for (let i = 1; i < 8; i++) { const px = x + w * i / 8, py = y + h * j / 8; if (G.hitSpot(s, px, py) === sp) return [px, py]; } return null; }, id);
    if (!pt) throw new Error('cannot tap spot ' + id);
    const box = await p.locator('#screen').boundingBox();
    await p.touchscreen.tap(box.x + pt[0] / 320 * box.width, box.y + pt[1] / 200 * box.height);
  };
  const doStep = async ([spot, verb, item]) => {
    // a conversation left open is closed first, so its Goodbye is not mistaken for this step's action
    if (spot !== '@choose' && await p.isVisible('#choice')) { const bye = await p.evaluate(() => window.__ch.options.findIndex(o => o[0] === 'bye')); await p.click(`#choice-opts button:nth-child(${bye + 1})`); await settle(); }
    const n0 = await p.evaluate(() => window.__n);
    if (spot === '@choose') {
      await p.waitForSelector('#choice:not([hidden])', { timeout: 8000 });
      const i = await p.evaluate(opt => window.__ch.options.findIndex(o => o[0] === opt), item);
      if (i < 0) throw new Error(`no option ${item} in ${verb}`);
      await p.click(`#choice-opts button:nth-child(${i + 1})`);
    } else if (spot === '@inv') {   // ['@inv', item, verb]: open the bag, pick the verb, tap the item
      await p.click('#btn-inv'); await p.click(`[data-iverb=${item}]`); await p.click(`.inv-item[data-id=${verb}]`);
    } else if (spot === '@sail') {
      if (!(await p.isVisible('#map'))) await p.click('#btn-map');   // a boat may already have opened the chart
      await p.waitForSelector('#map:not([hidden])');
      const sp = await p.evaluate(k => Art.MAP_SPOTS[k], verb), box = await p.locator('#mapcv').boundingBox();
      await p.touchscreen.tap(box.x + sp[0] / 320 * box.width, box.y + sp[1] / 200 * box.height);
    } else {
      if (await p.isVisible('#map')) await p.click('#map-close');
      if (verb === 'item') { await p.click('#btn-inv'); await p.click('[data-iverb=select]'); await p.click(`.inv-item[data-id=${item}]`); }
      // ONETAP=1: wherever a plain tap would pick this verb by itself, leave the Walk cursor up and let it
      else if (process.env.ONETAP && await p.evaluate(([id, v]) => window.Game.smartVerb(window.__s, id) === v, [spot, verb])) { await p.click('[data-verb=walk]'); if (verb !== 'walk') oneTaps++; }
      else await p.click(`[data-verb=${verb}]`);
      await tapSpot(spot);
    }
    await acted(n0); await settle();
  };
  const t0 = Date.now(); let i = 0, oneTaps = 0;
  for (const [room, st] of SOLUTION) {
    i++;
    const here = await p.evaluate(() => window.__s.room);
    let steps;
    if (typeof st !== 'function') steps = [st];
    else if (room === 'sentbase') steps = [['granite', 'talk'], ['@choose', 'ask_granite', 'other'], [await p.evaluate(() => window.__s.flags.safe), 'walk']];   // ask the clever question first: it is worth points
    else if (room === 'stair') steps = [[await p.evaluate(() => Game.stoneFor(window.__s)), 'walk']];
    else if (room === 'tunnel') steps = [['stairs', 'walk'], 0, 0, 0];
    else if (room === 'bullhall') steps = (await p.evaluate(() => window.__s.flags.bull_done)) ? [] : [[await p.evaluate(() => Game.plateFor(window.__s)), 'walk']];
    else throw new Error('unknown puzzle step in ' + room);
    if (here !== room) throw new Error(`step ${i}: expected to be in ${room}, but the game is in ${here} (${JSON.stringify(st)})`);
    for (let k = 0; k < steps.length; k++) {
      const s2 = steps[k] || ['@choose', 'warren', await p.evaluate(() => Game.answer(window.__s, 'warren'))];
      try { await doStep(s2); } catch (e) { await p.screenshot({ path: '/tmp/e2e-fail.png' }); throw new Error(`step ${i} ${JSON.stringify(s2)} in ${room}: ${e.message}`); }
    }
  }
  await p.waitForSelector('#end:not([hidden])', { timeout: 10000 });
  const title = await p.textContent('#end-title'), score = await p.textContent('#end-score');
  console.log(`e2e: ${SOLUTION.length} steps in ${Math.round((Date.now() - t0) / 1000)}s -> "${title}", ${score}; console errors: ${errs.length}` + (process.env.ONETAP ? `; ${oneTaps} steps done by one tap` : ""), errs.slice(0, 3));
  if (process.env.SHOT) { await p.waitForTimeout(1100); await p.screenshot({ path: process.env.SHOT }); }   // a picture of the ending, fireworks and all
  await b.close();
  if (!/Happily Ever After/.test(title) || errs.length || !score.includes(await (async () => String(require('../js/game.js').MAX_SCORE))())) process.exit(1);
})().catch(e => { console.error('E2E FAILED:', e.message); process.exit(1); });
