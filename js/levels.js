/* Niveaux. Une case = 40 px, 18 lignes. Le sol est en ligne 15, on pose les objets en ligne 14.
   # pierre   = plateforme traversable   s ronces (Pic y marche)   m mare (Pouf y flotte)   v goudron
   B brique   ? bloc surprise   I chewing-gum (Pic le crève)   E pissenlit (Pouf le souffle)
   o pièce    a pièce de Pic    b pièce de Pouf    C caisse   T champignon ressort   G Boudeur
   1 départ Pic   2 départ Pouf   X porte de Pic   Y porte de Pouf   L lanterne (point de reprise)
   p q r t dalles des circuits 0-3    j k l n leviers des circuits 0-3 */
const ROWS = 18, LEVELS = [];

function level(name, theme, W, build) {
  const grid = Array.from({ length: ROWS }, () => Array(W).fill(' '));
  const d = { name, theme, W, grid, movers: [], hints: [] };
  const f = (c, x, y, w = 1, h = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = c; };
  build({
    f,
    put: (s, x, y) => [...s].forEach((c, i) => { if (c !== '.') grid[y][x + i] = c; }),
    // porte coulissante sous un pilier plein
    gate: (x, ch, y = 11, h = 4) => { f('#', x, 0, 1, y); d.movers.push({ kind: 'gate', x: x + .15, y, w: .7, h, dx: 0, dy: -h, ch, speed: 3 }); },
    // porte sous une dalle épaisse de 3 lignes
    gateLow: (x, ch) => d.movers.push({ kind: 'gate', x: x + .15, y: 11, w: .7, h: 4, dx: 0, dy: -3, ch, speed: 3 }),
    // ascenseur encastré dans le sol
    lift: (x, w, up, ch) => { f(' ', x, 15, w); d.movers.push({ kind: 'lift', x, y: 15, w, h: 1, dx: 0, dy: -up, ch, speed: 1.6 }); },
    // plateforme en aller-retour permanent
    loop: (x, y, w, dx, dy, speed = 1.5) => d.movers.push({ kind: 'loop', x, y, w, h: .5, dx, dy, ch: -1, speed }),
    hint: (x, y, text) => d.hints.push({ x, y, text })
  });
  LEVELS.push(d);
}

level('La rencontre', 'aube', 45, ({ f, put, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 44, 0, 1, 18); f('#', 0, 15, 45, 3);
  put('1.2', 2, 14);
  hint(4, 10.4, 'Pic : Z Q S D\nPouf : les flèches');
  f('m', 9, 15, 3); put('bbb', 9, 13);
  hint(10.5, 10.4, 'Pic coule à pic,\nPouf flotte');
  f('s', 14, 15, 3); put('aaa', 14, 13);
  hint(15.5, 10.4, 'Les ronces éclatent Pouf,\nPic adore ça');
  put('?B?', 19, 11); put('o', 20, 9);
  put('G', 22, 14); put('C', 25, 14);
  hint(24.5, 9, 'Poussez la caisse au mur…\nou montez sur la tête de l’autre !');
  f('#', 28, 11, 6, 4); put('oooo', 29, 10);
  f('v', 36, 15, 2); put('oo', 36, 12);
  put('X.Y', 40, 14);
  hint(41.5, 10.4, 'Chacun sa porte');
});

level('La porte à deux', 'jour', 42, ({ f, put, gate, lift, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 41, 0, 1, 18); f('#', 0, 15, 42, 3);
  put('1.2', 2, 14); put('?', 5, 11); put('oo', 6, 13);
  put('p', 9, 14); gate(12, 0); put('p', 15, 14);
  hint(7.5, 8.6, 'L’un tient la dalle,\nl’autre passe');
  put('k', 18, 14);
  hint(18.4, 8.6, 'S ou ↓ : actionner');
  f('#', 23, 10, 18, 5); lift(20, 3, 5, 1); put('k', 24, 9);
  f('s', 27, 10, 2); put('aa', 27, 8); f('m', 31, 10, 2); put('bb', 31, 8);
  f('=', 28, 6, 4); put('oooo', 28, 5);
  put('G', 35, 9); put('X.Y', 37, 9);
});

