/* Règles, physique, caméra et écrans. */
const cv = $('#jeu'), cx = cv.getContext('2d');
const GRAV = .62, JUMP = 13, RUN = 4.2, EPS = .01;
let G = null, screen_ = 'title', clock = 0, save = {};
try { save = JSON.parse(localStorage.getItem('sl-progres')) || {}; } catch {}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ——— écran tactile : les consignes parlent des boutons, pas des touches ——— */
const TOUCH = matchMedia('(pointer: coarse)').matches;
if (TOUCH) {
  const dit = { 'S ou ↓ : actionner': 'Près d’un levier,\ntouchez-le du doigt', 'S ou ↓ maintenu : la tirer': 'Doigt posé dessus : la tirer', 'Pic : Z Q S D\nPouf : les flèches': 'Pic : boutons verts\nPouf : boutons roses',
    '{S} : Pic lance une épine.\nVise la cible en sautant': 'Touchez la cible : Pic lance\nune épine. Visez en sautant', '{B} : Pouf souffle\nsur les moulins': 'Touchez le moulin :\nPouf souffle dessus', '{S} près de Pouf : Pic attrape\nsa ficelle, Pouf pilote le vol.\n{H} maintenu : planer': 'Pic près de Pouf : touchez Pouf\npour vous envoler. ▲ : planer',
    '{S} et {B} ensemble': 'doigt posé sur le cœur', '{S} : Pic entre dans le canon.\n{B} : Pouf souffle la mèche !': 'Touchez le canon : Pic y entre.\nEncore : Pouf souffle la mèche !', '{G} : Pouf': 'Touchez Pouf : il', '{P} : une bulle pour Pic': 'Touchez Pic : Pouf fait une bulle', '{H}': '▲', '↑': '▲' };
  for (const l of LEVELS) for (const h of l.hints) for (const k in dit) h.text = h.text.replace(k, dit[k]);
  for (const k of document.querySelectorAll('kbd')) { const v = { Z: '▲', Q: '◀', D: '▶', '↑': '▲', '←': '◀', '→': '▶' }[k.textContent]; if (v) k.textContent = v; else k.style.visibility = 'hidden'; }
  $('.touches.pic span').textContent = '▲ saute. Touchez les objets.'; $('.touches.pouf span').textContent = '▲ saute (maintenu : plane).';
  $('.centre p').textContent = 'Un cactus qui rêve d’un câlin, un ballon qui a peur des piquants. Un joueur de chaque côté de l’écran !';
  $('#aide').textContent = 'Pic : boutons verts. Pouf : boutons roses. Touchez les objets du doigt pour vous en servir : levier, cible, moulin, canon. Doigt posé sur une caisse : la tirer. Marchez contre une caisse pour la pousser. Montez sur la tête de l’autre pour aller plus haut.';
}
for (const l of LEVELS) for (const h of l.hints) h.text = h.text.replace(/\{S\}/g, 'S').replace(/\{[BGP]\}/g, '↓').replace(/\{H\}/g, '↑');

/* ——— clavier (e.code : mêmes touches physiques en AZERTY et QWERTY) ——— */
const KEYS = { KeyA: ['pic', 'left'], KeyD: ['pic', 'right'], KeyW: ['pic', 'up'], KeyS: ['pic', 'act'], ArrowLeft: ['pouf', 'left'], ArrowRight: ['pouf', 'right'], ArrowUp: ['pouf', 'up'], ArrowDown: ['pouf', 'act'] };
const input = { pic: {}, pouf: {} };
const mine = () => (Net.on ? Net.me : Robot.on ? Robot.human : null); // un seul personnage à soi : à deux téléphones, ou avec le robot
const press = (who, a, v) => { if (Robot.on && !(a === 'tir' && v > 1)) who = Robot.human; if (Net.on) { who = Net.me; if (Net.guest) return Net.press(a, v); } const i = input[who]; if (a === 'tir') { i.tir = v; return; } if (v && !i[a]) { if (a === 'up') i.jumpBuf = 8; if (a === 'act') i.actNow = true; } i[a] = v; };
const clearInput = () => { input.pic = {}; input.pouf = {}; Net.release(); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = KEYS[e.code];
  if (screen_ === 'play') {
    if (k) { e.preventDefault(); press(k[0], k[1], true); return; }
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); show('pause'); }
    if (e.code === 'KeyR') startLevel(G.n); if (e.code === 'KeyE') Robot.swap();
  } else if (e.code === 'Escape' && screen_ === 'pause') show('play');
  else if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) { const b = [...document.querySelectorAll('.ecran .principal')].find(b => b.offsetParent || b.getClientRects().length); if (b && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); b.click(); } }
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) press(k[0], k[1], false); });
addEventListener('blur', () => { clearInput(); if (Net.on) return; if (screen_ === 'play') show('pause'); });

/* ——— chargement d'un niveau ——— */
function makeGame(n) {
  const D = LEVELS[n], th = THEMES[D.theme], g = { n, D, th, W: D.W, grid: D.grid.map(r => r.slice()), t: 0, time: 0, falls: 0, coins: 0, total: 0, pick: [], crates: [], movers: [], plates: [], levers: [], springs: [], cars: [], fans: [], guns: [], darts: [], lamps: [], doors: [], parts: [], melt: new Map(), tog: [0, 0, 0, 0], act: [0, 0, 0, 0], won: 0, shake: 0 };
  const P = (kind, x, y) => ({ kind, player: true, x: x * T + 8, y: y * T + T - 46, w: 24, h: 46, vx: 0, vy: 0, face: 1, run: 0, ground: null, coyote: 0, dead: 0, safe: 0, sx: 1, sp: [x * T + 8, y * T + T - 46] });
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < D.W; x++) {
    const k = g.grid[y][x], X = x * T, Y = y * T; let clear = true, i;
    if (k === '1') g.pic = P('pic', x, y); else if (k === '2') g.pouf = P('pouf', x, y);
    else if (k === 'Z') g.pick.push({ k, sw: 0, x: X + 20, y: Y + 16 });
    else if ('oabN'.includes(k)) { g.pick.push({ k, sw: 0, x: X + 20, y: Y + 20 }); g.total++; }
    else if (k === 'C') g.crates.push({ crate: true, x: X, y: Y, w: 40, h: 40, vy: 0, ground: null, home: [X, Y] });
    else if (k === 'T') g.springs.push({ x: X, y: Y, q: 0 }); else if (k === 'G') g.cars.push({ x: X - 8, y: Y + 13, w: 56, h: 27, vx: -1.5, flat: false });
    else if (k === 'L') g.lamps.push({ x: X, y: Y }); else if (k === 'X' || k === 'Y') g.doors.push({ pic: k === 'X', x: X, y: Y, open: 0 });
    else if ((i = 'pqrt'.indexOf(k)) >= 0) g.plates.push({ x: X, y: Y, ch: i, down: false }); else if ((i = 'jkln'.indexOf(k)) >= 0) g.levers.push({ x: X, y: Y, ch: i, a: 0 });
    else clear = false;
    if (clear) g.grid[y][x] = ' ';
  }
  g.movers = D.movers.map(m => ({ ...m, mover: true, x: m.x * T, y: m.y * T, w: m.w * T, h: m.h * T, x0: m.x * T, y0: m.y * T, dx: m.dx * T, dy: m.dy * T, p: 0, dir: 1, rev: 0 }));
  for (const h of D.heavies) g.plates.push({ x: h.x * T, y: h.y * T, ch: h.ch, heavy: true, down: false });
  g.fans = D.fans.map(f => ({ ch: f.ch, x: f.x * T, y: f.y * T, reach: f.reach * T }));
  g.guns = D.guns.map(d => { g.grid[d.y][d.x] = 'D'; return { ...d, wait: d.phase }; });
  const at = o => ({ ...o, x: o.x * T, y: o.y * T, on: 0, spin: 0 });
  g.targets = D.targets.map(at); g.mills = D.mills.map(at); g.hugs = D.hugs.map(at); g.cannons = D.cannons.map(at); g.ghosts = D.ghosts.map((h, i) => ({ x: h.x * T + 20, y: h.y * T + 20, hx: h.x * T + 20, hy: h.y * T + 20, off: 0, t: i * 40, face: -1 }));
  g.boss = D.boss && { x: D.boss.x * T, hp: 3, nose: 12 * T + 10, open: 0, hurt: 0, shot: 150, n: 0, t: 0 }; g.seesaws = D.seesaws.map(s => ({ x: s.x * T, y: s.y * T, a: 1, to: 1 }));
  g.spines = []; g.perches = []; g.rope = false; g.latch = [0, 0, 0, 0]; g.pl = [g.pic, g.pouf]; g.cam = null; return g;
}
function startLevel(n) {
  if (Net.defer('niveau', n)) return; clearInput(); G = makeGame(n); const sq = G.D.secret; G.static = buildTerrain({ W: G.W, grid: G.grid, secret: sq }, G.th, 1.75);
  if (sq) { // le faux mur, dessiné par-dessus et effacé quand on y entre
    const full = G.grid.map((r, y) => r.map((k, x) => x >= sq.x && x < sq.x + sq.w && y >= sq.y && y < sq.y + sq.h ? '#' : k)); G.veil = { a: 1, cv: buildTerrain({ W: G.W, grid: full }, G.th, 1.75, sq) };
  }
  $('#nom').textContent = G.D.name; Robot.start(); Robot.look(); Net.did('niveau', n); show('play');
}

