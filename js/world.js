/* Décor et objets. */
const T = 40, EXTRA = 18; // lignes ajoutées au-dessus du niveau quand la caméra recule
const CH = ['#ff6b35', '#2fb9cf', '#ffc933', '#b48bff'];
const THEMES = {
  aube:     { sky: ['#4f9fae', '#f3c79f', '#ffe9c4'], hills: ['#e0a08c', '#b7717a', '#7c4f66'], stone: '#5d4860', dark: '#33253d', edge: '#93738a', moss: '#93c65c', disc: '#fff3c9', at: [.72, .52] },
  jour:     { sky: ['#2b98c4', '#8fd6d8', '#e4f5dc'], hills: ['#93cfc2', '#5aa892', '#357c72'], stone: '#80593f', dark: '#46302a', edge: '#b98a60', moss: '#8ed04a', disc: '#fff8d6', at: [.25, .2] },
  guimauve: { sky: ['#38a3ad', '#ffc9cf', '#fff2dc'], hills: ['#f3a9b8', '#c97c9c', '#8f5580'], stone: '#7d4c72', dark: '#452a4a', edge: '#b983a4', moss: '#ffa9c8', disc: '#fffbe6', at: [.6, .25] },
  couchant: { sky: ['#7a2f58', '#e8695a', '#ffbf6b'], hills: ['#d2675f', '#9a4560', '#612d4e'], stone: '#61364a', dark: '#361c2f', edge: '#9d5c69', moss: '#eba83c', disc: '#ffe3a0', at: [.5, .62] },
  nuit:     { sky: ['#0d2b42', '#1f6675', '#5fb3a2'], hills: ['#37818a', '#215c69', '#143d4c'], stone: '#43545a', dark: '#1e2b33', edge: '#708a8e', moss: '#5fd0a0', disc: '#eef6ff', at: [.7, .22], stars: 1, moon: 1 },
  fete:     { sky: ['#1a1738', '#51306e', '#e0708a'], hills: ['#7d3d7a', '#532d66', '#321f4a'], stone: '#54406c', dark: '#2a2040', edge: '#8a72a8', moss: '#ffc24a', disc: '#fff6dc', at: [.5, .22], stars: 1, moon: 1, fire: 1 }
};
const oval = (c, x, y, rx, ry) => { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

function drawSky(c, W, H, th, camx, t) {
  c.fillStyle = lin(c, 0, 0, 0, H, ...th.sky); c.fillRect(0, 0, W, H);
  if (th.stars) for (let i = 0; i < 70; i++) { c.globalAlpha = .35 + .5 * Math.abs(Math.sin(t + i)); dot(c, hash(i, 1) * W, hash(i, 2) * H * .6, 1 + hash(i, 3) * 1.6, 1 + hash(i, 3) * 1.6, '#fff'); } c.globalAlpha = 1;
  const x = W * th.at[0], y = H * th.at[1], r = H * .12;
  c.globalAlpha = .16; dot(c, x, y, r * 2.4, r * 2.4, th.disc); c.globalAlpha = .28; dot(c, x, y, r * 1.6, r * 1.6, th.disc); c.globalAlpha = 1;
  if (th.fire) for (let i = 0; i < 4; i++) { // feux d'artifice
    const n = Math.floor(t / 2.6 + i * .27), p = (t / 2.6 + i * .27) % 1, fx = W * (.08 + hash(n, i) * .84), fy = H * (.12 + hash(n, i + 9) * .25), R = H * .16 * Math.sqrt(p); c.globalAlpha = (1 - p) * .9;
    for (let q = 0; q < 24; q++) { const a = q * .2618, z = q % 2 ? 1 : .6; dot(c, fx + Math.cos(a) * R * z, fy + Math.sin(a) * R * z + p * p * 24, 2.6, 2.6, ['#ffd23f', '#ff7fa8', '#9be36f', '#7fe0e0'][(n + i) % 4]); } c.globalAlpha = 1;
  }
  dot(c, x, y, r, r, th.disc);
  if (th.moon) { dot(c, x - r * .3, y - r * .2, r * .2, r * .17, '#cfdfee'); dot(c, x + r * .35, y + r * .3, r * .28, r * .24, '#cfdfee'); }
  c.fillStyle = th.stars ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.55)'; // nuages
  for (let i = 0; i < 6; i++) {
    const s = H * (.05 + hash(i, 7) * .05), px = ((hash(i, 5) * W * 1.6 + t * 6 * (i % 3 + 1) - camx * .08) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * .2, py = H * (.1 + hash(i, 6) * .35);
    c.beginPath(); oval(c, px, py, s * 2.4, s * .5); oval(c, px - s * .5, py - s * .4, s, s * .7); oval(c, px + s * .7, py - s * .25, s * .8, s * .5); c.fill();
  }
  th.hills.forEach((col, k) => {
    const sp = [.12, .25, .42][k], off = camx * sp, base = H * [.62, .74, .86][k], amp = H * [.13, .08, .05][k];
    c.fillStyle = k < 2 ? lin(c, 0, base - amp, 0, H, col, th.hills[Math.max(0, k - 1)]) : col;
    c.beginPath(); c.moveTo(0, H);
    for (let sx = 0; sx <= W + 24; sx += 24) { const u = (sx + off) / H; c.lineTo(sx, base - amp * (Math.sin(u * (2.1 + k) + k * 2) * .6 + Math.sin(u * (4.7 + k) + k) * .4)); }
    c.lineTo(W, H); c.fill();
    if (k === 1) { // fête foraine au loin : grande roue et chapiteau
      const step = H * 1.25, u = H * .1;
      for (let i = Math.floor(off / step) - 1; i * step - off < W + step; i++) {
        const X = i * step - off + hash(i, 9) * step * .2, Y = H * .8; c.fillStyle = c.strokeStyle = col; drawTent(c, X + u * 6, Y, u); drawWheel(c, X, Y - u * 2.9, u * 2.3, t, Y);
      }
    }
    if (k === 2) { // arbres proches
      const step = H * .33;
      for (let i = Math.floor(off / step) - 1; i * step - off < W + step; i++) {
        const z = H * (.07 + hash(i, 4) * .05), X = i * step - off + hash(i, 8) * step * .6, Y = base + amp * .3;
        c.fillStyle = col; c.beginPath(); c.rect(X - z * .1, Y - z * 1.6, z * .2, z * 2); c.fill(); c.beginPath();
        if (hash(i, 12) > .5) { c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.lineWidth = z * .5; c.moveTo(X, Y); c.lineTo(X, Y - z * 2.4); c.stroke(); c.lineWidth = z * .34; c.beginPath(); c.moveTo(X, Y - z * .9); c.lineTo(X - z * .75, Y - z * .9); c.lineTo(X - z * .75, Y - z * 1.7); c.moveTo(X, Y - z * 1.3); c.lineTo(X + z * .75, Y - z * 1.3); c.lineTo(X + z * .75, Y - z * 2.1); c.stroke(); c.beginPath(); }
        else { oval(c, X, Y - z * 2, z * .9, z * .8); oval(c, X - z * .6, Y - z * 1.55, z * .6, z * .5); oval(c, X + z * .65, Y - z * 1.6, z * .62, z * .5); }
        c.fill();
      }
    }
  });
}

function drawWheel(c, x, y, r, t, foot) {
  c.lineWidth = r * .07; c.beginPath(); c.arc(x, y, r, 0, 7); c.moveTo(x + r * .84, y); c.arc(x, y, r * .84, 0, 7); c.moveTo(x - r * .55, foot + r * .3); c.lineTo(x, y); c.lineTo(x + r * .55, foot + r * .3); c.stroke();
  c.lineWidth = r * .035; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + t * .08; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke();
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + t * .08, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; c.moveTo(X + r * .13, Y); c.arc(X, Y, r * .13, 0, Math.PI, true); c.rect(X - r * .11, Y + r * .04, r * .22, r * .14); } c.fill();
}
function drawTent(c, x, y, u) {
  c.beginPath(); c.moveTo(x - u * 1.5, y + u); c.lineTo(x - u * 1.4, y - u); c.lineTo(x - u * 1.8, y - u); c.quadraticCurveTo(x - u * .4, y - u * 1.6, x, y - u * 2.7); c.quadraticCurveTo(x + u * .4, y - u * 1.6, x + u * 1.8, y - u); c.lineTo(x + u * 1.4, y - u); c.lineTo(x + u * 1.5, y + u);
  c.moveTo(x - u * .04, y - u * 2.6); c.lineTo(x - u * .04, y - u * 3.4); c.lineTo(x + u * .7, y - u * 3.15); c.lineTo(x + u * .06, y - u * 2.95); c.lineTo(x + u * .06, y - u * 2.6); c.fill();
}

