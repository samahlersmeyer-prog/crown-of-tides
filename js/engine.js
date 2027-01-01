// Crown of Tides — engine: render loop, walking, icon bar, cursors, dialogs, map, save slots, sound.
(function () {
  'use strict';
  const G = window.Game, A = window.Art, M = window.Music;
  const $ = id => document.getElementById(id);
  const cv = $('screen'), cx = cv.getContext('2d');
  cx.imageSmoothingEnabled = false;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.body.classList.toggle('mouse', mouse);

  let s = G.newState();
  let verb = 'walk', item = null;
  let walking = null;
  let frame = 0, dir = 1, frameT = 0, view = 's', pose = null, poseAt = 0, heroTalk = false, face = null, mouthUntil = 0;
  let queue = [], afterMsgs = null;
  let snapshot = null;       // state before the last action, for "Try again"
  let busy = true;
  let scene = null;          // cinematic painter while the intro plays
  let fade = 0;
  const pref = (k, d) => { const v = localStorage.getItem('cot_' + k); return v === null ? d : v === 'on'; };
  const num = (k, d) => { const v = parseInt(localStorage.getItem('cot_' + k), 10); return isNaN(v) ? d : v; };
  let soundOn = pref('sound', true);
  let volume = num('vol', 7), speed = num('speed', pref('fast', false) ? 5 : 3);
  let talkMode = localStorage.getItem('cot_talk') || 'both';   // text | both | speech, like the CD versions
  let pinned = pref('pinned', false);
  let oneTap = pref('onetap', true), sfx2 = pref('sfx2', false);   // sfx2: the newer noise-made effects, off until someone has listened to them
  // Who is playing. Each name has its own saves and death album; no name keeps the plain keys.
  const clean = n => (n || '').replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 12);
  let player = clean(localStorage.getItem('cot_player')), explorer = pref('explorer', false), playing = false;
  const slug = () => player.toLowerCase().replace(/ /g, '_');
  const key = k => 'cot2_' + (player ? slug() + '_' : '') + k;
  const clock = secs => { const m = Math.floor(secs / 60); return (m >= 60 ? Math.floor(m / 60) + 'h ' : '') + (m % 60) + 'm'; };
  const album = () => { try { const a = JSON.parse(localStorage.getItem('cot_album' + (player ? '_' + slug() : ''))); if (Array.isArray(a)) return a; } catch (e) {} return []; };
  M.setOn(pref('music', true)); M.setVolume(volume / 10);
  document.body.classList.toggle('pinned', pinned);

  // ---------- sound effects ----------
  let ac = null;
  const tone = (notes, type = 'square', len = 0.12, vol = 0.05) => {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      notes.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + i * len;
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(Math.max(0.0002, vol * volume / 7), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len * 0.95);
        o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + len);
      });
    } catch (e) { /* audio is optional */ }
  };
  // Filtered noise for the sounds a beep cannot make: a splash, a whoosh, a thud, a shimmer.
  const noise = (len, f0, f1, vol = 0.08) => {
    if (!soundOn || !sfx2) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const n = Math.floor(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(), flt = ac.createBiquadFilter(), g = ac.createGain(), t0 = ac.currentTime;
      src.buffer = buf; flt.type = 'bandpass'; flt.frequency.setValueAtTime(f0, t0); flt.frequency.exponentialRampToValueAtTime(f1, t0 + len);
      g.gain.setValueAtTime(Math.max(0.0002, vol * volume / 7), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      src.connect(flt).connect(g).connect(ac.destination); src.start(t0);
    } catch (e) { /* audio is optional */ }
  };
  const sfx = {
    // a big solve must not sound like picking up a pebble: two notes, four, or a fanfare with a low voice under it
    score: n => { if (n >= 5) { tone([523, 659, 784, 1047, 1319, 1568], 'square', 0.07); tone([262, 330, 392, 523], 'triangle', 0.105, 0.06); noise(0.3, 5000, 9000, 0.03); } else tone(n >= 3 ? [523, 659, 784, 1047] : [784, 1047], 'square', 0.08); },
    die: () => tone([392, 330, 262, 196, 131], 'triangle', 0.22, 0.08),
    bonk: () => { tone([147, 110], 'triangle', 0.06, 0.05); noise(0.06, 220, 110, 0.1); },
    win: () => tone([523, 523, 784, 659, 784, 1047, 1047], 'square', 0.16),
    tick: () => tone([880], 'square', 0.03, 0.025),
    page: () => tone([330], 'triangle', 0.04, 0.03),
    take: () => tone([659, 880, 1175], 'triangle', 0.07, 0.06),
    door: () => { tone([196, 147], 'triangle', 0.09, 0.05); noise(0.2, 900, 300, 0.04); }
  };
  // Every button answers with a tick, so a tap never lands in silence.
  document.addEventListener('click', e => { if (e.target.closest('button')) sfx.tick(); }, true);

  const MOOD = { varrick: 'tower', tideking: 'deep', tollman: 'deep', beast: 'thorns' }; let mood = null;
  const themeFor = () => {
    const r = s.room;
    if (s.won) return 'title';
    if (r === 'tower') return s.flags.beaten ? 'reef' : 'tower';
    if (['tunnel', 'bullhall', 'cellar', 'hall', 'corridor', 'kitchen', 'study', 'gallery'].includes(r)) return 'castle';
    if (r === 'inn') return 'inn';
    return G.ROOMS[r].isle;
  };

  // ---------- status bar ----------
  const status = txt => { $('status-left').textContent = txt || G.ROOMS[s.room].name; };
  let shown = -1;   // while a reward is counting up, the number on the bar; -1 the rest of the time
  const updateScore = () => { shown = -1; $('score').textContent = `Score: ${s.score} of ${G.MAX_SCORE}`; };

  // ---------- messages with talker portraits ----------
  const SPEAKER = { tobble: 'Tobble', pedlar: 'The Pedlar', tollman: 'The Tollman', tideking: 'The Tide King', maren: 'Queen Maren', finn: 'Finn', bookworm: 'The Bookworm', earlybird: 'The Early Bird', wetblanket: 'The Wet Blanket', busybee: 'The Busy Bee', redqueen: 'The Red Queen', whitequeen: 'The White Queen', pawn: 'Pawn', beast: 'The Beast', briar: 'Lord Briar', wren: 'Wren', rowan: 'Rowan', bram: 'Old Bram', nell: 'Ferrywoman', oracle: 'The Oracle', pim: 'Pim', hester: 'Hester', fishmonger: 'Fishmonger', guard: 'Guard', granite: 'Granite', basalt: 'Basalt', nerissa: 'Queen Nerissa', elowen: 'Elowen', orla: 'Captain Orla', varrick: 'Varrick', king: 'King Aldous', marla: 'Marla', fennick: 'Fennick', weft: 'Madame Weft', anvil: 'Anvil', bertha: 'Bertha', goggle: 'Goggle', lugs: 'Lugs', snoot: 'Snoot', lick: 'Lick', grabby: 'Grabby' };
  function showMsgs(lines, then) {
    if (!lines || !lines.length) { if (then) then(); return; }
    queue = lines.slice(); afterMsgs = then || null; nextMsg();
  }
  // ---------- spoken dialogue (browser speech, one voice per character) ----------
  const VOICE = {
    pedlar: ['m', 1.2, 1.05], tobble: ['m', 1.15, 1.1],
    tollman: ['m', 0.3, 0.75], tideking: ['m', 0.05, 0.7], maren: ['f', 0.95, 0.9], finn: ['m', 1.7, 1.15], bookworm: ['m', 1.2, 0.9], earlybird: ['f', 1.5, 1.2], wetblanket: ['m', 0.6, 0.8], busybee: ['m', 1.6, 1.25],
    redqueen: ['f', 0.7, 1.05], whitequeen: ['f', 1.3, 0.85], pawn: ['m', 1.4, 1.1], beast: ['m', 0.1, 0.8], briar: ['m', 0.7, 0.95], wren: ['f', 1.15, 1.05],
    narrator: ['m', 0.95, 0.98], rowan: ['m', 1.1, 1.02], bram: ['m', 0.75, 0.9], nell: ['f', 0.8, 0.9], oracle: ['f', 0.6, 0.78],
    pim: ['m', 1.5, 1.15], hester: ['f', 0.85, 0.92], fishmonger: ['m', 0.6, 0.95], guard: ['m', 0.7, 1], granite: ['m', 0.2, 0.75],
    basalt: ['m', 0.35, 0.85], nerissa: ['f', 1.05, 0.9], elowen: ['f', 1.2, 1], orla: ['f', 0.8, 1], varrick: ['m', 0.5, 0.85],
    king: ['m', 0.65, 0.85], marla: ['f', 1, 1.05], fennick: ['m', 1.3, 1.1], weft: ['f', 0.5, 0.8], anvil: ['m', 0.3, 0.9],
    bertha: ['f', 0.9, 0.95], goggle: ['m', 1.9, 1.25], lugs: ['m', 1.7, 1.2], snoot: ['m', 1.6, 1.15], lick: ['f', 1.9, 1.25], grabby: ['m', 1.8, 1.3]
  };
  const FEMALE = /female|samantha|victoria|karen|zira|susan|fiona|moira|tessa|serena|kate|hazel|libby|sonia|aria|jenny/i;
  const MALE = /\bmale|daniel|alex|david|mark|fred|george|rishi|arthur|oliver|guy|ryan|thomas|aaron/i;
  const speech = window.speechSynthesis;
  // The device's better voices (Premium, Enhanced, Siri, Natural, Neural) sound far less like a machine, so they come first,
  // and each character keeps one voice of their own from the best that are installed.
  const GOOD = /premium|enhanced|natural|neural|siri|online/i;
  function pickVoice(g, who) {
    const en = speech.getVoices().filter(v => /^en/i.test(v.lang));
    const fits = en.filter(v => (g === 'f' ? FEMALE : MALE).test(v.name) && !(g === 'm' && FEMALE.test(v.name)));
    const pool = fits.length ? fits : en, best = pool.filter(v => GOOD.test(v.name + ' ' + v.voiceURI)), from = best.length ? best : pool;
    if (!from.length) return null;
    let h = 0; for (const ch of String(who || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return from[h % from.length];
  }
  // Recorded voices: every line the build could reach has a clip named by a hash of its speaker and text (tools/voice_corpus.js
  // makes the list, tools/voice_build.py the clips). A line without a clip falls back to the device's own speech.
  let voiceIdx = null, clip = null;
  fetch('assets/voice/index.json').then(r => r.ok ? r.json() : []).then(a => { voiceIdx = new Set(a); }).catch(() => {});
  const voiceKey = (who, text) => { let h = 2166136261; for (const ch of who + '|' + text) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  function synth(who, text, done) {
    if (!speech) return false;
    const [g, pitch, rate] = VOICE[who] || VOICE.narrator;
    const u = new SpeechSynthesisUtterance(text.replace(/\n+/g, ' '));
    u.voice = pickVoice(g, who); u.pitch = 1 + (pitch - 1) * 0.4; u.rate = 1 + (rate - 1) * 0.6; u.rate = u.rate * (speed >= 4 ? 1.15 : 1); u.volume = volume / 10;
    if (done) u.onend = done;
    speech.speak(u); return true;
  }
  function speak(who, text, done) {
    if (talkMode === 'text' || volume === 0) return false;
    hush();
    const k = voiceKey(who, text);
    if (!voiceIdx || !voiceIdx.has(k)) return synth(who, text, done);
    const a = clip = warm && warm.k === k ? warm.a : new Audio('assets/voice/' + k + '.mp3'); warm = null; a.volume = volume / 10; a.playbackRate = speed >= 4 ? 1.12 : 1;
    let fell = false; const fall = () => { if (fell || clip !== a) return; fell = true; clip = null; synth(who, text, done); };
    a.onended = () => { if (clip === a) { clip = null; if (done) done(); } }; a.onerror = fall;
    const pl = a.play(); if (pl && pl.catch) pl.catch(fall);
    return true;
  }
  // While one line is being read, the next one's clip is fetched, so there is no silence between them.
  let warm = null;
  const warmUp = line => { if (talkMode === 'text' || volume === 0 || !voiceIdx || !line) return; const k = voiceKey(Array.isArray(line) ? line[0] : 'narrator', Array.isArray(line) ? line[1] : line); if (!voiceIdx.has(k)) return; const a = new Audio('assets/voice/' + k + '.mp3'); a.preload = 'auto'; a.load(); warm = { k, a }; };
  const hush = () => { if (clip) { const a = clip; clip = null; a.onended = a.onerror = null; a.pause(); } if (speech) speech.cancel(); };

  function nextMsg() {
    hush();
    if (!queue.length) { A.live.talker = null; heroTalk = false; face = null; A.live.mouth = 0; if (mood) { mood = null; M.start(themeFor()); } $('msg').hidden = true; busy = false; const f = afterMsgs; afterMsgs = null; if (f) f(); return; }
    busy = true;
    const line = queue.shift(), who = Array.isArray(line) ? line[0] : null, text = Array.isArray(line) ? line[1] : line;
    const speaker = who === 'rowan' ? null : who;
    if (speaker !== A.live.talker) { A.live.talker = speaker; A.live.since = performance.now() / 1000; }
    // the music follows the story: the Steward brings his own theme with him, the drowned king brings the deep
    const want = MOOD[who] || null; if (want && want !== mood && themeFor() !== want) { mood = want; M.start(want); }
    const pc = $('portrait'), p = pc.getContext('2d');
    p.clearRect(0, 0, pc.width, pc.height);
    A.live.mouth = 0; pc.hidden = !(who && A.portrait(p, who)); heroTalk = who === 'rowan'; face = pc.hidden ? null : who; mouthUntil = performance.now() + Math.min(5000, text.length * 55);
    $('msg-who').textContent = who ? SPEAKER[who] || '' : '';
    $('msg-who').hidden = !who;
    $('msg-text').textContent = who ? `“${text}”` : text;
    const box = $('msg'); box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';   // replay the pop for every line
    box.hidden = false; box.focus();
    // Speech only: the voice carries the line and moves on by itself; the box still shows who is talking.
    const solo = talkMode === 'speech';
    const line0 = queue.length;
    const spoke = speak(who || 'narrator', text, solo ? () => { if (!$('msg').hidden && queue.length === line0) setTimeout(() => { if (queue.length === line0 && !$('msg').hidden) nextMsg(); }, 350); } : null);
    $('msg').classList.toggle('voice-only', solo && spoke); warmUp(queue[0]);
  }
  let heldAt = 0;   // lifting the finger after a hold must not also turn the page it just opened
  const page = () => { if (performance.now() - heldAt < 400) return; sfx.page(); nextMsg(); };
  $('msg').addEventListener('click', e => { e.stopPropagation(); page(); });
  // Any click on the screen turns the page, as in the old games; you don't have to hit the parchment.
  document.querySelector('.stage').addEventListener('click', e => { if (!$('msg').hidden && !document.querySelector('.panel:not([hidden])') && !e.target.closest('button')) { e.stopPropagation(); page(); } }, true);
  cv.addEventListener('contextmenu', e => { if (!$('msg').hidden) { e.preventDefault(); e.stopImmediatePropagation(); page(); } });

  // ---------- results ----------
  let invCount = 0;
  const bump = () => { const el = $('score'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
  // The points you just earned rise from where Rowan stands, so a solve is seen as well as heard.
  const pop = n => { const el = $('pop'); el.textContent = '+' + n; el.style.left = Math.max(6, Math.min(94, s.x / 3.2)) + '%'; el.style.top = Math.max(10, (s.y - 46) / 2) + '%'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); };
  // Points: the sound, the sparks and the flash grow with the size of the win, and the score counts up to meet it.
  let sparks = [], flash = 0;
  function reward(n) {
    sfx.score(n); bump(); pop(n); shown = s.score - n; A.live.cheer = performance.now() / 1000;
    if (n < 5 || A.live.calm) return;
    flash = 1;
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 50; sparks.push({ x: s.x, y: s.y - 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0 }); }
  }
  // Fireworks for the ending, on their own see-through sheet over everything, since the ending's panel hides the game screen.
  function fireworks() {
    if (A.live.calm) return;
    const c = $('fx'), x = c.getContext('2d'), COL = ['255,210,90', '255,120,120', '130,220,255', '190,255,150', '255,170,240'];
    c.width = innerWidth; c.height = innerHeight; c.hidden = false;
    let ps = [], last = performance.now(), next = 0, n = 0;
    (function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; x.clearRect(0, 0, c.width, c.height);
      if (now > next && n < 14) { next = now + 420; const bx = c.width * (0.15 + Math.random() * 0.7), by = c.height * (0.1 + Math.random() * 0.45), col = COL[n++ % 5]; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, v = c.width * (0.2 + Math.random() * 0.12); ps.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, col }); } noise(0.25, 1200, 200, 0.05); }
      ps = ps.filter(p => (p.t += dt) < 1.2);
      for (const p of ps) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.6; p.vy = p.vy * (1 - dt * 1.6) + 60 * dt; x.fillStyle = `rgba(${p.col},${1 - p.t / 1.2})`; x.fillRect(p.x, p.y, 4, 4); }
      if (playing || n >= 14 && !ps.length) { c.hidden = true; return; }   // over, or a new game has begun
      requestAnimationFrame(tick);
    })(last);
  }
  // A new item jumps out over Rowan's head, then flies to the Bag, which gives a little hop. It never blocks a tap.
  function got(id) {
    const el = $('got'), b = cv.getBoundingClientRect(), bag = $('btn-inv'), r = bag.getBoundingClientRect();
    const c = el.getContext('2d'); c.clearRect(0, 0, 24, 24); icon(c, id);
    const x0 = b.left + s.x / 320 * b.width - 16, y0 = b.top + Math.max(0.12, (s.y - 58) / 200) * b.height - 16;
    const there = r.width && r.top >= 0 && r.bottom <= innerHeight, x1 = there ? r.left + r.width / 2 - 16 : b.left + b.width * 0.72, y1 = there ? r.top + r.height / 2 - 16 : b.top;   // the mouse's icon bar is tucked away: fly to where it drops down
    const at = (x, y, k) => `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(${k})`;
    const fly = el.animate(A.live.calm ? [{ transform: at(x0, y0, 2), opacity: 0 }, { transform: at(x0, y0, 2), opacity: 1, offset: 0.2 }, { transform: at(x0, y0, 2), opacity: 1, offset: 0.7 }, { transform: at(x0, y0, 2), opacity: 0 }]
      : [{ transform: at(x0, y0 + 14, 0.5), opacity: 0 }, { transform: at(x0, y0, 2.4), opacity: 1, offset: 0.22 }, { transform: at(x0, y0, 2), opacity: 1, offset: 0.55 }, { transform: at(x1, y1, 0.7), opacity: 0.3 }], { duration: 800, easing: 'cubic-bezier(.65,0,.35,1)' });
    fly.onfinish = () => { bag.classList.remove('bump'); void bag.offsetWidth; bag.classList.add('bump'); };
  }
  function apply(r, before) {
    if (r.die) { die(r.die); return; }
    if (s.inv.length > invCount) { sfx.take(); got(s.inv[s.inv.length - 1]); }
    invCount = s.inv.length;
    if (s.score > before) postScore();
    syncMapBtn();
    showMsgs(r.say, () => {
      if (s.score > before) reward(s.score - before);
      if (r.win) { setTimeout(() => win(r.win), 300); return; }
      if (r.go) changeRoom(r.go);
      if (r.choose) ask(r.choose); else A.live.duel = false;
      if (r.map) openMap();
      if (!r.go && !r.choose && !r.map && playing) autosave();   // only once the action has fully settled: never mid-conversation or between rooms
    });
  }

  // Landing on another isle: its name rises over the scene for a moment, with a short flourish the first time you set foot there.
  function landfall(isle, first) {
    const el = $('isle'); el.textContent = G.ISLES[isle].name; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    if (first) { tone([392, 523, 659, 784], 'triangle', 0.13, 0.06); noise(0.5, 3000, 7000, 0.02); }
  }
  function changeRoom(go) {
    fade = 1;
    const before = s.score, from = G.ROOMS[s.room].isle, to = G.ROOMS[go.to].isle, first = !s.flags['visited_' + to];
    if (to !== from && G.ISLES[to] && playing) landfall(to, first);
    if (go.to === 'hall' && s.room !== 'tower') try { localStorage.setItem(key('before'), JSON.stringify(s)); } catch (e) {}   // the last moment the whole world is still open
    const lines = G.enter(s, go);
    // Arriving at a screen edge: start just off it and walk in, the way the old games did.
    const edge = go.x <= 32 ? -26 : go.x >= 288 ? 26 : 0;
    if (edge) { s.x = go.x + edge; walking = { pts: [[go.x, go.y]] }; }
    if (s.score > before) reward(s.score - before); else { sfx.door(); updateScore(); }
    invCount = s.inv.length;
    status(); renderItem(); syncMapBtn(); M.start(themeFor());
    autosave();
    if (lines && lines.length) showMsgs(lines);
  }

  // ---------- choices ----------
  const asked = new Set();   // shortcut: topics already asked are remembered for this sitting only, not in the save
  function ask(ch) {
    A.live.duel = ch.id.startsWith('duel') && 'duel';   // both hold a sword stance from the first cut to the last; the value is Rowan's pose
    $('choice-prompt').textContent = ch.prompt;
    const box = $('choice-opts'); box.innerHTML = '';
    ch.options.forEach(([id, text]) => {
      const b = document.createElement('button'), k = ch.id + '|' + id; b.textContent = text;
      if (asked.has(k)) b.classList.add('asked');
      b.addEventListener('click', () => { if (ch.id.startsWith('talk_') && id !== 'bye') asked.add(k); if (A.live.duel) A.live.duel = { high: 'parry_high', low: 'parry_low', back: 'duel' }[id] || 'lunge'; closePanels(); snapshot = clone(s); const before = s.score; apply(G.choose(s, ch.id, id), before); });
      box.append(b);
    });
    openPanel('choice');
  }

  // ---------- sea chart ----------
  const mc = $('mapcv'), mx = mc.getContext('2d');
  let mapOpen = false;
  const MAPTIP = (mouse ? 'Click' : 'Tap') + ' an island to set sail.';
  function openMap() {
    if (!G.canSail(s)) { showMsgs([G.has(s, 'compass') ? 'The magic map\'s ink won\'t move indoors. It needs open sky.' : 'You don\'t have a map.']); return; }
    mapOpen = true; $('map-hint').textContent = MAPTIP; openPanel('map');
  }
  // The Crown is four screens wide, so the chart can set you down at any of its outdoor stops.
  const sail = (k, stop) => { mapOpen = false; closePanels(); const before = s.score; apply(G.travel(s, k, stop), before); };
  Object.keys(G.STOPS).forEach(k => { const b = document.createElement('button'); b.textContent = G.ROOMS[G.STOPS[k].to].name; b.addEventListener('click', () => sail('crown', k)); $('map-stops').append(b); });
  const mapXY = e => { const b = mc.getBoundingClientRect(); return [(e.clientX - b.left) * 320 / b.width, (e.clientY - b.top) * 200 / b.height]; };
  const mapHit = e => { const [x, y] = mapXY(e); return Object.keys(A.MAP_SPOTS).find(k => { const [ix, iy, r] = A.MAP_SPOTS[k]; return Math.hypot(x - ix, y - iy) < r; }); };
  mc.addEventListener('click', e => { const k = mapHit(e); if (k) sail(k); });
  mc.addEventListener('pointermove', e => { const k = mapHit(e); mc.style.cursor = k ? 'pointer' : 'default'; $('map-hint').textContent = k ? 'Sail to ' + G.ISLES[k].name : MAPTIP; });
  $('map-close').addEventListener('click', () => { mapOpen = false; closePanels(); });

  // ---------- walking ----------
  function walkTo(x, y, then) { walking = { pts: G.path(s.room, s.x, s.y, x, y), then }; }
  const scaleAt = y => { const sc = G.ROOMS[s.room].scale; if (!sc) return 1; const [y0, s0, y1, s1] = sc; return s0 + (s1 - s0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); };

  // ---------- input ----------
  const toLogical = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * 320 / b.width, (e.clientY - b.top) * 200 / b.height]; };
  const clone = o => JSON.parse(JSON.stringify(o));
  cv.addEventListener('pointermove', e => {
    if (mouse && !scene) { const b = cv.getBoundingClientRect(); if (e.clientY - b.top < b.height * 0.1) showBar(); }
    if (busy) return;
    const [x, y] = toLogical(e), sp = G.hitSpot(s, x, y);
    status(sp ? sp.name : null);
  });
  cv.addEventListener('pointerleave', () => { if (!busy) status(); });
  // Right-click cycles verbs, like the old Sierra games.
  cv.addEventListener('contextmenu', e => { e.preventDefault(); if (busy) return; const order = ['walk', 'look', 'hand', 'talk'].concat(item ? ['item'] : []); setVerb(order[(order.indexOf(verb) + 1) % order.length]); });
  // Touch has no hover, so pressing shows the name, and in Walk mode holding still looks (the Look icon does the same).
  let hold = null, held = false, ring = null, hx = 0, hy = 0, touch = false;
  const endHold = () => { clearTimeout(hold); hold = null; };
  const spotAt = (x, y) => G.hitSpot(s, x, y, touch ? 10 : 0);
  cv.addEventListener('pointerdown', e => {
    held = false; touch = e.pointerType !== 'mouse'; endHold();
    if (!touch || busy || scene) return;
    const [x, y] = toLogical(e), sp = spotAt(x, y), room = s.room;
    hx = e.clientX; hy = e.clientY;
    status(sp ? sp.name : null);
    if (verb !== 'walk') return;   // a slow press with Hand or Talk must still take or talk
    hold = setTimeout(() => { hold = null; if (busy || s.room !== room) return; held = true; ring = { x, y, t: performance.now() }; snapshot = clone(s); const before = s.score; if (sp) apply(G.act(s, sp.id, 'look'), before); else showMsgs([DESC[s.room]]); }, 600);
  });
  cv.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hx, e.clientY - hy) > 8) endHold(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cv.addEventListener(n, () => { endHold(); if (held) heldAt = performance.now(); }));
  cv.addEventListener('click', e => {
    if (scene) { skipIntro(); return; }
    if (held) { held = false; return; }
    if (busy) return;
    const [x, y] = toLogical(e), sp = spotAt(x, y);
    ring = { x, y, t: performance.now() };
    if (verb === 'item' && !item) { openInv(); return; }
    if (!sp) {
      if (verb === 'walk') walkTo(x, y);
      else showMsgs([verb === 'look' ? DESC[s.room] : (sfx.bonk(), { hand: 'You close your hand on empty air. It is not worth keeping.', talk: 'You address nobody in particular. Nobody in particular replies.' }[verb] || 'You hold it out to nothing at all. Nothing at all is not interested.')]);
      return;
    }
    status(sp.name);
    // One tap: with the Walk cursor, a tap on a thing does the sensible thing with it. Any verb you pick yourself is obeyed as it is.
    const v = verb === 'walk' && oneTap ? G.smartVerb(s, sp.id) : verb;
    const act = () => {
      snapshot = clone(s); const before = s.score, r = G.act(s, sp.id, v, item);
      // A long spell with no points and nothing new in the bag: the narrator points at the Hint lamp, once, and the lamp glows.
      if (s.score > before || s.inv.length !== snapshot.inv.length) calm();
      else if (++dry === (explorer ? 10 : 16) && !r.die && !r.win && !r.choose && !r.go) { r.say = (r.say || []).concat(['You have been at this a good while with nothing to show for it. There is no shame in a nudge: the Hint lamp is there whenever you want it.']); $('btn-hint').classList.add('nudge'); }
      if ((v === 'hand' || v === 'item') && !r.die && !r.go && !r.choose && !r.win && !r.map && JSON.stringify(s) === JSON.stringify(snapshot)) sfx.bonk();   // nothing came of it: say so with a sound, not silence
      apply(r, before); if (v === 'item' && !G.has(s, item)) { item = null; renderItem(); }
    };
    // Hand and Item: he turns to the thing and reaches (or kneels, if it is at his feet) before anything happens.
    const run = v !== 'hand' && v !== 'item' || !sp.rect ? act : () => {
      const [rx, ry, rw, rh] = sp.rect, room = s.room;
      if (Math.abs(rx + rw / 2 - s.x) > 4) dir = rx + rw / 2 > s.x ? 1 : -1;
      pose = ry + rh > s.y - 12 && ry + rh / 2 > s.y - 30 ? 'kneel' : 'reach'; busy = true;
      setTimeout(() => { busy = false; if (s.room === room && playing) act(); setTimeout(() => { if (playing) { pose = null; view = 's'; } }, 260); }, 300);
    };
    if (v === 'look') run();
    else if (sp.at) walkTo(sp.at[0], sp.at[1], run);
    else if (v === 'walk') walkTo(x, y, run);
    else run();
  });

  // Double-click and he is simply there. Whatever he was walking over to do still happens.
  cv.addEventListener('dblclick', () => { if (!walking || scene || busy) return; const [x, y] = walking.pts[walking.pts.length - 1]; s.x = x; s.y = y; walking.pts = [[x, y]]; });

  const DESC = {
    thornshore: 'A wild shore. A boiling brook crosses the way inland, steam rolling off its stepping stones.',
    bullhall: 'A torchlit hall at the heart of the Warren: four carved floor plates, a hanging cage, and a brass bull guarding the stairs.',
    drownedshore: 'A black shore under the sea, lit by jellyfish: a still river, a moored boat, and a gate of whale ribs.',
    drownedcourt: 'The Tide King\'s hall: coral pillars, an endless banquet, and a throne built from a ship\'s stern.',
    sayings: 'A bright meadow with a book the size of a cottage, a stump, a signpost and a pond that is deeper than it looks.',
    stair: 'A landing on the Riddle Stair. A gap, four stepping stones, a carved tablet, and a long way down.',
    checker: 'A beach that turns into a chessboard: red and white marble, two thrones, and hedges clipped into knights and rooks.',
    thorngate: 'A sandy path up to an iron gate in a rose-covered wall, watched by a stone archer.',
    thorngarden: 'A walled garden gone to autumn: a cracked fountain, a thorn hedge, and one bush of frosted white roses.',
    beach: 'A wide golden beach strewn with the remains of your ship. Cliffs rise to the west; a path leads east toward a village.',
    cliffs: 'Windy cliffs high above the sea. A strange doorway is carved into the rock face.',
    square: 'The village square of Saltmarrow, in the shadow of Tidewater Castle.',
    shop: 'A cluttered little curio shop that smells of salt and old rope.',
    docks: 'Weathered docks. A ferry lies tied up at the end of the pier, and a path runs south along the shore to the lighthouse.',
    lighthouse: 'The lamp room at the top of the lighthouse, with windows on every side.',
    mistshore: 'A gloomy, misty shore. Something about this island makes the hair on your neck stand up.',
    oracle: 'A grotto lit by a glowing pool and a few guttering candles.',
    clockharbor: 'The harbor town of the Clockmakers, all brass and gears.',
    workshop: 'Pim\'s workshop: clocks on every wall, inventions on every surface.',
    clocktower: 'The inside of the clock tower, a cathedral of gears.',
    sentbase: 'The foot of a great spire of rock, guarded by two stone sentinels.',
    aerie: 'The windswept summit of the Sentinel Isle, above the clouds.',
    reef: 'A pink coral beach beside a turquoise lagoon.',
    tunnel: 'A cramped, damp smugglers\' tunnel. Mind your step.',
    cellar: 'The castle cellar, full of barrels and one snoring guard.',
    hall: 'The Great Hall, dressed for a wedding nobody seems happy about.',
    tower: 'The top of the tallest tower.',
    inn: 'The Drowned Sailor: low beams, a roaring fire and almost no customers.',
    mistwood: 'A dark, dripping wood. Something in the web is watching you.',
    gearworks: 'The Great Forge of the Clockmakers.',
    ledge: 'A narrow ledge halfway up the spire. The wind is trying very hard to make friends.',
    tidepools: 'Tide pools beneath a great coral arch.',
    corridor: 'A torchlit servants\' hall deep inside the castle.',
    kitchen: 'The castle kitchen, hot and loud and smelling of roast boar.',
    study: 'The Grand Steward\'s private study.',
    gallery: 'A long gallery of royal portraits, ending at the doors of the Great Hall.'
  };

  // ---------- icon bar + cursors ----------
  let barTimer = null;
  function showBar() { if (!mouse || pinned) return; clearTimeout(barTimer); $('icons').classList.add('show'); }
  function hideBar() { if (!mouse || pinned) return; clearTimeout(barTimer); barTimer = setTimeout(() => $('icons').classList.remove('show'), 350); }
  const HELP = {
    walk: 'Walk: click anywhere on the screen to walk there. Click a doorway or path to go through it.',
    look: 'Look: click on anything to look at it. Click on empty ground to look around the whole scene.',
    hand: 'Hand: pick things up, open doors, push, pull and generally get your hands dirty.',
    talk: 'Talk: click on someone to talk to them. Talking to things that are not people is allowed, but rarely rewarding.',
    item: 'Item: the thing you are holding. Click it on someone or something to use it there. Choose it from your bag first.',
    'btn-map': 'Magic map: the sea chart. Open it anywhere outdoors to sail to another island.',
    'btn-inv': 'Bag: everything you are carrying. Look at items, use them on each other, or choose one to use in the world.',
    'btn-menu': 'Controls: save, restore, restart, hints, volume, walking speed, spoken dialogue and the icon bar.',
    'btn-hint': 'Hint: stuck? This tells you what to try next, a nudge first and the answer only if you ask.',
    'btn-help': 'Help: pick this, then any icon, and you will be told what it does. Exactly like now.'
  };
  let helpMode = false;
  const setHelp = on => { helpMode = on; document.body.classList.toggle('help-mode', on); };
  $('icons').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || busy) return;
    if (b.id === 'btn-help') { e.stopImmediatePropagation(); setHelp(!helpMode); return; }
    if (!helpMode) return;
    e.stopImmediatePropagation(); setHelp(false); $('icons').classList.remove('show');
    showMsgs([HELP[b.dataset.verb || b.id] || b.title]);
  }, true);
  $('icons').addEventListener('pointerenter', showBar);
  $('icons').addEventListener('pointerleave', hideBar);

  const cursorFor = {};
  document.querySelectorAll('[data-verb] svg').forEach(svg => {
    const inner = svg.innerHTML;
    const art = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#000" stroke-width="4">${inner}</g><g stroke="#f3d27a" stroke-width="1.8">${inner}</g></svg>`;
    cursorFor[svg.parentElement.dataset.verb] = `url("data:image/svg+xml,${encodeURIComponent(art)}") 16 16, crosshair`;
  });
  function applyCursor() {
    if (verb === 'item' && item) {
      const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
      x.imageSmoothingEnabled = false; x.drawImage($('item-icon'), 4, 4, 24, 24);
      cv.style.cursor = `url(${c.toDataURL()}) 16 16, pointer`;
    } else cv.style.cursor = cursorFor[verb] || 'crosshair';
  }

  document.querySelectorAll('[data-verb]').forEach(b => b.addEventListener('click', () => {
    if (busy) return;
    const v = b.dataset.verb;
    if (v === 'item' && !item) { openInv(); return; }
    setVerb(v); $('icons').classList.remove('show');
  }));
  function setVerb(v) {
    verb = v;
    document.querySelectorAll('[data-verb]').forEach(b => b.setAttribute('aria-pressed', b.dataset.verb === v));
    applyCursor();
  }
  // An item with no drawing gets a plain gold tile, so a missing icon can never lock the bag.
  const icon = (c, id) => { if (A.items[id]) A.items[id](c); else { c.fillStyle = '#e2b23a'; c.fillRect(6, 6, 12, 12); } };
  function renderItem() {
    const c = $('item-icon').getContext('2d'); c.clearRect(0, 0, 24, 24);
    if (item && G.has(s, item)) { icon(c, item); $('btn-item').title = 'Use ' + G.ITEMS[item].name; }
    else { item = null; $('btn-item').title = 'Use an item'; if (verb === 'item') setVerb('walk'); }
    applyCursor();
  }
  $('btn-inv').addEventListener('click', () => { if (!busy) { $('icons').classList.remove('show'); openInv(); } });
  $('btn-map').addEventListener('click', () => { if (!busy) { $('icons').classList.remove('show'); openMap(); } });
  const syncMapBtn = () => { $('btn-map').hidden = !G.has(s, 'compass'); $('icons').classList.toggle('has-map', G.has(s, 'compass')); };
  $('btn-menu').addEventListener('click', () => { if (!busy) { $('icons').classList.remove('show'); openPanel('menu'); } });

  // ---------- inventory: its own little verb bar, like the old games ----------
  let invSel = null, invVerb = 'look', combining = false;
  function invSay(r) {
    if (r.map) { closePanels(); openMap(); return; }
    if (r.choose || r.go || r.die) { closePanels(); snapshot = clone(s); apply(r, s.score); return; }   // opening the spell book leaves the bag
    if (r.sound === 'whistle') tone([659, 784, 988], 'sine', 0.22, 0.06);
    $('inv-desc').textContent = (r.say || []).map(l => Array.isArray(l) ? `“${l[1]}”` : l).join(' ');
  }
  function setInvVerb(v) {
    invVerb = v; combining = v === 'combine';
    document.querySelectorAll('[data-iverb]').forEach(b => b.setAttribute('aria-pressed', b.dataset.iverb === v));
    if (combining) $('inv-desc').textContent = invSel ? `Use ${G.ITEMS[invSel].name} on which item?` : 'Pick the first item, then the item to use it on.';
  }
  function openInv() {
    const grid = $('inv-grid'); grid.innerHTML = ''; invSel = null; setInvVerb('look');
    $('inv-desc').textContent = s.inv.length ? 'Pick an action, then an item.' : 'You aren\'t carrying anything yet.';
    s.inv.forEach(id => {
      const b = document.createElement('button'); b.className = 'inv-item'; b.setAttribute('aria-label', G.ITEMS[id].name); b.dataset.id = id;
      const c = document.createElement('canvas'); c.width = c.height = 24; icon(c.getContext('2d'), id);
      const l = document.createElement('span'); l.textContent = G.ITEMS[id].name;
      b.append(c, l);
      b.addEventListener('click', () => {
        if (combining && invSel && invSel !== id) { invSay(G.invAct(s, invSel, 'item', id)); combining = false; setInvVerb('look'); return; }
        invSel = id; grid.querySelectorAll('.inv-item').forEach(x => x.classList.toggle('sel', x === b));
        if (invVerb === 'select') { item = id; renderItem(); setVerb('item'); closePanels(); return; }
        if (combining) { setInvVerb('combine'); return; }
        invSay(G.invAct(s, id, invVerb));
      });
      grid.append(b);
    });
    openPanel('inv');
  }
  document.querySelectorAll('[data-iverb]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.iverb;
    if (v === 'select' && invSel) { item = invSel; renderItem(); setVerb('item'); closePanels(); return; }
    setInvVerb(v);
    if (v !== 'combine' && v !== 'select' && invSel) invSay(G.invAct(s, invSel, v));
    if (v === 'select' && !invSel) $('inv-desc').textContent = 'Pick the item you want to use in the world.';
  }));

  // ---------- hint book ----------
  let dry = 0;   // actions since anything was won or picked up
  const calm = () => { dry = 0; $('btn-hint').classList.remove('nudge'); };
  function openHints() {
    const h = G.hints(s); calm();
    $('hint-q').textContent = h.q; $('hint-a').textContent = '';
    $('hint-nudge').hidden = explorer; $('hint-answer').hidden = true;
    // every hint is read aloud as well as shown (unless dialogue is set to text only), for players who are still learning to read
    if (explorer) { $('hint-a').textContent = h.nudge + '\n\n' + h.answer; speak('narrator', h.nudge + ' ' + h.answer); }   // young explorers get the answer straight away
    else speak('narrator', h.q);
    $('hint-nudge').onclick = () => { $('hint-a').textContent = h.nudge; speak('narrator', h.nudge); $('hint-nudge').hidden = true; $('hint-answer').hidden = false; };
    $('hint-answer').onclick = () => { $('hint-a').textContent = h.answer; speak('narrator', h.answer); $('hint-answer').hidden = true; };
    openPanel('hints');
  }
  $('m-hints').addEventListener('click', openHints);
  $('hints').querySelector('[data-close]').addEventListener('click', () => hush());
  $('btn-hint').addEventListener('click', () => { if (playing && !busy) { $('icons').classList.remove('show'); openHints(); } });

  // ---------- panels ----------
  function openPanel(id) { busy = true; document.querySelectorAll('.panel').forEach(p => p.hidden = p.id !== id); const f = $(id).querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); $(id).scrollTop = 0; }
  function closePanels() { document.querySelectorAll('.panel').forEach(p => p.hidden = true); busy = !$('msg').hidden; }
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { mapOpen = false; closePanels(); }));
  document.addEventListener('keydown', e => {
    const open = document.querySelector('.panel:not([hidden])');
    if (e.key === 'Escape' && open && !open.matches('#title,#death,#end,#choice')) { mapOpen = false; closePanels(); }
    if ((e.key === 'Enter' || e.key === ' ') && !$('msg').hidden) { e.preventDefault(); nextMsg(); }
    if (scene && e.key === 'Escape') { skipIntro(); return; }
    if (e.key === 'Shift') reveal = true;
    if (e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (e.key === 'Escape' && !open && !$('msg').hidden) { queue = []; nextMsg(); return; }   // Esc skips the rest of what is being said
    if (open && open.id === 'choice' && k >= '1' && k <= '9') { const b = $('choice-opts').children[k - 1]; if (b) b.click(); return; }
    if (!playing || busy) return;
    const v = { w: 'walk', l: 'look', h: 'hand', t: 'talk' }[k];
    if (v) setVerb(v); else if (k === 'i') openInv(); else if (k === 'm' && G.has(s, 'compass')) openMap(); else if (k === '?') openHints();
  });
  // Hold Shift and everything that can be touched twinkles, for anyone, for as long as it is held.
  let reveal = false;
  document.addEventListener('keyup', e => { if (e.key === 'Shift') reveal = false; });
  window.addEventListener('blur', () => { reveal = false; });

  // ---------- save slots ----------
  const SLOTS = 3;
  const autosave = () => { try { localStorage.setItem(key('auto'), JSON.stringify(s)); } catch (e) {} };
  function load(key) { try { const d = JSON.parse(localStorage.getItem(key)); if (d && G.ROOMS[d.room]) return d; } catch (e) {} return null; }
  function openSlots(mode) {
    $('slots-title').textContent = mode === 'save' ? 'Save game' : 'Restore game';
    const box = $('slot-list'); box.innerHTML = '';
    const keys = (mode === 'restore' ? [[key('auto'), 'Autosave']] : []).concat([1, 2, 3].slice(0, SLOTS).map(i => [key('slot' + i), 'Slot ' + i]));
    keys.forEach(([key, label]) => {
      const d = load(key), b = document.createElement('button');
      b.textContent = `${label}: ${d ? `${G.ROOMS[d.room].name}, ${d.score} points` : 'empty'}`;
      b.disabled = mode === 'restore' && !d;
      b.addEventListener('click', () => {
        if (mode === 'save') { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) {} closePanels(); showMsgs(['Game saved to ' + label + '.']); }
        else { startFrom(d); showMsgs(['Game restored.']); }
      });
      box.append(b);
    });
    openPanel('slots');
  }
  $('m-save').addEventListener('click', () => openSlots('save'));
  $('m-restore').addEventListener('click', () => openSlots('restore'));
  // Restart throws the whole game away, so it asks once: the first tap arms it, a second within 4 seconds does it.
  const confirmRestart = b => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = 'Restart'; newGame(); return; } b.dataset.armed = '1'; b.textContent = 'Start over? Tap again'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Restart'; }, 4000); };
  $('m-restart').addEventListener('click', e => confirmRestart(e.currentTarget));
  const toggleLabel = () => {
    $('m-sound').textContent = 'Sound: ' + (soundOn ? 'On' : 'Off');
    $('m-music').textContent = 'Music: ' + (M.on ? 'On' : 'Off');
    $('m-talk').textContent = 'Dialogue: ' + { text: 'Text only', both: 'Text & Speech', speech: 'Speech only' }[talkMode];
    $('m-bar').textContent = 'Icon bar: ' + (pinned ? 'Always shown' : 'Drops down');
    $('m-explorer').textContent = 'Sparkles: ' + (explorer ? 'On' : 'Off');
    $('m-onetap').textContent = 'One tap: ' + (oneTap ? 'On' : 'Off');
    $('m-sfx').textContent = 'Effects: ' + (sfx2 ? 'New' : 'Classic');
    $('m-vol').value = volume; $('m-spd').value = speed;
  };
  $('m-sound').addEventListener('click', () => { soundOn = !soundOn; localStorage.setItem('cot_sound', soundOn ? 'on' : 'off'); toggleLabel(); });
  $('m-music').addEventListener('click', () => { M.setOn(!M.on); localStorage.setItem('cot_music', M.on ? 'on' : 'off'); if (M.on) M.start(themeFor()); toggleLabel(); });
  $('m-talk').addEventListener('click', () => { talkMode = { text: 'both', both: 'speech', speech: 'text' }[talkMode]; localStorage.setItem('cot_talk', talkMode); toggleLabel(); if (talkMode !== 'text') speak('narrator', 'Very well.'); });
  $('m-bar').addEventListener('click', () => { pinned = !pinned; localStorage.setItem('cot_pinned', pinned ? 'on' : 'off'); document.body.classList.toggle('pinned', pinned); $('icons').classList.remove('show'); toggleLabel(); });
  $('m-onetap').addEventListener('click', () => { oneTap = !oneTap; localStorage.setItem('cot_onetap', oneTap ? 'on' : 'off'); toggleLabel(); });
  $('m-sfx').addEventListener('click', () => { sfx2 = !sfx2; localStorage.setItem('cot_sfx2', sfx2 ? 'on' : 'off'); toggleLabel(); sfx.score(5); });
  $('m-vol').addEventListener('input', e => { volume = +e.target.value; localStorage.setItem('cot_vol', volume); M.setVolume(volume / 10); });
  $('m-vol').addEventListener('change', () => { tone([523, 659], 'square', 0.08); speak('narrator', 'Volume ' + volume + '.'); });
  $('m-spd').addEventListener('input', e => { speed = +e.target.value; localStorage.setItem('cot_speed', speed); });
  toggleLabel();
  $('m-about').addEventListener('click', () => openPanel('about'));

  function startFrom(state) {
    A.live.duel = false; M.setVolume(volume / 10);
    s = G.migrate(state); invCount = s.inv.length; item = null; walking = null; pose = null; view = 's'; scene = null; mapOpen = false; setVerb('walk'); closePanels(); busy = false;
    updateScore(); status(); renderItem(); syncMapBtn(); fade = 1; M.start(themeFor()); playing = true;
  }
  function newGame() {
    startFrom(G.newState());
    if (mouse && !pinned) { clearTimeout(barTimer); $('icons').classList.add('show'); }   // a new player sees the controls once; they tuck away after the opening lines
    showMsgs(G.enter(s, { to: 'beach', x: 160, y: 172 }) || [], () => { if (mouse && !pinned) barTimer = setTimeout(() => $('icons').classList.remove('show'), 5000); });
  }

  // ---------- intro cinematic ----------
  const INTRO = [
    ['mirror', [
      'In the kingdom of Thornmere, a travelling seer showed Prince Rowan a magic mirror.',
      'In its glass he saw a princess with copper hair and sea-green eyes: Elowen of the Tidewater Isles, a month\'s sail to the south.',
      'The seer swore the vision was a cry for help. Rowan set sail the very next morning.'
    ]],
    ['storm', [
      'Thirty days out, a storm rose from a clear sky, black and wrong, as if someone had summoned it.',
      'Off the Tidewater Isles, the lighthouse that should have warned them stood dark.'
    ]]
  ];
  function playIntro() {
    let i = 0;
    closePanels(); M.start('mists');
    status('Crown of Tides');
    const next = () => {
      if (!scene) return;
      if (i >= INTRO.length) { scene = null; newGame(); return; }
      const [name, lines] = INTRO[i++]; scene = A.cine[name]; fade = 1;
      showMsgs(lines, next);
    };
    scene = true; next();
  }
  function skipIntro() { queue = []; afterMsgs = null; $('msg').hidden = true; scene = null; newGame(); }
  $('intro-skip').addEventListener('click', e => { e.stopPropagation(); if (scene) skipIntro(); });
  $('t-new').addEventListener('click', playIntro);
  $('t-continue').addEventListener('click', () => { const d = load(key('auto')); if (d) startFrom(d); });
  const syncTitle = () => { const d = load(key('auto')); $('t-continue').hidden = !d; $('t-continue').textContent = player ? 'Continue as ' + player : 'Continue'; };
  $('t-name').value = player; $('t-explorer').checked = explorer; syncTitle();
  $('t-name').addEventListener('input', e => { e.target.value = e.target.value.replace(/[^\p{L}\p{N} ]/gu, ''); player = clean(e.target.value); localStorage.setItem('cot_player', player); syncTitle(); });
  const setExplorer = on => { explorer = on; localStorage.setItem('cot_explorer', on ? 'on' : 'off'); $('t-explorer').checked = on; toggleLabel(); };
  $('t-explorer').addEventListener('change', e => setExplorer(e.target.checked));
  $('m-explorer').addEventListener('click', () => setExplorer(!explorer));

  // ---------- death album ----------
  function openAlbum(back) {
    const got = album(), box = $('album-list'); box.innerHTML = '';
    // a death still to find says which isle it is waiting on, so the album is a list of places to go and look
    G.DEATHS.forEach(([, title]) => { const li = document.createElement('li'); const f = got.includes(title), isle = G.DEATH_AT[title]; li.textContent = f ? title : '? ? ?' + (isle ? ' · ' + (G.ISLES[isle] ? G.ISLES[isle].name : 'under the sea') : ''); li.className = f ? 'found' : ''; box.append(li); });
    $('album-count').textContent = `${player ? player + ' has' : 'You have'} found ${got.length} of ${G.DEATHS.length} ways to die. Try everything!`;
    $('album-close').onclick = () => { if (back) openPanel(back); else closePanels(); };
    openPanel('album');
  }
  $('m-album').addEventListener('click', () => openAlbum());
  $('d-album').addEventListener('click', () => openAlbum('death'));

  // ---------- family scoreboard ----------
  let lastPost = 0;
  function postScore(force) {
    if (!player || (!force && Date.now() - lastPost < 60000)) return;
    lastPost = Date.now();
    // The board keeps one row per player, so only ever send their best game: a fresh start must not wipe a finished one.
    const k = 'cot_best_' + slug(), cur = { score: s.score, ending: s.won || '', secs: Math.round(s.secs || 0) }, rank = e => ({ long: 2, short: 1 }[e] || 0);
    const beats = (a, b) => a.score !== b.score ? a.score > b.score : rank(a.ending) !== rank(b.ending) ? rank(a.ending) > rank(b.ending) : !!a.ending && a.secs < b.secs;
    const send = best => { const b = beats(cur, best) ? cur : { score: best.score, ending: best.ending, secs: best.secs }; try { localStorage.setItem(k, JSON.stringify(b)); } catch (e) {} window.Board.post(Object.assign({ name: player, deaths: album().length }, b)); };
    let best = null; try { best = JSON.parse(localStorage.getItem(k)); } catch (e) {}
    if (best && typeof best.score === 'number') send(best);
    else window.Board.list().then(l => send(l.find(r => r.id === myId()) || cur)).catch(() => {});   // first time on this device: ask the board what it already holds; if it cannot be reached, send nothing
  }
  const myId = () => window.Board.dev() + ':' + player.toLowerCase();
  function openBoard(back) {
    const rows = $('board-rows'); rows.innerHTML = '';
    $('board-note').textContent = window.Board.on ? 'Fetching scores...' : 'The scoreboard is not set up yet.';
    $('board-close').onclick = () => { if (back) openPanel(back); else closePanels(); };
    openPanel('board');
    if (!window.Board.on) return;
    if (playing) postScore(true);
    const me = myId();
    window.Board.list().then(list => {
      $('board-note').textContent = list.length ? (player ? '' : 'Type your name on the title screen to join the board.') : 'No scores yet. Be the first!';
      list.slice(0, 30).forEach((r, i) => {
        const tr = document.createElement('tr'); if (r.id === me) tr.className = 'me';
        [i + 1, r.name, r.score, r.ending === 'long' ? 'Happily ever after' : r.ending === 'short' ? 'The End?' : 'still playing', clock(r.secs), r.deaths + ' of ' + G.DEATHS.length]
          .forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.append(td); });
        rows.append(tr);
      });
    }).catch(() => { $('board-note').textContent = 'Could not reach the scoreboard. Your game is fine; try again later.'; });
  }
  $('t-board').addEventListener('click', () => openBoard('title'));
  $('m-board').addEventListener('click', () => openBoard());
  $('e-board').addEventListener('click', () => openBoard('end'));

  // ---------- death / endings ----------
  function die(text) {
    sfx.die(); walking = null; playing = false; M.setVolume(volume / 40);   // the island's tune drops away under the bad news
    const title = G.deathTitle(text), got = album(), fresh = title && !got.includes(title);
    if (fresh) { got.push(title); try { localStorage.setItem('cot_album' + (player ? '_' + slug() : ''), JSON.stringify(got)); } catch (e) {} }
    $('death-name').classList.toggle('fresh', !!fresh);
    $('death-name').textContent = title ? `${fresh ? 'New death! ' : ''}“${title}” — ${got.length} of ${G.DEATHS.length} found` : '';
    $('death-text').textContent = text;
    // each kind of end has its own fall: under the water, off the edge, flattened, or simply down
    pose = /drown|sea |water|bog|sump|sinks|tide|swim|lagoon|bung/i.test(text) ? 'sink' : /drop|fall|chasm|cliff|gap|edge|stair/i.test(text) ? 'drop' : /press|halberd|crush|flat|hammer|gavel/i.test(text) ? 'squash' : 'down';
    if (pose === 'sink') noise(0.5, 1800, 300); else if (pose === 'drop') noise(0.45, 400, 2400, 0.05); else noise(0.18, 300, 80, 0.14);
    cv.classList.remove('shake'); void cv.offsetWidth; cv.classList.add('shake');
    { const art = $('death-art'); art.hidden = true; art.onload = () => { art.hidden = false; }; art.src = 'assets/bg/' + (pose === 'sink' ? 'death_sink' : pose === 'drop' ? 'death_drop' : 'death') + '.jpg'; }   // drowning and falling have their own pictures; every other end shares the cliff-top stone
    poseAt = performance.now(); busy = true; setTimeout(() => { busy = false; openPanel('death'); }, 900);   // he drops where he stands, then the bad news
  }
  $('d-retry').addEventListener('click', () => { if (snapshot) { snapshot.secs = s.secs; for (const k of Object.keys(snapshot.flags)) if (k.startsWith('warn_')) delete snapshot.flags[k];   // after a death you get the warning again
    startFrom(snapshot); } });
  $('d-restore').addEventListener('click', () => openSlots('restore'));
  $('d-restart').addEventListener('click', e => confirmRestart(e.currentTarget));

  const ENDINGS = {
    long: ['Happily Ever After', 'King Aldous gives his blessing before the cake is even cut. The lighthouse burns every night, the clocks keep perfect time, and a small, cross crab lives out his days in the castle moat.\n\nRowan and Elowen sail for Thornmere in the spring, with a golden roc flying escort.'],
    short: ['The End?', 'Varrick is gone and Elowen is free. But the old king sleeps on in his tower, and the wedding waits for a father who cannot give his blessing.\n\nSomewhere, perhaps, a golden feather could have woken him.']
  };
  const RANKS = [[1, 'Crown of Tides'], [0.93, 'Champion of the Isles'], [0.8, 'Knight of the Tides'], [0.6, 'Adventurer'], [0.3, 'Deckhand'], [0, 'Castaway']];
  const DEEDS = ['briar_free', 'maren_free', 'elowen_unbound', 'finn_free'];   // the four the ending's own text turns on
  function win(kind) {
    sfx.win(); M.start('title'); localStorage.removeItem(key('auto')); playing = false;
    const art = $('end-art'); art.hidden = true; art.onload = () => { art.hidden = false; }; art.src = 'assets/bg/end_' + kind + '.jpg';   // the ending's own painting, if it has one
    $('end-title').textContent = ENDINGS[kind][0];
    $('end-text').textContent = ENDINGS[kind][1] + (s.flags.briar_free ? '\n\nLord Briar stands at the king\'s right hand again, and the castle gardens are white with winter roses.' : '') + (s.flags.maren_free ? '\n\nAnd when the king opens his eyes, the first face he sees is Queen Maren\'s, three years lost to the sea and home at last. Elowen does not let go of her mother\'s hand for a week.' : '') + (s.flags.elowen_unbound ? '\n\nThe silver candlestick is mounted over the throne, slightly bent. Elowen will not hear of having it straightened.' : '') + (s.flags.finn_free ? '\n\nFinn is made an admiral. It is an honorary rank, and he has to be in bed by eight.' : '');
    const deeds = DEEDS.filter(k => s.flags[k]).length;   // a count only: naming them would give the side quests away
    $('end-stats').textContent = `Time: ${clock(s.secs || 0)}. Deaths found: ${album().length} of ${G.DEATHS.length}. Good deeds: ${deeds} of ${DEEDS.length}.` + (kind === 'short' ? ' There is a happier ending to find.' : deeds < DEEDS.length ? ' Somebody out there still needs you.' : '');
    // Where the missing points are, isle by isle: the reason to go back, or to play again.
    const left = Object.entries(G.tally(s)).filter(([, [got, all]]) => got < all).map(([k, [got, all]]) => `${G.ISLES[k] ? G.ISLES[k].name : 'under the sea'} ${all - got}`);
    if (left.length) $('end-stats').textContent += '\n\nPoints still out there: ' + left.join(', ') + '.';
    postScore(true);
    $('end-score').textContent = `Final score: ${s.score} of ${G.MAX_SCORE} — ${RANKS.find(([min]) => s.score >= min * G.MAX_SCORE)[1]}`;
    fireworks();
    $('e-back').hidden = !load(key('before')) || s.score >= G.MAX_SCORE;
    openPanel('end');
  }
  $('e-back').addEventListener('click', () => { const d = load(key('before')); if (d) { d.secs = s.secs; startFrom(d); autosave(); showMsgs(['You are back in the Long Gallery, with the wedding still ahead of you and the whole of the isles behind. Whatever you missed is still out there.']); } });
  $('e-again').addEventListener('click', newGame);

  // ---------- render loop ----------
  A.live.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = performance.now(), idleFor = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    A.live.t = t; A.live.hx = s.x; A.live.hy = s.y; A.live.idle = !walking && !pose && playing;
    // Left standing for a while, Rowan turns to look out at whoever is holding the mouse, then back, as the old heroes did. Once per stop, not on a loop.
    if (walking || pose || busy || !playing || A.live.duel || A.live.calm) { if (idleFor > 6 && idleFor <= 8) view = 's'; idleFor = 0; } else { const was = idleFor; idleFor += dt; if (was <= 6 && idleFor > 6) view = 'f'; else if (was <= 8 && idleFor > 8) view = 's'; } let dusk = 0; A.live.still = s.flags.clock ? ['armour'] : ['armour', 'baker', 'fishmonger'];   // the Isle of Clocks stands frozen until its clock runs
    document.body.classList.toggle('cine', !!scene);
    if (typeof scene === 'function') scene(cx, s, t);
    else {
      if (walking) {
        const [tx, ty] = walking.pts[0], dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
        const sp = [40, 55, 70, 95, 130][speed - 1] * dt * scaleAt(s.y);
        if (Math.abs(dx) > 0.5) dir = dx > 0 ? 1 : -1;
        if (d > 1) view = Math.abs(dy) > Math.abs(dx) * 1.3 ? (dy > 0 ? 'f' : 'b') : 's';
        frameT += dt; if (frameT > (view === 's' ? 0.1 : 0.14)) { frameT = 0; frame++; }
        if (d <= sp) {
          s.x = tx; s.y = ty; walking.pts.shift();
          if (!walking.pts.length) { const f = walking.then; walking = null; frame = 0; if (f) f(); }
        } else { s.x += dx / d * sp; s.y += dy / d * sp; }
      }
      if (face) {   // lips: the close-up's jaw moves while its owner is speaking (by the clip if there is one, by the length of the line if not)
        const on = clip ? !clip.paused && !clip.ended : speech && speech.speaking || performance.now() < mouthUntil, pc = $('portrait');
        const m = on ? Math.max(0, Math.sin(t * 19) * 0.6 + Math.sin(t * 7.3) * 0.4) : 0;
        if (m !== A.live.mouth) { A.live.mouth = m; const p = pc.getContext('2d'); p.clearRect(0, 0, pc.width, pc.height); A.portrait(p, face); }
      }
      const room = A.rooms[s.room];
      cx.clearRect(0, 0, 320, 200);
      const painted = A.drawRoom(cx, s.room, s, t);
      if (!painted) room.bg(cx, s, t);
      const sc = scaleAt(s.y);
      const actors = (room.actors ? room.actors(s, t) : []).concat([{ y: s.y, d: c => A.player(c, s.x, s.y, frame, dir, sc, view, walking ? null : pose && pose !== 'down' && !playing ? pose + ':' + Math.min(1, (performance.now() - poseAt) / 800) : pose || (A.live.duel ? A.live.duel : heroTalk && view === 's' ? 'talk' : null)) }]);
      actors.sort((a, b) => a.y - b.y).forEach(a => a.d(cx));
      if (room.post && (!painted || s.room === 'tunnel' || s.room === 'mistshore')) room.post(cx, s, t);
      if (!painted && !G.ROOMS[s.room].outdoors && s.room !== 'tunnel') A.vignette(cx);
      if (G.ROOMS[s.room].outdoors && !s.won) dusk = A.dusk(cx, s.score / G.MAX_SCORE);
      if (playing) s.secs = (s.secs || 0) + dt;
      // Young explorer: a twinkle on everything that can be touched.
      if ((explorer || reveal) && playing && !busy) G.spotsIn(s, s.room).forEach((sp, i) => {
        if (!sp.rect || sp.id === 'sea') return;
        const a = (Math.sin(t * 3 + i * 1.7) + 1) / 2, x = Math.round(sp.rect[0] + sp.rect[2] / 2), y = Math.round(sp.rect[1] + sp.rect[3] / 2), r = 1 + Math.round(a * 2);
        cx.fillStyle = `rgba(20,12,40,${0.25 + a * 0.45})`; cx.fillRect(x - r - 1, y - 1, r * 2 + 3, 3); cx.fillRect(x - 1, y - r - 1, 3, r * 2 + 3);   // dark edge so it shows on sand and sky
        cx.fillStyle = `rgba(255,250,210,${0.55 + a * 0.45})`; cx.fillRect(x - r, y, r * 2 + 1, 1); cx.fillRect(x, y - r, 1, r * 2 + 1);
      });
    }
    // VGA finish: grain + this scene's own 256-colour palette with ordered dither.
    const f = s.flags; window.VGA.finish(cx, (typeof scene === 'function' ? 'cine' + INTRO.findIndex(x => A.cine[x[0]] === scene) : s.room) + (f.lit ? 'L' : '') + (f.beaten ? 'B' : '') + (s.won ? 'W' : '') + (f.clock ? 'C' : '') + (f.summoned ? 'S' : '') + (dusk ? 'D' + dusk : ''));
    // A ring where you clicked, so the screen itself answers every tap.
    if (ring) { const a = (now - ring.t) / 280; if (a >= 1) ring = null; else { const r = Math.round(2 + a * 5); cx.strokeStyle = `rgba(255,240,190,${0.9 * (1 - a)})`; cx.lineWidth = 1; cx.strokeRect(Math.round(ring.x) - r + 0.5, Math.round(ring.y) - r + 0.5, r * 2, r * 2); } }
    if (sparks.length) { sparks = sparks.filter(p => (p.t += dt) < 0.5); for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; cx.fillStyle = `rgba(255,${Math.round(240 - p.t * 200)},130,${1 - p.t * 2})`; cx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } }
    if (flash > 0) { cx.fillStyle = `rgba(255,236,170,${flash * 0.28})`; cx.fillRect(0, 0, 320, 200); flash = Math.max(0, flash - dt * 7); }
    if (shown >= 0) { shown = Math.min(s.score, shown + dt * Math.max(10, (s.score - shown) * 5)); $('score').textContent = `Score: ${Math.floor(shown)} of ${G.MAX_SCORE}`; if (shown >= s.score) shown = -1; }
    if (mapOpen) A.chart(mx, s, t, G.ROOMS[s.room].isle);
    if (fade > 0) { cx.fillStyle = `rgba(0,0,0,${fade})`; cx.fillRect(0, 0, 320, 200); fade = Math.max(0, fade - dt * 3); }
    requestAnimationFrame(loop);
  }

  s.room = 'beach'; updateScore(); status('Crown of Tides'); setVerb('walk');
  // Browsers only allow audio after a tap, so the title theme starts on the first one.
  document.addEventListener('pointerdown', () => { if (!s.flags.seen_beach && !scene) M.start('title'); }, { once: true });
  openPanel('title');
  requestAnimationFrame(loop);
})();
