// 4×4・5×5・メガミンクスなどの練習のもと: 手順を読んで回す仕組み、そろったかの判定、一覧の小さな絵。手順の表は algs.js。
// 状態は puzzles.js の solidState と同じ「マスごとの色」。1 手は {t, n 軸, lo〜hi の層, a 右回りの角度}
(root => {
  'use strict';
  const Z = root.Puzzles, TAU = Math.PI * 2, { sqrt, cos, sin, min, max, abs } = Math;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const l = sqrt(dot(v, v)); return v.map(x => x / l); };
  const spin = (v, k, a) => { const c = cos(a), s = sin(a), d = dot(k, v) * (1 - c); return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d]; };
  const FACE = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 }, MINX = { U: 0, F: 1, R: 2, BR: 3, BL: 4, L: 5, DR: 10 }, FTO = ['U', 'R', 'F', 'L', 'B', 'BL', 'D', 'BR'];
  // 1 手を読む。読めなければ null
  const read = {
    c(P, t, N) {
      let m = /^([xyz])(2?)('?)$/.exec(t); const turns = m => (m[m.length - 2] ? 2 : 1) * (m[m.length - 1] ? -1 : 1) * TAU / 4;
      if (m) return { n: P.faces[{ x: 1, y: 0, z: 2 }[m[1]]], lo: -9, hi: 9, a: turns(m) };
      m = /^([MES])(2?)('?)$/.exec(t); if (m) return { n: P.faces[{ M: 4, E: 3, S: 2 }[m[1]]], lo: 2 / N - 1, hi: 1 - 2 / N, a: turns(m) };
      m = /^(\d?)([URFDLB])(w?)(2?)('?)$/.exec(t) || /^(\d?)([urfdlb])()(2?)('?)$/.exec(t); if (!m) return null;
      const low = m[2] > 'Z', wide = m[3] || low, k = +m[1] || (wide ? 2 : 1); if (k >= N) return null;
      return { n: P.faces[FACE[m[2].toUpperCase()]], lo: 1 - 2 * k / N, hi: wide || k === 1 ? 9 : 1 - 2 * (k - 1) / N, a: turns(m) };
    },
    skewb(P, t) {
      let m = /^([xyz])(2?)('?)$/.exec(t); if (m) return read.c(P, t, 3);
      m = /^([URLB])('?)$/.exec(t); return m && { n: P.moves[m[1]].n, lo: 0, hi: 9, a: (m[2] ? -1 : 1) * TAU / 3 };
    },
    fto(P, t) { const m = /^(BL|BR|[URFLBD])(2?)('?)$/.exec(t); return m && { n: P.moves[m[1]].n, lo: 1 / 3, hi: 9, a: (m[2] ? 2 : 1) * (m[3] ? -1 : 1) * TAU / 3 }; },
    minx(P, t) {
      let m = /^\[([UR])('?)\]$/.exec(t) || /^(y)('?)$/.exec(t); if (m) return { n: P.faces[m[1] === 'R' ? 2 : 0], lo: -9, hi: 9, a: (m[2] ? -1 : 1) * TAU / 5 };
      m = /^(y)2('?)$/.exec(t); if (m) return { n: P.faces[0], lo: -9, hi: 9, a: (m[2] ? -2 : 2) * TAU / 5 };
      m = /^(BR|BL|DR|[URFL])(2?)('?)$/.exec(t); return m && { n: P.faces[MINX[m[1]]], lo: 0.76, hi: 9, a: (m[2] ? 2 : 1) * (m[3] ? -1 : 1) * TAU / 5 };
    }
  };
  const back = t => t[0] === '[' ? t.includes("'") ? t.replace("'", '') : t.replace(']', "']") : t.endsWith("'") ? t.slice(0, -1) : t + "'";
  // FTO の最後の 3 組: 上の面の 3 つの頂点ごとに、上の面と、頂点の向こうの面の [角のマス, となりの三角のマス]。keep は動かさないマス
  function last3(P) {
    const { st, faces: F } = P, u = F[0], vs = st.filter(s => s.f === 0).flatMap(s => s.poly).filter((v, i, l) => l.every(w => dot(w, w) < dot(v, v) + 1e-6) && l.findIndex(w => dot(w, v) > dot(v, v) - 1e-6) === i);
    const pairs = vs.flatMap(v => [0, F.findIndex(n => abs(dot(n, u) + 1 / 3) < 1e-6 && abs(dot(n, v) - 1) < 1e-6)].map(f => ({ v, f, l: st.map((s, i) => i).filter(i => st[i].f === f).sort((a, b) => dot(st[b].c, v) - dot(st[a].c, v)).slice(0, 2) })));
    const tri = new Set(pairs.map(p => p.l[1])), move = new Set(tri); st.forEach((s, i) => { if (dot(s.c, u) > 1 / 3 + 1e-6) move.add(i); });
    return { vs, pairs, tri, move, keep: st.map((s, i) => i).filter(i => !move.has(i)) };
  }
  const cache = {};
  function engine(id) {
    if (cache[id]) return cache[id];
    const P = Z.solid(id), N = id[0] === 'c' ? +id[1] : 0, box = N || id === 'skewb', st = P.st, toks = {}, own = st.map(s => s.f);
    const near = (a, b) => abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) < 1e-4;
    function tok(t) {
      t = t.replace(/[’`]/g, "'"); if (toks[t]) return toks[t]; const m = (read[id] || read.c)(P, t, N); if (!m) return null;
      const perm = st.map((s, i) => { const d = dot(s.c, m.n); if (d <= m.lo + 1e-6 || d >= m.hi - 1e-6) return i; const q = spin(s.c, m.n, -m.a), n = spin(P.faces[s.f], m.n, -m.a); return st.findIndex(x => near(x.c, q) && near(P.faces[x.f], n)); });
      return toks[t] = { t, ...m, perm };
    }
    const words = s => String(s || '').replace(/[()]/g, ' ').split(/\s+/).filter(Boolean);
    // 駒: 同じ層の組み合わせに入るマスの集まり。faces は持っている面
    const map = new Map(); st.forEach((s, i) => { const k = P.cuts.map(([n, d]) => +(dot(s.c, n) > d + 1e-6)).join(''); if (!map.has(k)) map.set(k, []); map.get(k).push(i); });
    const pieces = [...map.values()].map(l => ({ l, faces: l.map(i => st[i].f).sort((a, b) => a - b) })), centers = pieces.filter(p => p.faces.length === 1).flatMap(p => p.l);
    // 同じ面の組の駒をまとめる (4×4 の辺は 2 個で 1 組)
    const slots = Object.values(pieces.filter(p => p.faces.length > 1).reduce((o, p) => { const k = p.faces.join(); (o[k] ||= { faces: p.faces, ps: [] }).ps.push(p.l); return o; }, {}));
    const top = s => dot(s.c, P.faces[0]) > (N ? 1 - 2 / N : 0.76) + 1e-6, up = slots.filter(s => s.ps.every(l => l.some(i => top(st[i])))), low = pieces.filter(p => p.faces.length > 1 && !p.l.some(i => top(st[i]))).flatMap(p => p.l);
    const e = {
      id, last: id === 'fto' && last3(P), P, N, slots, up, low, centers, parse: s => words(s).map(tok).filter(Boolean), reads: s => words(s).every(tok), make: s => e.apply(own.slice(), e.parse(s)), clone: a => a.slice(),
      turn(a, t) { const b = a.slice(); for (let i = 0; i < b.length; i++) a[t.perm[i]] = b[i]; return a; }, apply(a, ts) { for (const t of ts) e.turn(a, t); return a; },
      invert: s => words(s).reverse().map(t => box && /2$/.test(t) ? t : back(t)).join(' '),
      // 持ちかえで終わる手順もあるので、真ん中のマスが自分の面に来る向きに直して見る。直せなければ null
      level(a) { for (const r of e.spins()) { if (centers.every(i => a[i] === own[r[i]])) { const b = a.slice(); a.forEach((v, i) => { b[r[i]] = v; }); return b; } } return null; },
      spins() {
        if (e.all) return e.all; const g = (box ? ['x', 'y'] : ['y', '[R]']).map(t => tok(t).perm), l = [st.map((_, i) => i)], seen = new Set([l[0].join()]);
        for (let i = 0; i < l.length; i++) for (const p of g) { const q = l[i].map(x => p[x]), k = q.join(); if (!seen.has(k)) { seen.add(k); l.push(q); } } return e.all = l;
      },
      home: a => a.every((v, i) => v === own[i]), good: (a, l) => l.every(i => a[i] === own[i]), auf: id === 'skewb' ? ['', 'y', 'y2', "y'"] : id === 'fto' ? ['', 'U', "U'"] : N ? ['', 'U', 'U2', "U'"] : ['', 'U', 'U2', "U2'", "U'"]
    };
    return cache[id] = e;
  }
  // ---- 段階ごとの、そろったかの判定 ----
  const paired = s => a => s.ps.every(l => l.every((i, k) => a[i] === a[s.ps[0][k]]));
  const anyU = (e, a, f) => e.auf.some(u => f(e.apply(a.slice(), e.parse(u))));
  const tops = (e, n) => e.up.filter(s => !n || s.faces.length === n).flatMap(s => s.ps.flatMap(l => l.filter(i => e.P.st[i].f === 0)));
  const RULE = {
    // 辺の組がすべてできた (どこにあってもよい)
    pair: (e, a) => e.slots.filter(s => s.faces.length === 2).every(s => paired(s)(a)),
    // 上の層の辺の向き / 角の向きも / 辺の位置も / 全部
    eo: (e, a) => e.good(a, e.low) && e.up.every(s => paired(s)(a)) && e.good(a, tops(e, 2)), co: (e, a) => RULE.eo(e, a) && e.good(a, tops(e)),
    ep: (e, a) => RULE.co(e, a) && anyU(e, a, b => e.up.filter(s => s.faces.length === 2).every(s => s.ps.every(l => e.good(b, l)))), all: (e, a) => anyU(e, a, e.home), home: (e, a) => e.home(a),
    // FTO: 頂点ごとに、角のマスととなりの三角が、上の色かどうかでそろう / 角と辺がそろう
    pf: (e, a) => e.good(a, e.last.keep) && e.last.pairs.every(({ l: [c, t] }) => (a[c] === 0) === (a[t] === 0)),
    tl: (e, a) => e.good(a, e.last.keep) && anyU(e, a, b => e.good(b, [...e.last.move].filter(i => !e.last.tri.has(i)))),
    // スキューブ: 角と上のセンター
    cap: (e, a) => a.every((v, i) => v === e.P.st[i].f || e.P.st[i].poly.length === 4 && ![0, 3].includes(e.P.st[i].f))
  };
  // その段階が終わったか。a は手順をかけたあとの状態
  const done = (e, rule, a) => {
    if (e.last) return RULE[rule](e, a);   // FTO は面だけを回すので、持ち方は変わらない
    if (e.id !== 'skewb') { const b = e.level(a); return !!b && RULE[rule](e, b); }
    return e.spins().some(r => { const b = a.slice(); a.forEach((v, i) => { b[r[i]] = v; }); return RULE[rule](e, b); });   // スキューブは真ん中のマスも動くので、どの向きかで見る
  };

  // ---- 一覧の小さな絵 ----
  const path = (ctx, l) => { ctx.beginPath(); l.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
  function arrow(ctx, [x0, y0], [x1, y1], s) {
    const t = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - cos(t) * s, y1 - sin(t) * s); ctx.stroke(); path(ctx, [[x1, y1], ...[0.5, -0.5].map(d => [x1 - cos(t + d) * s * 1.35, y1 - sin(t + d) * s * 1.35])]); ctx.fill();
  }
  // 真上から見た上の層。まわりの細い帯は横の面の色。rule が eo・co のときは上の色だけ、ほかは全部の色と、駒の動く先の矢印
  function topView(ctx, e, a, w, h, rule, col, gray, ink) {
    const { P } = e, st = P.st, skewb = e.id === 'skewb', box = e.N || skewb, u = P.faces[0], face = st.filter(s => s.f === 0), sides = P.faces.map((n, f) => f && abs(dot(n, u)) < 0.9 && dot(n, u) > -0.1 ? f : 0).filter(Boolean), out = f => unit([P.faces[f][0], 0, P.faces[f][2]]);
    const apo = max(...face.flatMap(s => s.poly.map(v => dot(v, out(sides[0]))))), R = max(...face.flatMap(s => s.poly.map(v => sqrt(v[0] * v[0] + v[2] * v[2])))), k = min(w, h) / 2 / (box ? 1.3 : R * 1.16), cy = h / 2 + (box ? 0 : R * 0.07 * k), at = (x, z) => [w / 2 + x * k, cy + z * k];
    const flat = rule === 'eo' || rule === 'co', tone = v => flat ? v === 0 ? col[0] : gray : col[v], put = (l, c) => { path(ctx, l); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = c; ctx.lineJoin = 'round'; ctx.lineWidth = 0.8; ctx.stroke(); };
    const pull = (l, d) => { const c = [0, 1].map(j => l.reduce((s, p) => s + p[j], 0) / l.length); return l.map(p => { const q = [p[0] - c[0], p[1] - c[1]], n = max(sqrt(q[0] * q[0] + q[1] * q[1]), 0.01); return [p[0] - q[0] / n * d, p[1] - q[1] / n * d]; }); };
    const edge = st.map((s, i) => [s, i]);
    for (const [s, i] of edge) if (s.f === 0) put(pull(s.poly.map(v => at(v[0], v[2])), 1.5), tone(a[i]));
    for (const f of sides) {
      const o = out(f), t = [o[2], 0, -o[0]], cut = skewb ? 0.1 : e.N ? 1 - 2 / e.N : 0.76;
      for (const [s, i] of edge) if (s.f === f && dot(s.c, u) > cut && (!flat || a[i] === 0)) { const xs = s.poly.filter(v => v[1] > 1 - 1e-4).map(v => dot(v, t)), x0 = min(...xs), x1 = max(...xs), g = 0.045, b = 0.17; put(pull([[x0, apo + g], [x1, apo + g], [x1, apo + g + b], [x0, apo + g + b]].map(([x, d]) => at(o[0] * d + t[0] * x, o[2] * d + t[2] * x)), 0.9), tone(a[i])); }
    }
    if (skewb) {   // 残りのセンター: 横の面の真ん中の色を外側の帯に出し、動く先を矢印で
      if (rule !== 'home') return; ctx.strokeStyle = ctx.fillStyle = ink; ctx.lineWidth = max(1.3, w * 0.026); ctx.lineCap = 'round';
      for (const f of sides) { const i = st.findIndex(s => s.f === f && s.poly.length === 4), o = out(f), q = out(a[i]); if (a[i] !== f) arrow(ctx, at(o[0] * 0.8, o[2] * 0.8), at(q[0] * 0.8, q[2] * 0.8), w * 0.085); } return;
    }
    if (flat) return;
    // 上の回し残しは、動く駒がいちばん少なくなる向きで見る
    const mid = s => { const l = s.ps.flat().filter(i => st[i].f === 0).map(i => st[i].c); return [0, 2].map(j => l.reduce((x, c) => x + c[j], 0) / l.length); };
    const best = e.auf.map(x => { const b = e.apply(a.slice(), e.parse(x)), q = e.parse(e.invert(x))[0]; return e.up.map(s => { const key = s.ps[0].map(i => b[i]).sort((m, n) => m - n).join(), to = e.up.find(z => z.faces.join() === key); return to && to !== s && [s, to].map(z => { const c = mid(z), v = q ? spin([c[0], 0, c[1]], q.n, -q.a) : [c[0], 0, c[1]]; return at(v[0] * 0.94, v[2] * 0.94); }); }).filter(Boolean); }).sort((p, q) => p.length - q.length)[0];
    ctx.strokeStyle = ctx.fillStyle = ink; ctx.lineWidth = max(1.3, w * 0.026); ctx.lineCap = 'round'; for (const [p, q] of best) arrow(ctx, p, q, w * 0.085);
  }
  // 最後の 2 エッジ: 左手前と右手前の辺を、縦の 2 列ずつで見せる
  function pairView(ctx, e, a, w, h, col) {
    const st = e.P.st, bad = [[2, 4], [1, 2]], n = e.N - 2, q = min(h / (n + 0.9), w / 5.4), gap = q * 1.1, y0 = (h - q * n) / 2, x0 = (w - q * 4 - gap) / 2;
    bad.forEach((f, k) => { const s = e.slots.find(x => x.faces.join() === f.join()); for (const l of s.ps) for (const i of l) { const y = Math.round((1 - st[i].c[1]) * e.N / 2 - 0.5) - 1, c = k ? +(st[i].f === 1) : +(st[i].f === 2), x = x0 + k * (q * 2 + gap) + c * q; ctx.fillStyle = col[a[i]]; ctx.beginPath(); ctx.roundRect(x + 0.7, y0 + y * q + 0.7, q - 1.4, q - 1.4, q * 0.2); ctx.fill(); } });
  }
  // FTO の最後の 3 組: 上の面を真ん中に、となりの 3 面を境目で、頂点の向こうの 3 面を頂点で開いて並べる
  function lastView(ctx, e, a, w, h, rule, col, gray) {
    const { st, faces: F } = e.P, u = F[0], flat = v => [v[0], (v[2] * u[1] - v[1] * u[2])], len = p => sqrt(p[0] * p[0] + p[1] * p[1]), out = [];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    st.forEach((s, i) => {
      if (!e.last.move.has(i)) return; const p = e.last.pairs.find(p => p.f && p.f === s.f && p.l.includes(i)), n = F[s.f]; let f = flat;
      if (p) { const v = p.v, d = unit(n.map((x, j) => x - v[j])), t = cross(n, d), o = flat(v), k = len(o), r = [o[0] / k, o[1] / k]; f = q => { const y = q.map((x, j) => x - v[j]), m = dot(y, d) + 0.12, g = dot(y, t); return [o[0] + r[0] * m + r[1] * g, o[1] + r[1] * m - r[0] * g]; }; }
      else if (s.f) { const ax = unit(cross(n, u)), k = 1 / (1 + dot(n, u)), at = n.map((x, j) => (x + u[j]) * k), g = Math.acos(dot(n, u)), o = flat(n), l = len(o); f = q => { const r = flat(spin(q.map((x, j) => x - at[j]), ax, g).map((x, j) => x + at[j])); return [r[0] + o[0] / l * 0.1, r[1] + o[1] / l * 0.1]; }; }
      out.push([s.poly.map(f), rule === 'pf' ? a[i] === 0 ? col[0] : gray : rule === 'tl' && e.last.tri.has(i) ? gray : col[a[i]]]);
    });
    const all = out.flatMap(x => x[0]), lim = j => [min(...all.map(p => p[j])), max(...all.map(p => p[j]))], [x0, x1] = lim(0), [y0, y1] = lim(1), k = min(w / (x1 - x0), h / (y1 - y0)) * 0.97; ctx.lineJoin = 'round';
    for (const [l, c] of out) { const m = [0, 1].map(j => l.reduce((s, p) => s + p[j], 0) / l.length); path(ctx, l.map(p => [0, 1].map(j => (j ? h : w) / 2 + (m[j] + (p[j] - m[j]) * 0.84 - (j ? y0 + y1 : x0 + x1) / 2) * k))); ctx.fillStyle = ctx.strokeStyle = c; ctx.lineWidth = 0.8; ctx.fill(); ctx.stroke(); }
  }
  // 目隠し: 動かす駒 (バッファ) と行き先のほかを消す。a は手順をかける前の状態
  function only(e, a, faces) { const keep = new Set(e.slots.filter(s => faces.includes(s.faces.join())).flatMap(s => s.ps.flat())); return a.map((v, i) => keep.has(i) ? v : -1); }
  root.Drills = { engine, done, only, topView, pairView, lastView, RULE };
  if (typeof module !== 'undefined') module.exports = root.Drills;
})(typeof window === 'undefined' ? globalThis : window);
