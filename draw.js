// 描く部品と動き: 計測の画面の輪と同じ、細い目盛り・細い線・静かに広がる輪。
// アプリの中身には頼らないので、ほかの画面の動きをそろえるときにもそのまま使える (window.Draw)。色は呼ぶ側が渡す。
(root => {
  'use strict';
  const MONO = 'ui-monospace, "SF Mono", "Roboto Mono", Menlo, Consolas, monospace';
  const SANS = 'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif';
  const cl = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x)), mix = (a, b, t) => a + (b - a) * t;
  const out = x => 1 - (1 - cl(x)) ** 3;
  // at ミリ秒から d ミリ秒かけて、0 から 1 へ
  const fade = (ms, at, d = 420) => out((ms - at) / d);

  function text(ctx, s, x, y, color, { al = 'left', font = `10px ${MONO}`, a = 1 } = {}) {
    if (a <= 0) return;
    ctx.globalAlpha = Math.min(1, a); ctx.font = font; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.globalAlpha = 1;
  }
  // 細い線。dash を渡すと点線
  function hair(ctx, x0, y0, x1, y1, color, a = 1, w = 1, dash) {
    if (a <= 0) return;
    ctx.globalAlpha = Math.min(1, a); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = dash ? 'butt' : 'round'; ctx.setLineDash(dash || []);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  // 目盛り 1 本 (輪の目盛りと同じ、角丸 1 の細い四角)
  function tick(ctx, x, y, w, h, color, a = 1) {
    if (a <= 0) return;
    ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, 1); ctx.fill(); ctx.globalAlpha = 1;
  }
  // 点と、細い輪
  function pt(ctx, x, y, r, color, a = 1) { ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  function ring(ctx, x, y, r, color, a = 1, w = 1) { ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  // インスペクションの拍と同じ: 細い輪が 1 つ広がって消える。q は 0〜1 の進み。r0 は広がり始める半径
  function beat(ctx, x, y, q, color, R = 20, r0 = 3) { if (q > 0 && q < 1) ring(ctx, x, y, r0 + R * q, color, 0.75 * (1 - q), 1.5); }
  // 点の所を消して、下の地 (カードの色) を出す。テーマの色を知らなくてよい
  function erase(ctx, f) { ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); f(); ctx.fillStyle = '#000'; ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }

  // 大きく細い数字 + 小さな単位、その下に小さな説明 (何行でも)。read で描く大きさは readSize
  const BIG = `300 26px ${MONO}`, SMALL = `11px ${SANS}`;
  function readSize(ctx, num, unit, subs) {
    ctx.font = BIG; const head = ctx.measureText(num).width; ctx.font = SMALL;
    const top = head + (unit ? ctx.measureText(unit).width + 4 : 0);
    return { w: Math.max(top, ...subs.map(s => ctx.measureText(s).width)), h: 30 + 14 * subs.length, top };
  }
  // x, y は数字の左端と中心の高さ (al が right なら右端)。大きさの箱は (x, y - 15) から
  function read(ctx, x, y, num, unit, subs, color, muted, a = 1, al = 'left') {
    if (a <= 0) return;
    const { top } = readSize(ctx, num, unit, subs), x0 = al === 'right' ? x - top : x, dy = (1 - a) * 5;
    ctx.font = BIG; const nw = ctx.measureText(num).width;
    text(ctx, num, x0, y + dy, color, { font: BIG, a });
    if (unit) text(ctx, unit, x0 + nw + 4, y + 5 + dy, color, { font: SMALL, a });
    subs.forEach((s, i) => text(ctx, s, x, y + 22 + i * 14 + dy, muted, { font: SMALL, a, al }));
  }

  // 線分 [x0, y0, x1, y1] が、四角 (左, 上, 右, 下) にかかるか
  function crosses([x0, y0, x1, y1], l, t, r, b) {
    // 線分を囲む四角が離れていれば、すぐ終わる (置き場所さがしで何十万回も呼ぶ)
    if ((x0 < l && x1 < l) || (x0 > r && x1 > r) || (y0 < t && y1 < t) || (y0 > b && y1 > b)) return false;
    let lo = 0, hi = 1;
    for (const [p, q] of [[x0 - x1, x0 - l], [x1 - x0, r - x0], [y0 - y1, y0 - t], [y1 - y0, b - y0]]) {
      if (!p) { if (q < 0) return false; } else if (p < 0) lo = Math.max(lo, q / p); else hi = Math.min(hi, q / p);
    }
    return lo <= hi;
  }
  // 大きさ w×h の置き場所 (左上)。area の中で blocked でない所のうち、置きたい所 at にいちばん近い所
  function spot(area, w, h, at, blocked) {
    const free = (x, y) => x >= area.x0 && y >= area.y0 && x + w <= area.x1 && y + h <= area.y1 && !blocked(x, y, x + w, y + h);
    if (free(at.x, at.y)) return { x: at.x, y: at.y };
    let best = null;
    // 近い行・近い列から調べて、もう近くならない所で打ち切る
    const line = (lo, hi, near) => { const l = []; for (let v = lo; v <= hi; v += 3) l.push(v); return l.sort((a, b) => Math.abs(a - near) - Math.abs(b - near)); };
    const xs = line(area.x0, area.x1 - w, at.x);
    for (const y of line(area.y0, area.y1 - h, at.y)) {
      const dy = 2 * Math.abs(y - at.y); if (best && dy >= best.d) break;
      for (const x of xs) {
        const d = Math.hypot(x - at.x, dy);
        if (best && d >= best.d) break;
        if (!blocked(x, y, x + w, y + h)) best = { x, y, d };
      }
    }
    return best || { x: cl(at.x, area.x0, Math.max(area.x0, area.x1 - w)), y: cl(at.y, area.y0, Math.max(area.y0, area.y1 - h)) };
  }

  // 動き: dur ミリ秒の間、frame(経った時間) を呼ぶ。何か操作されたら、すぐ最後 (DONE) にする。返すのは、最後の姿にする関数
  const DONE = 1e9, STOPS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  // 押した指の操作の中で始める動き (数える・輪) は、同じひと押しの touchstart で終わらないように、これだけで止める
  const ACTS = ['pointerdown', 'keydown', 'wheel'];
  const running = new Set();   // 動いているものを、最後の姿にする関数
  function play(el, dur, frame, stops = STOPS) {
    const t0 = performance.now(); let raf = 0;
    const end = () => { running.delete(end); cancelAnimationFrame(raf); clearTimeout(timer); stops.forEach(k => removeEventListener(k, end, true)); frame(DONE); };
    const step = () => { const t = performance.now() - t0; if (t >= dur || !el.isConnected) return end(); frame(t); raf = requestAnimationFrame(step); };
    const timer = setTimeout(end, dur); running.add(end); stops.forEach(k => addEventListener(k, end, { capture: true, passive: true })); step();
    return end;
  }
  // なぞっている所の横位置を set に渡す。離したら null
  function scrub(cv, set) {
    if (cv.onpointerdown) return;
    const move = e => set(e.clientX - cv.getBoundingClientRect().left);
    cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch (x) { /* つかめなくても、値は出せる */ } move(e); };
    cv.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) move(e); };
    cv.onpointerup = cv.onpointercancel = cv.onpointerleave = () => set(null);
  }

  // ---- 画面の部品の動き。時間とゆるめ方は index.html の :root にまとめてある ----
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const vars = {}, cssVar = n => vars[n] || (vars[n] = getComputedStyle(document.documentElement).getPropertyValue(n).trim());   // テーマで変わらない値なので、読むのは 1 回
  const time = n => parseFloat(cssVar(n)) * 1000;
  // 動きを減らす設定では何もしない (最後の姿のまま)。何か操作されたら、すぐ最後の姿にする
  function motion(el, frames, opt) {
    if (calm.matches || !el) return null;
    const a = el.animate(frames, { easing: cssVar('--ease'), duration: time('--t2'), ...opt }), end = () => { running.delete(end); a.finish(); };
    running.add(end); a.finished.then(() => running.delete(end), () => running.delete(end));
    return a;
  }
  // 入れかわる: 薄い所から、少しだけ動いて出る
  const enter = (el, dx = 0, dy = 0) => motion(el, [{ opacity: 0, translate: `${dx}px ${dy}px` }, { opacity: 1, translate: '0px 0px' }]);
  // 選ばれた印 (el の pseudo) が、前の場所 from から滑って移る。grow は地 (幅も合わせる)
  function slide(el, from, pseudo, grow, to = el.getBoundingClientRect()) {
    const k = grow && to.width ? from.width / to.width : 1;
    return motion(el, [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scaleX(${k})`, transformOrigin: 'left top' }, { transform: 'none', transformOrigin: 'left top' }], { pseudoElement: pseudo });
  }
  // 灯る: 目盛りが順に灯る。通った直後は少し長く明るく、そのあと落ち着く
  const light = els => els.forEach((el, i) => motion(el, [{ opacity: 0, transform: 'scaleY(1.5)' }, { opacity: 1, transform: 'scaleY(1.5)', offset: 0.35 }, { opacity: 1, transform: 'none' }], { duration: time('--t3'), delay: i * Math.min(24, 500 / els.length), fill: 'backwards' }));
  // 数える: 数字を前の値 from から今の値へ。本当の値は置いたまま (読み上げもこれ)、途中の値は data-v に入れて上に重ねる
  const NUM = /(\d+:)?\d+(\.\d+)?/, seconds = s => s.split(':').reduce((a, v) => a * 60 + +v, 0);
  function roll(el, from, ms = 400) {
    const to = el.textContent, a = NUM.exec(from), b = NUM.exec(to); if (calm.matches || !a || !b || a[0] === b[0]) return;
    const v0 = seconds(a[0]), v1 = seconds(b[0]), d = b[2] ? b[2].length - 1 : 0;
    const show = v => { const p = v.toFixed(d); if (!b[1]) return p; const m = Math.floor(p / 60); return `${m}:${(p - m * 60).toFixed(d).padStart(d ? d + 3 : 2, '0')}`; };
    el.classList.add('roll');
    play(el, ms, t => {
      if (t !== DONE) return el.dataset.v = to.slice(0, b.index) + show(mix(v0, v1, out(t / ms))) + to.slice(b.index + b[0].length);
      el.classList.remove('roll'); if (!el.className) el.removeAttribute('class'); delete el.dataset.v;
    }, ACTS);
  }
  // 輪: 画面の (x, y) から、beat の細い輪が広がって消える。delays は輪ごとの始まる時刻
  function halo(x, y, color, { r0 = 3, R = 20, delays = [0], ms = 900 } = {}) {
    if (calm.matches) return;
    const size = Math.ceil(2 * (r0 + R + 3)), k = Math.min(root.devicePixelRatio || 1, 2), cv = document.createElement('canvas');
    cv.className = 'halo'; cv.setAttribute('aria-hidden', 'true'); cv.width = cv.height = size * k;
    cv.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`; document.body.append(cv);
    const ctx = cv.getContext('2d'); ctx.scale(k, k);
    play(cv, ms + Math.max(...delays), t => { if (t === DONE) return cv.remove(); ctx.clearRect(0, 0, size, size); delays.forEach(d => beat(ctx, size / 2, size / 2, (t - d) / ms, color, R, r0)); }, ACTS);
  }
  // 動いているものを、すべて最後の姿にする
  const hush = () => [...running].forEach(end => end());
  ACTS.forEach(k => addEventListener(k, hush, { capture: true, passive: true }));

  root.Draw = { MONO, SANS, DONE, cl, mix, out, fade, text, hair, tick, pt, ring, beat, erase, read, readSize, crosses, spot, play, scrub, time, enter, slide, light, roll, halo, hush };
})(window);
