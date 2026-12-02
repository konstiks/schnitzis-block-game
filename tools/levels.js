// Erzeugt die Level für index.html: zufällige Bretter, nur lösbare mit passender Schwierigkeit werden genommen.
// Aufruf: node tools/levels.js            -> alle Level neu (dauert lange)
//         node tools/levels.js 7          -> nur Level 7 neu
//         node tools/levels.js 101 200    -> Level 101 bis 200 neu
var fs = require('fs');
const HTML = __dirname + '/../index.html';
let html = fs.readFileSync(HTML, 'utf8');
// Spielkern (inkl. Löser) direkt aus index.html laden, damit Spiel und Generator gleich rechnen
const core = html.slice(html.indexOf('// ---- Spielkern'), html.indexOf('// ---- Ende Spielkern'));
eval(core.replace(/^const /gm, 'var '));

const TOTAL = 400;
// Ab diesen Leveln gibt es die Mechaniken (das erste Level zeigt im Spiel einen Hinweis)
const INTRO = { arrow: 11, stool: 21, joker: 36, ice: 51 };

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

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

// Schwierigkeitskurve: steigt langsam an, jedes 10. Level ist ein härterer "Boss",
// danach kommt ein leichteres zum Durchatmen. Einführungslevel für Neues sind leichter.
function plan(i, r) {
  const prog = Math.min(1, (i - 1) / 250);
  let size;
  if (i <= 2) size = [4, 4]; else if (i <= 5) size = [4, 5]; else if (i <= 10) size = [5, 5];
  else if (i <= 20) size = pick(r, [[5, 5], [5, 6]]); else if (i <= 40) size = pick(r, [[5, 6], [6, 6]]);
  else if (i <= 80) size = pick(r, [[6, 6], [6, 7]]); else size = pick(r, [[6, 6], [6, 7], [7, 7], [7, 8], [6, 8]]);
  const nc = i <= 3 ? 2 : i <= 10 ? 3 : i <= 30 ? 4 : i <= 100 ? 4 + (r() < .5 ? 1 : 0) : 5 + (r() < .5 ? 1 : 0);
  const density = i <= 2 ? .3 : i <= 6 ? .38 : Math.min(.78, .42 + .3 * prog + r() * .06);
  const shapes = i <= 5 ? BASIC : i <= 15 ? MID : BIG;
  let t = Math.round(1 + 6 * Math.pow(prog, .8));
  if (i % 10 === 0) t += 2; else if (i % 10 === 1) t -= 2; else if (i % 5 === 0) t += 1;
  const intro = Object.values(INTRO).includes(i);
  if (intro) t -= 2;
  t = Math.max(0, t);
  let lo = Math.max(0, t - 1), hi = t + 2;
  if (i <= 2) { lo = 0; hi = 0; }
  return {
    w: size[0], h: size[1], nc, density, shapes, lo, hi,
    axP: i < INTRO.arrow ? 0 : i === INTRO.arrow ? .4 : .25,
    walls: i < INTRO.stool ? 0 : i === INTRO.stool ? 2 : (r() < .55 ? 1 + Math.floor(r() * (1 + 2.5 * prog)) : 0),
    joker: i < INTRO.joker ? 0 : i === INTRO.joker ? 1 : (r() < .3 ? 1 : 0),
    ice: i < INTRO.ice ? 0 : i === INTRO.ice ? 1 : (r() < .4 ? 1 + (r() < .3 ? 1 : 0) : 0),
    forceArrow: i === INTRO.arrow,
  };
}

