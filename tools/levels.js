// Erzeugt die Level für index.html: zufällige Bretter, nur lösbare mit passender Schwierigkeit werden genommen.
// Aufruf: node tools/levels.js        -> alle Level neu
//         node tools/levels.js 7      -> nur Level 7 neu
const fs = require('fs');
const HTML = __dirname + '/../index.html';
let html = fs.readFileSync(HTML, 'utf8');
// Spielkern (inkl. Löser) direkt aus index.html laden, damit Spiel und Generator gleich rechnen
const core = html.slice(html.indexOf('// ---- Spielkern'), html.indexOf('// ---- Ende Spielkern'));
eval(core.replace(/^const /gm, 'var '));

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const SHAPES = {
  o: [[0, 0]],
  i2h: [[0, 0], [1, 0]], i2v: [[0, 0], [0, 1]],
  i3h: [[0, 0], [1, 0], [2, 0]], i3v: [[0, 0], [0, 1], [0, 2]],
  sq: [[0, 0], [1, 0], [0, 1], [1, 1]],
  l1: [[0, 0], [0, 1], [1, 1]], l2: [[1, 0], [0, 1], [1, 1]], l3: [[0, 0], [1, 0], [0, 1]], l4: [[0, 0], [1, 0], [1, 1]],
  t: [[0, 0], [1, 0], [2, 0], [1, 1]], L4: [[0, 0], [0, 1], [0, 2], [1, 2]], J4: [[1, 0], [1, 1], [1, 2], [0, 2]],
};
const BASIC = ['o', 'i2h', 'i2v', 'i2h', 'i2v'];
const MID = [...BASIC, 'i3h', 'i3v', 'sq', 'l1', 'l2', 'l3', 'l4'];
const BIG = [...MID, 't', 'L4', 'J4', 'i3h', 'i3v'];

// [w, h, Farben, Blöcke, Formen, Extra-Züge min, max, Pfeil-Wahrscheinlichkeit, Hindernisse]
const PLAN = [
  [4, 4, 2, 2, BASIC, 0, 0, 0, 0],
  [4, 4, 2, 3, BASIC, 0, 1, 0, 0],
  [4, 5, 2, 4, BASIC, 1, 2, 0, 0],
  [5, 5, 3, 4, BASIC, 1, 2, 0, 0],
  [5, 5, 3, 5, MID, 1, 3, 0, 0],
  [5, 5, 3, 6, MID, 2, 3, 0, 0],
  [5, 6, 3, 6, MID, 2, 4, 0, 0],
  [5, 6, 4, 7, MID, 2, 4, 0, 0],
  [6, 6, 4, 7, MID, 3, 5, 0, 0],
  [6, 6, 4, 8, MID, 3, 5, 0, 0],
  [5, 5, 3, 6, MID, 2, 4, 0.5, 0],
  [5, 6, 3, 7, MID, 3, 5, 0.4, 0],
  [6, 6, 4, 8, MID, 3, 6, 0.35, 0],
  [6, 6, 4, 8, BIG, 4, 6, 0.3, 1],
  [6, 6, 4, 9, BIG, 4, 7, 0.3, 2],
  [6, 7, 4, 9, BIG, 4, 7, 0.3, 1],
  [6, 7, 5, 10, BIG, 5, 8, 0.3, 2],
  [7, 7, 5, 10, BIG, 5, 8, 0.25, 2],
  [7, 7, 5, 10, BIG, 5, 9, 0.3, 3],
  [7, 8, 6, 11, BIG, 5, 10, 0.3, 3],
];

