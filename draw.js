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
  // インスペクションの拍と同じ: 細い輪が 1 つ広がって消える。q は 0〜1 の進み
  function beat(ctx, x, y, q, color, R = 20) { if (q > 0 && q < 1) ring(ctx, x, y, 3 + R * q, color, 0.75 * (1 - q), 1.5); }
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
  function play(el, dur, frame) {
    const t0 = performance.now(); let raf = 0;
    const end = () => { cancelAnimationFrame(raf); clearTimeout(timer); STOPS.forEach(k => removeEventListener(k, end, true)); frame(DONE); };
    const step = () => { const t = performance.now() - t0; if (t >= dur || !el.isConnected) return end(); frame(t); raf = requestAnimationFrame(step); };
    const timer = setTimeout(end, dur); STOPS.forEach(k => addEventListener(k, end, { capture: true, passive: true })); step();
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

  root.Draw = { MONO, SANS, DONE, cl, mix, out, fade, text, hair, tick, pt, ring, beat, erase, read, readSize, crosses, spot, play, scrub };
})(window);
