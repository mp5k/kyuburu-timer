// 持ち方: 1 本の間、キューブのどの面を上・前にして持っていたかを、傾きの生の値 (rec.q) から読む。
// 順に追わず、1 本全体をまとめて解く。1. ふだんの傾きを全体で合わせる 2. 重力で上を決める 3. 24 の向きのどれにいたかを、いちばん無理のない道のりで決める
// 4. R をよく使う向きを前とする (1 本だけで決め手が弱いときは、続けて解いた回の前の方角も使う)。動画 6 回分と見比べて決めた (2026-12-29)。
(root => {
  'use strict';
  const C = root.Cube, K = root.Smart.core, ROT = ['', 'y', 'y2', "y'"];
  // 1 目盛りの長さ / 動きを広げる時間 (ミリ秒)、向きを変える費用、ずれの上限 (度)、クロスのあと底が下でないときの費用
  const STEP = 50, EASE = 200, MOVE = 9, CAP = 70, DOWN = .35;
  // 前を決める点 (手 1 つあたり)、近い回とみなす秒数、決まったとみなす点の差
  const USE = { R: 3, U: 1, L: 1, F: 1, D: 0, B: -2 }, NEAR = 900, SURE = .2;

  // ---- 四元数 [x, y, z, w] ----
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const conj = q => [-q[0], -q[1], -q[2], q[3]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const unit = q => { const n = Math.hypot(...q) || 1; return q.map(v => v / n); };
  const deg = d => 2 * Math.acos(Math.min(1, Math.abs(d))) * 180 / Math.PI;
  const axis = (i, a) => { const q = [0, 0, 0, Math.cos(a * Math.PI / 360)]; q[i] = Math.sin(a * Math.PI / 360); return q; };
  const spin = (q, v) => mul(mul(q, [...v, 0]), conj(q)).slice(0, 3);
  const ALL = (() => { const g = [0, 1, 2].flatMap(i => [axis(i, 90), axis(i, -90)]), l = [[0, 0, 0, 1]]; for (let k = 0; k < l.length; k++) for (const q of g) { const p = mul(q, l[k]); if (!l.some(v => deg(dot(v, p)) < 1)) l.push(p); } return l; })();
  // HAND[向き][色] = その色の面が、手の中でどの面か (番号は色と同じ並び。0 上 1 右 2 前 3 下 4 左 5 後ろ)
  const HAND = ALL.map(q => K.NORMALS.map(n => { const v = spin(q, n); return K.NORMALS.findIndex(m => m[0] * v[0] + m[1] * v[1] + m[2] * v[2] > .9); }));
  const indexOf = h => HAND.findIndex(v => v.join() === h.join());
  const NAMED = ['x', 'y', 'z'].flatMap((n, i) => [[n, axis(i, -90)], [n + "'", axis(i, 90)], [n + '2', axis(i, 180)]]);
  const FAR = ALL.map(a => ALL.map(b => { const d = deg(dot(a, b)); return d < 1 ? 0 : d > 100 ? MOVE * 1.4 : MOVE; }));
  // 上を軸に横へ 90 度ずつ回したときの、向きの番号の行き先
  const TURN = [0, 1, 2, 3].map(k => ALL.map(a => { const p = mul(axis(1, 90 * k), a); return ALL.findIndex(b => deg(dot(b, p)) < 1); }));

  // ---- 傾きの記録 ----
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function unpack(s) {
    const out = [], two = i => B64.indexOf(s[i]) * 64 + B64.indexOf(s[i + 1]); let t = 0;
    for (let i = 0; i + 8 <= s.length; i += 8) { t += two(i) * 10; const v = [2, 4, 6].map(j => two(i + j) / 2047 - 1); out.push([t, unit([...v, Math.sqrt(Math.max(0, 1 - v[0] * v[0] - v[1] * v[1] - v[2] * v[2]))])]); }
    return out;
  }
  // 一定の間隔に直す。記録は動いたときだけなので、間があいたら前の向きのままでいて、最後の EASE で移る
  function grid(raw, end) {
    const out = []; let k = 0;
    for (let t = 0; t <= end; t += STEP) {
      while (k + 1 < raw.length && raw[k + 1][0] <= t) k++;
      const [ta, a] = raw[k], next = raw[k + 1]; let q = a;
      if (next) { const from = Math.max(ta, next[0] - EASE); if (t > from) { const u = (t - from) / (next[0] - from), s = dot(a, next[1]) < 0 ? -1 : 1; q = unit(a.map((v, i) => v + (next[1][i] * s - v) * u)); } }
      out.push(q);
    }
    return out;
  }
  // ふだんの傾き: 24 の向きのどれかにいちばんよく重なる、手の座標。いくつかの所から始めて、少しずつ動かして合わせる
  function fit(g) {
    const pick = n => { const s = Math.max(1, Math.floor(g.length / n)); return g.filter((_, i) => i % s === 0); };
    const cost = (h, l) => { const c = conj(h); let sum = 0; for (const q of l) { const r = mul(c, q); let m = 0; for (const a of ALL) { const d = Math.abs(dot(r, a)); if (d > m) m = d; } sum += Math.min(45, deg(m)); } return sum / l.length; };
    const climb = (h, l, steps) => { let c = cost(h, l); for (const st of steps) for (let r = 0; r < 6; r++) { let moved = false; for (let i = 0; i < 3; i++) for (const d of [-st, st]) { const n = mul(h, axis(i, d)), e = cost(n, l); if (e < c - 1e-6) { h = n; c = e; moved = true; } } if (!moved) break; } return { h, c }; };
    const few = pick(40), many = pick(150), seeds = [0, 30, 60].flatMap(y => [0, 25, 50].map(x => mul(axis(1, y), axis(0, x))));
    return seeds.map(h => climb(h, few, [16, 8])).sort((a, b) => a.c - b.c).slice(0, 3).map(v => climb(v.h, many, [8, 4, 2, 1])).sort((a, b) => a.c - b.c)[0];
  }
  // 向きの道のり。top は、cross を過ぎたあとに上へ来るはずの色
  function walk(g, h, top, cross) {
    const c = conj(h), back = []; let S = new Array(24).fill(0);
    g.forEach((q, k) => {
      const r = mul(c, q), late = k * STEP > cross, n = new Array(24), from = new Array(24);
      for (let i = 0; i < 24; i++) {
        let v = S[i], at = i; for (let j = 0; j < 24; j++) { const s = S[j] + FAR[j][i]; if (s < v) { v = s; at = j; } }
        const d = Math.min(CAP, deg(dot(r, ALL[i]))) / 45; n[i] = v + d * d + (late && HAND[i][top] !== 0 ? DOWN : 0); from[i] = at;
      }
      S = n; back.push(from);
    });
    const out = new Array(g.length); let i = S.indexOf(Math.min(...S));
    for (let k = g.length - 1; k >= 0; k--) { out[k] = i; i = back[k][i]; }
    return out;
  }

  // ---- 1 本を読む ----
  const memo = new Map();
  const atOf = rec => +rec.k.split('|')[1] || 0;
  // 前の向きの 4 つの候補まで。読めなければ null
  function raw(rec) {
    const key = `${rec.k}|${rec.m.length}`; if (memo.has(key)) return memo.get(key);
    let out = null;
    try {
      const pts = typeof rec.q === 'string' && /^333\|/.test(rec.k) ? unpack(rec.q) : [], end = rec.t[rec.t.length - 1], a = K.analyze(rec), cross = a.res.at[0];
      if (pts.length >= 8 && end > 3000 && isFinite(cross)) {
        const g = grid(pts, end), f = fit(g), top = (a.res.b + 3) % 6;
        // 手の座標の上が、重力の上にいちばん近い取り方
        const h = ALL.map(q => mul(f.h, q)).reduce((x, y) => spin(y, [0, 1, 0])[1] > spin(x, [0, 1, 0])[1] ? y : x);
        const way = walk(g, h, top, cross ? rec.t[cross - 1] : 0), at = t => way[Math.max(0, Math.min(way.length - 1, Math.round((t - 100) / STEP)))];
        const front = spin(h, [0, 0, 1]), yaw = Math.atan2(front[0], front[2]) * 180 / Math.PI, toks = a.toks;
        // 手の座標を横に k 回すと、向きの番号は TURN[-k] へ移る。前の方角は 90k 度ずれる
        out = { rec, a, way, g, h, off: f.c, cand: [0, 1, 2, 3].map(k => {
          const to = TURN[(4 - k) % 4]; let s = 0; toks.forEach((m, i) => { s += USE[K.FACES[HAND[to[at(rec.t[i])]][K.FACES.indexOf(m.m)]]]; });
          return { k, to, yaw: yaw + 90 * k, s: s / toks.length };
        }) };
      }
    } catch (e) { out = null; }
    memo.set(key, out); if (memo.size > 40) memo.delete(memo.keys().next().value);
    return out;
  }
  const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  // { way: 目盛りごとの向き, turns: [[時刻, 'y']…], y(時刻): 底を下にした持ち方の番号, face(時刻, 面) } 。決め手が弱ければ null。
  // list は近い回を探す記録の一覧 (省くと、この端末の記録)
  const done = new Map();
  function read(rec, list) {
    if (!rec || !rec.q || rec.x) return null;
    if (!list && done.has(rec.k)) return done.get(rec.k);
    const v = raw(rec); let out = null;
    if (v) {
      const near = (list || K.readMoves()).filter(r => r.k !== rec.k && r.q && !r.x && Math.abs(atOf(r) - atOf(rec)) < NEAR).sort((a, b) => Math.abs(atOf(a) - atOf(rec)) - Math.abs(atOf(b) - atOf(rec))).slice(0, 3).map(raw).filter(Boolean);
      const rank = l => { const o = l.slice().sort((a, b) => b.p - a.p); return { best: o[0], gap: o[0].p - o[1].p }; };
      let r = rank(v.cand.map(c => ({ c, p: c.s })));
      if (r.gap < SURE * 2 && near.length) r = rank(v.cand.map(c => ({ c, p: (c.s + near.reduce((s, n) => s + n.cand.reduce((x, y) => apart(x.yaw, c.yaw) < apart(y.yaw, c.yaw) ? x : y).s, 0)) / (1 + near.length) })));
      if (r.gap >= SURE) out = make(v, r.best.c);
    }
    if (!list && out) { done.set(rec.k, out); if (done.size > 60) done.delete(done.keys().next().value); }
    return out;
  }
  function make({ rec, a, way, g, h }, { to, k }) {
    const b = a.res.b, tilt = K.TILT[b];
    // 底を下にした 4 つの持ち方 (smartstops.js の ROT と同じ番号) が、どの向きか
    const flat = ROT.map(r => { const h = []; C.apply(C.apply(C.solved(), tilt), r).forEach(q => { if (q.st.length === 1) h[q.st[0].c] = K.NORMALS.findIndex(n => n.join() === q.st[0].n.join()); }); return indexOf(h); });
    const path = way.map(i => to[i]), ys = []; let last = -1;
    // 傾けている間は、その前の持ち方のままとみなす
    for (const i of path) { const y = flat.indexOf(i); if (y >= 0) last = y; ys.push(last); }
    const first = ys.find(y => y >= 0) ?? 0; for (let i = 0; i < ys.length && ys[i] < 0; i++) ys[i] = first;
    const slot = t => Math.max(0, Math.min(ys.length - 1, Math.round(t / STEP))), turns = [];
    for (let i = 1; i < ys.length; i++) if (ys[i] !== ys[i - 1]) turns.push([i * STEP, ROT[(ys[i] - ys[i - 1] + 4) % 4]]);
    const [cross, f2l] = a.res.at, from = cross ? rec.t[cross - 1] : 0, till = isFinite(f2l) ? rec.t[f2l - 1] : Infinity;
    // 底を下にして置いたキューブを、そのときの手の中の傾きへ回す四元数
    const hand = mul(axis(1, -90 * k), conj(h)), rest = conj(ALL[flat[0]]);
    const lean = t => { const p = Math.max(0, Math.min(g.length - 1, t / STEP)), i = Math.floor(p), q = g[i], n = g[Math.min(i + 1, g.length - 1)], s = dot(q, n) < 0 ? -1 : 1; return mul(mul(hand, unit(q.map((v, j) => v + (n[j] * s - v) * (p - i)))), rest); };
    // 時刻 s から t までの持ち替えの名前 (なければ '')
    const at = t => path[slot(t - 100)], change = (s, t) => { const d = mul(ALL[t], conj(ALL[s])), one = NAMED.find(([, q]) => deg(dot(q, d)) < 1); if (one) return one[0]; if (deg(dot(d, [0, 0, 0, 1])) < 1) return ''; for (const [x, p] of NAMED) for (const [y, q] of NAMED) if (deg(dot(mul(q, p), d)) < 1) return `${x} ${y}`; return ''; }, regrip = (s, t) => change(at(s), at(t));
    // 芯の回転を分けた傾き。toks は再生の手順。使うときに 1 回だけ求める
    let parts = null; const split = toks => parts || (parts = slices(rec, a, toks, q => mul(mul(hand, q), rest)));
    let text = null; const names = toks => text || (text = naming(rec, a, toks, split(toks), change));
    return { path, tilt: lean, split, names, regrip, turns, f2l: turns.filter(v => v[0] > from && v[0] <= till).length, y: t => ys[slot(t)], face: (t, f) => K.FACES[HAND[path[slot(t - 100)]][K.FACES.indexOf(f)]] };
  }

  // ---- 中段の回し ----
  // M などを回すと、傾きの部品のある芯も一緒に回る。手の動きと芯の回転を分けて、再生で手の側を揺らさないようにする。
  // 反対の面がほぼ同時に同じ向きへ回った 2 手 (M・E・S) と、1 手と芯の回転 (r などの 2 層回し) を候補にし、
  // 芯の回転とみなすと手の動きがいちばん小さくなる組を、1 本全体から選ぶ
  const PAIR = 120, LEAD = 120, LAG = 260, WIDE = 30, KEEP = 40, FINE = 25, BLUR = 80;
  const far = (a, b) => deg(dot(a, b));
  // { list: [{ i, n, axis, layers, a(度), late }] 芯が回った手, still(時刻): 芯の回転を除いた手の傾き, core(i): i 手目の前までの芯の回転 }
  function slices(rec, a, toks, lean) {
    const cand = [], at = i => rec.t[a.moves[i].to], M = i => C.MOVES[toks[i].m];
    for (let i = 0; i < toks.length; i++) {
      const [ax, lay, dir] = M(i), y = toks[i + 1] && M(i + 1), q = v => (v % 4 + 4) % 4;
      const pair = y && y[0] === ax && y[1][0] === -lay[0] && at(i + 1) - at(i) <= PAIR && q(dir * toks[i].k) === q(y[2] * toks[i + 1].k), n = pair ? 2 : 1;
      cand.push({ i, n, axis: ax, layers: pair ? [0] : [0, -lay[0]], a: -90 * dir * toks[i].k, from: rec.t[a.moves[i].from] - LEAD, to: at(i + n - 1) + LAG }); i += n - 1;
    }
    const pts = unpack(rec.q).map(([t, q]) => [t, lean(q)]);
    let beam = [{ on: [], cost: 0, last: null, h: [] }], c = 0;
    // その組での、時刻 t の芯の回転。途中の手は進み具合が分からないので、手の動きがいちばん小さくなる所とみなす
    const near = (s, t, q) => {
      const live = []; let A = [0, 0, 0, 1]; for (const e of s.on) if (e.to <= t) A = mul(A, axis(e.axis, e.a)); else live.push(e);
      let best = null; for (let p = 0; p <= live.length * 4; p++) { let B = A; live.forEach((e, j) => { B = mul(B, axis(e.axis, e.a * Math.max(0, Math.min(1, p / 4 - j)))); }); const h = mul(q, conj(B)), d = s.last ? far(h, s.last) : 0; if (!best || d < best.d) best = { h, d }; }
      return best;
    };
    for (const [t, q] of pts) {
      while (c < cand.length && cand[c].from <= t) { const e = cand[c++]; beam = beam.flatMap(s => [s, { ...s, on: [...s.on, e], cost: s.cost + (e.n === 2 ? 0 : WIDE) }]); }
      beam = beam.map(s => { const b = near(s, t, q); return { on: s.on, cost: s.cost + b.d, last: b.h, h: [...s.h, [t, b.h]] }; }).sort((x, y) => x.cost - y.cost).slice(0, KEEP);
    }
    const { on, h } = beam[0], end = rec.t[rec.t.length - 1], raw = [], wide = Math.ceil(3 * BLUR / FINE); let k = 0, was = h[0][1];
    const ks = Array.from({ length: 2 * wide + 1 }, (_, i) => Math.exp(-(((i - wide) * FINE / BLUR) ** 2) / 2));
    // 記録は 5 度より動いたときだけ。間があいたら最後の EASE で移り、前後をならして急な動き出しをなくす
    for (let t = 0; t <= end + FINE; t += FINE) {
      while (k + 1 < h.length && h[k + 1][0] <= t) k++;
      const [ta, p] = h[k], next = h[k + 1]; let q = p;
      if (next) { const from = Math.max(ta, next[0] - EASE); if (t > from) { const u = (t - from) / (next[0] - from), s = dot(p, next[1]) < 0 ? -1 : 1; q = unit(p.map((v, i) => v + (next[1][i] * s - v) * u)); } }
      if (dot(was, q) < 0) q = q.map(v => -v); raw.push(was = q);
    }
    const soft = raw.map((_, i) => unit(ks.reduce((s, w, j) => { const q = raw[Math.max(0, Math.min(raw.length - 1, i + j - wide))]; return s.map((v, m) => v + q[m] * w); }, [0, 0, 0, 0])));
    const still = t => { const p = Math.max(0, Math.min(soft.length - 1, t / FINE)), i = Math.floor(p), n = soft[Math.min(i + 1, soft.length - 1)]; return unit(soft[i].map((v, j) => v + (n[j] - v) * (p - i))); };
    return { list: on, still, end, core: i => on.reduce((A, e) => e.i + e.n <= i ? mul(A, axis(e.axis, e.a)) : A, [0, 0, 0, 1]) };
  }

  // 手順の文字。芯の回転を除いた手の向きで名前を付けるので、M などは 1 つの文字になり、そのあとの手の名前もずれない。
  // [{ i, n, turn: 前の持ち替え, t }] 。n は、まとめた手の数
  const SLICE = { L: ['M', -1], R: ['M', 1], D: ['E', -1], U: ['E', 1], F: ['S', -1], B: ['S', 1] }, FAT = { L: 'r', R: 'l', D: 'u', U: 'd', F: 'b', B: 'f' };
  function naming(rec, a, toks, S, regrip) {
    const g = []; for (let t = 0; t <= S.end; t += STEP) g.push(S.still(t));
    const way = walk(g, [0, 0, 0, 1], 0, isFinite(a.res.at[0]) && a.res.at[0] ? rec.t[a.res.at[0] - 1] : Infinity), at = t => way[Math.max(0, Math.min(way.length - 1, Math.round((t - 100) / STEP)))], out = []; let last = null;
    for (let i = 0; i < toks.length;) {
      const e = S.list.find(v => v.i === i), n = e ? e.n : 1, o = at(rec.t[a.moves[i].to]), k = toks[i].k, v = spin(S.core(i), K.NORMALS[K.FACES.indexOf(toks[i].m)]), f = K.NORMALS.findIndex(m => m[0] * v[0] + m[1] * v[1] + m[2] * v[2] > .9), face = K.FACES[HAND[o][f]];
      const [m, s] = !e ? [face, 1] : n === 2 ? SLICE[face] : [FAT[face], 1], q = ((k * s) % 4 + 4) % 4;
      out.push({ i, n, turn: last === null ? '' : regrip(last, o), t: m + (q === 2 ? '2' : q === 3 ? "'" : ''), o }); last = o; i += n;
    }
    return out;
  }

  root.SmartHold = { read, axis, mul, conj, math: { raw, HAND, ROT, clear() { memo.clear(); done.clear(); } } };
})(window);