/* ——— collisions ——— */
const SOLID = '#smvIEKMD', BIG = 300, BUB = 330; // Pouf gonflé, Pic en bulle : durées en images
const tile = (x, y) => x < 0 || x >= G.W ? '#' : y >= ROWS ? ' ' : G.grid[Math.max(0, y)][x];
const hit = (a, b) => a.x < b.x + b.w - EPS && a.x + a.w > b.x + EPS && a.y < b.y + b.h - EPS && a.y + a.h > b.y + EPS;
function others(b) { return [...G.movers.filter(m => m.kind !== 'cloud'), ...G.crates.filter(c => c !== b), ...(b.crate ? G.pl.filter(p => !p.dead && p !== b.pusher) : [])]; }
function tilesHit(b, cb) {
  for (let y = Math.floor((b.y + EPS) / T); y <= Math.floor((b.y + b.h - EPS) / T); y++) for (let x = Math.floor((b.x + EPS) / T); x <= Math.floor((b.x + b.w - EPS) / T); x++) if (SOLID.includes(tile(x, y))) cb(x, y, tile(x, y));
}
function moveX(b, dx, push) {
  if (!dx) return 0; const from = b.x; b.x += dx; let wall = null;
  tilesHit(b, (x, y, k) => { wall = dx > 0 ? Math.min(wall ?? 1e9, x * T - b.w) : Math.max(wall ?? -1e9, x * T + T); touch(b, x, y, k); });
  if (wall !== null) b.x = wall;
  for (const o of others(b)) if (hit(b, o)) {
    if (push && o.crate && b.ground && b.ground !== o) { const d = Math.sign(dx) * Math.min(b.kind === 'pic' ? 2.6 : 1.6, Math.abs(dx)); o.pusher = b; pushCrate(o, d); o.pusher = null; b.pushing = true; }
    if (hit(b, o)) b.x = dx > 0 ? o.x - b.w : o.x + o.w;
  }
  const got = b.x - from; if (got * dx < 0) b.x = from; return b.x - from;
}
function pushCrate(o, d) { const m = moveX(o, d); if (m) carry(o, m, 0); }
function moveY(b, dy) {
  const old = b.y + b.h; b.y += dy; let g = null, top = 1e9, ceil = null;
  tilesHit(b, (x, y, k) => {
    if (dy >= 0) { if (y * T < top) { top = y * T; g = 'tile'; } touch(b, x, y, k); }
    else { ceil = Math.max(ceil ?? -1e9, y * T + T); touch(b, x, y, k); }
  });
  if (dy >= 0) {
    const y = Math.floor((b.y + b.h - EPS) / T); if (y * T >= old - .5) for (let x = Math.floor((b.x + EPS) / T); x <= Math.floor((b.x + b.w - EPS) / T); x++) if (tile(x, y) === '=' && y * T < top) { top = y * T; g = 'tile'; }
    if (b.player) for (const q of [...(G.rope ? [] : G.pl), ...G.cars, ...G.movers.filter(m => m.kind === 'cloud'), ...(b.kind === 'pouf' ? G.perches : [])]) if (q !== b && !q.dead && q.ground !== b && hit(b, q) && old <= q.y + 4 && q.y < top) { top = q.y; g = q; }
  }
  for (const o of others(b)) if (hit(b, o)) { if (dy >= 0) { if (o.y < top) { top = o.y; g = o; } } else ceil = Math.max(ceil ?? -1e9, o.y + o.h); }
  if (g) b.y = top - b.h; else if (ceil !== null) b.y = ceil;
  return { g, ceil: ceil !== null };
}
function carry(o, dx, dy, depth = 0) { // ce qui est posé dessus suit le mouvement
  if (depth > 3) return;
  for (const b of [...G.pl, ...G.crates]) if (b.ground === o && !b.dead) { if (dx && !(o.player && b.crate)) moveX(b, dx); if (dy) moveY(b, dy); carry(b, o.player && b.crate ? 0 : dx, dy, depth + 1); }
}
function touch(b, x, y, k) { if ((k === 'I' && b.kind === 'pic') || (k === 'E' && b.kind === 'pouf')) { const id = x + ',' + y; if (!G.melt.has(id)) { G.melt.set(id, 0); Sound.play('melt'); } } }

/* ——— effets ——— */
function burst(x, y, n, cols, sp = 4, shape = 'dot') { if (Robot.dream || !Net.fx('b', [Math.round(x), Math.round(y), n, cols, sp, shape])) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (.3 + Math.random() * .7); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, r: 2 + Math.random() * 3.5, c: cols[i % cols.length], l: 1, d: .02 + Math.random() * .025, g: .14, shape }); } }
function gain(k, x, y) { G.coins++; Sound.play('coin'); burst(x, y, 9, k === 'b' ? ['#ffd9e5', '#ff6796'] : k === 'a' ? ['#ff6fa3', '#a6dc72'] : ['#fff0a0', '#ffb52e'], 3, k === 'b' ? 'wind' : k === 'a' ? 'flower' : 'star'); }
function kill(p) {
  if (p.dead || G.won) return; if (G.rope) release(); p.big = p.bub = 0; p.dead = 55; if (Robot.dream || !Robot.on || p.kind === Robot.human) G.falls++; G.shake = 7; Sound.play(p.kind === 'pic' ? 'die' : 'pop');
  burst(p.x + 12, Math.min(p.y + 20, ROWS * T - 20), 26, p.kind === 'pic' ? ['#a6dc72', '#5fb04f', '#fffbe0', '#e2814a'] : ['#ff6796', '#ffa3c0', '#ffc83d'], 6, p.kind === 'pic' ? 'flower' : 'wind');
  for (const b of [...G.pl, ...G.crates]) if (b.ground === p) b.ground = null;
}