/* Terrain fixe, dessiné une fois par niveau. */
function buildTerrain(L, th, scale) {
  const cv = document.createElement('canvas'); cv.width = L.W * T * scale; cv.height = (ROWS + EXTRA) * T * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale); c.translate(0, EXTRA * T);
  const st = (x, y) => { if (x < 0 || x >= L.W || y >= ROWS) return true; const k = L.grid[Math.max(0, y)][x]; return '#smv'.includes(k); };
  for (let y = -EXTRA; y < ROWS; y++) for (let x = 0; x < L.W; x++) {
    const X = x * T, Y = y * T;
    if (y >= 0 && L.grid[y][x] === '=') {
      c.fillStyle = '#5b3423'; c.beginPath(); c.roundRect(X - 1, Y, T + 2, 12, 3); c.fill(); c.fillStyle = '#c98a4b'; c.beginPath(); c.roundRect(X + 1, Y + 1, T - 2, 7, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X + 4, Y + 2, T - 12, 1.6); continue;
    }
    if (!st(x, y)) continue;
    let deep = 3; for (let d = 1; d <= 2; d++) if (!st(x, y - d) || !st(x - d, y) || !st(x + d, y) || !st(x, y + d)) { deep = d; break; }
    c.fillStyle = th.dark; c.fillRect(X, Y, T + .5, T + .5);
    // pierres taillées, deux rangs décalés
    for (let r = 0; r < 2; r++) {
      const odd = (y * 2 + r) & 1, w = 40, x0 = X - (odd ? 20 : 0);
      for (let q = 0; q < 2; q++) {
        const bx = x0 + q * w, l = Math.max(bx + 1.2, X), e = Math.min(bx + w - 1.2, X + T); if (e - l < 2) continue;
        const h = hash(Math.round(bx / 20), y * 2 + r); c.globalAlpha = [0, 1, .55, .22][deep] * (.8 + h * .2);
        c.fillStyle = th.stone; c.fillRect(l, Y + r * 20 + 1.2, e - l, 17.6);
        c.globalAlpha *= .3 + h * .4; c.fillStyle = th.edge; c.fillRect(l, Y + r * 20 + 1.2, e - l, 2.6);
        if (h > .82) { c.globalAlpha = .5; c.fillStyle = th.dark; c.fillRect(l + 6, Y + r * 20 + 9, 9, 1.6); c.fillRect(l + 13, Y + r * 20 + 9, 1.6, 6); }
      }
    }
    c.globalAlpha = 1;
    if (!st(x - 1, y)) { c.fillStyle = th.edge; c.fillRect(X, Y, 3, T); }
    if (!st(x + 1, y)) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + T - 5, Y, 5, T); }
    if (!st(x, y + 1)) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(X, Y + T - 6, T, 6); }
  }
  // mousse, herbes et lianes
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < L.W; x++) {
    if (L.grid[y][x] !== '#') continue; const X = x * T, Y = y * T;
    if (!st(x, y - 1)) {
      const l = !st(x - 1, y) ? -4 : 0, r = !st(x + 1, y) ? 4 : 0;
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(X, Y + 9, T, 5);
      c.fillStyle = th.moss; c.beginPath(); c.roundRect(X + l, Y - 3, T + r - l + .5, 11, l || r ? 5 : 0); c.fill();
      for (let i = 0; i < 4; i++) dot(c, X + 5 + i * 10, Y + 7, 5.4, 3 + hash(x * 4 + i, y) * 5, th.moss);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X + l + 3, Y - 2, T + r - l - 6, 2.4);
      const g = hash(x, y + 50);
      if (g > .45 && th !== THEMES.guimauve) { c.strokeStyle = th.moss; c.lineWidth = 2.2; c.lineCap = 'round'; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(X + 10 + g * 20, Y - 2); c.quadraticCurveTo(X + 10 + g * 20 + i * 2, Y - 8, X + 10 + g * 20 + i * 6, Y - 11 + Math.abs(i) * 3); c.stroke(); } }
      if (g > .8) { const fx = X + 10 + g * 20, fc = g > .9 ? '#fff' : '#ff8f7a'; for (let i = 0; i < 5; i++) dot(c, fx + Math.cos(i * 1.257) * 3, Y - 13 + Math.sin(i * 1.257) * 3, 2.3, 2.3, fc); dot(c, fx, Y - 13, 1.8, 1.8, '#ffd23f'); }
    }
    if (!st(x, y + 1) && hash(x, y + 90) > .5) {
      const n = 14 + hash(x, y + 91) * 26, vx = X + 8 + hash(x, y + 92) * 24; c.strokeStyle = th.moss; c.lineWidth = 2; c.beginPath(); c.moveTo(vx, Y + T - 3); c.quadraticCurveTo(vx + 6, Y + T + n / 2, vx, Y + T + n); c.stroke();
      for (let i = 6; i < n; i += 7) dot(c, vx + (i % 2 ? 4 : -1), Y + T + i, 3.2, 2, th.moss);
    }
  }
  return cv;
}

