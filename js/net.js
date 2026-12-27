/* Deux téléphones, un seul monde.
   L'hôte (celui qui crée la partie) fait tourner le jeu et envoie ce qui a changé, 30 fois par seconde.
   L'invité envoie ses touches. Pour répondre sans attendre, il simule aussi le jeu chez lui : à chaque nouvelle
   reçue, il repart de l'état de l'hôte et rejoue ses dernières touches que l'hôte n'avait pas encore vues. */
const Net = (() => {
  const VERSION = 2, PREFIX = 'pic-et-pouf-', ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', NOW = ['jump', 'jump2', 'blow'];
  const LISTS = ['pl', 'crates', 'movers', 'plates', 'levers', 'springs', 'cars', 'lamps', 'doors', 'guns', 'targets', 'mills', 'hugs', 'cannons', 'ghosts', 'seesaws', 'spines', 'perches', 'darts', 'pick', 'boss', 'inp'];
  const NUMS = ['t', 'time', 'falls', 'coins', 'total', 'won', 'shake'], LOCAL = new Set(['spin', 'sw']);
  let peer = null, conn = null, role = null, code = '', linked = false, me = 'pic', token = Math.random().toString(36).slice(2), owner = null, heard = 0, retry = 0, tries = 0, session = 0;
  let applying = false, inStep = false, live = false, events = [];
  // hôte
  let sent = null, ticks = 0, ack = 0, ackAt = 0;
  // invité
  let mirror = null, seq = 0, hist = [], held = {}, edge = {}, acked = 0, lastBits = -1, drift = new Map();
  const net = { acting: null };
  const mate = () => me === 'pic' ? 'pouf' : 'pic', isObj = v => v && typeof v === 'object';
  const tirOf = (e, i) => { const n = e & 4 ? -1 : e & 8 ? 1 : e & 16 ? 2 : e & 32 ? 3 : 0; if (n) i.tir = n; };
  const send = m => { if (conn && conn.open) try { conn.send(JSON.stringify(m)); } catch {} };
  const lists = g => ({ ...g, boss: g.boss ? [g.boss] : [], inp: [input.pic, input.pouf] });

  /* ——— l'état du monde, à plat : « movers.3.x » → 412.5 ——— */
  function flatten(g) {
    const o = {}, L = lists(g), ids = new Map(); for (const n of ['pl', 'crates', 'movers', 'cars', 'perches', 'levers', 'cannons']) g[n].forEach((e, i) => ids.set(e, '@' + n + ':' + i));
    for (const n of LISTS) { o[n + '.#'] = L[n].length; L[n].forEach((e, i) => { for (const k in e) { let v = e[k]; if (LOCAL.has(k) || v === undefined) continue; if (typeof v === 'number') v = v === Infinity ? 1e9 : Math.round(v * 1000) / 1000; else if (Array.isArray(v)) v = v.slice(); else if (isObj(v)) v = ids.get(v) || null; o[n + '.' + i + '.' + k] = v; } }); }
    for (const k of NUMS) o['g.' + k] = Math.round(g[k] * 100) / 100; o['g.rope'] = !!g.rope; o['g.plush'] = !!g.plush;
    for (const k of ['tog', 'act', 'latch']) o['g.' + k] = { ...g[k] }; o['g.melt'] = [...g.melt]; g.grid.forEach((r, y) => { o['grid.' + y] = r.join(''); }); return o;
  }
  function snapshot(full) {
    if (!linked || !G || (!full && conn.dataChannel && conn.dataChannel.bufferedAmount > 60000)) return;
    const f = flatten(G), d = {}, x = [], now = {}; if (full) sent = null;
    for (const k in f) { now[k] = isObj(f[k]) ? JSON.stringify(f[k]) : f[k]; if (!sent || sent[k] !== now[k]) d[k] = f[k]; } if (sent) for (const k in sent) if (!(k in now)) x.push(k);
    sent = now; send({ m: 'etat', n: G.n, f: full ? 1 : 0, a: ack - 1 + ticks - ackAt, d, x, e: events }); events = [];
  }
  function patch(s) {
    if (s.f) mirror = {}; if (!mirror) return false;
    for (const k of s.x || []) { const [a, i, p] = k.split('.'); if (p && mirror[a]?.[i]) delete mirror[a][i][p]; }
    for (const k in s.d) { const [a, i, p] = k.split('.'); if (![...LISTS, 'g', 'grid'].includes(a) || String(p).startsWith('__') || i.startsWith('__')) continue; const l = mirror[a] ??= {}; if (p === undefined) l[i] = s.d[k]; else (l[i] ??= {})[p] = s.d[k]; } return true;
  }
  function load(g) {
    const L = lists(g);
    for (const n of LISTS) { const len = Math.min(400, mirror[n]?.['#'] | 0); if (n === 'boss' || n === 'inp') continue; const l = g[n]; l.length = Math.min(l.length, len); while (l.length < len) l.push({}); }
    for (const n of LISTS) L[n].forEach((e, i) => {
      const s = mirror[n]?.[i]; if (!s) return; for (const k in e) if (!(k in s) && !LOCAL.has(k)) delete e[k];
      for (const k in s) { let v = s[k]; if (typeof v === 'string' && v[0] === '@') { const [a, j] = v.slice(1).split(':'); v = (LISTS.includes(a) && g[a]?.[j]) || null; } else if (Array.isArray(v)) v = v.slice(); e[k] = v; }
    });
    const m = mirror.g; for (const k of NUMS) g[k] = +m[k] || 0; g.rope = !!m.rope; g.plush = !!m.plush; for (const k of ['tog', 'act', 'latch']) g[k] = Object.assign([], m[k]); g.melt = new Map(m.melt);
    for (let y = 0; y < ROWS; y++) if (mirror.grid?.[y]) g.grid[y] = [...mirror.grid[y]];
  }

  /* ——— un tic de jeu, quel que soit le mode ——— */
  const run = l => { inStep = true; live = l; try { step(); } finally { inStep = false; net.acting = null; } };
  const feed = h => { const i = input[me]; i.left = !!(h.b & 1); i.right = !!(h.b & 2); i.up = !!(h.b & 4); i.act = !!(h.b & 8); if (h.e & 1) i.jumpBuf = 8; if (h.e & 2) i.actNow = true; tirOf(h.e, i); };
  net.tick = () => {
    if (!role) return step();
    if (role === 'hote') { if (!linked) return; run(true); ticks++; if (ticks % 2 === 0 && screen_ === 'play') snapshot(); return; }
    if (!mirror || !linked || seq - acked > 45) return; // l'hôte ne répond plus : on attend
    const h = { s: ++seq, b: (held.left ? 1 : 0) | (held.right ? 2 : 0) | (held.up ? 4 : 0) | (held.act ? 8 : 0), e: (edge.up ? 1 : 0) | (edge.act ? 2 : 0) | ({ '-1': 4, 1: 8, 2: 16, 3: 32 }[edge.tir] || 0) }; edge = {};
    hist.push(h); if (h.b !== lastBits || h.e || seq % 3 === 0) { send({ m: 'touches', s: h.s, b: h.b, e: h.e }); lastBits = h.b; }
    feed(h); run(true); for (const [k, v] of drift) { v.x *= .86; v.y *= .86; if (Math.abs(v.x) + Math.abs(v.y) < .3) drift.delete(k); }
  };
  function receive(s) {
    if (!patch(s) || !G || G.n !== s.n) return; acked = Math.min(seq, +s.a || 0); hist = hist.filter(h => h.s > acked); if (hist.length > 60) hist = hist.slice(-60);
    const g = G, soft = () => [...g.pl, ...g.crates, ...g.cars], was = soft().map(b => [b, b.x, b.y, b.dead]), parts = g.parts, spin = [...g.targets, ...g.mills].map(o => o.spin);
    load(g); const shake = g.shake; g.parts = []; for (const h of hist) { feed(h); run(false); } g.parts = parts; g.shake = shake; [...g.targets, ...g.mills].forEach((o, i) => { o.spin = spin[i]; });
    if (s.f) drift.clear(); else for (const [b, x, y, dead] of was) { const o = drift.get(b) || { x: 0, y: 0 }, dx = o.x + x - b.x, dy = o.y + y - b.y; if (dead || Math.hypot(dx, dy) > 170 || Math.hypot(dx, dy) < .05) drift.delete(b); else drift.set(b, { x: dx, y: dy }); }
    for (const [k, a] of (s.e || []).slice(0, 60)) if (Array.isArray(a)) k === 's' ? NOISE.has(a[0]) && Sound.play(a[0]) : k === 'b' ? burst(+a[0], +a[1], Math.min(60, +a[2] || 0), Array.isArray(a[3]) ? a[3].map(String) : ['#fff'], +a[4] || 4, a[5]) : k === 'w' && puff(+a[0], +a[1], +a[2]);
  }
  const NOISE = new Set(['jump', 'jump2', 'coin', 'bump', 'smash', 'stomp', 'spring', 'lever', 'plate', 'melt', 'blow', 'pop', 'die', 'check', 'win']);
  /* Sons et confettis : l'hôte les transmet ; l'invité ne joue lui-même que ses propres sauts et souffles. */
  net.fx = (type, args) => {
    if (!role || !inStep) return true; const now = type === 'w' || (type === 's' && NOW.includes(args[0]));
    if (role === 'hote') { if (!(now && net.acting === mate())) events.push([type, args]); return true; } return live && now && net.acting === me;
  };
  const play0 = Sound.play; Sound.play = n => { if (net.fx('s', [n])) play0(n); };
  net.press = (a, v) => { if (a === 'tir') { edge.tir = v; return; } if (v && !held[a]) edge[a] = true; held[a] = v; };
  net.release = () => { held = {}; edge = {}; };
  net.shift = d => { for (const [b, o] of drift) { b.x += d * o.x; b.y += d * o.y; } }; // recalage en douceur, à l'affichage seulement

  /* ——— menus partagés : vrai si l'action part chez l'hôte au lieu d'être faite ici ——— */
  net.defer = (what, v) => { if (role !== 'invite' || applying) return false; if (linked) send({ m: 'demande', q: what, v }); return true; };
  net.did = (what, v) => { if (role !== 'hote' || !linked) return; if (what === 'niveau') { hist = []; events = []; send({ m: 'niveau', n: v }); snapshot(true); } else { if (v !== 'title') snapshot(); send({ m: 'ecran', s: v }); } };
  const apply = f => { applying = true; try { f(); } finally { applying = false; } };

  function onMessage(raw) {
    let s; try { s = JSON.parse(raw); } catch { return; } if (!isObj(s)) return; heard = performance.now();
    if (s.m === 'adieu') { quit(true); return note('L’autre joueur a quitté la partie.'); }
    if (role === 'hote') {
      if (s.m === 'touches') { const i = input[mate()], b = s.b | 0; ack = s.s | 0; ackAt = ticks; i.left = !!(b & 1); i.right = !!(b & 2); i.up = !!(b & 4); i.act = !!(b & 8); if (s.e & 1) i.jumpBuf = 8; if (s.e & 2) i.actNow = true; tirOf(s.e, i); }
      else if (s.m === 'demande') { if (s.q === 'niveau' && LEVELS[s.v]) startLevel(s.v | 0); else if (s.q === 'ecran' && ['title', 'pause', 'play'].includes(s.v) && (s.v === 'title' || G)) { if (s.v === 'title' || (s.v === 'pause' ? screen_ === 'play' : screen_ === 'pause')) show(s.v); } else if (s.q === 'echange') swap(); }
    } else {
      if (s.m === 'bienvenue') { if (s.v !== VERSION) { quit(); return note('Les deux téléphones n’ont pas la même version. Fermez et rouvrez le jeu sur chacun.'); } tries = 0; setMe(s.toi === 'pic' ? 'pic' : 'pouf'); up(); }
      else if (s.m === 'complet') { if (tries < 4) return; quit(); note('Cette partie est déjà complète.'); }
      else if (s.m === 'role') { setMe(s.toi === 'pic' ? 'pic' : 'pouf'); panel(); }
      else if (s.m === 'niveau' && LEVELS[s.n]) { mirror = null; hist = []; drift.clear(); acked = seq; net.release(); apply(() => startLevel(s.n | 0)); }
      else if (s.m === 'etat') receive(s);
      else if (s.m === 'ecran') { if (s.s === 'win') { if (G) apply(finish); } else if (s.s === 'title' || (G && ['pause', 'play'].includes(s.s))) apply(() => show(s.s)); }
    }
  }

  /* ——— liaison ——— */
  const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'js/peerjs.min.js'; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.append(e); });
  const opts = () => ({ debug: 0, ...window.PEER_OPTS });
  const NONET = 'Impossible de joindre le service de mise en relation. Vérifiez votre connexion, puis réessayez.';
  function setMe(k) { me = k; document.body.dataset.moi = k; }
  function up() { linked = true; heard = performance.now(); $('#duo-note').textContent = ''; Sound.play('check'); if (role === 'invite' || !G) show2(G ? 'pause' : 'duo'); panel(); }
  const show2 = s => apply2(() => show(s)); const apply2 = f => { const r = role; role = null; try { f(); } finally { role = r; } }; // écran local, sans prévenir l'autre
  function bind(c) {
    conn = c; c.on('data', d => { if (conn === c) onMessage(d); }); const end = () => { if (conn === c) lost(); }; c.on('close', end); c.on('error', end);
  }
  async function host() {
    const my = ++session; role = 'hote'; owner = null; code = Array.from(crypto.getRandomValues(new Uint8Array(4)), n => ALPHA[n % ALPHA.length]).join(''); panel('creation');
    try { await lib(); } catch { if (my === session) { quit(); note(NONET); } return; } if (my !== session) return;
    peer = new Peer(PREFIX + code, opts()); peer.on('open', () => { if (my === session && !linked) panel('attente'); });
    peer.on('error', e => { if (my !== session) return; if (e.type === 'unavailable-id') { drop(); host(); } else if (!linked && !owner) { quit(); note(e.type === 'browser-incompatible' ? 'Ce navigateur ne permet pas de relier deux téléphones.' : NONET); } });
    peer.on('disconnected', () => { if (my === session && peer && !peer.destroyed) setTimeout(() => { if (my === session && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
    peer.on('connection', c => c.on('open', () => {
      if (my !== session) return c.close(); const t = c.metadata && String(c.metadata.jeton);
      if (linked && t !== owner) { c.send(JSON.stringify({ m: 'complet' })); return setTimeout(() => c.close(), 500); }
      const old = conn; conn = null; if (old) old.close(); const first = !owner; owner = t; bind(c); if (first) setMe('pic'); linked = true; ack = ackAt = ticks = 0; send({ m: 'bienvenue', v: VERSION, toi: mate() });
      if (G) { send({ m: 'niveau', n: G.n }); snapshot(true); show2(G.won ? 'win' : 'pause'); send({ m: 'ecran', s: G.won > 84 ? 'win' : 'pause' }); } up();
    }));
  }
  async function join(c) {
    const my = ++session; role = 'invite'; code = c; tries = 0; panel('liaison');
    try { await lib(); } catch { if (my === session) { quit(); note(NONET); } return; } if (my === session) dial(my);
  }
  function dial(my) {
    if (my !== session || linked) return; tries++; clearTimeout(retry); if (peer) { const p = peer; peer = null; p.destroy(); }
    const p = peer = new Peer(opts()), again = !!mirror || document.body.dataset.ecran === 'perdu'; const next = () => { if (my !== session || linked || peer !== p) return; if (!again && tries >= 4) { quit(); note('Les deux téléphones n’arrivent pas à se relier. Essayez sur le même Wi-Fi.'); } else dial(my); };
    p.on('open', () => { if (peer !== p) return; bind(p.connect(PREFIX + code, { reliable: true, serialization: 'raw', metadata: { jeton: token } })); });
    p.on('error', e => { if (my !== session || peer !== p || linked) return; if (!again) { if (e.type === 'peer-unavailable') { quit(); return note('Aucune partie ne porte ce code. Vérifiez-le avec l’autre joueur.'); } if (e.type === 'browser-incompatible') { quit(); return note('Ce navigateur ne permet pas de relier deux téléphones.'); } if (e.type !== 'webrtc') { quit(); return note(NONET); } } clearTimeout(retry); retry = setTimeout(next, 2500); });
    retry = setTimeout(next, 9000);
  }
  function lost() { // l'autre a disparu : on garde la partie et on l'attend
    if (!role) return; const was = linked; linked = false; const c = conn; conn = null; if (c) c.close(); if (!was) return; show2('perdu'); if (role === 'invite') { tries = 0; dial(session); }
  }
  function drop() { session++; clearTimeout(retry); const p = peer; peer = null; conn = null; linked = false; role = null; owner = null; mirror = null; hist = []; drift.clear(); sent = null; events = []; delete document.body.dataset.moi; if (p) setTimeout(() => p.destroy(), 300); }
  function quit(silent) { if (!silent) send({ m: 'adieu' }); drop(); show('duo'); panel(); }
  setInterval(() => { if (!linked) return; send({ m: 'coucou' }); if (performance.now() - heard > 6000) lost(); }, 1000);
  addEventListener('pagehide', () => send({ m: 'coucou' }));
  document.addEventListener('visibilitychange', () => { if (!role) return; if (document.hidden) { if (screen_ === 'play') show('pause'); } else { heard = performance.now(); if (peer && !peer.destroyed && peer.disconnected && role === 'hote') peer.reconnect(); } });
  function swap() { if (role === 'invite') return send({ m: 'demande', q: 'echange' }); setMe(mate()); send({ m: 'role', toi: mate() }); panel(); }

  /* ——— le panneau « deux téléphones » ——— */
  const note = t => { $('#duo-note').textContent = t; };
  function panel(step) {
    step ||= linked ? 'relie' : 'choix'; for (const e of document.querySelectorAll('[data-etape]')) e.hidden = !e.dataset.etape.split(' ').includes(step); if (step !== 'choix') note('');
    $('#duo-code').textContent = code; $('#duo-etat').textContent = step === 'creation' ? 'Création de la partie…' : 'Liaison avec ' + code + '…'; $('#duo-moi').textContent = me === 'pic' ? 'Vous jouez Pic, le cactus.' : 'Vous jouez Pouf, le ballon.'; $('#duo-bouton').textContent = linked ? (me === 'pic' ? 'Relié : vous êtes Pic' : 'Relié : vous êtes Pouf') : 'À deux téléphones'; document.body.toggleAttribute('data-relie', linked);
  }
  net.action = async a => {
    if (a === 'ouvrir') { show2('duo'); panel(role && !linked ? (role === 'hote' ? 'attente' : 'liaison') : ''); } else if (a === 'creer') host(); else if (a === 'fermer') { if (role && !linked) quit(true); show2('title'); }
    else if (a === 'echange') swap(); else if (a === 'quitter') { quit(); note('Vous avez quitté la partie à deux téléphones.'); }
    else if (a === 'partager') { const url = location.origin + location.pathname + '#' + code, b = $('#duo-lien'); try { if (navigator.share) await navigator.share({ title: 'Pic et Pouf', text: 'Rejoins-moi dans Pic et Pouf, code ' + code, url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Lien copié'; setTimeout(() => { b.textContent = 'Envoyer le lien'; }, 2000); } } catch (e) { if (e.name !== 'AbortError') note(url); } }
  };
  $('#duo-form').addEventListener('submit', e => { e.preventDefault(); Sound.start(); const c = $('#duo-saisie').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); $('#duo-saisie').blur(); if (c.length === 4) join(c); else note('Le code compte 4 lettres ou chiffres.'); });
  net.link = () => { const c = location.hash.slice(1).toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return; history.replaceState(null, '', location.pathname + location.search); if (linked) return; if (role) drop(); $('#duo-saisie').value = c; show('duo'); panel(); note('On vous invite ! Touchez « Rejoindre ».'); };
  addEventListener('hashchange', () => net.link());

  /* Flèche vers l'autre joueur quand il sort de l'écran. */
  net.arrow = (c, x, y, t) => {
    const q = G[mate()], b = TOUCH ? 130 : 46, l = 46, X = Math.max(l, Math.min(vw - l, x)), Y = Math.max(84, Math.min(vh - b, y)); if (q.dead || (x > -8 && x < vw + 8 && y > 0 && y < vh)) return;
    const a = Math.atan2(y - Y, x - X); c.save(); c.translate(X, Y); c.rotate(a); c.beginPath(); c.moveTo(24, -13); c.lineTo(41 + Math.sin(t * 5) * 2, 0); c.lineTo(24, 13); c.closePath(); c.fillStyle = q.kind === 'pic' ? '#9bdb68' : '#ff8fb3'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(); c.restore();
    dot(c, X, Y, 27, 27, '#fff1d2', INK, 2.5); c.save(); c.translate(X, Y + 20); c.scale(.8, .8); drawHero(c, q.kind, { t, run: 0, vx: 0, vy: 0, ground: true, face: Math.cos(a) < 0 ? -1 : 1, sx: 1 }); c.restore();
  };
  return Object.defineProperties(net, { on: { get: () => !!role && (linked || !!G) }, guest: { get: () => role === 'invite' }, me: { get: () => me }, mate: { get: mate }, linked: { get: () => linked }, rtt: { get: () => seq - acked } });
})();
