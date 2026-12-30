// 星空のテーマの空。描くのは開いたときと大きさが変わったときの 1 回だけ。計測中は、できた絵を回して濃さを変えるだけ
(() => {
  'use strict';
  const RND = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // 冬の明るい星: 赤経 (時)、赤緯 (度)、等級、色
  const B = '#cfe0ff', W = '#fff', Y = '#ffe9c0', O = '#ffc490', R = '#ffab80';
  const S = { bet: [5.92, 7.4, .5, R], bel: [5.42, 6.35, 1.6, B], rig: [5.24, -8.2, .1, B], sai: [5.8, -9.67, 2.1, B], min: [5.53, -.3, 2.2, B], aln: [5.6, -1.2, 1.7, B], alk: [5.68, -1.94, 1.8, B], mei: [5.585, 9.93, 3.4, W], sir: [6.75, -16.7, -1.4, W], mir: [6.38, -17.96, 2, B], wez: [7.14, -26.4, 1.8, Y], adh: [6.98, -28.97, 1.5, B], alu: [7.4, -29.3, 2.4, B],
    pro: [7.65, 5.2, .4, Y], gom: [7.45, 8.3, 2.9, B], ald: [4.6, 16.5, .9, O], eln: [5.44, 28.6, 1.65, B], zta: [5.63, 21.1, 3, B], gta: [4.33, 15.6, 3.6, Y], eta: [4.48, 19.2, 3.5, Y], ple: [3.79, 24.1, 2.9, B], pl2: [3.75, 24.4, 3.7, B], pl3: [3.82, 24.05, 3.6, B], pl4: [3.77, 23.9, 4.2, B], pl5: [3.76, 24.5, 4.3, B], cap: [5.28, 46, .1, Y], men: [5.99, 44.9, 1.9, W], tau: [5.995, 37.2, 2.6, W], iau: [4.95, 33.2, 2.7, O], cas: [7.58, 31.9, 1.6, W], pol: [7.76, 28, 1.1, O], alh: [6.63, 16.4, 1.9, W], mu: [6.38, 22.5, 2.9, R], eps: [6.73, 25.1, 3, Y], arn: [5.545, -5.95, 1.77, B], neb: [5.588, -5.39, 3, '#e6b8ff'] };
  S.arn = [5.545, -5.9, 2.8, B];
  const LINES = ['bet bel min rig sai alk bet', 'min aln alk', 'bet mei bel', 'sir mir', 'sir wez adh', 'wez alu', 'pro gom', 'ald gta eta', 'ald zta', 'eta eln', 'cap men tau eln iau cap', 'cas eps mu', 'pol alh'];
  let was = [], box = null, trail = null, turn = null, on = false, key = '';
  const el = (t, c, p) => { const e = document.createElement(t); e.className = c; p.append(e); return e; };
  const glow = (x, X, Yy, r, c, a) => { const g = x.createRadialGradient(X, Yy, 0, X, Yy, r); g.addColorStop(0, c); g.addColorStop(1, 'transparent'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(X - r, Yy - r, r * 2, r * 2); x.globalAlpha = 1; };
  // 四方に伸びる光の筋 (明るい星だけ)
  const flare = (x, X, Yy, l, c, a) => { x.save(); x.translate(X, Yy); x.fillStyle = c; x.globalAlpha = a; for (let k = 0; k < 2; k++) { x.rotate(Math.PI / 2 * k); x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -.55, l, 0); x.quadraticCurveTo(0, .55, -l, 0); x.fill(); } x.restore(); };
  function paint() {
    const w = innerWidth, h = innerHeight, ring = document.querySelector('.ring'), b = ring && ring.getBoundingClientRect(), cx = b && b.width ? b.left + b.width / 2 : box.cx || w / 2, cy = b && b.width ? b.top + b.height / 2 : box.cy || h * .52, k = `${w}|${h}`, dx = cx - box.cx, dy = cy - box.cy;
    if (k === key && Math.hypot(dx, dy) < 90) { box.guess = !(b && b.width); turn.style.translate = `${dx}px ${dy}px`; return; }   // 輪が少しずれただけなら、描き直さずに動かす
    key = k; box.cx = cx; box.cy = cy; box.guess = !(b && b.width); turn.style.translate = 'none';
    const rnd = RND(20261229), far = Math.ceil(Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([X, Yy]) => Math.hypot(X - cx, Yy - cy)))) + 98, r = Math.min(2, devicePixelRatio || 1, 1100 / far);
    // 奥: 夜空の色と天の川 (動かない)
    const back = box.querySelector('.sky-b'); back.width = w; back.height = h; let x = back.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#070a1c'); g.addColorStop(.55, '#0c1231'); g.addColorStop(1, '#161a44'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const D = Math.hypot(w, h), mw = t => [w * .5 + (t - .5) * D * .62, h * .5 - (t - .5) * D * .8];
    for (let i = 0; i < 46; i++) { const [X, Yy] = mw(rnd()), o = (rnd() - .5) * D * .16; glow(x, X + o, Yy + o * .7, D * (.07 + rnd() * .13), ['#3f4fae', '#5a3f9e', '#2c6a9c', '#7a4a94'][i % 4], .1 + rnd() * .09); }
    for (let i = 0; i < 9; i++) { const [X, Yy] = mw(.1 + rnd() * .8), o = (rnd() - .5) * D * .05; glow(x, X + o, Yy + o, D * (.03 + rnd() * .06), '#070a1c', .3); }   // 天の川の暗い筋
    for (let i = 0; i < D * 2.2; i++) { const [X, Yy] = mw(rnd()), o = (rnd() + rnd() + rnd() - 1.5) * D * .15; x.fillStyle = '#dfe6ff'; x.globalAlpha = .07 + rnd() * .2; x.fillRect(X + o, Yy + o * .7, .8, .8); } x.globalAlpha = 1;
    // 手前: 星。輪の中心を軸に回せるよう、正方形の紙に描く
    const list = []; for (let i = 0; i < far * far * 4 / 900; i++) { const X = (rnd() * 2 - 1) * far, Yy = (rnd() * 2 - 1) * far, m = rnd() ** 5; list.push([X, Yy, .35 + m * .95, [B, B, W, W, Y, O][Math.floor(rnd() * 6)], .22 + m * .6]); }
    const unit = Math.min(w, 520) / 58, P = {}; for (const n in S) { const [ra, de, m, c] = S[n]; P[n] = [-(ra - 5.9) * 15 * Math.cos(de * Math.PI / 180) * unit + w * .5 - cx, -(de - 8) * unit + h * .43 - cy, c, m]; }
    const sheet = cv => { cv.width = cv.height = far * 2 * r; cv.style.cssText = `left:${cx - far}px;top:${cy - far}px;width:${far * 2}px;height:${far * 2}px`; const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, far * r, far * r); return c; };
    x = sheet(turn.querySelector('.sky-s')); for (const [X, Yy, q, c, a] of list) { x.globalAlpha = a; x.fillStyle = c; x.beginPath(); x.arc(X, Yy, q, 0, 7); x.fill(); }
    for (const n in P) { const [X, Yy, c, m] = P[n], q = Math.max(.7, 2.3 - m * .42); glow(x, X, Yy, q * (m < 1 ? 8 : 5), c, m < 2 ? .5 : .3); x.globalAlpha = 1; x.fillStyle = W; x.beginPath(); x.arc(X, Yy, q * .8, 0, 7); x.fill(); if (m < 1.2) flare(x, X, Yy, 9 - m * 3, c, .75); }
    // 星座の線 (自己ベストのときだけ見える)
    x = sheet(turn.querySelector('.sky-l')); x.strokeStyle = '#ffe3a3'; x.lineWidth = .9; for (const l of LINES) { const p = l.split(' ').map(n => P[n]); for (let i = 1; i < p.length; i++) { const [a, b2] = [p[i - 1], p[i]], L = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1, u = Math.min(6 / L, .3); x.beginPath(); x.moveTo(a[0] + (b2[0] - a[0]) * u, a[1] + (b2[1] - a[1]) * u); x.lineTo(b2[0] - (b2[0] - a[0]) * u, b2[1] - (b2[1] - a[1]) * u); x.stroke(); } }
    // 真ん中の数字にかかる線と星は、ふんわり消す
    for (const c of ['.sky-s', '.sky-l']) { const q = turn.querySelector(c).getContext('2d'), m = q.createRadialGradient(0, 0, 0, 0, 0, 1); m.addColorStop(0, '#000'); m.addColorStop(.75, '#000'); m.addColorStop(1, 'transparent'); q.save(); q.globalCompositeOperation = 'destination-out'; q.globalAlpha = 1; q.scale(96, 58); q.fillStyle = m; q.fillRect(-1, -1, 2, 2); q.restore(); }
    // 星の軌跡: 輪の外だけ。回る向きの後ろへ、尾が消えていく
    x = sheet(trail); x.lineCap = 'butt'; const inner = (b && b.width ? b.width / 2 : 145) + 6, ln = (X, Yy, q, c, a, len) => { const R0 = Math.hypot(X, Yy), th = Math.atan2(Yy, X); if (R0 < inner) return; x.strokeStyle = c; x.lineWidth = q; x.strokeStyle = c; const g = x.createConicGradient && x.createConicGradient(th - len, 0, 0); if (g) { g.addColorStop(0, 'transparent'); g.addColorStop(len / 6.2832 * .6, c + (c.length < 5 ? '5' : '55')); g.addColorStop(len / 6.2832, c); g.addColorStop(Math.min(1, len / 6.2832 + .01), c); x.strokeStyle = g; } x.globalAlpha = a; x.beginPath(); x.arc(0, 0, R0, th - len, th); x.stroke(); };
    for (const [X, Yy, q, c, a] of list) if (a > .235) ln(X, Yy, q * 1.15, c, Math.min(.75, a * 1.25), .62); for (const n in P) { const [X, Yy, c, m] = P[n]; ln(X, Yy, Math.max(1, 2.4 - m * .3), c, .8, .62); }
    // またたく星は 5 つだけ
    box.querySelectorAll('.tw').forEach(e => e.remove()); ['sir', 'rig', 'cap', 'pol', 'ald'].forEach((n, i) => { const e = el('i', 'tw', turn); e.style.cssText = `left:${P[n][0] + cx}px;top:${P[n][1] + cy}px;animation-delay:${-i * 1.7}s`; });
    turn.style.transformOrigin = `${cx}px ${cy}px`;
  }
  // 計測中だけ、ゆっくり回す (動きを減らす設定では回さない)
  function state(run, best) { if (!on) return; if (!run && box.guess && document.querySelector('.ring')) paint(); run = !!run; best = !!best; if (run === was[0] && best === was[1]) return; was = [run, best]; if (run || best) paint(); box.classList.toggle('run', !!run); box.classList.toggle('best', !!best); }
  function set(v) {
    on = v; if (!v) { if (box) box.remove(); box = null; key = ''; was = []; return; }
    if (!box) { box = document.createElement('div'); box.id = 'sky'; box.setAttribute('aria-hidden', 'true'); el('canvas', 'sky-b', box); turn = el('div', 'sky-t', box); trail = el('canvas', 'sky-r', turn); el('canvas', 'sky-s', turn); el('canvas', 'sky-l', turn); document.body.prepend(box); addEventListener('resize', () => on && paint()); }
    paint();
  }
  // 設定の小窓: 描いてある空を、輪のまわりだけ縮めて写す
  function peek(cv, W, H) {
    if (!box) return; const q = Math.min(2, devicePixelRatio || 1), x = cv.getContext('2d'), a = box.querySelector('.sky-b'), s = turn.querySelector('.sky-s'), z = .62, n = parseFloat(s.style.width) * z; cv.width = Math.round(W * q); cv.height = Math.round(H * q); x.scale(q, q);
    const f = Math.max(W / a.width, H / a.height); x.drawImage(a, (W - a.width * f) / 2, (H - a.height * f) / 2, a.width * f, a.height * f); x.drawImage(s, W / 2 - n / 2, H / 2 - n / 2, n, n);
  }
  window.Sky = { set, state, peek };
})();