function gen(levelNo, r) {
  const P = plan(levelNo, r);
  const { w, h, nc } = P;
  let lo = P.lo, hi = P.hi;
  let fallback = null;
  for (let attempt = 0; attempt < 3000; attempt++) {
    if (attempt && attempt % 80 === 0) { lo = Math.max(0, lo - 1); hi++; }
    if (attempt >= 250 && fallback) return fallback;
    const g = new Int16Array(w * h).fill(-1);
    const walls = [];
    for (let k = 0; k < P.walls; k++) {
      const x = 1 + Math.floor(r() * (w - 2)), y = 1 + Math.floor(r() * (h - 2));
      if (g[y * w + x] === -1) { g[y * w + x] = -2; walls.push([x, y]); }
    }
    const blocks = [];
    let filled = 0, fails = 0;
    const target = Math.round((w * h - walls.length) * P.density);
    while (filled < target && blocks.length < 13 && fails < 60) {
      const sh = SHAPES[pick(r, P.shapes)];
      const x = Math.floor(r() * w), y = Math.floor(r() * h);
      if (!sh.every(([dx, dy]) => x + dx < w && y + dy < h && g[(y + dy) * w + x + dx] === -1)) { fails++; continue; }
      sh.forEach(([dx, dy]) => g[(y + dy) * w + x + dx] = blocks.length);
      const bw = Math.max(...sh.map(s => s[0])) + 1, bh = Math.max(...sh.map(s => s[1])) + 1;
      const c = blocks.length < nc ? blocks.length : Math.floor(r() * nc);
      let ax = null;
      if (r() < P.axP && sh.length > 1) ax = bw > bh ? 'h' : bh > bw ? 'v' : (r() < .5 ? 'h' : 'v');
      blocks.push({ c, cells: sh.map(([dx, dy]) => [x + dx, y + dy]), ax, bw, bh, ice: 0 });
      filled += sh.length;
    }
    if (blocks.length < Math.max(2, nc)) continue;
    // Ein Pfeil-Block kann seine Reihe (bzw. Spalte) nie verlassen: es braucht ein Tor genau dort
    if (P.forceArrow && !blocks.some(b => b.ax)) continue;
    // Joker: ein Block einer Farbe, die noch einen zweiten Block hat, wird zum Joker
    if (P.joker) {
      const cand = blocks.filter(b => blocks.filter(o => o.c === b.c).length > 1);
      if (!cand.length) continue;
      pick(r, cand).c = JOKER;
    }
    // Eis: Zahl = wie viele andere Blöcke vorher raus müssen
    for (let k = 0; k < P.ice; k++) {
      const cand = blocks.filter(b => !b.ice);
      const b = pick(r, cand);
      b.ice = 1 + Math.floor(r() * Math.min(3, blocks.length - 1));
    }
    // Tore: pro Farbe eins (bei vielen Blöcken manchmal zwei), ohne Überlappung
    const used = { L: new Set(), R: new Set(), T: new Set(), B: new Set() };
    const gates = [];
    let bad = false;
    for (let c = 0; c < nc && !bad; c++) {
      const mine = blocks.filter(b => b.c === c);
      if (!mine.length) continue;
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
    // Jeder Block braucht mindestens ein Tor, durch das er überhaupt passt
    const fitsGate = (b, g) => {
      if (g.c !== b.c && b.c !== JOKER) return false;
      const minX = Math.min(...b.cells.map(q => q[0])), minY = Math.min(...b.cells.map(q => q[1]));
      if (g.s === 'L' || g.s === 'R') return b.ax !== 'v' && b.bh <= g.n && (b.ax !== 'h' || (minY >= g.p && minY + b.bh <= g.p + g.n));
      return b.ax !== 'h' && b.bw <= g.n && (b.ax !== 'v' || (minX >= g.p && minX + b.bw <= g.p + g.n));
    };
    if (!blocks.every(b => gates.some(g => fitsGate(b, g)))) continue;
    const lv = { w, h, walls, gates, blocks: blocks.map(b => { const o = { c: b.c, cells: b.cells }; if (b.ax) o.ax = b.ax; if (b.ice) o.ice = b.ice; return o; }) };
    const st = makeState(lv);
    const gr = buildGrid(st);
    if (levelNo >= 3 && st.blocks.some(b => exitSides(st, gr, b, b.x, b.y).length)) continue;
    const sol = solve(st, 5000);
    if (!sol) continue;
    const extra = sol.moves - blocks.length;
    lv.par = sol.moves;
    if (extra >= lo && extra <= hi) return lv;
    if (!fallback || Math.abs(extra - P.lo) < Math.abs(fallback.par - fallback.blocks.length - P.lo)) fallback = lv;
  }
  if (fallback) return fallback;
  throw new Error('Kein Level gefunden für ' + levelNo);
}

if (require.main === module || !module.parent) {
  const LV = /const LEVELS = \[\n[\s\S]*?\n\];/;
  const m = html.match(LV);
  const current = m ? JSON.parse(m[0].slice('const LEVELS = '.length, -1)) : [];
  const a = process.argv[2] ? +process.argv[2] : 1, b = process.argv[3] ? +process.argv[3] : process.argv[2] ? a : TOTAL;
  const out = [];
  for (let i = 1; i <= TOTAL; i++) {
    if ((i < a || i > b) && current[i - 1]) { out.push(current[i - 1]); continue; }
    const t0 = Date.now();
    const lv = gen(i, rng(4242 + i * 7919));
    out.push(encodeLevel(lv));
    console.log(`Level ${i}: ${lv.w}x${lv.h}, ${lv.blocks.length} Blöcke, Ziel ${lv.par} Züge (${Date.now() - t0} ms)`);
  }
  html = html.replace(LV, () => 'const LEVELS = [\n' + out.map(l => JSON.stringify(l)).join(',\n') + '\n];');
  fs.writeFileSync(HTML, html);
  console.log(out.length + ' Level in index.html geschrieben.');
}
module.exports = { gen, rng, plan, encodeLevel }; // für eigene Skripte
