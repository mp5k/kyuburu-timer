// 止まった場面: F2L で手が止まった所を 1 本から取り出し、その瞬間のキューブで次のペアを探す練習をする。
// 入り口は分析の画面とグラフの画面の「最新」。一覧と場面は、分析のモーダル (U.modal.stops) の中のページ。
// 短い入れ方さがしは重いので、このファイルは worker としても読む。
(root => {
  'use strict';
  if (typeof importScripts === 'function') importScripts('cube.js');
  const C = root.Cube, F6 = 'URFDLB', ROT = ['', 'y', 'y2', "y'"];
  const idc = q => q.st.map(s => s.c).sort().join('');

  // ---- 入れ方: 「上を回す → X → 上を回す → X'」の組み合わせだけで探す (手で回しやすく、クロスも崩れない) ----
  const MV = [...F6].flatMap(f => [f, f + '2', f + "'"]), UA = [[], ['U'], ['U2'], ["U'"]], COST = { R: 0, L: .3, F: .5, B: 1.5, U: 0 };
  const TRIG = []; for (const f of 'RLFB') for (const [a, b] of [['', "'"], ["'", '']]) for (const u of ['U', 'U2', "U'"]) TRIG.push([f + a, u, f + b]);
  // 同じ面の続きはまとめる
  function join(l) {
    const out = [], q = x => x[1] === '2' ? 2 : x[1] === "'" ? 3 : 1;
    for (const m of l) { const p = out[out.length - 1]; if (p && p[0] === m[0]) { const s = (q(p) + q(m)) % 4; out.pop(); if (s) out.push(m[0] + ['', '', '2', "'"][s]); } else out.push(m); }
    return out;
  }
  const score = l => l.length + l.reduce((a, m) => a + COST[m[0]], 0) * .3;
  const keyOf = q => q.p.join() + '|' + q.st.map(s => s.n.join()).join('|');
  const copy = q => ({ p: q.p.slice(), st: q.st.map(s => ({ n: s.n.slice(), c: s.c })) });
  // k 枚のステッカーの駒の、置き場所と向きの番号と、手ごとの行き先
  const tables = [];
  function table(k) {
    if (tables[k]) return tables[k];
    const seed = C.solved().find(q => q.st.length === k), list = [seed], ids = new Map([[keyOf(seed), 0]]), next = [];
    for (let i = 0; i < list.length; i++) next[i] = MV.map(m => { const q = C.apply([copy(list[i])], m)[0], key = keyOf(q); if (!ids.has(key)) { ids.set(key, list.length); list.push(q); } return ids.get(key); });
    return tables[k] = { ids, next };
  }
  // held は底を下にした持ち方。target と keep は横の 2 色の組。そろえた形にできる短い手順を返す (なければ null)
  function insert(held, target, keep) {
    const cen = {}; held.forEach(q => { if (q.st.length === 1) cen[q.st[0].c] = q.st[0].n; });
    const home = q => ({ p: q.st.reduce((s, v) => s.map((x, i) => x + cen[v.c][i]), [0, 0, 0]), st: q.st.map(v => ({ n: cen[v.c], c: v.c })) });
    const bottom = +Object.keys(cen).find(c => cen[c].join() === '0,-1,0'), cs = [], gs = [], tb = [];
    for (const pair of [target, ...keep]) for (const id of [[...pair, bottom], pair]) {
      const q = held.find(x => idc(x) === id.slice().sort().join('')), T = table(id.length), h = home(q);
      // 3 枚の駒は、表を作った駒と回る向きが合う並べ方で引く
      const o = (id.length === 2 ? [[0, 1]] : [[0, 1, 2], [0, 2, 1]]).find(o => T.ids.has(keyOf({ p: q.p, st: o.map(i => q.st[i]) })));
      const num = x => T.ids.get(keyOf({ p: x.p, st: o.map(i => x.st[i]) }));
      cs.push(num(q)); gs.push(num(h)); tb.push(T.next);
    }
    const step = (s, l) => { let r = s; for (const m of l) { const k = MV.indexOf(m); r = r.map((c, i) => tb[i][c][k]); } return r; };
    let best = null, layer = new Map([[cs.join(), []]]);
    for (let depth = 0; depth < 4; depth++) {
      const nx = new Map();
      for (const [k, path] of layer) {
        const s0 = k.split(',').map(Number);
        for (const u of UA) {
          const s1 = step(s0, u);
          for (const tr of TRIG) {
            const s = step(s1, tr), l = join([...path, ...u, ...tr]), key = s.join();
            if (best && l.length >= best.length + 2) continue;
            if (s.every((c, i) => c === gs[i]) && (!best || score(l) < score(best))) best = l;
            const o = nx.get(key); if (!o || score(l) < score(o)) nx.set(key, l);
          }
        }
      }
      if (best && depth >= 1) break;
      layer = nx; if (layer.size > 60000) break;
    }
    return best;
  }
  // tries は持ち方の候補 [{ y, held, turn }]。turn は、そこへ持ち替える 90 度の数。{ alg, y } を返す (なければ null)
  const REGRIP = 1.5;
  function pickBest(tries, target, keep) {
    let best = null;
    for (const t of tries) { const alg = insert(t.held, target, keep), s = alg && score(alg) + REGRIP * t.turn; if (alg && (!best || s < best.s)) best = { alg, y: t.y, s }; }
    return best && { alg: best.alg, y: best.y };
  }
  if (typeof importScripts === 'function') {
    onmessage = e => { const { id, tries, target, keep } = e.data; let got = null; try { got = pickBest(tries, target, keep); } catch (x) { /* 見つからない扱いにする */ } postMessage({ id, got }); };
    return;
  }

  // ---- 停止を取り出す ----
  const spin = (v, n) => { const c = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]], d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; return [c[0] + n[0] * d, c[1] + n[1] * d, c[2] + n[2] * d]; };
  // 2 つの駒の形。上の面を回すだけの違いは同じ形とする
  function shape(cube, ids, up) {
    let qs = cube.filter(q => q.st.length > 1 && ids.includes(idc(q))).map(q => ({ top: q.p[0] * up[0] + q.p[1] * up[1] + q.p[2] * up[2] === 1, p: q.p, st: q.st.map(v => [v.c, v.n]) })), min = null;
    for (let k = 0; k < 4; k++) {
      const key = qs.map(q => `${q.p}:${q.st.join()}`).join(';'); if (min === null || key < min) min = key;
      qs = qs.map(q => q.top ? { top: true, p: spin(q.p, up), st: q.st.map(([c, n]) => [c, spin(n, up)]) } : q);
    }
    return min;
  }
  const sides = p => p.colors.slice().sort();
  const idsOf = (c, b) => [c.join(''), [b, ...c].sort().join('')];
  let memo = null;
  // 1 本の停止。出せない記録は null。同じ 1 本は控えを返す
  function look(rec, a, list) {
    const key = `${rec.k}|${rec.s}|${rec.m}|${rec.x || 0}`;
    if (memo && memo.key === key) return memo.info;
    memo = { key, info: null };
    if (rec.x || !/^333(oh)?\|/.test(rec.k)) return null;
    const K = root.Smart.core; if (!a) a = K.analyze(rec); if (!list) list = root.SmartCoach.math.analyzed(rec).list;
    const b = a.res.b, [cross, f2l] = a.res.at; if (!isFinite(f2l)) return null;
    const t = rec.t, up = K.NORMALS[(b + 3) % 6], st = C.make(rec.s), start = C.clone(st), S = [];
    for (let i = 0; i <= f2l; i++) { if (i) C.turn(st, a.toks[i - 1]); if (i >= cross) S[i] = C.clone(st); }
    const stops = [];
    let from = cross;
    list.forEach((p, n) => {
      const ids = idsOf(sides(p), b), seen = [], at = i => seen[i] || (seen[i] = shape(S[i], ids, up));
      for (let i = Math.max(1, from); i < p.to; i++) {
        const gap = t[i] - t[i - 1]; if (gap <= K.PAUSE) continue;
        // ペアの始まりから駒の形が変わっていなければ、まだ探していた
        let j = i; while (j > from && at(j - 1) === at(i)) j--;
        stops.push({ i, n, at: t[i - 1], gap, find: j <= from });
      }
      from = p.to;
    });
    if (!stops.length) return null;
    const sum = find => stops.filter(s => s.find === find).reduce((v, s) => v + s.gap, 0);
    return memo.info = { key, rec, b, list, toks: a.toks, start, S, stops, f: sum(true), build: sum(false), t0: cross ? t[cross - 1] : 0, t1: t[f2l - 1], scenes: null };
  }
  // 停止を場面にする道具。手順の持ち方と、自分の続きの手もここで作る
  function maker(v) {
    const tilt = root.Smart.core.TILT[v.b], tilted = y => C.apply(C.apply(C.clone(v.start), tilt), ROT[y]), centers = y => tilted(y).filter(q => q.st.length === 1);
    // 横の 2 色の口が右手前に来る持ち方
    const frame = c => [0, 1, 2, 3].find(y => { const l = centers(y); return c.every(k => { const n = l.find(q => q.st[0].c === k).st[0].n; return n[0] === 1 || n[2] === 1; }); });
    // 傾きから読んだ、本当の持ち方 (読めなければ、口が右手前に来る持ち方とみなす)
    const hold = root.SmartHold ? root.SmartHold.read(v.rec) : null, t = v.rec.t;
    const named = [0, 1, 2, 3].map(y => { const name = {}; centers(y).forEach(q => { const n = q.st[0].n; name[F6[q.st[0].c]] = F6[root.Smart.core.NORMALS.findIndex(m => m.join() === n.join())]; }); return name; });
    const say = (k, y) => named[y][k.m] + (k.k === 2 ? '2' : k.k === -1 ? "'" : '');
    return s => {
      const target = v.list[s.n], y = frame(sides(target)), y0 = hold ? hold.y(s.at) : s.find ? (s.n ? frame(sides(v.list[s.n - 1])) : 0) : y;
      // 自分の続き。持ち替えたら、そこに y を書く
      let now = y0; const own = [];
      v.toks.slice(s.i, target.to).forEach((k, i) => { if (hold) { const to = hold.y(t[s.i + i] - 100); if (to !== now) own.push(ROT[(to - now + 4) % 4]); now = to; } else now = y; own.push(say(k, now)); });
      return { ...s, n: s.n + 1, y0, hold: !!hold, keep: v.list.slice(0, s.n).map(sides), own: join(own),
        pairs: v.list.slice(s.n).map(p => ({ c: sides(p), y: p === target ? y : frame(sides(p)), mine: p === target })) };
    };
  }
  // 長い順に最大 3 つの場面を、時間の順に並べる
  function scenesOf(v) {
    return v.scenes || (v.scenes = v.stops.slice().sort((x, y) => y.gap - x.gap).slice(0, 3).sort((x, y) => x.at - y.at).map(maker(v)));
  }
  // 止まった瞬間のキューブ。y は持ち方 (底の面を下にして、横にどれだけ回したか)
  const held = (v, s, y) => C.apply(C.apply(C.clone(v.S[s.i]), root.Smart.core.TILT[v.b]), ROT[y]);

  // ---- 入れ方を裏で計算する ----
  const algs = new Map();
  let worker = null, queue = [], busy = null, dead = false, seq = 0;
  const algKey = (v, s, p) => `${v.key}|${s.i}|${p.c.join('')}`;
  // undefined はまだ計算中。worker が使えないときは、入れ方だけ出さない (null)
  const algOf = (v, s, p) => algs.has(algKey(v, s, p)) ? algs.get(algKey(v, s, p)) : dead ? null : undefined;
  // 探す持ち方: 読めていれば、いまの持ち方と、口が右手前・左手前に来る持ち方。読めなければ、右手前だけ
  const triesOf = (v, s, p) => [...new Set(s.hold ? [s.y0, p.y, (p.y + 3) % 4] : [p.y])].map(y => ({ y, held: held(v, s, y), turn: s.hold ? Math.min((y - s.y0 + 4) % 4, (s.y0 - y + 4) % 4) : 0 }));
  // 見せる手順。いまの持ち方から持ち替えるなら、頭に y を付ける
  const wayOf = (s, got) => got && { ...got, n: got.alg.length, alg: s.hold && got.y !== s.y0 ? [ROT[(got.y - s.y0 + 4) % 4], ...got.alg] : got.alg };
  const count = l => l.filter(m => m[0] !== 'y').length;
  function want(v, s, pairs, first) {
    const jobs = pairs.map(p => ({ key: algKey(v, s, p), msg: { id: ++seq, tries: triesOf(v, s, p), target: p.c, keep: s.keep } })).filter(j => !algs.has(j.key) && (!busy || busy.key !== j.key));
    const rest = queue.filter(q => !jobs.some(j => j.key === q.key));
    queue = first ? [...jobs, ...rest] : [...rest, ...jobs];
    pump();
  }
  function halt() { if (worker) worker.terminate(); worker = null; busy = null; queue = []; }
  function broke() { dead = true; halt(); if (live && live.refresh) live.refresh(); }
  function pump() {
    if (busy || !queue.length || dead) return;
    try { if (!worker) { worker = new Worker('smartstops.js'); worker.onmessage = hear; worker.onerror = broke; } } catch (e) { return broke(); }
    busy = queue.shift(); worker.postMessage(busy.msg);
  }
  function hear(e) {
    if (!busy || e.data.id !== busy.msg.id) return;
    algs.set(busy.key, e.data.got); busy = null; pump();
    if (live && live.refresh) live.refresh();
  }

  // ---- 言葉 ----
  const W = {
    ja: { colors: ['白', '赤', '緑', '黄', '橙', '青'], both: (x, y) => `${x}と${y}`, back: '戻る',
      find: '探していた', build: '組む途中', turning: '回していた',
      ring: 'F2L を 1 周で表した輪。色の所が止まった時間', total: 'F2L で止まった秒数', one: s => `輪の 1 周が F2L の ${s} 秒。色の所で止まりました`,
      scene: (k, n, s) => `場面 ${k}、${n} ペア目、${s} 秒`, pair: n => `${n} ペア目`,
      ask: '次に入れるペアは？', cube: '止まった瞬間のキューブ', how: c => `${c}の入った角と、組になる辺を見つけて、両方押す`, start: 'はじめる', swipe: 'なぞると回る', took: s => `輪の 1 周が、本番で止まった ${s} 秒`, give: '答えを見る',
      center: '真ん中は動きません。角か辺を押してください', last: c => `${c}色の入った駒は、まだ使いません`, placed: 'その駒は、もう入っています', partner: corner => `組になる${corner ? '辺' : '角'}は？`, wrong: '色が合いません。もう一度',
      real: name => `本番は、${name}`, faster: d => `本番より <span class="stp-ok">${d}</span> 秒はやい`, found: '見つけました', times: (now, then) => `いま ${now} ・ 本番 ${then}`,
      less: (name, n) => `${name}なら、<em>${n}</em>手で入った`, lessSub: n => `本番のペアは、短い入れ方でも ${n} 手`, mine: ' ・ 本番', others: n => `ほかの ${n} ペアも見る`, next: '次の場面', toList: '場面の一覧へ', moves: '手',
      stopped: s => `組む途中で <span class="stp-b">${s}</span> 秒`, from: n => `ここから<em>${n}</em>手で入った`, was: n => `本番は ${n} 手`, short: '手順は十分短い', shortSub: '迷わず続けられれば、止まった分が縮みます', own: '自分の続き', best: '短い入れ方', computing: '計算中…' },
    en: { colors: ['white', 'red', 'green', 'yellow', 'orange', 'blue'], both: (x, y) => `${x}–${y}`, back: 'Back',
      find: 'Searching', build: 'Mid-pair', turning: 'Turning',
      ring: 'F2L as one turn of the ring. The colored parts are stops', total: 'seconds stopped in F2L', one: s => `One turn of the ring is your ${s} s F2L. Color marks the stops`,
      scene: (k, n, s) => `Stop ${k}, pair ${n}, ${s} s`, pair: n => `Pair ${n}`,
      ask: 'Which pair is next?', cube: 'The cube at the moment you stopped', how: c => `Find the ${c} corner and its edge, tap both`, start: 'Start', swipe: 'Swipe to rotate', took: s => `One turn of the ring is the ${s} s you stopped`, give: 'Show answer',
      center: 'Centers do not move. Tap a corner or an edge', last: c => `Pieces with ${c} are not needed yet`, placed: 'That piece is already in', partner: corner => `And its ${corner ? 'edge' : 'corner'}?`, wrong: 'Colors do not match. Try again',
      real: name => `You did ${name}`, faster: d => `<span class="stp-ok">${d}</span> s faster than your solve`, found: 'Found it', times: (now, then) => `Now ${now} ・ solve ${then}`,
      less: (name, n) => `${name} goes in with <em>${n}</em> moves`, lessSub: n => `Your pair takes ${n} even the short way`, mine: ' ・ yours', others: n => n === 1 ? 'See the other pair' : `See ${n} other pairs`, next: 'Next stop', toList: 'Back to the list', moves: 'moves',
      stopped: s => `Stopped <span class="stp-b">${s}</span> s mid-pair`, from: n => `<em>${n}</em> moves would finish it from here`, was: n => `You took ${n}`, short: 'Your moves are short enough', shortSub: 'Keep going without a pause and the stop is gone', own: 'What you did', best: 'Short way', computing: 'Working…' }
  };
  let A = null;
  const w = k => W[A.lang()][k];
  const sec = (ms, d = 2) => (ms / 1000).toFixed(d);
  const pairName = c => w('both')(w('colors')[c[0]], w('colors')[c[1]]);

  // ---- 入り口 ----
  // act は押したときの操作。分析の画面とグラフの画面で違う
  // 分析のカードに置く、止まった瞬間のキューブ。s は停止 ({ i: 次の手の番号, n: 何ペア目, at, gap, find })
  function thumb(cv, rec, a, list, s) { const v = look(rec, a, list); if (v) paint(cv, held(v, s, maker(v)(s).y0), VIEW, null, null, .98); }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ZOOM = .73, VIEW = { yaw: -32, pitch: 30 };
  let paper = null, solid = false;
  // lit に当てはまらない駒は、同じ色を暗くしたもの (7 番から先) で塗る。blank は全部の面を無地の灰色にする。
  // mark は { ids, tone, k }: その駒の見えているステッカーを縁取る。tone は間違えたときの色、k は縁が締まる動きの進み (0〜1)
  function paint(cv, cube, view, lit, anim, zoom = ZOOM, mark = null, blank = false) {
    const wd = cv.clientWidth, h = cv.clientHeight, r = Math.min(3, devicePixelRatio || 1); if (!wd) return;
    if (cv.width !== Math.round(wd * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(wd * r); cv.height = Math.round(h * r); }
    const x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, wd, h);
    const col = A.stickers(), pal = [...col, '#6b6b74', ...col.map(c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .22 + 26).toString(16).padStart(2, '0')).join(''))];
    const W2 = wd * zoom, H2 = h * zoom, recolor = (q, f) => ({ p: q.p, st: q.st.map(s => ({ n: s.n, c: f(s.c) })) });
    const show = blank ? cube.map(q => recolor(q, () => 6)) : lit ? cube.map(q => lit(q) ? q : recolor(q, c => c + 7)) : cube;
    // 立体の写し先はキャンバスの大きさぶんなので、外側を切るために別の紙へ描いてから写す
    const t = paper || (paper = document.createElement('canvas')); t.width = Math.round(W2 * r); t.height = Math.round(H2 * r);
    const y = t.getContext('2d'); y.setTransform(r, 0, 0, r, 0, 0);
    const [axis, layers, dir] = anim ? { U: [1, [1], -1], D: [1, [-1], 1], R: [0, [1], -1], L: [0, [-1], 1], F: [2, [1], -1], B: [2, [-1], 1] }[anim.m] : [];
    solid = !!root.Look.cube(y, show, W2, H2, view, pal, anim && { axis, layers, a: dir * anim.k * anim.t * Math.PI / 2 });
    if (!solid) C.draw(y, show, W2, H2, { ...view, palette: pal, flat: true, anim });
    x.drawImage(t, (wd - W2) / 2, (h - H2) / 2, W2, H2);
    if (mark) outline(x, cv, cube, view, zoom, mark);
  }
  // 縁取りは、ステッカーの外周に重なる角丸の四角 (駒の外には出ない)。細い線 1 本の下にごく細い影を敷いて、どの色の上でも見えるようにする。
  // ふだんは白い線に暗い影、間違えたときは tone の線に明るい影 (赤いステッカーの上でも分かる)
  const rounded = (a, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([i, j], n) => Array.from({ length: 7 }, (_, k) => {
    const d = (n + k / 6) * Math.PI / 2; return [i * (a - r) + r * Math.cos(d), j * (a - r) + r * Math.sin(d)];
  }));
  function outline(x, cv, cube, view, zoom, mark) {
    const face = faces(cv, view, zoom), k = 1 - (1 - mark.k) ** 2, ring = rounded(.445 + .02 * (1 - k), .18), l = [];
    for (const q of cube) if (mark.ids.includes(idc(q))) for (const s of q.st) {
      const at = face(q, s); if (at) l.push(ring.map(([i, j]) => at(i, j, .04)));
    }
    x.lineJoin = 'round'; x.globalAlpha = .3 + .7 * k;
    for (const [color, width] of mark.tone ? [['rgba(255,255,255,.8)', 3.4], [A.css(mark.tone), 2.2]] : [['rgba(0,0,0,.7)', 3.4], ['#fff', 2]]) {
      x.strokeStyle = color; x.lineWidth = width;
      for (const P of l) { x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.stroke(); }
    }
    x.globalAlpha = 1;
  }
  // 駒の面の上の点を画面の座標 (と奥行き) にする関数を返す (paint の描き方と同じ)。向こうを向いた面は null。
  // i, j は面の中心からの位置 (端が ±.5)、up は面から浮かせる量
  function faces(cv, view, zoom = ZOOM) {
    const wd = cv.clientWidth, h = cv.clientHeight, size = Math.min(wd, h) * zoom / 5.1, a = view.yaw * Math.PI / 180, b = view.pitch * Math.PI / 180, D = 11.95;
    const turn = p => { const x = p[0] * Math.cos(a) + p[2] * Math.sin(a), z = -p[0] * Math.sin(a) + p[2] * Math.cos(a); return [x, p[1] * Math.cos(b) - z * Math.sin(b), p[1] * Math.sin(b) + z * Math.cos(b)]; };
    const flat = p => { const q = turn(p), k = solid ? D / (D - q[2]) : 1 + q[2] * .045; return [wd / 2 + q[0] * size * k, h / 2 - q[1] * size * k, q[2]]; };
    return (q, s) => {
      if (turn(s.n)[2] < .05) return null;
      const u = s.n[0] ? [0, 1, 0] : [1, 0, 0], e = s.n[2] ? [0, 1, 0] : [0, 0, 1];
      return (i, j, up = 0) => flat(q.p.map((c, k) => c + s.n[k] * (.5 + up) + u[k] * i + e[k] * j));
    };
  }
  // 画面の (px, py) にある、手前の駒
  function hit(cv, cube, view, px, py) {
    const face = faces(cv, view); let best = null;
    for (const q of cube) for (const s of q.st) {
      const at = face(q, s); if (!at) continue;
      const P = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([i, j]) => at(i, j));
      let on = false; for (let i = 0, j = 3; i < 4; j = i++) if ((P[i][1] > py) !== (P[j][1] > py) && px < (P[j][0] - P[i][0]) * (py - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) on = !on;
      if (on && (!best || P[0][2] > best.z)) best = { q, z: P[0][2] };
    }
    return best && best.q;
  }
  // 触って回せるキューブ。run で手順を回して見せる
  function stage(cv, cube, onTap) {
    const view = { ...VIEW }; let lit = null, marked = null, blank = false, anim = null, raf = 0, job = 0, from = null;
    const draw = () => {
      const k = marked && !calm.matches ? Math.min(1, (performance.now() - marked.t0) / 200) : 1;
      paint(cv, cube, view, lit, anim, ZOOM, marked && { ...marked, k }, blank); if (k < 1) soon();
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
    cv.onpointerdown = e => { from = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, far: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* つかめなくても回せる */ } };
    cv.onpointermove = e => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.hypot(dx, dy) > 8) from.far = true; if (from.far) { view.yaw = from.yaw + dx * .6; view.pitch = Math.max(-60, Math.min(70, from.pitch + dy * .6)); soon(); } };
    cv.onpointerup = e => { const f = from; from = null; if (!f || f.far || !onTap) return; const b = cv.getBoundingClientRect(); onTap(hit(cv, cube, view, e.clientX - b.left, e.clientY - b.top)); };   // 駒のない所を押したときは null
    cv.onpointercancel = () => { from = null; };
    const ro = new ResizeObserver(draw); ro.observe(cv);
    const tween = (ms, f) => new Promise(ok => { const id = job, t0 = performance.now(), len = calm.matches ? 1 : ms; const go = () => { if (id !== job || !cv.isConnected) return ok(false); const t = Math.min(1, (performance.now() - t0) / len); f(t); draw(); if (t < 1) requestAnimationFrame(go); else ok(true); }; go(); });
    const wait = ms => new Promise(ok => { const id = job; setTimeout(() => ok(id === job && cv.isConnected), ms); });
    const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    return {
      light(f) { lit = f; soon(); }, mark(ids, tone) { marked = ids.length ? { ids: [...ids], tone, t0: performance.now() } : null; soon(); }, blank(v) { blank = v; soon(); }, set(c) { job++; cube = c; anim = null; draw(); },
      home() { job++; const a = view.yaw, b = view.pitch, to = VIEW.yaw + Math.round((a - VIEW.yaw) / 360) * 360; return tween(260, t => { view.yaw = a + (to - a) * ease(t); view.pitch = b + (VIEW.pitch - b) * ease(t); }); },
      // 持ち方を変える: 見る向きを回してから、同じ見た目のまま持ち直した形に入れ替える
      async hold(d, next) { job++; const a = view.yaw, turn = [0, -90, 180, 90][d]; if (!await tween(d ? 420 : 1, t => { view.yaw = a + (VIEW.yaw + turn - a) * ease(t); view.pitch += (VIEW.pitch - view.pitch) * ease(t); })) return false; Object.assign(view, VIEW); cube = next; draw(); return true; },
      async run(start, alg, tick) {
        job++; cube = C.clone(start); anim = null; tick(-1); draw(); if (!await wait(450)) return false;
        for (const [i, k] of C.parse(alg.join(' ')).entries()) {
          tick(i);
          // 持ち替え: 見る向きを回してから、同じ見た目のまま持ち直した形に入れ替える
          if (k.m === 'y') { const a = view.yaw, to = [0, -90, 180, 90][(k.k + 4) % 4]; if (!await tween(420, t => { view.yaw = a + to * ease(t); })) return false; view.yaw = a; C.turn(cube, k); draw(); if (!await wait(130)) return false; continue; }
          if (!await tween(k.k === 2 ? 420 : 300, t => { anim = { m: k.m, k: k.k, t: ease(t) }; })) return false; anim = null; C.turn(cube, k); draw(); if (!await wait(130)) return false;
        }
        tick(99); return true;
      },
      end() { job++; cancelAnimationFrame(raf); ro.disconnect(); }
    };
  }

  // ---- 輪: 計測の画面と同じ、細い目盛り。止まった時間や手順の進みを 1 周で見せる ----
  const TICKS = 120;
  const ringSvg = (cls = () => '', extra = '', draw = '') => `<svg viewBox="0 0 372 372" aria-hidden="true"><g class="${draw}">${Array.from({ length: TICKS }, (_, i) => { const a = i / TICKS * 2 * Math.PI, x = Math.sin(a), y = -Math.cos(a), c = cls(i), r = c ? 156 : 159; return `<line style="--i:${i}" class="${c}" x1="${(186 + x * r).toFixed(1)}" y1="${(186 + y * r).toFixed(1)}" x2="${(186 + x * 169).toFixed(1)}" y2="${(186 + y * 169).toFixed(1)}"/>`; }).join('')}</g><circle class="stp-wave" cx="186" cy="186" r="164"/>${extra}</svg>`;
  function gauge(el) {
    const l = [...el.querySelectorAll('line')], wave = el.querySelector('.stp-wave'); let was = '';
    return {
      // q: 何周したか (1 を超えたら、超えた分を over の色で上から重ねる)
      fill(q, color, over) { const n = Math.floor(Math.min(q, 1) * TICKS), m = over ? Math.floor(Math.min(1, Math.max(0, q - 1)) * TICKS) : 0, k = `${n}|${m}${color}`; if (k === was) return; was = k; l.forEach((e, i) => { e.style.stroke = i < m ? `var(--${over})` : i < n ? `var(--${color})` : ''; }); },
      wave(color) { wave.style.stroke = `var(--${color})`; wave.classList.remove('go'); wave.getBoundingClientRect(); wave.classList.add('go'); }
    };
  }

  // ---- 画面 ----
  // cur: いまのページの材料。live: 描いたあとの動き (end で止める、refresh で計算の結果を書き直す)
  let cur = null, live = null;
  const modal = () => A.U.modal && A.U.modal.type === 'review' && A.U.modal.stops ? A.U.modal : null;
  const $ = s => document.querySelector('#modal ' + s);
  function leave() { if (live) live.end(); live = null; }
  // いま送れる場面の並び。分析の画面から 3 つに入らない停止を開いたときは (one は、次の手の番号)、その 1 つだけ
  const listOf = v => { const one = modal().stops.one; return one == null ? scenesOf(v) : [maker(v)(v.stops.find(s => s.i === one))]; };
  const sceneAt = () => { const i = modal().stops.i; return i === null ? null : listOf(cur)[i]; };

  // 分析のモーダルの中身。出せなければ空 (分析の画面に戻る)
  function page(rec) {
    leave(); cur = look(rec); if (!cur) return '';
    const s = sceneAt(); queueMicrotask(mount);
    return `<div class="stp">${!s ? listHtml() : s.find ? quizHtml(s) : compareHtml()}</div>`;
  }
  const title = (rec, x) => { const v = modal() && rec && look(rec), i = v && modal().stops.i; return !v ? '' : i === null ? A.show(x) : w('pair')(listOf(v)[i].n); };
  // 上の帯の左右: ‹ と、何番目の場面か
  function side(rec) {
    const v = modal() && rec && look(rec); if (!v) return null;
    const i = modal().stops.i;
    return [`<button class="stp-back" data-a="stBack" aria-label="${w('back')}">‹</button>${i === null ? '' : '<i class="stp-gap"></i>'}`, i === null ? '' : `<span class="stp-count">${modal().stops.one == null ? `${i + 1} / ${scenesOf(v).length}` : ''}</span>`];
  }

  function listHtml() {
    const all = cur.t1 - cur.t0, scenes = scenesOf(cur);
    let was = -1;
    // 続けて止まった所の番号が重ならないように、少し離す
    const nums = scenes.map((s, i) => { const a = was = Math.max((s.at + s.gap / 2 - cur.t0) / all * 2 * Math.PI, was < 0 ? 0 : was + .16); return `<text x="${(186 + Math.sin(a) * 141).toFixed(1)}" y="${(186 - Math.cos(a) * 141).toFixed(1)}">${i + 1}</text>`; }).join('');
    const color = i => { const t = cur.t0 + (i + .5) / TICKS * all, s = cur.stops.find(s => t >= s.at && t < s.at + s.gap); return s ? (s.find ? 'f' : 'b') : ''; };
    return `<div class="stp-ring" role="img" aria-label="${w('ring')}">${ringSvg(color, nums, 'stp-draw')}<div class="stp-mid"><b>${sec(cur.f + cur.build, 1)}</b><span>${w('total')}</span></div></div>
      <div class="stp-split"><span class="stp-f">${w('find')}<b>${sec(cur.f, 1)}</b></span><span class="stp-b">${w('build')}<b>${sec(cur.build, 1)}</b></span></div>
      <div class="stp-note stp-one">${w('one')(sec(all, 1))}</div>
      <div class="stp-scenes" style="--n:${scenes.length}">${scenes.map((s, i) => `<button class="stp-scene stp-in" style="animation-delay:${250 + i * 70}ms" data-a="stScene" data-i="${i}" aria-label="${w('scene')(i + 1, s.n, sec(s.gap))}"><i>${i + 1}</i><canvas aria-hidden="true"></canvas><b class="${s.find ? 'stp-f' : 'stp-b'}">${sec(s.gap)}</b><span>${w('pair')(s.n)}</span></button>`).join('')}</div>`;
  }
  const board = () => `<div class="stp-ring stp-board">${ringSvg()}<canvas role="img" aria-label="${w('cube')}"></canvas></div>`;
  const nextBtn = () => `<button class="stp-next" data-a="stNext">${modal().stops.i >= listOf(cur).length - 1 ? w('toList') : w('next')}</button>`;
  const way = (i, head, alg) => `<button class="stp-way" data-a="stWay" data-i="${i}" aria-pressed="false"><span class="stp-h">${head}</span><span class="stp-n">${count(alg)}<small>${w('moves')}</small></span><span class="stp-alg">${alg.map(m => `<span>${m}</span>`).join('')}</span></button>`;
  const big = (main, sub) => `<div class="stp-find">${main}<small>${sub}</small></div>`;
  const computing = () => `<div class="stp-note stp-wait" role="status">${w('computing')}</div>`;
  const guide = () => `${w('how')(w('colors')[cur.b])}<small>${w('swipe')}</small>`;
  // 「はじめる」を押すまでは、時計と「答えを見る」を隠して、同じ場所にボタンを置く (下の位置が動かない)
  const quizHtml = s => `<div class="stp-ask" role="status">${w('ask')}</div>${board()}<div class="stp-note stp-hint stp-guide" role="status">${guide()}</div>
    <div class="stp-more stp-ready"><div class="stp-time"><b>0.0</b><span>${w('took')(sec(s.gap))}</span></div><button class="stp-link" data-a="stGive">${w('give')}</button><button class="stp-go" data-a="stStart">${w('start')}</button></div>`;
  const compareHtml = () => `<div class="stp-ask">${w('stopped')(sec(sceneAt().gap))}</div>${board()}<div class="stp-note stp-hint">${w('swipe')}</div>
    <div class="stp-in"><div class="stp-result"></div>${nextBtn()}</div>`;

  // 手順を回して見せる。輪は手順の進み
  async function play(st, g, el, start, alg) {
    const marks = (x, n) => x.querySelectorAll('.stp-alg span').forEach((e, i) => { e.className = i === n ? 'on' : i < n ? 'past' : ''; });
    document.querySelectorAll('#modal .stp-way').forEach(x => { x.setAttribute('aria-pressed', x === el); marks(x, -1); }); g.fill(0, 'accent');
    if (await st.run(start, alg, n => { if (n > 90) return; marks(el, n); g.fill((n + 1) / alg.length, 'accent'); })) { g.wave('accent'); marks(el, -1); }
  }
  // 下の手順を押したとき、キューブが上に隠れていたら見える所へ
  function toRing() {
    const el = $('.stp-board'), top = document.querySelector('#modal .mtop').getBoundingClientRect().bottom;
    if (el.getBoundingClientRect().top < top) el.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  }

  function mount() {
    const el = $('.stp'); if (!el || !modal() || el.dataset.on) return;
    el.dataset.on = '1'; leave();
    const s = sceneAt();
    live = !s ? mountList(el) : s.find ? mountQuiz(el, s) : mountCompare(el, s);
  }
  // 場面の入れ方のうち、必要なもの (組む途中は、本番のペアだけ)
  const needs = s => s.find ? s.pairs : s.pairs.filter(p => p.mine);
  function mountList(el) {
    const v = cur, scenes = scenesOf(v), cvs = [...el.querySelectorAll('.stp-scene canvas')];
    const draw = () => cvs.forEach((cv, i) => paint(cv, held(v, scenes[i], scenes[i].y0), VIEW, null, null, .98));
    const ro = new ResizeObserver(draw); ro.observe(el.querySelector('.stp-scenes'));
    for (const s of scenes) want(v, s, needs(s));
    return { end: () => ro.disconnect() };
  }

  // 探していた場面: 次のペアの 2 つの駒を押して当てる。輪の 1 周が、本番で止まった時間。
  // 「はじめる」(かキューブ) を押すまでは、キューブは灰色で、時計も動かない
  function mountQuiz(el, s) {
    const v = cur, q = x => el.querySelector(x), g = gauge(q('.stp-ring')), top = (v.b + 3) % 6;
    let t0 = null, first = null, picked = [], over = false, raf = 0, timer = 0, got = null, y = s.y0, shown = false;
    const st = stage(q('canvas'), held(v, s, s.y0), tap);
    st.blank(true);
    const show = ms => { g.fill(ms / s.gap, 'fg', 'orange'); q('.stp-time b').textContent = sec(ms, first === null ? 1 : 2); };
    // 1 つ目を選んでいる間は、時計の表示を止める。間違えたり取り消したりしたら、その間も進んでいたことにして、また動かす
    const beat = () => { cancelAnimationFrame(raf); if (first !== null || over || !el.isConnected) return; show(performance.now() - t0); raf = requestAnimationFrame(beat); };
    const ids = p => idsOf(p.c, v.b), litOf = l => c => c.st.length === 1 || l.includes(idc(c));
    want(v, s, s.pairs, true);
    function start() {
      if (t0 !== null || over) return; t0 = performance.now();
      st.blank(false); q('.stp-go').remove(); q('.stp-more').classList.remove('stp-ready'); beat();
    }
    function tap(c) {
      if (over) return; if (t0 === null) return start(); if (!c) return;
      const id = idc(c), hint = q('.stp-hint');
      if (c.st.length === 1) { hint.textContent = w('center'); return; }
      if (!s.pairs.some(p => ids(p).includes(id))) { hint.textContent = c.st.some(x => x.c === top) ? w('last')(w('colors')[top]) : w('placed'); return; }
      clearTimeout(timer);
      // 同じ駒は取り消し。同じ種類 (角どうし・辺どうし) は選び直し
      if (picked.includes(id)) picked = [];
      else { if (picked.length && picked[0].length === id.length) picked = []; picked.push(id); }
      if (picked.length === 0) { first = null; beat(); }
      else if (picked.length === 1) { first = performance.now() - t0; cancelAnimationFrame(raf); show(first); }
      st.mark(picked);
      if (picked.length < 2) { if (picked.length) hint.textContent = w('partner')(id.length === 3); else hint.innerHTML = guide(); return; }
      const p = s.pairs.find(p => ids(p).every(k => picked.includes(k)));
      if (p) return finish(p);
      hint.textContent = w('wrong'); st.mark(picked, '--red'); picked = []; first = null; beat(); timer = setTimeout(() => { if (!over && !picked.length) st.mark([]); }, 500);
    }
    function finish(p) {
      over = true; cancelAnimationFrame(raf); clearTimeout(timer); got = p || s.pairs.find(x => x.mine);
      const d = p ? s.gap - first : 0;
      st.mark([]);
      q('.stp-ask').innerHTML = !p ? w('real')(pairName(got.c)) : d > 0 ? w('faster')(sec(d)) : w('found');
      if (p) { if (d > 0) g.fill(1, 'green'); g.wave(d > 0 ? 'green' : 'fg'); } else g.fill(0, 'fg');
      const hint = q('.stp-hint'); hint.classList.remove('stp-guide'); hint.textContent = p ? w('times')(sec(first), sec(s.gap)) : w('swipe');
      q('.stp-more').innerHTML = `<div class="stp-in"><div class="stp-result"></div>${nextBtn()}</div>`;
      st.light(litOf(ids(got))); result();
    }
    // 入れ方の一覧。全部の計算がそろってから、一度に出す
    function result() {
      if (!over || shown) return;
      const all = s.pairs.map(p => { const got = algOf(v, s, p); return { p, alg: got === undefined ? undefined : got ? wayOf(s, got).alg : null }; }), box = q('.stp-result');
      if (all.some(x => x.alg === undefined)) { box.innerHTML = computing(); return; }
      shown = true;
      const found = all.filter(x => x.alg).sort((a, b) => count(a.alg) - count(b.alg) || a.alg.length - b.alg.length || b.p.mine - a.p.mine), short = found[0], mine = found.find(x => x.p.mine);
      const less = !!mine && short !== mine && count(mine.alg) - count(short.alg) >= 2;
      const main = [...new Set([less ? short : null, found.find(x => x.p === got), mine].filter(Boolean))].sort((a, b) => count(a.alg) - count(b.alg)), rest = found.filter(x => !main.includes(x));
      const row = x => way(s.pairs.indexOf(x.p), `${x.p.c.map(k => `<i class="stp-sw" style="background:${A.stickers()[k]}"></i>`).join('')}<span>${pairName(x.p.c)}${x.p.mine ? w('mine') : ''}</span>`, x.alg);
      box.innerHTML = `${less ? big(w('less')(pairName(short.p.c), count(short.alg)), w('lessSub')(count(mine.alg))) : '<div class="stp-space"></div>'}
        ${found.length ? `<div class="stp-ways">${main.map(row).join('')}${rest.length ? `<details><summary>${w('others')(rest.length)}</summary>${rest.map(row).join('')}</details>` : ''}</div>` : ''}`;
    }
    return {
      end() { over = true; cancelAnimationFrame(raf); clearTimeout(timer); st.end(); },
      refresh: result, start, give: () => { if (!over && t0 !== null) finish(null); },
      async way(i, btn) {
        const p = s.pairs[i], alg = wayOf(s, algOf(v, s, p)).alg; toRing(); st.set(held(v, s, y)); st.light(litOf(ids(p))); g.fill(0, 'accent');
        // 持ち方が読めている回は、いつも止まった瞬間の持ち方から始めて、持ち替えも手順の中で見せる
        if (s.hold) { if (await st.home()) play(st, g, btn, held(v, s, y), alg); return; }
        if (!await st.hold((p.y - y + 4) % 4, held(v, s, p.y))) return;
        y = p.y; play(st, g, btn, held(v, s, y), alg);
      }
    };
  }

  // 組む途中で止まった場面: 自分の続きと、短い入れ方を並べて再生する
  function mountCompare(el, s) {
    const v = cur, m = s.pairs.find(p => p.mine), start = () => held(v, s, s.y0), lit = idsOf(m.c, v.b);
    const st = stage(el.querySelector('canvas'), start()), g = gauge(el.querySelector('.stp-ring'));
    st.light(c => c.st.length === 1 || lit.includes(idc(c)));
    let shown = false;
    const own = way(0, w('own'), s.own);
    function result() {
      if (shown) return;
      const got = algOf(v, s, m), alg = got && wayOf(s, got).alg, box = el.querySelector('.stp-result');
      if (got === undefined) { if (!box.innerHTML) box.innerHTML = `${computing()}<div class="stp-ways">${own}</div>`; return; }
      shown = true;
      const was = count(s.own), d = alg ? was - count(alg) : 0;
      box.innerHTML = `${!alg ? '<div class="stp-space"></div>' : d > 1 ? big(w('from')(count(alg)), w('was')(was)) : big(w('short'), w('shortSub'))}<div class="stp-ways">${own}${alg ? way(1, w('best'), alg) : ''}</div>`;
    }
    want(v, s, [m], true); result();
    return {
      end: () => st.end(), refresh: result,
      async way(i, btn) { const alg = i ? wayOf(s, algOf(v, s, m)).alg : s.own; toRing(); st.set(start()); if (await st.home()) play(st, g, btn, start(), alg); }
    };
  }

  // ---- 操作 ----
  function redraw(top = 0) { A.renderModal(); A.paint(); document.querySelector('#modal').scrollTop = top; }
  function go(i) { const st = modal().stops; if (i === null || st.i === null) st.jump = false; if (i === null) delete st.one; st.i = i; redraw(); }
  // jump: 時間の道から場面へじかに来た印。「戻る」は、一覧をはさまずに元の場所へ
  // 画面の「‹」でもスマホの「戻る」でも、場面 → 一覧 → 分析の画面と 1 段ずつ。グラフから来た一覧は、false を返して閉じてもらう
  function back() {
    const m = modal(); if (!m) return false;
    if (m.stops.i !== null && !m.stops.jump) { go(null); return true; }
    if (m.stops.direct) return false;
    const my = m.stops.my; leave(); halt(); m.stops = null; redraw(my); return true;
  }
  // 「戻る」で閉じる段の数 (モーダルそのものは app.js が数える)
  const depth = () => { const m = modal(); return m ? (m.stops.direct ? 0 : 1) + (m.stops.i === null || m.stops.jump ? 0 : 1) : 0; };
  // 画面を閉じたら、時計も再生も裏の計算も止める
  function closed() { leave(); halt(); dead = false; cur = null; }
  const ACT = {
    stOpen() { A.pause(); A.U.modal.stops = { i: null, direct: false, my: document.querySelector('#modal').scrollTop }; redraw(); },
    stScene(i) { if (modal()) go(i); },
    stBack() { if (!back()) A.ACT.close(); },
    stNext() { if (modal()) { const i = modal().stops.i; go(i >= listOf(cur).length - 1 ? null : i + 1); } },
    stStart() { if (live && live.start) live.start(); },
    stGive() { if (live && live.give) live.give(); },
    stWay(i, el) { if (live && live.way) live.way(i, el); }
  };

  root.SmartStops = {
    init(a) { A = a; Object.assign(a.ACT, ACT); },
    // 場面 i を開く。here は、分析の画面から (戻ると、元の場所へ)。one は、3 つに入らない停止を開くとき (i は 0)
    at(x, i, here, one = null) {
      if (!here) return root.Smart.open(x, { i, one, direct: true, jump: true });
      A.pause(); A.U.modal.stops = { i, one, direct: false, jump: true, my: document.querySelector('#modal').scrollTop }; redraw();
    },
    thumb, page, title, side, back, depth, closed,
    // 試験で使う
    math: { look, scenesOf, held, insert, hit, shape, algOf, view: VIEW, worker: () => ({ alive: !!worker, busy: !!busy, waiting: queue.length }), live: () => !!live }
  };
})(typeof window !== 'undefined' ? window : self);
