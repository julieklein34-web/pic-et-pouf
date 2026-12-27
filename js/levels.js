/* Niveaux. Une case = 40 px, 18 lignes. Le sol est en ligne 15, on pose les objets en ligne 14.
   # tissu     = passerelle   K liège (Pic y grimpe)   s sève verte à épines (Pic)   m chewing-gum rose (Pouf)   v nappe rayée (personne)
   M mur de gomme (Pouf y colle et y grimpe)
   I bulle de gomme verte (Pic la crève)   E pompon rose (Pouf le souffle)   N piñata (Pic la crève)
   o ticket   a fleur de Pic   b moulin de Pouf   C caisse   T trampoline   G auto-tamponneuse
   1 départ Pic   2 départ Pouf   X porte de Pic   Y porte de Pouf   L lanterne (point de reprise)
   p q r t dalles des circuits 0-3    j k l n leviers des circuits 0-3
   heavy : balance (Pic ou une caisse)   fan : soufflerie (porte Pouf)   gun : lance-fléchettes (Pic fait bouclier) */
const ROWS = 18, LEVELS = [];
const CHAPTERS = [['La fête du désert', 0, 10], ['Les pouvoirs partagés', 10, 6], ['Les attractions de minuit', 16, 6], ['Au pays de la gomme', 22, 8]]; // nom, premier niveau, nombre

function level(name, theme, W, build) {
  const grid = Array.from({ length: ROWS }, () => Array(W).fill(' '));
  const d = { name, theme, W, grid, movers: [], hints: [], heavies: [], fans: [], guns: [], tools: '', targets: [], mills: [], seesaws: [], hugs: [], ands: [], cannons: [], ghosts: [], dark: false, boss: null, secret: null };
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
    // chapitre 2 : pouvoirs du niveau (« epines », « souffle », « ficelle », « gonfle », « bulle ») et objets qui vont avec
    tools: t => { d.tools = t; },
    target: (x, y, ch, time = Infinity) => d.targets.push({ x, y, ch, time }), // touchée par une épine de Pic
    mill: (x, y, ch, time = Infinity) => d.mills.push({ x, y, ch, time }),     // tourne quand Pouf souffle
    seesaw: (x, y) => d.seesaws.push({ x, y }),                                // 3 cases de large
    cloud: (x, y, w, dx) => d.movers.push({ kind: 'cloud', x, y, w, h: .5, dx, dy: 0, ch: -1, speed: 1 }),
    hug: (x, y, ch) => d.hugs.push({ x, y, ch }),                              // tous deux appuient sur « actionner »
    // chapitre 3
    cannon: (x, y, vx, vy) => d.cannons.push({ x, y, vx, vy }),                // Pic y entre, Pouf souffle la mèche
    ghost: (x, y) => d.ghosts.push({ x, y }),                                  // poursuit Pic, chassé par le souffle
    train: (x, y, w, dx, speed) => d.movers.push({ kind: 'train', x, y, w, h: .5, dx, dy: 0, ch: -1, speed }),
    dark: () => { d.dark = true; }, boss: x => { d.boss = { x }; },
    // passage secret creusé dans un bloc ; side : côté de l'entrée ; la peluche est au fond ; lock : Pic puis Pouf ouvrent
    secret: (x, y, w, h, side, lock) => { f(' ', x, y, w, h); d.secret = { x, y, w, h, side }; const i = q => side === 'l' ? x + q : x + w - 1 - q; grid[y + h - 1][i(w - 1)] = 'Z'; if (lock) { f('I', i(2), y, 1, h); f('E', i(3), y, 1, h); } },
    and: (a, b, out) => d.ands.push([a, b, out]),
    hint: (x, y, text) => d.hints.push({ x, y, text })
  });
  LEVELS.push(d);
}

