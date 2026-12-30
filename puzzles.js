// いろいろな種目: スクランブルを作る・その状態を計算する・描く。
// 立体のパズルはどれも「多面体の面を、回す層の境目の平面で切ったもの」として作るので、展開図も 3D も同じ計算で描ける。
(root => {
  'use strict';
  const TAU = Math.PI * 2, { sin, cos, sqrt, abs, max, min } = Math;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => mul(a, 1 / sqrt(dot(a, a)));
  // 軸 n のまわりに a だけ回す (n の先から見て反時計回りが正)
  const spin = (v, n, a) => add(add(mul(v, cos(a)), cross(n, v), sin(a)), n, dot(n, v) * (1 - cos(a)));
  const center = p => mul(p.reduce((s, v) => add(s, v), [0, 0, 0]), 1 / p.length);
  const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];

  // ---- 種目 (tribox Contest と同じ 14 種目と、2027 年から公式になる FTO) ----
  // mean: 3 回の平均で競う / noInsp: 下見なし / moves: タイムではなく手数 / solo: 今日の 1 問には出さない
  const EVENTS = [
    { id: '333', p: 'c3', ja: '3×3', en: '3×3' }, { id: '222', p: 'c2', ja: '2×2', en: '2×2' }, { id: '444', p: 'c4', ja: '4×4', en: '4×4' }, { id: '555', p: 'c5', ja: '5×5', en: '5×5' },
    { id: '666', p: 'c6', ja: '6×6', en: '6×6', mean: true }, { id: '777', p: 'c7', ja: '7×7', en: '7×7', mean: true },
    { id: '333oh', p: 'c3', ja: '片手', en: 'One-handed' }, { id: '333bf', p: 'c3', ja: '目隠し', en: 'Blindfolded', mean: true, noInsp: true }, { id: '333fm', p: 'c3', ja: '最少手数', en: 'Fewest moves', mean: true, noInsp: true, moves: true },
    { id: 'minx', p: 'minx', ja: 'メガミンクス', en: 'Megaminx' }, { id: 'pyram', p: 'pyram', ja: 'ピラミンクス', en: 'Pyraminx' }, { id: 'skewb', p: 'skewb', ja: 'スキューブ', en: 'Skewb' }, { id: 'sq1', p: 'sq1', ja: 'スクエア1', en: 'Square-1' }, { id: 'fto', p: 'fto', ja: 'FTO', en: 'FTO', solo: true }, { id: 'clock', p: 'clock', ja: 'クロック', en: 'Clock' }
  ];
  const EV = Object.fromEntries(EVENTS.map(e => [e.id, e]));
  // 段階ごとのタイムの区切り: [日本語, 英語, 開く練習 (data.js・kits.js の番号)]。数秒で終わるクロックと、タイムのない最少手数にはない
  const cfop = [['クロス', 'Cross', 0], ['F2L', 'F2L', 1], ['OLL', 'OLL', 2], ['PLL', 'PLL', 3]], layers = [['センター', 'Centers'], ['エッジ', 'Edges'], ['3×3', '3×3']];
  const STAGES = {
    333: cfop, '333oh': cfop, 222: [['1 面', 'Face'], ['OLL', 'OLL', 4], ['PBL', 'PBL', 5]], 444: [layers[0], [...layers[1], 11], layers[2]], 555: [layers[0], [...layers[1], 13], layers[2]], 666: [layers[0], [...layers[1], 11], layers[2]], 777: [layers[0], [...layers[1], 13], layers[2]], '333bf': [['覚える', 'Memo'], ['回す', 'Solve', 20]],
    minx: [['星', 'Star'], ['F2L', 'F2L'], ['側面', 'S2L'], ['最後の層', 'Last layer', 14]], pyram: [['1 段目', 'First'], ['最後の 3 辺', 'Last 3', 6]], skewb: [['1 面', 'Layer'], ['残り', 'Last', 18]],
    sq1: [['形', 'Shape', 7], ['上下', 'Layers', 8], ['角', 'Corners', 9], ['辺', 'Edges', 10]],
    fto: [['前半', 'First part'], ['最後の 3 組', 'Last 3 triples', 24]]
  };

  // ---- 立体のパズル ----
  const CUBE = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];   // U R F D L B
  const CUBE_NET = [{ root: 2, r: [1, 0, 0], u: [0, 1, 0], kids: [[0, 2], [3, 2], [1, 2], [4, 2], [5, 1]] }];
  const DEFS = {
    skewb() {
      // 動く軸は 4 つの角。白が上、緑が手前のとき、手前右上の角は動かない
      const ax = { U: [-1, 1, -1], R: [1, -1, -1], L: [-1, -1, 1], B: [-1, -1, -1] }, moves = {};
      for (const k in ax) moves[k] = { n: unit(ax[k]), d: 0, a: TAU / 3 };
      return { faces: CUBE, cuts: [...Object.values(ax), [1, 1, 1]].map(n => [unit(n), 0]), moves, net: CUBE_NET };
    },
    pyram() {
      const h = sqrt(8) / 3, f = a => [h * sin(a), 1 / 3, h * cos(a)], faces = [f(0), f(-TAU / 3), f(TAU / 3), [0, -1, 0]];   // F L R D
      const ax = { U: mul(faces[3], -1), L: mul(faces[2], -1), R: mul(faces[1], -1), B: mul(faces[0], -1) }, moves = {};
      for (const k in ax) { moves[k] = { n: ax[k], d: 1 / 3, a: TAU / 3 }; moves[k.toLowerCase()] = { n: ax[k], d: 5 / 3, a: TAU / 3 }; }
      return { faces, cuts: Object.values(moves).map(m => [m.n, m.d]), moves, net: [{ root: 0, r: [1, 0, 0], u: unit(add([0, 1, 0], faces[0], -1 / 3)), kids: [[1, 0], [2, 0], [3, 0]] }] };
    },
    // 面が回る正八面体。4 つの面が集まる角が手前で、白が上・緑が下に見える持ち方 (大会の規則 12f)
    fto() {
      const a = sqrt(2 / 3), b = sqrt(1 / 3), four = z => [[0, a, z], [a, 0, z], [0, -a, z], [-a, 0, z]], [U, R, F, L] = four(b), [B, BR, D, BL] = four(-b), moves = {}, names = { U, R, F, L, B, BL, D, BR };
      for (const k in names) moves[k] = { n: names[k], d: 1 / 3, a: TAU / 3 };
      return { faces: Object.values(names), cuts: Object.values(moves).map(m => [m.n, m.d]), moves, halves: 4 };
    },
    minx() {
      const f = i => [2 / sqrt(5) * sin(i * TAU / 5), 1 / sqrt(5), 2 / sqrt(5) * cos(i * TAU / 5)], up = [0, 1, 0];
      const top = [up, f(0), f(1), f(2), f(3), f(4)], faces = [...top, ...top.map(n => mul(n, -1))];   // U F R BR BL L / D B DBL DL DR DBR
      const d = 0.76, moves = { U: { n: up, d, a: TAU / 5 }, 'R+': { n: faces[11], d: -d, a: TAU * 2 / 5 }, 'D+': { n: faces[6], d: -d, a: TAU * 2 / 5 } };
      const flat = (n, v) => unit(add(v, n, -dot(v, n)));
      return { faces, cuts: faces.map(n => [n, d]), moves, net: [{ root: 0, r: [1, 0, 0], u: [0, 0, -1], kids: [1, 2, 3, 4, 5].map(i => [i, 0]) }, { root: 6, r: [1, 0, 0], u: flat(faces[6], [0, 0, 1]), kids: [7, 8, 9, 10, 11].map(i => [i, 6]) }] };
    }
  };
  function cubeDef(n) {
    const moves = {}, cuts = [];
    'URFDLB'.split('').forEach((c, i) => { for (let k = 1; k < n; k++) moves[c + k] = { n: CUBE[i], d: 1 - 2 * k / n, a: TAU / 4 }; });
    for (let i = 0; i < 3; i++) for (let k = 1; k < n; k++) cuts.push([CUBE[i], 1 - 2 * k / n]);
    return { faces: CUBE, cuts, moves, net: CUBE_NET };
  }

  // 凸多角形を平面 n·x = d で 2 つに切る
  function split(poly, n, d) {
    const s = poly.map(v => dot(v, n) - d), A = [], B = [];
    if (s.every(x => x > -1e-7) || s.every(x => x < 1e-7)) return [poly];
    poly.forEach((v, i) => {
      const j = (i + 1) % poly.length;
      if (s[i] > -1e-7) A.push(v); if (s[i] < 1e-7) B.push(v);
      if (s[i] * s[j] < -1e-14 && abs(s[i]) > 1e-7 && abs(s[j]) > 1e-7) { const p = add(v, add(poly[j], v, -1), s[i] / (s[i] - s[j])); A.push(p); B.push(p); }
    });
    return [A, B];
  }
  // 面 i の多角形: ほかの 2 面との交点のうち、立体の表面にあるもの
  function outline(faces, i) {
    const n = faces[i], pts = [];
    for (let j = 0; j < faces.length; j++) for (let k = j + 1; k < faces.length; k++) {
      const c = cross(faces[j], faces[k]), det = dot(n, c); if (j === i || k === i || abs(det) < 1e-6) continue;
      const p = mul(add(add(c, cross(faces[k], n)), cross(n, faces[j])), 1 / det);
      if (faces.every(f => dot(f, p) < 1 + 1e-6) && !pts.some(q => dot(add(p, q, -1), add(p, q, -1)) < 1e-6)) pts.push(p);
    }
    const u = unit(add(pts[0], n, -1)), v = cross(n, u);
    return pts.sort((a, b) => Math.atan2(dot(a, v), dot(a, u)) - Math.atan2(dot(b, v), dot(b, u)));
  }
  const cache = {};
  function solid(id) {
    if (cache[id]) return cache[id];
    const def = id[0] === 'c' ? cubeDef(+id[1]) : DEFS[id](), st = [], R = {};
    def.faces.forEach((n, f) => { for (const poly of def.cuts.reduce((ps, [cn, cd]) => ps.flatMap(p => split(p, cn, cd)), [outline(def.faces, f)])) st.push({ f, poly, c: center(poly) }); });
    // 1 手ごとの並べ替え: 回した先にあるマスを探す (時計回り)
    for (const k in def.moves) {
      const m = def.moves[k];
      R[k] = st.map((s, i) => { if (dot(s.c, m.n) <= m.d + 1e-6) return i; const q = spin(s.c, m.n, -m.a), n = spin(def.faces[s.f], m.n, -m.a); return st.findIndex(t => dot(def.faces[t.f], n) > 1 - 1e-6 && abs(t.c[0] - q[0]) + abs(t.c[1] - q[1]) + abs(t.c[2] - q[2]) < 1e-5); });
    }
    return cache[id] = { ...def, st, perm: R, order: k => id === 'minx' ? 5 : Math.round(TAU / def.moves[k].a), size: max(...st.flatMap(s => s.poly.map(v => sqrt(dot(v, v))))) };
  }
  const turn = (a, perm) => { const b = a.slice(); for (let i = 0; i < a.length; i++) b[perm[i]] = a[i]; return b; };

  // 手順を [動きの名前, 回数] に読む。読めないものは捨てる
  function read(id, scr) {
    const out = [];
    for (const t of String(scr || '').replace(/[’`]/g, "'").split(/\s+/)) {
      let m;
      if (id === 'minx') { if ((m = /^([RD])(\+\+|--)$/.exec(t))) out.push([m[1] + '+', m[2] === '++' ? 1 : 4]); else if ((m = /^U(2?)('?)$/.exec(t))) out.push(['U', (m[1] ? 2 : 1) * (m[2] ? 4 : 1)]); }
      else if (id === 'fto') { if ((m = /^(BL|BR|[URFLBD])('?)$/.exec(t))) out.push([m[1], m[2] ? 2 : 1]); }
      else if (id === 'pyram' || id === 'skewb') { if ((m = (id === 'pyram' ? /^([ULRBulrb])('?)$/ : /^([ULRB])('?)$/).exec(t))) out.push([m[1], m[2] ? 2 : 1]); }
      else if ((m = /^(\d?)([URFDLBurfdlb])(w?)(2?)('?)$/.exec(t))) { const n = +id[1], k = m[1] ? +m[1] : m[3] || m[2] > 'Z' ? 2 : 1; if (k < n) out.push([m[2].toUpperCase() + k, (m[4] ? 2 : 1) * (m[5] ? 3 : 1)]); }
    }
    return out;
  }
  function solidState(id, scr) {
    const P = solid(id); let a = P.st.map(s => s.f);
    for (const [k, n] of read(id, scr)) for (let i = 0; i < n % P.order(k); i++) a = turn(a, P.perm[k]);
    return a;
  }

  // ---- 小さいパズルは、でたらめな状態を選んでから、そこへ行く手順を探す (大会と同じ考え方) ----
  // 状態を「角の位置」「角の向き」のような小さな表に分け、それぞれの残り手数を枝刈りに使う
  const SMALL = {
    c2: { gen: ['U1', 'R1', 'F1'], len: 11, least: 4, views: P => { const id = s => (s.c[0] > 0) + (s.c[1] > 0) * 2 + (s.c[2] > 0) * 4 + 1; return [P.st.map(id), P.st.map(s => s.f % 3 === 0 ? 1 : 0)]; } },
    pyram: { gen: ['U', 'L', 'R', 'B'], len: 9, least: 5, views: P => { const n = s => ['U', 'L', 'R', 'B'].filter(k => dot(s.c, P.moves[k].n) > 1 / 3).length, tip = s => ['u', 'l', 'r', 'b'].some(k => dot(s.c, P.moves[k].n) > 5 / 3); return [P.st.map((s, i) => n(s) === 2 ? i + 1 : 0), P.st.map((s, i) => n(s) === 1 && !tip(s) ? i + 1 : 0)]; } },
    skewb: { gen: ['U', 'R', 'L', 'B'], len: 11, least: 7, views: P => { const c = s => s.poly.length === 4, o = s => Math.sign(s.c[0] * s.c[1] * s.c[2]); return [P.st.map((s, i) => c(s) ? i + 1 : 0), P.st.map((s, i) => !c(s) && o(s) > 0 ? i + 1 : 0), P.st.map((s, i) => !c(s) && o(s) < 0 ? i + 1 : 0)]; } }
  };
  const tables = {};
  function table(id) {
    if (tables[id]) return tables[id];
    const P = solid(id), S = SMALL[id], mv = [];
    S.gen.forEach((k, g) => { let q = P.st.map((_, i) => i); for (let n = 1; n < P.order(k); n++) { q = q.map(i => P.perm[k][i]); mv.push({ g, k, n, q: q.slice() }); } });
    const views = S.views(P).map(first => {
      const key = a => String.fromCharCode(...a), idx = new Map([[key(first), 0]]), list = [first], dist = [0], next = [];
      for (let i = 0; i < list.length; i++) { const row = []; for (const m of mv) { const b = turn(list[i], m.q), s = key(b); let j = idx.get(s); if (j === undefined) { j = list.length; idx.set(s, j); list.push(b); dist.push(dist[i] + 1); } row.push(j); } next.push(row); }
      return { dist, next };
    });
    return tables[id] = { mv, views };
  }
  // ちょうど len 手でそろう手順
  function solve(T, at, len, last, out) {
    if (T.views.some((v, i) => v.dist[at[i]] > len)) return false;
    if (!len) return true;
    const from = rnd(T.mv.length);
    for (let j = 0; j < T.mv.length; j++) { const i = (from + j) % T.mv.length, m = T.mv[i]; if (m.g === last) continue; out.push(m); if (solve(T, T.views.map((v, k) => v.next[at[k]][i]), len - 1, m.g, out)) return true; out.pop(); }
    return false;
  }
  function small(id) {
    const T = table(id), S = SMALL[id], P = solid(id);
    for (;;) {
      let at = T.views.map(() => 0); for (let i = 0; i < 80; i++) { const m = rnd(T.mv.length); at = at.map((s, k) => T.views[k].next[s][m]); }
      let easy = false; for (let n = 0; n < S.least && !easy; n++) easy = solve(T, at, n, -1, []);
      const out = []; if (easy || !solve(T, at, S.len, -1, out)) continue;
      return out.reverse().map(m => m.k[0] + { 1: '', 2: P.order(m.k) === 4 ? '2' : "'", 3: "'" }[P.order(m.k) - m.n]).join(' ');
    }
  }

  // 大きいキューブ: でたらめな回転を並べる。同じ軸が続くときは、同じ層を 2 度回さない
  function big(n, len) {
    const out = []; let axis = -1, used = [];
    while (out.length < len) {
      const f = rnd(6), w = 1 + rnd(Math.floor(n / 2)), side = f % 3;
      if (n % 2 === 0 && w === n / 2 && f > 2) continue;     // 真ん中で割る回転は、向かいの面と同じことなので片方だけ
      if (side !== axis) { axis = side; used = []; } else if (used.includes(f * 9 + w) || used.length >= 2) continue;
      used.push(f * 9 + w); out.push((w > 2 ? w : '') + 'URFDLB'[f] + (w > 1 ? 'w' : '') + pick(['', "'", '2']));
    }
    return out.join(' ');
  }
  // 3×3 の手順のうち、はじめと終わりの面に条件をつけたもの
  function three(ok) { for (;;) { const s = root.Cube.scramble(), t = s.split(' '); if (ok(t[0][0], t[t.length - 1][0])) return s; } }
  const hand = () => { const t = rnd(12) - 5; return abs(t) + (t >= 0 ? '+' : '-'); };

  function scramble(ev) {
    switch (ev) {
      case '222': return small('c2');
      case '444': return big(4, 40);
      case '555': return big(5, 60);
      case '666': return big(6, 80);
      case '777': return big(7, 100);
      case '333bf': { const a = pick(['', 'Rw', "Rw'", 'Rw2', 'Fw', "Fw'"]), b = pick(['', 'Uw', "Uw'", 'Uw2']), s = three((_, z) => !a || !(a[0] === 'R' ? 'RL' : 'FB').includes(z)); return [s, a, b].filter(Boolean).join(' '); }
      case '333fm': return `R' U' F ${three((a, z) => !'FB'.includes(a) && !'RL'.includes(z))} R' U' F`;
      case 'minx': return Array.from({ length: 7 }, () => { const t = Array.from({ length: 10 }, (_, i) => 'RD'[i % 2] + pick(['++', '--'])); return [...t, t[9][1] === '+' ? 'U' : "U'"].join(' '); }).join('\n');
      case 'pyram': return [small('pyram'), ...['l', 'r', 'b', 'u'].map(k => pick(['', k, k + "'"]))].filter(Boolean).join(' ');
      case 'skewb': return small('skewb');
      case 'sq1': return sq1Scramble();
      case 'fto': { const out = []; while (out.length < 30) { const k = pick(['U', 'R', 'F', 'L', 'B', 'BL', 'D', 'BR']); if (!out.length || out[out.length - 1][0] !== k) out.push([k, pick(['', "'"])]); } return out.map(m => m.join('')).join(' '); }
      case 'clock': return [...['UR', 'DR', 'DL', 'UL', 'U', 'R', 'D', 'L', 'ALL'].map(k => k + hand()), 'y2', ...['U', 'R', 'D', 'L', 'ALL'].map(k => k + hand())].join(' ');
      default: return root.Cube.scramble();
    }
  }

  // ---- スクエア1: 上下それぞれ 30° ずつ 12 マス。角は 2 マス、辺は 1 マス ----
  const SQ = () => [0, 0, 1, 2, 2, 3, 4, 4, 5, 6, 6, 7, 8, 9, 9, 10, 11, 11, 12, 13, 13, 14, 15, 15];
  const canCut = p => p[0] !== p[11] && p[5] !== p[6] && p[12] !== p[23] && p[17] !== p[18];
  const twist = (p, a, b) => p.map((_, i) => i < 12 ? p[(i - a + 24) % 12] : p[12 + (i - b + 24) % 12]);
  const cut = p => [...p.slice(0, 6), ...p.slice(12, 18), ...p.slice(6, 12), ...p.slice(18)];
  function sq1Scramble() {
    let p = SQ(); const out = [];
    while (out.length < 12) {
      const a = rnd(12) - 5, b = rnd(12) - 5, q = twist(p, a, b);
      if ((!a && !b) || !canCut(q)) continue;
      out.push(`(${a},${b})/`); p = cut(q);
    }
    return out.join(' ');
  }
  function sq1State(scr) {
    if (scr && scr.p) return scr;
    let p = SQ(), mid = true;
    for (const m of String(scr || '').matchAll(/\(?\s*(-?\d+)\s*,\s*(-?\d+)\s*\)?|\//g)) { if (m[0] === '/') { if (canCut(p)) { p = cut(p); mid = !mid; } } else p = twist(p, +m[1], +m[2]); }
    return { p, mid };
  }

  // ---- クロック: 表裏 9 個ずつの針 ----
  const DIAL = { UR: [1, 2, 4, 5], DR: [4, 5, 7, 8], DL: [3, 4, 6, 7], UL: [0, 1, 3, 4], U: [0, 1, 2, 3, 4, 5], R: [1, 2, 4, 5, 7, 8], D: [3, 4, 5, 6, 7, 8], L: [0, 1, 3, 4, 6, 7], ALL: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
  function clockState(scr) {
    let a = Array(18).fill(0), front = true;
    for (const t of String(scr || '').split(/\s+/)) {
      if (t === 'y2') { a = [...a.slice(9), ...a.slice(0, 9)]; front = !front; continue; }
      const m = /^(UR|DR|DL|UL|U|R|D|L|ALL)(\d+)([+-])$/.exec(t); if (!m) continue;
      const n = +m[2] * (m[3] === '+' ? 1 : -1);
      for (const i of DIAL[m[1]]) { a[i] += n; if (i === 0 || i === 2 || i === 6 || i === 8) a[9 + { 0: 2, 2: 0, 6: 8, 8: 6 }[i]] -= n; }   // 角の針は表裏でつながっている
    }
    return { a: a.map(x => ((x % 12) + 12) % 12), front };
  }

  // ---- 描く ----
  // pal: キューブの色 [白, 赤, 緑, 黄, 橙, 青]
  const colors = (id, pal) => id === 'pyram' ? [pal[2], pal[1], pal[5], pal[3]] : id === 'minx' ? [pal[0], pal[2], pal[1], pal[5], pal[3], '#9a62c4', '#85878f', '#a9d75c', pal[4], '#7ccbf0', '#f4e6a8', '#f29cc3'] : id === 'fto' ? [pal[0], pal[1], pal[2], '#9a62c4', pal[5], pal[4], pal[3], '#85878f'] : pal;
  // 練習で上下を裏返して持つときの、面ごとの色の番号 (メガミンクスは灰色、FTO は黄色が上)
  const HELD = { minx: [6, 7, 11, 10, 9, 8, 0, 1, 5, 4, 3, 2], fto: [6, 7, 4, 5, 2, 3, 0, 1] };
  const path = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
  // 展開: 面を、となりの面との境目を軸に倒して同じ平面に並べる
  function flat(P) {
    if (P.flat) return P.flat;
    // halves: 手前の角のまわりの面と、裏の角のまわりの面を、それぞれ正面から見た正方形にする (公式の図と同じ並べ方)。面どうしは少し離す
    const groups = P.halves ? [1, -1].map(z => P.st.map((s, i) => P.faces[s.f][2] * z > 0 && { i, pts: s.poly.map(v => { const n = P.faces[s.f]; return [(v[0] + n[0] * 0.09) * z, -v[1] - n[1] * 0.09]; }) }).filter(Boolean)) : P.net.map(g => {
      const T = { [g.root]: v => v };
      for (const [f, to] of g.kids) { const a = P.faces[f], b = P.faces[to], ax = unit(cross(a, b)), at = mul(add(a, b), 1 / (1 + dot(a, b))), ang = Math.acos(dot(a, b)), up = T[to]; T[f] = v => up(add(at, spin(add(v, at, -1), ax, ang))); }
      return P.st.map((s, i) => T[s.f] && { i, pts: s.poly.map(v => { const q = T[s.f](v); return [dot(q, g.r), -dot(q, g.u)]; }) }).filter(Boolean);
    });
    let off = 0; const all = [];
    for (const g of groups) { const xs = g.flatMap(s => s.pts.map(p => p[0])), ys = g.flatMap(s => s.pts.map(p => p[1])), x0 = min(...xs), y0 = min(...ys); g.forEach(s => all.push({ i: s.i, pts: s.pts.map(p => [p[0] - x0 + off, p[1] - y0]) })); off += max(...xs) - x0 + 0.25; }
    return P.flat = { list: all, w: max(...all.flatMap(s => s.pts.map(p => p[0]))), h: max(...all.flatMap(s => s.pts.map(p => p[1]))) };
  }
  const shrink = (pts, k) => { const c = [0, 1].map(j => pts.reduce((s, p) => s + p[j], 0) / pts.length); return pts.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };
  // 四角い面のキューブ (2×2〜7×7) の種目か
  const square = ev => /^c\d$/.test(EV[ev].p);
  // 展開図の縦横の比
  function ratio(ev) { const p = EV[ev].p; if (p === 'sq1' || p === 'clock') return 2.06; const f = flat(solid(p)); return f.w / f.h; }
  // 四角いキューブのマスが、展開図の何面の何番目か [マス, 面 (U R F D L B), 番号]。展開した座標から一度だけ出す
  function netCells(P, n) {
    if (P.cells) return P.cells;
    const u = 2 / n, slot = ['1,0', '2,1', '1,1', '1,2', '0,1', '3,1'];
    return P.cells = flat(P).list.map(s => { const [x, y] = [0, 1].map(j => Math.floor(s.pts.reduce((a, p) => a + p[j], 0) / s.pts.length / u)); return [s.i, slot.indexOf(`${Math.floor(x / n)},${Math.floor(y / n)}`), y % n * n + x % n]; });
  }
  // style は展開図の形 (四角いキューブだけに効く)
  function drawNet(ctx, ev, scr, w, h, pal, style) {
    const id = EV[ev].p;
    if (id === 'sq1') return drawSq1(ctx, scr, w, h, pal);
    if (id === 'clock') return drawClock(ctx, scr, w, h, pal);
    const P = solid(id), f = flat(P), k = min(w / f.w, h / f.h), x0 = (w - f.w * k) / 2, y0 = (h - f.h * k) / 2, a = Array.isArray(scr) ? scr : solidState(id, scr), col = colors(id, pal);
    if (square(ev)) {   // 四角いキューブは cube.js の描き方で (面と面の間にすき間を空ける)
      const n = +id[1], faces = [[], [], [], [], [], []];
      for (const [i, s, pos] of netCells(P, n)) faces[s][pos] = a[i];
      return root.Cube.netFaces(ctx, faces, n, x0, y0, f.w * k, col, style);
    }
    ctx.lineJoin = 'round';
    for (const s of f.list) { path(ctx, shrink(s.pts.map(p => [x0 + p[0] * k, y0 + p[1] * k]), 0.9)); ctx.fillStyle = col[a[s.i]]; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 0.6; ctx.stroke(); }
  }
  // 立体で見るときの最初の向き。クロックは正面寄り
  const view0 = ev => EV[ev].p === 'clock' ? { yaw: -24, pitch: 16 } : EV[ev].p === 'fto' ? { yaw: -16, pitch: 12 } : { yaw: -38, pitch: 28 };
  // 小さな絵の向き。FTO は、角を上に立てると八面体だと分かりやすい
  const viewIcon = ev => EV[ev].p === 'fto' ? { yaw: -28, pitch: 18, roll: 45 } : view0(ev);
  const eye = o => { if (o.roll) { const c = cos(o.roll * TAU / 360), s = sin(o.roll * TAU / 360), v = eye({ yaw: o.yaw, pitch: o.pitch }); return p => v([p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]); } const cy = cos(o.yaw * TAU / 360), sy = sin(o.yaw * TAU / 360), cp = cos(o.pitch * TAU / 360), sp = sin(o.pitch * TAU / 360); return v => { const x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy; return [x, v[1] * cp - z * sp, v[1] * sp + z * cp]; }; };
  // 練習の再生に使う: 手順を読む・崩した状態を作る・1 手まわす。状態は solidState と同じ色の並び
  function engine(id) {
    if (id === 'sq1') return sq1Engine;
    const P = solid(id);
    const parse = s => String(s || '').split(/\s+/).flatMap(t => read(id, t).map(([k, n]) => ({ t: t.replace(/[’`]/g, "'"), k, n })));
    const turn1 = (a, t) => { for (let i = 0; i < t.n % P.order(t.k); i++) turn(a, P.perm[t.k]).forEach((v, j) => { a[j] = v; }); return a; };
    const flush = a => P.faces.every((_, f) => { const l = a.filter((_, i) => P.st[i].f === f); return l.every(v => v === l[0]); });
    return {
      id, auf: id === 'pyram' ? ['', 'U', "U'"] : ['', 'U', 'U2', "U'"], parse, make: s => solidState(id, s), clone: a => a.slice(), turn: turn1, apply: (a, ts) => { ts.forEach(t => turn1(a, t)); return a; },
      // face: 上と下の面だけそろえばよい段階かどうか。そうでなければ、上の段の回し残しを許して全部の面を見る
      done(a, face) { if (face) return a.every((v, i) => P.st[i].f % 3 || v === P.st[i].f); const b = a.slice(); return this.auf.some(u => flush(this.apply(b.slice(), parse(u)))); }
    };
  }
  // スクエア1 の練習。状態は {p, mid}。(上,下) を 1 手、/ を 1 手と数える
  const sq1Read = s => [...String(s || '').matchAll(/(-?\d+)\s*,\s*(-?\d+)|\//g)].map(m => { if (m[0] === '/') return { t: '/' }; const [a, b] = [m[1], m[2]].map(v => { v = ((+v % 12) + 12) % 12; return v > 6 ? v - 12 : v; }); return { t: `(${a},${b})`, a, b }; }).filter(t => t.a || t.b || t.t === '/');
  const sq1Text = l => l.map(t => t.t).join('').replace(/\)\(/g, ') (');
  const sqCorner = q => q <= 7 ? q % 2 === 0 : q % 2 === 1;
  // 層ごとの駒 [番号, 何番目のマスから (30 度ずつ)]。角は 2 マス
  const sqLayer = (p, o) => { const l = [], e = sqCorner(p[o]) && p[o] === p[o + 11] ? 1 : 0; for (let i = e; i < 12 + e;) { const q = p[o + i % 12]; l.push([q, i]); i += sqCorner(q) ? 2 : 1; } return l; };
  // 層を回して合わせたとき、その種類の駒がどこへ動くか [駒, いまのマス, 行き先のマス]。動く角がいちばん少ない回し方で見て、辺も同じ回し方で数える。無理なら null
  function sqMoves(p, o, corner) {
    const home = Object.fromEntries(sqLayer(SQ(), o)), all = sqLayer(p, o), l = all.filter(([q]) => sqCorner(q)); let best = null, at = 0; if (l.length !== 4 || all.length !== 8 || all.some(([q]) => home[q] === undefined)) return null;
    for (let r = 0; r < 12; r++) { const m = l.map(([q, i]) => [q, i, (home[q] - r + 12) % 12]); if (m.some(([, i, j]) => (j - i + 12) % 3)) continue; const k = m.filter(([, i, j]) => i !== j); if (!best || k.length < best.length) { best = k; at = r; } }
    return corner || !best ? best : all.filter(([q]) => !sqCorner(q)).map(([q, i]) => [q, i, (home[q] - at + 12) % 12]).filter(([, i, j]) => i !== j);
  }
  const sqSquare = p => [0, 12].every(o => { const l = sqLayer(p, o); return l.length === 8 && l.every(([q], i) => sqCorner(q) !== sqCorner(l[(i + 1) % 8][0])); });
  const sq1Engine = {
    id: 'sq1', auf: ['', '(3,0)', '(6,0)', '(-3,0)'], parse: sq1Read, tidy: s => sq1Text(sq1Read(s)), invert: s => sq1Text(sq1Read(s).reverse().map(t => t.t === '/' ? t : sq1Read(`${-t.a},${-t.b}`)[0])),
    slices: ts => ts.filter(t => t.t === '/').length, make: s => sq1State(s), clone: s => ({ p: s.p.slice(), mid: s.mid }),
    turn(s, t) { if (t.t !== '/') s.p = twist(s.p, t.a, t.b); else if (canCut(s.p)) { s.p = cut(s.p); s.mid = !s.mid; } return s; }, apply(s, ts) { ts.forEach(t => this.turn(s, t)); return s; },
    // 手順が、どの / でも切れるか
    fits(s, ts) { s = this.clone(s); return ts.every(t => { if (t.t === '/' && !canCut(s.p)) return false; this.turn(s, t); return true; }); },
    // その仲間 g がめざす形になったか。真ん中の層と、層の回し残しは問わない
    done(s, g) {
      if (!sqSquare(s.p)) return false; if (g.length === 3) return true;   // 形 (kqA〜kqD)
      const own = c => [0, 12].every(o => { const l = sqLayer(s.p, o).filter(([q]) => sqCorner(q) === c); return l.every(([q]) => (q <= 7) === (l[0][0] <= 7)); });
      if (g === 'kqCo') return own(true); if (g === 'kqEo') return [0, 12].every(o => { const l = sqLayer(s.p, o); return l.every(([q]) => (q <= 7) === (l[0][0] <= 7)); });
      return false;
    },
    // 角の位置 / 角も辺も。層どうしのずれは問わない
    placed(s, all) { return sqSquare(s.p) && [0, 12].every(o => { const c = sqMoves(s.p, o, true); if (!c || c.length) return false; if (!all) return sqLayer(s.p, o).every(([q]) => (q <= 7) === !o); const l = sqLayer(s.p, o), h = sqLayer(SQ(), o).map(x => x[0]), k = h.indexOf(l[0][0]); return k >= 0 && l.every(([q], i) => q === h[(k + i) % 8]); }); }
  };
  // 途中の 1 手: (上,下) は上、下の順に回して見せる。/ は切れ目に垂直な軸で半分を返す。[描く状態, 回し方]
  function sq1Mid(s, m) {
    if (m.a === undefined) return [s, { ax: [cos(TAU / 24), 0, sin(TAU / 24)], a: TAU / 2 * m.t, lo: 0, hi: 9 }];
    const both = m.a && m.b, first = m.a && (!both || m.t < 0.5), t = both ? m.t * 2 - (first ? 0 : 1) : m.t, turn = n => -n * TAU / 12 * t;
    return first ? [s, { ax: [0, 1, 0], a: turn(m.a), lo: 0.34, hi: 9 }] : [{ p: twist(s.p, m.a, 0), mid: s.mid }, { ax: [0, -1, 0], a: turn(m.b), lo: 0.34, hi: 9 }];
  }
  // 一覧の小さな絵: 上の層と、下から見た下の層。step 7 は形だけ、8 からは上下の色、9 と 10 は動く駒に矢印。ink は [角, 辺, 矢印, ふち]
  function sq1Thumb(ctx, s, w, h, step, eo, pal, ink) {
    const r = min(w / 4.1, h / 2), P = (cx, rad, i, o) => { const a = ((o ? -105 : 105) + i * 30) * TAU / 360; return [cx + rad * cos(a), h / 2 + rad * sin(a)]; };
    for (const o of [0, 12]) {
      const cx = w / 2 + (o ? 1 : -1) * r * 1.03, e = r / sqrt(2) * 0.98;
      for (const [q, i] of sqLayer(s.p, o)) {
        const c = sqCorner(q), pts = c ? [P(cx, e, i, o), P(cx, e * sqrt(2) * cos(TAU / 24), i + 1, o), P(cx, e, i + 2, o)] : [P(cx, e, i, o), P(cx, e, i + 1, o)];
        path(ctx, [[cx, h / 2], ...pts]); ctx.lineJoin = 'round'; ctx.lineWidth = max(r * (step > 8 ? 0.03 : 0.05), step > 8 ? 0.6 : 1); ctx.strokeStyle = step > 8 ? 'rgba(35,35,44,.28)' : ink[3];
        ctx.fillStyle = step > 8 || step === 8 && (c || eo) ? pal[q <= 7 ? 3 : 0] : ink[c ? 0 : 1]; ctx.fill(); ctx.stroke();
      }
      if (step < 9) continue; const corner = step === 9;
      ctx.strokeStyle = ctx.fillStyle = ink[2]; ctx.lineWidth = max(1.3, r * 0.07); ctx.lineCap = 'round';
      for (const [, i, j] of sqMoves(s.p, o, corner) || []) {
        const at = k => P(cx, e * (corner ? 0.95 : 0.74), k + (corner ? 1 : 0.5), o), [x0, y0] = at(i), [x1, y1] = at(j), t = Math.atan2(y1 - y0, x1 - x0), d = r * 0.2;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - cos(t) * d, y1 - sin(t) * d); ctx.stroke(); path(ctx, [[x1, y1], ...[0.5, -0.5].map(u => [x1 - cos(t + u) * d * 1.35, y1 - sin(t + u) * d * 1.35])]); ctx.fill();
      }
    }
  }
  // 1 手の途中: 回す軸・角度・境目
  const midTurn = (P, m) => { if (m.perm) return { ax: m.n, a: -m.a * m.t, lo: m.lo, hi: m.hi }; const v = P.moves[m.k], n = P.order(m.k), k = m.n % n; return { ax: v.n, a: -v.a * (k > n / 2 ? k - n : k) * m.t, lo: v.d, hi: 9 }; };
  // scr にはスクランブルの文字か、状態 (色の並び) そのものを渡す。o.yellowTop は黄色を上に持った色、o.anim は途中の 1 手 {k, n, t}
  function draw3d(ctx, ev, scr, w, h, o) {
    const id = EV[ev].p; if (o.yellowTop && id !== 'minx' && id !== 'fto') { const p = o.palette; o = { ...o, palette: [p[3], p[4], p[2], p[0], p[1], p[5]] }; }
    // 最後の層の練習では、メガミンクスは灰色を上にする (x 軸のまわりに半回転した持ち方)
    const tint = (k, pal) => { const c = colors(k, pal), l = o.yellowTop && HELD[k]; return l ? l.map(i => c[i]) : c; };
    let mid = null; if (o.anim && id === 'sq1') [scr, mid] = sq1Mid(scr, o.anim); else if (o.anim) mid = midTurn(solid(id), o.anim); if (root.Look && !o.flat && root.Look.puzzle(ctx, id, scr || '', w, h, o, tint, mid)) return;
    if (id === 'sq1') return drawSq1Solid(ctx, scr, w, h, o); if (id === 'clock') return drawClockSolid(ctx, scr, w, h, o);
    const P = solid(id), a = Array.isArray(scr) ? scr : solidState(id, scr), col = tint(id, o.palette), view = eye(o), tf = s => { const d = mid && dot(s.c, mid.ax), go = mid && d > mid.lo && d < mid.hi; return go ? v => spin(v, mid.ax, mid.a) : v => v; };
    const size = min(w, h) / 2.12 / P.size, oy = id === 'pyram' ? h * 0.1 : 0, proj = v => { const q = view(v), k = 1 + q[2] * 0.05; return [w / 2 + q[0] * size * k, h / 2 + oy - q[1] * size * k]; };
    ctx.lineJoin = 'round';
    for (const s of mid ? P.st.map(s => [s, view(tf(s)(s.c))[2]]).sort((p, q) => p[1] - q[1]).map(x => x[0]) : P.st) {
      const g = tf(s), n = view(g(P.faces[s.f])); if (n[2] <= 0.06) continue;
      const pts = s.poly.map(v => proj(g(v))), light = 0.78 + 0.22 * max(n[1] * 0.6 + n[2] * 0.6, 0);
      path(ctx, pts); ctx.fillStyle = ctx.strokeStyle = '#101216'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
      path(ctx, shrink(pts, 0.86)); ctx.fillStyle = col[a[P.st.indexOf(s)]] || o.dim; ctx.fill(); ctx.fillStyle = `rgba(0,0,0,${(1 - light).toFixed(3)})`; ctx.fill();
    }
  }
  // スクエア1 の 1 個: 角かどうか、外側の面の色、横の色 (並び順に 1 つか 2 つ)。色は pal の番号。横は 青 橙 緑 赤
  const SIDE = [5, 4, 2, 1];
  function sqPiece(q) {
    const corner = q <= 7 ? q % 2 === 0 : q % 2 === 1, top = q <= 7 ? 3 : 0;
    if (!corner) return { corner, top, side: [SIDE[(q <= 7 ? q - 1 : 14 - q) / 2]] };
    const z = (q <= 7 ? q : 15 - q) / 2, x = SIDE[(z + 3) % 4], y = SIDE[z]; return { corner, top, side: q <= 7 ? [x, y] : [y, x] };
  }
  // 立体にする。上から見て x が右、z が手前。1 個ずつを柱として、[{layer 1 上 / 0 真ん中 / -1 下, mid 中心から見た向き (度), half 広がりの半分 (度), faces: [{n, poly, c}]}] で返す。c が null の面は本体の色
  const SQH = 0.34;
  function sq1Solid(scr) {
    const { p, mid } = sq1State(scr), out = [], at = (rad, deg) => [rad * cos(deg * TAU / 360), rad * sin(deg * TAU / 360)], e = 1 / cos(TAU / 24);
    const prism = (layer, mid, half, pts, y0, y1, cTop, cBottom, cols) => {
      const mx = pts.reduce((s, q) => s + q[0], 0) / pts.length, mz = pts.reduce((s, q) => s + q[1], 0) / pts.length, faces = [];
      faces.push({ n: [0, 1, 0], c: cTop, poly: pts.map(([x, z]) => [x, y1, z]) }, { n: [0, -1, 0], c: cBottom, poly: pts.map(([x, z]) => [x, y0, z]) });
      pts.forEach(([x, z], i) => { const [u, v] = pts[(i + 1) % pts.length]; let n = unit([v - z, 0, x - u]); if (n[0] * (x - mx) + n[2] * (z - mz) < 0) n = mul(n, -1); faces.push({ n, c: cols[i] ?? null, poly: [[x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]] }); });
      out.push({ layer, mid, half, faces });
    };
    for (const o of [0, 12]) for (let i = 0; i < 12;) {
      const k = sqPiece(p[o + i]), s = o ? -1 : 1, a = s * (105 + 30 * i) + (o ? 210 : 0);   // 下の層は、下から見た並びなので逆回り
      const rim = k.corner ? [at(e, a), at(sqrt(2), a + s * 30), at(e, a + s * 60)] : [at(e, a), at(e, a + s * 30)];
      prism(o ? -1 : 1, a + s * (k.corner ? 30 : 15), k.corner ? 30 : 15, [...rim, [0, 0]], o ? -1 : SQH, o ? -SQH : 1, o ? null : k.top, o ? k.top : null, k.side); i += k.corner ? 2 : 1;
    }
    // 真ん中の層: 切れ目で 2 つに分かれ、右側は切るたびに裏返る (切れ目に沿った向きが逆になる)
    const c1 = [-Math.tan(TAU / 24), 1], c2 = [Math.tan(TAU / 24), -1], t = at(1, 105), turn = ([x, z]) => { const d = 2 * (x * t[0] + z * t[1]); return [x - d * t[0], z - d * t[1]]; };
    prism(0, 195, 90, [c1, [-1, 1], [-1, -1], c2], -SQH, SQH, null, null, [1, 5, 4]);
    prism(0, 15, 90, [c2, [1, -1], [1, 1], c1].map(q => mid ? q : turn(q)), -SQH, SQH, null, null, [4, 2, 1]);
    return out;
  }
  function drawSq1Solid(ctx, scr, w, h, o) {
    const view = eye(o), size = min(w, h) / 2.12 / sqrt(3), proj = v => { const q = view(v), k = 1 + q[2] * 0.05; return [w / 2 + q[0] * size * k, h / 2 - q[1] * size * k]; };
    // 奥から描く: 層は見ている側が最後。同じ層の中は、中心から見て手前を向いているものほど最後。
    // 真正面の向きをまたぐ 1 個は必ず最後、真後ろをまたぐ 1 個は必ず最初
    const near = o.pitch >= 0 ? 1 : -1, off = a => abs(((a % 360) + 540) % 360 - 180), front = p => { const d = off(p.mid - 90 - o.yaw); return d < p.half ? -1 : 180 - d < p.half ? 999 : d; };
    ctx.lineJoin = 'round';
    for (const p of sq1Solid(scr).sort((a, b) => (a.layer - b.layer) * near || front(b) - front(a))) for (const s of p.faces) {
      const n = view(s.n); if (n[2] <= 0.02) continue;
      const pts = s.poly.map(proj), light = 0.78 + 0.22 * max(n[1] * 0.6 + n[2] * 0.6, 0);
      path(ctx, pts); ctx.fillStyle = ctx.strokeStyle = '#101216'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke(); if (s.c == null) continue;
      path(ctx, shrink(pts, 0.86)); ctx.fillStyle = o.palette[s.c]; ctx.fill(); ctx.fillStyle = `rgba(0,0,0,${(1 - light).toFixed(3)})`; ctx.fill();
    }
  }
  function drawSq1(ctx, scr, w, h, pal) {
    const { p, mid } = sq1State(scr), r = min(w / 4.12, h / 2), side = SIDE.map(i => pal[i]);
    const P = (cx, cy, rad, deg) => [cx + rad * cos(deg * TAU / 360), cy + rad * sin(deg * TAU / 360)];
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#101216'; ctx.lineWidth = max(r * 0.03, 0.8);
    const fill = (pts, c) => { path(ctx, pts); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); };
    [0, 12].forEach((o, k) => {
      const cx = w / 2 + (k ? 1 : -1) * r * 1.05, cy = h / 2, a0 = k ? -105 : 105, e = r / (sqrt(2)), i1 = e * 0.72;
      for (let i = 0; i < 12;) {
        const k = sqPiece(p[o + i]), corner = k.corner, c = k.side.map(x => pal[x]), a = a0 + i * 30, top = pal[k.top];
        // 辺のとがった先までの長さを 1 とすると、角の頂点は √2 cos15° 倍の所
        const R = rad => corner ? [P(cx, cy, rad, a), P(cx, cy, rad * sqrt(2) * cos(TAU / 24), a + 30), P(cx, cy, rad, a + 60)] : [P(cx, cy, rad, a), P(cx, cy, rad, a + 30)];
        const s = e * 1.0, A = R(i1), B = R(s);
        for (let j = 0; j < A.length - 1; j++) fill([A[j], A[j + 1], B[j + 1], B[j]], c[j]);
        fill([[cx, cy], ...A], top);
        i += corner ? 2 : 1;
      }
      // 切れ目の線
      ctx.save(); ctx.lineWidth = max(r * 0.05, 1.2); ctx.beginPath(); ctx.moveTo(...P(cx, cy, r * 0.96, k ? -105 : 105)); ctx.lineTo(...P(cx, cy, r * 0.96, k ? 75 : -75)); ctx.stroke(); ctx.restore();
    });
    // 真ん中の層: そろっていれば赤 1 色
    const bw = r * 0.5, bh = r * 0.16, by = h - bh - 1, bx = w / 2 - bw / 2;
    fill([[bx, by], [bx + bw * 0.37, by], [bx + bw * 0.37, by + bh], [bx, by + bh]], side[3]); fill([[bx + bw * 0.37, by], [bx + (mid ? bw : bw * 0.63 + bw * 0.1), by], [bx + (mid ? bw : bw * 0.63 + bw * 0.1), by + bh], [bx + bw * 0.37, by + bh]], mid ? side[3] : side[1]);
  }
  function drawClock(ctx, scr, w, h, pal) {
    const { a, front } = clockState(scr), r = min(w / 4.12, h / 2);
    for (let k = 0; k < 2; k++) {
      ctx.save(); ctx.translate(w / 2 + (k ? 1 : -1) * r * 1.05, h / 2); clockFace(ctx, a.slice(k * 9, k * 9 + 9), (k === 0) === front, r, pal); ctx.restore();
    }
  }
  const dim = (c, k) => { const n = parseInt(c.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * k)).join()})`; };
  const clockBody = (isF, pal) => isF ? pal[5] : '#414757';
  // 片面: 本体と 9 個の時計。中心が原点、半径 r
  function clockFace(ctx, a, isF, r, pal) {
    const g = r * 0.56, d = r * 0.225;
    ctx.fillStyle = clockBody(isF, pal); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(x * g, y * g, r * 0.29, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, TAU); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const x = (i % 3 - 1) * g, y = (Math.floor(i / 3) - 1) * g;
      ctx.fillStyle = isF ? '#23262e' : pal[5]; ctx.beginPath(); ctx.arc(x, y, d, 0, TAU); ctx.fill();
      ctx.fillStyle = pal[3]; ctx.beginPath(); ctx.arc(x, y - d * 0.86, max(d * 0.12, 0.8), 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.rotate(a[i] * TAU / 12); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, -d * 0.82); ctx.lineTo(d * 0.24, d * 0.1); ctx.arc(0, d * 0.1, d * 0.24, 0, TAU / 2); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  // 本体の外形 (円と、四すみのふくらみ) を細かい多角形にしたもの
  const RIM = Array.from({ length: 144 }, (_, i) => { const a = i * TAU / 144, x = cos(a), y = sin(a); let r = 0.93; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const b = 0.56 * (x * u + y * v), c = 0.56 * 0.56 * 2 - 0.29 * 0.29, q = b * b - c; if (b > 0 && q >= 0) r = max(r, b + sqrt(q)); } return [x * r, y * r]; });
  function drawClockSolid(ctx, scr, w, h, o) {
    const { a, front } = clockState(scr), view = eye(o), size = min(w, h) / 2.2, T = 0.13, X = view([1, 0, 0]), Y = view([0, 1, 0]), Z = view([0, 0, 1]);
    const proj = v => { const q = view(v); return [w / 2 + q[0] * size, h / 2 - q[1] * size]; }, see = Z[2] >= 0 ? 1 : -1;
    // 側面: 向こう側から順に。手前の半分は表の色、奥の半分は裏の色
    const quads = [];
    RIM.forEach((p, i) => { const q = RIM[(i + 1) % RIM.length], n = view(unit([q[1] - p[1], p[0] - q[0], 0])); if (n[2] <= 0) return; quads.push({ p, q, n, z: view([p[0] + q[0], p[1] + q[1], 0])[2] }); });
    for (const { p, q, n } of quads.sort((s, t) => s.z - t.z)) for (const s of [-see, see]) {
      path(ctx, [proj([...p, 0]), proj([...q, 0]), proj([...q, s * T]), proj([...p, s * T])]);
      ctx.lineWidth = 0.8; ctx.fillStyle = ctx.strokeStyle = dim(clockBody((s > 0) === front, o.palette), 0.6 + 0.2 * max(n[1], 0)); ctx.fill(); ctx.stroke();
    }
    // 見えている面。裏は左右が入れかわる
    const [cx, cy] = proj([0, 0, see * T]);
    ctx.save(); ctx.transform(X[0] * see, -X[1] * see, -Y[0], Y[1], cx, cy); clockFace(ctx, a.slice(see > 0 ? 0 : 9, see > 0 ? 9 : 18), (see > 0) === front, size, o.palette); ctx.restore();
  }

  const api = { EVENTS, EV, STAGES, scramble, ratio, square, drawNet, draw3d, colors, HELD, view0, viewIcon, eye, sq1Solid, solid, solidState, sq1State, clockState, RIM, read, engine, sq1Thumb, sqMoves };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Puzzles = api;
})(typeof window !== 'undefined' ? window : globalThis);
