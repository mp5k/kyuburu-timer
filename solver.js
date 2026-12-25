// 大会と同じ考え方のスクランブル: でたらめな状態をくじ引きで決めてから、そこへ行く手順を探す (スクエア1 と 3×3)。
// 表づくりに少し時間がかかるので、ふだんは worker.js の中で動かす。
(root => {
  'use strict';
  const rnd = n => Math.floor(Math.random() * n), range = n => Array.from({ length: n }, (_, i) => i);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const odd = a => { let k = 0; for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) if (a[j] > a[i]) k ^= 1; return k; };
  // 並べ替えと番号の行き来
  const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
  function rank(p) { let r = 0; const n = p.length; for (let i = 0; i < n; i++) { let c = 0; for (let j = i + 1; j < n; j++) if (p[j] < p[i]) c++; r += c * FACT[n - 1 - i]; } return r; }
  function unrank(r, n) { const left = range(n), p = []; for (let i = n - 1; i >= 0; i--) { const k = Math.floor(r / FACT[i]); r %= FACT[i]; p.push(left.splice(k, 1)[0]); } return p; }
  // from[i] = 動かしたあと i 番の場所に来るものの、前の場所
  const permTable = (from, n = 8) => { const t = new Uint16Array(FACT[n]); for (let r = 0; r < t.length; r++) { const p = unrank(r, n); t[r] = rank(from.map(i => p[i])); } return t; };
  // 表 tables の動きで、start から各番号まで最短で何手か。free は手数に数えない動き
  function spread(size, start, tables, free = []) {
    const d = new Uint8Array(size).fill(255), put = (v, k, out) => { if (d[v] !== 255) return; d[v] = k; out.push(v); for (const t of free) if (d[t[v]] === 255) { d[t[v]] = k; out.push(t[v]); } };
    let now = []; for (const s of start) put(s, 0, now);
    for (let k = 1; now.length; k++) { const next = []; for (const s of now) for (const t of tables) put(t[s], k, next); now = next; }
    return d;
  }

  // ==== スクエア1 ====
  // 上 12 マス・下 12 マス。角は 2 マス (上 0 2 4 6 / 下 9 11 13 15)、辺は 1 マス。数え方は puzzles.js と同じ
  const SQ = [0, 0, 1, 2, 2, 3, 4, 4, 5, 6, 6, 7, 8, 9, 9, 10, 11, 11, 12, 13, 13, 14, 15, 15], CORNERS = [0, 2, 4, 6, 9, 11, 13, 15], EDGES = [1, 3, 5, 7, 8, 10, 12, 14];
  const isC = q => q <= 7 ? q % 2 === 0 : q % 2 === 1;
  const twist = (p, a, b) => p.map((_, i) => i < 12 ? p[(i - a + 24) % 12] : p[12 + (i - b + 24) % 12]);
  const cut = p => [...p.slice(0, 6), ...p.slice(12, 18), ...p.slice(6, 12), ...p.slice(18)];
  let Q = null;
  function sqInit() {
    if (Q) return Q;
    // 形: 12 マスを「辺 1・角の前半 2・角の後半 3」で表す。切れる形 (0 と 6 が角の途中でない) だけを集める
    const layers = [];
    (function go(a) { if (a.length === 12) { layers.push(a); return; } if (a.length < 12) { go([...a, 1]); if (a.length < 11 && a.length !== 5) go([...a, 2, 3]); } })([]);
    const corners = l => l.filter(x => x === 2).length, code = l => l.reduce((s, x) => s * 4 + x, 0);
    const shapes = [], idx = new Map();
    for (const u of layers) for (const d of layers) if (corners(u) + corners(d) === 8) { idx.set(code(u) + ',' + code(d), shapes.length); shapes.push([...u, ...d]); }
    const num = s => idx.get(code(s.slice(0, 12)) + ',' + code(s.slice(12)));
    // 形ごとの動き。角と辺の並びの偶奇がどう変わるかも、形だけで決まる
    const tag = s => { let c = 0, e = 0; const at = []; s.forEach((x, i) => { at.push(x === 1 ? 100 + e++ : x === 2 ? c++ : c - 1); }); return at; };
    const readC = (s, a) => s.flatMap((x, i) => x === 2 ? [a[i]] : []), readE = (s, a) => s.flatMap((x, i) => x === 1 ? [a[i]] : []);
    const next = shapes.map(s => {
      const out = [], at = tag(s), ok = []; for (const o of [0, 12]) ok.push(range(12).filter(k => { const f = i => s[o + (i - k + 12) % 12]; return f(0) !== 3 && f(6) !== 3; }));
      for (const a of ok[0]) for (const b of ok[1]) { const t = cut(twist(s, a, b)), l = cut(twist(at, a, b)); out.push([a, b, num(t) * 2 + (odd(readC(t, l)) ^ odd(readE(t, l)))]); }
      return out;
    });
    // 目標: 上下とも四角で、角と辺の偶奇がそろっている
    const sq = l => [0, 1].some(k => range(12).every(i => l[i] === (k ? [1, 2, 3] : [2, 3, 1])[i % 3]));
    const goal = []; shapes.forEach((s, i) => { if (sq(s.slice(0, 12)) && sq(s.slice(12))) goal.push(i * 2); });
    // そこまであと何回切ればよいか (偶奇は足し算)
    const dist = new Uint8Array(shapes.length * 2).fill(255); goal.forEach(g => { dist[g] = 0; });
    for (let k = 1, more = true; more; k++) { more = false; for (let g = 0; g < dist.length; g++) if (dist[g] === 255 && next[g >> 1].some(([, , to]) => dist[to ^ (g & 1)] === k - 1)) { dist[g] = k; more = true; } }

    // 四角どうしになってから: 角 8 個と辺 8 個の並び。「角角辺」の向きにそろえて数える
    const norm = [...range(4).flatMap(i => [i, i, 10 + i]), ...range(4).flatMap(i => [4 + i, 4 + i, 14 + i])];
    const cor = p => range(8).map(i => p[i < 4 ? 3 * i : 3 * i]), edg = p => range(8).map(i => p[3 * i + 2] - 10);
    const op = f => { const p = f(norm); return [cor(p), edg(p)]; };
    const [tc, te] = op(p => twist(p, 3, 0)), [bc, be] = op(p => twist(p, 0, 3)), [cc, ce0] = op(cut), [, ce1] = op(p => twist(cut(twist(p, 1, 1)), -1, -1));
    const T = [tc, bc, cc].map(f => permTable(f)), E = [te, be, ce0, ce1].map(f => permTable(f));
    const pow = (t, n, r) => { while (n--) r = t[r]; return r; };
    const mv = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let t = 0; t < 2; t++) mv.push({ a, b, t });
    const cm = mv.map(m => { const x = new Uint16Array(40320); for (let r = 0; r < 40320; r++) x[r] = T[2][pow(T[1], m.b, pow(T[0], m.a, r))]; return x; });
    const em = mv.map(m => { const x = new Uint16Array(40320); for (let r = 0; r < 40320; r++) x[r] = E[2 + m.t][pow(E[1], m.b, pow(E[0], m.a, r))]; return x; });
    // そろった状態 (下の段は 1 マスずれている) から、層ごとの回転ちがい 16 通りもゴール
    const home = twist(SQ, 0, -1), hc = rank(cor(home).map(q => CORNERS.indexOf(q))), he = rank(edgOf(home));
    // 層を回すだけのちがい 16 通りはまとめて 1 つに数える (rep = 代表の番号, how = 代表への回し方)
    const turnC = [], turnE = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { turnC.push(range(40320).map(r => pow(T[1], b, pow(T[0], a, r)))); turnE.push(Uint16Array.from({ length: 40320 }, (_, r) => pow(E[1], b, pow(E[0], a, r)))); }
    const rep = new Uint16Array(40320), how = new Uint8Array(40320);
    for (let r = 0; r < 40320; r++) { let best = 40320; for (let k = 0; k < 16; k++) if (turnC[k][r] < best) { best = turnC[k][r]; how[r] = k; } rep[r] = best; }
    const key = (c, e) => rep[c] * 40320 + turnE[how[c]][e];
    // ゴールから 4 回の切りで行ける状態を全部覚えておき、探すときは両側から寄せる。値は「ちょうど何回で行けるか」の印
    const near = new Map(); let edge = [key(hc, he)]; near.set(edge[0], 1);
    for (let k = 1; k <= 4; k++) { const far = new Set(); for (const s of edge) { const c = Math.floor(s / 40320), e = s % 40320; for (let i = 0; i < 32; i++) far.add(key(cm[i][c], em[i][e])); } edge = [...far]; for (const s of edge) near.set(s, (near.get(s) || 0) | 1 << k); }
    return Q = { shapes, num, next, dist, mv, cm, em, key, near, cd: spread(40320, [hc], cm, turnC), ed: spread(40320, [he], em, turnE) };
  }
  const edgOf = p => range(8).map(i => EDGES.indexOf(p[3 * i + 2]));
  const kinds = p => p.map((q, i) => !isC(q) ? 1 : (i % 12 && p[i - 1] === q) ? 3 : 2);
  function sqRandom() {
    const { shapes } = sqInit(), s = shapes[rnd(shapes.length)], c = shuffle(CORNERS.slice()), e = shuffle(EDGES.slice()); let q = 0;
    return { p: s.map(x => x === 1 ? e.pop() : x === 2 ? (q = c.pop()) : q), mid: rnd(2) === 0 };
  }
  // 状態 s をそろえる手順: [[上, 下], …]。1 つごとに切る。最後の 1 つだけは切らない。
  // 切る回数が good 以下の手順が見つかればすぐ返し、なければ候補を長さごとに tries 本くらべていちばん短いもの
  function sqSolve(s, good = 12, tries = 80) {
    const { num, next, dist, mv, cm, em, cd, ed, key, near } = sqInit(), first = [], second = []; let best = null, size = 99, left = 0;
    const c = [], e = []; s.p.forEach((q, i) => { if (!isC(q)) e.push(EDGES.indexOf(q)); else if (kinds1(s.p, i) === 2) c.push(CORNERS.indexOf(q)); });
    const start = num(kinds(s.p)) * 2 + (odd(c) ^ odd(e));
    function two(c, e, n) {
      if (cd[c] > n || ed[e] > n) return false;
      if (n <= 4) { const v = near.get(key(c, e)); if (!v || !(v >> n & 1)) return false; if (!n) return true; }
      const from = rnd(32); for (let j = 0; j < 32; j++) { const i = (from + j) % 32; second.push(mv[i]); if (two(cm[i][c], em[i][e], n - 1)) return true; second.pop(); }
      return false;
    }
    function finish() {
      let p = s.p; for (const [a, b] of first) p = cut(twist(p, a, b));
      const off = o => p[o] === p[o + 1] ? 0 : 1; let oa = off(0), ob = off(12);
      const n = twist(p, -oa, -ob), c = rank(range(8).map(i => CORNERS.indexOf(n[3 * i]))), e = rank(edgOf(n));
      // 真ん中の層は切るたびに入れかわるので、切る回数の偶奇は決まっている
      for (let k = (first.length + (s.mid ? 0 : 1)) & 1; k <= 7 && first.length + k < size; k += 2) {
        second.length = 0; if (!two(c, e, k)) continue;
        const out = first.map(x => x.slice()); for (const m of second) { const t = [3 * m.a + m.t - oa, 3 * m.b + m.t - ob]; out.push(t); p = cut(twist(p, ...t)); oa = ob = m.t; }
        for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) if (twist(p, a, b).every((q, i) => q === SQ[i])) { size = first.length + k; best = [...out, [a, b]]; return; }
        throw Error('sq1');
      }
    }
    function one(g, n) {
      if (!n) { if (!(g >> 1 << 1 === g && dist[g] === 0)) return; finish(); left--; return; }
      const l = next[g >> 1], from = rnd(l.length); for (let j = 0; j < l.length && size > good && left > 0; j++) { const [a, b, to] = l[(from + j) % l.length], v = to ^ (g & 1); if (dist[v] > n - 1 || (first.length && !a && !b)) continue; first.push([a, b]); one(v, n - 1); first.pop(); }
    }
    for (let n = dist[start]; size > good && (!best || n < dist[start] + 3); n++) { left = tries; one(start, n); }
    return best;
  }
  const kinds1 = (p, i) => (i % 12 && p[i - 1] === p[i]) ? 3 : 2;
  function sq1() {
    for (;;) {
      const s = sqRandom(), sol = sqSolve(s), n = x => { const v = ((-x % 12) + 12) % 12; return v > 6 ? v - 12 : v; }; if (sol.length < 6) continue;
      const inv = sol.reverse().map(([a, b]) => [n(a), n(b)]);
      return inv.map(([a, b], i) => (a || b ? `(${a},${b})` : '') + (i < inv.length - 1 ? '/' : '')).join(' ').trim();
    }
  }

  // ==== 3×3 (二段階で解く) ====
  // 角: 0 URF 1 UFL 2 ULB 3 UBR 4 DFR 5 DLF 6 DBL 7 DRB / 辺: 0 UR 1 UF 2 UL 3 UB 4 DR 5 DF 6 DL 7 DB 8 FR 9 FL 10 BL 11 BR
  // 90 度回しの、i 番の場所に来るものの前の場所 (cp, ep) と、向きの変わり方 (co, eo)
  const FACES = 'URFDLB', BASE = [
    { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: 0 },
    { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: 0 },
    { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: 1 },
    { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: 0 },
    { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: 0 },
    { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: 1 }];
  const turn3 = (c, f) => { const b = BASE[f]; return { cp: b.cp.map(i => c.cp[i]), co: b.cp.map((i, k) => (c.co[i] + b.co[k]) % 3), ep: b.ep.map(i => c.ep[i]), eo: b.ep.map((i, k) => c.eo[i] ^ (b.eo && b.ep[k] !== k ? 1 : 0)) }; };
  const move3 = (c, m) => { for (let i = 0; i <= m % 3; i++) c = turn3(c, m / 3 | 0); return c; };
  const digits = (r, n, k) => { const a = []; let t = 0; for (let i = 0; i < n - 1; i++) { a.push(r % k); t += r % k; r = Math.floor(r / k); } a.push((k - t % k) % k); return a; };
  const number = (a, k) => { let r = 0; for (let i = a.length - 2; i >= 0; i--) r = r * k + a[i]; return r; };
  const SLICE = [], SLICE_AT = new Map(); for (let m = 0; m < 4096; m++) { let k = 0; for (let i = 0; i < 12; i++) k += m >> i & 1; if (k === 4) { SLICE_AT.set(m, SLICE.length); SLICE.push(m); } }
  const sliceOf = ep => SLICE_AT.get(ep.reduce((m, e, i) => e > 7 ? m | 1 << i : m, 0)), HOME = SLICE_AT.get(0xf00);
  const P2 = [0, 1, 2, 9, 10, 11, 4, 7, 13, 16]; // 後半で使う動き: U D は全部、ほかの面は 180 度だけ
  let C = null;
  function cubeInit() {
    if (C) return C;
    const z8 = range(8), z12 = range(12), o8 = z8.map(() => 0), o12 = z12.map(() => 0);
    // 90 度の表を作ってから、くり返して 180 度と 270 度を足す
    const table = (n, make, read) => { const t = new Uint16Array(n * 18); for (let r = 0; r < n; r++) { const c = make(r); for (let f = 0; f < 6; f++) t[r * 18 + f * 3] = read(turn3(c, f)); }
      for (let r = 0; r < n; r++) for (let f = 0; f < 6; f++) { const a = t[r * 18 + f * 3], b = t[a * 18 + f * 3]; t[r * 18 + f * 3 + 1] = b; t[r * 18 + f * 3 + 2] = t[b * 18 + f * 3]; } return t; };
    const tw = table(2187, r => ({ cp: z8, co: digits(r, 8, 3), ep: z12, eo: o12 }), c => number(c.co, 3));
    const fl = table(2048, r => ({ cp: z8, co: o8, ep: z12, eo: digits(r, 12, 2) }), c => number(c.eo, 2));
    const sl = table(495, r => { let a = 8, b = 0; return { cp: z8, co: o8, ep: z12.map(i => SLICE[r] >> i & 1 ? a++ : b++), eo: o12 }; }, c => sliceOf(c.ep));
    const from = P2.map(m => move3({ cp: z8, co: o8, ep: z12, eo: o12 }, m));
    const cp = from.map(c => permTable(c.cp)), ep = from.map(c => permTable(c.ep.slice(0, 8))), sp = from.map(c => permTable(c.ep.slice(8).map(i => i - 8), 4));
    // 2 つの番号の組ごとに、あと最低何手か
    const prune = (na, nb, a0, b0, moves, A, B) => { const d = new Uint8Array(na * nb).fill(255); let now = [a0 * nb + b0]; d[now[0]] = 0;
      for (let k = 1; now.length; k++) { const next = []; for (const s of now) { const a = s / nb | 0, b = s % nb; for (let m = 0; m < moves; m++) { const v = A(a, m) * nb + B(b, m); if (d[v] === 255) { d[v] = k; next.push(v); } } } now = next; } return d; };
    const slm = (b, m) => sl[b * 18 + m], spm = (b, m) => sp[m][b];
    return C = { tw, fl, sl, cp, ep, sp, pt: prune(2187, 495, 0, HOME, 18, (a, m) => tw[a * 18 + m], slm), pf: prune(2048, 495, 0, HOME, 18, (a, m) => fl[a * 18 + m], slm),
      pc: prune(40320, 24, 0, 0, 10, (a, m) => cp[m][a], spm), pe: prune(40320, 24, 0, 0, 10, (a, m) => ep[m][a], spm) };
  }
  function cubeRandom() {
    const cp = shuffle(range(8)), ep = shuffle(range(12)); if (odd(cp) !== odd(ep)) [ep[0], ep[1]] = [ep[1], ep[0]];
    return { cp, ep, co: digits(rnd(2187), 8, 3), eo: digits(rnd(2048), 12, 2) };
  }
  // 状態 c をそろえる手順 (0〜17 の番号の並び)。from と to は、最初と最後に使わない軸 (0 UD / 1 RL / 2 FB)
  function cubeSolve(c, max = 21, from = -1, to = -1) {
    const { tw, fl, sl, cp, ep, sp, pt, pf, pc, pe } = cubeInit(), path = [], order = shuffle(range(18)), order2 = shuffle(range(10)); let seen = 0, lim = max;
    // 同じ面は続けない。向かい合う面は U→D の順だけにする
    const skip = (f, last) => last >= 0 && (f === last || f + 3 === last);
    const fits = () => to < 0 || !path.length || (path[path.length - 1] / 3 | 0) % 3 !== to;
    function two(a, b, s, n, last) {
      if (pc[a * 24 + s] > n || pe[b * 24 + s] > n) return false;
      if (!n) return a === 0 && b === 0 && s === 0 && fits();
      for (const i of order2) { const f = P2[i] / 3 | 0; if (skip(f, last)) continue; if (!path.length && f % 3 === from) continue; path.push(P2[i]); if (two(cp[i][a], ep[i][b], sp[i][s], n - 1, f)) return true; path.pop(); }
      return false;
    }
    function one(t, e, s, n, last) {
      if (pt[t * 495 + s] > n || pf[e * 495 + s] > n) return false;
      if (!n) {
        if (++seen > 20000 && lim === max) lim += 2;
        let q = c; for (const m of path) q = move3(q, m);
        const a = rank(q.cp), b = rank(q.ep.slice(0, 8)), k = rank(q.ep.slice(8).map(i => i - 8)), least = Math.max(pc[a * 24 + k], pe[b * 24 + k]);
        for (let d = least; d <= Math.min(10, lim - path.length); d++) if (two(a, b, k, d, last)) return true;
        return false;
      }
      for (const m of order) { const f = m / 3 | 0; if (skip(f, last) || (!path.length && f % 3 === from)) continue; path.push(m); if (one(tw[t * 18 + m], fl[e * 18 + m], sl[s * 18 + m], n - 1, f)) return true; path.pop(); }
      return false;
    }
    for (let n = 0; ; n++) if (one(number(c.co, 3), number(c.eo, 2), sliceOf(c.ep), n, -1)) return path.slice();
  }
  const word = m => FACES[m / 3 | 0] + ['', '2', "'"][m % 3];
  // start と end は、スクランブルの最初と最後に使わない軸
  function three(start = -1, end = -1) {
    for (;;) { const sol = cubeSolve(cubeRandom(), 21, end, start); if (sol.length > 1) return sol.reverse().map(m => word(m - m % 3 + 2 - m % 3)).join(' '); }
  }

  // ==== 4×4 ====
  // 公式ソフトで先に作った手順 (four.txt) を、24 通りの向きと左右の鏡で 48 通りに読みかえる。1 文字が 1 手
  const SYM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZa', WIDE = ['Uw', 'Rw', 'Fw'];
  // 全体を U・R・F の向きに 90 度回したとき、面 0〜5 がどこへ行くか
  const SPIN = [[0, 2, 4, 3, 5, 1], [5, 1, 0, 2, 4, 3], [1, 3, 2, 4, 0, 5]];
  function fourMoves(line, view = [0, 1, 2, 3, 4, 5], mirror = false) {
    let at = view.slice(); const out = [];
    for (const ch of line) {
      const v = SYM.indexOf(ch); let f = v / 3 | 0, q = v % 3; const wide = f > 5; f = wide ? f - 6 : f;
      if (mirror) { f = f === 1 ? 4 : f === 4 ? 1 : f; q = 2 - q; }
      const g = at[f]; out.push((wide ? WIDE[g % 3] : FACES[g]) + ['', '2', "'"][q]);
      // Lw は「Rw と、全体の持ちかえ」と同じ。持ちかえのぶん、このあとの面を読みかえる
      if (wide && g > 2) for (let i = 0; i <= q; i++) at = at.map(x => SPIN[g - 3][x]);
    }
    return out.join(' ');
  }
  const VIEWS = (() => { const all = [[0, 1, 2, 3, 4, 5]], seen = new Set([all[0].join()]); for (const v of all) for (const s of SPIN) { const n = v.map(x => s[x]); if (!seen.has(n.join())) { seen.add(n.join()); all.push(n); } } return all; })();
  const four = line => fourMoves(line, VIEWS[rnd(24)], rnd(2) === 1);

  const api = { four, fourMoves, VIEWS, SYM, three, cubeInit, cubeRandom, cubeSolve, turn3, word, sq1, sqRandom, sqSolve, sqInit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Solver = api;
})(typeof window !== 'undefined' ? window : globalThis);