/* ——— un pas de simulation (1/60 s) ——— */
function step() {
  const g = G; g.t++; if (!g.won) g.time++;
  // dalles et leviers
  for (const p of g.plates) { const z = { x: p.x + 7, y: p.y + 30, w: 26, h: 10 }, was = p.down; p.down = g.pl.some(q => !q.dead && !(p.heavy && q.kind === 'pouf') && hit(q, z)) || g.crates.some(q => hit(q, z)); if (p.down !== was) Sound.play('plate'); }
  for (const o of D_(g).ands) g.act[o[2]] = !!g.latch[o[2]]; for (const h of g.hugs) g.act[h.ch] = !!g.latch[h.ch];
  for (let i = 0; i < 4; i++) g.act[i] = !!g.tog[i] || g.plates.some(p => p.ch === i && p.down) || !!g.latch[i] || [...g.targets, ...g.mills].some(o => o.ch === i && o.on > 0);
  for (const [a, b, o] of D_(g).ands) if (g.act[a] && g.act[b] && !g.latch[o]) { g.latch[o] = 1; Sound.play('check'); }
  for (const o of [...g.targets, ...g.mills]) { if (o.on > 0) o.on--; o.spin += o.on > 0 ? .3 : .01; }
  hugs(g);
  for (const l of g.levers) l.a += ((g.tog[l.ch] ? 1 : 0) - l.a) * .25;
  // portes, ascenseurs, îles
  for (const m of g.movers) {
    const len = Math.hypot(m.dx, m.dy), sp = m.speed / len; let np;
    if (m.kind === 'cloud') { // nuage : avance au souffle de Pouf, revient seul s'il est oublié
      m.v ??= 0; m.q ??= 0; m.idle = g.pl.some(b => b.ground === m) ? 0 : (m.idle || 0) + 1; if (m.idle > 300 && m.q > 0) m.v = -1.6; np = m.q + m.v / len; if (np <= 0 || np >= 1) { np = Math.max(0, Math.min(1, np)); m.v = 0; } m.v *= .98;
    } else if (m.kind === 'train') { // part quand les deux sont à bord, revient à vide
      m.q ??= 0; const on = g.pl.filter(b => b.ground === m).length, there = g.pl.some(b => b.ground !== m && b.x > m.x0 + m.dx); if (on === 2 || (on && there)) m.go = true; m.idle = on || g.pl.some(b => !b.dead && b.x > m.x - 60 && b.x < m.x + m.w + 40 && b.y < m.y + 60 && !b.safe) ? 0 : (m.idle || 0) + 1; if (m.idle > 70) m.go = false; m.v = m.go ? Math.min(1, (m.v || 0) + .02) : m.idle > 70 && m.q > 0 ? -2.4 : 0; np = Math.max(0, Math.min(1, m.q + m.v * sp));
    } else if (m.kind === 'loop') { m.p += .5 * sp; np = .5 - .5 * Math.cos(m.p * Math.PI); }
    else { let want = g.act[m.ch] ? 1 : 0; if (m.rev > 0) { m.rev--; want = 1; } m.q ??= 0; np = m.q + Math.max(-sp, Math.min(sp, want - m.q)); }
    const nx = m.x0 + m.dx * np, ny = m.y0 + m.dy * np, dx = nx - m.x, dy = ny - m.y, ox = m.x, oy = m.y;
    for (const b of [...g.pl, ...g.crates]) if (!b.dead && b.vy >= 0 && Math.abs(b.y + b.h - m.y) < 1.5 && b.x < m.x + m.w && b.x + b.w > m.x) b.ground = m; // même à cheval sur le bord
    m.x = nx; m.y = ny; carry(m, dx, dy);
    for (const b of [...g.pl, ...g.crates]) if (!b.dead && m.kind !== 'cloud' && hit(b, m)) moveX(b, dx);
    if (m.kind !== 'cloud' && [...g.pl, ...g.crates].some(b => !b.dead && b.x < m.x + m.w - .5 && b.x + b.w > m.x + .5 && b.y < m.y + m.h - .5 && b.y + b.h > m.y + .5)) { m.x = ox; m.y = oy; m.rev = 45; if (m.kind === 'loop') m.p -= .5 * sp; } else m.q = np;
  }
  // caisses
  for (const c of g.crates) { c.vy = Math.min(14, c.vy + GRAV); const r = moveY(c, c.vy); if (r.g) { if (c.vy > 5) { g.shake = 4; Sound.play('bump'); } c.vy = 0; } c.ground = r.g; if (c.y > ROWS * T + 80) { [c.x, c.y] = c.home; c.vy = 0; } }
  // personnages
  if (g.rope) stepPair(input.pic, input.pouf); else for (const p of g.pl) { Net.acting = p.kind; stepPlayer(p, g.won ? {} : input[p.kind]); Net.acting = null; if (g.rope) break; }
  stepSpines(); stepGhosts(); if (g.boss) stepBoss(g.boss);
  // autos-tamponneuses : on monte dessus, elles bousculent Pouf, Pic les crève
  for (const f of g.cars) {
    const sq = g.D.secret; if (sq && !f.flat && f.y > sq.y * T - 5 && f.y < (sq.y + sq.h) * T && f.x + f.w > sq.x * T - 4 && f.x < (sq.x + sq.w) * T + 4) f.vx = Math.abs(f.vx) * (f.x + f.w / 2 < (sq.x + sq.w / 2) * T ? -1 : 1); // ne révèle pas le passage
    if (f.flat) continue; f.x += f.vx; const ax = f.vx > 0 ? f.x + f.w : f.x, tx = Math.floor(ax / T), ty = Math.floor((f.y + 14) / T);
    if (SOLID.includes(tile(tx, ty)) || tile(tx, ty + 1) !== '#' || [...g.crates, ...g.movers].some(o => hit(f, o))) { f.x -= f.vx; f.vx *= -1; } else carry(f, f.vx, 0);
    for (const p of g.pl) if (!p.dead && p.ground !== f && hit(p, { x: f.x, y: f.y + 6, w: f.w, h: f.h - 6 })) {
      if (p.kind === 'pic') { f.flat = true; Sound.play('pop'); burst(f.x + 28, f.y + 22, 14, ['#fff', '#ffd34f', '#d43a72'], 4); }
      else if (!p.knock && !p.safe) { const d = p.x + 12 < f.x + f.w / 2 ? -1 : 1; p.knock = 16; p.vx = d * 7.5; p.vy = -7; p.ground = null; p.cut = false; g.shake = 5; Sound.play('bump'); burst(p.x + 12, p.y + 30, 8, ['#ffe066', '#fff'], 4, 'star'); }
    }
  }
  // fléchettes : Pic les encaisse, Pouf éclate
  for (const d of g.guns) if (--d.wait <= 0) { d.wait = d.period; g.darts.push({ x: d.x * T + 20 + d.dir * 22, y: d.y * T + 20, dir: d.dir }); }
  g.darts = g.darts.filter(d => {
    d.x += d.dir * 5; const z = { x: d.x - 8, y: d.y - 3, w: 16, h: 6 };
    for (const p of [g.pic, g.pouf]) if (!p.dead && hit(g.rope && p === g.pic ? { x: p.x, y: p.y + 48, w: 24, h: 46 } : p, z)) { if (p.kind === 'pouf') { if (p.safe) return true; kill(p); } else if (p.bub) popBubble(p); else { Sound.play('plate'); burst(d.x, d.y, 5, ['#fffbe0', '#e8604c'], 3); } return false; }
    if (SOLID.includes(tile(Math.floor(d.x / T), Math.floor(d.y / T))) || [...g.crates, ...g.movers].some(o => hit(z, o))) { burst(d.x, d.y, 4, ['#fff3da', '#e8604c'], 2.5); return false; }
    return d.x > -40 && d.x < g.W * T + 40;
  });
  // blocs qui fondent
  for (const [id, v] of g.melt) {
    const [x, y] = id.split(',').map(Number), k = g.grid[y][x], n = v + .045; g.melt.set(id, n);
    if (v < .3 && n >= .3) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const q = (x + a) + ',' + (y + b); if (g.grid[y + b]?.[x + a] === k && !g.melt.has(q)) g.melt.set(q, 0); }
    if (n >= 1) { g.melt.delete(id); g.grid[y][x] = ' '; burst(x * T + 20, y * T + 20, 9, k === 'I' ? ['#d9f7b0', '#8fd45a'] : ['#fff', '#ffc4d8', '#ff8fb3'], k === 'I' ? 4 : 5); }
  }
  for (const s of g.springs) s.q *= .86;
  for (const p of g.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .97; p.l -= p.d; } g.parts = g.parts.filter(p => p.l > 0);
  g.shake *= .85;
  // arrivée
  for (const d of g.doors) { const p = d.pic ? g.pic : g.pouf, z = { x: d.x + 4, y: d.y - 10, w: 32, h: 48 }; d.in = !p.dead && p.ground && hit(p, z); d.open += ((d.in ? 1 : 0) - d.open) * .15; }
  if (!g.won && g.doors.every(d => d.in)) { g.won = 1; Sound.play('win'); for (const d of g.doors) burst(d.x + 20, d.y, 30, ['#ff5f98', '#ffc83d', '#8fd45a', '#fff'], 7, 'heart'); }
  if (g.won && ++g.won === 85 && !Net.guest) finish();
}
function stepPlayer(p, i) {
  if (p.safe) p.safe--;
  if (p.dead) { if (--p.dead === 0) { [p.x, p.y] = p.sp; p.h = 46; p.gust = p.shot = 0; p.can = null; p.vx = p.vy = 0; p.ground = null; p.safe = 80; burst(p.x + 12, p.y + 24, 12, p.kind === 'pic' ? ['#a6dc72'] : ['#ff8fb3'], 3); } return; }
  if (p.knock) { p.knock--; i = {}; } if (p.cool) p.cool--;
  if (p.can) { // dans le canon : Pouf doit souffler la mèche
    const o = p.can; p.x = o.x + 8; p.y = o.y - 26; p.vx = p.vy = 0; p.ground = null; p.face = Math.sign(o.vx); i.actNow = false; i.tir = 0; if (i.jumpBuf && p.canT-- < 0) { p.can = null; p.y = o.y - 46; } return;
  }
  if (p.shot) { i = {}; }
  const dir = (i.right ? 1 : 0) - (i.left ? 1 : 0); if (dir) p.face = dir;
  if (!p.knock) p.vx += (dir * RUN * (p.big ? .5 : p.bub ? .85 : 1) - p.vx) * (p.ground ? .28 : .18); if (Math.abs(p.vx) < .05) p.vx = 0;
  p.pushing = false; p.moving = !!dir; if (p.gust) { p.gust--; if (!p.ground) p.vx = p.gustDir * (RUN + 3.4); else p.gust = 0; }
  // action maintenue contre une caisse : on la tire
  const grab = i.act && p.ground && crateBy(p), side = grab ? Math.sign(grab.x + 8 - p.x) : 0;
  if (grab) { p.face = side; p.vx = Math.max(-1.9, Math.min(1.9, p.vx)); }
  if (p.shot) p.vx = p.shot; const mx = moveX(p, p.vx, true); if (mx) carry(p, mx, 0); if (p.shot && (Math.abs(mx) < 1 || p.ground)) p.shot = 0;
  if (p.shot && G.t % 2) burst(p.x + 12, p.y + 30, 1, ['#fff', '#ffd76a'], 1.5, 'star');
  if (grab && mx * side < 0) { const m = moveX(grab, mx); if (m) carry(grab, m, 0); p.pushing = true; } if (Math.abs(mx) < Math.abs(p.vx) * .5 && !p.pushing) p.vx = mx;
  p.run += Math.abs(mx) * .085 * (p.pushing ? 1.8 : 1);
  // saut : tampon + temps de grâce + hauteur variable
  if (p.ground) p.coyote = 7; else if (p.coyote) p.coyote--;
  if (i.jumpBuf) { i.jumpBuf--; if (p.coyote) { p.vy = -JUMP; p.coyote = 0; i.jumpBuf = 0; p.ground = null; p.cut = true; p.sx = .8; Sound.play(p.kind === 'pic' ? 'jump' : 'jump2'); burst(p.x + 12, p.y + 46, 5, ['rgba(255,255,255,.7)'], 1.6); } }
  if (p.cut && p.vy < -5 && !i.up) { p.vy = -5; p.cut = false; }
  p.vy = Math.min(14, p.vy + GRAV);
  if (p.big) p.big--; if (p.bub) { p.vy = Math.min(1.4, p.vy); if (--p.bub === 0) popBubble(p); }
  // Pouf plane tant qu'il lui reste du souffle
  if (p.ground) p.air = 1; p.glide = p.kind === 'pouf' && !p.big && !p.ground && i.up && p.vy > 1.3 && p.air > 0;
  // Pic s'accroche au liège, Pouf colle à la gomme : saut maintenu pour grimper
  const side_ = dir > 0 ? p.x + 25 : p.x - 1; p.cling = !p.big && !p.bub && !p.ground && dir && [4, 24, 42].some(k => tile(Math.floor(side_ / T), Math.floor((p.y + k) / T)) === (p.kind === 'pic' ? 'K' : 'M'));
  if (p.cling) { if (p.vy > -2.6) p.vy = i.up ? -2.6 : Math.min(p.vy, .8); p.run += .14; if (G.t % 9 === 0) burst(side_, p.y + 30, 1, [p.kind === 'pic' ? '#ecc08a' : '#ffb3cc'], 2); }
  // les souffleries portent Pouf
  if (p.kind === 'pouf' || p.bub) for (const f of G.fans) if (fanOn(f) && Math.abs(p.x + 12 - f.x - 20) < 30 && p.y + 46 <= f.y + 42 && p.y + 46 > f.y + 40 - f.reach) { p.vy = Math.max(-6.4, p.vy - 1.5); p.air = 1; p.glide = true; if (!dir) p.vx += (f.x + 8 - p.x) * .03; }
  if (p.glide && p.vy > 1.3) { p.vy = 1.3; p.air -= 1 / 50; if (G.t % 6 === 0) G.parts.push({ x: p.x + 12, y: p.y + 46, vx: -p.vx * .3, vy: 1.5, r: 3, c: 'rgba(255,255,255,.7)', l: 1, d: .05, g: 0 }); }
  const oy = p.y, fall = p.vy, was = p.ground, r = moveY(p, p.vy); 
  if (r.g) { if (!was && fall > 5) { p.sx = 1.2; burst(p.x + 12, p.y + 46, 6, ['rgba(255,255,255,.6)'], 2); } p.vy = 0; p.cut = false; } else if (r.ceil) p.vy = 0;
  p.ground = r.g; if (p.y < oy) carry(p, 0, p.y - oy);
  if (r.g && !was && fall > 6) for (const s of G.seesaws) { // bascule : Pic y retombe, Pouf s'envole
    const end = b => Math.abs(b.y + 46 - s.y - 40) > 4 ? 0 : b.x + 12 > s.x - 18 && b.x + 12 < s.x + 48 ? -1 : b.x + 12 > s.x + 72 && b.x + 12 < s.x + 138 ? 1 : 0, o = p === G.pic ? G.pouf : G.pic, e = end(p); if (!e) continue; s.to = e;
    if (!o.dead && o.ground && end(o) === -e) { o.vy = p.kind === 'pic' ? -23 : -9; o.ground = null; o.cut = false; o.coyote = 0; o.air = 1; o.sx = .7; Sound.play('spring'); burst(o.x + 12, o.y + 46, 14, ['#ffc83d', '#fff'], 5, 'star'); }
  }
  p.sx += (1 - p.sx) * .18;
  const mid = p.x + 12, foot = p.y + 46;
  if (p.ground === 'tile') { const k = tile(Math.floor(mid / T), Math.floor((foot + 2) / T)); p.wet = k === 's' || k === 'm'; if (k === 'v' || (k === 's' && p.kind === 'pouf') || (k === 'm' && p.kind === 'pic' && !p.bub)) return kill(p); } else p.wet = false;
  if (p.y > ROWS * T + 60) return kill(p);
  for (const s of G.springs) if (p.vy >= 0 && hit(p, { x: s.x, y: s.y + 8, w: 40, h: 32 }) && foot > s.y + 10) {
    if (p.vy > 1 || p.ground) { p.vy = -20; p.cut = false; p.ground = null; p.coyote = 0; s.q = 1; p.sx = .75; Sound.play('spring'); }
  }
  const big = p.kind === 'pic' && G.pouf.big && !G.pouf.dead ? G.pouf : null; // Pouf gonflé : Pic rebondit dessus
  if (big && (p.ground === big || (p.vy > 1 && hit(p, { x: big.x - 14, y: big.y - 14, w: 52, h: 24 }) && foot < big.y + 14))) { p.vy = -19; p.cut = false; p.ground = null; p.coyote = 0; p.sx = .75; big.sx = 1.3; Sound.play('spring'); burst(mid, foot, 10, ['#ff8fb3', '#fff'], 4); }
  p.lever = G.levers.find(l => hit(p, { x: l.x - 12, y: l.y, w: 64, h: 40 }));
  if (i.actNow) { i.actNow = false; if (p.lever) { G.tog[p.lever.ch] ^= 1; Sound.play('lever'); } else if (!p.nearHug && !grab) power(p, dir); }
  if (i.tir) { const n = i.tir; i.tir = 0; if (n > 1) gum(p, n); else { if (!p.cling) p.face = n; power(p, dir, true); } }
  collect(p);
}
function collect(p) {
  const mid = p.x + 12, foot = p.y + 46;
  for (const l of G.lamps) if (Math.abs(l.x + 20 - mid) < 26 && Math.abs(l.y + 40 - foot) < 50 && !l[p.kind]) { l[p.kind] = true; p.sp = [l.x + 8, l.y - 6]; if (G.n >= 10) { l.pic = l.pouf = true; G.pic.sp = p.sp; G.pouf.sp = p.sp; } // chapitre 2 : une lanterne vaut pour les deux, personne ne reste coincé derrière
      Sound.play('check'); burst(l.x + 20, l.y, 10, p.kind === 'pic' ? ['#a6dc72'] : ['#ff8fb3'], 3); }
  G.pick = G.pick.filter(c => {
    if (c.k === 'N') { if (!hit(p, { x: c.x - 20, y: c.y - 20, w: 40, h: 40 })) return true; if (p.kind === 'pouf') { c.sw = Math.max(-.4, Math.min(.4, p.vx * .08)); return true; } popPinata(c); return false; }
    if ((c.k === 'a' && p.kind !== 'pic') || (c.k === 'b' && p.kind !== 'pouf') || !hit(p, { x: c.x - 18, y: c.y - 18, w: 36, h: 36 })) return true; if (c.k === 'Z') { G.plush = true; Sound.play('win'); burst(c.x, c.y, 40, ['#ffc83d', '#ff8fb3', '#8fd45a', '#fff'], 6, 'heart'); return false; } gain(c.k, c.x, c.y); return false; });
}
const fanOn = f => f.ch < 0 || G.act[f.ch];

