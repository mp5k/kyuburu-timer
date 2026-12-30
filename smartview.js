// 画面のキューブ: 手もとのキューブと同じ形を 3D で見せる。回した手は短く回して見せ、傾きのある機種は向きも合わせる。
// 傾きからの持ち替えの数え方もここ。表示の設定はこの端末だけ (記録の本体には入れない)。
(root => {
  'use strict';
  const C = root.Cube, K = root.Smart.core;
  const KEY = 'kyuburu-cube';
  // 1 手を回して見せる時間 / 傾きを追う速さ / これより小さい揺れは無視 (度) / 隣の向きへ移る角度と、その向きが続く時間 / 手と傾きを結びつける時間
  const TURN = 120, FOLLOW = 60, NOISE = 0.4, SWITCH = 60, DWELL = 150, LINK = 400;
  const LOOK = { yaw: -20, pitch: 28 };   // 少し見下ろす向き
  const now = () => performance.now();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const W = {
    ja: { show: '計測の画面に出すもの', net: '展開図', live: 'キューブ', none: 'なし', off: '設定の「展開図」が「なし」なので、出ません。', tilt: '傾きも動かす', no: 'オフ', yes: 'オン', front: 'いまの向きを正面にする', fronted: '正面にしました', frontNote: 'スクランブルを回すと、自動で合います。ずれたときは、白を上、緑を自分に向けて押してください。', timing: '計測中も出す', aria: '手もとのキューブ' },
    en: { show: 'Picture on the timer screen', net: 'Net', live: 'My cube', none: 'None', off: 'Hidden, because "Scramble picture" is off in Settings.', tilt: 'Follow the tilt', no: 'Off', yes: 'On', front: 'Use this as the front', fronted: 'Done', frontNote: 'Set automatically while you scramble. If it looks off, hold white on top and green towards you, then press.', timing: 'Also show while timing', aria: 'My cube' }
  };
  let A = null;
  const w = k => W[A.lang()][k];

  // ---- 向き (四元数 [x, y, z, w]。画面の座標は右が x、上が y、手前が z) ----
  const IDENT = [0, 0, 0, 1];
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const conj = q => [-q[0], -q[1], -q[2], q[3]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const unit = q => { const n = Math.hypot(...q) || 1; return q.map(v => v / n); };
  const angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(dot(a, b)))) * 180 / Math.PI;
  const axis = (i, deg) => { const q = [0, 0, 0, Math.cos(deg * Math.PI / 360)]; q[i] = Math.sin(deg * Math.PI / 360); return q; };
  function slerp(a, b, t) {
    let d = dot(a, b); if (d < 0) { b = b.map(v => -v); d = -d; }
    if (d > 0.9995) return unit(a.map((v, i) => v + (b[i] - v) * t));
    const th = Math.acos(d), s = Math.sin(th);
    return a.map((v, i) => (v * Math.sin((1 - t) * th) + b[i] * Math.sin(t * th)) / s);
  }
  // 描画に渡す行列 (x・y・z 軸の行き先を順に並べる)
  const matrix = ([x, y, z, q]) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * q), 2 * (x * z - y * q), 2 * (x * y - z * q), 1 - 2 * (x * x + z * z), 2 * (y * z + x * q), 2 * (x * z + y * q), 2 * (y * z - x * q), 1 - 2 * (x * x + y * y)];
  // GAN の向き (x, y, z, w) を画面の座標にする
  const screenQ = q => unit([q.x, q.z, -q.y, q.w]);
  // 持ち替えの名前。x は R、y は U、z は F と同じ向き (軸の正の側から見て時計回り)
  const NAMED = ['x', 'y', 'z'].flatMap((n, i) => [[n, axis(i, -90)], [n + "'", axis(i, 90)], [n + '2', axis(i, 180)]]);
  const ALL = (() => { const l = [IDENT]; for (let k = 0; k < l.length; k++) for (const [, q] of NAMED) { const p = mul(q, l[k]); if (!l.some(v => angle(v, p) < 1)) l.push(p); } return l; })();   // 24 通りの向き
  const nearest = q => ALL.reduce((a, b) => angle(q, b) < angle(q, a) ? b : a);
  function nameOf(d) {
    const one = NAMED.find(([, q]) => angle(q, d) < 1); if (one) return [one[0]];
    for (const [a, p] of NAMED) for (const [b, q] of NAMED) if (angle(mul(q, p), d) < 1) return [a, b];
    return [];
  }

  // ---- 表示の設定 ----
  let prefs = null;
  const get = () => { if (prefs) return prefs; let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* 読めなければ初めの値 */ } return prefs = Object.assign({ view: 'live', tilt: true, timing: false }, d); };
  const set = v => { Object.assign(get(), v); try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* 書けなくても、この回は効く */ } };

  // ---- 描く ----
  let gyroCap = false, latest = null, front = null, target = IDENT, disp = IDENT;
  let shown = null, queue = [], prog = 0, raf = 0, prev = 0, away = false, draws = 0;
  const on = () => !!K.conn && get().view === 'live' && A.canSplit();   // 設定の「展開図」が「なし」でも、つないでいる間は出す
  const tilting = () => gyroCap && get().tilt && !calm.matches;
  // いま描いてよいキャンバス。見えていなければ null。計測の前後は、上の部品が画面の外へすべるので、計測中の置き場所に描く
  function canvas() {
    if (!on() || document.hidden || A.U.view !== 0 || A.U.modal) return null;
    if (!(A.R.insp || A.R.ph > 0)) return document.querySelector('#live');
    const cv = document.querySelector('#livet'), top = document.querySelector('.timer .top'), pad = document.querySelector('.timer .pad'); if (!cv || !top || !pad) return null;
    const h = Math.min(pad.offsetTop - top.offsetTop - 4, 150 * ([0.75, 1, 1.35][A.S.netSz] || 1)); if (h < 60) return null;
    Object.assign(cv.style, { top: top.offsetTop + 'px', left: top.offsetLeft + top.offsetWidth / 2 + 'px', height: h + 'px', width: Math.min(h * 4 / 3, top.offsetWidth) + 'px' });
    return cv;
  }
  function draw() {
    const cv = canvas(); if (!cv || !shown) return;
    const wd = cv.clientWidth, h = cv.clientHeight, r = Math.min(root.devicePixelRatio || 1, 3); if (!wd || !h) return;
    if (cv.width !== Math.round(wd * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(wd * r); cv.height = Math.round(h * r); }
    const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, wd, h);
    const look = mul(axis(0, LOOK.pitch), axis(1, LOOK.yaw)), dim = getComputedStyle(document.documentElement).getPropertyValue('--dim').trim();
    C.draw(ctx, shown, wd, h, { rot: matrix(tilting() ? mul(look, disp) : look), palette: [...A.stickers(), dim], anim: queue.length && prog > 0 ? { ...queue[0], t: prog < 0.5 ? 2 * prog * prog : 1 - 2 * (1 - prog) * (1 - prog) } : null });
    draws++;
  }
  // 正面を自動で決める: スクランブルは白を上、緑を手前に持って回すので、合っている手の瞬間の傾きを集め、混ぜ終えたら、いちばん多い持ち方を正面にする
  // FEW 本数の下限 / SAME 同じ持ち方とみなす角度 / 半分を超える手が同じ持ち方で、白がおおよそ上のときだけ。ボタンで決めたら、切るまで変えない
  const FEW = 8, SAME = 30, GLIDE = 900;
  let held = [], heldFor = null, byHand = false, glide = 0;
  function usual(l) {
    if (l.length < FEW) return null;
    const near = l.map(q => l.filter(p => angle(p, q) < SAME)).reduce((a, b) => b.length > a.length ? b : a); if (near.length * 2 <= l.length) return null;
    const q = unit(near.reduce((s, p) => s.map((v, i) => v + p[i] * (dot(p, near[0]) < 0 ? -1 : 1)), [0, 0, 0, 0]));
    return 1 - 2 * (q[0] * q[0] + q[2] * q[2]) > 0.6 ? q : null;   // キューブの上が、どれだけ真上を向いているか
  }
  // 回している途中の手を飛ばして、いまの形にそろえる
  function flush() { queue = []; prog = 0; shown = K.cur ? C.clone(K.cur) : null; }
  function step() {
    raf = 0; const t = now(), dt = t - prev; prev = t;
    if (!canvas()) { flush(); disp = target; return; }
    // 速く回してたまったら、古い手は飛ばして追いつく
    if (queue.length > 3) { while (queue.length > 2) C.turn(shown, queue.shift()); prog = 0; }
    if (queue.length) {
      prog += calm.matches ? 1 : dt / (TURN / queue.length);
      while (prog >= 1 && queue.length) { C.turn(shown, queue.shift()); prog = queue.length ? prog - 1 : 0; }
    }
    if (disp !== target) { disp = calm.matches ? target : slerp(disp, target, 1 - Math.exp(-dt / (t < glide ? FOLLOW * 4 : FOLLOW))); if (angle(disp, target) < NOISE) disp = target; }
    if (!queue.length && shown && K.cur && K.keyOf(shown) !== K.keyOf(K.cur)) shown = C.clone(K.cur);
    draw();
    if (queue.length || disp !== target) raf = requestAnimationFrame(step);   // 変化がなければ描き続けない
  }
  function kick() {
    if (raf) return;
    if (!canvas()) { flush(); disp = target; return; }
    prev = now(); raf = requestAnimationFrame(step);
  }

  // ---- 持ち替え ----
  // 面の手の通し番号と向き。2 層回しや中段を回すと傾きの部品 (中心) も回るので、その分は持ち替えに数えない
  const AX = { R: 0, L: 0, U: 1, D: 1, F: 2, B: 2 }, SIGN = { R: 1, L: -1, U: 1, D: -1, F: 1, B: -1 }, OPP = { R: 'L', L: 'R', U: 'D', D: 'U', F: 'B', B: 'F' };
  let track = null, rawLast = [];
  // 傾きの生の値も残す (数え方を見直したときに、前の回も数え直せるように)。0.15 秒おきに、5 度より動いたときだけ
  const RAW_GAP = 150, RAW_TURN = 5, RAW_MAX = 1500, B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const two = v => { v = Math.max(0, Math.min(4095, Math.round(v))); return B64[v >> 6] + B64[v & 63]; };
  function rawAdd(q, at) { const l = track.raw, e = l[l.length - 1]; if (l.length < RAW_MAX && (!e || at - e[0] >= RAW_GAP && angle(q, e[1]) > RAW_TURN)) l.push([at, q]); }
  // 1 つ 8 文字: 前との間 (10 ミリ秒の単位) と、向きの x・y・z (w が正になる側。-1〜1 を 0〜4094 に)
  function packRaw(l, zero) {
    let prev = 0;
    return l.map(([at, q]) => { const v = Math.max(0, Math.round((at - zero) / 10)), d = Math.min(4095, Math.max(0, v - prev)); prev += d; return two(d) + q.slice(0, 3).map(n => two((n * (q[3] < 0 ? -1 : 1) + 1) * 2047)).join(''); }).join('');
  }
  function compensate(rel) {
    const net = {}; for (const m of track.moves) net[m.m] = ((net[m.m] || 0) + m.k + 4) % 4;
    const off = c => angle(mul(rel, conj(mul(track.acc, c))), track.O), still = off(IDENT);
    let best = null, face = '', score = still - 30;
    for (const f in net) {
      if (!net[f]) continue;
      const c = axis(AX[f], 90 * (net[f] === 3 ? -1 : net[f]) * SIGN[f]), d = off(c);
      if (d < 45 && d < score) { best = c; face = f; score = d; }
    }
    if (!best) return;
    track.acc = mul(track.acc, best); track.moves = track.moves.filter(m => m.m !== face && m.m !== OPP[face]);
  }
  function commit() {
    for (const name of nameOf(mul(track.pend.q, conj(track.O)))) track.list.push([track.pend.at, name]);
    track.O = track.pend.q; track.pend = null;
  }
  // 始めの向きを基準に、24 通りのどれにいるか追う。境目でばたつかないように、60 度を超えてしばらく続いたら移る
  function sample(q, at) {
    if (!track.base) track.base = q;
    track.got = true;
    const rel = mul(conj(track.base), q);
    track.moves = track.moves.filter(m => at - m.at < LINK);
    if (track.moves.length) compensate(rel);
    const hand = mul(rel, conj(track.acc));
    const c = angle(hand, track.O) > SWITCH ? nearest(hand) : track.O;
    if (c === track.O) track.pend = null;
    else if (!track.pend || track.pend.q !== c) track.pend = { q: c, at };
    else if (at - track.pend.at >= DWELL) commit();
  }

  const ACT = {
    smView(i) { set({ view: ['net', 'live', 'none'][i] || 'live' }); A.renderModal(); },
    smTilt(i) { set({ tilt: !!i }); A.renderModal(); },
    smTiming(i) { set({ timing: !!i }); A.renderModal(); },
    smFront(_, el) { if (latest) { front = conj(latest); byHand = true; target = disp = IDENT; } el.textContent = w('fronted'); }
  };
  const seg = (act, cur, labels) => `<div class="seg">${labels.map((t, i) => `<button class="${cur === i ? 'on' : ''}" aria-pressed="${cur === i}" data-a="${act}" data-i="${i}">${t}</button>`).join('')}</div>`;

  document.addEventListener('visibilitychange', () => { if (!document.hidden && A && on()) { flush(); draw(); } });

  root.SmartView = {
    // 再生で使う: 見る向き (度) に、手の傾き q を重ねた行列。その向きの初めの値と、傾きを出すかの設定
    // EYE は回している人の目の位置 (真正面の少し上)
    LOOK, EYE: { yaw: 0, pitch: 36 }, turned: (yaw, pitch, q) => matrix(mul(mul(axis(0, pitch), axis(1, yaw)), q)),
    replayTilt(v) { if (v !== undefined) set({ replay: v }); return get().replay ?? !calm.matches; },
    init(a) { A = a; Object.assign(a.ACT, ACT); },
    on,
    attach(caps) { gyroCap = !!caps.gyroscope; flush(); },
    reset() { gyroCap = false; latest = front = null; target = disp = IDENT; shown = null; queue = []; prog = 0; track = null; held = []; heldFor = null; byHand = false; glide = 0; },
    moved(tok) {
      if (track) track.moves.push({ m: tok.m, k: tok.k, at: now() });
      if (shown) queue.push(tok); else flush();
      if (on()) kick();
    },
    // スクランブルの案内 g に沿って 1 手回した。外れた手は数えない
    scrambled(g) {
      const i = g.info; if (heldFor !== g || i && !i.done.size && i.half < 0) { held = []; heldFor = g; }
      if (!i || !latest || byHand || !i.done.size && i.half < 0) return;
      held.push(latest); if (i.done.size < g.n) return;
      const q = usual(held); held = []; if (!q) return;
      front = conj(q); target = mul(front, latest); glide = now() + GLIDE; if (tilting() && on()) kick();
    },
    synced() { flush(); if (on()) kick(); },
    gyro(e) {
      if (!e.quaternion) return;
      latest = screenQ(e.quaternion); gyroCap = true; if (!front) front = conj(latest);
      if (track) { const at = e.timestamp ?? now(); sample(latest, at); rawAdd(latest, at); }
      const t = mul(front, latest); if (angle(t, target) < NOISE) return;
      target = t; if (tilting() && on()) kick();
    },
    // 計測の前後で置き場所が替わったら、描き直す
    ping() { const v = A.R.insp || A.R.ph > 0; if (v === away) return; away = v; if (on()) { flush(); draw(); } },
    draw() { if (!queue.length) flush(); disp = target; draw(); },
    // つないでいる間は展開図も出さない
    none: () => !!K.conn && get().view === 'none' && A.canSplit(),
    timingCanvas: () => on() && get().timing ? '<canvas id="livet" aria-hidden="true"></canvas>' : '',
    // first: キューブで始めたときの最初の手
    solveStart(first) { track = { base: latest, O: IDENT, acc: IDENT, pend: null, list: [], got: false, raw: latest ? [[now(), latest]] : [], moves: first ? [{ m: first.m, k: first.k, at: now() }] : [] }; },
    // 持ち替えの一覧 [時刻, 名前]。傾きが届かなかったときは null
    solveEnd() {
      const t = track; if (!t) return null;
      if (t.pend && now() - t.pend.at >= DWELL) commit();
      track = null; rawLast = t.got ? t.raw : []; return t.got ? t.list : null;
    },
    // 直前に終わった 1 本の傾きの生の値。zero は始まりの時刻
    raw(zero) { const s = packRaw(rawLast, zero); rawLast = []; return s; },
    panel() {
      const p = get(), live = p.view === 'live';
      return `<div class="card sm-view" style="margin-top:12px"><div class="label">${w('show')}</div>${seg('smView', live ? 1 : p.view === 'none' ? 2 : 0, [w('net'), w('live'), w('none')])}${p.view === 'net' && A.S.netSz === 3 ? `<div class="small muted">${w('off')}</div>` : ''}${!live ? '' : `${gyroCap ? `<div class="label">${w('tilt')}</div>${seg('smTilt', p.tilt ? 1 : 0, [w('no'), w('yes')])}${p.tilt ? `<button class="btn soft" data-a="smFront">${w('front')}</button><div class="small muted">${w('frontNote')}</div>` : ''}` : ''}<div class="label">${w('timing')}</div>${seg('smTiming', p.timing ? 1 : 0, [w('no'), w('yes')])}`}</div>`;
    },
    state: () => ({ draws, queue: queue.length, disp, target, busy: !!raf, shown }),
    // 試験で使う
    math: { mul, conj, axis, angle, screenQ, matrix, nameOf, ALL, NAMED }
  };
})(window);
