/* Dessin de Pic (cactus), de Pouf (ballon) et des Boudeurs. Origine aux pieds, ~58 unités de haut. */
const INK = '#2b1830';
function blob(c, pts, fill, stroke = INK, lw = 1.5) { // courbe fermée lissée
  const n = pts.length; c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if (!i) { const z = pts[n - 1]; c.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); }
    c.quadraticCurveTo(a[0], a[1], mx, my);
  }
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function lin(c, x0, y0, x1, y1, ...s) { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; }
function rad(c, x, y, r0, r1, ...s) { const g = c.createRadialGradient(x, y, r0, x, y, r1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; }
function dot(c, x, y, rx, ry, fill, stroke, lw = 1.5) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
function limb(c, x0, y0, x1, y1, x2, y2, w, col) { // membre arrondi avec contour
  c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2);
  c.strokeStyle = INK; c.lineWidth = w + 2.6; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
}
function sunIcon(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * .66 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill();
}
function starIcon(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .5 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill();
}
function flowerIcon(c, x, y, r, col, heart = '#ffd23f') { // emblème de Pic
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 - Math.PI / 2, X = x + Math.cos(a) * r * .56, Y = y + Math.sin(a) * r * .56; c.moveTo(X + r * .42, Y); c.arc(X, Y, r * .42, 0, 7); } c.fill();
  dot(c, x, y, r * .3, r * .3, heart);
}
function windIcon(c, x, y, r, col) { // moulin à vent, emblème de Pouf
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, p = (k, q) => [x + Math.cos(a + k) * r * q, y + Math.sin(a + k) * r * q]; c.moveTo(x, y); c.lineTo(...p(0, 1)); c.quadraticCurveTo(...p(.75, 1.15), ...p(.8, .55)); c.closePath(); } c.fill();
}
function heartIcon(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.8, y - r * .3, x - r * .8, y - r * 1.4, x, y - r * .4); c.bezierCurveTo(x + r * .8, y - r * 1.4, x + r * 1.8, y - r * .3, x, y + r); c.fill(); }

