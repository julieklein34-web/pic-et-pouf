/* Le robot : il joue l'autre personnage quand on est seul.
   Pour trouver son chemin, il imagine la suite : il copie le monde, y essaie des gestes (marcher, sauter, planer, grimper)
   avec les vraies règles du jeu, et garde la meilleure suite de gestes. Tout se passe dans l'appareil, par petites tranches. */
const Robot = (() => {
  let dream = false; // vrai pendant qu'il imagine : ni son, ni confettis
  const play0 = Sound.play; Sound.play = n => { if (!dream) play0(n); };
  const LINKS = o => ({ ...o });

  /* ——— le monde imaginé ——— */
  function ghostWorld(g, me) {
    const crates = g.crates.map(LINKS), movers = g.movers.map(LINKS), cars = g.cars.map(LINKS), pl = [LINKS(g.pic), LINKS(g.pouf)], perches = g.perches.map(LINKS);
    const swap = b => { let i; if ((i = g.crates.indexOf(b.ground)) >= 0) b.ground = crates[i]; else if ((i = g.movers.indexOf(b.ground)) >= 0) b.ground = movers[i]; else if (b.ground === g.pic) b.ground = pl[0]; else if (b.ground === g.pouf) b.ground = pl[1]; else if ((i = g.perches.indexOf(b.ground)) >= 0) b.ground = perches[i]; else if ((i = g.cars.indexOf(b.ground)) >= 0) b.ground = cars[i]; else if (b.ground && b.ground !== 'tile') b.ground = null; };
    for (const b of [...pl, ...crates]) { swap(b); b.lever = null; }
    return { ...g, crates, movers, pl, perches, pic: pl[0], pouf: pl[1], plates: g.plates.map(LINKS), targets: g.targets.map(LINKS), mills: g.mills.map(LINKS), hugs: [], cars, guns: g.guns.map(LINKS), darts: g.darts.map(LINKS), ghosts: [], boss: null, spines: [], parts: [], pick: [], lamps: [], seesaws: g.seesaws.map(LINKS), springs: g.springs.map(LINKS), doors: [{ pic: true, x: -999, y: -999, open: 0 }], levers: g.levers, melt: new Map(g.melt), grid: g.soft === false ? g.grid : g.grid.map(r => r.slice()), tog: [...g.tog], aim: false, latch: Object.assign([], g.latch), act: Object.assign([], g.act), falls: 0, won: 0, me };
  }
  function imagine(w, f) { const G0 = G, a = input.pic, b = input.pouf; G = w; input.pic = {}; input.pouf = {}; dream = true; try { return f(input[w.me]); } finally { dream = false; G = G0; input.pic = a; input.pouf = b; } }

  /* ——— les gestes : suites de [durée, direction, saut tenu] ; durée 0 = jusqu'à l'atterrissage ——— */
  const MOVES = [[[9, 1, 0]], [[9, -1, 0]], [[0, 1, 1]], [[0, -1, 1]], [[7, 1, 1], [0, 1, 0]], [[7, -1, 1], [0, -1, 0]], [[14, 1, 1], [0, 0, 0]], [[14, -1, 1], [0, 0, 0]], [[14, 0, 1], [0, 1, 1]], [[14, 0, 1], [0, -1, 1]], [[26, 1, 1], [0, 0, 1]], [[26, -1, 1], [0, 0, 1]]];
  // vers la tête de l'autre (H), puis, s'il est gonflé, rebond et départ d'un côté (B : tout de suite, W : une fois en l'air)
  const HEAD = [[[0, 'H0', 1]]], BOUNCE = [[[0, 'B1', 1]], [[0, 'B-1', 1]], [[0, 'W1', 1]], [[0, 'W-1', 1]]];
  // F : se placer dans la colonne d'air la plus proche, monter un moment, puis sortir d'un côté
  const FANS = [60, 95, 130, 170].flatMap(t => [[[t, 'F', 0], [0, 1, 1]], [[t, 'F', 0], [0, -1, 1]]]), REST = [[24, 0, 0]], BRAKE = [[8, 0, 0]];
  function put(i, dir, up, first) { i.left = dir < 0; i.right = dir > 0; if (up && first) i.jumpBuf = 8; i.up = !!up; }
  // essaie un geste depuis un monde ; rend le nouveau monde et les commandes image par image, ou null si c'est mortel
  const airs = (g, p) => g.fans.filter(f => (f.ch < 0 || g.act[f.ch]) && Math.abs(f.x + 8 - p.x) < 210 && p.y + 46 <= f.y + 42 && p.y + 46 > f.y - f.reach).sort((a, b) => Math.abs(a.x + 8 - p.x) - Math.abs(b.x + 8 - p.x));
  function attempt(from, move, watch) {
    const w = ghostWorld(from, from.me), keys = []; let ok = true;
    imagine(w, i => {
      const p = w[w.me], q = w[w.me === 'pic' ? 'pouf' : 'pic']; let left = false, n = 0, boing = 0;
      for (const [t, want, up] of move) for (let k = 0; t ? k < t : k < 330; k++) {
        let dir = want; if (want === 'F') { const f = airs(w, p)[0]; const d = f ? f.x + 8 - p.x : 0; dir = Math.abs(d) > 9 ? Math.sign(d) : 0; } else if (typeof want === 'string') { if (p.vy < -15) boing = boing || 1; if (boing) boing++; const d = q.x - p.x; dir = boing > (want[0] === 'W' ? 24 : 1) ? +want.slice(1) : Math.abs(d) > 5 ? Math.sign(d) : 0; }
        put(i, dir, up, !n); keys.push(dir + 1 + (up ? 4 : 0) + (up && !n ? 8 : 0)); step(); w.won = 0; n++;
        if (w.falls || p.dead) { ok = false; return; } if (watch?.(p)) { w.aim = true; return; } if (!p.ground) left = true; else if (left && k > 1) { if (!t) return; if (n > 12) return; }
        if (!t && !left && k > 14) return;
      }
      if (!p.ground) for (let k = 0; k < 330 && !p.ground; k++) { const dir = +move.at(-1)[1] || 0; put(i, dir, 0); keys.push(dir + 1); step(); w.won = 0; if (w.falls || p.dead) { ok = false; return; } if (watch?.(p)) { w.aim = true; return; } } // tombé en marchant
    });
    return ok && (w.aim || w[w.me].ground) ? { w, keys } : null;
  }

  function later(g, me, n) { const w = ghostWorld(g, me); if (n) imagine(w, i => { i.up = me === 'pouf' && !w[me].ground; for (let k = 0; k < n; k++) { step(); w.won = 0; } }); w.falls = 0; return w; }

  // les montées possibles : souffleries, liège pour Pic, gomme pour Pouf. Un but en hauteur se rejoint par l'une d'elles
  function climbs(g, me) {
    const L = []; for (const f of g.fans) if (fanOn(f) && (me === 'pouf' || g.pic.bub)) L.push([f.x + 20, f.y + 70 - f.reach]);
    for (const s of g.springs) L.push([s.x + 20, s.y - 270]); const k = me === 'pic' ? 'K' : 'M'; for (let x = 0; x < g.W; x++) for (let y = 1; y < ROWS; y++) if (g.grid[y][x] === k && g.grid[y - 1][x] !== k) L.push([x * T + (SOLID.includes(tile(x - 1, y)) ? 60 : -20), y * T]); return L;
  }
  function route(g, me, goal) {
    const up = goal.y === undefined ? [] : climbs(g, me); if (!up.length) return goal.far;
    return p => { const X = p.x + 12, Y = p.y + 46, d = goal.far(p); if (Y - goal.y < 175) return d; let b = d + (Y - goal.y - 175) * 3; for (const [x, y] of up) if (y < Y - 60) b = Math.min(b, Math.abs(X - x) + (Y - y) * .5 + Math.hypot(x - goal.x, Math.max(0, y - goal.y) * 3) + 20); return b; };
  }

  /* ——— recherche du meilleur chemin (A*), étalée sur plusieurs images ——— */
  function* search(g, me, goal, limit = 420, ahead = 0) {
    const root = { w: later(g, me, ahead), cost: 0, keys: null, up: null }, seen = new Map(), open = [root], loops = g.movers.some(m => m.kind === 'loop'), far = route(g, me, goal);
    const h = n => { const p = n.w[me]; return far(p) / 3.6; }, key = n => { const p = n.w[me]; return Math.round(p.x / 13) + ',' + Math.round(p.y / 10) + ',' + Math.sign(Math.round(p.vx / 2.5)) + (p.bub ? 'b' : '') + (loops ? ',' + n.w.movers.filter(m => m.kind === 'loop').map(m => Math.round((m.p % 2) * 5)) : ''); };
    root.f = root.h = h(root); seen.set(key(root), 0); let best = root, count = 0, since = 0; const stall = goal.loose ? 70 : 200;
    while (open.length && count++ < limit) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i; const n = open.splice(bi, 1)[0], p = n.w[me];
      if (n.h < best.h - .01 || (n.h === best.h && n.cost < best.cost)) { best = n; since = count; } if (count - since > stall) break; if (goal.watch ? n.w.aim : goal.ok(p, n.w)) { best = n; best.done = true; break; }
      const fan = (me === 'pouf' || p.bub) && airs(n.w, p).length, list = [...MOVES]; if (Math.abs(p.vx) > 1) list.push(BRAKE); if (fan) list.push(...FANS); if (loops || p.ground?.mover) list.push(REST); const o = n.w[me === 'pic' ? 'pouf' : 'pic']; if (p.ground && !o.dead && Math.abs(o.x - p.x) < 170 && Math.abs(o.y - p.y) < 60) { list.push(...HEAD); if (o.big && me === 'pic') list.push(...BOUNCE); }
      for (const m of list) { const r = attempt(n.w, m, goal.watch); yield; if (!r) continue; const q = { w: r.w, keys: r.keys, up: n, cost: n.cost + r.keys.length + (m.length === 1 && m[0][0] === 9 ? 0 : 5) }, k = key(q); if ((seen.get(k) ?? 1e9) <= q.cost) continue; seen.set(k, q.cost); q.h = h(q); q.f = q.cost + q.h * 1.4; open.push(q); }
    }
    const path = []; for (let n = best; n.up; n = n.up) path.unshift({ keys: n.keys, x: n.w[me].x, y: n.w[me].y }); return { path, done: !!best.done, far: best.h * 3.6, from: root.h * 3.6, x0: root.w[me].x, y0: root.w[me].y, count };
  }

  /* ——— que faire ? ——— */
  const foot = b => b.y + 46, mid = b => b.x + 12, near_ = (p, x, y, w = 16, h = 12) => Math.abs(mid(p) - x) < w && Math.abs(foot(p) - y) < h;
  const place = (id, x, y, w, extra) => ({ id, x, y, far: p => Math.max(0, Math.hypot(mid(p) - x, (foot(p) - y) * 1.3) - (w || 16) * .7), ok: p => near_(p, x, y, w || 16, 14), ...extra });
  const clear = (x0, x1, y) => { const Y = Math.floor(y / T); for (let x = Math.floor(Math.min(x0, x1) / T); x <= Math.floor(Math.max(x0, x1) / T); x++) if (SOLID.includes(tile(x, Y))) return false; return !G.movers.some(m => m.kind !== 'cloud' && y > m.y && y < m.y + m.h && m.x + m.w > Math.min(x0, x1) && m.x < Math.max(x0, x1)); };
  const aligned = (p, x, y, h = 15) => Math.abs(p.y + 22 - y) < h && Math.abs(x - mid(p)) < 460 && Math.abs(x - mid(p)) > 26 && clear(mid(p), x + (x > mid(p) ? -24 : 24), y);
  const aimAt = (id, x, y, extra) => ({ id, x, y, far: p => Math.max(0, Math.abs(mid(p) - x) - 200) + Math.max(0, p.y - 110 - y), ok: () => false, watch: p => aligned(p, x, y), aim: true, ...extra });
  // y a-t-il un sol sûr pour b sous l'abscisse x ?
  const floor = (b, x) => { for (let y = Math.floor((b.y + 30) / T), X = Math.floor(x / T); y < ROWS; y++) { const k = tile(X, y); if ('#=KIEMs'.includes(k)) return k !== 's' || b.kind === 'pic'; if (k === 'v' || k === 'm') return false; } return false; };
  const blowable = (p, x, y) => Math.abs(x - mid(p)) < 165 && y + 26 > p.y - 30 && y - 28 < p.y + 58;
  // à quoi sert encore le circuit ch ? rend le premier mécanisme que quelqu'un n'a pas encore franchi
  function wants(g, ch) {
    if (g.boss && ch === 0) return g.boss.hp > 0 && !g.boss.hurt ? { boss: true, x: g.boss.x } : null;
    for (const m of g.movers) if (m.ch === ch) { if (m.kind === 'gate' && g.pl.some(b => b.x < m.x + 30)) return m; if (m.kind === 'lift' && g.pl.some(b => foot(b) > m.y0 + m.dy + 30 && b.x < m.x0 + m.w + 200)) return m; }
    for (const f of g.fans) if (f.ch === ch && g.pl.some(b => foot(b) > f.y + 60 - f.reach && b.x < f.x + 60)) return f;
    for (const [a, b, o] of g.D.ands) if ((a === ch || b === ch) && !g.latch[o]) return wants(g, o); return null;
  }

  // un ascenseur ne sert que si l'autre est dessus : on attend qu'il monte
  const ready = (g, ch, q) => { const w = wants(g, ch); return w && !(w.kind === 'lift' && q.ground !== w && foot(q) > w.y0 + w.dy + 30); };

  class Mind {
    constructor(me, lead) { this.me = me; this.other = me === 'pic' ? 'pouf' : 'pic'; this.lead = lead; this.failed = new Map(); this.tries = {}; this.drop(); this.lost = 0; this.away = 0; this.order = null; this.pause = 0; this.ahead = 14; this.say = ''; }
    drop() { this.plan = null; this.hunt = null; }
    /* les buts, du plus au moins pressé */
    goals() {
      const g = G, p = g[this.me], q = g[this.other], pic = this.me === 'pic', L = [], add = o => { const f = this.failed.get(o.id); if (!f || f.t < g.t || (f.t0 < g.t - 90 && q.ground && Math.hypot(q.x - f.x, q.y - f.y) > 70)) L.push(o); };
      if (this.order?.stay && !this.lead && (Math.hypot(q.x - p.x, q.y - p.y) > 420 || g.doors.some(d => d.in && d.pic !== pic))) this.order = null; // on l'a laissé loin : il revient
      if (this.order) return [this.order];
      const door = d => d.pic === pic, mine = g.doors.find(door), his = g.doors.find(d => !door(d)), end = place('porte', mine.x + 20, mine.y + 40, 14, { stay: true });
      if (q.can && !pic) add({ id: 'meche', x: q.can.x, y: q.can.y, far: b => Math.max(0, Math.hypot(b.x - q.can.x, foot(b) - q.can.y - 40) - 110), ok: b => b.ground && blowable(b, q.can.x + 20, q.can.y + 10), blow: q.can });
      if (this.rode?.kind === 'train' || this.rode?.kind === 'cloud') { const m = this.rode; if (m.kind === 'train' && q.ground === m && !p.ground?.mover) add({ id: 'train', far: b => Math.abs(b.x - m.x - 60), ok: b => b.ground?.kind === 'train' }); }
      if (!pic && q.ground?.kind === 'cloud' && has('souffle')) { const m = q.ground; if ((m.q || 0) < .97) add({ id: 'nuage', far: b => Math.abs(b.x - m.x + 90), ok: b => b.ground && b.x < m.x - 20 && b.x > m.x - 170, stay: true, blow: m }); }
      for (const h of g.hugs) if (!g.latch[h.ch] && (this.lead || Math.abs(mid(q) - h.x) < 330) && Math.abs(foot(p) - h.y - 40) < 300) add(place('calin' + h.x, h.x + (pic ? 0 : 40), h.y + 40, 30, { hug: true, stay: true }));
      if (his.in) add(end);
      const soft = pic ? 'I' : 'E', cx = Math.floor(mid(q) / T), cy = Math.floor((q.y + 24) / T); let wall = null; // un mur que moi seul peux ouvrir, près de l'autre
      if (g.soft) for (let x = Math.max(0, cx - 5); x < Math.min(g.W, cx + 7); x++) for (let y = Math.max(0, cy - 3); y < Math.min(ROWS, cy + 4); y++) if (g.grid[y][x] === soft && !g.melt.has(x + ',' + y)) { const d = Math.abs(x - cx) + Math.abs(y - cy); if (!wall || d < wall.d) wall = { x, y, d }; }
      if (wall) { const X = wall.x * T + 20, Y = wall.y * T + 20; add({ id: 'mur' + wall.x + ',' + wall.y, x: X, y: Y + 26, far: b => Math.max(0, Math.hypot(mid(b) - X, b.y + 23 - Y) - 30), ok: b => b.ground && Math.abs(mid(b) - X) < 42 && Math.abs(b.y + 23 - Y) < 44, stay: true, touch: X }); }
      const jobs = []; const job = (o, x, y) => { if (this.lead || Math.abs(x - q.x) < 1100) { o.d = Math.hypot(x - p.x, (y - p.y) * 1.5); jobs.push(o); } };
      for (const l of g.levers) {
        const w = wants(g, l.ch); if (!w) continue; const at = place('levier' + l.x, l.x + 20, l.y + 40, 34, { lever: l });
        if (w.kind === 'lift') {
          const top = w.y0 + w.dy, low = b => foot(b) > top + 30, on = q.ground === w; if (!low(p) && !low(q) && !on) continue;
          if (low(p) && (!low(q) || (this.lead && Math.abs(q.x - l.x) < 60)) && !(on && !this.lead)) { if (Math.abs(p.x - w.x) < 700) job({ id: 'monter' + w.x0, far: b => Math.hypot(mid(b) - w.x - w.w / 2, foot(b) - w.y), ok: (b, W) => { const n = W.movers[g.movers.indexOf(w)]; return b.ground === n && mid(b) > n.x + 10 && mid(b) < n.x + n.w - 10; }, stay: true }, w.x0, w.y); if (low(q)) continue; }
          if (!low(q) && !on) continue; if (g.tog[l.ch] && on) continue; if (q.x > w.x0 + w.w + 200 || q.x < w.x0 - 700) continue; at.stay = true;
          at.when = () => (g.tog[l.ch] ? foot(q) > top + 60 && q.ground !== w && Math.abs(q.x - w.x0) < 260 && p.ground !== w : q.ground === w && Math.abs(mid(q) - w.x - w.w / 2) < w.w / 2 - 4); job(at, l.x, l.y);
        } else if (!g.tog[l.ch]) job(at, l.x, l.y);
      }
      for (const s of g.plates) {
        if ((s.heavy && !pic) || (this.lead && this.stuck2)) continue; const w = wants(g, s.ch), z = { x: s.x + 7, y: s.y + 30, w: 26, h: 10 }; if (!w) continue; if (w.reach && !g.levers.some(l => !g.tog[l.ch] && wants(g, l.ch)) && !g.mills.some(m => !(m.on > 0) && wants(g, m.ch))) continue;
        if (w.kind === 'gate' && s.x < w.x && g.plates.some(o => o !== s && o.ch === s.ch && o.x > w.x && hit(q, { x: o.x + 7, y: o.y + 30, w: 26, h: 10 }))) continue; if (g.crates.some(c => hit(c, z)) || (hit(q, z) && !q.dead) || g.tog[s.ch] || g.latch[s.ch]) continue;
        if (w.kind === 'gate' && q.x > w.x + 30) { const twin = g.plates.some(o => o !== s && o.ch === s.ch && o.x > w.x); if (!twin || p.x > w.x) continue; if (g.act[s.ch] && !hit(p, z)) continue; if (!hit(p, z)) continue; if (this.held > 150) continue; this.held = (this.held || 0) + 1; } else this.held = 0;
        const far = w.kind === 'gate' && s.x > w.x && s.y + 40 > w.y0 && s.y < w.y0 + w.h, open = g.plates.some(o => o !== s && o.ch === s.ch && hit(q, { x: o.x + 7, y: o.y + 30, w: 26, h: 10 })); if (far && !open && p.x < w.x) continue; job(place('dalle' + s.x, s.x + 20, s.y + 40, 15, { stay: true, hold: true }), s.x, s.y);
      }
      if (!pic && has('souffle')) for (const m of g.mills) if (wants(g, m.ch) && (!(m.on > 12) || (m.time < 1e6 && wants(g, m.ch).kind === 'lift' && p.ground && blowable(p, m.x + 20, m.y + 14)))) job({ id: 'moulin' + m.x, x: m.x + 20, y: m.y, far: b => Math.max(0, Math.hypot(b.x - m.x, foot(b) - m.y - 40) - 120), ok: b => b.ground && blowable(b, m.x + 20, m.y + 14) && Math.abs(b.x - m.x) > 20, blow: m, stay: m.time < 1e6 }, m.x, m.y);
      if (pic && has('epines')) { for (const o of g.targets) if (!(o.on > 12) && wants(g, o.ch)) job(aimAt('cible' + o.x, o.x + 20, o.y + 20), o.x, o.y); if (g.boss && g.boss.hp > 0 && g.boss.open > .5) job(aimAt('nez', g.boss.x + 60, g.boss.nose), p.x, p.y); }
      jobs.sort((a, b) => a.d - b.d); jobs.forEach(add);
      if (g.doors.includes(mine) && (this.lead || his.in || (Math.abs(q.x - his.x) < 130 && Math.abs(q.y - his.y) < 90))) add(end);
      for (const s of g.seesaws) { const e = b => !b.ground || Math.abs(foot(b) - s.y - 40) > 60 ? 0 : mid(b) > s.x - 40 && mid(b) < s.x + 48 ? -1 : mid(b) > s.x + 72 && mid(b) < s.x + 170 ? 1 : 0, k = e(q); if (this.lead && this.stuck && g.pl.every(b => foot(b) > s.y)) add(place('bascule' + s.x, s.x - 2, s.y + 40, 20, { stay: true, hop: pic })); if (k && !this.lead && foot(p) > s.y - 60) add(place('bascule' + s.x + k, s.x + 60 - k * 62, s.y + 40, 20, { stay: true, hop: pic })); }
      if (pic && !q.dead) for (const o of g.cannons) if (Math.abs(q.x - o.x) < (this.lead ? 1e4 : 200) && Math.abs(q.y - o.y) < 130 && p.x < o.x + 130 && ((this.lead ? this.stuck : this.idle > 50) || this.toCan === o)) { this.toCan = o; add(place('canon' + o.x, o.x + 20, o.y + 40, 24, { enter: true })); }
      if (this.lead) { add({ id: 'devant', far: b => Math.max(0, mine.x - b.x), ok: () => false, loose: true }); return L; }
      const s = this.seen || q, k = tile(Math.floor((s.x + 12) / T), Math.floor((s.y + 50) / T)), bad = k === (pic ? 'm' : 's');
      add({ id: 'suivre', x: s.x, y: s.y, far: b => Math.max(0, Math.hypot(b.x - s.x, (b.y - s.y) * 1.6) - 70), ok: b => b.ground && b.ground !== q && Math.abs(b.x - s.x) < (bad ? 210 : 92) && Math.abs(b.x - s.x) > 26 && Math.abs(b.y - s.y) < 50, loose: true, follow: true }); return L;
    }
    /* gestes réflexes : aider tout de suite, sans quitter son chemin */
    reflex(i) {
      const g = G, p = g[this.me], q = g[this.other], blow = d => { if (!p.cool) i.tir = d; }; if (i.tir) return;
      if (this.me === 'pouf') {
        const dx = mid(q) - mid(p), qd = Math.sign(q.vx);
        if (has('souffle')) {
          if (q.can && blowable(p, q.can.x + 20, q.can.y + 10)) return blow(Math.sign(q.can.x + 8 - p.x) || 1);
          for (const h of g.ghosts) if (!h.off && !h.born && Math.hypot(h.x - mid(q), h.y - q.y - 22) < 190 && Math.abs(h.x - mid(p)) < 190 && Math.abs(h.y - p.y) < 100) return blow(Math.sign(h.x - mid(p)) || 1);
          for (const m of g.mills) if (!(m.on > 12) && blowable(p, m.x + 20, m.y + 14) && ready(g, m.ch, q)) return blow(Math.sign(m.x + 8 - p.x) || 1);
          const c = q.ground?.kind === 'cloud' && q.ground; if (c && (c.v || 0) < 1.6 && c.q < .97 && c.x > p.x - 20 && c.x - p.x < 180 && Math.abs(c.y - p.y) < 70) return blow(1);
          if (!q.ground && !q.dead && !q.gust && !q.shot && qd && Math.abs(q.vx) > 3 && q.vy > -3 && dx * qd > 0 && Math.abs(dx) < 190 && q.y > p.y - 180 && q.y < p.y + 60 && !floor(q, mid(q)) && !floor(q, mid(q) + qd * 40)) return blow(qd);
        }
        if (canBub(p) && !p.cool) { const fan = g.fans.some(f => fanOn(f) && Math.abs(mid(q) - f.x - 20) < 26 && foot(q) > f.y), pit = q.ground && qd && ['m', 'v'].includes(tile(Math.floor((mid(q) + qd * 34) / T), Math.floor((foot(q) + 4) / T))); if (fan || pit) i.tir = 3; }
        if (has('gonfle') && !p.big && p.ground && !q.ground && q.vy > 0 && Math.abs(dx) < 46 && foot(q) < p.y && foot(q) > p.y - 150) i.tir = 2; else if (p.big && p.big < BIG - 60 && !this.order && q.ground && (Math.abs(dx) > 170 || q.y < p.y - 120)) i.tir = 2;
      } else if (has('epines') && !g.rope && !p.can) {
        const aim = [...g.targets.filter(o => !(o.on > 12) && wants(g, o.ch)).map(o => [o.x + 20, o.y + 20, 15])]; if (g.boss?.hp > 0 && g.boss.open > .62) aim.push([g.boss.x + 84, g.boss.nose, 22]); if (this.order?.aim) aim.push([this.order.x, this.order.y, 13]);
        for (const [x, y, h] of aim) if (aligned(p, x, y, h) && !p.cool) { i.tir = Math.sign(x - mid(p)); if (this.order?.aim && this.order.x === x) this.done(); return; }
      }
    }
    done() { this.order = null; this.drop(); }
    tick() {
      if (this.t0 === undefined || G.t % 20 === 0) G.soft = G.grid.some(r => r.includes('I') || r.includes('E')); const g = G, p = g[this.me], q = g[this.other], i = input[this.me]; i.left = i.right = i.up = i.act = false; if (this.t0 !== g.t - 1) this.pause = 0; this.t0 = g.t;
      if (q.ground && !q.dead) { this.seen = { x: q.x, y: q.y }; this.rode = q.ground.mover ? q.ground : null; }
      if (g.rope) { this.drop(); return; }
      if (p.can) { this.toCan = null; this.idle = 0; if (Math.abs(q.x - p.x) > 520) i.jumpBuf = 8; } if (p.dead || g.won || p.knock || p.shot || p.can) { this.drop(); if (p.dead && !this.ghost) { this.ghost = true; this.lost = Math.min(2, this.lost + 1); } return; } this.ghost = false;
      this.idle = Math.abs(q.vx) < .2 && q.ground ? (this.idle || 0) + 1 : 0;
      if (!p.ground && p.vy < -14) { if (!this.up) { this.up = true; this.failed.clear(); if (this.order?.stay) this.done(); } } else this.up = false; // la bascule l'a lancé : à lui de se poser utilement
      if (p.bub ? !this.bub : this.bub) { this.bub = !!p.bub; if (this.plan?.goal.loose) this.drop(); this.failed.clear(); } if (q.big ? !this.qbig : this.qbig) { this.qbig = !!q.big; this.failed.clear(); }
      if (!this.lead && !this.order && !g.rope && Math.hypot(q.x - p.x, q.y - p.y) > 330 && !(this.plan && !this.plan.goal.loose) && !(p.ground && this.at)) { if (++this.away > 420) { this.away = 300; this.join(); return; } } else if (this.away > 0) this.away -= 2;
      this.reflex(i); if (i.tir > 1) this.drop();
      const act = g.act.map(Boolean).join(); if (act !== this.acts) { this.acts = act; this.failed.clear(); this.tries = {}; }
      // en route : on rejoue les gestes imaginés, et on vérifie qu'on est bien où l'on croyait être
      if (this.plan) { this.follow(i); if (this.plan) return; }
      this.sky = p.ground ? 0 : (this.sky || 0) + 1; if (!p.ground) { i.up = this.me === 'pouf'; if (!this.hunt?.air) this.hunt = null; if (!this.hunt && p.vy > -14 && this.sky < 24) return; }
      const dart = this.me === 'pouf' && p.ground && g.darts.find(d => d.y > p.y - 4 && d.y < p.y + 50 && (mid(p) - d.x) * d.dir > 0 && Math.abs(mid(p) - d.x) < 95); if (dart) { const r = attempt(ghostWorld(g, this.me), [[16, 0, 1], [0, 0, 0]]); if (r) { this.plan = { keys: r.keys, k: 0, marks: [], goal: { loose: true } }; this.follow(i); return; } }
      if (this.hunt) return this.think(i);
      if (this.pause > 0) { this.pause--; return; }
      if (p.ground?.kind === 'train' && (q.ground === p.ground || (!q.ground && Math.abs(q.x - p.x) < 260))) { // à bord : on reste, sauf si un obstacle arrive
        if (g.t % 4) return; const w = later(g, this.me, 34), me = w[this.me]; if (!me.dead && !w.falls && me.ground && Math.abs(me.x - w.movers[g.movers.indexOf(p.ground)].x - (p.x - p.ground.x)) < 3) return;
        let best = null, gap = 1e9; for (const m of MOVES) { const r = attempt(ghostWorld(g, this.me), m), b = r?.w[this.me]; if (b?.ground?.kind !== 'train') continue; const n = later(r.w, this.me, 40)[this.me]; if (n.dead || Math.abs(n.x - b.x - (n.ground?.x ?? 1e5) + b.ground.x) > 3) continue; const d = Math.abs(b.x + 12 - b.ground.x - b.ground.w / 2); if (d < gap) { gap = d; best = r; } }
        if (best) { this.plan = { keys: best.keys, marks: [], k: 0, goal: { loose: true } }; this.follow(i); } return;
      }
      this.pick(i);
    }
    follow(i) {
      const P = this.plan, p = G[this.me]; if (P.k >= P.keys.length) { this.plan = null; return; }
      const m = P.marks.find(m => m.at === P.k); if (m && Math.hypot(p.x - m.x, p.y - m.y) > 5) { this.plan = null; this.pause = 2; return; }
      if (m && p.ground && P.goal.follow && this.seen && Math.hypot(this.seen.x - P.goal.x, this.seen.y - P.goal.y) > 130) { this.plan = null; return; } if (m && p.ground && this.order && P.goal !== this.order) { this.plan = null; return; }
      const c = P.keys[P.k++]; i.left = (c & 3) === 0; i.right = (c & 3) === 2; i.up = !!(c & 4); if (c & 8) i.jumpBuf = 8;
    }
    pick(i) {
      const g = G, p = g[this.me], q = g[this.other];
      for (const o of this.goals()) {
        if (!o.watch && o.ok(p, g)) { this.lost = 0; this.at = !o.loose; this.arrive(o, i); if (o.stay || o.follow || o === this.order) return; continue; }
        this.at = false; this.say = o.id; const air = !p.ground, moving = air || g.guns.length || g.movers.some(m => m.kind === 'loop' || (m.kind === 'train' && m.v) || Math.abs((g.act[m.ch] ? 1 : 0) - (m.q ?? 0)) > .01) || p.ground?.mover; this.hunt = { goal: o, air, ahead: moving ? (air ? 10 : this.ahead) : 0, born: g.t, x: p.x, y: p.y }; this.hunt.it = search(g, this.me, o, o.loose ? 150 : 420, this.hunt.ahead); return this.think(i);
      }
    }
    think(i) {
      const h = this.hunt, g = G, p = g[this.me]; const t = performance.now(); let r = h.res; if (!r) { let s; do s = h.it.next(); while (!s.done && performance.now() - t < api.budget); if (s.done) r = h.res = s.value; }
      if (h.ahead) { const age = g.t - h.born; if (age < h.ahead) return; if (!r || age > h.ahead) { if (r) { this.hunt = null; this.ahead = Math.min(80, this.ahead * 2); } else if (age > 400) this.hunt = null; else h.late = true; return; } } else if (!r) { if (Math.hypot(p.x - h.x, p.y - h.y) > 3) this.hunt = null; return; }
      this.hunt = null; const o = h.goal; if (this.ahead > 20) this.ahead -= 2; if (Math.hypot(p.x - r.x0, p.y - r.y0) > 4) { this.pause = 4; return; }
      const better = r.from - r.far; if (!r.done && !(o.loose && better > 36)) { this.fail(o); return; }
      const keys = [], marks = []; for (const e of r.path) { keys.push(...e.keys); marks.push({ at: keys.length, x: e.x, y: e.y }); } if (r.done || better > 90) this.lost = 0; this.plan = { keys, marks, k: 0, goal: o }; if (!keys.length) { this.plan = null; this.fail(o); return; } this.follow(i);
    }
    fail(o) {
      const p = G[this.me]; if (o === this.order) { if (++o.miss > 2) { this.order = null; this.note = 90; Sound.play('bump'); } else this.pause = 30; return; }
      const n = this.tries[o.id] = (this.tries[o.id] || 0) + 1; const q = G[this.other]; this.failed.set(o.id, { t0: G.t, t: G.t + (o.loose ? 40 : 200 * Math.min(6, n)), x: q.x, y: q.y }); if (!o.follow) return; this.lost++; if (this.lost >= 3) this.join();
    }
    // coincé loin derrière : il revient en ballon près de l'autre
    join() {
      const g = G, p = g[this.me], q = g[this.other], s = this.seen; if (!s || q.dead || !q.ground || q.ground === p || g.rope || q.ground.kind === 'train') return; if (Math.hypot(p.x - q.x, p.y - q.y) < 150) { this.lost = 0; return; }
      const k = tile(Math.floor((q.x + 12) / T), Math.floor((q.y + 50) / T)); if (q.ground === 'tile' ? '#=KIEM'.indexOf(k) < 0 : !q.ground.mover) return;
      this.lost = 0; this.ghost = true; this.drop(); this.failed.clear(); p.sp = [q.x, q.y - 2]; p.dead = 34; p.big = p.bub = 0; for (const b of [...g.pl, ...g.crates]) if (b.ground === p) b.ground = null; Sound.play('jump2'); burst(p.x + 12, p.y + 20, 14, ['#fff', '#ffc83d'], 4, 'star');
    }
    arrive(o, i) {
      const g = G, p = g[this.me]; if (o.lever) { if (p.lever === o.lever && !p.cool && (!o.when || o.when())) { i.actNow = true; this.pause = 25; if (o === this.order) this.done(); } }
      if (o.blow && !p.cool && (o === this.order || !(o.blow.on > 12)) && (o.blow.ch === undefined || o.blow.ch < 0 || o === this.order || ready(g, o.blow.ch, g[this.other]))) { i.tir = Math.sign((o.blow.x + (o.blow.w || 40) / 2) - mid(p)) || 1; if (o === this.order) this.done(); }
      if (o.touch) { i.right = o.touch > mid(p); i.left = !i.right; }
      if (o.hug) { i.act = p.nearHug; } if (o.enter && p.ground) { i.actNow = true; this.done(); } if (o.hop && !this.pause) { this.pause = 50; const r = attempt(ghostWorld(g, this.me), [[0, 0, 1]]); if (r) { this.plan = { keys: r.keys, marks: [], k: 0, goal: o }; this.follow(i); } }
    }
  }

  /* ——— le mode « avec le robot » ——— */
  let mode = false, human = 'pic', mind = null; try { mode = localStorage.getItem('sl-robot') === '1'; } catch {}
  const other = k => (k === 'pic' ? 'pouf' : 'pic');
  const api = {
    search, Mind, budget: 5, get dream() { return dream; }, get on() { return mode && !Net.on; }, get human() { return human; }, get bot() { return other(human); }, get mind() { return mind; },
    set(v) { mode = v; try { localStorage.setItem('sl-robot', v ? '1' : '0'); } catch {} api.look(); },
    look() { const on = api.on; document.body.toggleAttribute('data-robot', on); if (on) document.body.dataset.moi = human; else if (!Net.on) delete document.body.dataset.moi; for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', (b.dataset.mode === 'robot') === mode); },
    start() { mind = api.on ? new Mind(other(human)) : null; },
    swap() { if (!api.on || !G || G.won) return; human = other(human); clearInput(); mind = new Mind(other(human)); mind.pause = 40; api.look(); Sound.play('check'); const p = G[human]; burst(p.x + 12, p.y + 20, 16, ['#ffc83d', '#fff'], 4, 'star'); },
    tick() { if (!api.on || !mind) return; if (G.rope) { const h = input[human], b = input.pouf; if (human === 'pic') { b.left = h.left; b.right = h.right; b.up = h.up; if (h.jumpBuf) { b.jumpBuf = h.jumpBuf; h.jumpBuf = 0; } if (h.act) b.act = true; else b.act = false; } else input.pic.act = !!h.act; mind.drop(); return; } mind.tick(); if (mind.note) mind.note--; },
    /* on touche un objet ou le sol : le robot y va et s'en sert */
    order(x, y, any) {
      const g = G, b = g?.[other(human)]; if (!mind || !b || b.dead || g.won) return false; const pic = b.kind === 'pic', at = (X, Y, r = 46) => Math.hypot(x - X, y - Y) < r, give = o => { o.miss = 0; mind.failed.clear(); mind.order = o; mind.plan = b.ground ? null : mind.plan; mind.hunt = null; mind.pause = 0; Sound.play('plate'); return true; };
      if (at(b.x + 12, b.y + 23, 40)) { if (g.D.tools.includes('ficelle') && Math.hypot(g.pic.x - g.pouf.x, g.pic.y - g.pouf.y) < 85) { input.pic.actNow = true; return true; } if (mind.order) { mind.done(); Sound.play('plate'); return true; } return give(place('attendre', b.x + 12, foot(b), 24, { stay: true })); }
      for (const l of g.levers) if (at(l.x + 20, l.y + 20)) return give(place('o-levier', l.x + 20, l.y + 40, 34, { lever: l }));
      for (const s of g.plates) if (at(s.x + 20, s.y + 32)) return give(place('o-dalle', s.x + 20, s.y + 40, 15, { stay: true }));
      if (pic) { if (has('epines')) { for (const o of g.targets) if (at(o.x + 20, o.y + 20)) return give(aimAt('o-cible', o.x + 20, o.y + 20)); if (tile(Math.floor(x / T), Math.floor(y / T)) === 'K') return give({ ...aimAt('o-liege', x, y), watch: p => aligned(p, x, y, 13) }); } for (const o of g.cannons) if (at(o.x + 20, o.y + 14, 56)) return give(place('o-canon', o.x + 20, o.y + 40, 26, { enter: true })); }
      else if (has('souffle')) for (const m of g.mills) if (at(m.x + 20, m.y + 14)) return give({ id: 'o-moulin', x: m.x + 20, y: m.y + 40, far: p => Math.max(0, Math.hypot(p.x - m.x, foot(p) - m.y - 40) - 120), ok: p => p.ground && blowable(p, m.x + 20, m.y + 14) && Math.abs(p.x - m.x) > 20, blow: m });
      for (const s of g.seesaws) if (Math.abs(y - s.y - 20) < 44 && x > s.x - 20 && x < s.x + 140) { const k = x < s.x + 60 ? -1 : 1; return give(place('o-bascule', s.x + 60 + k * 62, s.y + 40, 20, { stay: true, hop: pic })); }
      const m = g.movers.find(m => m.kind !== 'gate' && x > m.x - 8 && x < m.x + m.w + 8 && y > m.y - 30 && y < m.y + m.h + 14); if (m) return give({ id: 'o-plateau', get x() { return m.x + m.w / 2; }, get y() { return m.y; }, far: p => Math.hypot(mid(p) - m.x - m.w / 2, foot(p) - m.y), ok: (p, w) => { const n = w.movers[g.movers.indexOf(m)]; return p.ground === n && mid(p) > n.x + 8 && mid(p) < n.x + n.w - 8; }, stay: true });
      if (!any) return false; const X = Math.floor(x / T); let Y = Math.floor(y / T); const solid = v => SOLID.includes(tile(X, v)) || tile(X, v) === '='; if (!solid(Y)) { if (any !== 2) return false; while (Y < ROWS && !solid(Y)) Y++; if (Y >= ROWS) return false; } while (Y > 0 && solid(Y - 1)) Y--; return give(place('o-place', x, Y * T, 18, { stay: true }));
    },
    /* une petite antenne sur le robot, et un drapeau là où on l'envoie */
    draw(c, t) {
      if (!api.on || !mind) return; const p = G[other(human)], o = mind.order; if (o && o.id !== 'attendre') { const X = o.x, Y = o.y - (o.aim ? 0 : 8); c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(X, Y, 17 + Math.sin(t * 6) * 3, 0, 7); c.stroke(); c.strokeStyle = '#8fe3e0'; c.lineWidth = 3.6; c.stroke(); }
      if (p.dead) return; const y = p.y - (p.big ? 40 : p.kind === 'pic' ? 24 : 16) + Math.sin(t * 4) * 1.5, x = p.x + 12, txt = mind.note ? '?' : o ? (o.id === 'attendre' || !mind.plan ? 'II' : '!') : ''; box(c, x - 13, y - 15, 26, 18, 6, mind.note ? '#ffc83d' : '#8fe3e0', 2.2); c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y - 15); c.lineTo(x, y - 21); c.stroke(); dot(c, x, y - 23, 3, 3, '#ff6796');
      if (txt) { c.fillStyle = INK; c.font = '800 14px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y - 5); } else { const b = Math.sin(t * 1.7) > .97 ? .6 : 2.6; dot(c, x - 5, y - 7, 2.2, b, INK); dot(c, x + 5, y - 7, 2.2, b, INK); c.lineWidth = 1.6; c.beginPath(); c.arc(x, y - 4, 3, .3, 2.8); c.stroke(); }
    }
  };
  return api;
})();
