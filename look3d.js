// 立体の見た目: かたまり 1 つずつに丸い角のステッカーを貼り、光を当てて WebGL で描く。
// 見えないキャンバス 1 枚で描いて、呼んだ側の 2D キャンバスへ写す。使えない端末では false を返すので、呼んだ側が平らな描き方 (cube.js・puzzles.js) に戻す。
(root => {
  'use strict';
  const { sin, cos, sqrt, abs, max, min, PI } = Math, TAU = PI * 2;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => sqrt(dot(a, a)), unit = a => mul(a, 1 / (len(a) || 1)), lerp = (a, b, t) => add(a, add(b, a, -1), t);
  const mean = p => mul(p.reduce((s, v) => add(s, v), [0, 0, 0]), 1 / p.length);
  const BODY = '#0d0e13';

  // ---- 形: 凸のかたまりを {n, d, c, p: 多角形} の並びで持つ。c が null の面は本体の色 ----
  // n·x <= d の側を残す。切り口にも面を張る
  function clip(faces, n, d, c = null) {
    const out = [], cap = []; let cutAny = false;
    for (const f of faces) {
      const p = [], s = f.p.map(v => dot(v, n) - d);
      f.p.forEach((a, i) => { const j = (i + 1) % s.length; if (s[i] <= 1e-7) p.push(a); else cutAny = true; if ((s[i] < -1e-7 && s[j] > 1e-7) || (s[i] > 1e-7 && s[j] < -1e-7)) p.push(lerp(a, f.p[j], s[i] / (s[i] - s[j]))); });
      if (p.length > 2) out.push({ ...f, p });
      for (const q of p) if (abs(dot(q, n) - d) < 1e-5 && !cap.some(v => len(add(v, q, -1)) < 1e-5)) cap.push(q);
    }
    if (cutAny && cap.length > 2) { const m = mean(cap), u = unit(add(cap[0], m, -1)), w = cross(n, u), a = v => Math.atan2(dot(add(v, m, -1), w), dot(add(v, m, -1), u)); out.push({ n, d, c, p: cap.sort((x, y) => a(x) - a(y)) }); }
    return out;
  }
  const FAR = 9, BOX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].flatMap((n, i, ax) => [1, -1].map(s => { const u = ax[(i + 1) % 3], w = mul(ax[(i + 2) % 3], s); return { n: mul(n, s), d: FAR, c: null, p: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(add(mul(n, s * FAR), u, a * FAR), w, b * FAR)) }; }));
  // 軸に沿った箱を直接作る (planes は箱の 6 面)。立方体は数が多いので、切り分けずにこれで済ませる
  const boxOf = planes => {
    const lo = [0, 0, 0], hi = [0, 0, 0], ax = planes.map(p => { const i = p.n.findIndex(v => abs(v) > 0.5); if (p.n[i] > 0) hi[i] = p.d; else lo[i] = -p.d; return i; });
    return planes.map((f, k) => { const i = ax[k], s = f.n[i] > 0, j = (i + 1) % 3, l = (i + 2) % 3, q = [[lo[j], lo[l]], [hi[j], lo[l]], [hi[j], hi[l]], [lo[j], hi[l]]].map(([a, b]) => { const v = [0, 0, 0]; v[i] = s ? hi[i] : lo[i]; v[j] = a; v[l] = b; return v; }); return { ...f, p: s ? q : q.reverse() }; });
  };
  const build = planes => planes.reduce((f, p) => clip(f, p.n, p.d, p.c), BOX);

  // 三角形をためる。slot は色の番号 (-1 は本体)、pc はかたまりの中心 (回す層に入るかどうかを見る)
  const bag = () => { const v = [], slot = []; return { v, slot, tri(a, b, c, na, nb, nc, k, pc) { v.push(...a, ...na, ...pc, ...b, ...nb, ...pc, ...c, ...nc, ...pc); slot.push(k, k, k); } }; };
  // かたまり 1 つ: 本体を少し縮め、色のある面に、角を丸めて少し持ち上げたステッカーを貼る
  function piece(B, faces, o, slotOf) {
    const pc = mean(faces.flatMap(f => f.p)), T = o.seg;
    for (const f of (o.box ? boxOf : build)(faces.map(f => ({ n: f.n, d: f.d - (f.c == null ? o.gap : o.gap * 0.4), c: f.c == null ? null : f })))) {
      for (let i = 1; i < f.p.length - 1; i++) B.tri(f.p[0], f.p[i], f.p[i + 1], f.n, f.n, f.n, -1, pc);
      if (f.c == null) continue;
      const L = f.p.length, E = f.p.map((a, i) => cross(f.n, unit(add(f.p[(i + 1) % L], a, -1)))), k = slotOf(f.c);
      const inset = t => f.p.map((a, i) => { const m = E[(i + L - 1) % L], s = 1 + dot(m, E[i]); return s < 0.05 ? a : add(a, add(m, E[i]), t / s); });
      const round = (q, r) => q.flatMap((v, i) => { const a = q[(i + L - 1) % L], b = q[(i + 1) % L], la = len(add(v, a, -1)), lb = len(add(v, b, -1)), p0 = lerp(v, a, min(r / la, 0.42)), p1 = lerp(v, b, min(r / lb, 0.42)); return Array.from({ length: T + 1 }, (_, j) => { const t = j / T; return add(add(mul(p0, (1 - t) * (1 - t)), v, 2 * t * (1 - t)), p1, t * t); }); });
      const lo = round(inset(o.ins), o.rad).map(v => add(v, f.n, 0.003)), hi = round(inset(o.ins + o.rad * 0.16), o.rad * 0.9).map(v => add(v, f.n, o.rad * 0.22)), ct = mean(hi);
      lo.forEach((a, i) => {
        const j = (i + 1) % lo.length, side = (x, y) => unit(add(mul(f.n, 0.75), unit(add(x, y, -1)), 0.8)), na = side(a, hi[i]), nb = side(lo[j], hi[j]);
        B.tri(ct, hi[i], hi[j], f.n, f.n, f.n, k, pc); B.tri(a, lo[j], hi[j], na, nb, nb, k, pc); B.tri(a, hi[j], hi[i], na, nb, na, k, pc);
      });
    }
  }
  const SKIN = { pyram: [0.0163, 0.054, 0.141], skewb: [0.0107, 0.05, 0.114], minx: [0.0068, 0.022, 0.062], sq1: [0.01, 0.037, 0.1], fto: [0.0105, 0.045, 0.1] };
  function solidMesh(id) {
    const P = root.Puzzles.solid(id), n = id[0] === 'c' ? +id[1] : 0, s = n ? [0.0162 / sqrt(n), 0.11 / n, 0.34 / n] : SKIN[id], o = { gap: s[0], ins: s[1], rad: s[2], seg: n > 4 ? 3 : 4, box: n }, B = bag();
    let ps = [];
    if (n) for (let i = 0; i < n * n * n; i++) { const c = [i % n, Math.floor(i / n) % n, Math.floor(i / n / n)]; if (c.some(v => !v || v === n - 1)) ps.push(boxOf(P.faces.map((v, f) => { const a = f % 3 === 0 ? 1 : f % 3 === 1 ? 0 : 2, up = f < 3, e = c[a] === (up ? n - 1 : 0); return { n: v, d: up ? 2 * (c[a] + 1) / n - 1 : 1 - 2 * c[a] / n, c: e ? f : null }; }))); }
    else ps = [build(P.faces.map((v, i) => ({ n: v, d: 1, c: i })))];
    // 切り分ける。外に面のない中身のかたまりは、できた時点で捨てる
    if (!n) for (const [cn, cd] of P.cuts) ps = ps.flatMap(f => { const d = f.flatMap(x => x.p.map(v => dot(v, cn) - cd)); return max(...d) < 1e-5 || min(...d) > -1e-5 ? [f] : [clip(f, cn, cd), clip(f, mul(cn, -1), -cd)].filter(h => h.some(x => x.c != null)); });
    // 元の面と中心から、puzzles.js のマスの番号を引く
    const find = (c, m) => { let best = 0, bd = 9; P.st.forEach((t, i) => { if (t.f !== c) return; const e = len(add(t.c, m, -1)); if (e < bd) { bd = e; best = i; } }); return best; };
    for (const f of ps) { const at = f.map(x => x.c == null ? null : find(x.c, mean(x.p))); piece(B, f.map((x, i) => ({ ...x, c: at[i] })), o, x => x.c); }
    return B;
  }
  function sq1Mesh(scr) {
    const B = bag(), [gap, ins, rad] = SKIN.sq1;
    for (const q of root.Puzzles.sq1Solid(scr)) piece(B, q.faces.map(f => ({ n: f.n, d: dot(f.n, f.poly[0]), c: f.c, p: f.poly })), { gap, ins, rad, seg: 4 }, x => x.c);
    return B;
  }
  // クロック。色の番号: 0 表の本体 1 裏の本体 2 表の文字盤 3 裏の文字盤 4 針 5 印 6 ピン
  function clockMesh(scr) {
    const { a, front } = root.Puzzles.clockState(scr), B = bag(), O = [0, 0, 0], G = 0.56, R = 0.225;
    // 中心から見える輪郭を、縁を丸めて厚みをつける。s は向き (1 手前、-1 奥)
    const slab = (pts, x, y, z0, z1, e, s, k) => {
      const m = pts.length, P = (p, q, z) => [x + p[0] * q, y + p[1] * q, z * s], r = max(...pts.map(p => Math.hypot(...p))), rings = [[1, z0, 0], ...[0, 0.33, 0.67, 1].map(t => [1 - e / r * (1 - cos(t * PI / 2)), z1 - e * (1 - sin(t * PI / 2)), t * PI / 2])];
      const N = pts.map((p, i) => { const u = pts[(i + m - 1) % m], v = pts[(i + 1) % m]; return unit([v[1] - u[1], u[0] - v[0], 0]); }), nm = (i, t) => [N[i][0] * cos(t), N[i][1] * cos(t), sin(t) * s];
      for (let i = 0; i < m; i++) { const j = (i + 1) % m;
        for (let h = 0; h < 4; h++) { const [q, z, t] = rings[h], [q2, z2, t2] = rings[h + 1]; B.tri(P(pts[i], q, z), P(pts[j], q, z), P(pts[j], q2, z2), nm(i, t), nm(j, t), nm(j, t2), k, O); B.tri(P(pts[i], q, z), P(pts[j], q2, z2), P(pts[i], q2, z2), nm(i, t), nm(j, t2), nm(i, t2), k, O); }
        const [q, z] = rings[4]; B.tri([x, y, z * s], P(pts[i], q, z), P(pts[j], q, z), [0, 0, s], [0, 0, s], [0, 0, s], k, O); }
    };
    const disc = (r, n = 36) => Array.from({ length: n }, (_, i) => [r * cos(i * TAU / n), r * sin(i * TAU / n)]);
    for (const s of [1, -1]) {
      const isF = (s > 0) === front;
      slab(root.Puzzles.RIM, 0, 0, 0, 0.14, 0.05, s, isF ? 0 : 1);
      for (let i = 0; i < 9; i++) {
        const x = (i % 3 - 1) * G * s, y = (1 - Math.floor(i / 3)) * G, t = a[(s > 0 ? 0 : 9) + i] * TAU / 12, rot = ([u, v]) => [(u * cos(t) + v * sin(t)) * s, -u * sin(t) + v * cos(t)];
        slab(disc(R), x, y, 0.13, 0.165, 0.014, s, isF ? 2 : 3); slab(disc(0.026, 12), x, y + R * 0.8, 0.16, 0.176, 0.006, s, 5);
        // 針: 根もとが丸いしずく形
        const hand = [[0, R * 0.7], ...Array.from({ length: 13 }, (_, j) => { const b = -j * PI / 12; return [R * 0.23 * cos(b), R * 0.23 * sin(b) - R * 0.1]; })].map(rot); if (s > 0) hand.reverse();
        slab(hand, x, y, 0.16, 0.19, 0.01, s, 4);
      }
      for (const x of [-1, 1]) for (const y of [-1, 1]) slab(disc(0.05, 20), x * G / 2, y * G / 2, 0.13, 0.2, 0.02, s, 6);
    }
    return B;
  }

  // ---- WebGL ----
  const VS = `attribute vec3 p,n,q;attribute vec3 c;uniform mat3 V;uniform vec3 ax;uniform vec4 an;uniform vec4 S;uniform vec2 O;varying vec3 vn,vp,vc;
vec3 spin(vec3 v){return v*an.x+cross(ax,v)*an.y+ax*dot(ax,v)*(1.-an.x);}
void main(){float h=dot(q,ax);bool m=h>an.z&&h<an.w;vec3 a=V*(m?spin(p):p);vn=V*(m?spin(n):n);vp=a;vc=c;
float w=S.z-a.z;gl_Position=vec4(a.x*S.x*S.z+O.x*w,a.y*S.y*S.z+O.y*w,-a.z/S.w*.5*w,w);}`;
  // 光: 右上手前の主な光、奥からの縁の光、上が明るい部屋の照り返し。色は sRGB から直して計算する
  const FS = `precision highp float;varying vec3 vn,vp,vc;uniform float D;
float box(vec3 r,vec3 d,float a,float b){return smoothstep(a,b,dot(r,normalize(d)));}
void main(){vec3 N=normalize(vn),E=normalize(vec3(0.,0.,D)-vp),A=pow(vc,vec3(2.2));if(dot(N,E)<0.)N=-N;
vec3 Lp=vec3(.36,.52,1.)*D*.85-vp,L=normalize(Lp),H=normalize(L+E);float nl=max(dot(N,L),0.),nv=max(dot(N,E),.02),nh=max(dot(N,H),0.);
vec3 amb=mix(vec3(.40,.42,.47),vec3(.60,.60,.58),smoothstep(-.7,.9,N.y));
float rim=max(dot(N,normalize(vec3(-.84,.3,-.45))),0.);
float a2=.031,g=nh*nh*(a2-1.)+1.;float sp=a2/(3.1416*g*g)*.25*nl/(max(nl,.15)*max(nv,.25));
vec3 R=reflect(-E,N);float F=.04+.5*pow(1.-nv,5.);
float room=.10+.32*smoothstep(-.3,.9,R.y)+2.6*box(R,vec3(-.55,.75,.5),.86,.98)+1.3*box(R,vec3(.8,.25,.45),.9,.99);
vec3 C=A*(amb+vec3(1.,.97,.92)*nl*.72+vec3(.66,.72,.88)*rim*.35)+vec3(1.,.97,.92)*sp*.12+F*room*vec3(.95,.98,1.)*.75;
gl_FragColor=vec4(pow(min(C,1.),vec3(1./2.2)),1.);}`;
  let gl = null, cv = null, loc = null, dead = false, worked = false, meshes = new Map();
  function init() {
    if (dead) return false; if (gl) return !gl.isContextLost();
    try {
      cv = document.createElement('canvas');
      // 絵を計算だけで作る遅い環境では使わない
      gl = cv.getContext('webgl', { alpha: true, antialias: true, depth: true, failIfMajorPerformanceCaveat: true });
      if (!gl) { dead = true; return false; }
      cv.addEventListener('webglcontextlost', e => e.preventDefault());
      // 端末が GPU を手放して戻ったあとは、描けても写す面だけが透明のままのことがある。同じ物は使わず、丸ごと作り直す
      const me = cv; cv.addEventListener('webglcontextrestored', () => { if (cv === me) renew(); });
      setup(); worked = true; return true;
    } catch (e) { dead = true; gl = null; return false; }
  }
  // 小さく 1 つ描いてみて、何も写らなければ true
  function blank() {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 24;
    return cube(x, root.Cube.solved(), 24, 24, { yaw: -32, pitch: 28 }, Array(6).fill('#ffffff')) && !x.getImageData(0, 0, 24, 24).data.some(Boolean);
  }
  // 作り直して、画面の絵も描き直す。それでも写らなければ平らな絵にする
  function renew() {
    gl = cv = null; dead = false; kept.clear(); if (blank()) dead = true;
    root.dispatchEvent(new Event('look-renew')); root.dispatchEvent(new Event('resize'));
  }
  // 裏から戻ったとき。知らせが来ないまま消えていることもあるので、確かめる
  const back = () => { if (worked && !document.hidden && (!gl || gl.isContextLost() || blank())) renew(); };
  document.addEventListener('visibilitychange', back); root.addEventListener('pageshow', back);
  function setup() {
    meshes = new Map(); const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
    gl.useProgram(pr); loc = {}; for (const k of 'pnqc') { loc[k] = gl.getAttribLocation(pr, k); gl.enableVertexAttribArray(loc[k]); } for (const k of ['V', 'ax', 'an', 'S', 'O', 'D']) loc['u' + k] = gl.getUniformLocation(pr, k);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  }
  function mesh(key, make) {
    let m = meshes.get(key); if (m) { meshes.delete(key); meshes.set(key, m); return m; }
    const B = make(); m = { n: B.slot.length, slot: B.slot, vb: gl.createBuffer(), cb: gl.createBuffer(), col: null };
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(B.v), gl.STATIC_DRAW); meshes.set(key, m);
    if (meshes.size > 14) { const [k, o] = meshes.entries().next().value; gl.deleteBuffer(o.vb); gl.deleteBuffer(o.cb); meshes.delete(k); }
    return m;
  }
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  // size: 1 の長さが何 px か / R: いちばん遠い点までの長さ / cols: 番号ごとの色
  function render(ctx, m, w, h, o, size, R, cols, oy = 0, anim = null) {
    const t = ctx.getTransform(), r = Math.hypot(t.a, t.b) || 1, W = Math.ceil(w * r), H = Math.ceil(h * r); if (!W || !H) return true;
    if (cv.width < W || cv.height < H) { cv.width = max(cv.width, W); cv.height = max(cv.height, H); }
    const key = cols.join();
    gl.bindBuffer(gl.ARRAY_BUFFER, m.cb);
    if (m.col !== key) { m.col = key; const c = cols.map(x => rgb(x || BODY)), b = rgb(BODY), u = new Uint8Array(m.n * 4); m.slot.forEach((k, i) => u.set(k < 0 ? b : c[k], i * 4)); gl.bufferData(gl.ARRAY_BUFFER, u, gl.DYNAMIC_DRAW); }
    gl.vertexAttribPointer(loc.c, 3, gl.UNSIGNED_BYTE, true, 4, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); ['p', 'n', 'q'].forEach((k, i) => gl.vertexAttribPointer(loc[k], 3, gl.FLOAT, false, 36, i * 12));
    const cy = cos(o.yaw * PI / 180), sy = sin(o.yaw * PI / 180), cp = cos(o.pitch * PI / 180), sp = sin(o.pitch * PI / 180), D = R * 4.6;
    gl.uniformMatrix3fv(loc.uV, false, o.rot || (o.roll ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]].flatMap(root.Puzzles.eye(o)) : 0) || [cy, sy * sp, -sy * cp, 0, cp, sp, sy, -cy * sp, cy * cp]);
    gl.uniform3fv(loc.uax, anim ? anim.ax : [0, 1, 0]); gl.uniform4f(loc.uan, anim ? cos(anim.a) : 1, anim ? sin(anim.a) : 0, anim ? anim.lo : 9, anim ? anim.hi : 9);
    gl.uniform4f(loc.uS, 2 * size / w, 2 * size / h, D, R * 1.2); gl.uniform2f(loc.uO, 0, -2 * oy / h); gl.uniform1f(loc.uD, D);
    gl.viewport(0, cv.height - H, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, m.n);
    ctx.drawImage(cv, 0, 0, W, H, 0, 0, W / r, H / r); return true;
  }

  // 3×3 (cube.js の持ち方)。anim は回している途中の 1 手
  function cube(ctx, c, w, h, o, pal, anim) {
    if (!init()) return false;
    const P = root.Puzzles.solid('c3'), at = new Map(c.flatMap(q => q.st.map(s => [q.p + '|' + s.n.map(Math.round), s.c])));
    const cols = P.st.map(s => { const n = P.faces[s.f], k = at.get(s.c.map((v, i) => Math.round(v * 1.5 - n[i] * 0.5)) + '|' + n); return k == null ? null : pal[k]; });
    return render(ctx, mesh('c3', () => solidMesh('c3')), w, h, o, min(w, h) / 5.1 * 1.5, sqrt(3), cols, 0, anim && { ax: [0, 1, 2].map(i => +(i === anim.axis)), a: anim.a, lo: (min(...anim.layers) - 0.5) / 1.5, hi: (max(...anim.layers) + 0.5) / 1.5 });
  }
  function puzzle(ctx, id, scr, w, h, o, colors, mid) {
    if (!init()) return false;
    const k = min(w, h), pal = o.palette;
    if (id === 'sq1') return render(ctx, mesh('sq1|' + (scr.p ? scr.p.join() + scr.mid : scr), () => sq1Mesh(scr)), w, h, o, k / 2.12 / sqrt(3), sqrt(3), pal, 0, mid);
    if (id === 'clock') return render(ctx, mesh('clock|' + scr, () => clockMesh(scr)), w, h, o, k / 2.2, 1.12, [pal[5], '#414757', '#23262e', pal[5], '#ffffff', pal[3], pal[3]]);
    const P = root.Puzzles.solid(id), a = Array.isArray(scr) ? scr : root.Puzzles.solidState(id, scr), col = colors(id, pal);
    return render(ctx, mesh(id, () => solidMesh(id)), w, h, o, k / 2.12 / P.size, P.size, a.map(x => col[x] || o.dim), id === 'pyram' ? h * 0.1 : 0, mid);
  }

  // ---- 小さな絵: 一度描いたものは取っておく。まだのものは先に平らな絵を出し、手が空いたときに 1 枚ずつ描く ----
  const kept = new Map(), wait = new Map(); let idle = 0;
  const later = f => root.requestIdleCallback ? root.requestIdleCallback(f, { timeout: 600 }) : setTimeout(f, 30);
  function icon(cv, ctx, w, h, ev, pal) {
    const Z = root.Puzzles, key = [Z.EV[ev].p, cv.width, cv.height, pal].join('|'), o = { ...Z.viewIcon(ev), palette: pal }, got = kept.get(key);
    const put = c => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(c, 0, 0); ctx.restore(); };
    wait.delete(cv); if (got) return put(got);
    Z.draw3d(ctx, ev, '', w, h, { ...o, flat: true }); if (dead || !cv.width) return;
    wait.set(cv, () => {
      let c = kept.get(key);
      if (!c) { if (!init()) return; c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.scale(cv.width / w, cv.height / h); Z.draw3d(x, ev, '', w, h, o); if (gl.isContextLost()) return; if (kept.size > 60) kept.clear(); kept.set(key, c); }
      put(c);
    });
    if (!idle) idle = later(step);
  }
  function step() {
    idle = 0; const [cv, f] = wait.entries().next().value || []; if (!cv) return;
    wait.delete(cv); if (cv.isConnected) f(); if (wait.size) idle = later(step);
  }
  root.Look = { cube, puzzle, icon };
})(window);