function gen(levelNo, P, r) {
  const [w, h, nc, nb, shapes, exMin, exMax, axP, nWalls] = P;
  for (let attempt = 0; attempt < 4000; attempt++) {
    const g = new Int16Array(w * h).fill(-1);
    const walls = [];
    for (let i = 0; i < nWalls; i++) {
      const x = 1 + Math.floor(r() * (w - 2)), y = 1 + Math.floor(r() * (h - 2));
      if (g[y * w + x] === -1) { g[y * w + x] = -2; walls.push([x, y]); }
    }
    const blocks = [];
    for (let i = 0; i < nb; i++) {
      const sh = SHAPES[shapes[Math.floor(r() * shapes.length)]];
      const c = i < nc ? i : Math.floor(r() * nc);
      for (let t = 0; t < 40; t++) {
        const x = Math.floor(r() * w), y = Math.floor(r() * h);
        if (sh.every(([dx, dy]) => x + dx < w && y + dy < h && g[(y + dy) * w + x + dx] === -1)) {
          sh.forEach(([dx, dy]) => g[(y + dy) * w + x + dx] = blocks.length);
          const cells = sh.map(([dx, dy]) => [x + dx, y + dy]);
          const bw = Math.max(...sh.map(s => s[0])) + 1, bh = Math.max(...sh.map(s => s[1])) + 1;
          let ax = null;
          if (r() < axP && sh.length > 1) ax = bw > bh ? 'h' : bh > bw ? 'v' : (r() < .5 ? 'h' : 'v');
          blocks.push({ c, cells, ax, bw, bh });
          break;
        }
      }
    }
    if (blocks.length < nb) continue;
    // Tore: pro Farbe eins (bei vielen Blöcken manchmal zwei), ohne Überlappung
    const used = { L: new Set(), R: new Set(), T: new Set(), B: new Set() };
    const gates = [];
    let bad = false;
    for (let c = 0; c < nc && !bad; c++) {
      const mine = blocks.filter(b => b.c === c);
      const count = mine.length >= 3 && r() < 0.4 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        let placed = false;
        for (let t = 0; t < 30 && !placed; t++) {
          const lock = mine.find(b => b.ax);
          let s = 'LRTB'[Math.floor(r() * 4)];
          if (lock && r() < 0.7) s = lock.ax === 'h' ? (r() < .5 ? 'L' : 'R') : (r() < .5 ? 'T' : 'B');
          const horiz = s === 'L' || s === 'R';
          const len = horiz ? h : w;
          const need = Math.max(...mine.map(b => horiz ? b.bh : b.bw));
          const n = Math.min(len, need + (r() < 0.3 ? 1 : 0));
          const p = Math.floor(r() * (len - n + 1));
          let free = true;
          for (let q = p - 1; q <= p + n; q++) if (used[s].has(q)) free = false;
          if (!free) continue;
          for (let q = p; q < p + n; q++) used[s].add(q);
          gates.push({ s, p, n, c });
          placed = true;
        }
        if (!placed && k === 0) bad = true;
      }
    }
    if (bad) continue;
    const lv = { w, h, walls, gates, blocks: blocks.map(b => b.ax ? { c: b.c, cells: b.cells, ax: b.ax } : { c: b.c, cells: b.cells }) };
    // Jeder Block braucht mindestens ein Tor, durch das er überhaupt passt
    if (!blocks.every(b => gates.some(g => g.c === b.c && ((g.s === 'L' || g.s === 'R') ? (b.ax !== 'v' && b.bh <= g.n) : (b.ax !== 'h' && b.bw <= g.n))))) continue;
    const st = makeState(lv);
    // Am Anfang soll höchstens ein Block direkt raus können (ab Level 3 keiner)
    const gr = buildGrid(st);
    const direct = st.blocks.filter(b => exitSides(st, gr, b, b.x, b.y).length).length;
    if (levelNo >= 3 && direct > 0) continue;
    const sol = solve(st, 40000);
    if (!sol) continue;
    const extra = sol.moves - nb;
    if (extra < exMin || extra > exMax) continue;
    lv.par = sol.moves;
    return lv;
  }
  throw new Error('Kein Level gefunden für ' + levelNo);
}

const START = /const LEVELS = \[\n[\s\S]*?\n\];/;
const current = JSON.parse(html.match(START)[0].slice('const LEVELS = '.length, -1));
const only = process.argv[2] != null ? +process.argv[2] - 1 : null;
const levels = PLAN.map((P, i) => {
  if (only != null && i !== only && current[i]) return current[i];
  const r = rng(1000 + i * 7919);
  const t0 = Date.now();
  const lv = gen(i + 1, P, r);
  console.log(`Level ${i + 1}: ${lv.w}x${lv.h}, ${lv.blocks.length} Blöcke, Ziel ${lv.par} Züge (${Date.now() - t0} ms)`);
  return lv;
});
html = html.replace(START, () => 'const LEVELS = [\n' + levels.map(l => JSON.stringify(l)).join(',\n') + '\n];');
fs.writeFileSync(HTML, html);
console.log(levels.length + ' Level in index.html geschrieben.');
