/* Décor et objets. */
const T = 40, EXTRA = 18; // lignes ajoutées au-dessus du niveau quand la caméra recule
const CH = ['#ff6b35', '#2fb9cf', '#ffc933', '#b48bff']; CH.fin = CH.coeur = '#fff3da';
const THEMES = {
  aube:     { sky: ['#4f9fae', '#f3c79f', '#ffe9c4'], hills: ['#e0a08c', '#b7717a', '#7c4f66'], stone: '#5d4860', dark: '#33253d', edge: '#93738a', moss: '#e8604c', disc: '#fff3c9', at: [.72, .52] },
  jour:     { sky: ['#2b98c4', '#8fd6d8', '#e4f5dc'], hills: ['#93cfc2', '#5aa892', '#357c72'], stone: '#2f7580', dark: '#1c4553', edge: '#69b0b0', moss: '#f29a3a', disc: '#fff8d6', at: [.25, .2] },
  guimauve: { sky: ['#38a3ad', '#ffc9cf', '#fff2dc'], hills: ['#f3a9b8', '#c97c9c', '#8f5580'], stone: '#7d4c72', dark: '#452a4a', edge: '#b983a4', moss: '#ff86b3', disc: '#fffbe6', at: [.6, .25] },
  couchant: { sky: ['#7a2f58', '#e8695a', '#ffbf6b'], hills: ['#d2675f', '#9a4560', '#612d4e'], stone: '#61364a', dark: '#361c2f', edge: '#9d5c69', moss: '#ffc24a', disc: '#ffe3a0', at: [.5, .62] },
  nuit:     { sky: ['#0d2b42', '#1f6675', '#5fb3a2'], hills: ['#37818a', '#215c69', '#143d4c'], stone: '#43545a', dark: '#1e2b33', edge: '#708a8e', moss: '#3fb8a5', disc: '#eef6ff', at: [.7, .22], stars: 1, moon: 1 },
  velours:  { sky: ['#2b1440', '#8a2f5c', '#f59a72'], hills: ['#b04a66', '#7b2f58', '#4a1f45'], stone: '#6b2f55', dark: '#381a36', edge: '#a85f80', moss: '#e8604c', disc: '#fff0cf', at: [.3, .25], stars: 1, moon: 1 },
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
  for (const [k, dy, sp] of [[0, .02, .3], [1, .07, .5]]) { // guirlandes d'ampoules
    const w = H * .62, o = camx * sp + k * w * .5; c.lineWidth = 2;
    for (let i = Math.floor(o / w); i * w - o < W; i++) {
      const X = i * w - o, Y = H * dy, D = H * .11; c.strokeStyle = 'rgba(43,24,48,.55)'; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + w / 2, Y + D * 2, X + w, Y); c.stroke();
      for (let q = 1; q < 9; q++) { const u = q / 9, bx = X + w * u, by = Y + 4 * D * u * (1 - u) + 5, col = ['#ffd76a', '#ff8fb3', '#a6e06a', '#8fe3e0'][(q + k) % 4]; if (th.stars) { c.globalAlpha = .22; dot(c, bx, by, 11, 11, col); c.globalAlpha = 1; } dot(c, bx, by, 4.2, 5.4, col); }
    }
  }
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