/* o : t temps (s), run phase, moving, vx, vy, ground, face, push, happy, glide, air (0 à 1) */
function drawHero(c, kind, o) {
  c.save(); c.scale(o.face < 0 ? -1 : 1, 1); if (o.sx) c.scale(o.sx, 2 - o.sx); c.lineJoin = c.lineCap = 'round';
  (kind === 'pic' ? drawPic : drawPouf)(c, o); c.restore();
}
function eyes(c, o, list, iris, glow) {
  const look = Math.max(-1, Math.min(1, (o.vy || 0) / 10)) * 1.4, blink = (o.t % 3.7) < .12;
  for (const [x, y, k] of list) {
    if (blink || o.happy) { c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y + .8, 2.8 * k, o.happy ? 3.4 : .1, o.happy ? 6 : 3); c.stroke(); continue; }
    dot(c, x, y + look * .3, 3.6 * k, 4.6 * k, '#fff', INK, .9); dot(c, x + .7, y + .4 + look, 2.6 * k, 3.6 * k, iris); dot(c, x + .8, y + 1.8 + look, 1.7 * k, 1.8 * k, glow);
    dot(c, x + 1.4, y - 1.3 + look, 1.1 * k, 1.3 * k, '#fff'); dot(c, x - .4, y + 2.2 + look, .5, .6, '#fff');
  }
}
function drawPic(c, o) { // cactus en pot, bonnet tricoté pour ne pas piquer son amie
  const t = o.t, air = !o.ground, mv = o.moving && !air, sw = mv ? Math.sin(o.run) : 0, bob = mv ? Math.abs(Math.cos(o.run)) * 1.8 : Math.sin(t * 2.2) * .5, lift = Math.max(-1, Math.min(1, (o.vy || 0) / 10));
  const G0 = '#a6dc72', G1 = '#5fb04f', G2 = '#2f7d4b';
  const foot = (hx, s, ph) => {
    let fx = hx + s * 6, fy = -2 - (mv ? Math.max(0, Math.cos(o.run + ph)) * 4 : 0); if (air) { fx = hx * (lift < 0 ? 1.5 : 1.8); fy = lift < 0 ? (hx > 0 ? -4 : 0) : -1.5; }
    limb(c, hx, -8, (hx + fx) / 2, -5, fx, fy - 1, 4.4, G2); blob(c, [[fx - 4.5, fy - 3.6], [fx + 1, fy - 5], [fx + 7, fy - 2.4], [fx + 7.4, fy + 2.4], [fx - 4.5, fy + 2.4]], '#f2b233');
  };
  foot(-5, -sw, Math.PI); foot(5, sw, 0);
  c.save(); if (mv) c.rotate(o.push ? .15 : Math.sin(o.run) * .045); c.translate(0, -bob);
  const arm = (side, front) => { // bras de cactus coudés
    let x0 = side * 13, y0 = -20, ex = side * 23.5, ey = -18, hx = side * 23, hy = -30 + Math.sin(t * 2.2 + side) * .8 - side * sw * 2;
    if (!front) { y0 = -24; ex = -21; ey = -23; hx = -20.5; hy = -33 - sw * 2; } if (o.push) { ex = 18; ey = front ? -18 : -23; hx = 23; hy = ey - 2; } else if (o.happy) hy = -42 + Math.sin(t * 10 + side) * 3; else if (air) hy = lift < 0 ? -19 : -40;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(ex, ey, hx, hy); c.strokeStyle = INK; c.lineWidth = 10.6; c.stroke(); c.strokeStyle = front ? G1 : G2; c.lineWidth = 7.8; c.stroke();
    c.beginPath(); c.moveTo(x0, y0 - 1); c.quadraticCurveTo(ex - 1, ey - 1, hx - 1.4, hy); c.strokeStyle = front ? G0 : G1; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#fffbe0'; c.lineWidth = 1.2; c.beginPath(); for (const [a, b] of [[side * 5.5, 1], [side * 5, 5], [0, -6]]) { c.moveTo(hx + a * .7, hy + b * .8); c.lineTo(hx + a * 1.35, hy + b * 1.25 - 1); } c.stroke();
  };
  arm(-1, false);
  // corps côtelé
  const body = [[-12, -8], [-14.5, -22], [-14, -38], [-9, -48], [0, -50], [9, -48], [14, -38], [14.5, -22], [12, -8]];
  blob(c, body, lin(c, -14, 0, 14, 0, G2, G1, G0, '#7cc65c'));
  c.strokeStyle = 'rgba(28,92,58,.5)'; c.lineWidth = 1.3; for (const k of [-9.5, -4.5]) { c.beginPath(); c.moveTo(k, -13); c.quadraticCurveTo(k * 1.25, -30, k * .8, -44); c.stroke(); }
  c.strokeStyle = '#fffbe0'; c.lineWidth = 1.3; c.beginPath(); // piquants
  for (const [x, y, a, b] of [[-13.6, -36, -4, -1.5], [-14, -28, -4, 0], [-13.4, -20, -4, 1.4], [13.8, -38, 3.6, -1.6], [13.6, -17, 3.6, 1.2]]) { c.moveTo(x, y); c.lineTo(x + a, y + b); }
  for (const [x, y] of [[-9, -34], [-8.6, -26], [-4, -19], [4, -18.5], [9.5, -20]]) { c.moveTo(x - 1.3, y - 1.3); c.lineTo(x, y); c.lineTo(x + 1.3, y - 1.3); } c.stroke();
  // pot en terre cuite
  c.beginPath(); c.moveTo(-13, -13); c.lineTo(13, -13); c.lineTo(10, -4); c.quadraticCurveTo(0, -2, -10, -4); c.closePath(); c.fillStyle = lin(c, -12, 0, 12, 0, '#a94c2c', '#e2814a', '#d06c3a'); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.roundRect(-15, -16.5, 30, 5.4, 2.4); c.fillStyle = lin(c, -14, 0, 14, 0, '#b8562f', '#f3a067', '#dd7c45'); c.fill(); c.stroke();
  c.strokeStyle = '#ffe3b5'; c.lineWidth = 1.4; c.beginPath(); for (let x = -8; x <= 8; x += 4) c.lineTo(x, (x / 4) % 2 ? -6 : -9); c.stroke();
  // visage
  eyes(c, o, [[2, -31, 1], [10, -31, .9]], '#4a2a20', '#a8692f');
  c.strokeStyle = '#1f5a3a'; c.lineWidth = 2.2; c.beginPath(); const br = o.push ? 1.8 : -1; c.moveTo(-1.6, -37.4 - br * .5); c.lineTo(3.8, -38 + br); c.moveTo(8.6, -38 + br); c.lineTo(12.6, -37.4 - br * .5); c.stroke();
  c.globalAlpha = .6; dot(c, -1.8, -25.6, 2.5, 1.5, '#ff7d7d'); dot(c, 12, -25.6, 1.7, 1.4, '#ff7d7d'); c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 1.3;
  if (o.happy || (air && lift < -.2)) { c.beginPath(); c.moveTo(3.4, -25.4); c.quadraticCurveTo(6, -19.8, 8.8, -25.4); c.closePath(); c.fillStyle = '#8e2a3c'; c.fill(); c.stroke(); } else { c.beginPath(); c.arc(6, -26, 2.2, .3, 2.7); c.stroke(); }
  // bonnet
  const pw = Math.sin(t * 3) * .8 - lift * 2; dot(c, -3 + pw, -58.5 - lift * 2, 4.4, 4.2, '#fff4d6', INK, 1.4);
  c.beginPath(); c.moveTo(-14, -41); c.bezierCurveTo(-14, -53, -8, -56.5, 0, -56.5); c.bezierCurveTo(8, -56.5, 14, -53, 14, -41); c.closePath(); c.fillStyle = lin(c, -12, 0, 12, 0, '#d98a1c', '#ffc94a', '#f4ac2c'); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  c.strokeStyle = '#fff4d6'; c.lineWidth = 2; c.beginPath(); for (let i = -4; i <= 4; i++) c.lineTo(i * 3, i % 2 ? -50.4 : -47.4); c.stroke();
  c.beginPath(); c.roundRect(-15.6, -44, 31.2, 6, 3); c.fillStyle = '#e2602f'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.1; c.beginPath(); for (let x = -12; x <= 12; x += 4) { c.moveTo(x, -42.4); c.lineTo(x, -39.8); } c.stroke();
  flowerIcon(c, -10, -46.5, 7.2, INK); flowerIcon(c, -10, -46.5, 5.9, '#ff6fa3');
  arm(1, true); c.restore();
}
function drawPouf(c, o) { // ballon de baudruche en bottines
  const t = o.t + 1.7, air = !o.ground, mv = o.moving && !air, sw = mv ? Math.sin(o.run) : 0, lift = Math.max(-1, Math.min(1, (o.vy || 0) / 10)), drag = Math.max(-1, Math.min(1, Math.abs(o.vx || 0) / 4.2));
  const bob = (mv ? Math.abs(Math.sin(o.run)) * 2.4 : Math.sin(t * 2.2) * 1.4 + 1), fat = o.glide ? 1.1 + Math.sin(t * 24) * .015 : 1 - (1 - (o.air ?? 1)) * .1;
  // ficelle
  c.strokeStyle = INK; c.lineWidth = 3; const str = () => { c.beginPath(); c.moveTo(-1, -14 - bob); c.bezierCurveTo(-8 - drag * 6, -10 - lift * 8, -10 - drag * 8 + Math.sin(t * 4) * 3, 0 - lift * 14, -17 - drag * 10, -6 - lift * 16 + Math.sin(t * 4 + 1) * 2.5); c.stroke(); }; str(); c.strokeStyle = '#fff2cf'; c.lineWidth = 1.4; str();
  const foot = (hx, s, ph) => {
    let fx = hx + s * 6.5, fy = -2 - (mv ? Math.max(0, Math.cos(o.run + ph)) * 4.5 : 0); if (air) { fx = hx * 1.4 - drag * 5; fy = 1 - lift * 3 + (hx > 0 ? -2 : 0); }
    limb(c, hx, -15 - bob, hx + s * 2, -9, fx, fy - 2, 2.2, '#c22f63'); blob(c, [[fx - 4, fy - 5.4], [fx + 1, fy - 5.6], [fx + 6.4, fy - 2], [fx + 6.6, fy + 2.4], [fx - 4, fy + 2.4]], '#fff2cf'); c.strokeStyle = '#ffb52e'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(fx - 3.4, fy - 3.2); c.lineTo(fx + 1.4, fy - 3.4); c.stroke();
  };
  foot(-3.4, -sw, Math.PI); foot(3.4, sw, 0);
  c.save(); c.translate(0, -bob); c.rotate(mv ? .1 * drag + (o.push ? .08 : 0) : o.glide ? Math.sin(t * 5) * .08 : Math.sin(t * 1.6) * .035);
  const arm = (side, front) => {
    let x = side * 14, hx = side * 20, hy = -20 + side * sw * 4 + Math.sin(t * 2 + side) * .8; if (o.push) { x = front ? 12 : 8; hx = 21; hy = front ? -24 : -29; } else if (o.happy) hy = -44 + Math.sin(t * 10 + side) * 3; else if (o.glide) { hx = side * 24; hy = -34 + Math.sin(t * 16) * 3; } else if (air) hy = lift < 0 ? -20 : -41;
    limb(c, x, -29, (x + hx) / 2 + side, (hy - 29) / 2 + 2, hx, hy, 2.2, '#c22f63'); dot(c, hx, hy, 3.5, 3.4, '#fff2cf', INK, 1.3);
  };
  arm(-1, false);
  c.save(); c.translate(0, -17); c.scale(fat, fat); c.translate(0, 17);
  blob(c, [[-4.5, -12], [0, -19], [4.5, -12], [1.5, -13.2], [-1.5, -13.2]], '#d43a72', INK, 1.4); // nœud
  c.beginPath(); c.moveTo(0, -16); c.bezierCurveTo(-9, -18, -18, -28, -18, -39); c.bezierCurveTo(-18, -51, -9.5, -57, 0, -57); c.bezierCurveTo(9.5, -57, 18, -51, 18, -39); c.bezierCurveTo(18, -28, 9, -18, 0, -16); c.closePath();
  c.fillStyle = rad(c, 5, -44, 3, 32, '#ffa3c0', '#ff6796', '#e63a74', '#b32560'); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
  c.save(); c.clip(); c.globalAlpha = .28; c.strokeStyle = '#fff'; c.lineWidth = 5; for (const k of [-15, 0]) { c.beginPath(); c.moveTo(k * .2, -58); c.quadraticCurveTo(k * 1.7 - 3, -38, 0, -15); c.stroke(); } c.restore();
  c.fillStyle = 'rgba(255,255,255,.85)'; c.save(); c.translate(-10, -48); c.rotate(.65); dot(c, 0, 0, 2.6, 5, c.fillStyle); c.restore(); dot(c, -13.6, -40, 1.4, 1.8, '#fff');
  eyes(c, o, [[2, -39, 1.08], [11, -39, .96]], '#4c1d4a', '#d2559a');
  c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); if (!o.happy) { c.moveTo(-1.8, -41.4); c.lineTo(-4.4, -43.4); c.moveTo(-1, -43); c.lineTo(-2.6, -45.6); c.moveTo(14, -42.4); c.lineTo(15.8, -44.4); } c.stroke();
  for (const [x, y] of [[-3, -33.4], [-.6, -32], [-4.6, -31.4], [13, -33.2], [14.6, -31.6]]) dot(c, x, y, .8, .8, '#a81f55');
  c.lineWidth = 1.4; if (o.glide) { dot(c, -.5, -31.5, 4, 3.4, 'rgba(255,190,210,.7)'); dot(c, 13, -31.5, 3, 3, 'rgba(255,190,210,.7)'); dot(c, 6.8, -30, 1.8, 2.1, '#7c1a44', INK, 1.2); }
  else { c.beginPath(); c.moveTo(2.6, -32.6); c.quadraticCurveTo(7, -31.4, 11, -32.8); c.quadraticCurveTo(9, -26.4, 6.4, -26.6); c.quadraticCurveTo(3.4, -27, 2.6, -32.6); c.fillStyle = '#7c1a44'; c.fill(); c.stroke(); dot(c, 6.6, -28.2, 1.9, 1.1, '#ff9ab8'); c.fillStyle = '#fff'; c.fillRect(5, -32, 3.8, 1.5); }
  c.restore();
  // nœud papillon jaune
  const nx = Math.sin(t * 4) * .5; blob(c, [[0, -16], [-9, -21 + nx], [-10, -11 - nx]], '#ffc83d', INK, 1.4); blob(c, [[0, -16], [9, -21 - nx], [10, -11 + nx]], '#ffc83d', INK, 1.4); dot(c, 0, -16, 2.4, 2.6, '#f29a1e', INK, 1.2);
  arm(1, true); c.restore();
}

