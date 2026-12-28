// ふり返りのための短い手順さがし。画面を止めないように、専用の worker で動かす。
// 底を D にした持ち方で、クロス、クロス + 1 ペア、クロス + 2 ペアの短い手順を探す。
(root => {
  'use strict';
  if (typeof importScripts === 'function') importScripts('cube.js');
  const C = root.Cube;
  const FACES = [...'URDLFB'], AXIS = [0, 1, 0, 1, 2, 2];   // 後ろの面ほど後回し: 同じ長さなら F と B の少ないものが先に見つかる
  const NAMES = FACES.flatMap(f => [f, f + '2', f + "'"]);
  const ROT = ['', 'y', 'y2', "y'"];
  const CROSS = 12 * 11 * 10 * 9 * 16, LATE = {};
  const now = () => performance.now();

  // ---- 駒の置き場所と向き ----
  const flat = st => C.facelets(st).flat();
  const label = () => { const st = C.solved(); let n = 0; for (const q of st) for (const s of q.st) s.c = n++; return st; };
  let geo = null;
  function pieces() {
    if (geo) return geo;
    const at = C.solved(); for (const q of at) for (const s of q.st) s.c = q.p.join();
    const byPos = new Map(); flat(at).forEach((p, i) => byPos.set(p, [...(byPos.get(p) || []), i]));
    const home = flat(label()), perm = NAMES.map(m => { const to = []; flat(C.apply(label(), m)).forEach((id, i) => { to[id] = i; }); return home.map(id => to[id]); });
    // 置き場所 × 向きの番号と、手ごとの行き先
    const kind = size => {
      const list = [...byPos.values()].filter(v => v.length === size), where = [];
      list.forEach((p, k) => p.forEach((i, o) => { where[i] = k * size + o; }));
      const move = new Uint8Array(18 * 24);
      perm.forEach((to, m) => list.flatMap(p => p.map(i => where[to[i]])).forEach((v, c) => { move[m * 24 + c] = v; }));
      return { list, move };
    };
    const key = st => flat(st).join('');
    // y で持ち替えた向きから見た、同じ手の名前
    const same = ROT.map(r => NAMES.map(m => { const want = key(C.apply(C.apply(C.solved(), m), r)); return NAMES.findIndex(n => key(C.apply(C.apply(C.solved(), r), n)) === want); }));
    return geo = { edge: kind(2), corner: kind(3), same };
  }
  // 持ち方 st での、底のクロスの 4 辺 (緑・赤・青・橙の側) と、右手前の角と辺
  function read(st) {
    const { edge, corner } = pieces(), f = flat(st), c = n => f[n * 9 + 4];
    const find = (kind, colors) => { const k = kind.list.findIndex(p => colors.every(v => p.some(i => f[i] === v))); return k * colors.length + kind.list[k].findIndex(i => f[i] === colors[0]); };
    return { cross: [2, 1, 5, 4].map(s => find(edge, [c(3), c(s)])), corner: find(corner, [c(3), c(2), c(1)]), edge: find(edge, [c(2), c(1)]) };
  }
  const codeOf = e => e[0] + 24 * e[1] + 576 * e[2] + 13824 * e[3];

  // ---- クロスの表 ----
  let base = null;
  function crossTables() {
    if (base) return base;
    const { edge } = pieces(), em = edge.move;
    const two = new Uint16Array(18 * 576);
    for (let m = 0; m < 18; m++) for (let x = 0; x < 576; x++) two[m * 576 + x] = em[m * 24 + x % 24] + 24 * em[m * 24 + (x / 24 | 0)];
    const rank = new Int32Array(24 ** 4).fill(-1), code = new Int32Array(CROSS);
    for (let c = 0, n = 0; c < rank.length; c++) {
      const a = c % 24 >> 1, b = (c / 24 | 0) % 24 >> 1, d = (c / 576 | 0) % 24 >> 1, e = c / 13824 >> 1;
      if (a !== b && a !== d && a !== e && b !== d && b !== e && d !== e) { rank[c] = n; code[n++] = c; }
    }
    const xm = new Int32Array(CROSS * 18);
    for (let r = 0; r < CROSS; r++) { const lo = code[r] % 576, hi = code[r] / 576 | 0; for (let m = 0; m < 18; m++) xm[r * 18 + m] = rank[two[m * 576 + lo] + 576 * two[m * 576 + hi]]; }
    const goal = rank[codeOf(read(C.solved()).cross)], dist = new Uint8Array(CROSS).fill(255), queue = new Int32Array(CROSS);
    let head = 0, tail = 0; dist[goal] = 0; queue[tail++] = goal;
    while (head < tail) {
      const s = queue[head++], d = dist[s] + 1;
      for (let m = 0; m < 18; m++) { const t = xm[s * 18 + m]; if (dist[t] === 255) { dist[t] = d; queue[tail++] = t; } }
    }
    return base = { rank, xm, dist, goal, states: tail };
  }
  // 最短のうち、B を使わず F の少ないものを 1 つ
  function solveCross(st) {
    const { rank, xm, dist } = crossTables(), memo = new Map(), cost = m => FACES[m / 3 | 0] === 'B' ? 100 : FACES[m / 3 | 0] === 'F' ? 1 : 0;
    const go = s => {
      if (!dist[s]) return { sum: 0, moves: [] };
      let v = memo.get(s); if (v) return v;
      for (let m = 0; m < 18; m++) {
        const t = xm[s * 18 + m]; if (dist[t] !== dist[s] - 1) continue;
        const next = go(t), sum = next.sum + cost(m);
        if (!v || sum < v.sum) v = { sum, moves: [NAMES[m], ...next.moves] };
      }
      memo.set(s, v); return v;
    };
    return go(rank[codeOf(read(st).cross)]).moves;
  }

  // ---- クロス × 角、クロス × 辺の表 (右手前の 1 か所ぶん。ほかの口は持ち替えて読む) ----
  let extra = null;
  // そろった形からの手数。SEEN 手までを正確に調べ、それより遠いものはまとめて SEEN + 1 にする
  // (下限として使うので答えは変わらない。全部調べると、スマホで表づくりに何秒もかかる)
  const SEEN = 6;
  function spread(goal, move) {
    const { xm } = crossTables(), d = new Uint8Array(CROSS * 24).fill(SEEN + 1);
    d[goal] = 0;
    for (let depth = 0; depth < SEEN; depth++) for (let s = d.indexOf(depth); s >= 0; s = d.indexOf(depth, s + 1)) {
      const r = s / 24 | 0, c = s - r * 24;
      for (let m = 0; m < 18; m++) { const t = xm[r * 18 + m] * 24 + move[m * 24 + c]; if (d[t] > SEEN) d[t] = depth + 1; }
    }
    return d;
  }
  function pairTables() {
    if (extra) return extra;
    const { edge, corner } = pieces(), { goal } = crossTables(), home = read(C.solved());
    return extra = { cxc: spread(goal * 24 + home.corner, corner.move), cxe: spread(goal * 24 + home.edge, edge.move) };
  }

  // ---- 深さを 1 ずつ増やして探す ----
  // slots: いっしょにそろえる口の持ち替えの番号。始まりの形は starts[k]
  function find(starts, sets, max, deadline) {
    const { xm, rank } = crossTables(), { cxc, cxe } = pairTables(), { edge, corner, same } = pieces(), em = edge.move, cm = corner.move;
    const path = [], stack = new Int32Array((max + 1) * 6);
    let nodes = 0, slots = null;
    const dfs = (depth, left, last) => {
      if (!(++nodes & 1023) && now() > deadline) throw LATE;
      const n = slots.length, from = depth * n * 3, to = from + n * 3;
      for (let m = 0; m < 18; m++) {
        const face = m / 3 | 0;
        if (face === last || AXIS[face] === AXIS[last] && face < last) continue;
        let j = 0;
        for (; j < n; j++) {
          const q = same[slots[j]][m], r = xm[stack[from + j * 3] * 18 + q], c = cm[q * 24 + stack[from + j * 3 + 1]], e = em[q * 24 + stack[from + j * 3 + 2]];
          if (cxc[r * 24 + c] >= left || cxe[r * 24 + e] >= left) break;
          stack[to + j * 3] = r; stack[to + j * 3 + 1] = c; stack[to + j * 3 + 2] = e;
        }
        if (j < n) continue;
        path[depth] = m;
        if (left === 1 || dfs(depth + 1, left - 1, face)) return true;
      }
      return false;
    };
    const first = starts.map(s => [rank[codeOf(s.cross)], s.corner, s.edge]);
    const bound = set => Math.max(...set.map(k => { const [r, c, e] = first[k]; return Math.max(cxc[r * 24 + c], cxe[r * 24 + e]); }));
    for (let len = 1; len <= max; len++) for (const set of sets) {
      if (bound(set) > len) continue;
      slots = set; set.forEach((k, j) => stack.set(first[k], j * 3)); path.length = 0;
      if (dfs(0, len, -1)) return path.map(m => NAMES[m]);
    }
    return null;
  }

  const ONE = [[0], [1], [2], [3]], TWO = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  const framesOf = held => ROT.map(r => read(C.apply(C.clone(held), r)));
  // 見つかった順に知らせる。budget ミリ秒を超えたら、そこで打ち切る
  function run(held, emit, budget = 3000) {
    const t0 = now(), deadline = t0 + budget;
    emit({ cross: solveCross(held) });
    try {
      pairTables();
      if (now() > deadline) throw LATE;
      const starts = framesOf(held), x = find(starts, ONE, 8, deadline);
      if (x) emit({ x });
      const xx = find(starts, TWO, 9, deadline);
      if (xx) emit({ xx });
    } catch (e) { if (e !== LATE) throw e; emit({ late: true }); }
    emit({ done: true, ms: now() - t0 });
  }

  if (typeof importScripts === 'function') onmessage = e => { const { id, st, budget } = e.data; run(st, msg => postMessage({ id, ...msg }), budget); };
  // 試験で使う
  else root.SmartSolve = { run, solveCross, crossTables, pairTables, find, framesOf, read, NAMES };
})(typeof window !== 'undefined' ? window : self);
