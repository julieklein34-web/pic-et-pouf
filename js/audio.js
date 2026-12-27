/* Sons et musique, entièrement synthétisés. */
const Sound = (() => {
  let ac, master, music, on = true, timer, beat = 0, next = 0;
  try { on = localStorage.getItem('sl-son') !== '0'; } catch {}
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination);
    music = ac.createGain(); music.gain.value = .32; music.connect(master);
    next = ac.currentTime + .1; timer = setInterval(sched, 60);
  }
  function tone(f, t, d, type = 'triangle', v = .2, f2 = 0, out = master) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
  }
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const chords = [[50, 57, 62, 65], [46, 53, 58, 62], [53, 60, 65, 69], [48, 55, 60, 64]];
  const tune = [74, 0, 77, 76, 74, 0, 69, 0, 70, 0, 74, 72, 70, 0, 65, 0, 69, 0, 72, 77, 76, 0, 72, 0, 67, 69, 72, 0, 76, 74, 72, 0];
  function sched() {
    if (document.hidden) { next = ac.currentTime + .1; return; }
    while (next < ac.currentTime + .2) {
      const i = beat % 32, c = chords[i >> 3];
      if (i % 8 === 0) tone(hz(c[0] - 12), next, 1.5, 'sine', .4, 0, music);
      tone(hz(c[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]]), next, .32, 'triangle', .13, 0, music);
      if (tune[i] && (beat >> 5) % 3) tone(hz(tune[i]), next, .5, 'sine', .22, 0, music);
      beat++; next += .23;
    }
  }
  const fx = {
    jump: t => tone(300, t, .16, 'triangle', .22, 620), jump2: t => tone(400, t, .16, 'triangle', .2, 820),
    coin: t => { tone(988, t, .08, 'square', .07); tone(1319, t + .07, .22, 'square', .07); },
    bump: t => tone(150, t, .12, 'square', .14, 80), smash: t => { tone(200, t, .15, 'sawtooth', .15, 60); tone(320, t + .03, .1, 'square', .08, 90); },
    stomp: t => tone(420, t, .14, 'square', .12, 90), spring: t => tone(180, t, .3, 'sine', .4, 900),
    lever: t => { tone(240, t, .06, 'square', .12); tone(360, t + .07, .08, 'square', .12); }, plate: t => tone(330, t, .1, 'sine', .25, 260),
    melt: t => { tone(900, t, .4, 'sine', .15, 200); tone(1300, t + .08, .3, 'sine', .08, 400); },
    blow: t => { tone(240, t, .28, 'sine', .22, 520); tone(900, t, .22, 'triangle', .05, 1500); },
    pop: t => { tone(1500, t, .07, 'square', .3, 90); tone(700, t + .08, .3, 'triangle', .2, 160); },
    die: t => { tone(500, t, .4, 'triangle', .3, 90); }, check: t => [659, 784, 988].forEach((f, i) => tone(f, t + i * .08, .25, 'sine', .2)),
    win: t => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .11, .4, 'triangle', .22))
  };
  return {
    start, play: n => { if (ac && on) fx[n](ac.currentTime); },
    toggle() { on = !on; if (ac) master.gain.value = on ? .5 : 0; try { localStorage.setItem('sl-son', on ? '1' : '0'); } catch {} return on; },
    get on() { return on; }
  };
})();