level('La rencontre', 'aube', 45, ({ secret, f, put, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 44, 0, 1, 18); f('#', 0, 15, 45, 3);
  put('1.2', 2, 14);
  hint(4, 10.4, 'Pic : Z Q S D\nPouf : les flèches');
  f('m', 9, 15, 3); put('bbb', 9, 13);
  hint(10.5, 10.4, 'Gomme rose : pour Pouf.\nPic y reste collé !');
  f('s', 14, 15, 3); put('aaa', 14, 13);
  hint(15.5, 10.4, 'Sève à épines : pour Pic.\nPouf y éclate !');
  put('N.N', 19, 11); put('o', 20, 9); hint(20, 12.4, 'Pic crève les piñatas');
  put('G', 22, 14); put('C', 25, 14);
  hint(24.5, 9, 'Poussez la caisse au mur…\nou montez sur la tête de l’autre !');
  f('#', 28, 11, 6, 4); put('oooo', 29, 10);
  f('v', 36, 15, 2); put('oo', 36, 12);
  put('X.Y', 40, 14); hint(36.6, 9.4, 'Rayé :\ninterdit aux deux !');
  hint(41.5, 10.4, 'Chacun sa porte');
  secret(30, 13, 4, 2, 'r');
});

level('La porte à deux', 'jour', 42, ({ secret, f, put, gate, lift, hint }) => {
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
  secret(23, 13, 4, 2, 'l');
  hint(29, 12.7, 'Un carré cousu sur un mur ?\nIl cache peut-être un passage…');
});

