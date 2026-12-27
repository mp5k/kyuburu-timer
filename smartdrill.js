// キューブで形の練習 (作り方の案内、自動の計測、手順どおりかの判定) と、実戦で出た OLL・PLL の集計。
(root => {
  'use strict';
  const C = root.Cube, K = root.Smart.core, D = root.DATA;
  const CKEY = 'kyuburu-cases', CMAX = 2000, MIN = 3, WORST = 5;
  const now = () => performance.now();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const W = {
    ja: { title: 'キューブで練習', setup: '作り方（黄色を上、緑を手前）', reading: 'キューブを読んでいます', solve: '一度そろえてください', need: ['下の 2 段がそろっていれば始められます', '下の 2 段と上の面がそろっていれば始められます', '6 面そろっていれば始められます'],
      ready: '回すとスタート', next: m => `次の手 ${m}`, undo: m => `戻す: ${m}`, running: 'そろったら止まります', stop: 'やめる', same: '手順どおり', other: a => `別の手順（${a}）と同じでした。その手順の記録にしました`, differs: '手順と違う回し方でそろいました', notSaved: 'このタイムは、手順のタイムに入れていません', from: (n, a, b) => `${n} 手目から違います（手順 ${a} / 回した手 ${b}）`, lost: '手が届かなかったため、判定できませんでした', again: 'もう一度',
      weak: '実戦で遅い形', line: (n, t, e) => `実戦: ${n} 回 ・ 考えた ${t} ・ 回した ${e}`, stat: (n, t, e) => `${n} 回 ・ 考えた ${t} ・ 回した ${e}`, times: (t, e) => `考えた ${t} ・ 回した ${e}`, cases: '出た形（押すと練習）', skip: '飛ばし', sec: v => `${v} 秒` },
    en: { title: 'Practise with the cube', setup: 'Setup (yellow top, green front)', reading: 'Reading the cube', solve: 'Please solve it first', need: ['You can start once the bottom two layers are solved', 'You can start once the bottom two layers and the top face are done', 'You can start once the cube is solved'],
      ready: 'Turn to start', next: m => `Next ${m}`, undo: m => `Undo: ${m}`, running: 'Stops when solved', stop: 'Cancel', same: 'Followed the algorithm', other: a => `Matched another algorithm (${a}). Saved under that one`, differs: 'Solved with different moves', notSaved: 'This time was not added to the algorithm', from: (n, a, b) => `Differs from move ${n} (algorithm ${a} / you ${b})`, lost: 'Some moves did not arrive, so it could not be checked', again: 'Again',
      weak: 'Slow in real solves', line: (n, t, e) => `In solves: ${n} ・ look ${t} ・ turn ${e}`, stat: (n, t, e) => `${n} times ・ look ${t} ・ turn ${e}`, times: (t, e) => `look ${t} ・ turn ${e}`, cases: 'Cases in this solve (tap to practise)', skip: 'skipped', sec: v => `${v} s` }
  };
  let A = null;
  const w = k => W[A.lang()][k];
  const sec = ms => w('sec')((ms / 1000).toFixed(2));

  // ---- 持ち方の読み替え ----
  // 練習の画面は黄色が上・緑が手前。キューブは白が上の座標で手を送ってくる
  const SWAP = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'F', B: 'B' }, COLOR = [3, 4, 2, 0, 1, 5];
  const turnOver = t => K.tokOf(SWAP[t.m], (t.k + 4) % 4);
  const overturn = st => { const v = C.apply(C.clone(st), 'z2'); for (const q of v) for (const s of q.st) s.c = COLOR[s.c]; return v; };
  // 持ち替え・2 層回し・中段の入った手順を、キューブが送ってくる外側 6 面の手に直す。from はそれまでの持ち替え (中心の動き)
  const WIDE = { r: ['L', 'x', 1], l: ['R', 'x', -1], u: ['D', 'y', 1], d: ['U', 'y', -1], f: ['B', 'z', 1], b: ['F', 'z', -1] };
  const SLICE = { M: ['R', 1, 'L', -1, 'x', -1], E: ['U', 1, 'D', -1, 'y', -1], S: ['F', -1, 'B', 1, 'z', 1] };
  function outer(toks, from) {
    const rot = from ? C.clone(from) : C.solved(), list = [], spins = [];
    // 持った人から見て f の位置にある中心
    const at = () => { const f = C.facelets(rot); return Object.fromEntries([...K.FACES].map((h, i) => [h, K.FACES[f[i][4]]])); };
    const held = m => Object.fromEntries(Object.entries(m).map(([h, f]) => [f, h]));
    const emit = (f, k, src) => { const q = ((k % 4) + 4) % 4; if (!q) return; const m = at(); list.push({ ...K.tokOf(m[f], q), src, hold: held(m) }); };
    const spin = (a, k) => { const q = ((k % 4) + 4) % 4; if (!q) return; const t = { m: a, k: q === 3 ? -1 : q }; C.turn(rot, t); spins.push(t); };
    toks.forEach((t, src) => {
      if (WIDE[t.m]) { const [f, a, d] = WIDE[t.m]; emit(f, t.k, src); spin(a, d * t.k); }
      else if (SLICE[t.m]) { const [f, i, g, j, a, d] = SLICE[t.m]; emit(f, i * t.k, src); emit(g, j * t.k, src); spin(a, d * t.k); }
      else if ('xyz'.includes(t.m)) spin(t.m, t.k);
      else emit(t.m, t.k, src);
    });
    return { list, rot, spins, hold: held(at()) };
  }

  // ---- 手順どおりか ----
  // 比べる形にする: 打ち消した手は除き、向かい合う面の順番はそろえ、最後の上の面の回しは数えない
  function sign(toks) {
    const l = K.reduce(toks);
    for (let i = 1; i < l.length; i++) for (let j = i; j > 0 && K.AXIS[l[j].m] === K.AXIS[l[j - 1].m] && K.FACES.indexOf(l[j].m) < K.FACES.indexOf(l[j - 1].m); j--) [l[j - 1], l[j]] = [l[j], l[j - 1]];
    for (let i = l.length - 1; i >= 0 && K.AXIS[l[i].m] === K.AXIS.U; i--) if (l[i].m === 'U') l.splice(i, 1);
    return l.map(t => t.t).join(' ');
  }
  const AUF = ['', 'U', 'U2', "U'"];
  // 始めの上の面の回し (AUF) の違いは許す
  function judge(user, algs, rot) {
    const u = sign(user);
    for (const a of algs) for (const j of AUF) if (sign(outer([...C.parse(j), ...a.toks], rot).list) === u) return a;
    return null;
  }
  // 手順と何手目から違うか。すぐ戻した手は、なかったことにして追う
  function differs(start, user, alg, rot) {
    const moves = []; for (const t of user) { const p = moves[moves.length - 1]; if (p && p.m === t.m && p.k + t.k === 0) moves.pop(); else moves.push(t); }
    let best = null;
    for (const j of AUF) {
      const pre = C.parse(j), o = outer([...pre, ...alg.toks], rot), map = K.mapOf(start, o.list), st = C.clone(start);
      let hit = { done: new Set(), half: -1 }, i = 0;
      for (; i < moves.length; i++) { C.turn(st, moves[i]); const h = map.get(K.keyOf(st)); if (!h) break; hit = h; }
      if (!best || i > best.i) best = { i, hit, o, pre };
    }
    const { i, hit, o, pre } = best; let at = hit.half; if (at < 0) { at = 0; while (hit.done.has(at)) at++; }
    const item = o.list[at] || o.list[o.list.length - 1], src = at < o.list.length ? item.src : pre.length + alg.toks.length, m = moves[i];
    const want = src < pre.length ? pre[src] : alg.toks[src - pre.length];
    return { n: alg.toks.slice(0, Math.max(0, src - pre.length)).filter(t => !'xyz'.includes(t.m)).length + 1, want: want ? want.t : '—', got: m ? ((at < o.list.length ? item.hold : o.hold)[m.m] || m.m) + m.t.slice(1) : '—' };
  }

  // ---- 形の練習 ----
  let s = null, raf = 0;
  // その段階が終わった形。作り方は、この形からの続きとして案内する (F2L: 下の 2 段 / OLL: さらに上の面 / PLL: 6 面)
  const meets = (step, st) => { const k = K.keyOf(st); return step === 3 ? k === K.SOLVED : K.fits(k, K.NEED[3][step]); };
  const cube = () => K.cur ? overturn(K.cur) : null;
  function rebase() {
    const P = cube(); s.map = null; s.off = []; s.info = s.last = null;
    if (!P || !meets(s.step, P)) return;
    s.map = K.mapOf(P, s.setup.list); s.good = K.keyOf(P); s.info = s.last = s.map.get(s.good);
  }
  function follow(move) {
    const P = cube(); if (!P) return;
    const k = K.keyOf(P), hit = s.map && s.map.get(k);
    if (hit) { s.info = s.last = hit; s.good = k; s.off = []; }
    else if (meets(s.step, P)) rebase();
    else { s.info = null; if (move && s.map) s.off.push(move); }
  }
  const ready = () => !!(s.info && s.info.done.size === s.setup.list.length);
  function open(step, i) {
    const toks = C.parse(D.cases[step - 1][i].s);
    s = { id: A.cid(i, step), step, i, toks, setup: outer(toks), phase: 'guide', log: [], result: null };
    rebase();
  }
  const active = () => !!(s && K.conn && A.U.modal && A.U.modal.type === 'case' && A.U.pstep === s.step && A.cid(A.U.pcase[s.step], s.step) === s.id);

  function setupView() {
    const back = s.info ? null : K.undo({ good: s.good, off: s.off }, cube()), info = s.info || (back ? s.last : null);
    let next = -1, at = 0, seen = true;
    if (info) { at = info.half; if (at < 0) { at = 0; while (info.done.has(at)) at++; } }
    const spans = s.toks.map((t, k) => {
      const own = s.setup.list.map((m, i) => [m, i]).filter(([m]) => m.src === k), done = !!info && (own.length ? own.every(([, i]) => info.done.has(i)) : seen);
      if (!done) { seen = false; if (next < 0 && own.length) next = k; }
      return `<span class="${done ? 'sm-done' : info && next === k ? 'sm-next' : ''}">${A.esc(t.t)}</span>`;
    }).join(' ');
    let text, cls = '';
    if (ready()) { text = w('ready'); cls = ' ok'; }
    else if (s.info) text = w('next')(s.toks[next].t);
    else if (back) { const hold = (s.setup.list[at] || s.setup.list[s.setup.list.length - 1]).hold; text = w('undo')(back.map(m => (hold[m.m] || m.m) + m.t.slice(1)).join(' ')); cls = ' warn'; }
    else { text = w('solve'); cls = ' warn'; }
    return `<div class="small muted">${w('setup')}</div><div class="alg sm-setup">${spans}</div><div class="sm-st${cls}" role="status">${A.esc(text)}</div>`;
  }
  function inner() {
    const r = s.result;
    let h = `<div class="row"><span class="label grow">${w('title')}</span>${s.phase === 'run' ? `<button class="pill" data-a="smStop">${w('stop')}</button>` : ''}</div>`;
    if (s.phase === 'run') return h + `<div class="sm-time" id="smdt">${A.fmtT(Math.max(0, now() - s.t0) / 1000).slice(0, -1)}</div><div class="small muted sm-c">${w('running')}</div>`;
    if (r) h += `<div class="sm-res"><div class="sm-time">${A.fmtT(r.t)}</div><div class="sm-st${r.hit ? ' ok' : ' warn'}" role="status">${r.lost ? w('lost') : !r.hit ? w('differs') : r.hit.own ? w('same') : w('other')(A.esc(r.hit.text))}</div>${r.diff ? `<div class="small muted sm-c">${w('from')(r.diff.n, A.esc(r.diff.want), A.esc(r.diff.got))}</div>` : ''}${r.hit ? '' : `<div class="small muted sm-c">${w('notSaved')}</div>`}</div><div class="label sm-again">${w('again')}</div>`;
    if (!K.cur) return h + `<div class="sm-st">${w('reading')}</div>`;
    if (!s.map) return h + `<div class="sm-st warn" role="status">${w('solve')}</div><div class="small muted sm-c">${w('need')[s.step - 1]}</div>`;
    return h + setupView();
  }
  function paint() {
    const el = document.querySelector('#smd'); if (!el || !s) return;
    el.innerHTML = inner(); if (s.phase === 'run' && !raf) raf = requestAnimationFrame(run);
  }
  function run() {
    raf = 0; if (!s || s.phase !== 'run') return;
    const el = document.querySelector('#smdt'); if (el) el.textContent = A.fmtT(Math.max(0, now() - s.t0) / 1000).slice(0, -1);
    raf = requestAnimationFrame(run);
  }
  function check() { const P = cube(); if (P && meets(s.step, P)) finish(); }
  function finish() {
    const step = s.step, done = st => meets(step, st), got = K.fill(s.start, s.log.map(v => v.tok), K.timesOf(s.log), s.log[s.log.length - 1].e, done);
    const t = Math.round(got.rel[got.rel.length - 1]) / 1000, sel = A.algOf(s.i, step);
    const lost = !done(C.apply(C.clone(s.start), got.toks)), hit = lost ? null : judge(got.toks, [sel, ...A.algsOf(s.i, step).filter(a => a.id !== sel.id)], s.setup.rot);
    s.result = { t, lost, hit: hit && { own: hit.id === sel.id, text: hit.text }, diff: lost || hit ? null : differs(s.start, got.toks, sel, s.setup.rot) };
    s.phase = 'guide'; rebase();
    if (hit) A.practiced(s.id, t, hit.key); else paint();
    const el = document.querySelector('#smd'); if (el && !calm.matches) { el.classList.add('sm-flash'); setTimeout(() => el.classList.remove('sm-flash'), 900); }
  }

  // ---- 実戦で出た形 ----
  // 上の面の 9 マスと、横の面の上の段 12 マス (展開図の番号)
  const SIDE = [1, 2, 4, 5].flatMap(f => [f * 9, f * 9 + 1, f * 9 + 2]), TOPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, ...SIDE];
  const flat = st => C.facelets(st).flat();
  // OLL は上の色がどこに向いているか、PLL は横の色がどの面の中心と同じか
  const SIG = {
    2: st => { const f = flat(st); return TOPS.map(i => f[i] === f[4] ? 1 : 0).join(''); },
    3: st => { const f = flat(st), c = [0, 1, 2, 3, 4, 5].map(n => f[n * 9 + 4]); return SIDE.map(i => c.indexOf(f[i])).join(''); }
  };
  const tables = {};
  function table(step) {
    if (tables[step]) return tables[step];
    const m = new Map(), put = (alg, i) => { for (const y of ['', 'y', 'y2', "y'"]) for (const a of AUF) m.set(SIG[step](C.apply(C.apply(C.make(alg), y), a)), i); };
    put('', -1); D.cases[step - 1].forEach((c, i) => put(c.s, i));   // -1 は飛ばし
    return tables[step] = m;
  }
  // 底の面が b の形 st が、どの形か (step 2: OLL、3: PLL)。わからなければ undefined
  const identify = (step, st, b) => table(step).get(SIG[step](C.apply(C.clone(st), K.TILT[b])));
  // OLL と PLL の形と、考えた時間 (前の段階の最後の手から最初の手まで)、回した時間 (最初の手から最後の手まで)
  function cased(start, toks, rel, res) {
    if (!res.solved) return null;
    const st = C.clone(start), out = {}; let i = 0;
    for (const step of [2, 3]) {
      const from = res.at[step - 1], to = res.at[step]; while (i < from) C.turn(st, toks[i++]);
      const c = identify(step, st, res.b); if (c === undefined) continue;
      out[step] = c < 0 || to <= from ? { c: -1 } : { c, think: Math.round(rel[from] - (from ? rel[from - 1] : 0)), exec: Math.round(rel[to - 1] - rel[from]) };
    }
    return out;
  }
  let cache = null;
  const read = () => { if (cache) return cache; try { const l = JSON.parse(localStorage.getItem(CKEY)); return cache = Array.isArray(l) ? l.filter(r => r && r.k) : []; } catch (e) { return cache = []; } };
  addEventListener('storage', e => { if (e.key === CKEY) cache = null; });
  function record(x, start, toks, rel, res) {
    const v = cased(start, toks, rel, res); if (!v) return;
    const rec = { k: K.recKey(x) }, o = v[2], p = v[3];
    if (o) Object.assign(rec, { o: o.c, ot: o.think, oe: o.exec }); if (p) Object.assign(rec, { p: p.c, pt: p.think, pe: p.exec });
    let l = [rec, ...read().filter(r => r.k !== rec.k)].slice(0, CMAX);
    while (l.length) { try { localStorage.setItem(CKEY, JSON.stringify(l)); cache = l; return; } catch (e) { l = l.slice(0, Math.floor(l.length * 0.8)); } }
  }
  // 形ごとの回数と合計。消した記録と DNF の分は数えない。片手は片手だけで数える
  function totals(step) {
    const m = new Map(), list = read(); if (!list.length) return m;
    const ev = A.S.now.ev === '333oh' ? '333oh' : '333', alive = new Set();
    for (const g of A.S.sess) if (g.ev === ev) for (const x of g.times) if (x.pen !== 2) alive.add(`${ev}|${x.at}|${Math.round(x.t * 1000)}`);
    const [c, t, e] = step === 2 ? ['o', 'ot', 'oe'] : ['p', 'pt', 'pe'];
    for (const r of list) {
      if (!(r[c] >= 0) || !alive.has(r.k)) continue;
      const v = m.get(r[c]) || { n: 0, think: 0, exec: 0 }; v.n++; v.think += r[t]; v.exec += r[e]; m.set(r[c], v);
    }
    return m;
  }
  const nameOf = (step, i) => (step === 3 ? 'PLL ' : '') + A.gname(D.cases[step - 1][i].n);
  function weak(step) {
    if (step !== 2 && step !== 3) return '';
    const all = v => (v.think + v.exec) / v.n, l = [...totals(step)].filter(([, v]) => v.n >= MIN).sort((a, b) => all(b[1]) - all(a[1])).slice(0, WORST);
    return l.length ? `<div class="card sm-weak"><div class="label">${w('weak')}</div>${l.map(([i, v]) => `<button class="sm-wk" data-a="case" data-i="${i}"><canvas data-case="${i}"></canvas><span><b>${A.esc(nameOf(step, i))}</b><small>${w('stat')(v.n, sec(v.think / v.n), sec(v.exec / v.n))}</small></span></button>`).join('')}</div>` : '';
  }
  function line(step, i) {
    if (step !== 2 && step !== 3) return '';
    const v = totals(step).get(i);
    return v ? `<div class="small muted sm-line">${w('line')(v.n, sec(v.think / v.n), sec(v.exec / v.n))}</div>` : '';
  }
  // ふり返りに出す、その 1 本の OLL と PLL
  function review(rec, a) {
    const v = !rec.x && cased(C.make(rec.s), a.toks, rec.t, a.res); if (!v) return '';
    return `<div class="card sm-cases"><div class="label">${w('cases')}</div>${[2, 3].filter(k => v[k]).map(k => v[k].c < 0 ? `<div class="rvstop"><span class="grow">${A.STEPS()[k]} ${w('skip')}</span></div>` : `<button class="rvstop" data-a="smCase" data-i="${k * 100 + v[k].c}"><span class="grow" style="color:${A.COLORS[k]}">${A.esc(nameOf(k, v[k].c))}</span><span class="small muted">${w('times')(sec(v[k].think), sec(v[k].exec))}</span><i aria-hidden="true">›</i></button>`).join('')}</div>`;
  }

  const ACT = {
    smStop() { if (!s) return; s.phase = 'guide'; s.result = null; rebase(); paint(); },
    smCase(v) { A.openCase(Math.floor(v / 100), v % 100); }
  };

  root.SmartDrill = {
    init(a) { A = a; Object.assign(a.ACT, ACT); },
    panel(step, i) {
      if (!K.conn || step < 1 || step > 3) return '';
      if (!s || s.id !== A.cid(i, step)) open(step, i);
      if (s.phase === 'run' && !raf) raf = requestAnimationFrame(run);
      return `<div id="smd" class="card sm-drill">${inner()}</div>`;
    },
    // cube の手 (白が上の座標)。画面を押して計っている間は見ない
    moved(e, tok) {
      if (!active()) return;
      if (A.manual()) { s.phase = 'guide'; s.map = s.info = null; return paint(); }
      const m = turnOver(tok);
      if (s.phase === 'run') { s.log.push({ e, tok: m }); check(); }
      else if (ready()) {
        const at = e.localTimestamp ?? e.timestamp, n = now();
        Object.assign(s, { phase: 'run', start: C.apply(cube(), [K.invert(m)]), log: [{ e, tok: m }], result: null, t0: Math.abs(n - at) < 3000 ? at : n }); check();
      } else follow(m);
      paint();
    },
    synced() { if (!active()) return; if (s.phase === 'run') check(); else follow(null); paint(); },
    close() { s = null; },
    reset() { s = null; },
    record, review, weak, line,
    // 試験で使う
    math: { outer, sign, judge, differs, identify, overturn, turnOver, meets, cased }
  };
})(window);
