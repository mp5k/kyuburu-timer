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

  // ---- FTO (面が回る正八面体) ----
  // 面は符号の 3 つ組、頂点は軸の両端。手前の頂点は z。面を 1 つおきに 2 組 (U F BR BL / R L B D) に分けると、あとの組だけを回す間は、
  // 辺は自分の面の中を回るだけ、角はとなりの三角 2 枚と一緒に動く。そこで 1. D の面の辺と三角 2. 残りの面の辺と三角、角と三角の組 3. あとの組だけで仕上げ、の順に解く
  const FTO_NAMES = ['U', 'F', 'BR', 'BL', 'R', 'L', 'B', 'D'], FTO_FACES = [[1, 1, 1], [-1, -1, 1], [1, -1, -1], [-1, 1, -1], [1, -1, 1], [-1, 1, 1], [1, 1, -1], [-1, -1, -1]];
  let FT = null;
  function ftoInit() {
    if (FT) return FT;
    const F = FTO_FACES, V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // 面 f の先から見て時計回りに 120 度
    const rot = (f, v) => { const n = F[f], u = v.map((x, i) => x * n[i]), w = f < 4 ? [u[1], u[2], u[0]] : [u[2], u[0], u[1]]; return w.map((x, i) => x * n[i]); };
    const same = (a, b) => a.every((x, i) => x === b[i]), at = v => V.findIndex(q => same(q, v)), face = v => F.findIndex(q => same(q, v));
    const edges = [], tri = [[], []];   // 辺 [あとの組の面, はじめの組の面]。三角 [面, 近い頂点]
    for (let f = 4; f < 8; f++) for (let g = 0; g < 4; g++) if (dot(F[f], F[g]) === 1) edges.push([f, g]);
    F.forEach((n, f) => V.forEach((v, i) => { if (dot(n, v) === 1) tri[f >> 2].push([f, i]); }));
    // 行き先の表。m = 面 * 2 + (0 時計回り / 1 反時計回り)
    const both = one => F.flatMap((_, f) => { const p = one(f), q = p.map((_, i) => p.indexOf(i)); return [p, q]; });
    const find = (l, a, b) => l.findIndex(p => p[0] === a && p[1] === b);
    const cp = both(f => V.map((v, i) => dot(F[f], v) === 1 ? at(rot(f, v)) : i));
    const ref = V.map(v => F.findIndex(n => dot(n, v) === 1)), flip = F.map((_, f) => V.map((v, i) => dot(F[f], v) === 1 && face(rot(f, F[ref[i]])) !== ref[at(rot(f, v))] ? 1 : 0));
    const ep = both(f => edges.map(([a, b], i) => a === f || b === f ? find(edges, ...[face(rot(f, F[a])), face(rot(f, F[b]))].sort((x, y) => y - x)) : i));
    const tp = tri.map(l => both(f => l.map(([a, v], i) => dot(F[f], V[v]) === 1 && dot(F[f], F[a]) > 0 ? find(l, face(rot(f, F[a])), at(rot(f, V[v]))) : i)));
    const move = (a, p) => { const b = a.slice(); for (let i = 0; i < a.length; i++) b[p[i]] = a[i]; return b; };
    const turnC = (a, m) => { const f = m >> 1, b = a.slice(); for (let i = 0; i < 6; i++) { const j = cp[m][i]; b[j] = a[i] ^ flip[f][m & 1 ? j : i]; } return b; };   // 値 = 駒 * 2 + 向き
    // start から届く形に番号をふる。next[番号 * 16 + 手]
    const ALL = [...Array(16).keys()], LATE = ALL.slice(8), MID = [0, 1, ...LATE];
    function walk(start, step, ms) {
      const key = a => String.fromCharCode(...a), idx = new Map([[key(start), 0]]), list = [start], next = [];
      for (let i = 0; i < list.length; i++) for (const m of ms) { const b = step(list[i], m), k = key(b); let j = idx.get(k); if (j === undefined) { idx.set(k, j = list.length); list.push(b); } next[i * 16 + m] = j; }
      return { list, next: Int32Array.from({ length: list.length * 16 }, (_, i) => next[i] ?? -1), of: a => idx.get(key(a)) };
    }
    const kinds = tri.map(l => l.map(t => t[0])), home = edges.map((_, i) => i);
    // 辺は、同じ面の 3 つを順ぐりに読み替えたものを同じ形とみなす。from より前の駒は 12 (どれでもよい)
    const canon = (a, from) => { const s = Array(4).fill(-1); return a.map((v, i) => { if (v < from || v === 12) return 12; const k = v / 3 | 0; if (s[k] < 0) s[k] = v % 3; return k * 3 + (v - s[k] + 3) % 3; }); };
    // 順ぐりの並びが、面を時計回りに回したときの並びと同じ向きになるように、駒の番号をふり直す
    const label = Array(12); for (let f = 4; f < 8; f++) { let i = edges.findIndex(e => e[0] === f); for (let n = 0; n < 3; n++) { label[i] = (f - 4) * 3 + n; i = ep[f * 2][i]; } }
    const C = walk([0, 2, 4, 6, 8, 10], turnC, ALL), P = walk(kinds[0].map(k => +(k === 0)), (a, m) => move(a, tp[0][m]), ALL);
    const E1 = walk(canon(label, 9), (a, m) => canon(move(a, ep[m]), 9), ALL), T1 = walk(kinds[1].map(k => +(k === 7)), (a, m) => move(a, tp[1][m]), ALL);
    const E2 = walk(canon(label, 0), (a, m) => canon(move(a, ep[m]), 0), MID), T2 = walk(kinds[1], (a, m) => move(a, tp[1][m]), MID), E3 = walk(label, (a, m) => move(a, ep[m]), LATE);
    // 2 つの番号の組の、goals からの残り手数
    function table(A, B, goals, ms) {
      const n = B.list.length, d = new Uint8Array(A.list.length * n).fill(99), q = new Int32Array(d.length); let end = 0;
      for (const g of goals) if (d[g] === 99) { d[g] = 0; q[end++] = g; }
      for (let i = 0; i < end; i++) { const a = q[i] / n | 0, b = q[i] % n; for (const m of ms) { const j = A.next[a * 16 + m] * n + B.next[b * 16 + m]; if (d[j] === 99) { d[j] = d[q[i]] + 1; q[end++] = j; } } }
      return d;
    }
    const nP = P.list.length, first = table(E1, T1, [0], ALL), second = table(E2, T2, [0], MID), last = table(C, E3, [0], LATE);
    // 角と、ある 1 色の三角 3 枚。あとの組だけで届く形のどれかまでの手数
    const pair = [0, 1, 2, 3].map(k => {
      const p0 = P.of(kinds[0].map(v => +(v === k))), seen = new Set([p0]), goals = [p0]; for (let i = 0; i < goals.length; i++) { const c = goals[i] / nP | 0, p = goals[i] % nP; for (const m of LATE) { const j = C.next[c * 16 + m] * nP + P.next[p * 16 + m]; if (!seen.has(j)) { seen.add(j); goals.push(j); } } }
      return table(C, P, goals, MID);
    });
    return FT = { edges, kinds, label, move, ep, tp, canon, C, P, E1, T1, E2, T2, E3, first, second, last, pair, ALL, LATE, MID };
  }
  // でたらめな状態。角は届く形から、辺は偶数回の入れ替えだけ、三角は並べ放題
  function ftoRandom() {
    const X = ftoInit(), mix = l => { const a = l.slice(); let odd = 0; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); if (j !== i) { [a[i], a[j]] = [a[j], a[i]]; odd ^= 1; } } return [a, odd]; };
    const [e, odd] = mix(X.label); if (odd) [e[0], e[1]] = [e[1], e[0]];
    return { c: rnd(X.C.list.length), e, t: X.kinds.map(k => mix(k)[0]) };
  }
  const ftoTurn = (X, s, m) => ({ c: X.C.next[s.c * 16 + m], e: X.move(s.e, X.ep[m]), t: s.t.map((t, i) => X.move(t, X.tp[i][m])) });
  function ftoSolve(s) {
    const X = ftoInit(), { C, P, E1, T1, E2, T2, E3, first, second, last, pair, ALL, MID, LATE } = X, nT1 = T1.list.length, nT2 = T2.list.length, nP = P.list.length, nE3 = E3.list.length, run = [];
    // 向かいの面 (0-7、1-5、2-4…) は順番を問わないので、片方の順だけ試す
    const OPP = FTO_FACES.map(f => FTO_FACES.findIndex(g => g.every((v, i) => v === -f[i]))), skip = (m, prev) => prev >= 0 && (m >> 1 === prev || OPP[m >> 1] === prev && prev > (m >> 1));
    const starts = [];
    const one = (e, t, left, prev) => {
      if (first[e * nT1 + t] > left) return;
      if (!left) { starts.push(run.slice()); return; }
      for (const m of ALL) { if (skip(m, prev)) continue; run.push(m); one(E1.next[e * 16 + m], T1.next[t * 16 + m], left - 1, m >> 1); run.pop(); }
    };
    const e1 = E1.of(X.canon(s.e, 9)), t1 = T1.of(s.t[1].map(k => +(k === 7)));
    for (let n = 0; starts.length < 400; n++) one(e1, t1, n, -1);
    const cand = starts.map(l => { const q = l.reduce((a, m) => ftoTurn(X, a, m), s); return { l, q, a: E2.of(X.canon(q.e, 0)) * nT2 + T2.of(q.t[1]), p: [0, 1, 2, 3].map(k => P.of(q.t[0].map(v => +(v === k)))) }; });
    const two = (c, a, p0, p1, p2, p3, left, prev) => {
      if (second[a] > left || pair[0][c * nP + p0] > left || pair[1][c * nP + p1] > left || pair[2][c * nP + p2] > left || pair[3][c * nP + p3] > left) return false;
      if (!left) return true;
      const e = a / nT2 | 0, t = a % nT2;
      for (const m of MID) { if (skip(m, prev)) continue; run.push(m); if (two(C.next[c * 16 + m], E2.next[e * 16 + m] * nT2 + T2.next[t * 16 + m], P.next[p0 * 16 + m], P.next[p1 * 16 + m], P.next[p2 * 16 + m], P.next[p3 * 16 + m], left - 1, m >> 1)) return true; run.pop(); }
      return false;
    };
    for (let n = 0; ; n++) for (const v of cand) {
      if (v.l.length > n) continue; run.length = 0;
      if (!two(v.q.c, v.a, ...v.p, n - v.l.length, v.l.length ? v.l[v.l.length - 1] >> 1 : -1)) continue;
      const out = [...v.l, ...run], end = run.reduce((a, m) => ftoTurn(X, a, m), v.q); let c = end.c, e = E3.of(end.e), left;
      while ((left = last[c * nE3 + e])) { const m = LATE.find(m => last[C.next[c * 16 + m] * nE3 + E3.next[e * 16 + m]] === left - 1); out.push(m); c = C.next[c * 16 + m]; e = E3.next[e * 16 + m]; }
      return out;
    }
  }
  const ftoWord = l => l.map(m => FTO_NAMES[m >> 1] + (m & 1 ? "'" : '')).join(' ');
  // 同じ面が続いたら 1 手にまとめる
  const ftoTidy = l => l.reduce((o, m) => { const p = o[o.length - 1]; if (p === undefined || p >> 1 !== m >> 1) o.push(m); else { o.pop(); if (p === m) o.push(m ^ 1); } return o; }, []);
  function fto() { for (;;) { const l = ftoTidy(ftoSolve(ftoRandom())); if (l.length > 1) return ftoWord(l.reverse().map(m => m ^ 1)); } }

  const api = { fto, ftoInit, ftoRandom, ftoSolve, ftoTurn, ftoWord, four, fourMoves, VIEWS, SYM, three, cubeInit, cubeRandom, cubeSolve, turn3, word, sq1, sqRandom, sqSolve, sqInit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Solver = api;
})(typeof window !== 'undefined' ? window : globalThis);