/* Terrain fixe, dessiné une fois par niveau : tissu d'arlequin cousu, bordé d'un auvent de chapiteau. */
function buildTerrain(L, th, scale, veil) { // veil : ne dessine que ce rectangle et les blocs qui le bordent
  const V = veil ? { x: veil.x - 1, y: veil.y - 1, w: veil.w + 2, h: veil.h + 2 } : { x: 0, y: -EXTRA, w: L.W, h: ROWS + EXTRA };
  const skip = (x, y) => veil && (at(x, y) !== '#' || ((x === V.x || x === V.x + V.w - 1) && (y === V.y || y === V.y + V.h - 1)));
  const cv = document.createElement('canvas'); cv.width = V.w * T * scale; cv.height = V.h * T * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale); c.translate(-V.x * T, -V.y * T);
  const at = (x, y) => L.grid[Math.max(0, y)][x], st = (x, y) => x < 0 || x >= L.W || y >= ROWS || '#smvK'.includes(at(x, y)), cream = '#fff3da';
  for (let y = V.y; y < V.y + V.h; y++) for (let x = V.x; x < V.x + V.w; x++) {
    if (skip(x, y)) continue; const X = x * T, Y = y * T;
    if (y >= 0 && at(x, y) === '=') { // passerelle en toile
      c.fillStyle = INK; c.beginPath(); c.roundRect(X - 1, Y, T + 2, 12, 3); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? cream : th.moss; c.fillRect(X + i * 10, Y + 1.5, 10, 8); } continue;
    }
    if (!st(x, y)) continue;
    if (at(x, y) === 'K') { // mur de liège
      c.fillStyle = '#c98f56'; c.fillRect(X, Y, T + .5, T + .5); for (let i = 0; i < 16; i++) dot(c, X + 3 + hash(i, x + y * 7) * 34, Y + 3 + hash(i + 40, x + y * 7) * 34, 1.2 + hash(i, y) * 2.6, 1 + hash(i, x) * 1.6, i % 3 ? '#9a6235' : '#ecc08a');
      c.fillStyle = '#7a4a28'; if (!st(x - 1, y)) c.fillRect(X, Y, 3, T); if (!st(x + 1, y)) c.fillRect(X + T - 3, Y, 3, T); if (!st(x, y - 1)) { c.fillStyle = '#8fd45a'; c.fillRect(X, Y, T, 7); c.fillStyle = INK; c.fillRect(X, Y + 7, T, 1.6); c.fillRect(X, Y - 1.5, T, 1.8); }
      c.fillStyle = '#8fd45a'; if (!st(x - 1, y)) c.fillRect(X + 3, Y, 3.4, T); if (!st(x + 1, y)) c.fillRect(X + T - 6.4, Y, 3.4, T); if (y % 2) flowerIcon(c, X + 20, Y + 21, 7.5, '#ff6fa3'); continue;
    }
    let deep = 3; for (let d = 1; d <= 2; d++) if (!st(x, y - d) || !st(x - d, y) || !st(x + d, y) || !st(x, y + d)) { deep = d; break; }
    c.fillStyle = th.dark; c.fillRect(X, Y, T + .5, T + .5);
    c.globalAlpha = [0, .95, .6, .28][deep]; c.fillStyle = th.stone; c.beginPath(); c.moveTo(X + 20, Y); c.lineTo(X + 40, Y + 20); c.lineTo(X + 20, Y + 40); c.lineTo(X, Y + 20); c.fill();
    c.globalAlpha *= .75; c.strokeStyle = th.edge; c.lineWidth = 1.2; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X + 20, Y + 5); c.lineTo(X + 35, Y + 20); c.lineTo(X + 20, Y + 35); c.lineTo(X + 5, Y + 20); c.closePath(); c.stroke(); c.setLineDash([]);
    if (hash(x, y + EXTRA) > .8) starIcon(c, X + 20, Y + 20, 6, th.edge); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,243,218,.7)'; c.lineWidth = 1.6; c.setLineDash([6, 4]); c.beginPath(); // coutures
    if (!st(x - 1, y)) { c.moveTo(X + 5, Y); c.lineTo(X + 5, Y + T); } if (!st(x + 1, y)) { c.moveTo(X + T - 5, Y); c.lineTo(X + T - 5, Y + T); } if (!st(x, y + 1)) { c.moveTo(X, Y + T - 5); c.lineTo(X + T, Y + T - 5); } c.stroke(); c.setLineDash([]);
    c.fillStyle = INK; if (!st(x - 1, y)) c.fillRect(X, Y, 1.8, T); if (!st(x + 1, y)) c.fillRect(X + T - 1.8, Y, 1.8, T); if (!st(x, y + 1)) c.fillRect(X, Y + T - 1.8, T, 1.8);
  }
  if (L.secret) { // la cachette : fond sombre et guirlande
    const { x, y, w, h } = L.secret, X = x * T, Y = y * T, W = w * T, H = h * T; c.fillStyle = th.dark; c.fillRect(X, Y, W, H); c.fillStyle = 'rgba(255,190,110,.16)'; c.fillRect(X, Y, W, H); c.fillStyle = lin(c, 0, Y, 0, Y + H, 'rgba(0,0,0,.5)', 'rgba(0,0,0,.1)'); c.fillRect(X, Y, W, H);
    c.strokeStyle = 'rgba(255,243,218,.5)'; c.lineWidth = 1.4; c.beginPath(); for (let q = 0; q < w; q++) { c.moveTo(X + q * T, Y + 4); c.quadraticCurveTo(X + q * T + 20, Y + 22, X + q * T + 40, Y + 4); } c.stroke(); for (let q = 0; q < w * 2; q++) dot(c, X + q * 20 + 10, Y + 13, 3, 3.8, ['#ffc83d', '#ff8fb3', '#8fd45a'][q % 3]);
  }
  for (let y = Math.max(0, V.y); y < V.y + V.h; y++) for (let x = V.x; x < V.x + V.w; x++) { // auvents rayés
    if (skip(x, y) || at(x, y) !== '#' || st(x, y - 1)) continue; const X = x * T, Y = y * T;
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(X, Y + 12, T, 9);
    for (let i = 0; i < 2; i++) { const col = i ? cream : th.moss, a = X + i * 20; c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a, Y - 2); c.lineTo(a + 20, Y - 2); c.lineTo(a + 20, Y + 9); c.arc(a + 10, Y + 9, 10, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = INK; c.fillRect(X, Y - 3, T + .5, 2.4); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(X, Y, T, 2.2);
  }
  return cv;
}