function drawGrump(c, t, face, squash) { // Boudeur
  c.save(); c.scale(face < 0 ? -1 : 1, 1); if (squash) c.scale(1.3, .35);
  const s = Math.sin(t * 9), h = Math.abs(s) * 1.5;
  dot(c, -7 + s * 3, -3, 6, 3.6, '#e58a3a', INK); dot(c, 8 - s * 3, -3, 6, 3.6, '#e58a3a', INK);
  blob(c, [[-17, -6 - h], [-18, -20 - h], [-9, -31 - h], [2, -32 - h], [14, -27 - h], [18, -14 - h], [15, -5 - h], [0, -3 - h]], lin(c, 0, -32, 0, -3, '#8d4a86', '#4c2458'));
  blob(c, [[2, -30 - h], [-8, -35 - h], [-14, -42 - h + s], [-3, -44 - h], [4, -36 - h]], '#8fcf4a', INK, 1.3); blob(c, [[2, -30 - h], [6, -38 - h], [14, -41 - h - s], [15, -33 - h], [8, -30 - h]], '#6fb53a', INK, 1.3);
  dot(c, 1, -17 - h, 4.4, 5, '#fff', INK, 1); dot(c, 12, -17 - h, 3.8, 4.8, '#fff', INK, 1); dot(c, 3, -16 - h, 1.9, 2.4, INK); dot(c, 13, -16 - h, 1.8, 2.3, INK);
  c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-4, -25 - h); c.lineTo(5, -20.5 - h); c.moveTo(16, -25 - h); c.lineTo(9, -20.5 - h); c.stroke();
  c.lineWidth = 1.6; c.beginPath(); c.arc(7, -6 - h, 4, 3.6, 5.8); c.stroke(); c.restore();
}