level('Gomme et pompons', 'guimauve', 48, ({ f, put, gate, gateLow, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 47, 0, 1, 18); f('#', 0, 15, 48, 3);
  put('1.2', 2, 14);
  f('#', 8, 0, 1, 11); f('I', 8, 11, 1, 4); f('#', 12, 0, 1, 11); f('E', 12, 11, 1, 4);
  hint(4.5, 9.4, 'Bulles vertes : Pic les crève.\nPompons roses : Pouf les souffle');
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

level('Le grand chapiteau', 'velours', 62, ({ secret, f, put, gate, gateLow, lift, loop, fan, hint }) => {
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
  secret(54, 13, 4, 2, 'l');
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

level('La grande fête', 'fete', 66, ({ secret, f, put, gate, heavy, fan, gun, loop, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 65, 0, 1, 18); f('#', 0, 15, 30, 3); put('1.2', 2, 14);
  put('C', 8, 14); f('m', 11, 15, 5); put('bbbbb', 11, 13); heavy(18, 14, 0); gun(21, 14, -1, 75); gun(21, 13, -1, 150, 40);
  hint(7, 8.6, 'Une caisse, c’est un radeau…\net un bouclier');
  gate(23, 0); put('L', 25, 14);
  f('K', 28, 7, 1, 8); f('#', 29, 7, 2, 11); put('k', 29, 6); fan(27, 14, 10, 1); put('N', 27, 5);
  loop(31, 8, 2, 4, 0, 1.8); put('oo', 33, 5); loop(38, 10, 2, 0, -3, 1.35); put('o', 38, 5); loop(41, 9, 2, 3, 0, 1.35); put('oo', 42, 6);
  f('#', 46, 10, 9, 8); put('L', 46, 9); gun(48, 9, -1, 100);
  f('#', 50, 0, 1, 6); f('I', 50, 6, 1, 4); f('#', 53, 0, 1, 6); f('E', 53, 6, 1, 4); put('oo', 51, 8);
  f('#', 55, 15, 10, 3); heavy(56, 14, 2); gate(58, 2); put('r', 60, 14); put('X.Y', 61, 14);
  secret(49, 13, 6, 2, 'r', true);
});

/* ——— Chapitre 2 : chacun prête son pouvoir à l'autre. {S} {B} {H} : touches d'action de Pic, de Pouf, et saut de Pouf ——— */
level('Épines et moulins', 'aube', 45, ({ f, put, gate, tools, target, mill, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 44, 0, 1, 18); f('#', 0, 15, 45, 3); put('1.2', 2, 14); tools('epines souffle');
  hint(5, 9.6, '{S} : Pic lance une épine.\nVise la cible en sautant'); target(11, 12, 0, 260); gate(12, 0);
  hint(17, 9.6, '{B} : Pouf souffle\nsur les moulins'); mill(20, 14, 1, 240); gate(23, 1); put('L', 25, 14);
  f('K', 28, 5, 1, 7); f('K', 33, 7, 1, 8); f('#', 34, 7, 10, 8); put('b', 31, 11); put('b', 31, 9); put('a', 29, 4); put('oo', 35, 6);
  hint(30, 2.4, 'Les épines de Pic, plantées dans\nle liège, font un escalier pour Pouf'); put('X.Y', 39, 6);
});

level('La bascule', 'jour', 49, ({ secret, f, put, gate, lift, seesaw, gun, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 48, 0, 1, 18); f('#', 0, 15, 49, 3); put('1.2', 2, 14);
  seesaw(5, 14); hint(6, 7.6, 'Pouf d’un côté.\nPic saute sur l’autre !'); put('bb', 6, 5);
  lift(9, 2, 9, 0); f('#', 11, 6, 10, 9); put('j', 14, 5); put('ooo', 16, 5);
  f('s', 21, 15, 5); put('aaa', 22, 13); put('L', 27, 14);
  seesaw(29, 14); f('=', 34, 6, 3); put('q', 35, 5); put('bb', 33, 3); gun(42, 6, -1, 120); f('#', 42, 0, 1, 6);
  gate(39, 1); put('q', 41, 14); put('N', 44, 11); put('X.Y', 44, 14);
  secret(17, 13, 4, 2, 'r');
});

level('La ficelle', 'couchant', 63, ({ secret, f, put, gate, fan, tools, hug, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 62, 0, 1, 18); f('#', 0, 15, 12, 3); put('1.2', 2, 14); tools('ficelle');
  hint(4.5, 9.7, '{S} près de Pouf : Pic attrape\nsa ficelle, Pouf pilote le vol.\n{H} maintenu : planer'); fan(9, 14, 10);
  f('#', 16, 0, 1, 7); put('o.o.o', 14, 9); put('oo', 20, 12);
  f('#', 24, 15, 15, 3); put('L', 25, 14); fan(28, 14, 11); f('#', 31, 7, 7, 8); put('L', 33, 6); put('ab', 35, 5);
  f('s', 39, 15, 4); f('m', 43, 15, 8); f('#', 38, 15, 1, 3); f('#', 39, 16, 24, 2); f('#', 46, 12, 1, 4); put('a.b', 41, 9); put('oo', 48, 11);
  f('#', 51, 15, 11, 3); put('L', 52, 14); hug(54, 14, 0); gate(56, 0); hint(54, 8.6, 'Câlin ! Tous les deux ici :\n{S} et {B} ensemble'); put('X.Y', 58, 14);
  secret(31, 13, 4, 2, 'l');
});

level('Barbe à papa', 'guimauve', 60, ({ f, put, gate, gun, tools, mill, cloud, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 59, 0, 1, 18); f('#', 0, 15, 60, 3); put('1.2', 2, 14); tools('souffle');
  cloud(8, 14, 3, 12); f('m', 8, 15, 15); put('aaa', 13, 12); put('bbb', 13, 13); put('a', 19, 11); hint(5, 8.4, 'Pic monte sur le nuage,\nPouf suit derrière et souffle');
  gun(26, 14, -1, 110); put('L', 28, 14);
  f('v', 32, 15, 6); put('oo', 34, 11); hint(30, 8.4, 'Trop loin pour Pic ?\nPouf le pousse d’un souffle en plein saut'); put('L', 39, 14);
  mill(43, 14, 0, 110); gate(48, 0); put('p', 51, 14); put('N', 51, 11); hint(43.5, 8.4, 'Cours, Pic !'); put('X.Y', 54, 14);
});

level('En même temps !', 'nuit', 56, ({ secret, f, put, gate, gun, tools, target, mill, and, hug, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 55, 0, 1, 18); f('#', 0, 15, 20, 3); put('1.2', 2, 14); tools('epines souffle ficelle');
  target(12, 12, 0, 100); mill(8, 14, 1, 100); and(0, 1, 2); gate(13, 2); hint(6, 8.4, 'La cible et le moulin\nen même temps !'); put('L', 15, 14);
  f('K', 18, 4, 1, 8); f('v', 20, 16, 4); f('#', 20, 17, 4, 1); f('K', 24, 5, 1, 10); f('#', 24, 15, 1, 3); f('#', 25, 5, 8, 13); put('b', 22, 11); put('b', 22, 8); put('a', 19, 6);
  put('L', 27, 4); put('oo', 30, 3); f('m', 33, 15, 12); f('#', 33, 16, 12, 2); gun(48, 8, -1, 90); f('#', 48, 0, 1, 8); f('#', 38, 0, 1, 5); put('b.a', 36, 8); put('oo', 42, 11);
  f('#', 45, 15, 10, 3); put('L', 46, 14); hug(47, 14, 3); gate(49, 3, 9, 6); put('X.Y', 51, 14);
  secret(29, 13, 4, 2, 'r');
});

level('Le grand câlin', 'fete', 66, ({ secret, f, put, gate, lift, gun, fan, tools, target, mill, seesaw, cloud, hug, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 65, 0, 1, 18); f('#', 0, 15, 15, 3); put('1.2', 2, 14); tools('epines souffle ficelle');
  seesaw(4, 14); put('bb', 5, 5); lift(8, 2, 9, 0); f('#', 10, 6, 5, 9); mill(10, 5, 0, 520); put('L', 12, 5); hint(7, 1.6, 'Pouf, souffle pour\nfaire monter Pic');
  cloud(15, 6, 3, 6); f('v', 15, 16, 9); f('#', 15, 17, 9, 1); put('aaa', 18, 4); put('bbb', 18, 3);
  f('#', 24, 11, 15, 7); put('L', 25, 10); gun(33, 10, -1, 70); target(32, 8, 1); gate(34, 1, 7, 4); put('oo', 29, 9); put('L', 35, 10);
  fan(37, 10, 9); f('v', 39, 16, 14); f('#', 39, 17, 14, 1); f('#', 44, 0, 1, 6); f('#', 49, 13, 1, 4); put('a.b', 46, 9); put('oo', 50, 10);
  f('#', 53, 15, 12, 3); put('L', 54, 14); hug(56, 14, 2); gate(58, 2); put('X.Y', 60, 14);
  secret(10, 13, 4, 2, 'l');
});

/* ——— Chapitre 3 : les attractions de minuit ——— */
level('Le canon à cactus', 'aube', 63, ({ secret, f, put, gate, fan, tools, cannon, ghost, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 62, 0, 1, 18); f('#', 0, 15, 63, 3); put('1.2', 2, 14); tools('souffle');
  cannon(8, 14, 8, -17); hint(6, 8.4, '{S} : Pic entre dans le canon.\n{B} : Pouf souffle la mèche !'); f('v', 10, 15, 7); put('aaa', 12, 9); put('L', 20, 14);
  cannon(24, 14, 3.6, -21.5); fan(26, 14, 10, 0); f('#', 28, 7, 8, 8); put('j', 30, 6); put('b', 26, 7); put('L', 32, 6);
  cannon(34, 6, 9, -12); f('v', 36, 15, 9); put('a.a.a', 38, 4); put('b.b', 38, 9); put('L', 48, 14);
  ghost(54, 9); hint(51, 8, 'Les fantômes n’en veulent qu’à Pic.\nPouf les chasse d’un souffle'); put('X.Y', 58, 14);
  secret(28, 13, 5, 2, 'l');
});

level('Dans le noir', 'nuit', 52, ({ secret, f, put, gate, lift, tools, mill, seesaw, ghost, dark, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 51, 0, 1, 18); f('#', 0, 15, 52, 3); put('1.2', 2, 14); tools('epines souffle'); dark();
  hint(4, 9, 'Pouf brille dans le noir.\nPic, reste dans sa lumière'); f('v', 9, 15, 3); put('oo', 9, 11); f('s', 14, 15, 3); put('aaa', 14, 13);
  put('L', 17, 14); f('K', 19, 5, 1, 7); f('K', 24, 8, 1, 7); f('#', 25, 8, 7, 7); put('b', 22, 11); put('b', 22, 9);
  put('L', 26, 7); mill(28, 7, 0, 240); gate(30, 0, 4, 4); f('v', 36, 15, 2); put('L', 38, 14);
  seesaw(39, 14); put('bb', 40, 5); ghost(35, 8); lift(43, 2, 9, 1); f('#', 45, 6, 6, 9); put('k', 46, 5); put('X.Y', 48, 5);
  secret(28, 13, 4, 2, 'r');
});

level('Le train fantôme', 'velours', 70, ({ f, put, gateLow, tools, target, mill, train, ghost, gun, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 69, 0, 1, 18); f('#', 0, 13, 7, 5); put('1.2', 1, 12); put('L', 4, 12); tools('epines souffle');
  hint(5, 6.6, 'En voiture !\nLe train part quand vous êtes deux'); train(7, 13, 5, 50, 1.9);
  put('oo', 14, 11); target(20, 12, 0); f('#', 22, 0, 1, 9); gateLow(22, 0, 9, 4);
  ghost(29, 7); mill(34, 12, 1); f('#', 37, 0, 1, 9); gateLow(37, 1, 9, 4); put('ab', 40, 11);
  f('#', 44, 12, 1, 1); ghost(49, 6); put('oo', 48, 10); gun(63, 12, -1, 120); target(54, 10, 2); f('#', 56, 0, 1, 9); gateLow(56, 2, 9, 4);
  f('#', 62, 13, 7, 5); put('X.Y', 65, 12);
});

level('Le palais des fantômes', 'nuit', 53, ({ secret, f, put, gate, heavy, fan, tools, target, mill, and, hug, ghost, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 52, 0, 1, 18); f('#', 0, 15, 53, 3); put('1.2', 2, 14); tools('epines souffle');
  hint(5, 8.4, 'Un fantôme chassé revient.\nNe laisse pas Pic trop longtemps'); ghost(9, 6); ghost(17, 5);
  heavy(13, 14, 0); gate(17, 0); put('p', 21, 14); put('oo', 19, 12); put('L', 23, 14);
  f('K', 28, 6, 1, 9); f('#', 29, 6, 11, 9); fan(26, 14, 11, 1); put('k', 30, 5); put('b', 26, 7); put('L', 31, 5);
  target(36, 3, 2, 110); mill(33, 5, 3, 110); gate(38, 'fin', 2, 4); and(2, 3, 'fin'); put('aa', 34, 2);
  put('L', 41, 14); ghost(44, 6); f('s', 42, 15, 2); hug(46, 14, 'coeur'); gate(48, 'coeur'); put('X.Y', 49, 14);
  secret(34, 13, 6, 2, 'r', true);
});

level('La grande traversée', 'couchant', 63, ({ secret, f, put, gate, gun, lift, fan, tools, cloud, cannon, ghost, hug, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 62, 0, 1, 18); f('#', 0, 15, 32, 3); put('1.2', 2, 14); tools('souffle ficelle');
  cloud(7, 14, 3, 8); f('m', 7, 15, 11); put('aaa', 11, 12); put('bb', 12, 13); gun(20, 14, -1, 100); put('L', 21, 14);
  cannon(23, 14, 4.4, -19.5); lift(25, 2, 6, 1); f('#', 27, 9, 5, 6); put('k', 28, 8); put('L', 29, 8);
  fan(31, 8, 8); f('v', 32, 16, 15); f('#', 32, 17, 15, 1); f('#', 37, 0, 1, 5); f('#', 42, 12, 1, 4); ghost(41, 4); put('o.o.o', 38, 8); put('ab', 44, 10);
  hint(29.5, 2.4, 'Même en plein vol,\nPouf peut souffler');
  f('#', 47, 15, 15, 3); put('L', 48, 14); hug(51, 14, 0); gate(54, 0); put('N', 56, 11); put('X.Y', 57, 14);
  secret(27, 13, 4, 2, 'l');
});

level('Monsieur Ressort', 'fete', 45, ({ f, put, gate, tools, mill, ghost, boss, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 44, 0, 1, 18); f('#', 0, 15, 45, 3); put('1.2', 2, 14); put('L', 5, 14); tools('epines souffle');
  hint(7, 5.6, 'Pouf souffle un moulin : il baisse sa garde.\nPic vise son nez !'); mill(9, 14, 0, 230); mill(20, 14, 0, 230); f('=', 13, 12, 4); put('oo', 14, 9);
  boss(27); gate(37, 3); put('X.Y', 40, 14);
});

/* ——— Chapitre 4 : le royaume du chewing-gum. {G} : Pouf se gonfle   {P} : Pouf met Pic en bulle ——— */
level('Gonflé à bloc', 'guimauve', 46, ({ secret, f, put, gateLow, lift, tools, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 45, 0, 1, 18); f('#', 0, 15, 46, 3); put('1.2', 2, 14); tools('gonfle');
  hint(5, 9.2, '{G} : Pouf se gonfle.\nPic, saute-lui dessus !'); lift(10, 2, 7, 1); f('#', 12, 8, 8, 7); put('k', 14, 7); put('aa', 9, 6); put('oo', 16, 7); put('L', 21, 14);
  f('m', 23, 15, 3); put('bbb', 23, 13); hint(24.5, 9.4, 'La gomme rose colle :\nPouf y grimpe'); f('M', 28, 5, 1, 7); f('#', 29, 5, 7, 6); gateLow(32, 0); put('j', 31, 4); put('bb', 33, 4); put('L', 36, 14);
  f('s', 38, 15, 2); put('X.Y', 41, 14); secret(15, 13, 5, 2, 'r');
});

level('Dans sa bulle', 'aube', 56, ({ secret, f, put, fan, tools, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 55, 0, 1, 18); f('#', 0, 15, 56, 3); put('1.2', 2, 14); tools('bulle');
  hint(5, 9, '{P} : une bulle pour Pic.\nIl peut marcher sur le rose !'); f('m', 8, 15, 10); put('a.a.a', 10, 12); put('L', 19, 14);
  hint(25.5, 9, 'En bulle, Pic retombe tout\ndoucement. Elle éclate vite !'); f('v', 22, 15, 8); put('o.o.o', 23, 11); put('L', 31, 14);
  fan(35, 14, 11); f('#', 37, 6, 8, 9); put('a', 35, 9); put('b', 35, 7); put('L', 39, 5); put('oo', 42, 5);
  f('v', 47, 15, 2); put('X.Y', 51, 14); secret(40, 13, 5, 2, 'r');
});

level('Murs collants', 'couchant', 52, ({ f, put, gate, gateLow, lift, tools, target, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 51, 0, 1, 18); f('#', 0, 15, 52, 3); put('1.2', 2, 14); tools('gonfle epines');
  f('M', 9, 4, 1, 8); f('#', 10, 4, 6, 7); gateLow(13, 0); put('j', 12, 3); put('bb', 14, 3); put('b', 7, 7); put('L', 17, 14);
  f('s', 19, 15, 3); put('aaa', 19, 13); hint(24, 9.6, 'La cible est trop haute ?\nPic rebondit, puis pique'); target(27, 6, 1); gate(28, 1); put('L', 30, 14);
  f('K', 36, 7, 1, 8); f('#', 37, 7, 6, 8); lift(34, 2, 8, 2); put('l', 39, 6); put('oo', 40, 5); put('X.Y', 47, 14);
});

level('La bulle et le vent', 'jour', 57, ({ f, put, gate, fan, tools, mill, ghost, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 56, 0, 1, 18); f('#', 0, 15, 57, 3); put('1.2', 2, 14); tools('bulle souffle');
  hint(5, 8.6, 'Dans sa bulle, Pic\nne craint pas les fantômes'); f('m', 8, 15, 12); put('b.b.b', 11, 13); ghost(14, 8); put('L', 21, 14);
  fan(25, 14, 12); f('#', 27, 5, 7, 10); put('L', 28, 4); mill(30, 4, 0); gate(32, 0, 1, 4); put('a', 25, 8); put('b', 25, 6); put('L', 36, 14);
  hint(38, 8.6, 'Un souffle dans le dos,\net la bulle file !'); f('v', 39, 15, 8); put('o.o.o', 41, 10); ghost(43, 5); put('L', 49, 14); put('X.Y', 52, 14);
});

level('Rebonds dans le noir', 'nuit', 50, ({ f, put, gate, tools, target, dark, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 49, 0, 1, 18); f('#', 0, 15, 50, 3); put('1.2', 2, 14); tools('gonfle epines'); dark();
  hint(5, 9, 'Deux étages à grimper.\nPouf éclaire et fait trampoline'); f('M', 10, 9, 1, 6); f('#', 11, 9, 9, 6); put('L', 12, 8); put('oo', 14, 7);
  f('M', 19, 3, 1, 6); f('#', 20, 3, 7, 12); put('b', 18, 5); put('L', 21, 2); put('k', 23, 2); put('L', 28, 14); gate(31, 1);
  target(37, 6, 2); gate(38, 2); put('aa', 34, 9); f('v', 40, 15, 2); put('X.Y', 45, 14);
});

level('Ça pique !', 'velours', 62, ({ f, put, gate, gun, fan, tools, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 61, 0, 1, 18); f('#', 0, 15, 62, 3); put('1.2', 2, 14); tools('bulle');
  hint(5, 9, 'Une fléchette crève la bulle.\nSautez par-dessus !'); f('m', 8, 15, 10); put('bbb', 11, 11); gun(20, 14, -1, 190, 230); put('L', 22, 14);
  fan(26, 14, 12); f('#', 28, 5, 7, 10); gun(28, 10, -1, 150); put('a', 26, 8); put('b', 26, 6); put('L', 30, 4); put('oo', 32, 4); put('L', 36, 14);
  put('p', 38, 14); gate(41, 0); put('p', 44, 14); f('s', 46, 15, 3); put('aaa', 46, 13); f('m', 51, 15, 3); put('bbb', 51, 13); put('X.Y', 57, 14);
});

level('Le grand goûter', 'fete', 61, ({ secret, f, put, gate, fan, tools, hug, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 60, 0, 1, 18); f('#', 0, 15, 61, 3); put('1.2', 2, 14); tools('bulle gonfle');
  f('M', 9, 8, 1, 7); f('#', 10, 8, 7, 7); put('oo', 13, 7); put('L', 18, 14); f('m', 20, 15, 10); put('a.a.a', 22, 12); put('L', 31, 14);
  fan(35, 14, 12); f('#', 37, 5, 7, 10); put('L', 38, 4); hug(40, 4, 0); gate(42, 0, 1, 4); put('L', 45, 14);
  hint(47.5, 9.6, 'Le levier est là-haut.\nQui fait trampoline ?'); f('=', 48, 7, 3); put('k', 49, 6); put('bb', 47, 12); gate(53, 1); put('X.Y', 56, 14); secret(12, 13, 5, 2, 'r');
});

level('La tour de guimauve', 'guimauve', 79, ({ secret, f, put, gate, tools, target, hug, hint }) => {
  f('#', 0, 0, 1, 18); f('#', 78, 0, 1, 18); f('#', 0, 15, 79, 3); put('1.2', 2, 14); tools('bulle gonfle epines');
  target(11, 6, 0); gate(12, 0); put('L', 14, 14); f('m', 17, 15, 10); put('a.a.a', 19, 12); put('L', 28, 14);
  f('M', 33, 9, 1, 6); f('#', 34, 9, 9, 6); put('L', 35, 8); put('oo', 37, 7); f('M', 42, 3, 1, 6); f('#', 43, 3, 7, 12); put('b', 41, 5); put('L', 44, 2); put('k', 46, 2); put('L', 52, 14); gate(55, 1);
  f('v', 58, 15, 8); put('o.o.o', 59, 10); put('L', 67, 14); hug(69, 14, 2); gate(71, 2); put('X.Y', 74, 14); hint(4.5, 8.8, 'Le grand final :\ntous vos tours y passent !');
  secret(45, 13, 5, 2, 'r');
});