const POOL = { m: ['#eafff6', '#4cc9bd', '#157a86'], v: ['#eec4ff', '#8a49b0', '#34184c'] };
function drawThorns(c, x0, x1, Y, t) { // ronces : Pic y est chez lui
  const l = x0 * T, r = x1 * T; c.fillStyle = '#2b1830'; c.beginPath(); c.roundRect(l + 2, Y + 1, r - l - 4, 29, [3, 3, 14, 14]); c.fill(); c.lineCap = 'round';
  for (const [col, w, up, d] of [['#4a2f45', 7, 2, 0], ['#7d4a52', 5, 7, 14]]) for (let x = l + 12 + d; x < r - 8; x += 28) { const s = Math.sin(t * 1.5 + x) * 1; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - 14 + (x - 14 < l + 6 ? 8 : 0), Y + 25); c.bezierCurveTo(x - 10, Y - up - 6 + s, x + 10, Y - up - 6 + s, Math.min(r - 7, x + 16), Y + 25); c.stroke(); }
  for (let x = l + 7, i = 0; x < r - 4; x += 9, i++) { const h = 9 + hash(i, x0) * 9, a = (hash(i, x0 + 1) - .5) * 9; c.beginPath(); c.moveTo(x - 3.6, Y + 8); c.lineTo(x + a, Y + 4 - h); c.lineTo(x + 3.6, Y + 8); c.closePath(); c.fillStyle = i % 2 ? '#ffe7c9' : '#f4b69a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); }
  for (let x = l + 20; x < r - 8; x += 40) flowerIcon(c, x, Y + 16, 6, '#ff6fa3');
}
function drawPool(c, k, x0, x1, Y, t) {
  if (k === 's') return drawThorns(c, x0, x1, Y, t);
  const [a, b, d] = POOL[k], l = x0 * T, r = x1 * T;
  c.globalAlpha = .22; c.fillStyle = lin(c, 0, Y - 34, 0, Y, 'rgba(255,255,255,0)', b); c.fillRect(l, Y - 34, r - l, 34); c.globalAlpha = 1;
  c.beginPath(); c.moveTo(l + 2, Y + 3);
  for (let x = l + 2; x <= r - 2; x += 6) c.lineTo(x, Y + 3 + Math.sin(x * .09 + t * 3) * 2);
  c.lineTo(r - 2, Y + 18); c.quadraticCurveTo(r - 2, Y + 30, r - 14, Y + 30); c.lineTo(l + 14, Y + 30); c.quadraticCurveTo(l + 2, Y + 30, l + 2, Y + 18); c.closePath();
  c.fillStyle = lin(c, 0, Y, 0, Y + 30, b, d); c.fill(); c.strokeStyle = a; c.lineWidth = 3; c.beginPath();
  for (let x = l + 3; x <= r - 3; x += 6) c.lineTo(x, Y + 3 + Math.sin(x * .09 + t * 3) * 2); c.stroke();
  for (let i = 0; i < (x1 - x0) * 2; i++) { const p = (t * .5 + hash(i, x0)) % 1, x = l + 12 + hash(i, x0 + 3) * (r - l - 24); c.globalAlpha = 1 - p; const q = 1.6 + hash(i, 3) * 2; dot(c, x, Y + 14 - p * 20, q, q, null, a, 1.4); }
  c.globalAlpha = 1;
  if (k === 'm') for (let x = l + 22; x < r - 12; x += 62) { const X = x + Math.sin(t + x) * 3, y = Y + 3 + Math.sin(X * .09 + t * 3) * 2; dot(c, X, y, 11, 3.4, '#8fd45a', INK, 1.3); flowerIcon(c, X + 3, y - 4, 4.6, '#fff'); }
  if (k === 'v') { c.fillStyle = '#f6dcff'; const m = (l + r) / 2; dot(c, m, Y + 15, 6, 5.4, '#f6dcff'); c.fillRect(m - 3.5, Y + 18, 7, 5); dot(c, m - 2.4, Y + 15, 1.7, 2, d); dot(c, m + 2.4, Y + 15, 1.7, 2, d); }
}
function box(c, x, y, w, h, r, fill, lw = 2) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }
function drawBlock(c, k, X, Y, t, melt) {
  if (k === 'B') {
    box(c, X + 1, Y + 1, 38, 38, 4, lin(c, 0, Y, 0, Y + 40, '#e08a55', '#b0553a')); c.strokeStyle = '#7a3428'; c.lineWidth = 2; c.beginPath();
    c.moveTo(X + 2, Y + 14); c.lineTo(X + 38, Y + 14); c.moveTo(X + 2, Y + 27); c.lineTo(X + 38, Y + 27); c.moveTo(X + 20, Y + 2); c.lineTo(X + 20, Y + 14); c.moveTo(X + 11, Y + 14); c.lineTo(X + 11, Y + 27); c.moveTo(X + 29, Y + 14); c.lineTo(X + 29, Y + 27); c.moveTo(X + 20, Y + 27); c.lineTo(X + 20, Y + 38); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(X + 4, Y + 3, 32, 2.5);
  } else if (k === '?' || k === 'U') {
    const on = k === '?'; box(c, X + 1, Y + 1, 38, 38, 8, on ? lin(c, X, Y, X + 40, Y + 40, '#ffe680', '#f7a823') : lin(c, 0, Y, 0, Y + 40, '#a08a7c', '#75625c'));
    c.strokeStyle = on ? '#fff6c4' : '#b9a698'; c.lineWidth = 2; c.beginPath(); c.roundRect(X + 5, Y + 5, 30, 30, 5); c.stroke();
    if (on) { const s = Math.sin(t * 3) * 1.4; starIcon(c, X + 20, Y + 21, 12.5 + s, '#d9481f'); starIcon(c, X + 20, Y + 21, 6.5, '#fff6d0'); } else for (const [a, b] of [[9, 9], [31, 9], [9, 31], [31, 31]]) dot(c, X + a, Y + b, 1.8, 1.8, '#5a4a46');
  } else {
    const gum = k === 'I'; c.save(); if (melt) { c.globalAlpha = 1 - melt; c.translate(X + 20, Y + 20); const z = gum ? 1 + melt * .35 : 1 - melt * .5; c.scale(z, z); c.translate(-X - 20, -Y - 20); }
    if (gum) { // bulle de chewing-gum
      const w = Math.sin(t * 2 + Y) * .8; box(c, X + .5 - w / 2, Y + .5 + w / 2, 39 + w, 39 - w, 15, rad(c, X + 25, Y + 13, 2, 32, '#ffd9f4', '#f59be0', '#c45cc0')); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(X + 19, Y + 19, 12.5, 3.3, 4.5); c.stroke(); dot(c, X + 29, Y + 30, 2.4, 1.8, 'rgba(255,255,255,.7)');
    } else { // pissenlit géant
      const s = Math.sin(t * 1.6 + X + Y) * .08; dot(c, X + 20, Y + 20, 18.5, 18.5, rad(c, X + 20, Y + 20, 4, 19, '#e9dfcf', '#fffdf4'), INK, 1.6);
      for (const [n, r, q] of [[18, 18.5, 2.6], [12, 12, 2]]) { c.strokeStyle = 'rgba(120,96,100,.55)'; c.lineWidth = .9; c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + s + r; c.moveTo(X + 20, Y + 20); c.lineTo(X + 20 + Math.cos(a) * r, Y + 20 + Math.sin(a) * r); for (const d of [-.16, 0, .16]) { c.moveTo(X + 20 + Math.cos(a) * r * .8, Y + 20 + Math.sin(a) * r * .8); c.lineTo(X + 20 + Math.cos(a + d) * (r + 2.6), Y + 20 + Math.sin(a + d) * (r + 2.6)); } } c.stroke(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + s + r; dot(c, X + 20 + Math.cos(a) * r, Y + 20 + Math.sin(a) * r, q, q, '#fff'); } }
      dot(c, X + 20, Y + 20, 3.4, 3.4, '#a8793f', INK, 1);
    }
    c.restore();
  }
}
function drawCoin(c, k, x, y, t) {
  const w = Math.abs(Math.cos(t * 2.6 + x * .02)), sx = .25 + .75 * w; c.save(); c.translate(x, y + Math.sin(t * 3 + x * .03) * 2); c.scale(sx, 1);
  if (k === 'o') { dot(c, 0, 0, 10.5, 10.5, lin(c, -8, -8, 8, 8, '#fff2a0', '#f5b01c'), INK, 1.8); dot(c, 0, 0, 7, 7, null, '#c97a10', 1.5); c.fillStyle = '#c97a10'; c.fillRect(-1.6, -4, 3.2, 8); }
  else if (k === 'a') { dot(c, 0, 0, 12, 12, lin(c, -8, -8, 8, 8, '#b6ea7c', '#3f9a4c'), INK, 1.8); flowerIcon(c, 0, 0, 9, '#ff5f98'); }
  else { dot(c, 0, 0, 12, 12, lin(c, -8, -8, 8, 8, '#ff9dbd', '#dd3572'), INK, 1.8); c.rotate(t * 2); windIcon(c, 0, 0, 8.6, '#fff6d8'); dot(c, 0, 0, 1.8, 1.8, '#ffc83d'); }
  c.restore();
}
function drawCrate(c, X, Y) {
  box(c, X + 1, Y + 1, 38, 38, 4, lin(c, 0, Y, 0, Y + 40, '#d79a58', '#a3643a')); c.strokeStyle = '#6d3d26'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X + 8, Y + 15); c.lineTo(X + 32, Y + 15); c.moveTo(X + 8, Y + 25); c.lineTo(X + 32, Y + 25); c.stroke();
  c.strokeStyle = '#84502f'; c.lineWidth = 5; c.strokeRect(X + 5.5, Y + 5.5, 29, 29); c.strokeStyle = '#f0c07e'; c.lineWidth = 1.2; c.strokeRect(X + 3.5, Y + 3.5, 33, 33);
  for (const [a, b] of [[6, 6], [34, 6], [6, 34], [34, 34]]) dot(c, X + a, Y + b, 1.6, 1.6, '#ffe2a6'); dot(c, X + 20, Y + 20, 8, 8, '#84502f'); starIcon(c, X + 20, Y + 20.5, 7, '#ffd37a');
}
function drawMover(c, m, on, t) {
  const { x, y, w, h } = m;
  if (m.kind === 'gate') {
    const col = CH[m.ch]; box(c, x, y, w, h, 4, lin(c, x, 0, x + w, 0, '#6c5a78', '#a493ae', '#54425f'));
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 1; i < h / T; i++) c.fillRect(x + 1, y + i * T - 1, w - 2, 2);
    c.fillStyle = col; for (let i = 0; i < h / T; i++) { c.beginPath(); const cy = y + i * T + 20, cx = x + w / 2; c.moveTo(cx, cy - 9); c.lineTo(cx + 7, cy); c.lineTo(cx, cy + 9); c.lineTo(cx - 7, cy); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); }
  } else {
    const col = m.ch < 0 ? '#ffd76a' : CH[m.ch], hh = Math.min(h, 22);
    if (m.kind === 'loop') { c.globalAlpha = .5; blob(c, [[x + 8, y + 16], [x + w - 8, y + 16], [x + w * .62, y + 34 + Math.sin(t * 2) * 2], [x + w * .38, y + 32]], '#4a3550', null); c.globalAlpha = 1; }
    else { box(c, x + w / 2 - 9, y + 12, 18, Math.max(28, m.y0 + 40 - y - 12), 2, lin(c, x + w / 2 - 9, 0, x + w / 2 + 9, 0, '#8b7a94', '#54425f')); }
    box(c, x + 1, y, w - 2, hh, 7, lin(c, 0, y, 0, y + hh, '#c9b8c8', '#7b6786')); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 8, y + 2.5, w - 16, 2.4);
    c.globalAlpha = on || m.ch < 0 ? 1 : .55; c.fillStyle = col; const n = Math.round(w / 26); for (let i = 0; i < n; i++) { const cx = x + (i + .5) * w / n; c.beginPath(); c.moveTo(cx, y + 7.5); c.lineTo(cx + 6, y + 12.5); c.lineTo(cx, y + 17.5); c.lineTo(cx - 6, y + 12.5); c.fill(); } c.globalAlpha = 1;
  }
}
function drawPlate(c, X, Y, ch, down) {
  box(c, X + 1, Y + 34, 38, 7, 2, '#54425f', 1.5); const h = down ? 3 : 8; if (down) { c.globalAlpha = .35; dot(c, X + 20, Y + 32, 24, 12, CH[ch]); c.globalAlpha = 1; }
  box(c, X + 5, Y + 34 - h, 30, h + 1, 3, CH[ch], 1.6); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(X + 9, Y + 35.4 - h, 22, 1.6);
}
function drawLever(c, X, Y, ch, a) {
  c.save(); c.translate(X + 20, Y + 38); c.rotate(-.7 + 1.4 * a); c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -24); c.stroke(); c.strokeStyle = '#d9c9d6'; c.lineWidth = 3.6; c.stroke();
  dot(c, 0, -27, 6.5, 6.5, CH[ch], INK, 1.8); dot(c, -2, -29, 1.8, 1.8, '#fff'); c.restore();
  c.beginPath(); c.moveTo(X + 5, Y + 40); c.quadraticCurveTo(X + 6, Y + 26, X + 20, Y + 26); c.quadraticCurveTo(X + 34, Y + 26, X + 35, Y + 40); c.closePath(); c.fillStyle = '#7b6786'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); dot(c, X + 20, Y + 34, 3, 3, a > .5 ? CH[ch] : '#3a2a44');
}
function drawSpring(c, X, Y, q) { // champignon ressort
  const s = 1 - q * .45; c.save(); c.translate(X + 20, Y + 40); c.scale(1 + q * .25, s);
  blob(c, [[-8, 0], [-6, -16], [6, -16], [8, 0]], '#fbe9cf'); blob(c, [[-23, -13], [-20, -27], [0, -36], [20, -27], [23, -13], [0, -10]], lin(c, 0, -34, 0, -10, '#ff6f61', '#c9304a'));
  dot(c, -8, -22, 4.4, 3.8, '#fff3e0'); dot(c, 8, -25, 3.4, 3, '#fff3e0'); dot(c, 13, -17, 2.4, 2, '#fff3e0'); dot(c, 0, -15, 2.4, 1.8, '#fff3e0'); c.restore();
}
function drawLantern(c, X, Y, pic, pouf, t) {
  box(c, X + 17, Y - 8, 6, 48, 2, '#6d4a3a', 1.6); box(c, X + 10, Y + 35, 20, 6, 2, '#84502f', 1.6);
  const s = Math.sin(t * 5) * 1.2; for (const [on, x, col, f] of [[pic, X + 9, '#a6e06a', flowerIcon], [pouf, X + 31, '#ff8fb3', windIcon]]) { if (on) { c.globalAlpha = .3; dot(c, x, Y - 2, 17 + s, 17 + s, col); c.globalAlpha = 1; } dot(c, x, Y - 2, 9.5, 11, on ? '#fff6dc' : '#6f6274', INK, 1.8); f(c, x, Y - 2, 6.4, on ? (f === flowerIcon ? '#ff5f98' : '#dd3572') : '#9a8c9e'); }
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(X + 6, Y - 14); c.quadraticCurveTo(X + 20, Y - 21, X + 34, Y - 14); c.stroke();
}
function drawDoor(c, X, Y, pic, open, t) { // X,Y : coin haut-gauche de la case du bas
  const x = X - 8, w = 56, y = Y - 44, b = Y + 40, col = pic ? '#a6e06a' : '#ff8fb3', cx = X + 20;
  const arch = (i, f) => { c.beginPath(); c.moveTo(x + i, b); c.lineTo(x + i, y + 28); c.arc(cx, y + 28, w / 2 - i, Math.PI, 0); c.lineTo(x + w - i, b); c.closePath(); c.fillStyle = f; c.fill(); };
  if (open) { c.globalAlpha = .28 * open; dot(c, cx, y + 42, 62, 66, col); c.globalAlpha = 1; }
  arch(-3, INK); arch(0, pic ? lin(c, x, 0, x + w, 0, '#e8915a', '#b3542f') : lin(c, x, 0, x + w, 0, '#fff2cf', '#f2b94a')); arch(8, INK); arch(9.5, pic ? lin(c, 0, y, 0, b, '#1f5a3a', '#4aa050') : lin(c, 0, y, 0, b, '#8a1d50', '#e04a80'));
  if (open) { c.globalAlpha = open; arch(9.5, lin(c, 0, y, 0, b, '#fffbe6', col)); c.globalAlpha = 1; }
  c.save(); c.translate(cx, y + 38); if (pic) flowerIcon(c, 0, 0, 13, open > .5 ? '#ff5f98' : '#ff9dbd'); else { c.rotate(t * (.5 + open * 3)); windIcon(c, 0, 0, 14, open > .5 ? '#dd3572' : '#ffe3ec'); dot(c, 0, 0, 2.6, 2.6, '#ffc83d'); } c.restore();
  dot(c, cx, y - 1, 6, 6, col, INK, 1.8);
}
function drawHint(c, x, y, text) {
  const L = text.split('\n'); c.font = '700 15px "Baloo 2", system-ui, sans-serif'; const w = Math.max(...L.map(s => c.measureText(s).width)) + 28, h = L.length * 19 + 16;
  c.strokeStyle = '#6d4a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w * .3, y - 16); c.lineTo(x - w * .3, y); c.moveTo(x + w * .3, y - 16); c.lineTo(x + w * .3, y); c.stroke();
  box(c, x - w / 2, y, w, h, 9, '#fff1d2', 2.4); c.strokeStyle = '#dcb27a'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x - w / 2 + 4, y + 4, w - 8, h - 8, 6); c.stroke();
  c.fillStyle = '#4a2a2a'; c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((s, i) => c.fillText(s, x, y + 18.5 + i * 19));
}
