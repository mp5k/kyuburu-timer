// 記録のカード: 1 本の記録を、SNS に貼れる正方形の画像 (1080×1080) に描く。
(root => {
  'use strict';
  const TAU = Math.PI * 2;
  // o: {css, stickers, sans, time, title, sub, app, url, date, scr}
  function draw(cv, o) {
    const W = cv.width = cv.height = 1080, ctx = cv.getContext('2d'), css = o.css, mono = css('--mono');
    const text = (s, x, y, font, col, align = 'left', a = 1) => { ctx.font = font; ctx.fillStyle = css(col); ctx.textAlign = align; ctx.globalAlpha = a; ctx.fillText(s, x, y); ctx.globalAlpha = 1; };
    // 幅に収まるまで文字を小さくする
    const fitFont = (s, max, size, f) => { do { ctx.font = f(size); } while (ctx.measureText(s).width > max && (size -= 2) > 12); return f(size); };
    ctx.textBaseline = 'middle';
    ctx.fillStyle = css('--bg'); ctx.fillRect(0, 0, W, W);
    text(o.app, 64, 74, `600 34px ${o.sans}`, '--fg');
    text(o.date, W - 64, 74, `28px ${mono}`, '--muted', 'right');
    // 輪: 計測の画面と同じ 60 本の目盛り
    const cx = W / 2, cy = 448, r = 312;
    ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = css('--accent');
    for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.roundRect(-3.5, -r, 7, i % 5 === 0 ? 38 : 23, 3.5); ctx.fill(); ctx.rotate(TAU / 60); }
    ctx.restore();
    ctx.globalAlpha = 0.25; ctx.strokeStyle = css('--muted'); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r - 62, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    text(o.title, cx, cy - 108, fitFont(o.title, 370, 38, s => `600 ${s}px ${o.sans}`), '--accent', 'center');
    text(o.time, cx, cy + 6, fitFont(o.time, 440, 158, s => `400 ${s}px ${mono}`), '--fg', 'center');
    if (o.sub) text(o.sub, cx, cy + 118, fitFont(o.sub, 360, 32, s => `500 ${s}px ${o.sans}`), '--green', 'center');
    // 下: スクランブルした立方体と、その手順
    ctx.fillStyle = css('--surface'); ctx.beginPath(); ctx.roundRect(48, 806, W - 96, 226, 32); ctx.fill();
    const toks = o.scr ? o.scr.split(' ') : [], x = toks.length ? 280 : 88;
    if (toks.length) {
      ctx.save(); ctx.translate(62, 814); root.Cube.draw(ctx, root.Cube.make(o.scr), 210, 210, { yaw: -38, pitch: 28, palette: o.stickers }); ctx.restore();
      const half = Math.ceil(toks.length / 2), f = fitFont(toks.slice(0, half).join('  '), W - 96 - x, 34, s => `${s}px ${mono}`);
      text(toks.slice(0, half).join('  '), x, 862, f, '--fg'); text(toks.slice(half).join('  '), x, 912, f, '--fg');
    }
    text(o.url, x, 980, `500 30px ${o.sans}`, '--accent');
  }
  root.Card = { draw };
})(window);
