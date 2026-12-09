// Crown of Tides — painted backgrounds (assets/bg/*.jpg) and the live overlays drawn on top of them:
// pickups, things that change during play, light and weather. Falls back to the code-drawn scene if an image is missing.
(function (root) {
  'use strict';
  const A = root.Art;
  const NAMES = ['thornshore', 'bullhall', 'drownedshore', 'drownedcourt', 'sayings', 'stair', 'checker', 'thorngate', 'thorngarden', 'aerie', 'beach', 'cellar', 'cliffs', 'clockharbor', 'clocktower', 'corridor', 'docks', 'gallery', 'gearworks', 'hall', 'inn', 'kitchen', 'ledge', 'lighthouse', 'mistshore', 'mistwood', 'oracle', 'reef', 'sentbase', 'shop', 'square', 'study', 'tidepools', 'tower', 'tunnel', 'workshop', 'cine_mirror', 'cine_storm'];
  const IMG = {};
  NAMES.forEach(n => { const im = new Image(); im.src = 'assets/bg/' + n + '.jpg'; IMG[n] = im; });
  const ready = n => IMG[n] && IMG[n].complete && IMG[n].naturalWidth > 0;

  const R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const circ = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const ell = (c, col, x, y, rx, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const glow = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const sparkle = (c, x, y, t) => { if (Math.sin(t * 4 + x) > 0.2) { R(c, '#fff8c0', x - 2, y, 5, 1); R(c, '#fff8c0', x, y - 2, 1, 5); } };
  const gulls = (c, t, y, n = 3) => { c.strokeStyle = '#f6f6f6'; c.lineWidth = 1; for (let i = 0; i < n; i++) { const gx = (t * 10 + i * 110) % 380 - 30, gy = y + Math.sin(t * 0.8 + i) * 6 + i * 7, f = Math.sin(t * 6 + i) * 2; c.beginPath(); c.moveTo(gx - 4, gy - f); c.lineTo(gx, gy + 1); c.lineTo(gx + 4, gy - f); c.stroke(); } };
  const boat = (c, x, y, t) => { const b = Math.sin(t * 1.6) * 1; ell(c, 'rgba(10,10,30,.35)', x + 28, y + 14 + b, 34, 3); c.fillStyle = '#6a3a22'; c.beginPath(); c.moveTo(x, y + b); c.lineTo(x + 58, y + b); c.lineTo(x + 50, y + 13 + b); c.lineTo(x + 8, y + 13 + b); c.fill(); R(c, '#efe6d0', x + 1, y + b, 56, 2); R(c, '#4a2412', x + 4, y + 7 + b, 50, 1); R(c, '#5a3a22', x + 28, y - 34 + b, 2, 34); c.fillStyle = '#efe4c8'; c.beginPath(); c.moveTo(x + 30, y - 32 + b); c.lineTo(x + 50, y - 3 + b); c.lineTo(x + 30, y - 3 + b); c.fill(); };

  // Carvings for the stepping stones of the Riddle Stair, drawn in the stone's own colours.
  const CARVE = {
    crown: (c, x, y) => { c.beginPath(); c.moveTo(x - 5, y + 3); c.lineTo(x - 5, y - 2); c.lineTo(x - 2.5, y + 0.5); c.lineTo(x, y - 3); c.lineTo(x + 2.5, y + 0.5); c.lineTo(x + 5, y - 2); c.lineTo(x + 5, y + 3); c.closePath(); c.stroke(); },
    mist: (c, x, y) => { c.beginPath(); c.arc(x - 1, y, 3.5, Math.PI * 0.2, Math.PI * 1.9); c.stroke(); c.beginPath(); c.arc(x - 1, y, 1.4, Math.PI * 0.2, Math.PI * 1.6); c.stroke(); c.beginPath(); c.moveTo(x + 2, y + 2.5); c.lineTo(x + 6, y + 2.5); c.stroke(); },
    gear: (c, x, y) => { c.beginPath(); c.arc(x, y, 3, 0, 7); c.stroke(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 2.6); c.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 4.2); c.stroke(); } },
    shell: (c, x, y) => { c.beginPath(); c.arc(x, y + 2, 5, Math.PI, 0); c.closePath(); c.stroke(); for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x + i * 3, y - 2.4); c.stroke(); } },
    gull: (c, x, y) => { c.beginPath(); c.moveTo(x - 6, y - 1); c.quadraticCurveTo(x - 3, y - 4, x, y); c.quadraticCurveTo(x + 3, y - 4, x + 6, y - 1); c.stroke(); },
    crab: (c, x, y) => { c.beginPath(); c.ellipse(x, y + 0.5, 3.6, 2.2, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x - 3, y - 1); c.lineTo(x - 6, y - 3); c.moveTo(x + 3, y - 1); c.lineTo(x + 6, y - 3); c.moveTo(x - 3, y + 2); c.lineTo(x - 5.5, y + 3.5); c.moveTo(x + 3, y + 2); c.lineTo(x + 5.5, y + 3.5); c.stroke(); },
    fish: (c, x, y) => { c.beginPath(); c.ellipse(x - 1, y, 4, 2, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x + 3, y); c.lineTo(x + 6, y - 2.5); c.lineTo(x + 6, y + 2.5); c.closePath(); c.stroke(); }
  };
  CARVE.skull = (c, x, y) => { c.beginPath(); c.arc(x, y - 1, 3.6, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(x + 2, y + 3.5); c.lineTo(x - 2, y + 3.5); c.closePath(); c.stroke(); c.fillRect(x - 2.2, y - 1.6, 1.4, 1.4); c.fillRect(x + 0.8, y - 1.6, 1.4, 1.4); };
  CARVE.anchor = (c, x, y) => { c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x, y + 4); c.moveTo(x - 2.5, y - 2); c.lineTo(x + 2.5, y - 2); c.stroke(); c.beginPath(); c.arc(x, y + 0.5, 4, Math.PI * 0.1, Math.PI * 0.9); c.stroke(); c.beginPath(); c.arc(x, y - 5, 1.2, 0, 7); c.stroke(); };
  const PLATES = [['skull', 64, 140], ['anchor', 117, 140], ['gull', 173, 140], ['crab', 226, 140]];
  const STONES = [[121, 131], [154, 127], [185, 122], [214, 117]];
  const OVER = {
    thornshore: { over(c, s, t) {
      if (s.flags.brook_cool) { c.fillStyle = 'rgba(200,235,255,.22)'; c.fillRect(104, 96, 120, 104); return; }
      for (let i = 0; i < 9; i++) { const x = 118 + (i * 37) % 96, y0 = 112 + (i * 53) % 70, p = (t * 0.35 + i * 0.37) % 1; glow(c, x + Math.sin(t + i) * 3, y0 - p * 26, 7 + p * 6, '255,255,255', 0.22 * (1 - p)); }
    } },
    bullhall: { over(c, s, t) {
      c.save(); c.lineWidth = 1; c.lineJoin = 'round';
      for (const [k, x, y] of PLATES) for (const [d, col] of [[0.6, 'rgba(255,230,190,.4)'], [0, '#2a2018']]) { c.strokeStyle = c.fillStyle = col; CARVE[k](c, x + d, y + d); }
      c.restore();
      // the Bull's eyes: dark when stilled, a dull ember while it waits, bright once it has been provoked
      if (!s.flags.bull_done) { const hot = s.flags.warn_bull ? 0.95 : 0.35 + Math.sin(t * 2) * 0.1; for (const ex of [243, 249]) { glow(c, ex, 88, 4, '255,60,30', hot); R(c, `rgba(255,${s.flags.warn_bull ? 120 : 60},40,${hot})`, ex - 0.5, 87.5, 1.5, 1.5); } }
    } },
    drownedshore: { over(c, s, t) { for (const [x, y, p] of [[52, 40, 0], [98, 30, 1.3], [150, 44, 2.1], [182, 56, 0.6], [34, 54, 2.8]]) glow(c, x, y + Math.sin(t * 0.8 + p) * 2, 9, '150,230,255', 0.16 + Math.sin(t * 1.3 + p) * 0.06); glow(c, 30, 176, 12, '120,200,255', 0.3 + Math.sin(t * 3) * 0.08); } },
    drownedcourt: { over(c, s, t) { for (let i = 0; i < 7; i++) { const x = 30 + i * 41 + Math.sin(t * 0.7 + i) * 5, y = 190 - ((t * 9 + i * 37) % 180); c.fillStyle = 'rgba(210,245,255,.35)'; c.fillRect(Math.round(x), Math.round(y), 1.5, 1.5); } } },
    stair: { over(c, s, t) {
      const v = root.Game.stairView(s);
      c.save(); c.lineWidth = 1; c.lineJoin = 'round';
      v.stones.forEach((k, i) => { if (!k) return; const [x, y] = STONES[i];
        for (const [dx, dy, col] of [[0.6, 0.6, 'rgba(255,240,210,.55)'], [0, 0, '#3a2a1e']]) {
          c.strokeStyle = c.fillStyle = col;
          if (CARVE[k]) CARVE[k](c, x + dx, y + dy); else { c.font = 'bold 8px Georgia, serif'; c.textAlign = 'center'; c.fillText(k, x + dx, y + 3 + dy); }
        } });
      // the tablet: a few cut lines, so it reads as an inscription from across the gap
      c.strokeStyle = 'rgba(58,42,30,.7)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(170, 40 + i * 7); c.lineTo(202 - (i === 4 ? 12 : i % 2 * 5), 40 + i * 7); c.stroke(); }
      c.restore(); gulls(c, t, 70, 2);
    } },
    beach: { over(c, s, t) {
      gulls(c, t, 40);
      if (!s.flags.ring_taken) sparkle(c, 74, 128, t);
      if (!s.flags.bottle_taken) { c.save(); c.translate(198, 166); c.rotate(-0.25); R(c, '#1e5a36', -7, -3, 13, 6); R(c, '#2e7a4a', -7, -3, 13, 2); R(c, '#2e7a4a', 6, -2, 4, 3); R(c, '#a07040', 9, -2, 2, 3); R(c, '#f2ecd8', -4, -1, 6, 2); R(c, '#cfeedd', -6, -3, 3, 1); c.restore(); ell(c, 'rgba(120,80,40,.3)', 198, 170, 9, 2); }
      if (!s.flags.conch_taken) { ell(c, 'rgba(120,80,40,.3)', 261, 184, 9, 2); ell(c, '#d8848c', 261, 180, 8, 4.5); ell(c, '#f6c6c4', 259, 178.5, 5, 2.4); c.strokeStyle = '#a85a64'; c.beginPath(); c.arc(256, 180, 2.5, 0, 5); c.stroke(); }
      const cx = 220 + Math.sin(t * 0.7) * 18; ell(c, '#c8402e', cx, 152, 3.5, 2); R(c, '#a83020', cx - 5, 150, 2, 2); R(c, '#a83020', cx + 3, 150, 2, 2);
    } },
    cliffs: { over(c, s, t) {
      gulls(c, t, 100, 2);
      if (s.flags.door_open) { c.fillStyle = '#07060a'; c.beginPath(); c.moveTo(232, 130); c.lineTo(232, 74); c.quadraticCurveTo(251, 52, 270, 74); c.lineTo(270, 130); c.fill(); glow(c, 251, 96, 40, '150,240,255', 0.25); }
    } },
    square: { over(c, s, t) {
      R(c, '#4a2e1a', 154, 128, 2, 30); R(c, '#4a2e1a', 176, 128, 2, 30); R(c, '#7a5232', 152, 118, 28, 20); R(c, '#f4ead2', 155, 120, 22, 15); R(c, '#7a1d1d', 157, 122, 18, 2); for (let i = 0; i < 4; i++) R(c, '#666', 157, 126 + i * 2, 16 - i * 3, 1);
      for (let i = 0; i < 6; i++) sparkle(c, 182 + i * 8, 150 + (i % 2) * 3, t + i);
    } },
    docks: { over(c, s, t) { if (s.flags.lit) { glow(c, 46, 50, 14, '255,240,170', 0.7); c.fillStyle = `rgba(255,240,170,${0.16 + Math.sin(t * 2) * 0.08})`; c.beginPath(); c.moveTo(46, 50); c.lineTo(46 + Math.cos(t) * 100, 42); c.lineTo(46 + Math.cos(t) * 100, 58); c.fill(); } gulls(c, t, 24, 2); } },
    lighthouse: { over(c, s, t) { if (s.flags.lit) { glow(c, 160, 60, 70, '255,230,140', 0.55); glow(c, 160, 60, 22, '255,255,220', 0.9); } } },
    mistshore: { over(c, s, t) { boat(c, 246, 182, t); } },
    mistwood: { over(c, s, t) { if (s.flags.got_thread) { glow(c, 160, 96, 18, '140,255,170', 0.5); ell(c, '#6af090', 160, 94, 5, 3); } } },
    workshop: { over(c, s, t) { if (!s.flags.got_rattler) { R(c, '#8c1d26', 140, 106, 20, 11); circ(c, '#e2b23a', 144, 105, 3); circ(c, '#e2b23a', 156, 105, 3); R(c, '#f4ead2', 138, 117, 24, 5); c.fillStyle = '#8c1d26'; c.font = '4px monospace'; c.fillText('DO NOT WIND', 139, 121); } } },
    gearworks: { over(c, s, t) { if (s.flags.clock) A.flame(c, 152, 124, 56, 42, t, 7); } },
    sentbase: { over(c, s, t) { boat(c, 22, 140, t); } },
    aerie: { over(c, s, t) { if (!s.flags.fed) { const rx = 160 + Math.cos(t * 0.5) * 110, ry = 34 + Math.sin(t) * 8, w = Math.sin(t * 3) * 6; c.fillStyle = 'rgba(120,80,30,.85)'; c.beginPath(); c.moveTo(rx - 26, ry + w); c.quadraticCurveTo(rx - 10, ry - 6, rx, ry - 2); c.quadraticCurveTo(rx + 10, ry - 6, rx + 26, ry + w); c.lineTo(rx, ry + 5); c.closePath(); c.fill(); } if (!s.inv.includes('feather')) { sparkle(c, 272, 88, t); glow(c, 270, 88, 10, '255,220,100', 0.4); } } },
    tidepools: { over(c, s, t) { if (!s.flags.got_glass) { sparkle(c, 108, 186, t); ell(c, '#6ad0a0', 108, 187, 3, 1.6); } } },
    cellar: { over(c, s, t) { if (s.flags.coin_found) R(c, '#120e0a', 190, 70, 14, 9); } },
    study: { over(c, s, t) { if (A.creature(c, 'raven', 70, 66 + (Math.sin(t * 2) > 0.9 ? -2 : 0), 20, true)) return; const hop = Math.sin(t * 2) > 0.9 ? -2 : 0; ell(c, '#0e0e14', 70, 58 + hop, 6, 8); circ(c, '#0e0e14', 72, 49 + hop, 4.5); c.fillStyle = '#3a3a40'; c.beginPath(); c.moveTo(76, 49 + hop); c.lineTo(81, 51 + hop); c.lineTo(76, 52 + hop); c.fill(); R(c, '#e8e8f0', 73, 47 + hop, 1, 1); } },
    tower: { over(c, s, t) { if (s.won === 'long') { const g = c.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, 'rgba(255,210,130,.35)'); g.addColorStop(1, 'rgba(255,190,120,.12)'); c.fillStyle = g; c.fillRect(0, 0, 320, 200); } else if (Math.sin(t * 1.7) > 0.97) c.fillStyle = 'rgba(220,230,255,.18)', c.fillRect(0, 0, 320, 200); } }
  };

  // ---------- idle life: small motion laid over a painting, so no scene ever stands quite still ----------
  // firelight that breathes; glints that wink on water; things that fall, flutter, drift and rise
  const flick = (c, x, y, r, t, rgb = '255,170,80') => glow(c, x, y, r * (1 + 0.1 * Math.sin(t * 9 + x) + 0.07 * Math.sin(t * 23 + y)), rgb, 0.2 + 0.06 * Math.sin(t * 13 + x));
  const glints = (c, t, x, y, w, h, n, rgb = '255,255,255') => { for (let i = 0; i < n; i++) { const ph = t * 1.3 + i * 2.4, a = Math.sin(ph), k = Math.floor(ph / 6.2832); if (a > 0.5) R(c, `rgba(${rgb},${(a - 0.5) * 1.7})`, Math.round(x + (i * 73 + k * 41) % 100 / 100 * w), Math.round(y + (i * 37 + k * 59) % 100 / 100 * h), 2, 1); } };
  const fall = (c, t, n, cols) => { for (let i = 0; i < n; i++) { const p = t * (13 + i % 4 * 3) + i * 61, y = p % 215 - 8, x = (i * 97 + Math.floor(p / 215) * 53) % 330 + Math.sin(t * 1.4 + i) * 6 + y / 8 - 14, flat = Math.sin(t * 5 + i) > 0; R(c, cols[i % cols.length], Math.round(x), Math.round(y), flat ? 2 : 1, flat ? 1 : 2); } };
  const flutter = (c, t, x, y, col, i = 0) => { const bx = x + Math.sin(t * 0.7 + i * 2) * 14 + Math.sin(t * 1.9 + i) * 4, by = y + Math.sin(t * 1.1 + i * 3) * 7, w = Math.abs(Math.sin(t * 13 + i)) * 2 + 0.5; R(c, col, bx - w, by - 1, w, 2); R(c, col, bx + 0.5, by - 1, w, 2); R(c, '#2a2018', bx, by - 1, 0.6, 2); };
  const smoke = (c, t, x, y) => { for (let k = 0; k < 4; k++) { const p = (t * 0.22 + k / 4) % 1; glow(c, x + p * 7 + Math.sin(t + k) * 1.5, y - p * 20, 2.5 + p * 5, '235,235,235', 0.3 * (1 - p)); } };
  const flies = (c, t, n, x, y, w, h, rgb, a = 0.5) => { for (let i = 0; i < n; i++) { const fx = x + i * 67 % 100 / 100 * w + Math.sin(t * 0.5 + i * 1.7) * 10, fy = y + i * 43 % 100 / 100 * h + Math.sin(t * 0.37 + i * 2.9) * 7, on = Math.max(0, Math.sin(t * 1.1 + i * 1.3)); glow(c, fx, fy, 3, rgb, a * on); R(c, `rgba(${rgb},${on * a * 2})`, fx, fy, 1, 1); } };
  const mist = (c, t, y, rgb, a) => { for (let i = 0; i < 3; i++) glow(c, (t * 4 * (i + 1) + i * 130) % 420 - 50, y + i * 14 + Math.sin(t * 0.3 + i) * 4, 70, rgb, a); };
  const inSky = (c, x, y, w, h, fn) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); };
  const LIFE = {
    // the Isle of Clocks stands frozen until its clock runs: then the chimneys smoke and the harbour water moves
    clockharbor(c, s, t) { if (!s.flags.clock) return; for (const [x, y] of [[13, 38], [70, 61], [89, 70], [226, 57]]) smoke(c, t, x, y); glints(c, t, 286, 138, 34, 20, 5); },
    clocktower(c, s, t) { flies(c, t, 10, 125, 10, 70, 110, '255,240,200', 0.25); },
    corridor(c, s, t) { flick(c, 20, 52, 26, t); flick(c, 163, 56, 26, t); },
    gallery(c, s, t) { flick(c, 202, 67, 22, t); flick(c, 291, 66, 22, t); },
    hall(c, s, t) { flick(c, 126, 70, 14, t); flick(c, 192, 70, 14, t); glow(c, 160, 62, 34, '255,240,200', 0.06 + 0.04 * Math.sin(t * 0.6)); },
    inn(c, s, t) { flick(c, 107, 125, 34, t); flick(c, 222, 37, 16, t); flick(c, 150, 124, 10, t); },
    kitchen(c, s, t) { flick(c, 265, 124, 40, t); },
    shop(c, s, t) { flick(c, 222, 35, 16, t); },
    cellar(c, s, t) { flick(c, 132, 52, 24, t); flick(c, 190, 52, 24, t); },
    workshop(c, s, t) { flick(c, 225, 115, 26, t); },
    study(c, s, t) { flick(c, 230, 95, 14, t); },
    tunnel(c, s, t) { glow(c, 112, 52, 30, '150,255,140', 0.12 + 0.06 * Math.sin(t * 1.2)); },
    ledge(c, s, t) { inSky(c, 200, 0, 120, 92, () => gulls(c, t, 34, 2)); glints(c, t, 205, 100, 70, 40, 4); },
    mistwood(c, s, t) { mist(c, t, 150, '200,180,230', 0.1); flies(c, t, 7, 20, 60, 280, 110, '190,255,170'); },
    oracle(c, s, t) { flick(c, 91, 124, 12, t); flick(c, 230, 124, 12, t); glints(c, t, 110, 128, 100, 14, 6, '220,255,255'); [[50, 57], [91, 75], [227, 84], [75, 110]].forEach(([x, y], i) => glow(c, x, y, 5, '170,230,255', 0.25 + 0.2 * Math.sin(t * 1.7 + i * 2))); },
    reef(c, s, t) { glints(c, t, 60, 86, 200, 22, 8); gulls(c, t, 26, 2); },
    sayings(c, s, t) { flutter(c, t, 52, 92, '#f4f0e0'); flutter(c, t, 172, 70, '#f2c84a', 3); glints(c, t, 225, 128, 70, 18, 4); },
    sentbase(c, s, t) { gulls(c, t, 24, 2); glints(c, t, 0, 104, 60, 30, 4); glints(c, t, 255, 104, 65, 24, 4); },
    tidepools(c, s, t) { glints(c, t, 0, 78, 170, 20, 7); glints(c, t, 40, 132, 130, 30, 5); gulls(c, t, 22, 2); },
    thorngate(c, s, t) { flutter(c, t, 284, 92, '#f4f0e0'); flutter(c, t, 250, 122, '#f2c84a', 3); glints(c, t, 0, 82, 30, 30, 3); },
    checker(c, s, t) { glints(c, t, 140, 66, 45, 9, 3); },
    // the Beast's garden sheds dead leaves until the curse lifts; then the light warms and the butterflies come back
    thorngarden(c, s, t) {
      glints(c, t, 150, 92, 22, 30, 4, '230,245,255'); glints(c, t, 135, 118, 50, 12, 4, '230,245,255');
      if (!s.flags.briar_free) return fall(c, t, 9, ['#a8562a', '#c88a3a', '#7a4a22']);
      glow(c, 160, 60, 150, '255,230,170', 0.1); flutter(c, t, 252, 96, '#f4f0e0'); flutter(c, t, 118, 112, '#f2c84a', 3); flutter(c, t, 200, 70, '#e8a0b8', 5);
    }
  };
  // The day wears on toward the sundown wedding: under open sky the light warms and lowers as the quest gets on. Returns the stage (0 to 5).
  A.dusk = (c, done) => {
    const k = Math.round(Math.max(0, Math.min(1, (done - 0.2) / 0.7)) * 5); if (!k) return 0;
    const a = k / 5, g = c.createLinearGradient(0, 0, 0, 200), mixTo = (r, gg, b) => `rgb(${255 - (255 - r) * a | 0},${255 - (255 - gg) * a | 0},${255 - (255 - b) * a | 0})`;
    g.addColorStop(0, mixTo(255, 198, 150)); g.addColorStop(1, mixTo(226, 182, 180));
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = g; c.fillRect(0, 0, 320, 200); c.restore();
    glow(c, 250, 10, 150, '255,190,110', 0.16 * a);
    return k;
  };

  // Painted scene, with its overlay. Returns false if the painting isn't loaded (caller draws the code scene).
  function drawRoom(c, room, s, t) {
    if (!ready(room)) return false;
    c.drawImage(IMG[room], 0, 0, 320, 200);
    if (OVER[room]) OVER[room].over(c, s, t);
    if (LIFE[room] && !A.live.calm) LIFE[room](c, s, t);
    // the Rain Rhyme, once said, does not let up over Saltmarrow
    if (room === 'square' && s.flags.rained) { c.fillStyle = 'rgba(20,30,50,.28)'; c.fillRect(0, 0, 320, 200); c.strokeStyle = 'rgba(210,225,245,.5)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 53 + t * 90) % 340 - 10, y = (i * 97 + t * 420) % 210 - 10; c.moveTo(x, y); c.lineTo(x - 2, y + 7); } c.stroke(); }
    // the Steward's raven keeps an eye on you wherever there is a perch
    const spy = root.Game.SPY[room]; if (spy && s.flags.met_varrick && !s.flags.beaten && !s.flags.raven_turned) A.creature(c, { gull: 'spygull', magpie: 'spymagpie', owl: 'spyowl', cormorant: 'spycormorant' }[root.Game.DISGUISE[room][0]] || 'raven', spy[0], spy[1] + (Math.sin(t * 1.7) > 0.93 ? -1 : 0), room === 'square' ? 14 : 17, room !== 'square');
    return true;
  }
  const cine = {
    mirror(c, s, t) { if (!ready('cine_mirror')) return A.cineCode.mirror(c, s, t); c.drawImage(IMG.cine_mirror, 0, 0, 320, 200); glow(c, 160, 90, 60, '200,240,255', 0.12 + Math.sin(t * 2) * 0.05); },
    storm(c, s, t) { if (!ready('cine_storm')) return A.cineCode.storm(c, s, t); const shake = Math.sin(t * 1.6) * 1.5; c.drawImage(IMG.cine_storm, 0, shake, 320, 200); if (Math.sin(t * 2.3) > 0.96) { c.fillStyle = 'rgba(230,230,255,.35)'; c.fillRect(0, 0, 320, 200); } c.fillStyle = 'rgba(200,220,255,.35)'; for (let i = 0; i < 70; i++) c.fillRect((i * 53 + t * 300) % 320, (i * 37 + t * 500) % 200, 1, 6); }
  };
  A.cineCode = Object.assign({}, A.cine);
  Object.assign(A.cine, cine);
  A.drawRoom = drawRoom;
  A.hasPainting = ready;
})(this);