/* Sols spéciaux. La couleur dit qui a le droit : vert = Pic, rose = Pouf, rayé jaune et noir = personne. */
const POOL = { m: ['#ff8fb3', '#ff86b0', '#b02c6c'], v: ['#ffc83d', '#5b3a7c', '#1d1030'] };
const TUBS = new Map(); // parties immobiles des bacs, dessinées une seule fois
function drawPool(c, k, x0, x1, Y, t) {
  const w = (x1 - x0) * T, part = p => {
    const id = [k, x0, x1, p].join(); let cv = TUBS.get(id); if (!cv) { if (TUBS.size > 40) TUBS.clear(); cv = document.createElement('canvas'); cv.width = (w + 8) * 2; cv.height = 140; const d = cv.getContext('2d'); d.scale(2, 2); d.translate(4 - x0 * T, 30); paintPool(d, k, x0, x1, 0, 0, p); TUBS.set(id, cv); }
    c.drawImage(cv, x0 * T - 4, Y - 30, w + 8, 70); };
  if (k !== 's') paintPool(c, k, x0, x1, Y, t, 'liquide'); part('cuve');
}
/* Sol de cactus : une seule grande peau verte, côtelée et piquante, comme celle de Pic. */
function paintCactus(c, x0, x1, Y) {
  const l = x0 * T + 1, r = x1 * T - 1, n = Math.max(2, Math.round((r - l) / 24)), s = (r - l) / n, top = Y - 1, bot = Y + 38, X = i => l + i * s, end = i => (i === 0 || i === n ? 9 : 0);
  const spine = (x, y, a, h) => { const ex = x + Math.sin(a) * h, ey = y - Math.cos(a) * h, nx = Math.cos(a) * 2.5, ny = Math.sin(a) * 2.5; c.beginPath(); c.moveTo(x - nx, y - ny); c.lineTo(ex, ey); c.lineTo(x + nx, y + ny); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = '#fffbe0'; c.fill(); };
  for (let i = 0; i < n; i++) { const x = X(i) + s / 2, h = 13 + hash(i, x0) * 4; spine(x - 3, top - 2, -.55, h - 3); spine(x + 3, top - 2, .55, h - 3); spine(x, top - 3, (hash(i, x0 + 5) - .5) * .2, h + 1); }
  const skin = () => { c.beginPath(); c.moveTo(l, top + 11); for (let i = 0; i < n; i++) { const y0 = top + end(i) * .8, y1 = top + end(i + 1) * .8; if (!i) c.lineTo(l, y0 + 3); c.bezierCurveTo(X(i) + s * .2, y0 - 7, X(i + 1) - s * .2, y1 - 7, X(i + 1), y1 + (i === n - 1 ? 3 : 1)); } c.lineTo(r, bot - 12); c.quadraticCurveTo(r, bot, r - 12, bot); c.lineTo(l + 12, bot); c.quadraticCurveTo(l, bot, l, bot - 12); c.closePath(); };
  skin(); c.fillStyle = lin(c, 0, top - 6, 0, bot, '#8fd45a', '#5fb04f', '#2f7d45'); c.fill(); c.save(); c.clip();
  for (let i = 0; i < n; i++) { // côtes : lumière au milieu, creux entre deux
    const x = X(i), g = c.createLinearGradient(x, 0, x + s, 0); g.addColorStop(0, 'rgba(20,70,48,.62)'); g.addColorStop(.24, 'rgba(20,70,48,0)'); g.addColorStop(.4, 'rgba(214,250,150,.5)'); g.addColorStop(.6, 'rgba(214,250,150,0)'); g.addColorStop(1, 'rgba(20,70,48,.5)'); c.fillStyle = g; c.fillRect(x, top - 8, s + .5, 50);
    if (i) { c.strokeStyle = 'rgba(24,66,48,.75)'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, top + 1); c.quadraticCurveTo(x + (i % 2 ? 1.5 : -1.5), top + 20, x, bot); c.stroke(); }
    c.strokeStyle = '#fffbe0'; c.lineWidth = 2.2; c.lineCap = c.lineJoin = 'round'; for (const y of i % 2 ? [15, 30] : [9, 23]) { const m = x + s / 2; c.beginPath(); c.moveTo(m - 4, top + y - 2); c.lineTo(m, top + y + 2.5); c.lineTo(m + 4, top + y - 2); c.stroke(); }
  }
  c.restore(); skin(); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
  for (let i = 1; i < n; i += 4) { const x = X(i), y = top; flowerIcon(c, x, y, 8.2, INK); flowerIcon(c, x, y, 6.8, '#ff5f98'); }
}
function paintPool(c, k, x0, x1, Y, t, phase) {
  if (k === 's') return paintCactus(c, x0, x1, Y);
  const [rim, a, b] = POOL[k], l = x0 * T, r = x1 * T, w = r - l, wave = x => Y + 5 + Math.sin(x * .09 + t * 3) * 1.8;
  const tub = () => { c.beginPath(); c.roundRect(l + 1, Y - 1, w - 2, 34, [0, 0, 13, 13]); };
  if (phase === 'liquide') { tub(); c.fillStyle = '#1d1026'; c.fill(); } c.save(); c.beginPath(); c.roundRect(l + 1, Y - 30, w - 2, 63, [0, 0, 13, 13]); c.clip();
  if (phase === 'liquide') {
    c.beginPath(); c.moveTo(l, Y + 40); for (let x = l; x <= r + 6; x += 6) c.lineTo(x, wave(x)); c.lineTo(r, Y + 40); c.closePath(); c.fillStyle = lin(c, 0, Y, 0, Y + 32, a, b); c.fill();
    c.strokeStyle = k === 'm' ? '#fff0f5' : '#9a6fc4'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); for (let x = l; x <= r + 6; x += 6) c.lineTo(x, wave(x)); c.stroke();
    if (k === 'm') { for (let i = 0; i < x1 - x0; i++) { const x = l + 8 + hash(i, x0 + 1) * (w - 16); dot(c, x, wave(x) + 2, 5 + hash(i, 4) * 4, 3.6, '#fff0f5'); } for (let i = 0; i < (x1 - x0) * 3; i++) { const p = (t * .45 + hash(i, x0)) % 1, x = l + 10 + hash(i, x0 + 3) * (w - 20), q = 1.5 + hash(i, 3) * 2; c.globalAlpha = 1 - p * .6; dot(c, x, Y + 32 - p * 40, q, q, 'rgba(255,255,255,.35)', '#fff', 1.2); } }
    else for (let i = 0; i < x1 - x0; i++) { const p = (t * .3 + hash(i, x0)) % 1, x = l + 14 + hash(i, x0 + 3) * (w - 28), q = 7 * Math.sin(Math.min(1, p * 1.15) * 1.57); if (p < .87) { dot(c, x, wave(x), q, q * .85, '#6d4a92', '#b48bdc', 1.6); dot(c, x - q * .3, wave(x) - q * .35, q * .2, q * .2, '#e4ccff'); } }
    c.globalAlpha = 1;
  }
  if (phase === 'liquide') { c.restore(); return; }
  // rebord : la bande de couleur
  c.fillStyle = rim; c.fillRect(l, Y + 25, w, 10); if (k === 'v') { c.fillStyle = '#2b1830'; for (let x = l - 10; x < r; x += 18) { c.beginPath(); c.moveTo(x, Y + 35); c.lineTo(x + 10, Y + 25); c.lineTo(x + 19, Y + 25); c.lineTo(x + 9, Y + 35); c.fill(); } } c.fillStyle = INK; c.fillRect(l, Y + 23.6, w, 2); c.restore();
  tub(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();
  for (const x of [l, r - 9]) { box(c, x, Y - 4, 9, 30, 4, rim, 2); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 2.4, Y, 2, 20); }
  const n = Math.max(1, Math.round((x1 - x0) / 5)); for (let i = 0; i < n; i++) { // écusson
    const x = l + w * (i + .5) / n, y = Y + 21; dot(c, x, y, 12, 12, '#fff3da', INK, 2); c.strokeStyle = rim; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 9.6, 0, 7); c.stroke();
    if (k === 'm') windIcon(c, x, y, 7.4, '#f0588f'); else { dot(c, x, y - 1, 5.6, 5, INK); c.fillStyle = INK; c.fillRect(x - 3, y + 2, 6, 4.4); dot(c, x - 2.2, y - .6, 1.6, 1.8, '#fff3da'); dot(c, x + 2.2, y - .6, 1.6, 1.8, '#fff3da'); }
  }
}
function drawPatch(c, x, y) { // carré cousu : l'indice d'un passage secret
  c.save(); c.translate(x, y); c.rotate(-.12); c.fillStyle = 'rgba(255,243,218,.2)'; c.fillRect(-11, -11, 22, 22); c.strokeStyle = 'rgba(255,243,218,.75)'; c.lineWidth = 1.7; c.setLineDash([4, 3]); c.strokeRect(-11, -11, 22, 22); c.setLineDash([]); heartIcon(c, 0, 0, 5.500, 'rgba(255,243,218,.7)'); c.restore();
}
function drawPlush(c, x, y, t) { // ours en peluche, gros lot du stand
  c.save(); c.translate(x, y + Math.sin(t * 2.4) * 2); c.fillStyle = 'rgba(255,224,102,.3)'; for (let i = 0; i < 8; i++) { const a = i * .785 + t * .5; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 32, a, a + .36); c.fill(); }
  const f = '#e8a05c', g = '#ffe2b8'; for (const d of [-1, 1]) { dot(c, d * 9, 16, 5.5, 4.6, f, INK, 1.7); dot(c, d * 12, 5, 4, 6, f, INK, 1.7); dot(c, d * 9, -15, 5, 5, f, INK, 1.7); dot(c, d * 9, -15, 2.4, 2.4, '#ff8fb3'); } dot(c, 0, 8, 10.5, 10, f, INK, 1.8); dot(c, 0, 9, 6, 6, g); dot(c, 0, -7, 12.5, 10.5, f, INK, 1.8); dot(c, 0, -3, 5.4, 4, g); dot(c, 0, -5, 2, 1.5, INK); dot(c, -5, -8.5, 1.6, 2, INK); dot(c, 5, -8.5, 1.6, 2, INK); heartIcon(c, 0, 9, 4.600, '#e8344c'); c.restore();
}
function box(c, x, y, w, h, r, fill, lw = 2) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }
function drawBlock(c, k, X, Y, t, melt) {
    const gum = k === 'I'; c.save(); if (melt) { c.globalAlpha = 1 - melt; c.translate(X + 20, Y + 20); const z = gum ? 1 + melt * .35 : 1 - melt * .5; c.scale(z, z); c.translate(-X - 20, -Y - 20); }
    if (gum) { // bulle de chewing-gum
      const w = Math.sin(t * 2 + Y) * .8; box(c, X + .5 - w / 2, Y + .5 + w / 2, 39 + w, 39 - w, 15, rad(c, X + 25, Y + 13, 2, 32, '#e6fbc4', '#8fd45a', '#3f8f48')); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(X + 19, Y + 19, 12.5, 3.3, 4.5); c.stroke(); dot(c, X + 29, Y + 30, 2.4, 1.8, 'rgba(255,255,255,.7)'); flowerIcon(c, X + 21, Y + 22, 7, '#ff6fa3');
    } else { // pissenlit géant
      const s = Math.sin(t * 1.6 + X + Y) * .08; dot(c, X + 20, Y + 20, 18.5, 18.5, rad(c, X + 20, Y + 20, 4, 19, '#ff8fb3', '#ffdce8'), INK, 1.6);
      for (const [n, r, q] of [[18, 18.5, 2.6], [12, 12, 2]]) { c.strokeStyle = 'rgba(190,50,105,.6)'; c.lineWidth = .9; c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + s + r; c.moveTo(X + 20, Y + 20); c.lineTo(X + 20 + Math.cos(a) * r, Y + 20 + Math.sin(a) * r); for (const d of [-.16, 0, .16]) { c.moveTo(X + 20 + Math.cos(a) * r * .8, Y + 20 + Math.sin(a) * r * .8); c.lineTo(X + 20 + Math.cos(a + d) * (r + 2.6), Y + 20 + Math.sin(a + d) * (r + 2.6)); } } c.stroke(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + s + r; dot(c, X + 20 + Math.cos(a) * r, Y + 20 + Math.sin(a) * r, q, q, '#fff0f5'); } }
      windIcon(c, X + 20, Y + 20, 8.5, '#d93a7c');
    }
    c.restore();
}
function drawCoin(c, k, x, y, t) {
  if (k === 'Z') return drawPlush(c, x, y, t);
  const w = Math.abs(Math.cos(t * 2.6 + x * .02)), sx = .25 + .75 * w; c.save(); c.translate(x, y + Math.sin(t * 3 + x * .03) * 2); c.scale(sx, 1);
  if (k === 'o') { // ticket de manège
    c.scale(1 / sx, 1); c.rotate(-.25 + Math.sin(t * 2.4 + x) * .16); c.beginPath(); c.moveTo(-13, -8); c.lineTo(13, -8); c.lineTo(13, -3); c.arc(13, 0, 3, -1.57, 1.57, true); c.lineTo(13, 8); c.lineTo(-13, 8); c.lineTo(-13, 3); c.arc(-13, 0, 3, 1.57, -1.57, true); c.closePath();
    c.fillStyle = lin(c, 0, -8, 0, 8, '#fff6d8', '#ffd982'); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke(); c.strokeStyle = '#d9583a'; c.lineWidth = 1.2; c.setLineDash([2, 2]); c.beginPath(); c.moveTo(6.5, -6); c.lineTo(6.5, 6); c.stroke(); c.setLineDash([]); starIcon(c, -2, .4, 5.4, '#d9583a');
  }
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
    if (m.kind === 'train') {
      c.fillStyle = 'rgba(43,24,48,.55)'; c.fillRect(m.x0 - 30, y + 38, m.dx + w + 60, 5); for (let q = m.x0; q < m.x0 + m.dx + w; q += 40) c.fillRect(q, y + 38, 6, 400);
      box(c, x, y, w, 24, 7, lin(c, 0, y, 0, y + 24, '#e8604c', '#a8305a'), 2.2); c.fillStyle = '#ffc83d'; c.fillRect(x + 4, y + 3, w - 8, 3.4); for (let q = 0; q < 5; q++) starIcon(c, x + w * (q + .5) / 5, y + 14, 5, '#fff3da');
      for (const q of [.14, .38, .62, .86]) { dot(c, x + w * q, y + 29, 9.5, 9.5, '#5a2f5e', INK, 2); c.save(); c.translate(x + w * q, y + 29); c.rotate(x * .1); c.fillStyle = '#ffc83d'; c.fillRect(-7, -1.4, 14, 2.8); c.fillRect(-1.4, -7, 2.8, 14); c.restore(); }
      dot(c, x + w + 3, y + 9, 6, 6, '#fff6c4', INK, 1.8); return;
    }
    if (m.kind === 'cloud') { // barbe à papa
      const puff = (k, d) => { c.beginPath(); for (const [a, b, q] of [[.12, 9, 13], [.34, 6, 16], [.62, 6, 17], [.88, 9, 13], [.25, 18, 12], [.52, 20, 14], [.76, 18, 12]]) oval(c, x + w * a, y + b + 3 + Math.sin(t * 2 + a * 9) * .8, q + d, q * .78 + d); c.fillStyle = k; c.fill(); }; puff(INK, 2); puff('#ff9fc6', 0);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); for (const [a, b, q] of [[.16, 4, 6], [.38, 1, 8], [.66, 1, 8]]) oval(c, x + w * a, y + b + 1, q, q * .45); c.fill(); return;
    }
    if (m.kind === 'loop') { c.globalAlpha = .5; blob(c, [[x + 8, y + 16], [x + w - 8, y + 16], [x + w * .62, y + 34 + Math.sin(t * 2) * 2], [x + w * .38, y + 32]], '#4a3550', null); c.globalAlpha = 1; }
    else { box(c, x + w / 2 - 9, y + 12, 18, Math.max(28, m.y0 + 40 - y - 12), 2, lin(c, x + w / 2 - 9, 0, x + w / 2 + 9, 0, '#8b7a94', '#54425f')); }
    box(c, x + 1, y, w - 2, hh, 7, lin(c, 0, y, 0, y + hh, '#c9b8c8', '#7b6786')); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 8, y + 2.5, w - 16, 2.4);
    c.globalAlpha = on || m.ch < 0 ? 1 : .55; c.fillStyle = col; const n = Math.round(w / 26); for (let i = 0; i < n; i++) { const cx = x + (i + .5) * w / n; c.beginPath(); c.moveTo(cx, y + 7.5); c.lineTo(cx + 6, y + 12.5); c.lineTo(cx, y + 17.5); c.lineTo(cx - 6, y + 12.5); c.fill(); } c.globalAlpha = 1;
  }
}
function drawPlate(c, X, Y, ch, down, heavy) {
  if (heavy) { // balance : il faut le poids de Pic ou d'une caisse
    const q = down ? 3 : 9; box(c, X - 1, Y + 34, 42, 7, 2, '#54425f', 1.6); box(c, X + 2, Y + 34 - q, 36, q + 2, 3, CH[ch], 1.8); c.fillStyle = INK; for (let i = 0; i < 4; i++) c.fillRect(X + 7 + i * 7.6, Y + 36 - q, 3, 4);
    const y = Y + 62; dot(c, X + 20, y - 8, 5, 5, null, INK, 3.6); c.beginPath(); c.moveTo(X + 13, y - 5); c.lineTo(X + 27, y - 5); c.lineTo(X + 32, y + 9); c.lineTo(X + 8, y + 9); c.closePath(); c.fillStyle = CH[ch]; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); return;
  }
  box(c, X + 1, Y + 34, 38, 7, 2, '#54425f', 1.5); const h = down ? 3 : 8; if (down) { c.globalAlpha = .35; dot(c, X + 20, Y + 32, 24, 12, CH[ch]); c.globalAlpha = 1; }
  box(c, X + 5, Y + 34 - h, 30, h + 1, 3, CH[ch], 1.6); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(X + 9, Y + 35.4 - h, 22, 1.6);
}
function drawLever(c, X, Y, ch, a) {
  c.save(); c.translate(X + 20, Y + 38); c.rotate(-.7 + 1.4 * a); c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -24); c.stroke(); c.strokeStyle = '#d9c9d6'; c.lineWidth = 3.6; c.stroke();
  dot(c, 0, -27, 6.5, 6.5, CH[ch], INK, 1.8); dot(c, -2, -29, 1.8, 1.8, '#fff'); c.restore();
  c.beginPath(); c.moveTo(X + 5, Y + 40); c.quadraticCurveTo(X + 6, Y + 26, X + 20, Y + 26); c.quadraticCurveTo(X + 34, Y + 26, X + 35, Y + 40); c.closePath(); c.fillStyle = '#7b6786'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); dot(c, X + 20, Y + 34, 3, 3, a > .5 ? CH[ch] : '#3a2a44');
}
function drawSpring(c, X, Y, q) { // tambour-trampoline
  const h = 24 - q * 10, y = Y + 40 - h; c.beginPath(); c.moveTo(X + 3, y); c.lineTo(X + 8, Y + 40); c.lineTo(X + 32, Y + 40); c.lineTo(X + 37, y); c.closePath(); c.fillStyle = '#e8604c'; c.fill(); c.save(); c.clip(); c.fillStyle = '#fff3da'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(X + 3 + i * 14, y); c.lineTo(X + 10 + i * 14, y); c.lineTo(X + 8 + i * 12, Y + 40); c.fill(); } c.restore(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  dot(c, X + 20, y, 21, 6, '#ffc83d', INK, 2); dot(c, X + 20, y - 1, 16, 3.8, '#fff9e8', '#d98a1c', 1);
}
function drawPinata(c, x, y, t, sw) { // piñata en étoile : seul Pic peut la crever
  c.save(); c.translate(x, y - 70); c.rotate(Math.sin(t * 1.7 + x) * .06 + sw); c.strokeStyle = '#8a5a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 52); c.stroke(); dot(c, 0, 0, 3, 3, '#ffc83d', INK, 1.2); c.translate(0, 70);
  c.lineJoin = 'round'; const star = new Path2D(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 10.5 : 20; star.lineTo(Math.cos(a) * q, Math.sin(a) * q); } star.closePath(); c.fillStyle = '#ffc83d'; c.fill(star); c.save(); c.clip(star);
  ['#ff6b8f', '#ffc83d', '#5cc7b8', '#fff3da', '#f08a3c', '#a6dc72'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); const Y = -20 + i * 7; c.moveTo(-22, Y); c.lineTo(22, Y); for (let q = 22; q >= -22; q -= 4) c.lineTo(q, Y + 7 + (q / 2 % 4 ? 2.5 : 0)); c.fill(); }); c.restore(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(star);
  for (const a of [.94, 2.2]) { const X = Math.cos(a) * 19, Y = Math.sin(a) * 19; c.strokeStyle = '#ff6b8f'; c.lineWidth = 1.6; c.beginPath(); for (const k of [-3, 0, 3]) { c.moveTo(X, Y); c.lineTo(X + k + Math.sin(t * 5 + k) * 1.5, Y + 9); } c.stroke(); }
  dot(c, -4, -2, 1.9, 2.4, INK); dot(c, 4, -2, 1.9, 2.4, INK); c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 2, 2.6, .3, 2.8); c.stroke(); c.restore();
}
function drawCar(c, o, t) { // auto-tamponneuse vide
  c.save(); c.translate(o.x + o.w / 2, o.y + o.h + (o.flat ? 5 : 0)); c.scale(o.vx < 0 ? -1 : 1, 1); if (o.flat) c.rotate(.07); const j = o.flat ? 0 : Math.sin(t * 22) * .5;
  c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-20, -16); c.lineTo(-23, -58 + j); c.stroke(); if (!o.flat) starIcon(c, -23, -60 + j, 5 + Math.random() * 3, '#ffe066');
  c.beginPath(); c.moveTo(-24, -8); c.quadraticCurveTo(-27, -27 + j, -17, -27 + j); c.lineTo(13, -27 + j); c.quadraticCurveTo(27, -22, 27, -8); c.closePath(); c.fillStyle = lin(c, 0, -27, 0, -6, '#ffd34f', '#f0862f'); c.fill(); c.lineWidth = 2; c.stroke();
  c.fillStyle = '#5a2f5e'; c.beginPath(); c.roundRect(-14, -27 + j, 20, 8, 3); c.fill(); c.stroke(); starIcon(c, -4, -12, 5.4, '#fff3da'); dot(c, 20, -16, 3.6, 3.6, o.flat ? '#a9a0a8' : '#fffbe0', INK, 1.4);
  c.beginPath(); c.roundRect(-29, -9, 58, o.flat ? 6 : 9, 4.5); c.fillStyle = o.flat ? '#6a5a70' : '#d43a72'; c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-22, -7, 44, 1.8); c.restore();
}
function drawSpine(c, x, y, d, l) { // épine de Pic
  c.save(); c.translate(x, y); c.scale(d, 1); c.beginPath(); c.moveTo(-l / 2, -3); c.lineTo(l / 2, 0); c.lineTo(-l / 2, 3); c.quadraticCurveTo(-l / 2 - 3, 0, -l / 2, -3); c.fillStyle = '#fffbe0'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke(); dot(c, -l / 2, 0, 3.4, 4, '#5fb04f', INK, 1.3); c.restore();
}
function ring(c, x, y, r, o, col) { if (o.on > 0 && o.time < 1e6) { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = col; c.lineWidth = 3.6; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * o.on / o.time); c.stroke(); } }
function drawTarget(c, o) {
  const x = o.x + 20, y = o.y + 20, col = CH[o.ch]; box(c, x + 12, y - 4, 12, 8, 2, '#8a5a3a', 1.6); dot(c, x, y, 18, 18, col, INK, 2); dot(c, x, y, 12.5, 12.5, '#fff3da'); dot(c, x, y, 8, 8, col); dot(c, x, y, 3.6, 3.6, o.on > 0 ? '#fff' : INK); ring(c, x, y, 23, o, col);
}
function drawMill(c, o) {
  const x = o.x + 20, y = o.y + 2, col = CH[o.ch]; box(c, x - 3, y, 6, 38, 2, '#8a5a3a', 1.7); box(c, x - 11, y + 33, 22, 6, 2, '#6d4a3a', 1.7); c.save(); c.translate(x, y); c.rotate(o.spin); windIcon(c, 0, 0, 23, INK); windIcon(c, 0, 0, 20, col); c.restore(); dot(c, x, y, 4, 4, '#fff3da', INK, 1.5); ring(c, x, y, 28, o, col);
}
function drawSeesaw(c, s) {
  const x = s.x + 60, y = s.y + 40; c.beginPath(); c.moveTo(x - 13, y); c.lineTo(x, y - 17); c.lineTo(x + 13, y); c.closePath(); c.fillStyle = '#e8604c'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  c.save(); c.translate(x, y - 14); c.rotate(s.a * .2); box(c, -62, -4, 124, 8, 4, '#ffc83d', 2); c.fillStyle = '#d98a1c'; for (let i = -2; i < 3; i++) c.fillRect(i * 24 - 5, -2.5, 10, 5); starIcon(c, -50, -8, 5, '#ff8fb3'); starIcon(c, 50, -8, 5, '#8fd45a'); c.restore(); dot(c, x, y - 14, 4, 4, '#fff3da', INK, 1.5);
}
function drawHug(c, h, done, t) {
  const x = h.x + 20, y = h.y + 40, s = 1 + Math.sin(t * 4) * .06 + (h.n || 0) * .012; box(c, x - 58, y - 4, 116, 8, 4, '#ff8fb3', 2); for (const [d, on, f, k] of [[-40, h.a, flowerIcon, '#a6dc72'], [40, h.b, windIcon, '#ff6796']]) { c.globalAlpha = on || done ? 1 : .55; dot(c, x + d, y - 16, 9, 9, k, INK, 1.6); f(c, x + d, y - 16, 6.4, '#fff3da'); c.globalAlpha = 1; }
  c.save(); c.translate(x, y - 78); c.scale(s, s); heartIcon(c, 0, 0, 19, INK); heartIcon(c, 0, 0, 16, done ? '#ffc83d' : h.a && h.b ? '#ff3f83' : '#ff9dbd'); dot(c, -7, -7, 3, 2, 'rgba(255,255,255,.8)'); c.restore();
}
function drawFan(c, f, on, t) { // soufflerie : porte Pouf, laisse Pic de marbre
  const x = f.x, y = f.y + 40; if (on) for (let i = 0; i < 9; i++) { const p = (t * .8 + hash(i, x)) % 1, X = x + 5 + hash(i, x + 1) * 30, Y = y - p * f.reach, l = 26; c.globalAlpha = .6 * Math.sin(p * Math.PI); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.bezierCurveTo(X + 4, Y - l * .3, X - 4, Y - l * .7, X, Y - l); c.stroke(); } c.globalAlpha = 1;
  box(c, x - 2, y - 7, 44, 11, 4, f.ch < 0 ? '#8fe3e0' : CH[f.ch], 2); c.fillStyle = INK; for (let i = 0; i < 5; i++) c.fillRect(x + 4 + i * 7.4, y - 4, 3.4, 5); if (on) { c.fillStyle = '#fff'; c.fillRect(x + 4 + (Math.floor(t * 20) % 5) * 7.4, y - 4, 3.4, 5); }
}
function drawLauncher(c, d, X, Y, wait) { // stand de fléchettes
  const g = Math.max(0, 1 - wait / 22), cx_ = X + 20 - (g ? d.dir * g * 4 : 0); box(c, X + 1, Y + 1, 38, 38, 6, '#5a2f5e', 2); dot(c, cx_, Y + 20, 16, 16, '#fff3da', INK, 1.6); dot(c, cx_, Y + 20, 11.5, 11.5, '#d43a4c'); dot(c, cx_, Y + 20, 7.5, 7.5, '#fff3da'); dot(c, cx_, Y + 20, 4.5 + g * 3, 4.5 + g * 3, g ? '#ff3b3b' : INK);
  c.beginPath(); const e = d.dir < 0 ? X : X + 40; c.moveTo(e - d.dir * 3, Y + 13); c.lineTo(e + d.dir * 5, Y + 16); c.lineTo(e + d.dir * 5, Y + 24); c.lineTo(e - d.dir * 3, Y + 27); c.closePath(); c.fillStyle = '#ffc83d'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
}
function drawDart(c, x, y, dir) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.strokeStyle = INK; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(5, 0); c.stroke(); c.strokeStyle = '#ffc83d'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#e9e4f0'; c.beginPath(); c.moveTo(6, 0); c.lineTo(13, 0); c.stroke();
  c.beginPath(); c.moveTo(-8, 0); c.lineTo(-17, -6); c.lineTo(-14, 0); c.lineTo(-17, 6); c.closePath(); c.fillStyle = '#e8604c'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke(); c.restore();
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

