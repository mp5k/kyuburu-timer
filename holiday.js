// クリスマスの飾り: 雪、電飾、降ってくる絵、サンタのそり、スマホを振ると吹雪 (Android だけ)。
// 12/1〜12/25 に出る (設定でいつも・なしも選べる)。1/1〜1/7 は代わりに正月の飾り (しめ縄と鏡餅。押すと羊がおみくじを持ってくる。背景と輪は変えない)。インスペクション中と計測中は何も描かない。絵は飾りを出すときにだけ読み込む。
(root => {
  'use strict';
  const ITEMS = ['giftred', 'giftgreen', 'giftblue', 'bell', 'santa', 'ornred', 'ornblue', 'ornpurple', 'cane', 'star', 'snowman', 'stocking', 'tree', 'ginger', 'mitten', 'flake', 'holly', 'candy'];
  const TAU = Math.PI * 2, { sin, cos, floor, min, max, random, PI } = Math;
  const clamp = (v, a, b) => min(max(v, a), b), rnd = n => floor(random() * n), lerp = (a, b, k) => a + (b - a) * k;
  const hash = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
  const time = () => performance.now() / 1000;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // iPhone はセンサーに許可の画面が要るので、振る演出は Android だけ (requestPermission は Chrome にもあるので、見分けには使えない)
  const canShake = 'DeviceMotionEvent' in root && /Android/.test(navigator.userAgent);

  let app = null, on = false, ny = false, nyT = -99, nyW = 0, sheepT = -99, openT = time(), nyImg = null, kuji = null, slip = null, img = null, back = null, front = null, col = {}, drops = [], buried = [];
  let sleighT = time() - 40, blizT = -99, pile = 0, pileFrom = 0, pileT = -99, plow = false, flipT = -1, snowOff = 1000, checkT = 0, slowT = 0, backOn = false, frontOn = false;

  // 25 日までの日数 (この端末の日付で)。12/1 は 24、12/25 は 0
  function toXmas() { const d = new Date(), y = d.getFullYear(); return Math.round((Date.UTC(y, 11, 25) - Date.UTC(y, d.getMonth(), d.getDate())) / 86400000); }
  const newYear = () => { const d = new Date(); return app.S.deco !== 2 && d.getMonth() === 0 && d.getDate() < 8; };
  const active = () => { const k = toXmas(); return !newYear() && (app.S.deco === 1 || app.S.deco !== 2 && k >= 0 && k <= 24); };
  const idle = () => app.view() === 0 && !app.modal() && !app.busy();

  function load() {
    if (img) return;
    const get = n => { const i = new Image(); i.src = `holiday/${n}.png`; return i; }, six = n => [0, 1, 2, 3, 4, 5].map(k => get(n + k));
    img = { items: ITEMS.map(n => get('x' + n)), sleigh: six('sleigh'), deer: six('deer'), rudolph: six('rudolph') };
  }
  const draw = (ctx, i, x, y, w, h) => { if (i.complete && i.naturalWidth) ctx.drawImage(i, x, y, w, h); };

  function init(a) {
    app = a;
    const mk = id => { const c = document.createElement('canvas'); c.id = id; c.setAttribute('aria-hidden', 'true'); document.body.append(c); return c; };
    back = mk('snow'); front = mk('fx');
    if (canShake) root.addEventListener('devicemotion', motion);
  }

  // 設定や日付に合わせて出し入れする。render のたびに呼ばれる
  function sync() {
    on = active(); const was = ny; ny = newYear(); nyW = 0; if (ny && !was) nyT = time();
    document.body.classList.toggle('xmas', on); document.body.classList.toggle('shogatsu', ny);
    const bt = document.querySelector('#xtree'); bt.setAttribute('aria-label', 'Santa'); if (ny) { document.querySelector('#xdays').innerHTML = `${app.T('gasho')}<br>${app.T('kujiL')}`; bt.setAttribute('aria-label', app.T('kujiL')); nyItems(); } else sheepT = -99;
    if (!on) { if (!ny) drops = []; buried = []; pile = pileFrom = 0; plow = false; flipT = -1; return; }
    load(); const tr = document.querySelector('#xtree img'); if (!tr.src.endsWith('.png')) tr.src = 'holiday/xtree.png';
    const s = getComputedStyle(document.documentElement), light = ['kami', 'sakura'].includes(app.S.theme);
    for (const k of ['muted', 'red', 'green', 'yellow', 'blue']) col[k] = s.getPropertyValue('--' + k).trim();
    col.snow = light ? [127, 155, 191, 0.55] : [255, 255, 255, 0.8];
    col.pile = light ? ['#cfdcee', '#e3ecf8'] : ['#e6edf7', '#ffffff'];
    const k = toXmas(), t = document.querySelector('#xdays');
    if (t) t.textContent = k === 0 ? app.T('merry') : k > 0 && k <= 24 ? app.xmasLeft(k) : '';
  }

  // ---- 降らせる ----
  function rain(n, kinds, v, dv, s, ds, h = 340, sw = 8, dsw = 18) {
    if (!on && !ny || calm.matches) return;
    const t = time(), W = innerWidth;
    drops = [...Array.from({ length: n }, () => ({ k: kinds[rnd(kinds.length)], x: random() * W, y: -40 - random() * h, v: v + random() * dv, t, r: random() * TAU, vr: (random() * 240 - 120) * PI / 180, s: s + random() * ds, sw: sw + random() * dsw, ph: random() * TAU })), ...drops].slice(0, 90);
  }
  function tab() {
    if (!on) return;
    rain(28, ITEMS.map((_, i) => i), 300, 280, 34, 22);
    if (pile > 0.12 && !plow && flipT < 0) buried = [0, 1].map(() => ({ k: rnd(18), u: 0.12 + random() * 0.76, r: (random() * 50 - 25) * PI / 180, s: 30 + random() * 12 })).concat(buried).slice(0, 10);
  }
  const best = () => ny ? rain(22, [0, 1, 2, 3, 4, 0, 2], 130, 110, 26, 14, 420, 6, 16) : rain(36, [0, 1, 2, 9, 0, 1, 2, 9, 3, 5, 6], 150, 130, 30, 18, 420, 6, 16);
  const flying = t => t - sleighT >= 0 && t - sleighT < 10.5;
  function sleigh() { const t = time(); if (ny) { if (!app.busy() && !(t - sheepT < 8)) { nyT = sheepT = t; fortune(); } return; } if (on && !calm.matches && !app.busy() && !flying(t)) { sleighT = t; plow = pile >= 0.55; } }

  // ---- 振る・逆さにする (Android) ----
  let jolts = [], lastG = null;
  function motion(e) {
    const g = e.accelerationIncludingGravity;
    if (!on && !ny || calm.matches || !g || g.x == null) { lastG = null; return; }
    const t = time(), flip = g.y / 9.8 < -0.55 && Math.abs(g.x) < 7;
    // 激しく振っている間は向きが読めないので、逆さかどうかは加速度が重力に近いときだけ見る
    const calmG = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.8) < 2.5;
    if (calmG && flip && flipT < 0) flipT = t;
    else if (calmG && !flip && flipT >= 0) { flipT = -1; if (pile > 0) blizT = t; pile = pileFrom = 0; buried = []; }
    const d = lastG ? Math.hypot(g.x - lastG.x, g.y - lastG.y, g.z - lastG.z) : 0;
    lastG = { x: g.x, y: g.y, z: g.z };
    if (d > 13 && !(jolts.length && t - jolts[jolts.length - 1] < 0.08)) jolts.push(t);
    jolts = jolts.filter(x => t - x < 1);
    if (jolts.length >= 3) { jolts = []; shake(); }
  }
  function shake() {
    if (!on && !ny || app.busy() || app.modal()) return;
    const t = time(); if (ny) { nyT = t; rain(16, [5], 110, 90, 26, 14, 300, 10, 14); return; }
    if (flipT < 0 && !plow && pile < 1) { pileFrom = pileH(t) / 92; pile = 1; pileT = t; }   // 一度振れば、5 秒かけていっぱいまで積もる
    blizT = t;
    rain(14, [15, 15, 15, 10, 14, 12], 90, 90, 24, 16, 300, 20, 30);
  }
  const pileH = t => 92 * (pileFrom + (pile - pileFrom) * clamp((t - pileT) / 5, 0, 1));

  // ---- 描く ----
  function fit(cv, cap) {
    const r = min(devicePixelRatio || 1, cap), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h);
    return [ctx, w, h];
  }
  // 片付ける。clearRect だけだと、そのあと何も描かないとき前の絵が残ることがあるので、大きさを 0 に戻す (次に描くとき fit が戻す)
  const wipe = cv => { cv.width = cv.height = 0; };
  const dot = (ctx, x, y, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, max(r, 0), 0, TAU); ctx.fill(); };
  const white = a => `rgba(255,255,255,${clamp(a, 0, 1)})`;

  // 雪が積もる所: 計測では成績の枠の上、ほかの画面では下のメニューの上 (広い画面では窓の下端)
  function ground() {
    const n = document.querySelector('.timer .notes'), r = n && n.getBoundingClientRect();
    if (r && r.width) return { y: r.top + 1, x0: r.left, x1: r.right };
    const m = document.querySelector('main').getBoundingClientRect();
    return { y: m.bottom, x0: m.left, x1: m.right };
  }

  function drawSnow(t, g, plowX) {
    const [ctx, w, h] = fit(back, 2), bz = clamp(1 - (t - blizT) / 6, 0, 1), m = h + 20, [r, gr, b, a] = col.snow;
    const n = min(30 + floor(max(w - 400, 0) / 16), 90) + floor(bz * 70);
    for (let i = 0; i < n; i++) {
      const y = ((hash(2, i) * m + snowOff * (16 + hash(3, i) * 34)) % m + m) % m - 10;
      const x = ((hash(1, i) * w + sin(t * 0.7 + i) * 12 + bz * sin(t * 3 + i * 0.7) * 60) % w + w) % w;
      dot(ctx, x, y, 0.9 + hash(4, i) * 2.2, `rgba(${r},${gr},${b},${a * (0.35 + hash(5, i) * 0.65)})`);
    }
    const ph = pileH(t); if (ph <= 1) return;
    const fl = flipT >= 0 ? t - flipT : 0, W = g.x1 - g.x0;
    ctx.save(); ctx.translate(0, -1100 * fl * fl);
    const wave = j => 0.8 + 0.14 * sin(j * 0.29 + 1.3) + 0.06 * sin(j * 0.83);
    const top = Array.from({ length: 49 }, (_, i) => { const j = i / 2, x = g.x0 + j / 24 * W; return [x, ph * wave(j) * clamp(min(j, 24 - j) / 2.5, 0, 1) * clamp((x - plowX) / 40, 0, 1)]; });
    const heap = (k, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(g.x0, g.y); for (const [x, y] of top) ctx.lineTo(x, g.y - y * k); ctx.lineTo(g.x1, g.y); ctx.closePath(); ctx.fill(); };
    heap(1, col.pile[0]);
    for (const d of buried) {
      const x = g.x0 + d.u * W; if (x <= plowX + 50) continue;
      ctx.save(); ctx.translate(x, g.y - ph * wave(d.u * 24)); ctx.rotate(d.r); draw(ctx, img.items[d.k], -d.s / 2, -d.s * 0.62, d.s, d.s); ctx.restore();
    }
    heap(0.68, col.pile[1]);   // 手前の雪: 埋まった絵の下半分を隠す
    ctx.restore();
  }

  function drawFront(t, g, set = img.items) {
    const [ctx, w, h] = fit(front, 2);
    for (const d of drops) {
      const e = t - d.t, y = d.y + d.v * e; if (y < -60 || y > h + 60) continue;
      ctx.save(); ctx.translate(d.x + sin(e * 1.8 + d.ph) * d.sw, y); ctx.rotate(d.r + d.vr * e + sin(e * 2.2 + d.ph) * 0.21);
      draw(ctx, set[d.k], -d.s / 2, -d.s / 2, d.s, d.s); ctx.restore();
    }
    if (ny) drawSheep(ctx, w, h, t); else if (flying(t)) drawSleigh(ctx, w, h, t, g);
  }

  // サンタのそり: 左から弧を描いて右へ 7 秒。トナカイは 6 コマで駆け、途中で贈り物をひとつ落とす。雪が積もっていれば地面を走って除雪する
  function drawSleigh(ctx, w, h, t, gd) {
    const g = 0.74, su = (t - sleighT) / 7, ring = document.querySelector('.ring'), rr = ring && ring.getBoundingClientRect();
    const by = min(rr ? rr.bottom + 40 : h * 0.65, h - 150), span = w + 380, u = clamp(su, 0, 1), lx = -340 + span * u;
    const gy = gd.y - pileH(t) * 0.8, ly = plow ? gy - 112 * g + 30 : by - 45 * sin(u * PI), tilt = plow ? 0 : -9 * cos(u * PI) * PI / 180;
    const b0 = 4 * sin(t * 11), b1 = 4 * sin(t * 11 - 1.4), b2 = 2.5 * sin(t * 11 - 2.6), f0 = floor(t * 11 / TAU * 6) % 6, f1 = floor((t * 11 + 1.4) / TAU * 6) % 6;
    if (!plow) for (let k = 0; k < 26; k++) {           // 光の尾
      const uk = su - 0.006 - k * 0.0085; if (uk <= 0 || uk >= 1) continue;
      const x = -340 + span * uk + 14 + (hash(31, k) - 0.5) * 10, y = by - 45 * sin(uk * PI) + 58 + (hash(32, k) - 0.5) * 14 + k * 0.9, a = clamp((1 - k / 26) * (0.55 + 0.45 * sin(t * 14 + k * 1.7)), 0, 1);
      ctx.globalAlpha = a; dot(ctx, x, y, 1.2 + (1 - k / 26) * 2.4, [col.yellow, '#ffffff', '#ffe9a8'][k % 3]);
      if (k % 4 === 1) { ctx.strokeStyle = white(0.8); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    if (plow && su < 1) for (let k = 0; k < 18; k++) {  // 跳ね上がる雪
      const q = (t * 1.7 + hash(41, k)) % 1, x = k % 3 === 0 ? lx + 188 + 100 * g + q * (20 + hash(42, k) * 40) : lx + 20 - q * (40 + hash(42, k) * 70);
      dot(ctx, x, gy + 8 - sin(q * PI) * (18 + hash(43, k) * 46), 2 + hash(44, k) * 3.5, white(0.9 * (1 - q)));
    }
    if (su < 1) {
      ctx.save(); ctx.translate(lx + 120, ly + 30); ctx.rotate(tilt); ctx.translate(-lx - 120, -ly - 30);
      const hand = [lx + 108 * g, ly + 62 * g + b2], c1 = [lx + 102 + 90 * g, ly + b1 + 59 * g], c2 = [lx + 188 + 90 * g, ly + b0 + 59 * g];
      const rein = (p, q, sag, dy, color, lw) => { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); for (let j = 0; j <= 10; j++) ctx.lineTo(lerp(p[0], q[0], j / 10), lerp(p[1] + dy, q[1] + dy, j / 10) + sag * sin(j / 10 * PI)); ctx.stroke(); };
      rein(hand, c1, 7 + 2 * sin(t * 11), 0, '#6b4226', 2.2); rein(c1, c2, 6 + 2 * sin(t * 11 - 1), 0, '#6b4226', 2.2);
      draw(ctx, img.sleigh[floor(t * 8) % 6], lx, ly + b2, 150 * g, 112 * g);
      draw(ctx, img.deer[f1], lx + 102, ly + b1, 140 * g, 112 * g);
      const nx = lx + 188 + 126 * g, ny = ly + b0 + 43 * g, glow = ctx.createRadialGradient(nx, ny, 0, nx, ny, 16);   // ルドルフの鼻が光る
      glow.addColorStop(0, `rgba(255,90,106,${0.4 + 0.25 * sin(t * 7)})`); glow.addColorStop(1, 'rgba(255,90,106,0)'); dot(ctx, nx, ny, 16, glow);
      draw(ctx, img.rudolph[f0], lx + 188, ly + b0, 140 * g, 112 * g);
      rein(hand, c1, 9 + 2 * sin(t * 11), 3, '#8a5a34', 1.6); dot(ctx, ...c1, 2.2, col.yellow); dot(ctx, ...c2, 2.2, col.yellow);
      ctx.restore();
    }
    const ge = t - sleighT - 3.6;
    if (!plow && ge > 0 && ge < 4) {
      const y = by - 45 * sin(3.6 / 7 * PI) + 20 + 260 * ge * ge;
      if (y < h + 40) { ctx.save(); ctx.translate(-340 + span * 3.6 / 7 + 30 * g + 70 * ge, y); ctx.rotate(ge * 140 * PI / 180); draw(ctx, img.items[0], -16, -16, 32, 32); ctx.restore(); }
    }
  }

  // 題名の下の電飾
  function drawGarland(t) {
    const cv = document.querySelector('#garland'); if (!cv) return;
    const [ctx, w] = fit(cv, 3), n = max(8, Math.round(w / 25));
    ctx.strokeStyle = col.muted; ctx.globalAlpha = 0.55; ctx.lineWidth = 1; ctx.beginPath();
    for (let j = 0; j <= n * 8; j++) ctx.lineTo(j / (n * 8) * w, 2 + 7 * sin((j / 8 % 1) * PI)); ctx.stroke();
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * w / n, y = 11, c = [col.red, col.green, col.yellow, col.blue][i % 4], tw = clamp(0.5 + 0.8 * sin(t * (1.3 + hash(8, i)) + hash(9, i) * TAU), 0.25, 1);
      ctx.globalAlpha = 0.16 * tw; dot(ctx, x, y + 3, 6.5, c); dot(ctx, x, y + 3, 4.6, c);
      ctx.globalAlpha = 0.9; ctx.fillStyle = col.muted; ctx.fillRect(x - 1.6, y - 1, 3.2, 2.6);
      ctx.globalAlpha = 0.35 + 0.65 * tw; dot(ctx, x, y + 3.4, 2.8, c);
    }
    ctx.globalAlpha = 1;
  }

  // 正月: 題名の下のしめ縄。色はテーマから取る。出たときと鏡餅を押したときだけ、紙垂が少し揺れて止まる
  function drawRope(t) {
    const cv = document.querySelector('#garland'); if (!cv || !cv.clientWidth) return;
    const [ctx, w] = fit(cv, 3), s = getComputedStyle(document.documentElement), c = k => s.getPropertyValue('--' + k).trim(), light = ['kami', 'sakura'].includes(app.S.theme);
    const e = t - nyT, sw = calm.matches ? 0 : 0.3 * Math.exp(-e * 1.3), y = x => 3 + 5 * sin(x / w * PI), n = max(4, Math.round(w / 92));
    const path = () => { ctx.beginPath(); for (let j = 0; j <= 40; j++) ctx.lineTo(j / 40 * w, y(j / 40 * w)); };
    for (let i = 0; i < n; i++) {   // 紙垂: 稲妻の形に折った紙
      const x = (i + 0.5) * w / n; ctx.save(); ctx.translate(x, y(x) + 1); ctx.rotate(sw * sin(e * 5 + i * 0.9));
      ctx.fillStyle = light ? '#ffffff' : c('fg'); ctx.strokeStyle = c('muted'); ctx.lineWidth = 0.7; ctx.lineJoin = 'round';
      ctx.beginPath(); for (const [a, b] of [[-3, 0], [3, -1], [3, 3.6], [5.4, 3.2], [5.4, 7.8], [7.8, 7.4], [7.8, 12.4], [1.8, 13.4], [1.8, 8.8], [-0.6, 9.2], [-0.6, 4.6], [-3, 5]]) ctx.lineTo(a - 1.5, b);
      ctx.closePath(); ctx.globalAlpha = light ? 1 : 0.88; ctx.fill(); if (light) { ctx.globalAlpha = 0.6; ctx.stroke(); }
      ctx.restore();
    }
    ctx.lineCap = 'round'; ctx.strokeStyle = c('yellow'); ctx.lineWidth = 3.4; path(); ctx.stroke();
    ctx.strokeStyle = c('bg'); ctx.globalAlpha = 0.55; ctx.lineWidth = 0.9; ctx.beginPath(); for (let x = 3; x < w - 2; x += 5) { ctx.moveTo(x - 1.4, y(x) + 1.7); ctx.lineTo(x + 1.4, y(x) - 1.7); } ctx.stroke(); ctx.globalAlpha = 1;
    nyW = w;
  }

  // 自己ベストで降る絵: 扇、独楽、梅、羽根、ぽち袋。5 は餅 (Android で振ったとき)
  function nyItems() {
    if (nyImg) return;
    const R = '#c8382f', G = '#d9a93a', P = '#fdf8ec', K = '#4a3a2c', mk = f => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.scale(1.92, 1.92); x.translate(25, 25); x.lineJoin = x.lineCap = 'round'; f(x); c.complete = true; c.naturalWidth = 96; return c; };
    const sh = (x, f, s, l) => { x.beginPath(); l(x); x.closePath(); x.fillStyle = f; x.fill(); if (s) { x.strokeStyle = s; x.lineWidth = 0.8; x.stroke(); } };
    nyImg = [
      x => { const a = -PI * 0.86, b = -PI * 0.14, arc = (r, q, f) => sh(x, f, 0, c => { c.arc(0, 14, r, a, b); c.arc(0, 14, q, b, a, true); }); x.strokeStyle = K; x.lineWidth = 1.1; for (let i = 0; i < 8; i++) { const u = lerp(a, b, i / 7); x.beginPath(); x.moveTo(0, 14); x.lineTo(cos(u) * 15, 14 + sin(u) * 15); x.stroke(); } arc(28, 12, R); arc(28, 25, G); x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 0.7; for (let i = 1; i < 14; i++) { const u = lerp(a, b, i / 14); x.beginPath(); x.moveTo(cos(u) * 12, 14 + sin(u) * 12); x.lineTo(cos(u) * 28, 14 + sin(u) * 28); x.stroke(); } sh(x, P, 0, c => c.arc(0, -6, 4.4, 0, TAU)); },
      x => { x.fillStyle = K; x.fillRect(-1.5, -19, 3, 12); sh(x, R, 0, c => { c.moveTo(-18, -6); c.lineTo(18, -6); c.lineTo(3, 17); c.lineTo(-3, 17); }); sh(x, P, 0, c => { c.moveTo(-14.7, -1); c.lineTo(14.7, -1); c.lineTo(11.4, 4); c.lineTo(-11.4, 4); }); sh(x, G, 0, c => c.ellipse(0, -7, 18, 4, 0, 0, TAU)); sh(x, K, 0, c => { c.moveTo(-2, 16); c.lineTo(2, 16); c.lineTo(0, 21); }); },
      x => { for (let i = 0; i < 5; i++) { const u = i * TAU / 5 - PI / 2; dot(x, cos(u) * 9, sin(u) * 9, 8, '#e0566a'); } dot(x, 0, 0, 7, '#e0566a'); x.strokeStyle = '#f6d98a'; x.lineWidth = 1; for (let i = 0; i < 10; i++) { const u = i * TAU / 10; x.beginPath(); x.moveTo(0, 0); x.lineTo(cos(u) * 7, sin(u) * 7); x.stroke(); dot(x, cos(u) * 7.5, sin(u) * 7.5, 1, '#f6d98a'); } },
      x => { [['#4f8f7a', -0.5], [P, 0], [R, 0.5]].forEach(([c, r]) => { x.save(); x.translate(0, 8); x.rotate(r); sh(x, c, 'rgba(0,0,0,.2)', k => { k.moveTo(0, 0); k.quadraticCurveTo(-8, -14, 0, -27); k.quadraticCurveTo(8, -14, 0, 0); }); x.restore(); }); dot(x, 0, 11, 5, K); },
      x => { sh(x, P, 'rgba(0,0,0,.25)', c => c.rect(-12, -18, 24, 36)); sh(x, R, 0, c => c.rect(-12, -3, 24, 4)); sh(x, G, 0, c => c.ellipse(-4, -1, 4.5, 3, 0.5, 0, TAU)); sh(x, G, 0, c => c.ellipse(4, -1, 4.5, 3, -0.5, 0, TAU)); },
      x => { sh(x, '#fbf7ec', 'rgba(107,93,69,.5)', c => c.ellipse(0, 0, 19, 13, 0, 0, TAU)); sh(x, 'rgba(255,255,255,.9)', 0, c => c.ellipse(-5, -5, 8, 3.5, -0.3, 0, TAU)); }
    ].map(mk);
  }

  // おみくじ: その日のうちは同じものが出る
  const day = () => { const d = new Date(); return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); };
  function saved() { if (kuji && kuji.d === day()) return kuji; try { const k = JSON.parse(localStorage.getItem('kyuburu-kuji')); if (k && k.d === day()) return kuji = k; } catch { /* 読めなければ引き直す */ } return null; }
  function fortune() {
    const l = app.T('kuji'), k = saved() || (kuji = { d: day(), i: rnd(l.length) });
    try { localStorage.setItem('kyuburu-kuji', JSON.stringify(k)); } catch { /* 保存できなくても出す */ }
    const r = l[k.i % l.length]; document.querySelector('#xtree').setAttribute('aria-label', `${app.T('kujiL')} ${r[0]} ${r[1]}`); slip = r;
  }

  // 羊: 左から走ってきて鏡餅を跳び越え、止まっておみくじを広げ、右へ去る (8 秒)
  function drawSheep(ctx, w, h, t) {
    const e = t - sheepT; if (!(e >= 0 && e < 8)) return;
    const k = document.querySelector('#kagami').getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect(); if (!k.width) return;
    const [rank, text] = slip, still = calm.matches, font = s => `${s}px system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif`;
    const size = z => { ctx.font = font(13 * z); const a = ctx.measureText(text).width; ctx.font = 'bold ' + font(17 * z); return [ctx.measureText(rank).width, a]; };
    let z = 1, [rw, tw] = size(1); const room = m.width - 72 - 32; if (rw + tw > room) { z = room / (rw + tw); [rw, tw] = size(z); }   // 小さい画面では、紙が収まるまで文字を縮める
    const bw = rw + tw + 32, bh = 34;
    const stop = min(m.right - 34, max((m.left + m.right) / 2 + bw / 2, k.right + bw + 26)), a = clamp(e / 2.2, 0, 1), b = clamp((e - 6.3) / 1.7, 0, 1);
    const x = still ? stop : lerp(m.left - 50, stop, 1 - (1 - a) ** 2) + b * b * (m.right + bw + 90 - stop), go = !still && (a < 1 || b > 0), base = min(k.bottom - 3, h - 12);
    const u = (x - k.left - k.width / 2) / 58, hop = Math.abs(u) < 1 && !still ? 62 * (1 - u * u) : 0, y = base - hop - (go && !hop ? Math.abs(sin(e * 11)) * 3 : 0), open = still ? 1 : clamp((e - 1.9) / 0.45, 0, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(m.left, 0, m.width, h); ctx.clip();
    if (open) {   // おみくじの紙
      const W = bw * (1 - (1 - open) ** 3), X = x - 30 - W, Y = y - 46 + (go ? sin(e * 9) * 2 : 0);
      ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - 30, Y + bh / 2); ctx.lineTo(x - 12, y - 24); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.rect(X, Y - 1, W, bh + 2); ctx.clip(); ctx.fillStyle = '#fffdf6'; ctx.fillRect(X, Y, W, bh); ctx.fillStyle = '#c8382f'; ctx.fillRect(X, Y, W, 2.5); ctx.fillRect(X, Y + bh - 2.5, W, 2.5);
      ctx.textBaseline = 'middle'; size(z); ctx.fillText(rank, X + 11, Y + bh / 2 + 0.5); ctx.font = font(13 * z); ctx.fillStyle = '#2b2a27'; ctx.fillText(text, X + 21 + rw, Y + bh / 2 + 0.5); ctx.restore();
    }
    ctx.translate(x, y); if (hop) ctx.rotate(u * 0.28);
    ctx.strokeStyle = '#3d3430'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    [-10, -5, 6, 11].forEach((lx, i) => { const s = hop ? (i < 2 ? -6 : 6) : go ? sin(e * 16 + i * 2.1) * 5 : 0; ctx.beginPath(); ctx.moveTo(lx, -12); ctx.lineTo(lx + s, hop ? -3 : -1.7); ctx.stroke(); });
    const wool = [[-13, -20, 7], [-9, -27, 7.5], [0, -30, 8], [8, -27, 7], [12, -20, 6.5], [7, -14, 7], [-2, -13, 7.5], [-10, -14, 6.5]];
    for (const [X, Y, r] of wool) dot(ctx, X, Y, r + 0.8, '#b9ab92'); for (const [X, Y, r] of wool) dot(ctx, X, Y, r, '#fbf6ea'); ctx.fillStyle = '#fbf6ea'; ctx.fillRect(-11, -27, 21, 14);
    ctx.fillStyle = '#4b403a'; ctx.beginPath(); ctx.ellipse(18, -25, 6.5, 8, -0.45, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(11.5, -27, 5, 2.3, 0.5, 0, TAU); ctx.fill();
    dot(ctx, 13, -33, 4.6, '#fbf6ea'); dot(ctx, 17.5, -33.5, 4, '#fbf6ea');
    ctx.strokeStyle = '#d9a93a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(11.5, -27.5, 3.6, -2.6, 2.1); ctx.stroke();   // 巻いた角
    const blink = e % 2.6 > 2.45; if (blink) { ctx.fillStyle = '#fff'; ctx.fillRect(18.4, -26.6, 3, 0.8); } else { dot(ctx, 20, -26.5, 1.7, '#fff'); dot(ctx, 20.5, -26.3, 0.9, '#1c1715'); }
    ctx.restore();
  }

  // 待っている間、輪の目盛りは赤・緑・金の電球になる。[色, 明るさ]
  const bulb = i => { const t = calm.matches ? 0 : time(); return [[col.red, col.green, col.yellow][i % 3], clamp(0.45 + 0.75 * sin(t * (0.9 + hash(12, i) * 0.8) + hash(13, i) * TAU), 0.2, 1)]; };

  // 展開図の上の面に積もる雪
  // x, w は上の面の左端と幅
  function capNet(ctx, x, w) {
    if (!on) return;
    ctx.fillStyle = '#fbfdff'; ctx.beginPath(); ctx.roundRect(x + 1, 0, w - 2, 3, 1.5); ctx.fill();
    for (let j = 0; j < 6; j++) dot(ctx, x + 3 + j * (w - 6) / 5, 1.5, 2 + hash(21, j) * 1.6, '#fbfdff');
  }

  // 毎コマ呼ばれる。待ちの輪を描き直すときに true を返す
  function frame(dt) {
    const t = time();
    if (t - checkT > 30) { checkT = t; if ((active() !== on || newYear() !== ny) && !app.busy()) app.render(); else if (on) sync(); }   // 日付が変わったとき
    if (ny) {
      const g = document.querySelector('#garland'), quiet = app.busy() || app.modal();
      if (g && !app.busy() && (t - nyT < 4 || g.clientWidth !== nyW)) drawRope(t);
      if (idle() && t - openT > 2 && !saved() && !document.querySelector('.pen > *')) sleigh();   // その日はじめて開いたときは、押さなくても来る (ボタンが並んでいるときは、重なるので来ない)
      if (quiet || app.view() !== 0) sheepT = -99;
      drops = quiet ? [] : drops.filter(d => d.y + d.v * (t - d.t) < innerHeight + 80);
      if (drops.length || t - sheepT < 8) { drawFront(t, null, nyImg); frontOn = true; } else if (frontOn) { wipe(front); frontOn = false; }
      return false;
    }
    const busy = app.busy(), show = on && !busy;
    if (!show && backOn) { wipe(back); backOn = false; }
    if ((!show || app.modal()) && frontOn) { wipe(front); frontOn = false; }
    if (!show || app.modal()) return false;
    const still = calm.matches;
    if (!still) {
      snowOff += min(dt, 0.1) * (flipT >= 0 ? -7 : 1 + 8 * clamp(1 - (t - blizT) / 6, 0, 1));
      if (idle() && !flying(t)) {
        if (t - sleighT > 50) { sleighT = t; plow = pile >= 0.55; }
        else if (pile >= 1 && flipT < 0 && t - pileT > 5.6) { sleighT = t; plow = true; }   // 積もりきったら除雪に来る
      }
      if (plow && t - sleighT >= 7) { plow = false; pile = pileFrom = 0; buried = []; }
      if (drops.length) drops = drops.filter(d => d.y + d.v * (t - d.t) < innerHeight + 80);
    }
    const slow = t - slowT > (still ? 1 : 0.05), g = pile || flying(t) ? ground() : null;
    const plowX = plow ? -340 + (innerWidth + 380) * clamp((t - sleighT) / 7, 0, 1) + 25 : -999;
    // 静かに降っているだけなら 1 秒 20 コマで足りる
    if (slow || pile || t - blizT < 6) { drawSnow(still ? 0 : t, g || { y: 0, x0: 0, x1: 0 }, plowX); backOn = true; }
    if (drops.length || flying(t)) { drawFront(t, g || ground()); frontOn = true; } else if (frontOn) { wipe(front); frontOn = false; }
    if (slow) { slowT = t; drawGarland(still ? 0 : t); }
    return slow && app.view() === 0;
  }

  root.Holiday = { init, sync, frame, tab, best, sleigh, shake, bulb, capNet, canShake, get on() { return on; }, get state() { return { pile, plow, drops: drops.length, flying: flying(time()), sheep: time() - sheepT < 8 }; } };
})(window);
