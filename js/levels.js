/* Niveaux. Une case = 40 px, 18 lignes. Le sol est en ligne 15, on pose les objets en ligne 14.
   # tissu     = passerelle   K liège (Pic y grimpe)   s ronces (Pic y marche)   m mare (Pouf y flotte)   v goudron
   I chewing-gum (Pic le crève)   E pissenlit (Pouf le souffle)   N piñata (Pic la crève)
   o ticket   a fleur de Pic   b moulin de Pouf   C caisse   T trampoline   G auto-tamponneuse
   1 départ Pic   2 départ Pouf   X porte de Pic   Y porte de Pouf   L lanterne (point de reprise)
   p q r t dalles des circuits 0-3    j k l n leviers des circuits 0-3
   heavy : balance (Pic ou une caisse)   fan : soufflerie (porte Pouf)   gun : lance-fléchettes (Pic fait bouclier) */
const ROWS = 18, LEVELS = [];

function level(name, theme, W, build) {
  const grid = Array.from({ length: ROWS }, () => Array(W).fill(' '));
  const d = { name, theme, W, grid, movers: [], hints: [], heavies: [], fans: [], guns: [] };
  const f = (c, x, y, w = 1, h = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = c; };
  build({
    f,
    put: (s, x, y) => [...s].forEach((c, i) => { if (c !== '.') grid[y][x + i] = c; }),
    // porte coulissante sous un pilier plein
    gate: (x, ch, y = 11, h = 4) => { f('#', x, 0, 1, y); d.movers.push({ kind: 'gate', x: x + .15, y, w: .7, h, dx: 0, dy: -h, ch, speed: 3 }); },
    // porte sous une dalle épaisse de 3 lignes
    gateLow: (x, ch, y = 11, h = 4) => d.movers.push({ kind: 'gate', x: x + .15, y, w: .7, h, dx: 0, dy: -3, ch, speed: 3 }),
    // ascenseur encastré dans le sol
    lift: (x, w, up, ch) => { f(' ', x, 15, w); d.movers.push({ kind: 'lift', x, y: 15, w, h: 1, dx: 0, dy: -up, ch, speed: 1.6 }); },
    // plateforme en aller-retour permanent
    loop: (x, y, w, dx, dy, speed = 1.5) => d.movers.push({ kind: 'loop', x, y, w, h: .5, dx, dy, ch: -1, speed }),
    heavy: (x, y, ch) => d.heavies.push({ x, y, ch }),
    fan: (x, y, reach, ch = -1) => d.fans.push({ x, y, reach, ch }),
    gun: (x, y, dir, period, phase = period) => d.guns.push({ x, y, dir, period, phase }),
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
  put('N.N', 19, 11); put('o', 20, 9); hint(20, 12.4, 'Pic crève les piñatas');
  put('G', 22, 14); put('C', 25, 14);
  hint(24.5, 9, 'Poussez la caisse au mur…\nou montez sur la tête de l’autre !');
  f('#', 28, 11, 6, 4); put('oooo', 29, 10);
  f('v', 36, 15, 2); put('oo', 36, 12);
  put('X.Y', 40, 14);
  hint(41.5, 10.4, 'Chacun sa porte');
});

level('La porte à deux', 'jour', 42, ({ f, put, gate, lift, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 41, 0, 1, 18); f('#', 0, 15, 42, 3);
  put('1.2', 2, 14); put('N', 5, 11); put('oo', 6, 13);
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
  put('G', 41, 14); put('N.N', 40, 11); put('X.Y', 43, 14);
});

level('Les îles qui dansent', 'couchant', 63, ({ f, put, lift, loop, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 62, 0, 1, 18);
  f('#', 0, 15, 10, 3); put('1.2', 2, 14); put('ooo', 10, 12);
  f('#', 13, 15, 6, 3); put('N', 15, 11); put('G', 16, 14);
  hint(16, 7.6, 'Pouf plane si l’on\ngarde ↑ enfoncé');
  loop(19, 15, 3, 5, 0, 2.3); put('o.o.o', 20, 12);
  f('#', 27, 15, 22, 3); put('L', 28, 14);
  f('s', 30, 15, 3); put('aaa', 30, 13); f('m', 34, 15, 3); put('bbb', 34, 13);
  f('#', 42, 11, 7, 4); lift(40, 2, 4, 0); put('j', 44, 10);
  hint(38, 8.6, 'Courte échelle !\nCelui d’en haut fera monter l’autre');
  put('o', 46, 10); put('L', 47, 10);
  loop(50, 12, 2, 0, -3, 1.7); loop(53, 9, 2, 0, 3, 1.7); put('o', 51, 7); put('o', 54, 7);
  f('#', 56, 11, 6, 7); put('X.Y', 58, 10);
});

level('Le convoi de nuit', 'nuit', 52, ({ f, put, gate, heavy, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 51, 0, 1, 18); f('#', 0, 15, 52, 3);
  put('1.2', 2, 14); put('C', 9, 14); put('N.N', 5, 11);
  f('m', 12, 15, 5); put('bbbbb', 12, 13);
  hint(9.5, 9, 'Une caisse peut servir de radeau.\nS ou ↓ maintenu : la tirer');
  heavy(20, 14, 0); gate(23, 0); put('oo', 21, 12);
  hint(20, 7.6, 'Balance : Pouf est trop légère,\nil faut Pic ou une caisse'); put('L', 25, 14);
  f('s', 27, 15, 4); put('aaaa', 27, 13);
  f('#', 35, 11, 16, 4); put('C', 37, 10); put('G', 32, 14);
  hint(31.5, 7.6, 'Une fois en haut,\nfais tomber la caisse pour l’autre');
  f('#', 41, 0, 1, 7); f('I', 41, 7, 1, 4); f('#', 44, 0, 1, 7); f('E', 44, 7, 1, 4);
  put('oo', 42, 9); put('X.Y', 47, 10);
});

level('Le grand chapiteau', 'velours', 62, ({ f, put, gate, gateLow, lift, loop, fan, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 61, 0, 1, 18);
  f('#', 0, 15, 8, 3); put('1.2', 2, 14);
  loop(8, 15, 2, 6, 0, 2.4); put('o.o.o', 9, 12);
  f('#', 16, 15, 45, 3); put('L', 17, 14);
  put('p', 19, 14); gate(22, 0); put('p', 25, 14); put('N', 18, 11);
  put('L', 27, 14); fan(30, 14, 9); hint(28.5, 7.6, 'Le vent porte Pouf.\nPic est bien trop lourd');
  f('#', 32, 8, 14, 3); f('m', 35, 8, 6); put('bbbbbb', 35, 6);
  f('s', 34, 15, 6); put('aaaaaa', 34, 13);
  put('k', 43, 7); put('oo', 33, 5);
  put('r', 48, 14); put('G', 50, 14);
  f('#', 54, 11, 7, 4); lift(52, 2, 4, 3); put('n', 56, 10); put('oo', 52, 9);
  put('X.Y', 58, 10);
  gate(45, 2, 4, 4); gateLow(42, 1);
});

level('Le stand de fléchettes', 'jour', 60, ({ f, put, gateLow, heavy, fan, gun, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 59, 0, 1, 18); f('#', 0, 15, 60, 3); put('1.2', 2, 14);
  hint(4.5, 9, 'Pic encaisse les fléchettes.\nPouf, reste derrière lui !');
  f('#', 9, 9, 13, 2); put('ooo', 10, 13); f('s', 14, 15, 2); put('aa', 14, 13); put('ooo', 18, 13);
  gun(25, 14, -1, 80); gun(25, 13, -1, 160, 40);
  put('L', 28, 14); heavy(31, 14, 0); fan(34, 14, 9, 0); hint(31, 8, 'La balance lance\nla soufflerie');
  f('#', 36, 8, 12, 3); f('m', 39, 8, 2); put('bb', 39, 6); put('k', 45, 7); gun(47, 7, -1, 95);
  gateLow(39, 1); f('m', 42, 15, 2); put('oo', 42, 12); put('N', 45, 13);
  f('K', 53, 10, 1, 5); f('#', 54, 10, 5, 5); fan(52, 14, 7, 2); put('l', 54, 9);
  hint(51, 6, 'Pic grimpe au liège :\nsaut maintenu contre le mur'); put('X.Y', 56, 9);
});

level('Le grand huit', 'couchant', 63, ({ f, put, gate, loop, gun }) => {
  f('#', 0, 0, 1, 18); f('#', 62, 0, 1, 18);
  f('#', 0, 15, 8, 3); put('1.2', 2, 14);
  loop(8, 15, 2, 4, 0, 2); put('oo', 11, 12); loop(15, 11, 2, 0, 3, 1.5); put('o', 15, 9); loop(18, 11, 2, 3, 0, 1.5); put('N', 20, 8);
  f('#', 24, 11, 9, 7); put('L', 25, 10); put('G', 29, 10); put('ooo', 28, 7);
  f('v', 33, 15, 12); f('#', 33, 16, 12, 2);
  loop(33, 13, 3, 9, 0, 1.7); put('a.b.a.b', 35, 10); gun(47, 12, -1, 85); f('#', 47, 13, 1, 2);
  f('#', 45, 15, 17, 3); put('L', 48, 14);
  put('p', 50, 14); put('G', 51, 14); gate(54, 0); put('p', 57, 14); put('X.Y', 59, 14);
});

level('La maison des courants d’air', 'nuit', 45, ({ f, put, gate, gateLow, heavy, fan, gun, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 44, 0, 1, 18); f('#', 0, 15, 45, 3); put('1.2', 2, 14); put('N', 5, 11);
  hint(4, 6, 'Chacun son étage.\nParlez-vous !');
  fan(8, 14, 10); f('#', 10, 7, 25, 3);
  f('s', 13, 7, 6); put('bbbbbb', 13, 4); put('j', 21, 6); gateLow(12, 0, 10, 5);
  f('m', 16, 15, 3); put('aaa', 16, 12); heavy(23, 14, 1); gate(26, 1, 3, 4);
  put('l', 31, 6); gun(34, 6, -1, 75); gateLow(28, 2, 10, 5); put('oo', 30, 13); put('oo', 28, 4);
  f('s', 35, 15, 3); put('aaa', 35, 13); f('K', 38, 8, 1, 7); f('#', 39, 8, 5, 7);
  put('X.Y', 40, 7);
});

level('La grande fête', 'fete', 66, ({ f, put, gate, heavy, fan, gun, loop, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 65, 0, 1, 18); f('#', 0, 15, 30, 3); put('1.2', 2, 14);
  put('C', 8, 14); f('m', 11, 15, 5); put('bbbbb', 11, 13); heavy(18, 14, 0); gun(21, 14, -1, 75); gun(21, 13, -1, 150, 40);
  hint(7, 8.6, 'Une caisse, c’est un radeau…\net un bouclier');
  gate(23, 0); put('L', 25, 14);
  f('K', 28, 7, 1, 8); f('#', 29, 7, 2, 11); put('k', 29, 6); fan(27, 14, 10, 1); put('N', 27, 5);
  loop(31, 8, 2, 4, 0, 1.8); put('oo', 33, 5); loop(38, 10, 2, 0, -3, 1.35); put('o', 38, 5); loop(41, 9, 2, 3, 0, 1.35); put('oo', 42, 6);
  f('#', 46, 10, 9, 8); put('L', 46, 9); gun(48, 9, -1, 100);
  f('#', 50, 0, 1, 6); f('I', 50, 6, 1, 4); f('#', 53, 0, 1, 6); f('E', 53, 6, 1, 4); put('oo', 51, 8);
  f('#', 55, 15, 10, 3); heavy(56, 14, 2); gate(58, 2); put('r', 60, 14); put('X.Y', 61, 14);
});
