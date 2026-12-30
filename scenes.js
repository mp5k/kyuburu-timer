// テーマの背景 (紙・海・森・桜) と、テーマごとの自己ベストの演出。
// 背景を描くのは開いたときと大きさが変わったときだけ。漂うもの (花びらなど) は数個の要素を CSS で動かす。演出の間だけ毎コマ描く
(() => {
  'use strict';
  const TAU = Math.PI * 2, RND = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cl = v => Math.max(0, Math.min(1, v)), out = v => 1 - (1 - cl(v)) ** 3, mix = (a, b, t) => a + (b - a) * t, calm = matchMedia('(prefers-reduced-motion: reduce)');
  let box = null, name = '', key = '', was = '', fx = null;
  const el = (t, c, p) => { const e = document.createElement(t); e.className = c; p.append(e); return e; };
  const poly = (x, c, l) => { x.fillStyle = c; x.beginPath(); l.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  const glow = (x, X, Y, r, c, a) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); x.globalAlpha = 1; };
  const sky = (x, w, h, l) => { const g = x.createLinearGradient(0, 0, 0, h); l.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  // なだらかな稜線。波を 3 つ重ねる
  const ridge = (w, y, amp, seed, step = 4) => { const r = RND(seed), p = [r() * 9, r() * 9, r() * 9], l = []; for (let X = -step; X <= w + step; X += step) { const u = X / 393; l.push([X, y + amp * (Math.sin(u * 3.1 + p[0]) * .6 + Math.sin(u * 7.3 + p[1]) * .28 + Math.sin(u * 17 + p[2]) * .1)]); } return l; };
  const land = (x, l, h, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(l[0][0], h + 9); l.forEach(p => x.lineTo(...p)); x.lineTo(l[l.length - 1][0], h + 9); x.closePath(); x.fill(); };
  // ---- 形 ----
  // 花びら: 先に小さな切れ込み。原点が付け根、長さ 1
  const petal = (x, s) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-.55 * s, -.3 * s, -.5 * s, -.86 * s, -.14 * s, -s); x.lineTo(0, -.86 * s); x.lineTo(.14 * s, -s); x.bezierCurveTo(.5 * s, -.86 * s, .55 * s, -.3 * s, 0, 0); x.fill(); };
  const flower = (x, X, Y, s, a, c, core) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = c; for (let i = 0; i < 5; i++) { petal(x, s); x.rotate(TAU / 5); } x.strokeStyle = core; x.fillStyle = core; x.lineWidth = Math.max(.5, s * .05); for (let i = 0; i < 7; i++) { x.rotate(TAU / 7); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -s * .38); x.stroke(); x.beginPath(); x.arc(0, -s * .4, s * .05, 0, 7); x.fill(); } x.restore(); };
  // 折り鶴。u は羽の上がり方 (-1〜1)
  const crane = (x, s, u, c) => { const p = l => l.map(([a, b]) => [a * s, b * s]), top = -1.02 * u; poly(x, c[2], p([[.02, .02], [-.42, top * .92], [.34, -.02]])); poly(x, c[1], p([[-.1, .02], [-1.05, -.5], [-.3, .24]])); poly(x, c[1], p([[.16, .02], [.86, -.56], [.34, .24]])); poly(x, c[2], p([[.86, -.56], [1.12, -.36], [.78, -.46]])); poly(x, c[0], p([[-.34, .02], [.4, .02], [.3, .26], [.02, .4], [-.28, .26]])); poly(x, c[3], p([[-.3, .06], [.2, top], [.36, .08], [.02, .2]])); };
  const fish = (x, s) => { x.beginPath(); x.moveTo(s, 0); x.quadraticCurveTo(.2 * s, -.42 * s, -.62 * s, -.04 * s); x.lineTo(-s, -.34 * s); x.lineTo(-.86 * s, 0); x.lineTo(-s, .34 * s); x.lineTo(-.62 * s, .04 * s); x.quadraticCurveTo(.2 * s, .42 * s, s, 0); x.fill(); };
  // こちらへ泳いでくるシロナガスクジラ。背骨に沿った断面の立体を、遠近をつけて描く (描くのは 1 度だけ)
  // o: yaw 横向きの度合い, pitch 上向き, roll, D 目からの距離 (近いほど遠近が強い), bend 体のしなり。原点が頭の先あたり
  function whale(x, S, o) {
    const L = 11.5, U = [0, .015, .05, .11, .2, .3, .45, .6, .75, .88, 1], WD = [.03, .3, .56, .8, .98, 1.04, .96, .72, .4, .17, .07], TP = [.02, .09, .17, .3, .5, .66, .68, .56, .39, .23, .13], BT = [.03, .2, .42, .66, .9, .97, .8, .54, .35, .22, .13];
    const at = (T, u) => { let i = 0; while (i < U.length - 2 && u > U[i + 1]) i++; const t = (u - U[i]) / (U[i + 1] - U[i]), a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(U.length - 1, i + 2)], h = U[i + 1] - U[i], m0 = i ? (c - a) / (U[i + 1] - U[i - 1]) * h : c - b, m1 = i < U.length - 2 ? (d - b) / (U[i + 2] - U[i]) * h : c - b; return (2 * t ** 3 - 3 * t * t + 1) * b + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * c + (t ** 3 - t * t) * m1; };
    const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), cr = Math.cos(o.roll || 0), sr = Math.sin(o.roll || 0);
    // 体の座標 (右, 上, 前) → 目の座標。鼻先が原点
    const T = ([X, Y, u]) => { const a = X + (o.bend || 0) * u * u, b = Y + (o.arch || 0) * u * u - (o.arch || 0) * .5 * u, z = -u * L, X1 = a * cr - b * sr, Y1 = a * sr + b * cr, Y2 = Y1 * cp + z * sp, Z2 = z * cp - Y1 * sp; return [X1 * cy + Z2 * sy, Y2, Z2 * cy - X1 * sy]; };
    const pr = p => { const k = S * o.D / (o.D - p[2]); return [p[0] * k, -p[1] * k]; }, V = (u, a) => { const c = Math.cos(a); return [at(WD, u) * Math.sin(a), (c > 0 ? at(TP, u) : at(BT, u)) * c, u]; };
    const NU = 96, NA = 72, G = [], q = RND(19), seed = Array.from({ length: 4096 }, q), nz = (a, b) => { const i = Math.floor(a), j = Math.floor(b), s = v => v * v * (3 - 2 * v), u = s(a - i), v = s(b - j), n = (m, k) => seed[((m & 63) << 6) + (k & 63)]; return mix(mix(n(i, j), n(i + 1, j), u), mix(n(i, j + 1), n(i + 1, j + 1), u), v); };
    for (let i = 0; i <= NU; i++) { const u = (i / NU) ** 1.35, r = []; for (let j = 0; j <= NA; j++) { const p = T(V(u, j / NA * TAU)); r.push([p, pr(p)]); } G.push(r); }
    const C = o.c, rgb = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), css = c => `rgb(${c.map(Math.round)})`, fog = z => cl((-z - o.near) / o.far) ** .8, tone = (l, z) => css(rgb(l < .5 ? rgb(C[0], C[1], l * 2) : rgb(C[1], C[2], l * 2 - 1), C[3], fog(z)));
    // ひれ: 縁の点を 3 次元で置いて塗る
    const fin = (l, a, b, za) => { const P = l.map(p => T(p)), Q = P.map(pr), n = Q.length >> 1, g = x.createLinearGradient(...Q[0], ...Q[n]); g.addColorStop(0, tone(a, P[0][2])); g.addColorStop(1, tone(b, P[n][2])); x.fillStyle = g; x.beginPath(); const m = (s, t) => [(s[0] + t[0]) / 2, (s[1] + t[1]) / 2]; x.moveTo(...Q[0]); for (let i = 1; i < Q.length - 1; i++) x.quadraticCurveTo(...Q[i], ...m(Q[i], Q[i + 1])); x.lineTo(...Q[Q.length - 1]); x.closePath(); x.fill(); };
    const e = .985, fl = s => fin([[0, .06, e - .02], [s * .3, .08, e - .012], [s * .95, .34, e + .03], [s * 1.75, .86, e + .085], [s * 1.62, .98, e + .1], [s * .9, .86, e + .088], [s * .3, .8, e + .078], [0, .66, e + .066]], .72, .5);
    const pec = s => { const r = (a, b, u) => [s * (.84 + a * .74), -.45 - b * .85, u]; fin([r(0, 0, .27), r(.35, .22, .275), r(1.0, .72, .315), r(1.62, 1.22, .385), r(1.75, 1.34, .425), r(1.45, 1.12, .425), r(.8, .62, .39), r(.2, .2, .35), r(0, 0, .34)], .62, .2); };
    fl(1); fl(-1); const near = sy > 0 ? -1 : 1; pec(-near);
    fin([[0, .36, .735], [0, .5, .757], [0, .66, .775], [0, .56, .785], [0, .34, .8]], .7, .6);
    // 胴。見えている面だけ、奥から
    const quads = []; for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const [a, A] = G[i][j], [b, B] = G[i + 1][j], [c, D] = G[i + 1][j + 1], [d, E] = G[i][j + 1]; if ((D[0] - A[0]) * (E[1] - B[1]) - (D[1] - A[1]) * (E[0] - B[0]) <= 0) continue; const s = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], t = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], m = -Math.hypot(...n) * (n[2] < 0 ? 1 : -1) || 1; quads.push([a[2] + c[2], A, B, D, E, n[0] / m, n[1] / m, n[2] / m, (i / NU) ** 1.35, j / NA]); }
    quads.sort((a, b) => a[0] - b[0]); x.lineWidth = .7; x.lineJoin = 'round';
    for (const [z, A, B, D, E, nx, ny, , u, v] of quads) { const up = ny * .5 + .5, sp = nz(u * 17, v * 9) * .7 + nz(u * 27 + 9, v * 14) * .3, w = Math.abs(nz(u * 17 + v * 7, v * 9 + 40) - .5); let l = .1 + up ** 1.5 * .72 + (sp - .5) * .3 * (.35 + up); l += ny > .1 ? cl(1 - w * 11) * .24 * ny : 0; if (v > .27 && v < .73 && u < .5) l += .05; x.fillStyle = x.strokeStyle = tone(cl(l), z / 2); x.beginPath(); x.moveTo(...A); x.lineTo(...B); x.lineTo(...D); x.lineTo(...E); x.closePath(); x.fill(); x.stroke(); }
    // 体の上の線 (のどの畝・口)。裏へ回った所は描かない
    const line = (f, u0, u1, c, wd, al) => { let on = 0; x.strokeStyle = c; x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const ua = mix(u0, u1, (i / 46) ** 1.4), ub = mix(u0, u1, ((i + 1) / 46) ** 1.4), a = f(ua), P = T(V(ua, a)), P2 = T(V(ub, f(ub))), e1 = pr(P), e2 = pr(T(V(ua, a + .03))), e3 = pr(T(V(ua + .004, a))), face = (e3[0] - e1[0]) * (e2[1] - e1[1]) - (e3[1] - e1[1]) * (e2[0] - e1[0]); if (face <= 0) continue; const k = o.D / (o.D - P[2]); x.globalAlpha = al * (1 - fog(P[2])) * cl((1 - (i / 46)) * 4) * cl(face / (S * S * k * k) * 5000); x.lineWidth = wd * S * k; x.beginPath(); x.moveTo(...e1); x.lineTo(...pr(P2)); x.stroke(); } x.globalAlpha = 1; };
    for (let i = 0; i < 27; i++) { const a = 1.98 + i * .088, f = u => mix(Math.PI, a, cl(u / .05) ** .5); line(f, .008, .5 - Math.abs(i - 13) * .008, css(C[0]), .028, .5); line(u => f(u) + .034, .008, .48, css(C[2]), .014, .16); }
    for (const s of [1, -1]) { const f = u => s * (1.5 - .1 * Math.sin(cl(u / .19) * Math.PI) + cl((u - .15) / .05) ** 2 * .34); line(f, .0, .205, css(C[0]), .05, 1.2); line(u => f(u) - s * .045, .0, .19, css(C[2]), .025, .5);
      const P = T(V(.2, s * 1.62)), Q = pr(P), k = S * o.D / (o.D - P[2]); if (s === near) { x.fillStyle = css(rgb(C[0], [0, 0, 0], .55)); x.beginPath(); x.ellipse(Q[0], Q[1], .045 * k, .034 * k, 0, 0, 7); x.fill();  } }
    line(() => 0, .01, .2, css(C[2]), .06, .35);
    // 細かなまだら
    for (let i = 0; i < 260; i++) { const u = .02 + q() ** 1.3 * .8, a = (q() - .5) * 3.1, p = T(V(u, a)), e1 = pr(p), e2 = pr(T(V(u, a + .03))), e3 = pr(T(V(u + .004, a))); if ((e3[0] - e1[0]) * (e2[1] - e1[1]) - (e3[1] - e1[1]) * (e2[0] - e1[0]) <= 0) continue; const k = S * o.D / (o.D - p[2]); x.globalAlpha = (.08 + q() * .16) * (1 - fog(p[2])); x.fillStyle = css(q() < .6 ? C[2] : C[0]); x.beginPath(); x.ellipse(...e1, (.02 + q() * .05) * k, (.012 + q() * .02) * k, Math.atan2(e3[1] - e1[1], e3[0] - e1[0]), 0, 7); x.fill(); } x.globalAlpha = 1;
    pec(near);
  }
  // 小魚の群れ: 流れの線に沿って、まん中ほど密に
  const school = (x, X, Y, L, D, n, z, a, c, al, seed) => { const q = RND(seed); x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = c; for (let i = 0; i < n; i++) { const u = (q() + q() + q()) / 1.5 - 1, v = (q() + q()) - 1, bend = Math.sin(u * 2.3) * D * .55, k = .6 + q() * .7; x.save(); x.translate(u * L, v * D * (1 - u * u * .7) + bend); x.rotate(Math.cos(u * 2.3) * D * 1.26 / L + (q() - .5) * .22); x.globalAlpha = al * (.45 + q() * .55); fish(x, z * k); x.restore(); } x.restore(); };
  // 和紙の肌: 繊維のもつれを凹凸とみなし、左上からの光で明暗を付けた 1 枚を敷きつめる
  let washi = null;
  function grain() {
    if (washi) return washi; const N = 512, q = RND(303), H = new Float32Array(N * N), at = (X, Y) => H[(Y + N) % N * N + (X + N) % N], c = document.createElement('canvas'); c.width = c.height = N;
    const low = Array.from({ length: 1600 }, q), lo = (X, Y) => { const g = 40 / N, a = X * g, b = Y * g, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, p = (m, n) => low[(n % 40) * 40 + m % 40]; return mix(mix(p(i, j), p(i + 1, j), u), mix(p(i, j + 1), p(i + 1, j + 1), u), v); }; for (let i = 0; i < N * N; i++) H[i] = q() * .5 + lo(i % N, Math.floor(i / N)) * 1.1;
    for (let i = 0; i < 260; i++) { let X = q() * N, Y = q() * N, a = q() * TAU; const l = 30 + q() * 130, z = .2 + q() * .7, bend = (q() - .5) * .05; for (let t = 0; t < l; t++) { a += bend; X += Math.cos(a); Y += Math.sin(a); const m = (Math.floor(Y) % N + N) % N * N + (Math.floor(X) % N + N) % N; H[m] += z * Math.sin(t / l * Math.PI); } }
    const S = new Float32Array(N * N); for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) S[Y * N + X] = (at(X, Y) * 2 + at(X + 1, Y) + at(X, Y + 1) + at(X - 1, Y) + at(X, Y - 1)) / 6;
    const x = c.getContext('2d'), im = x.createImageData(N, N); for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) { const i = Y * N + X, d = S[i] - S[(Y + N - 1) % N * N + (X + N - 1) % N], o = i * 4, up = d > 0; im.data[o] = up ? 255 : 104; im.data[o + 1] = up ? 253 : 82; im.data[o + 2] = up ? 244 : 48; im.data[o + 3] = Math.min(120, Math.abs(d) * (up ? 300 : 150)); } x.putImageData(im, 0, 0);
    return washi = c;
  }
  const rough = (x, w, h, a) => { x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, x.canvas.width, x.canvas.height); x.restore(); };
  const fir = (x, X, Y, H, c, r) => { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y - H); const n = Math.max(5, Math.round(H / 9)), W = H * .2; for (let i = 1; i <= n; i++) { const t = i / n, e = W * t ** .85 * (.82 + r() * .36); x.lineTo(X + e, Y - H + H * t * .96); x.lineTo(X + e * .5, Y - H + H * t * .94); } x.lineTo(X + W * .12, Y + 4); x.lineTo(X - W * .12, Y + 4); for (let i = n; i; i--) { const t = i / n, e = W * t ** .85 * (.82 + r() * .36); x.lineTo(X - e * .5, Y - H + H * t * .94); x.lineTo(X - e, Y - H + H * t * .96); } x.closePath(); x.fill(); };
  // 鹿。右向き、肩までの高さが s
  const deer = (x, s, c) => { x.save(); x.scale(s, s); x.fillStyle = x.strokeStyle = c; x.lineJoin = x.lineCap = 'round'; x.beginPath(); x.moveTo(-.62, -.92); x.bezierCurveTo(-.3, -1.02, .1, -.94, .34, -1.02); x.bezierCurveTo(.46, -1.12, .5, -1.32, .54, -1.5); x.lineTo(.66, -1.56); x.lineTo(.92, -1.4); x.lineTo(.9, -1.33); x.lineTo(.7, -1.32); x.bezierCurveTo(.66, -1.1, .62, -.8, .44, -.64); x.bezierCurveTo(.2, -.56, -.2, -.56, -.4, -.6); x.bezierCurveTo(-.6, -.62, -.72, -.76, -.62, -.92); x.fill();
    for (const [a, b, d, e] of [[-.56, -.62, -.6, .1], [-.4, -.4, -.34, .08], [.26, .3, .27, .08], [.42, .46, .43, .08]]) { x.lineWidth = e; x.beginPath(); x.moveTo(a, -.7); x.lineTo(b, -.34); x.lineTo(d, 0); x.stroke(); }
    x.lineWidth = .035; x.beginPath(); x.moveTo(.58, -1.52); x.bezierCurveTo(.42, -1.7, .4, -1.9, .56, -2.08); x.moveTo(.45, -1.72); x.lineTo(.3, -1.86); x.moveTo(.43, -1.86); x.lineTo(.34, -2.04); x.moveTo(.64, -1.54); x.bezierCurveTo(.64, -1.74, .72, -1.88, .9, -1.98); x.moveTo(.67, -1.74); x.lineTo(.6, -1.92); x.moveTo(.75, -1.86); x.lineTo(.74, -2.04); x.stroke(); poly(x, c, [[.56, -1.5], [.42, -1.6], [.54, -1.42]]); x.restore(); };

  // ---- 背景。b は動かない奥、f は手前 (記録などの画面では薄くする)。k は大きさの単位 (幅 393 で 1) ----
  const DRAW = {
    sakura({ b, f, w, h, cx, cy, r, k, x0, x1, nb }) {
      sky(b, w, h, [[0, '#f9dfe8'], [.38, '#fbe9ee'], [.62, '#fdeee6'], [.8, '#fbe3e4'], [1, '#f3d3de']]);
      glow(b, cx, cy, r * 1.75, '#fff6ea', .95); b.fillStyle = '#fff'; b.globalAlpha = .34; b.beginPath(); b.arc(cx, cy, r, 0, TAU); b.fill(); b.globalAlpha = 1;
      // 富士: 輪 (夕日) の下に頂がかかる
      const py = cy + r * .69, px = cx - 6 * k, W = 330 * k, slope = v => W * (.055 + .945 * v ** 1.55), H = Math.max(150 * k, (h - py) * .8), side = d => Array.from({ length: 41 }, (_, i) => [px + d * slope(i / 40), py + H * i / 40]);
      const L = side(-1), R = side(1), g = b.createLinearGradient(0, py, 0, py + H); g.addColorStop(0, '#c9b4d4'); g.addColorStop(.45, '#dcc0d6'); g.addColorStop(1, '#f6dbe3'); b.fillStyle = g; b.beginPath(); b.moveTo(...L[0]); b.lineTo(px - 7 * k, py + 2.5 * k); b.lineTo(px + 3 * k, py - .5 * k); b.lineTo(px + 10 * k, py + 2.5 * k); b.lineTo(...R[0]); R.forEach(p => b.lineTo(...p)); L.slice().reverse().forEach(p => b.lineTo(...p)); b.fill();
      // 雪: 頂から、尾根に沿って長さのちがう筋で下りる
      b.fillStyle = '#fffafa'; const at = H * .27, half = v => slope(at * v / H), tip = [[-1, .62], [-.8, .5], [-.66, .84], [-.5, .56], [-.34, 1.04], [-.2, .64], [-.02, 1.2], [.14, .7], [.3, 1.1], [.44, .6], [.6, .92], [.76, .52], [.9, .7], [1, .5]];
      b.beginPath(); b.moveTo(px - slope(0), py); b.lineTo(px - 7 * k, py + 2.5 * k); b.lineTo(px + 3 * k, py - .5 * k); b.lineTo(px + 10 * k, py + 2.5 * k); b.lineTo(px + slope(0), py); for (let q = .04; q <= .5; q += .04) b.lineTo(px + half(q), py + at * q);
      for (let n = tip.length - 1; n >= 0; n--) { const [u, v] = tip[n], X = px + u * half(v), Y = py + at * v; if (n === tip.length - 1) { b.lineTo(X, Y); continue; } const [u0, v0] = tip[n + 1], X0 = px + u0 * half(v0), Y0 = py + at * v0; b.bezierCurveTo(mix(X0, X, .35), mix(Y0, Y, .2), mix(X0, X, .7), mix(Y0, Y, .55), X, Y); } for (let q = .6; q >= 0; q -= .04) b.lineTo(px - half(q), py + at * q); b.fill();
      b.save(); b.globalAlpha = .13; poly(b, '#7d5f93', [[px + 3 * k, py], [px + 10 * k, py + 2.5 * k], ...R, [px + W * .3, py + H], [px + W * .12, py + H * .5], [px + 12 * k, py + H * .2]]); b.restore();
      for (let i = 0; i < 5; i++) { const Y = py + H * (.44 + i * .1), X = w * [.12, .82, .3, .7, .5][i], m = b.createRadialGradient(0, 0, 0, 0, 0, 1); m.addColorStop(0, '#fff4f1'); m.addColorStop(1, '#fff4f100'); b.save(); b.translate(X, Y); b.scale(190 * k, 15 * k); b.globalAlpha = .85; b.fillStyle = m; b.fillRect(-1, -1, 2, 2); b.restore(); }
      land(b, ridge(w, py + H * .84, 9 * k, 3), h, '#efcbd8'); land(b, ridge(w, py + H * .98, 8 * k, 8), h, '#e9bccd');
      // 枝: 右上と左下から
      const bud = [], limb = (X, Y, a, len, wd, d, rr) => { const st = 7; for (let i = 0; i < st; i++) { const nx = X + Math.cos(a) * len / st, ny = Y + Math.sin(a) * len / st; f.strokeStyle = '#7b5563'; f.lineWidth = Math.max(.7, wd * (1 - i / st * .45)); f.lineCap = 'round'; f.beginPath(); f.moveTo(X, Y); f.lineTo(nx, ny); f.stroke(); X = nx; Y = ny; a += (rr() - .5) * .34; if (d > 0 && i > 1 && rr() < .62) limb(X, Y, a + (rr() < .5 ? -1 : 1) * (.45 + rr() * .5), len * (.38 + rr() * .24), wd * .5, d - 1, rr); if (wd < 3.2 * k && rr() < .75) bud.push([X + (rr() - .5) * 9 * k, Y + (rr() - .5) * 9 * k, rr()]); } bud.push([X, Y, rr()], [X + 5 * k, Y - 4 * k, rr()]); };
      const wide = cl((x1 - x0 - 480) / 300), L1 = (1 + wide * .7) * k; // 展開図の横の列より下から出す (画面の上に余白がある端末では、輪と展開図が近い)
      const dy = Math.max(0, nb + 6 * k - (cy - r * (1.62 + wide * .3)));
      limb(x1 + 16 * k, dy + cy - r * (1.62 + wide * .3), 2.7, 96 * L1, 6.4 * k, 2, RND(21)); limb(x1 + 8 * k, dy + cy - r * (1.36 + wide * .3), 2.28, 74 * L1, 4.2 * k, 2, RND(4)); limb(x0 - 14 * k, dy + cy - r * 1.44, .5, 74 * L1, 4.4 * k, 2, RND(33));
      const rr = RND(9); for (const [X, Y, q] of bud) for (let i = 0; i < 2; i++) flower(f, X + (rr() - .5) * 13 * k, Y + (rr() - .5) * 13 * k, (4.4 + rr() * 4) * k, rr() * TAU, ['#f6b3c7', '#f9c6d5', '#fddde6', '#ef9db6'][Math.floor(rr() * 4)], '#c4587d');
    },
    umi({ b, m, f, w, h, cx, cy, r, k, wy, deep, ws, hx, hy }) {
      sky(b, w, h, [[0, '#175a88'], [.16, '#124f7d'], [.45, '#0d3f6c'], [.75, '#0a2f55'], [1, '#07233f']]);
      // 水面からの光
      const rnd = RND(12), sx = w * .72; b.save(); b.globalCompositeOperation = 'screen'; for (let i = 0; i < 11; i++) { const a = -.62 + i * .115 + rnd() * .05, t = (16 + rnd() * 34) * k, len = h * (.55 + rnd() * .4), g = b.createLinearGradient(0, 0, 0, len); g.addColorStop(0, '#b4effa'); g.addColorStop(1, '#9be4f400'); b.save(); b.translate(sx + (i - 5) * 26 * k, -20); b.rotate(-a * .9 + .1); b.globalAlpha = .045 + rnd() * .07; b.fillStyle = g; b.beginPath(); b.moveTo(-t * .25, 0); b.lineTo(t * .25, 0); b.lineTo(t, len); b.lineTo(-t, len); b.fill(); b.restore(); } b.restore();
      glow(b, sx, -h * .02, h * .4, '#bff1f7', .17);
      // 奥の海底と、エイと、小魚の群れ。遠いものほど水の色に近づける
      const haze = (y, c) => { land(b, ridge(w, y, 20 * k, Math.round(y)), h, c); }; haze(h * .77, '#0e3f6b'); haze(h * .82, '#0c375f');
      const big = deep ? 1.55 : 1;
      school(b, w * .15, cy - r * 1.2, 82 * k, 25 * k, 120, 4 * k, -.2, '#8edbee', .62, 5); school(b, w * .97, cy + r * .42, 74 * k, 32 * k, 95, 3.3 * k, -.55, '#6cc0da', .5, 8); if (deep) school(b, w * .02, cy + r * .5, 62 * k, 30 * k, 80, 3.2 * k, .4, '#6cc0da', .48, 13); school(b, cx + r * .1, cy + r * .8, r * .8, 15 * k, 90, 2.3 * k, .06, '#4d9fc4', .42, 27);
      if (w > 700) { school(b, w * .3, h * .3, 120 * k, 30 * k, 130, 3 * k, .12, '#6cc0da', .4, 21); }
      // 鯨 (別の 1 枚)。左の奥の暗がりから、右の手前へ近づいてくる
      m.save(); m.translate(hx, hy); whale(m, ws, { yaw: .66, pitch: -.3, roll: -.2, D: 5.6, bend: -1.1, near: -.9, far: 10.5, c: [[7, 38, 70], [33, 98, 142], [128, 196, 220], [14, 62, 104]] }); m.restore();
      school(m, hx - r * .3, hy + 30 * k * big, 52 * k, 7 * k, 46, 2.1 * k, -.08, '#c9f1f9', .6, 34);
      // 数字のまわりは暗い水にして、文字を読みやすく。鯨の背もそこへ溶ける
      m.globalCompositeOperation = 'destination-out'; glow(m, cx, cy + 14 * k, r * .95, '#000000', .95); glow(m, cx, cy + 14 * k, r * .8, '#000000', .7); m.globalCompositeOperation = 'source-over'; glow(b, cx, cy, r * 1.1, '#0a2f55', .5);
      // 水の中の細かな粒
      const sn = RND(61); for (let i = 0; i < w * h / 2600; i++) { b.globalAlpha = .08 + sn() * .3; b.fillStyle = '#d3f3fa'; b.beginPath(); b.arc(sn() * w, sn() * h, (.35 + sn() ** 3 * 1.1) * k, 0, 7); b.fill(); } b.globalAlpha = 1;
      // 海底
      land(f, ridge(w, h * .885, 14 * k, 4), h, '#0b3156'); const q = RND(7), weed = (X, Y, H, c) => { f.strokeStyle = f.fillStyle = c; f.lineCap = 'round'; const sway = (q() - .5) * 26 * k; f.lineWidth = 1.6 * k; f.beginPath(); f.moveTo(X, Y); f.bezierCurveTo(X + sway, Y - H * .35, X - sway, Y - H * .7, X + sway * .5, Y - H); f.stroke(); for (let i = 2; i < H / (7 * k); i++) { const t = i * 7 * k / H, u = 1 - t, px = u ** 3 * X + 3 * u * u * t * (X + sway) + 3 * u * t * t * (X - sway) + t ** 3 * (X + sway * .5), py = Y - H * (3 * u * u * t * .35 + 3 * u * t * t * .7 + t ** 3); f.save(); f.translate(px, py); f.rotate(i % 2 ? 1.05 : -1.05); f.beginPath(); f.ellipse(0, -5.5 * k, 2 * k, 6.5 * k * (1 - t * .45), 0, 0, 7); f.fill(); f.restore(); } };
      for (const [u, H, c] of [[.03, 190, '#0f436d'], [.09, 130, '#0c3a61'], [.15, 86, '#0f436d'], [.88, 120, '#0c3a61'], [.94, 210, '#0f436d'], [.985, 150, '#0c3a61']]) weed(w * u, h * .92, H * k, c);
      land(f, ridge(w, h * .925, 9 * k, 15), h, '#082845');
    },
    mori({ b, f, w, h, cx, cy, r, k }) {
      sky(b, w, h, [[0, '#0f2f24'], [.3, '#1b4a37'], [.56, '#2f6047'], [.72, '#275640'], [1, '#12352a']]);
      glow(b, cx, cy + r * .1, r * 2.1, '#d9e6a6', .2);
      const rnd = RND(3), rows = [[.66, 9, 34, '#3d6f55', 44], [.72, 11, 52, '#2f6049', 34], [.79, 11, 78, '#234f3c', 26]];
      for (const [y, amp, H, c, n] of rows) { const l = ridge(w, h * y, amp * k, Math.round(y * 100)); const m = Math.ceil(n * w / (393 * k)); for (let i = 0; i <= m; i++) { const X = w * (i + rnd() * .7) / m, p = l[Math.max(0, Math.min(l.length - 1, Math.round(X / 4) + 1))]; fir(b, X, p[1] + 5, H * k * (.6 + rnd() * .6), c, rnd); } land(b, l, h, c); const g = b.createLinearGradient(0, h * y - 10, 0, h * (y + .1)); g.addColorStop(0, '#cfe0b400'); g.addColorStop(.6, '#cfe0b430'); g.addColorStop(1, '#cfe0b400'); b.fillStyle = g; b.fillRect(0, h * y - 10, w, h * .12); }
      // 数字のまわりは木陰にして、文字を読みやすく
      glow(b, cx, cy + 8 * k, r * 1.15, '#12352a', .85); glow(b, cx, cy + 14 * k, r * .8, '#12352a', .6);
      // 手前: 両わきの木と、丘の鹿
      const hill = ridge(w, h * .815, 7 * k, 6), dx = w * .73, dp = hill[Math.round(dx / 4) + 1]; land(b, hill, h, '#173f30'); b.save(); b.translate(dx, dp[1] + 1); b.scale(-1, 1); deer(b, 21 * k, '#143829'); b.restore();
      for (const [X, H, c] of [[.0, 330, '#143a2b'], [.13, 200, '#173f30'], [1.0, 390, '#143a2b'], [.885, 170, '#173f30'], [-.06, 420, '#10302400'.slice(0, 7)], [1.07, 470, '#103024']]) fir(f, w * X, h * .9, H * k, c, rnd);
      land(f, ridge(w, h * .885, 8 * k, 31), h, '#103024');
    },
    kami({ b, f, w, h, cx, cy, r, k }) {
      sky(b, w, h, [[0, '#f6f2e9'], [.6, '#f4efe3'], [1, '#efe8d9']]);
      const rnd = RND(77); b.lineCap = 'round'; for (let i = 0; i < w * h / 1100; i++) { const X = rnd() * w, Y = rnd() * h, a = rnd() * TAU, l = (5 + rnd() ** 3 * 46) * k; b.strokeStyle = rnd() < .5 ? '#fffdf6' : '#cfc3a4'; b.globalAlpha = .22 + rnd() * .42; b.lineWidth = .5 + rnd() * .7; b.beginPath(); b.moveTo(X, Y); b.quadraticCurveTo(X + Math.cos(a) * l * .5 + (rnd() - .5) * l * .6, Y + Math.sin(a) * l * .5 + (rnd() - .5) * l * .6, X + Math.cos(a) * l, Y + Math.sin(a) * l); b.stroke(); } b.globalAlpha = 1;
      // 切り絵: 紙を重ねた山。1 枚ごとに影が落ちる
      const cut = (x, l, c, s) => { x.save(); x.shadowColor = `rgba(92,70,36,${s})`; x.shadowBlur = 11 * k * 2; x.shadowOffsetY = -2.5 * k * 2; land(x, l, h, c); x.restore(); x.strokeStyle = '#fffdf7'; x.globalAlpha = .75; x.lineWidth = 1; x.beginPath(); l.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); x.globalAlpha = 1; };
      b.save(); b.shadowColor = 'rgba(92,70,36,.2)'; b.shadowBlur = 18 * k; b.shadowOffsetY = 3 * k; b.fillStyle = '#faf6ec'; b.beginPath(); b.arc(cx, cy, r + 9 * k, 0, TAU); b.fill(); b.restore();
      // ちぎった和紙を低く重ねる。ちぎり口に白い繊維がのぞく
      const torn = (x, y, amp, seed, c, s) => { const q = RND(seed * 7), l = ridge(w, y, amp, seed, 2.5).map(([X, Y]) => [X, Y + (q() - .5) * 1.5 * k]); let v = 0; const e = l.map(([X, Y]) => { v = v * .86 + (q() - .5) * 1.5; return [X, Y - (3.4 + v) * k]; }); x.save(); x.shadowColor = `rgba(92,70,36,${s})`; x.shadowBlur = 16 * k; x.shadowOffsetY = -2 * k; land(x, e, h, '#fffdf6'); x.restore(); land(x, l, h, c); };
      torn(b, h * .775, 26 * k, 31, '#e8e9de', .13); torn(b, h * .815, 20 * k, 12, '#f0e6d3', .14); torn(b, h * .86, 15 * k, 5, '#f1dccb', .14); torn(f, h * .905, 11 * k, 14, '#ebc9b3', .16);
      // 雲も切り紙
      const cloud = (X, Y, s) => { b.save(); b.shadowColor = 'rgba(92,70,36,.2)'; b.shadowBlur = 10 * k; b.shadowOffsetY = 3 * k; b.fillStyle = '#fbf8f0'; b.beginPath(); b.roundRect(X, Y, 86 * s, 13 * s, 7 * s); b.roundRect(X + 20 * s, Y - 11 * s, 56 * s, 13 * s, 7 * s); b.roundRect(X + 34 * s, Y + 11 * s, 74 * s, 12 * s, 6 * s); b.fill(); b.restore(); }; cloud(-30 * k, cy - r * 1.28, k); cloud(w - 72 * k, cy - r * 1.02, k * .9); cloud(w - 60 * k, cy + r * .95, k * .75);
    }
  };
  // 漂うもの: [数, 描き方]
  const DRIFT = {
    sakura: [7, (x, i) => { x.translate(9, 14); x.rotate(.4 * i); x.fillStyle = ['#f4a9c0', '#f8c3d2', '#ee94b0'][i % 3]; petal(x, 8.5); }],
    umi: [8, (x, i) => { x.strokeStyle = '#c9f3fb'; x.lineWidth = 1; x.beginPath(); x.arc(9, 9, 2 + i % 4 * 1.3, 0, 7); x.stroke(); x.globalAlpha = .8; x.beginPath(); x.arc(9, 9, (2 + i % 4 * 1.3) * .6, 3.6, 4.6); x.stroke(); }],
    mori: [10, x => { glow(x, 9, 9, 9, '#f2f59a', .75); x.fillStyle = '#fdffd8'; x.beginPath(); x.arc(9, 9, 1.3, 0, 7); x.fill(); }],
    kami: [3, (x, i) => { x.translate(9, 11.5); crane(x, 8, .9, CRANES[i]); }, 38]
  };
  const CRANES = [['#c9764f', '#b0562f', '#dc9a78', '#e5b196'], ['#5f8a94', '#3f6f7b', '#86aab2', '#a5c1c7'], ['#c7a75a', '#a8883a', '#d9c083', '#e4d1a0']];

  function paint() {
    const w = innerWidth, h = innerHeight, ring = document.querySelector('.ring'), b = ring && ring.getBoundingClientRect(), ok = b && b.width, cx = ok ? b.left + b.width / 2 : box.cx || w / 2, cy = ok ? b.top + b.height / 2 : box.cy || h * .53, r = ok ? b.width / 2 - 6 : box.r || Math.min(142, w * .36), now = [w, h, cx, cy, r].map(Math.round).join();
    const net = document.querySelector('#net:not([hidden]), #live'), nr = net && net.getBoundingClientRect(), nb = nr && nr.height ? nr.top + nr.height * .68 : 0, tm = document.querySelector('.timer'), sd = document.querySelector('.timer .side'), m = tm && tm.getBoundingClientRect(), n = sd && sd.getBoundingClientRect(), x0 = m && m.width ? Math.max(0, m.left - 24) : box.x0 || 0, x1 = n && n.width ? n.left - 6 : m && m.width ? w : box.x1 || w; box.x0 = x0; box.x1 = x1;
    if (now === key) return; key = now; box.cx = cx; box.cy = cy; box.r = r; box.guess = !ok;
    const q = Math.min(2, devicePixelRatio || 1), [cb, cm] = box.querySelectorAll(':scope > canvas'), deep = w > 700, low = h < 500, k = Math.max(.8, Math.min(1.7, Math.min(w, h * .5) / 393)), wy = Math.min(cy + r * 1.2, h * (deep ? .8 : .745)), ws = (low ? 66 : deep ? 98 : 77) * k, hx = low ? cx - r * 1.45 : cx + (deep ? r * .8 : 116 * k), hy = wy + (low ? -14 : deep ? 14 : 24) * k;
    // 画面いっぱいの絵は 1 枚だけにする (重ねるほど合成が重い)。鯨の 1 枚は、鯨のいる範囲だけ
    const lay = (c, X, Y, W, H) => { c.width = W * q; c.height = H * q; c.style.cssText = `left:${X}px;top:${Y}px;width:${W}px;height:${H}px`; const x = c.getContext('2d'); x.setTransform(q, 0, 0, q, -X * q, -Y * q); return x; };
    const bx = lay(cb, 0, 0, w, h), X = Math.max(0, Math.round(hx - ws * 4.5)), Y = Math.max(0, Math.round(hy - ws * 3)), mx = cm && lay(cm, X, Y, Math.min(w, Math.round(hx + ws * .7)) - X, Math.round(hy + ws * 1.1) - Y);
    DRAW[name]({ b: bx, m: mx, f: bx, wy, deep, ws, hx, hy, w, h, cx, cy, r, x0, x1, nb, k });
    if (name === 'kami') { rough(bx, w, h, .52); }
  }
  // 漂うものを box に入れる (設定の小窓でも使う)
  function drift(box) {
    const [n, f, z = 18] = DRIFT[name], rnd = RND(41), d = el('div', 'sc-d', box); for (let i = 0; i < n; i++) { const c = document.createElement('canvas'), q = Math.min(3, devicePixelRatio || 1), e = el('i', '', d); c.width = c.height = z * q; const x = c.getContext('2d'); x.scale(q * z / 18, q * z / 18); f(x, i); e.append(c); e.style.cssText = `--z:${z}px;--x:${(rnd() * 100).toFixed(1)};--y:${(rnd() * 100).toFixed(1)};--t:${(11 + rnd() * 9).toFixed(1)}s;--d:${(-rnd() * 20).toFixed(1)}s;--s:${(rnd() - .5).toFixed(2)}`; }
  }
  // 墨の筆あとは作るのに少しかかるので、手が空いたときに先に作る
  const warm = () => (window.requestIdleCallback || (f => setTimeout(f, 400)))(() => { if (name !== 'sumi' || calm.matches) return; if (document.body.classList.contains('away')) return void setTimeout(warm, 3000); const c = document.querySelector('.ring'), w = c && c.getBoundingClientRect().width; brush(w ? (w / 2 - 6) / 142 : 1); });
  function set(theme) {
    if (theme === name) return fit();
    name = theme; if (name === 'sumi') warm(); key = was = ''; if (box) box.remove(); box = null; if (!DRAW[name]) return;
    box = document.createElement('div'); box.id = 'scene'; box.dataset.of = name; box.setAttribute('aria-hidden', 'true'); el('canvas', 'sc-b', box); if (name === 'umi') el('canvas', 'sc-m', box);
    drift(box);
    document.body.prepend(box); paint();
  }
  let idle = 0;