function drawCannon(c, o, full, t) {
  const x = o.x + 20, y = o.y + 40, d = Math.sign(o.vx), a = Math.atan2(o.vy, Math.abs(o.vx)), k = o.fire ? 1 - o.fire * .02 : full ? 1 + Math.sin(t * 9) * .02 : 1; c.save(); c.translate(x, y - 16); c.scale(d, 1); c.save(); c.rotate(a * .75); c.scale(k, 2 - k);
  c.beginPath(); c.moveTo(-20, -15); c.quadraticCurveTo(-32, 0, -20, 15); c.lineTo(30, 19); c.lineTo(30, -19); c.closePath(); c.fillStyle = lin(c, 0, -18, 0, 18, '#b277d8', '#7a3fa0', '#4c2470'); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
  for (const q of [-8, 10]) { c.fillStyle = '#ffc83d'; c.fillRect(q, -17, 6, 34); c.strokeRect(q, -17, 6, 34); } box(c, 27, -21, 9, 42, 4, '#ffc83d', 2); starIcon(c, 2, 0, 0, '#fff'); c.restore();
  c.strokeStyle = '#fff3da'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-20, 4); c.quadraticCurveTo(-32, 0, -30, -12); c.stroke(); if (full) starIcon(c, -30, -14, 5 + Math.sin(t * 20) * 2, '#ffe066');
  dot(c, 0, 6, 11, 11, '#e8604c', INK, 2.2); c.rotate(t * 0); starIcon(c, 0, 6, 6, '#fff3da'); c.restore();
}
function drawGhost(c, h, t) { // drap de train fantôme
  if (h.off) { if (h.off < 250) return; c.globalAlpha = (h.off - 250) / 14; } else c.globalAlpha = h.born ? .3 : .93; const s = Math.sin(h.t * .07) * 4, m = h.see; c.save(); c.translate(h.x, h.y + s); c.scale(h.face, 1);
  c.beginPath(); c.moveTo(-19, 18); c.bezierCurveTo(-22, -10, -16, -25, 0, -25); c.bezierCurveTo(16, -25, 21, -10, 18, 14); for (let i = 0; i < 4; i++) { const X = 18 - (i + 1) * 9.4; c.quadraticCurveTo(X + 4.7, 27 + Math.sin(t * 6 + i) * 3 - (i % 2) * 8, X, 17 + Math.sin(t * 6 + i + 1) * 2); } c.closePath();
  c.fillStyle = lin(c, 0, -25, 0, 25, '#ffffff', '#cfc6ff'); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); dot(c, 1, -7, 3.6, m ? 5.4 : 3.4, INK); dot(c, 11, -7, 3.2, m ? 5 : 3, INK); if (m) { dot(c, 6, 4, 4, 5, '#7c1a44', INK, 1.3); } else { c.beginPath(); c.arc(6, 1, 3, .3, 2.8); c.stroke(); }
  box(c, -14, -13, 6, 6, 1, '#ff8fb3', 1); c.restore(); c.globalAlpha = 1;
}
let darkCv; // calque d'obscurité percé par les lumières
function drawDark(c, g, x, y, W, h, t) {
  darkCv ||= document.createElement('canvas'); const k = 360 / W, w = 360, H = Math.ceil(h * k); if (darkCv.width !== w || darkCv.height !== H) { darkCv.width = w; darkCv.height = H; }
  const d = darkCv.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, H); d.fillStyle = 'rgba(8,10,28,.95)'; d.fillRect(0, 0, w, H); d.globalCompositeOperation = 'destination-out'; d.setTransform(k, 0, 0, k, -x * k, -y * k);
  const light = (X, Y, r, a = 1) => { d.fillStyle = rad(d, X, Y, r * .25, r, `rgba(0,0,0,${a})`, 'rgba(0,0,0,0)'); d.beginPath(); d.arc(X, Y, r, 0, 7); d.fill(); };
  if (!g.pouf.dead) light(g.pouf.x + 12, g.pouf.y + 16, 235 + Math.sin(t * 3) * 6); if (!g.pic.dead) light(g.pic.x + 12, g.pic.y + 22, 80, .8);
  for (const l of g.lamps) if (l.pic || l.pouf) light(l.x + 20, l.y, 170); for (const o of [...g.targets, ...g.mills]) light(o.x + 20, o.y + 10, o.on > 0 ? 170 : 60, .7); for (const o of [...g.perches, ...g.spines]) light(o.x + 10, o.y, 60, .7); for (const o of g.doors) light(o.x + 20, o.y, 95, .8); for (const o of g.pick) light(o.x, o.y, 30, .5);
  c.drawImage(darkCv, x, y, W, h); if (!g.pouf.dead) { c.globalAlpha = .1; dot(c, g.pouf.x + 12, g.pouf.y + 16, 70, 70, '#ffb3cc'); c.globalAlpha = 1; }
}
function drawBoss(c, b, t) { // diable en boîte géant
  if (b.gone > 90) return; const cx_ = b.x + 170, n = b.nose, w = Math.sin(t * 2.2) * 5, sh = b.hurt ? Math.sin(b.hurt * 1.4) * 6 : 0; c.save(); c.translate(sh, 0); if (b.gone) c.globalAlpha = 1 - b.gone / 95;
  c.lineCap = 'round'; const top = n + 62, bot = 14 * T - 40; for (const [k, q] of [[INK, 15], ['#d9cfe2', 9]]) { c.strokeStyle = k; c.lineWidth = q; c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; c.lineTo(cx_ - 10 + Math.sin(u * 26) * 42 + w * (1 - u), top + (bot - top) * u); } c.stroke(); }
  // boîte rayée
  const X = b.x + 62, Y = 14 * T - 52, bw = 230; c.beginPath(); c.roundRect(X, Y, bw, 92, 8); c.fillStyle = '#e8604c'; c.fill(); c.save(); c.clip(); c.fillStyle = '#fff3da'; for (let i = 0; i < 5; i++) c.fillRect(X + 23 + i * 46, Y, 23, 92); c.restore(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); box(c, X - 9, Y - 9, bw + 18, 18, 7, '#ffc83d', 3); dot(c, X + bw / 2, Y + 50, 27, 27, '#5a2f5e', INK, 3); starIcon(c, X + bw / 2, Y + 51, 18, '#ffc83d'); if (b.spit) dot(c, X - 4, Y + 72, 13, 13, '#fff');
  box(c, X - 14, Y + 60, 22, 24, 4, '#5a2f5e', 2.4);
  // tête : le nez est l'ancre, tourné vers la gauche
  c.translate(b.x + 85 + w, n); c.lineWidth = 3; c.strokeStyle = INK;
  for (const [q, k, dx] of [[-1, '#7a3fa0', 14], [1, '#2fa89b', 122]]) { c.beginPath(); c.moveTo(dx + 6, -58); c.quadraticCurveTo(dx + q * 30, -150, dx + q * 62, -92 + Math.sin(t * 4 + q) * 6); c.quadraticCurveTo(dx + q * 20, -104, 70 + q * 46, -30); c.closePath(); c.fillStyle = k; c.fill(); c.stroke(); dot(c, dx + q * 62, -88 + Math.sin(t * 4 + q) * 6, 10, 10, '#ffc83d', INK, 2.4); }
  blob(c, [[2, -44], [36, -76], [98, -76], [134, -40], [136, 22], [100, 60], [44, 60], [6, 34]], rad(c, 50, -20, 10, 100, '#fff8ea', '#f2d6c0'), INK, 3); for (let i = 0; i < 7; i++) dot(c, 18 + i * 18, 60 + Math.sin(i * 1.05) * 6, 13, 9, i % 2 ? '#fff3da' : '#e8604c', INK, 2);
  const hu = b.hurt || b.gone; for (const X2 of [24, 72]) { if (hu) { c.lineWidth = 4; c.beginPath(); c.moveTo(X2 - 9, -34); c.lineTo(X2 + 9, -16); c.moveTo(X2 + 9, -34); c.lineTo(X2 - 9, -16); c.stroke(); } else { dot(c, X2, -24, 14, 17, '#fff', INK, 2.4); dot(c, X2 - 5, -21, 6, 8, INK); dot(c, X2 - 7, -25, 2, 2.4, '#fff'); c.lineWidth = 5; c.beginPath(); c.moveTo(X2 - 15, X2 < 50 ? -50 : -42); c.lineTo(X2 + 13, X2 < 50 ? -42 : -50); c.stroke(); } }
  dot(c, 92, 8, 11, 7, 'rgba(232,96,76,.5)'); c.lineWidth = 3; c.beginPath(); c.moveTo(10, 26); c.quadraticCurveTo(48, hu ? 22 : 58, 84, 22); if (!hu) { c.quadraticCurveTo(48, 34, 10, 26); c.fillStyle = '#7c1a44'; c.fill(); } c.stroke();
  const r = 19 + (b.open > .6 ? Math.sin(t * 12) * 2.5 : 0); if (b.open > .6) { c.globalAlpha = .35; dot(c, 0, 0, r + 14, r + 14, '#ffe066'); c.globalAlpha = 1; } dot(c, 0, 0, r, r, rad(c, -5, -6, 2, r, '#ff8a8a', '#e8344c'), INK, 3); dot(c, -6, -7, 5, 4, '#fff');
  // les mains protègent le nez
  const op = b.open; for (const q of [-1, 1]) { c.save(); c.translate(-20 + op * 36, q * (13 + op * 66)); c.rotate(q * op * .8); for (let i = 0; i < 3; i++) dot(c, -9, -9 + i * 9, 10, 6.4, '#fff', INK, 2.4); dot(c, 6, 0, 15, 14, '#fff', INK, 2.6); box(c, 17, -11, 11, 22, 4, '#ffc83d', 2.4); c.restore(); }
  c.restore(); if (!b.gone) for (let i = 0; i < 3; i++) heartIcon(c, cx_ - 40 + i * 36, n - 185, 12, i < b.hp ? '#e8344c' : 'rgba(43,24,48,.4)');
}