/* ——— chapitre 2 : les pouvoirs qu'on se prête ——— */
const D_ = g => g.D, has = t => G.D.tools.includes(t);
function puff(x, y, d) { if (Robot.dream || !Net.fx('w', [Math.round(x), Math.round(y), d])) return; for (let i = 0; i < 12; i++) G.parts.push({ x: x, y: y + Math.random() * 14, vx: d * (5 + Math.random() * 6), vy: (Math.random() - .5) * 2, r: 2 + Math.random() * 3, c: 'rgba(255,255,255,.85)', l: 1, d: .035, g: 0 }); }
/* Les tours de chewing-gum de Pouf. n = 2 : il se gonfle ; n = 3 : il met Pic dans une bulle. */
const canBub = p => has('bulle') && !G.pic.dead && !G.pic.bub && !G.pic.can && !G.rope && Math.hypot(G.pic.x - p.x, G.pic.y - p.y) < 100;
function gum(p, n) {
  if (p.kind !== 'pouf' || p.cool || G.rope) return false;
  if (n === 3 && canBub(p)) { const q = G.pic; q.bub = BUB; p.cool = 20; p.puff = 14; p.face = Math.sign(q.x - p.x) || p.face; Sound.play('blow'); burst(q.x + 12, q.y + 23, 12, ['#ffb3cc', '#fff'], 3); return true; }
  if (n === 2 && p.big) { if (p.big > 12 && p.big < BIG - 15) { p.big = 12; Sound.play('blow'); } return true; } // encore : il se dégonfle
  if (n === 2 && has('gonfle')) { p.big = BIG; p.cool = 20; Sound.play('melt'); burst(p.x + 12, p.y + 20, 10, ['#ff8fb3', '#fff'], 3); return true; }
  return false;
}
function popBubble(p) { p.bub = 0; Sound.play('pop'); burst(p.x + 12, p.y + 23, 16, ['#ffb3cc', '#ff8fb3', '#fff'], 5); }
function power(p, dir, direct) { // direct : l'objet visé a été touché du doigt, on ne prend ni la ficelle ni le canon
  if (p.cool) return;
  if (p.kind === 'pic') {
    const q = G.pouf; if (!direct && has('ficelle') && !q.dead && Math.hypot(q.x - p.x, q.y - p.y) < 85 && !G.cannons.some(o => near(p, o))) return grabRope();
    const o = G.cannons.find(o => near(p, o)); if (!direct && o && p.ground) { p.can = o; p.canT = 0; input.pic.jumpBuf = 0; Sound.play('lever'); return; }
    if (!has('epines')) return; const d = p.cling ? -Math.sign(dir) : p.face; p.cool = 16; Sound.play('jump2'); G.spines.push({ x: p.x + 12 + d * 16, y: p.y + 22, d }); p.vx -= d * .8;
  } else if (!direct && (gum(p, 3) || (!has('souffle') && gum(p, 2)))) { return;
  } else if (has('souffle')) {
    p.cool = 20; p.puff = 14; Sound.play('blow'); const d = p.face, z = { x: d > 0 ? p.x + 20 : p.x - 204, y: p.y - 34, w: 208, h: 96 };
    puff(p.x + 12 + d * 16, p.y + 14, d);
    for (const m of G.mills) if (hit(z, { x: m.x, y: m.y - 14, w: 40, h: 54 })) { if (!(m.on > 0)) Sound.play('lever'); m.on = m.time; }
    for (const m of G.movers) if (m.kind === 'cloud' && hit(z, m)) { m.v = Math.max(-3.2, Math.min(3.2, (m.v || 0) + d * 3)); m.idle = 0; }
    for (const h of G.ghosts) if (!h.off && hit({ ...z, y: p.y - 90, h: 190, x: z.x - 20, w: 248 }, { x: h.x - 18, y: h.y - 20, w: 36, h: 40 })) { h.off = 260; h.vx = d * 7; Sound.play('melt'); burst(h.x, h.y, 16, ['#fff', '#d9d2ff'], 4); }
    for (const o of G.cannons) if (G.pic.can === o && hit(z, { x: o.x - 10, y: o.y - 20, w: 60, h: 60 })) { const q = G.pic; q.can = null; q.y = o.y - 40; q.vy = o.vy; q.shot = o.vx; q.cut = false; o.fire = 14; G.shake = 9; Sound.play('smash'); Sound.play('spring'); burst(o.x + 30, o.y - 6, 24, ['#fff', '#ffc83d', '#e8604c'], 6); return; }
    const q = G.pic; if (!q.dead && !q.can && !G.rope && !q.shot && !q.ground && hit({ ...z, y: p.y - 190, h: 260 }, q)) { q.gust = 24; q.gustDir = d; burst(q.x + 12, q.y + 24, 8, ['#fff'], 3); }
  }
}
const crateBy = p => G.crates.find(o => Math.abs(o.y - 6 - p.y) < 3 && (Math.abs(o.x - p.x - 24) < 5 || Math.abs(o.x + 40 - p.x) < 5));
const near = (p, o) => Math.abs(p.x + 12 - o.x - 20) < 34 && Math.abs(p.y + 46 - o.y - 40) < 12;
function stepGhosts() {
  const p = G.pic, py = p.y + p.h - 24, px = p.x + 12;
  for (const h of G.ghosts) {
    h.t++; if (h.off) { h.off--; h.x += h.vx || 0; h.vx = (h.vx || 0) * .93; if (!h.off) { h.x = h.hx; h.y = h.hy; h.born = 40; } continue; } if (h.born) { h.born--; continue; }
    const see = !p.dead && !p.safe && Math.hypot(px - h.x, py - h.y) < 380, tx = see ? px : h.hx, ty = see ? py : h.hy, d = Math.hypot(tx - h.x, ty - h.y), v = see ? 1.45 : 1; if (d > 2) { h.x += (tx - h.x) / d * v; h.y += (ty - h.y) / d * v; h.face = Math.sign(tx - h.x) || h.face; } h.see = see;
    if (see && d < 30 && !G.won && !p.bub) { kill(p); h.off = 120; h.vx = 0; }
  }
}
/* Monsieur Ressort : Pouf fait tourner un moulin, il baisse sa garde ; Pic lui pique le nez. Trois fois. */
function stepBoss(b) {
  b.t++; if (b.hurt) b.hurt--; const goal = [9 * T, 9 * T, 10 * T + 20, 12 * T + 10][b.hp]; b.nose += (goal - b.nose) * .04;
  if (b.hp <= 0) { b.gone = (b.gone || 0) + 1; if (b.gone < 90 && b.gone % 9 === 0) { burst(b.x + 40 + Math.random() * 170, 360 + Math.random() * 220, 22, ['#ff5f98', '#ffc83d', '#8fd45a', '#8fe3e0', '#fff'], 7, ['star', 'heart', 'flower'][b.gone / 9 % 3]); G.shake = 6; Sound.play('smash'); } if (b.gone === 90) { G.latch[3] = 1; Sound.play('win'); } return; }
  b.open += ((G.act[0] && !b.hurt ? 1 : 0) - b.open) * .12;
  if (--b.shot <= 0 && !G.won) { b.shot = 62 + b.hp * 22; G.darts.push({ x: b.x + 10, y: b.n++ % 3 === 2 ? 12 * T - 24 : 14 * T + 20, dir: -1 }); b.spit = 12; Sound.play('jump2'); } if (b.spit) b.spit--;
  for (const p of G.pl) if (!p.dead && !p.knock && p.x + 24 > b.x + 24 && p.x < b.x + 330) { p.knock = 20; p.vx = -9; p.vy = -8; p.ground = null; p.cut = false; G.shake = 6; Sound.play('bump'); }
}
function hitNose(s, z) {
  const b = G.boss; if (!b || b.hp <= 0 || !hit(z, { x: b.x + 60, y: b.nose - 26, w: 50, h: 52 })) return false;
  if (b.open < .6) { Sound.play('bump'); burst(s.x, s.y, 6, ['#fff', '#cfc4d2'], 3); return true; }
  b.hp--; b.hurt = 80; for (const m of G.mills) m.on = 0; G.shake = 12; Sound.play('smash'); Sound.play('check'); burst(b.x + 70, b.nose, 40, ['#e8344c', '#ffc83d', '#fff'], 8, 'star');
  if (b.hp > 0) G.ghosts.push({ x: b.x + 100, y: 200, hx: b.x - 40 - b.hp * 160, hy: 220, off: 0, t: 0, face: -1, born: 60 }); else { for (const h of G.ghosts) h.off = 1e9; G.darts = []; } return true;
}
function stepSpines() {
  G.spines = G.spines.filter(s => {
    s.x += s.d * 9; const z = { x: s.x - 9, y: s.y - 3, w: 18, h: 6 }; if (hitNose(s, z)) return false;
    for (const t of G.targets) if (hit(z, { x: t.x + 2, y: t.y + 2, w: 36, h: 36 })) { t.on = t.time; Sound.play('check'); burst(t.x + 20, t.y + 20, 12, ['#ffc83d', '#fff', '#d43a4c'], 4, 'star'); return false; }
    const n = G.pick.find(c => c.k === 'N' && hit(z, { x: c.x - 18, y: c.y - 18, w: 36, h: 36 })); if (n) { popPinata(n); G.pick.splice(G.pick.indexOf(n), 1); return false; }
    for (const c of G.cars) if (!c.flat && hit(z, c)) { c.flat = true; Sound.play('pop'); return false; }
    const tx = Math.floor((s.x + s.d * 9) / T), ty = Math.floor(s.y / T), k = tile(tx, ty);
    if (k === 'K') { // plantée dans le liège : une marche pour Pouf
      const face = s.d > 0 ? tx * T : tx * T + T; G.perches.push({ x: s.d > 0 ? face - 34 : face, y: s.y - 3, w: 34, h: 5, d: s.d }); Sound.play('plate'); burst(face, s.y, 5, ['#ecc08a'], 2); if (G.perches.length > 5) { const o = G.perches.shift(); burst(o.x + 17, o.y, 6, ['#fffbe0'], 2); if (G.pouf.ground === o) G.pouf.ground = null; } return false;
    }
    if (SOLID.includes(k) || [...G.crates, ...G.movers].some(o => hit(z, o))) { burst(s.x, s.y, 4, ['#fffbe0'], 2); return false; }
    return s.x > -40 && s.x < G.W * T + 40;
  });
}
function popPinata(c) { Sound.play('smash'); burst(c.x, c.y, 26, ['#ff6b8f', '#ffc83d', '#5cc7b8', '#fff3da', '#a6dc72'], 6, 'brick'); gain('o', c.x, c.y); }
function hugs(g) { // le câlin : tous les deux au même endroit, action ensemble
  for (const p of g.pl) p.nearHug = false;
  for (const h of g.hugs) { if (g.latch[h.ch]) continue; const near = p => !p.dead && Math.abs(p.x + 12 - h.x - 20) < 62 && Math.abs(p.y + p.h - h.y - 40) < 60; for (const p of g.pl) if (near(p)) p.nearHug = true; h.a = near(g.pic); h.b = near(g.pouf);
    if (h.a && h.b && input.pic.act && input.pouf.act) { h.n = (h.n || 0) + 1; if (h.n % 5 === 0) burst(h.x + 20, h.y, 2, ['#ff5f98'], 3, 'heart'); if (h.n > 30) { g.latch[h.ch] = 1; Sound.play('win'); burst(h.x + 20, h.y, 40, ['#ff5f98', '#ffc83d', '#fff'], 7, 'heart'); } } else h.n = 0; }
}
/* La ficelle : Pic s'accroche sous Pouf, ils ne forment plus qu'un corps que Pouf pilote. */
function grabRope() {
  const p = G.pic, q = G.pouf, b = { x: p.x, y: p.y - 48, w: 24, h: 94 }; let bad = false; tilesHit(b, () => { bad = true; }); if (bad || G.movers.some(m => hit(b, m))) return;
  p.y -= 48; p.h = 94; p.ground = null; p.cling = p.pushing = false; p.vy = Math.min(p.vy, 0); G.rope = true; q.ground = null; q.cling = false; Sound.play('check');
}
function release() { const p = G.pic, q = G.pouf; if (!G.rope) return; G.rope = false; p.h = 46; p.y += 48; q.x = p.x; q.y = p.y - 48; q.vy = Math.min(1, p.vy); q.air = 1; p.cool = q.cool = 14; p.ground = q.ground = null; }
function stepPair(ip, iq) {
  const p = G.pic, q = G.pouf; if (G.won) ip = iq = {}; for (const b of [p, q]) if (b.safe) b.safe--;
  if (ip.actNow || ip.jumpBuf) { ip.actNow = false; ip.jumpBuf = 0; return release(); } if (q.cool) q.cool--; if (iq.actNow) { iq.actNow = false; if (!p.nearHug) power(q, 0); } ip.tir = 0; if (iq.tir > 1) iq.tir = 0; if (iq.tir) { p.face = q.face = iq.tir; iq.tir = 0; power(q, 0, true); }
  const dir = Math.sign((iq.right ? 1 : 0) - (iq.left ? 1 : 0) || (p.ground ? (ip.right ? 1 : 0) - (ip.left ? 1 : 0) : 0)); if (dir) p.face = q.face = dir;
  p.vx += (dir * 3.5 - p.vx) * (p.ground ? .25 : .1); if (Math.abs(p.vx) < .05) p.vx = 0; p.moving = !!dir; const mx = moveX(p, p.vx); if (Math.abs(mx) < Math.abs(p.vx) * .5) p.vx = mx; p.run += Math.abs(mx) * .085;
  if (p.ground) p.coyote = 7; else if (p.coyote) p.coyote--;
  if (iq.jumpBuf) { iq.jumpBuf--; if (p.coyote) { p.vy = -10; p.coyote = 0; iq.jumpBuf = 0; p.ground = null; Sound.play('jump2'); } }
  p.vy = Math.min(11, p.vy + GRAV); q.glide = false; if (iq.up && p.vy > 1.5) { p.vy = 1.5; q.glide = true; }
  for (const f of G.fans) if (fanOn(f) && Math.abs(p.x + 12 - f.x - 20) < 32 && p.y + 94 <= f.y + 42 && p.y + 94 > f.y + 40 - f.reach) { p.vy = Math.max(-4, p.vy - 1.3); q.glide = true; if (!dir) p.vx += (f.x + 8 - p.x) * .02; }
  const oy = p.y, r = moveY(p, p.vy); if (r.g || r.ceil) p.vy = 0; p.ground = r.g; q.x = p.x; q.y = p.y; q.vx = p.vx; q.vy = p.vy; q.ground = null; q.air = 1; p.lever = q.lever = null;
  if (r.g === 'tile') { const k = tile(Math.floor((p.x + 12) / T), Math.floor((p.y + 96) / T)); p.wet = k === 's'; if (k === 'm' || k === 'v') return kill(p); } else p.wet = false;
  if (p.y > ROWS * T) { kill(p); return kill(q); }
  collect({ ...p, y: p.y + 48, h: 46 }); collect(q);
}

