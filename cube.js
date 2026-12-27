// キューブの計算と描画。x は右、y は上、z は手前。色の番号は 0 U(白) 1 R(赤) 2 F(緑) 3 D(黄) 4 L(橙) 5 B(青)。
(function (root) {
  'use strict';
  // 回し方: [軸 (0 x / 1 y / 2 z), 動く層, 向き (+1 は軸の正の向きから見て反時計回りに 90°)]
  const MOVES = {
    U: [1, [1], -1], D: [1, [-1], 1], R: [0, [1], -1], L: [0, [-1], 1], F: [2, [1], -1], B: [2, [-1], 1],
    M: [0, [0], 1], E: [1, [0], 1], S: [2, [0], -1],
    u: [1, [1, 0], -1], d: [1, [-1, 0], 1], r: [0, [1, 0], -1], l: [0, [-1, 0], 1], f: [2, [1, 0], -1], b: [2, [-1, 0], 1],
    x: [0, [1, 0, -1], -1], y: [1, [1, 0, -1], -1], z: [2, [1, 0, -1], -1]
  };
  const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];

  // 軸のまわりに 90° × q だけ回す (整数のまま)
  function rot(v, axis, q) {
    let [x, y, z] = v;
    q = ((q % 4) + 4) % 4;
    for (let i = 0; i < q; i++) {
      if (axis === 0) [y, z] = [-z, y];
      else if (axis === 1) [x, z] = [z, -x];
      else [x, y] = [-y, x];
    }
    return [x, y, z];
  }

  function solved() {
    const cubies = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const st = [];
      NORMALS.forEach((n, c) => { if (n[0] * x + n[1] * y + n[2] * z === 1) st.push({ n: n.slice(), c }); });
      cubies.push({ p: [x, y, z], st });
    }
    return cubies;
  }
  const clone = cube => cube.map(q => ({ p: q.p.slice(), st: q.st.map(s => ({ n: s.n.slice(), c: s.c })) }));

  // 手順の文字列を 1 手ずつに分ける。かっこは外し、Rw は r、2' は 2 として読む。読めないものは捨てる
  function parse(alg) {
    return String(alg || '').replace(/[()\[\]]/g, ' ').replace(/[’`]/g, "'")
      .replace(/([URFDLB])w/g, (_, c) => c.toLowerCase()).split(/\s+/).filter(Boolean)
      .map(t => {
        const m = /^([URFDLBMESurfdlbxyz])(2'?|'2?|)$/.exec(t);
        if (!m) return null;
        return { m: m[1], k: m[2].includes('2') ? 2 : m[2] === "'" ? -1 : 1, t: m[1] + (m[2].includes('2') ? '2' : m[2]) };
      }).filter(Boolean);
  }

  function turn(cube, tok) {
    const [axis, layers, dir] = MOVES[tok.m];
    const q = dir * tok.k;
    for (const c of cube) {
      if (layers.includes(c.p[axis])) {
        c.p = rot(c.p, axis, q);
        for (const s of c.st) s.n = rot(s.n, axis, q);
      }
    }
    return cube;
  }
  function apply(cube, alg) {
    for (const t of (typeof alg === 'string' ? parse(alg) : alg)) turn(cube, t);
    return cube;
  }
  const make = alg => apply(solved(), alg);
  function invert(alg) {
    return parse(alg).reverse().map(t => t.m + (t.k === 2 ? '2' : t.k === 1 ? "'" : '')).join(' ');
  }

  // 面ごとの 9 マスの色 (展開図の向き: U は手前が下、横の面は上が U 側、D は手前が上)
  function facelets(cube) {
    const out = NORMALS.map(() => new Array(9).fill(0));
    for (const c of cube) for (const s of c.st) {
      const f = NORMALS.findIndex(n => n[0] === s.n[0] && n[1] === s.n[1] && n[2] === s.n[2]);
      const [x, y, z] = c.p;
      const [col, row] = [[x + 1, z + 1], [1 - z, 1 - y], [x + 1, 1 - y], [x + 1, 1 - z], [z + 1, 1 - y], [1 - x, 1 - y]][f];
      out[f][row * 3 + col] = s.c;
    }
    return out;
  }

  // level 1: F2L まで、2: OLL まで、3: PLL まで (最後の層の向きのずれは許す) そろっているか。
  // どの面が最後の層でもよい
  function solvedTo(cube, level) {
    const center = {};
    for (const c of cube) if (c.st.length === 1) center[c.st[0].n.join()] = c.st[0].c;
    return NORMALS.some(top => {
      const side = {};
      for (const c of cube) {
        const inTop = c.p[0] * top[0] + c.p[1] * top[1] + c.p[2] * top[2] === 1;
        for (const s of c.st) {
          const k = s.n.join();
          if (!inTop) { if (s.c !== center[k]) return false; }
          else if (k === top.join()) { if (level >= 2 && s.c !== center[k]) return false; }
          else if (level >= 3) { if (side[k] === undefined) side[k] = s.c; else if (side[k] !== s.c) return false; }
        }
      }
      return true;
    });
  }

  // 20 手のスクランブル: 同じ面を続けず、向かい合う面を 3 回続けない
  function scramble(rand = Math.random) {
    const faces = 'URFDLB', out = [];
    let last = -1, prev = -1;
    while (out.length < 20) {
      const f = Math.floor(rand() * 6);
      if (f === last || (f % 3 === last % 3 && f % 3 === prev % 3)) continue;
      out.push(faces[f] + ['', "'", '2'][Math.floor(rand() * 3)]);
      prev = last; last = f;
    }
    return out.join(' ');
  }

  // ---- 描画 ----
  const PALETTE = ['#f4f1e6', '#d64545', '#3fa35c', '#f2c744', '#f08c3a', '#3f7fd6'];
  const BODY = '#101216';

  function mat(yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // まず y 軸で yaw、次に x 軸で pitch
    return v => {
      const x = v[0] * cy + v[2] * sy, z0 = -v[0] * sy + v[2] * cy;
      return [x, v[1] * cp - z0 * sp, v[1] * sp + z0 * cp];
    };
  }
  function rotAxis(v, axis, a) {
    const c = Math.cos(a), s = Math.sin(a), [x, y, z] = v;
    if (axis === 0) return [x, y * c - z * s, y * s + z * c];
    if (axis === 1) return [x * c + z * s, y, -x * s + z * c];
    return [x * c - y * s, x * s + y * c, z];
  }

  // 向きを行列 (x・y・z 軸の行き先を順に並べた 9 個) で渡すときの回し方
  const matOf = m => v => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];

  // opts: yaw, pitch (度), rot (向きの行列。あれば yaw と pitch の代わりに使う), yellowTop (黄色を上に持った色にする), anim {m, k, t: 0〜1} (回している途中の 1 手)
  function draw(ctx, cube, w, h, opts = {}) {
    const view = opts.rot ? matOf(opts.rot) : mat((opts.yaw ?? -32) * Math.PI / 180, (opts.pitch ?? 28) * Math.PI / 180);
    const base = opts.palette || PALETTE, pal = opts.yellowTop ? [base[3], base[4], base[2], base[0], base[1], base[5], base[6]] : base;
    const size = Math.min(w, h) / 5.1, cx = w / 2, cy = h / 2;
    const anim = opts.anim && MOVES[opts.anim.m] ? opts.anim : null;
    const [aAxis, aLayers, aDir] = anim ? MOVES[anim.m] : [0, [], 0];
    const aAng = anim ? aDir * anim.k * anim.t * Math.PI / 2 : 0;
    if (root.Look && !opts.flat && root.Look.cube(ctx, cube, w, h, { yaw: opts.yaw ?? -32, pitch: opts.pitch ?? 28, rot: opts.rot }, pal, anim && { axis: aAxis, layers: aLayers, a: aAng })) return;
    const proj = v => { const k = 1 + v[2] * 0.045; return [cx + v[0] * size * k, cy - v[1] * size * k]; };
    const items = [];
    for (const c of cube) {
      const moving = anim && aLayers.includes(c.p[aAxis]);
      const tf = v => view(moving ? rotAxis(v, aAxis, aAng) : v);
      const faces = [];
      for (let f = 0; f < 6; f++) {
        const n = NORMALS[f], vn = tf(n);
        if (vn[2] <= 0.02) continue;
        // 面の 2 つの辺の向き
        const u = n[0] ? [0, 1, 0] : [1, 0, 0], v = n[2] ? [0, 1, 0] : n[1] ? [0, 0, 1] : [0, 0, 1];
        const st = c.st.find(s => s.n[0] === n[0] && s.n[1] === n[1] && s.n[2] === n[2]);
        const quad = k => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
          tf([c.p[0] + n[0] * 0.5 + (u[0] * a + v[0] * b) * k, c.p[1] + n[1] * 0.5 + (u[1] * a + v[1] * b) * k, c.p[2] + n[2] * 0.5 + (u[2] * a + v[2] * b) * k]));
        faces.push({ body: quad(0.5).map(proj), tile: st ? quad(0.415).map(proj) : null, color: st ? pal[st.c] : null, light: 0.78 + 0.22 * Math.max(vn[1] * 0.6 + vn[2] * 0.6, 0) });
      }
      items.push({ z: tf(c.p)[2], faces });
    }
    items.sort((a, b) => a.z - b.z);
    ctx.lineJoin = 'round';
    for (const it of items) for (const f of it.faces) {
      ctx.beginPath(); f.body.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      ctx.fillStyle = BODY; ctx.strokeStyle = BODY; ctx.lineWidth = 1; ctx.fill(); ctx.stroke();
      if (!f.tile) continue;
      ctx.beginPath(); f.tile.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      ctx.fillStyle = f.color; ctx.strokeStyle = f.color; ctx.lineWidth = size * 0.09; ctx.fill(); ctx.stroke();
      if (f.light < 1) { ctx.fillStyle = `rgba(0,0,0,${(1 - f.light).toFixed(3)})`; ctx.strokeStyle = ctx.fillStyle; ctx.fill(); ctx.stroke(); }
    }
  }

  // 展開図
  function drawNet(ctx, cube, cell, x0 = 0, y0 = 0, palette = PALETTE) {
    const fl = facelets(cube), at = [[3, 0], [6, 3], [3, 3], [3, 6], [0, 3], [9, 3]];
    fl.forEach((face, f) => face.forEach((c, i) => {
      const x = x0 + (at[f][0] + i % 3) * cell, y = y0 + (at[f][1] + Math.floor(i / 3)) * cell;
      ctx.fillStyle = palette[c];
      ctx.beginPath(); ctx.roundRect(x + 0.6, y + 0.6, cell - 1.2, cell - 1.2, cell * 0.2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 0.6; ctx.stroke();
    }));
  }

  const api = { MOVES, PALETTE, solved, clone, parse, turn, apply, make, invert, facelets, solvedTo, scramble, draw, drawNet };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Cube = api;
})(typeof window !== 'undefined' ? window : globalThis);