level('Gomme et pissenlits', 'guimauve', 48, ({ f, put, gate, gateLow, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 47, 0, 1, 18); f('#', 0, 15, 48, 3);
  put('1.2', 2, 14);
  f('#', 8, 0, 1, 11); f('I', 8, 11, 1, 4); f('#', 12, 0, 1, 11); f('E', 12, 11, 1, 4);
  hint(4.5, 9.4, 'Pic crève le chewing-gum,\nPouf souffle les pissenlits');
  put('o', 10, 13);
  put('T', 16, 14); put('oo', 16, 9);
  f('#', 19, 8, 18, 3);
  f('s', 24, 8, 6); put('aaaaaa', 24, 6); put('oo', 20, 7);
  f('m', 21, 15, 6); put('bbbbbb', 21, 13);
  put('k', 29, 14); gate(32, 1, 4, 4); put('p', 34, 7);
  gateLow(33, 0); put('p', 38, 14);
  put('G', 41, 14); put('?B?', 40, 11); put('X.Y', 43, 14);
});

level('Les îles qui dansent', 'couchant', 63, ({ f, put, lift, loop, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 62, 0, 1, 18);
  f('#', 0, 15, 10, 3); put('1.2', 2, 14); put('ooo', 10, 12);
  f('#', 13, 15, 6, 3); put('B?B', 14, 11); put('G', 16, 14);
  hint(16, 7.6, 'Pouf plane si l’on\ngarde ↑ enfoncé');
  loop(19, 15, 3, 5, 0); put('o.o.o', 20, 12);
  f('#', 27, 15, 22, 3); put('L', 28, 14);
  f('s', 31, 15, 2); put('aa', 31, 13); f('m', 34, 15, 2); put('bb', 34, 13);
  f('#', 42, 11, 7, 4); lift(40, 2, 4, 0); put('j', 44, 10);
  hint(38, 8.6, 'Courte échelle !\nCelui d’en haut fera monter l’autre');
  put('o', 46, 10); put('L', 47, 10);
  loop(50, 12, 2, 0, -3, 1.1); loop(53, 9, 2, 0, 3, 1.1); put('o', 51, 7); put('o', 54, 7);
  f('#', 56, 11, 6, 7); put('X.Y', 58, 10);
});

level('Le convoi de nuit', 'nuit', 52, ({ f, put, gate, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 51, 0, 1, 18); f('#', 0, 15, 52, 3);
  put('1.2', 2, 14); put('C', 9, 14); put('?B?', 5, 11);
  f('m', 12, 15, 5); put('bbbbb', 12, 13);
  hint(9.5, 9, 'Une caisse peut servir de radeau.\nS ou ↓ maintenu : la tirer');
  put('p', 20, 14); gate(23, 0); put('oo', 21, 12); put('L', 25, 14);
  f('s', 28, 15, 3); put('aaa', 28, 13);
  f('#', 35, 11, 16, 4); put('C', 37, 10); put('G', 32, 14);
  hint(31.5, 7.6, 'Une fois en haut,\nfais tomber la caisse pour l’autre');
  f('#', 41, 0, 1, 7); f('I', 41, 7, 1, 4); f('#', 44, 0, 1, 7); f('E', 44, 7, 1, 4);
  put('oo', 42, 9); put('X.Y', 47, 10);
});

level('La grande fête', 'fete', 62, ({ f, put, gate, gateLow, lift, loop }) => {
  f('#', 0, 0, 1, 18); f('#', 61, 0, 1, 18);
  f('#', 0, 15, 8, 3); put('1.2', 2, 14);
  loop(8, 15, 3, 5, 0); put('o.o.o', 9, 12);
  f('#', 16, 15, 45, 3); put('L', 17, 14);
  put('p', 19, 14); gate(22, 0); put('p', 25, 14); put('?', 18, 11);
  put('L', 27, 14); put('T', 30, 14);
  f('#', 32, 8, 14, 3); f('m', 35, 8, 6); put('bbbbbb', 35, 6);
  f('s', 34, 15, 6); put('aaaaaa', 34, 13);
  put('k', 43, 7); put('oo', 33, 5);
  put('r', 48, 14); put('G', 50, 14);
  f('#', 54, 11, 7, 4); lift(52, 2, 4, 3); put('n', 56, 10); put('oo', 52, 9);
  put('X.Y', 58, 10);
  gate(45, 2, 4, 4); gateLow(42, 1);
});