// 輪の位置を測るのも描き直すのも、手が空いてから。計測中は何もしない
  function fit() {
    if (!box || idle || document.body.classList.contains('away')) return;
    idle = (window.requestIdleCallback || (f => setTimeout(f, 60)))(() => { idle = 0; if (!box || document.body.classList.contains('away')) return; const r = document.querySelector('.ring'), b = r && r.getBoundingClientRect(); if (b && b.width && (box.guess || Math.abs(b.left + b.width / 2 - box.cx) >= 2 || Math.abs(b.top + b.height / 2 - box.cy) >= 2)) paint(); }, { timeout: 700 });
  }
  // 5 つごとの目盛りの形
  const MARK = { sakura: (x, r) => { x.translate(0, -r + 11); petal(x, 11); }, umi: (x, r) => { x.beginPath(); x.arc(0, -r + 5, 3, 0, 7); x.lineWidth = 1.3; x.strokeStyle = x.fillStyle; x.stroke(); }, mori: (x, r) => { x.beginPath(); x.moveTo(0, -r - 1); x.quadraticCurveTo(4.6, -r + 6, 0, -r + 13); x.quadraticCurveTo(-4.6, -r + 6, 0, -r - 1); x.fill(); }, kami: (x, r) => poly(x, x.fillStyle, [[0, -r - 1], [3.4, -r + 5.5], [0, -r + 12], [-3.4, -r + 5.5]]) };
  function mark(ctx, r) { if (!MARK[name]) return false; MARK[name](ctx, r); return true; }
  function state(run) { if (!box) return; const v = run ? 'run' : ''; if (v !== was) box.className = was = v; }

  // 魚の道: 曲がり方 (曲率) が 0 → 輪 → 0 と滑らかに変わる 1 本の線。左の下から来て、上から右へ抜ける
  let road = null;
  function way(r, k, W) {
    const id = [r, k, W].join(); if (road && road.id === id) return road; const R = r + 37 * k, ds = 3, ease = 170 * k, side = Math.min(W / 2 + 90 * k, 520 * k), hold = R * TAU * 1.2, bend = d => { const u = cl(1 - d / ease); return u * u * (3 - 2 * u) / R; };
    const run = (a, sg) => { let X = Math.cos(a) * R, Y = Math.sin(a) * R, h = a + Math.PI / 2; const l = []; for (let d = 0; d < side + ease; d += ds) { const c = bend(d) - (d > ease ? .12 / R : .12 / R * d / ease); h += sg * c * ds; X += sg * Math.cos(h) * ds; Y += sg * Math.sin(h) * ds; l.push([X, Y, h]); } return l; };
    const a0 = Math.PI * 1.02, a1 = a0 + hold / R, P = run(a0, -1).reverse(); for (let d = 0; d <= hold; d += ds) { const a = a0 + d / R; P.push([Math.cos(a) * R, Math.sin(a) * R, a + Math.PI / 2]); } P.push(...run(a1, 1));
    return road = { id, len: (P.length - 1) * ds, at(d) { const u = Math.max(0, Math.min(P.length - 1.001, d / ds)), i = Math.floor(u), f = u - i, a = P[i], b = P[i + 1]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; } };
  }
  // 筆あと: 置いた所の墨だまり → 毛の筋 → かすれ → はらい。円に沿って 1 点ずつ濃さを決める
  const FROM = -2.05, ALL = TAU * .985; let ink = null;
  // 形は輪の大きさに比例するので、1 枚を伸び縮みさせて使う。大きさが大きく変わったときだけ作り直す
  function brush(k) {
    if (ink && k / ink.k < 1.3 && k / ink.k > .6) return ink; const r = 142 * k, q = Math.min(devicePixelRatio || 1, 1.5), h = Math.ceil(r + 58 * k), n = Math.round(h * 2 * q), c = document.createElement('canvas'), x = c.getContext('2d'), I = x.createImageData(n, n), D = I.data, rnd = RND(77), G = Float32Array.from({ length: 256 * 64 }, rnd);
    const nz = (a, b) => { const i = Math.floor(a), j = Math.floor(b), s = v => v * v * (3 - 2 * v), u = s(a - i), v = s(b - j), g = (m, o) => G[((o & 63) << 8) + (m & 255)]; return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); }, st = (a, b, v) => { const u = cl((v - a) / (b - a)); return u * u * (3 - 2 * u); };
    const lo = (r + 6 * k) ** 2, hi = (r + 57 * k) ** 2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = (i + .5) / q - h, Y = (j + .5) / q - h, d2 = X * X + Y * Y; if (d2 < lo || d2 > hi) continue; let p = Math.atan2(Y, X) - FROM; p = ((p + .12) % TAU + TAU) % TAU - .12; p /= ALL; if (p > 1.012) continue;
      // 太さ: 置いて太く、少し細って、下で押さえ直し、はらいで細る。中心も手なりに揺れる
      const hu = cl((p + .013 + (nz(3, Math.sqrt(d2) / k / 2.2) - .5) * .008) / .026), head = Math.sqrt(1 - (1 - hu) ** 2.4), wide = (13 - 3.2 * st(.03, .2, p) + 4.2 * Math.exp(-(((p - .5) / .17) ** 2)) - 8 * st(.72, 1.01, p)) * k * head, mid = r + (30 + Math.sin(p * 6.6 + .8) * 2.6 - 3.5 * st(.75, 1, p)) * k, v = (Math.sqrt(d2) - mid) / wide, av = Math.abs(v + (nz(p * 90, 7) - .5) * .13); if (av > 1.12) continue;
      // 毛の筋は、回る向きに長く伸びたむら。筆が進むほど墨が切れる
      const fib = nz(v * 13 + 60, p * 9) * .5 + nz(v * 31 + 90, p * 17 + 5) * .32 + nz(v * 64 + 20, p * 40) * .18, dry = .14 + .3 * st(.16, .58, p) + .27 * st(.6, 1, p) - .1 * Math.exp(-(((p - .5) / .09) ** 2)), edge = 1 - st(.8 - dry * .35, 1.02, av), grain = nz(p * 700, v * 22) * .1;
      const A = edge * st(dry - .09, dry + .1, fib + grain + (1 - av) * .07 * (1 - p)); if (A < .02) continue;
      // 色: 墨だまりと毛の芯は濃く明るい金、薄い所は沈んだ金
      const lit = cl(.25 + (fib - dry) * 1.5 + .25 * (1 - st(0, .12, p))), o = (j * n + i) * 4; D[o] = mix(176, 255, lit); D[o + 1] = mix(126, 222, lit); D[o + 2] = mix(52, 142, lit); D[o + 3] = 255 * A * (.72 + .28 * lit); }
    c.width = c.height = n; x.putImageData(I, 0, 0); return ink = { k, c, h };
  }

  // ---- 自己ベストの演出。t はミリ秒、輪の中心が原点 ----
  const FX = {
    sakura: [4600, (x, t, r, k, S, W, H) => { for (let i = 0; i < 150; i++) { const [a, b, c, d, e] = S[i], own = i < 56, u = (t - (own ? b * 350 : 250 + b * 2000)) / (own ? 2300 + c * 1200 : 1500 + c * 1100); if (u <= 0 || u >= 1) continue; let X, Y;
      if (own) { const th = a * TAU + out(u) * 1.3, R = r + (4 + out(u) * (14 + d * 62)) * k; X = Math.cos(th) * R - u * u * 60 * k; Y = Math.sin(th) * R + u * u * 210 * k; } else { X = W / 2 + 60 - u * (W + 150) + (a - .25) * W * .9; Y = -H * .62 + (d * 1.05) * H * .75 + u * H * (.42 + e * .3) + Math.sin(u * 7 + e * 9) * 24 * k; }
      x.save(); x.translate(X, Y); x.rotate(e * 9 + u * (4 + c * 6)); x.scale(1, Math.cos(u * (9 + b * 12) + d * 6) * .7 + .3); x.globalAlpha = Math.min(1, u * 9) * (1 - cl((u - .75) / .25)); x.fillStyle = i % 13 === 0 ? '#c99a2e' : ['#ee86a8', '#f5a9c0', '#fbcbd8', '#e06f95'][i % 4]; petal(x, (own ? 7 + c * 6 : 6 + d * 10) * k); x.restore(); } }],
    // 金の魚の群れ: 横から来て、輪を 1 周あまり回り、上から抜けていく。道は曲がり方まで切れ目なくつなぎ、体は道に沿ってしなる
    umi: [5700, (x, t, r, k, S, W) => { const w = way(r, k, W), T = cl(t / 5500), go = T + .035 * Math.sin(T * TAU) * (1 - T * .3);
      for (let i = 0; i < 84; i++) { const [a, b, c, d, e] = S[i], z = .55 + c * .75, lag = ((a + b) / 2 * 1.5 - .25) * 330 * k, at = go * (w.len + 420 * k) - lag - 40 * k + Math.sin(t / 620 + d * 20) * 7 * k, L = (10 + c * 7) * k; if (at < L || at > w.len - 2) continue;
        const near = 1 - Math.abs(lag / (330 * k) - .5) * 1.1, off = ((d - .5) * 46 * near + Math.sin(t / 740 + e * 30) * 4) * k, beat = t / (46 + c * 26) + e * 40, seen = cl(at / (120 * k)) * cl((w.len - at) / (150 * k));
        // 背骨 6 点。頭はほとんど振らず、尾へいくほど大きく振る
        const P = []; for (let n = 0; n < 6; n++) { const u = n / 5, [X, Y, h] = w.at(at - u * L), v = off + Math.sin(beat - u * 2.6) * (.03 + u * u * .17) * L; P.push([X - Math.sin(h) * v, Y + Math.cos(h) * v]); }
        const N = P.map((q, n) => { const A = P[Math.max(0, n - 1)], B = P[Math.min(5, n + 1)], m = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1; return [-(A[1] - B[1]) / m, (A[0] - B[0]) / m]; }), wd = [.02, .115, .135, .09, .038, .025], E = (n, g) => [P[n][0] + N[n][0] * wd[n] * L * g, P[n][1] + N[n][1] * wd[n] * L * g];
        const flash = Math.max(0, Math.sin(t / 260 + d * 25)) ** 6; x.globalAlpha = seen * (.5 + z * .38); x.fillStyle = i % 6 === 0 ? '#9beaf5' : flash > .5 ? '#fff3cf' : ['#f0a01c', '#ffc04a', '#ffd98a'][i % 3];
        x.beginPath(); x.moveTo(...P[0]); for (const g of [1, -1]) { const l = g > 0 ? [1, 2, 3, 4] : [4, 3, 2, 1]; if (g < 0) { const tx = P[5][0] - P[4][0], ty = P[5][1] - P[4][1], q = .17 * L; x.lineTo(P[5][0] + tx * .5 + N[5][0] * q, P[5][1] + ty * .5 + N[5][1] * q); x.lineTo(P[5][0] + tx * .05, P[5][1] + ty * .05); x.lineTo(P[5][0] + tx * .5 - N[5][0] * q, P[5][1] + ty * .5 - N[5][1] * q); } for (const n of l) x.lineTo(...E(n, g)); } x.closePath(); x.fill(); }
      x.strokeStyle = '#d5f6fb'; for (let i = 84; i < 124; i++) { const [a, b, c, d] = S[i], u = (t - 200 - b * 1500) / (1500 + c * 900); if (u <= 0 || u >= 1) continue; x.globalAlpha = .75 * Math.min(1, u * 6) * (1 - u); x.lineWidth = 1.1; x.beginPath(); x.arc(Math.cos(a * TAU) * (r + 20) + Math.sin(u * 9 + d * 7) * 6, Math.sin(a * TAU) * r * .8 - u * 260 * k, (1.6 + d * 4) * k, 0, 7); x.stroke(); } }],
    mori: [4300, (x, t, r, k, S) => { for (let i = 0; i < 90; i++) { const [a, b, c, d, e] = S[i], u = (t - b * 1300) / (2000 + c * 900); if (u <= 0 || u >= 1) continue; const th = a * TAU + Math.sin(u * 4 + e * 6) * .3, R = r + (4 + out(u) * (20 + d * 100)) * k, X = Math.cos(th) * R + Math.sin(u * 7 + d * 9) * 13 * k, Y = Math.sin(th) * R - u * u * (110 + e * 180) * k, p = Math.min(1, u * 5) * (1 - u) ** .7 * (.62 + .38 * Math.sin(t / 130 + d * 20)); glow(x, X, Y, (9 + c * 10) * k, i % 3 ? '#eaf27a' : '#ffc95c', p * .8); x.globalAlpha = p; x.fillStyle = '#fffde0'; x.beginPath(); x.arc(X, Y, (1.1 + c) * k, 0, 7); x.fill(); } }],
    kami: [4600, (x, t, r, k, S, W, H) => { for (let i = 0; i < 80; i++) { const [a, b, c, d, e] = S[i], u = (t - b * 700) / (1900 + c * 1300); if (u <= 0 || u >= 1) continue; const own = i < 44, R = r + (6 + out(u) * (12 + d * 60)) * k, X = (own ? Math.cos(a * TAU) * R : (a - .5) * W) + Math.sin(u * 8 + e * 9) * 9 * k, Y = own ? Math.sin(a * TAU) * R * .95 + u * u * 80 * k : -H * .55 + d * H * .5 + u * H * .4; x.save(); x.translate(X, Y); x.rotate(e * 7 + u * 4); x.scale(1, Math.cos(u * 15 + d * 9)); x.globalAlpha = Math.min(1, u * 8) * (1 - cl((u - .7) / .3)); const s = (2 + c * 4) * k; poly(x, ['#c79a2c', '#e0bd5a', '#a87c12'][i % 3], [[-s, -s * .7], [s * .8, -s], [s, s * .6], [-s * .6, s]]); x.restore(); }
      for (let i = 0; i < 13; i++) { const [a, b, c, d] = S[100 + i], u = (t - i * 110) / (3000 + c * 500); if (u <= 0 || u >= 1) continue; const th = -Math.PI * (.1 + .8 * ((i * 5 % 13) + .5) / 13), e = out(u) * .4 + u * .6, R = r * .9 + e * 300 * k, left = Math.cos(th) < 0; x.save(); x.translate(Math.cos(th) * R * (W < 700 ? .62 : 1.3) + (left ? -1 : 1) * r * .5 * (1 - u * .4), Math.sin(th) * R + Math.sin(u * 6 + d * 6) * 6 * k + 26 * k * (1 - u)); x.scale(left ? -1 : 1, 1); x.rotate(-.18); x.globalAlpha = Math.min(1, u * 7) * (1 - cl((u - .78) / .22)); crane(x, (15 + c * 9) * k, Math.sin(t / 135 + d * 9) * .75 + .15, CRANES[i % 3]); x.restore(); } }],
    hoshi: [3800, (x, t, r, k, S, W, H) => { for (let i = 0; i < 15; i++) { const [a, b, c, d] = S[i], u = (t - i * 170 - c * 120) / (700 + c * 450); if (u <= 0 || u >= 1) continue; const len = (80 + d * 110) * k, go = (190 + d * 170) * k, X = -W * .42 + a * W * 1.15 - u * go, Y = -H * .5 + b * H * .62 + u * go, A = Math.min(1, u * 5) * (1 - u) ** .8, g = x.createLinearGradient(X, Y, X + len * .7, Y - len * .7); g.addColorStop(0, '#fff'); g.addColorStop(.15, '#ffe3a3'); g.addColorStop(1, '#ffe3a300'); x.globalAlpha = A; x.strokeStyle = g; x.lineWidth = (1 + d * 1.3) * k; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + len * .7, Y - len * .7); x.stroke(); glow(x, X, Y, 8 * k, '#fff3cf', A * .8); } }],
    // 筆の円: 太い筆で、輪の外をひと息に回る。筆あとは先に 1 枚描いておき、筆の進みに合わせて見せていく
    sumi: [4300, (x, t, r, k, S) => { const b = brush(k), B = b.h * k / b.k, u = cl((t - 40) / 1250), q = u < .12 ? u * u * 2.2 : .0317 + (1 - (1 - (u - .12) / .88) ** 2.1) * .9683, fade = 1 - cl((t - 3000) / 1200); x.globalAlpha = fade; x.save();
      // 筆先はそろわない。毛の束ごとに少しずつ前後する
      if (q < 1) { x.beginPath(); for (let i = 0; i < 14; i++) { const R0 = r + (10 + i * 3) * k, R1 = R0 + 3.4 * k, e = FROM + ALL * q - (.012 + S[i][0] * .07) * Math.min(1, q * 8) + .03; x.moveTo(Math.cos(FROM - .2) * R1, Math.sin(FROM - .2) * R1); x.arc(0, 0, R1, FROM - .2, e); x.arc(0, 0, R0, e, FROM - .2, true); x.closePath(); } x.clip(); }
      x.drawImage(b.c, -B, -B, B * 2, B * 2); x.restore();
      // はねた墨
      for (let i = 50; i < 80; i++) { const [a, b, c, d] = S[i], p = a ** 1.5, v = cl((t - 40 - 1250 * p * .8) / 260); if (!v) continue; const th = FROM + p * ALL + out(v) * .05, R = r + (31 + (b < .75 ? 1 : -1) * (15 + b * c * 26) * out(v)) * k, z = (.4 + c ** 3 * 2.6) * k; x.globalAlpha = fade * .9; x.fillStyle = '#ffd479'; x.beginPath(); x.ellipse(Math.cos(th) * R, Math.sin(th) * R, z * (1 + d * 1.2), z * .8, th + Math.PI / 2 + (d - .5), 0, 7); x.fill(); } }],
    // 火の粉: 輪が熾火になって、粉が舞い上がる
    hai: [3900, (x, t, r, k, S) => { const heat = Math.min(1, t / 350) * (1 - cl((t - 1700) / 1600)); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { x.globalAlpha = heat * .13; x.strokeStyle = i < 3 ? '#ff7a1f' : '#ffc46b'; x.lineWidth = (30 - i * 6) * k; x.beginPath(); x.arc(0, 0, r + 4 * k, 0, TAU); x.stroke(); }
      for (let i = 0; i < 150; i++) { const [a, b, c, d, e] = S[i], u = (t - b * 1500) / (1100 + c * 1300); if (u <= 0 || u >= 1) continue; const th = a * TAU, w = Math.sin(u * (5 + d * 6) + e * 9) * (7 + 16 * u) * k, X = Math.cos(th) * (r + 6 * k + out(u) * 34 * k * d) + w, Y = Math.sin(th) * (r + 6 * k) - (u * 150 + u * u * 190) * (.5 + d * .8) * k, A = Math.min(1, u * 9) * (1 - u) ** 1.1 * (.7 + .3 * Math.sin(t / 60 + e * 30)), s = (.7 + c * c * 1.7) * k; if (i % 4 === 0) glow(x, X, Y, s * 5, '#ff7a1f', A * .55); x.globalAlpha = A; x.strokeStyle = u < .3 ? '#ffeec2' : u < .62 ? '#ffb347' : '#e8622a'; x.lineWidth = s; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X - w * .12, Y + (3 + d * 5) * k); x.stroke(); } x.globalCompositeOperation = 'source-over'; }]
  };
  // past は始まってからの時間 (描き直しても続きから)
  function burst(theme, ring, r, past) {
    if (calm.matches || !FX[theme]) return false; if (fx) return true;
    const [dur, f] = FX[theme]; if (past > dur) return true;
    const b = ring.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 1.5), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), rnd = RND(8), S = Array.from({ length: 160 }, () => [rnd(), rnd(), rnd(), rnd(), rnd()]), k = r / 142, t0 = performance.now() - past;
    c.className = 'burst'; c.setAttribute('aria-hidden', 'true'); c.width = innerWidth * q; c.height = innerHeight * q; c.style.cssText = 'left:0;top:0;width:100vw;height:100vh'; document.body.append(c); x.setTransform(q, 0, 0, q, (b.left + b.width / 2) * q, (b.top + b.height / 2) * q);
    const X0 = -b.left - b.width / 2, Y0 = -b.top - b.height / 2, W = innerWidth, H = innerHeight;
    const go = () => { if (!fx) return; const t = performance.now() - t0; if (t >= dur) return end(); x.globalAlpha = 1; x.clearRect(X0, Y0, W, H); x.save(); f(x, t, r, k, S, W, H); x.restore(); fx.raf = requestAnimationFrame(go); };
    fx = { c, raf: 0 }; go(); return true;
  }
  function end() { if (!fx) return; cancelAnimationFrame(fx.raf); fx.c.remove(); fx = null; }
  addEventListener('resize', () => { if (box) paint(); });
  // 設定の小窓: 同じ景色を、横長の画面 (高さ 352) に描いたつもりで 1 枚にまとめる。同じ大きさなら前の絵を使う
  let seen = null;
  function peek(cv, W, H) {
    const q = Math.min(2, devicePixelRatio || 1), id = [name, W, H, q].join(); cv.width = Math.round(W * q); cv.height = Math.round(H * q); if (!DRAW[name]) return;
    if (!seen || seen.id !== id) {
      const h = 352, z = H / h, w = W / z, mk = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.scale(z * q, z * q); return x; }, b = mk(), m = name === 'umi' ? mk() : null, cx = w / 2, cy = h * .5, r = 124, wy = cy + r * 1.05, k = .9;
      DRAW[name]({ b, m, f: b, wy, deep: false, ws: 56, hx: cx - r * 1.12, hy: wy - 40, w, h, cx, cy, r, x0: 0, x1: w, nb: 0, k }); if (name === 'kami') rough(b, w, h, .52);
      if (m) { b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.drawImage(m.canvas, 0, 0); } seen = { id, c: b.canvas };
    }
    cv.getContext('2d').drawImage(seen.c, 0, 0);
  }
  window.Scene = { set, state, burst, end, fit, mark, peek, drift: e => { e.dataset.of = name; if (DRIFT[name]) drift(e); } };
})();
