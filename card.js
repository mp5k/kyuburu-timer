// 記録のカード: 1 本の記録を、SNS に貼れる正方形の画像 (1080×1080) に描く。
(root => {
  'use strict';
  const TAU = Math.PI * 2;
  // o: {css, sans, time, unit, title, sub, app, url, date, scr, icon: (ctx, w, h) => 絵, invite: 手順の代わりに載せる文}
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
    if (o.unit) text(o.unit, cx, cy + 86, `500 30px ${o.sans}`, '--muted', 'center');
    if (o.sub) text(o.sub, cx, cy + (o.unit ? 136 : 118), fitFont(o.sub, 360, 32, s => `500 ${s}px ${o.sans}`), '--green', 'center');
    // 下: スクランブルした立方体と、その手順
    ctx.fillStyle = css('--surface'); ctx.beginPath(); ctx.roundRect(48, 806, W - 96, 226, 32); ctx.fill();
    const toks = o.scr ? o.scr.split(/\s+/) : [], iw = 210, x = toks.length || o.invite ? iw + 70 : 88;
    if (o.invite) { ctx.save(); ctx.translate(62, 814); o.icon(ctx, iw, 210); ctx.restore(); text(o.invite, x, 890, fitFont(o.invite, W - 96 - x, 40, z => `600 ${z}px ${o.sans}`), '--fg'); }
    if (toks.length) {
      ctx.save(); ctx.translate(62, 814); o.icon(ctx, iw, 210); ctx.restore();
      // 長いスクランブルは行を増やし、それでも読めない大きさになるなら載せない
      const rows = toks.length <= 24 && o.scr.length <= 90 ? 2 : 4, per = Math.ceil(toks.length / rows), lines = Array.from({ length: rows }, (_, i) => toks.slice(i * per, (i + 1) * per).join(rows === 2 ? '  ' : ' ')).filter(Boolean);
      const long = lines.reduce((a, b) => b.length > a.length ? b : a, ''), f = fitFont(long, W - 96 - x, rows === 2 ? 34 : 26, z => `${z}px ${mono}`);
      if (parseInt(f) >= 15) lines.forEach((l, i) => text(l, x, rows === 2 ? 862 + i * 50 : 842 + i * 34, f, '--fg'));
    }
    text(o.url, x, 980, `500 30px ${o.sans}`, '--accent');
  }
  root.Card = { draw };
})(window);
