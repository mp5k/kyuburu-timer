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
    const at = t => path[slot(t - 100)], regrip = (s, t) => { const d = mul(ALL[at(t)], conj(ALL[at(s)])), one = NAMED.find(([, q]) => deg(dot(q, d)) < 1); if (one) return one[0]; if (deg(dot(d, [0, 0, 0, 1])) < 1) return ''; for (const [x, p] of NAMED) for (const [y, q] of NAMED) if (deg(dot(mul(q, p), d)) < 1) return `${x} ${y}`; return ''; };
    return { path, tilt: lean, regrip, turns, f2l: turns.filter(v => v[0] > from && v[0] <= till).length, y: t => ys[slot(t)], face: (t, f) => K.FACES[HAND[path[slot(t - 100)]][K.FACES.indexOf(f)]] };
  }

  root.SmartHold = { read, math: { raw, HAND, ROT, clear() { memo.clear(); done.clear(); } } };
})(window);