/* ——— rendu ——— */
let vw = 0, vh = 0, dpr = 1;
function resize() { dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; }
addEventListener('resize', resize); resize();

function render() {
  const g = G, c = cx, asp = vw / vh, H = ROWS * T, LW = g.W * T, t = g.t / 60;
  const duo = !!mine(), live = g.pl.filter(p => !p.dead), L = live.length ? live : g.pl;
  const xs = L.map(p => p.x + 12), ys = L.map(p => p.y + 23), mx_ = (Math.min(...xs) + Math.max(...xs)) / 2, my_ = (Math.min(...ys) + Math.max(...ys)) / 2;
  let mx = mx_, my = my_; const solo = Math.max(700, 480 * asp); // chacun son écran : on suit son personnage, et l'autre tant qu'il est proche
  if (duo) { const p = g[mine()], q = p === g.pic ? g.pouf : g.pic, px = p.x + 12, py = p.y + 23, d = Math.max(Math.abs(q.x - p.x) / solo, Math.abs(q.y - p.y) / (solo / asp)), w = q.dead ? 0 : Math.max(0, Math.min(1, (.8 - d) / .3)) / 2; mx = px + (q.x - p.x) * w; my = py + (q.y - p.y) * w; }
  const want = duo ? Math.min(LW, solo) : Math.min(LW, Math.max(900, 560 * asp, Math.max(...xs) - Math.min(...xs) + 420, (Math.max(...ys) - Math.min(...ys) + 330) * asp, TOUCH ? (Math.max(...ys) - Math.min(...ys) + 170) / Math.max(.15, 1 / asp - 150 / vw) : 0));
  if (!g.cam) g.cam = { x: mx, y: my, w: want }; const k = calm ? 1 : .07; g.cam.x += (mx - g.cam.x) * k; g.cam.y += (my - g.cam.y) * k; g.cam.w += (want - g.cam.w) * k * .7;
  const W = g.cam.w, h = W / asp, z = vw / W, x = Math.max(0, Math.min(LW - W, g.cam.x - W / 2)), pad = TOUCH ? (duo ? 108 : 98) / z : 0, low = H + pad, y_ = h >= low ? low - h : Math.max(0, Math.min(low - h, g.cam.y - h * .6)), y = pad ? Math.max(y_, Math.min(low - h, (duo ? g[mine()].y + 23 : Math.max(...ys)) + 50 + pad - h)) : y_; g.view = { x, y, z }; // place pour les boutons tactiles
  const sh = calm ? 0 : g.shake;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); drawSky(c, vw, vh, g.th, x * z, clock);
  c.setTransform(dpr * z, 0, 0, dpr * z, (-x * z + Math.sin(g.t * 2.1) * sh) * dpr, (-y * z + Math.cos(g.t * 2.7) * sh) * dpr);
  const see = (X, w = 40) => X + w > x - 60 && X < x + W + 60;
  for (const q of g.D.hints) if (see(q.x * T - 150, 300)) drawHint(c, q.x * T, q.y * T, Robot.on && g.n === 0 && q === g.D.hints[0] ? (TOUCH ? 'Touchez le sol ou un objet :\nle robot y va' : 'Cliquez le sol ou un objet :\nle robot y va. E : échanger') : q.text);
  for (const d of g.doors) drawDoor(c, d.x, d.y, d.pic, d.open, t);
  if (g.boss) drawBoss(c, g.boss, t); for (const h of g.hugs) drawHug(c, h, g.latch[h.ch], t); for (const m of g.mills) drawMill(c, m); for (const o of g.targets) drawTarget(c, o);
  for (const l of g.lamps) drawLantern(c, l.x, l.y, l.pic, l.pouf, t);
  for (const m of g.movers) if (see(m.x, m.w)) drawMover(c, m, m.ch >= 0 && g.act[m.ch], t);
  c.drawImage(g.static, 0, -EXTRA * T, LW, (ROWS + EXTRA) * T);
  if (low > H) { c.fillStyle = g.th.dark; c.fillRect(x - 40, H - 1, W + 80, low - H + 40); }
  for (let Y = 0; Y < ROWS; Y++) for (let X = 0; X < g.W; X++) {
    const q = g.grid[Y][X]; if (' #=KM'.includes(q)) continue;
    if (q === 'D') { const d = g.guns.find(d => d.x === X && d.y === Y); drawLauncher(c, d, X * T, Y * T, d.wait); continue; }
    if ('smv'.includes(q)) { let e = X; while (g.grid[Y][e] === q) e++; if (see(X * T, (e - X) * T)) drawPool(c, q, X, e, Y * T, t); X = e - 1; }
    else if (see(X * T)) drawBlock(c, q, X * T, Y * T, t, g.melt.get(X + ',' + Y) || 0);
  }
  for (const p of g.plates) drawPlate(c, p.x, p.y, p.ch, p.down, p.heavy); for (const l of g.levers) drawLever(c, l.x, l.y, l.ch, l.a); for (const s of g.springs) drawSpring(c, s.x, s.y, s.q);
  for (const q of g.seesaws) { q.a += (q.to - q.a) * .3; drawSeesaw(c, q); } for (const q of g.perches) drawSpine(c, q.d > 0 ? q.x + 17 : q.x + 17, q.y + 2, q.d, 34); for (const q of g.spines) drawSpine(c, q.x, q.y, q.d, 22);
  for (const o of g.crates) drawCrate(c, o.x, o.y); for (const f of g.fans) if (see(f.x)) drawFan(c, f, fanOn(f), t); for (const o of g.pick) if (see(o.x)) o.k === 'N' ? drawPinata(c, o.x, o.y, t, o.sw * Math.sin(t * 9)) : drawCoin(c, o.k, o.x, o.y, t);
  for (const o of g.cars) drawCar(c, o, t); for (const d of g.darts) drawDart(c, d.x, d.y, d.dir);
  if (g.rope) { c.strokeStyle = INK; c.lineWidth = 4; for (const [k, w] of [[INK, 4], ['#fff2cf', 2]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(g.pouf.x + 12, g.pouf.y + 32); c.quadraticCurveTo(g.pouf.x + 24, g.pouf.y + 44, g.pic.x + 12 + g.pic.face * 19, g.pic.y + 58); c.stroke(); } }
  for (const p of g.pl) {
    if (p.dead) continue; c.save(); c.translate(p.x + 12, p.y + p.h - (g.rope && p.kind === 'pouf' ? 16 : 0) + (p.wet ? 2 : 0));
    if (p.ground) { c.globalAlpha = .25; dot(c, 0, 0, 14, 3, '#000'); c.globalAlpha = 1; }
    if (p.safe) c.globalAlpha = .55 + .45 * Math.sin(p.safe * .6);
    const swell = p.big ? Math.min(1, p.big / 12, (BIG - p.big) / 10) : 0; if (swell) { c.translate(p.big < 70 ? Math.sin(p.big * 1.4) * 1.2 : 0, 0); c.scale(1 + .6 * swell, 1 + .45 * swell); }
    drawHero(c, p.kind, { t: clock, run: p.run, moving: p.moving, vx: p.vx, vy: g.rope && p.kind === 'pic' ? 6 : p.ground ? 0 : p.vy, ground: !!p.ground && !(g.rope && p.kind === 'pic' && !p.moving), face: p.face, push: p.pushing || p.cling, glide: p.glide || (p.puff > 0 && p.puff--), air: p.air, happy: !!g.won || g.hugs.some(h => h.n > 0), sx: p.sx }); if (p.bub && (p.bub > 80 || p.bub % 14 > 5)) drawBubble(c, clock, p.bub); c.restore();
    if (!TOUCH && p.lever && !g.won) { const Y = p.y - 34 + Math.sin(t * 5) * 2; box(c, p.x - 2, Y, 28, 26, 6, '#fff', 2); c.fillStyle = INK; c.font = '800 17px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.kind === 'pic' ? 'S' : '↓', p.x + 12, Y + 14); }
  }
  if (g.veil) {
    const q = g.D.secret, v = g.veil, X = q.x * T, Y = q.y * T, inn = g.pl.some(p => !p.dead && p.x + 20 > X && p.x + 4 < X + q.w * T && p.y + p.h > Y + 4 && p.y < Y + q.h * T); if (inn && !v.seen) { v.seen = true; Sound.play('check'); }
    v.a += ((inn ? 0 : 1) - v.a) * .14; if (v.a > .01) { c.globalAlpha = v.a; c.drawImage(v.cv, X - T, Y - T, (q.w + 2) * T, (q.h + 2) * T); drawPatch(c, q.side === 'l' ? X + 21 : X + q.w * T - 21, Y + 34); c.globalAlpha = 1; }
  }
  for (const o of g.cannons) { drawCannon(c, o, g.pic.can === o, t); if (o.fire) o.fire--; }
  if (g.D.dark) drawDark(c, g, x, y, W, h, t); for (const o of g.ghosts) drawGhost(c, o, t);
  Robot.draw(c, t); if (TOUCH && screen_ === 'play') { drawSpots(c); }
  for (const p of g.parts) { c.globalAlpha = Math.max(0, p.l); if (p.shape === 'flower') flowerIcon(c, p.x, p.y, p.r * 1.5, p.c); else if (p.shape === 'wind') windIcon(c, p.x, p.y, p.r * 1.5, p.c); else if (p.shape === 'star') starIcon(c, p.x, p.y, p.r * 1.5, p.c); else if (p.shape === 'heart') heartIcon(c, p.x, p.y, p.r * 1.4, p.c); else if (p.shape === 'brick') { c.fillStyle = p.c; c.fillRect(p.x - p.r, p.y - p.r, p.r * 2.4, p.r * 1.8); } else if (p.shape === 'coin') drawCoin(c, 'o', p.x, p.y, t * 4); else dot(c, p.x, p.y, p.r, p.r, p.c); } c.globalAlpha = 1;
  if (duo) { c.setTransform(dpr, 0, 0, dpr, 0, 0); const q = mine() === 'pic' ? g.pouf : g.pic; Net.arrow(c, (q.x + 12 - x) * z, (q.y + 23 - y) * z, clock); }
  const txt = (s, v) => { const e = $(s); if (e.textContent !== v) e.textContent = v; };
  txt('#pieces', g.coins + ' / ' + g.total); txt('#temps', mmss(g.time));
}
const mmss = f => { const s = Math.floor(f / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* Affiche d'accueil : le désert de Pic rencontre la fête foraine de Pouf. */
function renderTitle() {
  const c = cx, W = vw, H = vh, t = clock, gy = H * .76; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = lin(c, 0, 0, 0, gy, '#1f9aa3', '#6fcdbd', '#ffe9b0'); c.fillRect(0, 0, W, H);
  c.globalAlpha = .35; dot(c, W * .5, gy - H * .1, H * .42, H * .42, '#fff6cf'); c.globalAlpha = 1;
  c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { const s = H * (.045 + hash(i, 2) * .03), x = (hash(i, 1) * W + i * W * .2 + t * 5) % (W * 1.3) - W * .15, y = H * (.08 + hash(i, 3) * .24); c.beginPath(); oval(c, x, y, s * 2.4, s * .5); oval(c, x - s * .4, y - s * .4, s, s * .7); oval(c, x + s * .8, y - s * .2, s * .8, s * .5); c.fill(); }
  for (let i = 0; i < 7; i++) { // ballons lâchés au loin
    const p = (t * .02 + hash(i, 5)) % 1, x = W * (.24 + hash(i, 6) * .52) + Math.sin(t * .6 + i) * 10, y = gy - p * gy * 1.1, r = H * (.013 + hash(i, 7) * .01), col = ['#ff7fa8', '#ffc83d', '#8fd45a', '#f58a4b'][i % 4];
    c.strokeStyle = 'rgba(43,24,48,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y + r); c.quadraticCurveTo(x + 5, y + r * 2.4, x, y + r * 3.6); c.stroke(); dot(c, x, y, r, r * 1.18, col); dot(c, x - r * .35, y - r * .4, r * .2, r * .3, 'rgba(255,255,255,.8)');
  }
  const u = Math.min(H * .1, W * .085); c.fillStyle = c.strokeStyle = '#ef9a72'; drawWheel(c, W * .5, gy - u * 3.5, u * 2.9, t, gy); c.fillStyle = '#e27f63'; drawTent(c, W * .5 - u * 3.9, gy - u * .1, u * .9); drawTent(c, W * .5 + u * 3.9, gy - u * .1, u * .9);
  const dune = (b, a, f, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, b - a * Math.sin(x / H * f + s)); c.lineTo(W, H); c.fill(); };
  dune(H * .66, H * .045, 2.6, .4, '#f2a765'); dune(H * .715, H * .03, 3.4, 2.6, '#dd8250');
  c.fillStyle = lin(c, 0, gy, 0, H, '#7a3b3f', '#46233a'); c.fillRect(0, gy, W, H - gy);
  for (let x = 0, i = 0; x < W; x += 26, i++) { c.fillStyle = i % 2 ? '#fff3da' : '#e8604c'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, gy - 4); c.lineTo(x + 26, gy - 4); c.lineTo(x + 26, gy + 8); c.arc(x + 13, gy + 8, 13, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); }
  const s = Math.min(H * .43 / 58, W * .27 / 50);
  for (const [k, x, f] of [['pic', W * .18, 1], ['pouf', W * .82, -1]]) { c.save(); c.translate(x, gy); c.globalAlpha = .25; dot(c, 0, 2, 15 * s, 2.6 * s, '#000'); c.globalAlpha = 1; if (k === 'pouf') c.translate(0, -(1 + Math.sin(t * 1.4)) * 4 * s); c.scale(s, s); drawHero(c, k, { t, run: 0, moving: false, vx: 1, vy: 0, ground: true, face: f, sx: 1 }); c.restore(); }
  for (const [k, x, d] of [['a', .35, 0], ['o', .5, 1], ['b', .65, 2]]) { c.save(); c.translate(W * x, gy - 26 + Math.sin(t * 2 + d) * 4); c.scale(1.5, 1.5); drawCoin(c, k, 0, 0, t + d); c.restore(); }
}

/* ——— écrans ——— */
function show(s) {
  if (['title', 'pause', 'play'].includes(s) && Net.defer('ecran', s)) return;
  screen_ = s; document.body.dataset.ecran = s; clearInput();
  for (const e of document.querySelectorAll('.ecran')) e.hidden = e.id !== s; $('#hud').hidden = !G || s === 'title' || s === 'duo';
  if (s === 'title' || s === 'duo') { drawLevels(); G = null; } if (s === 'play') { document.activeElement?.blur?.(); }
  if (s !== 'duo' && s !== 'perdu') Net.did('ecran', s);
}
const starSvg = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.200l1.4-7L2 9.400l7-.8z" fill="${on ? '#ffc933' : 'rgba(43,24,48,.18)'}" stroke="#2b1830" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const count = s => (s ? 1 + (s.all ? 1 : 0) + (s.safe ? 1 : 0) : 0);
const bearSvg = on => `<svg viewBox="0 0 24 24" class="ours" aria-hidden="true"><g fill="${on ? '#e8a05c' : '#cdbfae'}" stroke="#2b1830" stroke-width="1.8"><circle cx="6" cy="6.500" r="3.600"/><circle cx="18" cy="6.500" r="3.600"/><circle cx="12" cy="13" r="8.500"/></g><g fill="#2b1830"><circle cx="9" cy="11.500" r="1.300"/><circle cx="15" cy="11.500" r="1.300"/><ellipse cx="12" cy="15" rx="2" ry="1.500"/></g></svg>`;
let chap = -1;
function drawLevels() {
  const open = LEVELS.findIndex((_, i) => !save[i]), next = open < 0 ? 0 : open, here = G ? G.n : next; if (chap < 0 || G) chap = CHAPTERS.findIndex(([, a, n]) => here < a + n);
  const [name, first, len] = CHAPTERS[chap]; const own = LEVELS.slice(first, first + len).map((l, q) => l.secret ? !!save[first + q]?.sec : null).filter(v => v !== null);
  $('#chapitre').innerHTML = `${chap + 1}. ${name} <small title="Peluches secrètes">${bearSvg(own.some(Boolean))}${own.filter(Boolean).length}/${own.length}</small>`; $('#avant').disabled = chap === 0; $('#apres').disabled = chap === CHAPTERS.length - 1;
  $('#niveaux').style.setProperty('--n', len > 6 ? len / 2 : len);
  $('#niveaux').innerHTML = LEVELS.slice(first, first + len).map((l, q) => { const i = first + q, n = count(save[i]), ok = q === 0 || i <= next || save[i - 1] || save[i]; return `<button data-n="${i}" ${ok ? '' : 'disabled'} aria-label="Niveau ${i + 1}, ${l.name}${ok ? `, ${n} étoile${n > 1 ? 's' : ''}` : ', verrouillé'}" title="${l.name}"><b>${i + 1}</b><span>${[0, 1, 2].map(k => starSvg(k < n)).join('')}</span></button>`; }).join('');
  $('#jouer').textContent = Object.keys(save).length ? 'Continuer' : 'Jouer'; $('#jouer').dataset.n = next;
}
function finish() {
  const g = G, all = g.coins === g.total, safe = g.falls === 0, old = save[g.n] || {};
  save[g.n] = { all: all || !!old.all, safe: safe || !!old.safe, best: Math.min(old.best || 1e9, g.time), sec: !!(g.plush || old.sec) }; try { localStorage.setItem('sl-progres', JSON.stringify(save)); } catch {}
  const last = g.n === LEVELS.length - 1; $('#bravo').textContent = last ? 'La fête est sauvée, câlin général !' : 'Niveau réussi !';
  $('#bilan').innerHTML = [[1, 'Arrivés ensemble en ' + mmss(g.time)], [all, `Tickets, fleurs et moulins : ${g.coins} sur ${g.total}`], [safe, g.falls ? `${g.falls} chute${g.falls > 1 ? 's' : ''} (zéro pour l’étoile)` : 'Aucune chute']].map(([k, s]) => `<li>${starSvg(k)}${s}</li>`).join('') + (g.D.secret ? `<li>${bearSvg(save[g.n].sec)}${g.plush ? 'Peluche secrète trouvée !' : save[g.n].sec ? 'Peluche secrète déjà trouvée' : 'Une peluche se cache encore ici…'}</li>` : '');
  $('#suivant').textContent = last ? 'Retour à l’accueil' : 'Niveau suivant'; show('win');
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; Sound.start();
  if (b.dataset.mode) return Robot.set(b.dataset.mode === 'robot');
  if (b.dataset.duo) return Net.action(b.dataset.duo);
  if (b.dataset.n !== undefined) startLevel(+b.dataset.n);
  else switch (b.dataset.do) {
    case 'pause': show('pause'); break; case 'reprendre': show('play'); break; case 'echange': Robot.swap(); break; case 'refaire': startLevel(G.n); break; case 'accueil': show('title'); break;
    case 'suivant': G.n < LEVELS.length - 1 ? startLevel(G.n + 1) : show('title'); break;
    case 'avant': chap--; drawLevels(); break; case 'apres': chap++; drawLevels(); break;
    case 'son': Sound.toggle(); labels(); break;
    case 'plein': (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {}); break;
  }
});
function labels() { for (const b of document.querySelectorAll('[data-do=son]')) { b.setAttribute('aria-pressed', Sound.on); b.setAttribute('aria-label', Sound.on ? 'Couper le son' : 'Remettre le son'); b.classList.toggle('off', !Sound.on); } }
/* écrans tactiles : le pouce peut glisser de ◀ à ▶ sans se lever */
for (const b of document.querySelectorAll('#tactile [data-t]')) {
  const [w, a] = b.dataset.t.split(' '), box_ = b.parentNode, held = new Map();
  const mark = (x, v) => { press(w, x, v); box_.querySelector(`[data-t$=${x}]`).classList.toggle('on', v); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); held.set(e.pointerId, a); mark(a, true); });
  if (a === 'left' || a === 'right') b.addEventListener('pointermove', e => {
    const was = held.get(e.pointerId); if (!was) return; const m = box_.querySelector('[data-t$=right]').getBoundingClientRect().left, now = e.clientX < m - 4 ? 'left' : e.clientX > m + 4 ? 'right' : was;
    if (now !== was) { mark(was, false); mark(now, true); held.set(e.pointerId, now); }
  });
  for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, e => { const x = held.get(e.pointerId); if (x) { held.delete(e.pointerId); mark(x, false); } });
}
/* On touche directement les objets. spot : ce que p peut actionner là où il est, et où (même ordre de priorité que dans le moteur) */
function spot(p) {
  if (p.dead || G.won || p.can) return null; const pic = p.kind === 'pic', q = pic ? G.pouf : G.pic;
  const h = p.nearHug && G.hugs.find(h => !G.latch[h.ch] && Math.abs(p.x + 12 - h.x - 20) < 62), heart = h && { x: h.x + 20, y: h.y + 4, r: 62, hold: true, hug: true };
  if (G.rope) return heart || (pic ? { x: p.x + 12, y: p.y + 40, r: 60, quiet: true } : null);
  if (p.lever) return { x: p.lever.x + 20, y: p.lever.y + 22 }; if (heart) return heart;
  const k = p.ground && crateBy(p); if (k) return { x: k.x + 20, y: k.y + 20, hold: true }; if (!pic) return null;
  if (has('ficelle') && !q.dead && Math.hypot(q.x - p.x, q.y - p.y) < 85 && !G.cannons.some(o => near(p, o))) return { x: q.x + 12, y: q.y + 20 };
  const o = p.ground && G.cannons.find(o => near(p, o)); return o ? { x: o.x + 20, y: o.y + 10 } : null;
}
function touchWorld(x, y) { // rend les personnages qui agissent : [qui, action, valeur]
  const R = Math.max(42, 34 / G.view.z), far = o => Math.hypot(x - o.x, y - o.y), me = mine() ? [G[mine()]] : G.pl, on = [];
  if (!G.pouf.dead && !G.won && (me.includes(G.pouf) || Robot.on)) { // chewing-gum : toucher Pic pour la bulle, toucher Pouf pour le gonfler
    const a = far({ x: G.pic.x + 12, y: G.pic.y + 23 }), b = far({ x: G.pouf.x + 12, y: G.pouf.y + 23 });
    if (canBub(G.pouf) && a < R && (a <= b || !has('gonfle'))) return [['pouf', 'tir', 3]]; if (has('gonfle') && b < R) return [['pouf', 'tir', 2]];
  }
  const s = me.map(p => [p, spot(p)]).filter(([, o]) => o && far(o) < Math.max(R, o.r || 0)).sort((a, b) => far(a[1]) - far(b[1]));
  if (s.length) return s.filter(([, o], i) => !i || (o.hug && s[0][1].hug)).map(([p]) => [p.kind, 'act', true]);
  if (Robot.on && Robot.order(x, y, has('epines') || has('souffle') ? 1 : 2)) return [['', '', 0]];
  for (const m of G.mills) on.push({ x: m.x + 20, y: m.y + 14 }); for (const h of G.ghosts) if (!h.off) on.push(h); for (const m of G.movers) if (m.kind === 'cloud') on.push({ x: Math.max(m.x, Math.min(m.x + m.w, x)), y: m.y + 14 });
  if (G.pic.can) on.push({ x: G.pic.can.x + 20, y: G.pic.can.y + 10 }); else if (!G.pic.ground && !G.rope) on.push({ x: G.pic.x + 12, y: G.pic.y + 24 });
  const air = on.some(o => far(o) < R), can = { pic: has('epines') && !G.rope && !G.pic.can, pouf: has('souffle') }, who = mine() ? mine() : can.pouf && (air || !can.pic) ? 'pouf' : 'pic';
  if (!can[who] || G[who].dead || G.won) return []; return [[who, 'tir', x < G[who].x + 12 ? -1 : 1]];
}
if (TOUCH) {
  const held = new Map();
  cv.addEventListener('pointerdown', e => {
    if (screen_ !== 'play' || !G?.view) return; e.preventDefault(); const v = G.view, x = v.x + e.clientX / v.z, y = v.y + e.clientY / v.z, l = touchWorld(x, y);
    G.tap = { x, y, t: clock, ok: !!l.length }; for (const [w, a, n] of l) if (w) press(w, a, n); const h = l.filter(o => o[1] === 'act'); if (h.length) { cv.setPointerCapture(e.pointerId); held.set(e.pointerId, h); }
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { for (const [w, a] of held.get(e.pointerId) || []) press(w, a, false); held.delete(e.pointerId); });
}
if (!TOUCH) cv.addEventListener('pointerdown', e => { if (screen_ === 'play' && G?.view && Robot.on) { const v = G.view; Robot.order(v.x + e.clientX / v.z, v.y + e.clientY / v.z, 2); } }); // à la souris : on dirige le robot
/* Un anneau doré entoure ce qu'on peut toucher maintenant ; une onde répond au doigt. */
function drawSpots(c) {
  const ring = o => { const r = 29 + Math.sin(clock * 5) * 2.5; for (const [w, col] of [[7, INK], [3.6, '#ffc83d']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(o.x, o.y, r, 0, Math.PI * 2); c.stroke(); } };
  for (const p of mine() ? [G[mine()]] : G.pl) {
    const s = spot(p); if (s) { if (!s.quiet) ring(s); continue; } if (p.dead || G.won) continue;
    if (p.kind === 'pouf' && canBub(p)) ring({ x: G.pic.x + 12, y: G.pic.y + 23 }); if (p.kind === 'pouf' && has('gonfle') && !p.big && p.ground && Math.abs(G.pic.x - p.x) < 200) ring({ x: p.x + 12, y: p.y + 20 });
    if (p.kind === 'pouf' && has('souffle')) { if (G.pic.can) ring({ x: G.pic.can.x + 20, y: G.pic.can.y + 10 }); for (const m of G.mills) if (!(m.on > 0) && Math.abs(m.x + 8 - p.x) < 190 && m.y + 40 > p.y - 34 && m.y - 14 < p.y + 62) ring({ x: m.x + 20, y: m.y + 14 }); }
    if (p.kind === 'pic' && has('epines') && !G.rope) for (const o of G.targets) if (!(o.on > 0) && Math.abs(o.x - p.x) < 420 && Math.abs(o.y - p.y) < 130) ring({ x: o.x + 20, y: o.y + 20 });
  }
  const q = G.tap, a = q ? (clock - q.t) / .35 : 1; if (a < 1) { c.globalAlpha = 1 - a; c.strokeStyle = q.ok ? '#ffc83d' : '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(q.x, q.y, 10 + a * 34, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
}

/* iPhone ignore l'interdiction de zoomer dans la page : on bloque nous-mêmes le pincement, le double appui et la loupe.
   Les boutons et la saisie du code gardent leur toucher normal, et un panneau trop haut peut encore défiler. */
for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(n, e => { if (n.startsWith('gesture') || !e.target.closest?.('input')) e.preventDefault(); }, { passive: false });
document.addEventListener('touchstart', e => {
  const o = e.target, v = o.closest('.voile'); if (o.closest('input') || (o.closest('button, a, label') && !o.closest('#tactile'))) return;
  if (v && v.scrollHeight > v.clientHeight + 1 && e.touches.length < 2) return; document.activeElement?.blur?.(); if (e.cancelable) e.preventDefault();
}, { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });

let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (window.__test) return;
  if (!calm || screen_ === 'play') clock += dt;
  if (screen_ === 'play') { acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 6 && screen_ === 'play') { Robot.tick(); Net.tick(); acc -= 1 / 60; } if (n > 6) acc = 0; }
  if (G) { Net.shift(1); render(); Net.shift(-1); } else renderTitle();
}
labels(); Robot.look(); show('title'); Net.link(); requestAnimationFrame(frame);
/* Si la page est mise à jour pendant une partie, on reprend au même niveau. */
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ n: G ? G.n : -1 })); hot?.ready?.(d => { if (d && d.n >= 0) { startLevel(d.n); show('pause'); } });
