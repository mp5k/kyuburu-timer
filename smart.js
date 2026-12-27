// スマートキューブ: Bluetooth のキューブとつないで、スクランブルの案内、自動の計測、段階ごとの時刻、ふり返りを受けもつ。
// 通信の部品 (smartcube.js) は重いので、つなぐときに初めて読み込む。
(root => {
  'use strict';
  const C = root.Cube;
  const FACES = 'URFDLB', AXIS = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 }, OPP = [3, 4, 5, 0, 1, 2];
  const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  // 底にする面を下へ持ってくる持ち替え (U R F D L B の順)
  const TILT = ['z2', 'z', "x'", '', "z'", 'x'];
  const KEY = 'kyuburu-moves', MAX = 300, PAUSE = 600, UNDO_MAX = 8;
  const now = () => performance.now();
  const ms = v => Math.round(v * 1000) / 1000;

  const W = {
    ja: { title: 'スマートキューブ', review: 'ふり返り', loading: '準備しています…', busy: 'つないでいます…', pick: 'キューブを選んでください', adv: '広告データを読んでいます…', verify: 'データを確かめています…', testing: a => `アドレスを試しています (${a})…`,
      stop: 'やめる', failed: 'つなげませんでした', retry: 'もう一度つなぐ', noLib: '部品を読み込めませんでした。通信できる所で、もう一度試してください', press: 'もう一度押してください', not3: '3×3 のキューブでつないでください',
      macT: 'MAC アドレスを入力してください', macNote: '自動で取れませんでした。Android の Chrome では、chrome://flags の「Experimental Web Platform features」を Enabled にすると自動で取れることがあります。手で調べるときは chrome://bluetooth-internals の Devices に出ます。', macBad: '2 桁ずつ 6 組 (例 AA:BB:CC:DD:EE:FF) で入力してください。', ok: '決定',
      name: '機器名', batt: '電池', state: 'いまの状態', wrong: '展開図が手もとのキューブと違うときは、キューブをそろえてから、下のボタンを押してください。', reset: 'そろった状態として覚え直す', resetAsk: 'キューブは本当にそろっていますか？ いまの状態を「そろった状態」としてキューブに覚えさせます。', resetFail: '覚え直せませんでした', cut: '切る',
      reading: 'キューブを読んでいます', lost: 'キューブの接続が切れました', lostRun: '接続が切れました\n画面を押してストップ', ready: '回すとスタート', readyDaily: '画面を押してスタート', next: m => `次の手 ${m}`, undo: m => `戻す: ${m}`, solveFirst: '一度そろえてから\n回し直してください',
      time: 'タイム', moves: '手数', tps: '1 秒あたり', stage: '段階', perSec: '毎秒', paused: '止まった', long: 'いちばん長く止まった所', before: (s, n) => `${s} ・ ${n} 手目の前`, sec: v => `${v} 秒`, noPause: '0.6 秒を超えて止まった所はありません', waste: "すぐ打ち消した手（R R' など）", count: n => `${n} 回`,
      note: '手数は、同じ面を同じ向きに 2 回続けると 1 手です。「毎秒」は 1 秒あたりの手数、「止まった」は手と手の間が 0.6 秒を超えた分の合計です。', replay: '手順の再生', replayNote: '底にした面を下にしています。1 秒より長い停止は 1 秒に縮めます。' },
    en: { title: 'Smart cube', review: 'Review', loading: 'Getting ready…', busy: 'Connecting…', pick: 'Select your cube', adv: 'Reading advertisements…', verify: 'Verifying connection…', testing: a => `Testing address (${a})…`,
      stop: 'Cancel', failed: 'Could not connect', retry: 'Try again', noLib: 'Could not load the Bluetooth parts. Try again while online', press: 'Please press again', not3: 'Please connect a 3×3 cube',
      macT: 'Enter the MAC address', macNote: 'It could not be read automatically. In Chrome on Android, enabling "Experimental Web Platform features" in chrome://flags may help. You can look it up under Devices in chrome://bluetooth-internals.', macBad: 'Six pairs of characters, like AA:BB:CC:DD:EE:FF.', ok: 'OK',
      name: 'Device', batt: 'Battery', state: 'Current state', wrong: 'If this picture does not match your cube, solve the cube and press the button below.', reset: 'Remember this as solved', resetAsk: 'Is your cube really solved? It will remember the current state as solved.', resetFail: 'Could not reset', cut: 'Disconnect',
      reading: 'Reading the cube', lost: 'Cube disconnected', lostRun: 'Disconnected\nTap to stop', ready: 'Turn to start', readyDaily: 'Tap to start', next: m => `Next ${m}`, undo: m => `Undo: ${m}`, solveFirst: 'Solve the cube,\nthen scramble again',
      time: 'Time', moves: 'Moves', tps: 'Per second', stage: 'Step', perSec: 'TPS', paused: 'Paused', long: 'Longest pauses', before: (s, n) => `${s} ・ before move ${n}`, sec: v => `${v} s`, noPause: 'No pause longer than 0.6 s', waste: "Undone right away (R R' etc.)", count: n => `${n}`,
      note: 'Two turns of the same face in the same direction count as one move. TPS is moves per second. "Paused" adds up the time beyond 0.6 s between moves.', replay: 'Replay', replayNote: 'The side you built on is at the bottom. Pauses longer than 1 s are shortened to 1 s.' }
  };
  let A = null;
  const w = k => W[A.lang()][k];

  // ---- 形 ----
  // 展開図の何番目のマスが、どの駒の上にあるか
  const POS = (() => { const st = C.solved(); for (const q of st) for (const s of q.st) s.c = q.p; return C.facelets(st).flat(); })();
  // solved() の中のステッカーの順と、展開図のマスの番号の対応
  const SLOT = (() => { const st = C.solved(); let n = 0; for (const q of st) for (const s of q.st) s.c = n++; const out = []; C.facelets(st).flat().forEach((id, i) => { out[id] = i; }); return out; })();
  const keyOf = st => C.facelets(st).flat().join('');
  const SOLVED = keyOf(C.solved());
  // キューブから届く 54 文字 (U R F D L B の順) を、cube.js の形にする。面の番号と並びが同じなので、そのまま当てる
  function fromFacelets(f) {
    if (typeof f !== 'string' || f.length !== 54 || [...FACES].some(c => f.split(c).length !== 10)) return null;
    const st = C.solved(); let n = 0; for (const q of st) for (const s of q.st) s.c = FACES.indexOf(f[SLOT[n++]]); return st;
  }
  // 底の面ごとの、クロス・F2L・OLL でそろっていなければならないマス
  const NEED = NORMALS.map((n, b) => {
    const cross = [], f2l = [], top = [];
    POS.forEach((p, i) => { const h = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; if (h === 1 && p.filter(v => !v).length === 1) cross.push(i); if (h >= 0) f2l.push(i); if (Math.floor(i / 9) === OPP[b]) top.push(i); });
    return [cross, f2l, [...f2l, ...top]];
  });
  const fits = (k, list) => list.every(i => k[i] === k[Math.floor(i / 9) * 9 + 4]);
  // 始まりの形から手を追って、底の面と、各段階が最初にそろった手数を返す。F2L がいちばん早い面 (同じならクロスが早い面) を底とする
  function stages(start, toks) {
    const st = C.clone(start), keys = [keyOf(st)];
    for (const t of toks) { C.turn(st, t); keys.push(keyOf(st)); }
    const first = list => { const i = keys.findIndex(k => fits(k, list)); return i < 0 ? Infinity : i; };
    const solved = keys[keys.length - 1] === SOLVED, list = NEED.map((need, b) => ({ b, at: need.map(first) }));
    // そろう直前は、最後に回した面の反対側も「F2L がそろった」形になる。どの面の F2L も最後の 2 手まで来ないとき (OLL と PLL の両方飛ばし) は、クロスの早さで底を決める
    const late = solved && list.every(v => v.at[1] >= toks.length - 2), rank = v => late ? v.at : [v.at[1], v.at[0]];
    let best = list[0];
    for (const v of list) { const p = rank(v), q = rank(best); if (p[0] < q[0] || p[0] === q[0] && p[1] < q[1]) best = v; }
    best.at.push(solved ? toks.length : Infinity);
    return { ...best, solved };
  }

  // ---- 手 ----
  const tokOf = (m, q) => ({ m, k: q === 3 ? -1 : q, t: m + (q === 2 ? '2' : q === 3 ? "'" : '') });
  const invert = t => tokOf(t.m, (4 - t.k) % 4);
  const QUARTERS = [...FACES].flatMap(m => [tokOf(m, 1), tokOf(m, 3)]);
  // 同じ面はまとめる。向かい合う面は順番を入れ替えられるので、飛びこして探す
  function reduce(toks) {
    const out = [];
    for (const t of toks) {
      let i = out.length - 1; while (i >= 0 && out[i].m !== t.m && AXIS[out[i].m] === AXIS[t.m]) i--;
      if (i < 0 || out[i].m !== t.m) { out.push(t); continue; }
      const q = (out[i].k + t.k + 8) % 4; if (q) out[i] = tokOf(t.m, q); else out.splice(i, 1);
    }
    return out;
  }
  // 同じ面を同じ向きに 2 回は 1 手 (R2)。段階の区切りはまたがない
  function htm(toks, cuts = []) {
    const out = [];
    for (let i = 0; i < toks.length;) {
      const a = toks[i], b = toks[i + 1], two = !!b && a.m === b.m && a.k === b.k && a.k !== 2 && !cuts.includes(i + 1);
      out.push({ ...(two ? tokOf(a.m, 2) : a), from: i, to: two ? i + 1 : i }); i += two ? 2 : 1;
    }
    return out;
  }

  // ---- 手と時刻の控え (この端末だけ。記録の本体には入れない) ----
  let keys = null;
  const readMoves = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l.filter(r => r && r.k) : []; } catch (e) { return []; } };
  const recKey = x => `${A.S.now.ev}|${x.at}|${Math.round(x.t * 1000)}`;
  const has = x => !!x && (keys || (keys = new Set(readMoves().map(r => r.k)))).has(recKey(x));
  function keep(x, scr, toks, rel) {
    const rec = { k: recKey(x), s: scr, m: toks.map(t => t.t).join(' '), t: rel.map(Math.round) };
    let l = [rec, ...readMoves().filter(r => r.k !== rec.k)].slice(0, MAX);
    while (l.length) { try { localStorage.setItem(KEY, JSON.stringify(l)); keys = new Set(l.map(r => r.k)); return; } catch (e) { l = l.slice(0, Math.floor(l.length * 0.8)); } }   // 書けなければ古いものから減らす
  }
  addEventListener('storage', e => { if (e.key === KEY) keys = null; });

  // ---- 接続 ----
  let conn = null, sub = null, cur = null, serialHi = null, lastMoveAt = -1e9, askTimer = 0, lost = false;
  let info = { name: '', battery: null }, ui = { phase: 'off', status: '', error: '', askMac: false, mac: '', macBad: false }, attempt = 0, macResolve = null, loading = null;
  let guide = null, solve = null;
  const timing = () => !!(solve && A.R.smart && A.R.ph === 3);
  const inModal = k => !!(A.U.modal && A.U.modal.type === k);
  // 画面を描き直してよいときだけ描き直す。書いている途中や計測中は、輪のまわりだけ
  function refresh() {
    if (inModal('cube')) A.renderModal();
    else if (A.U.view === 0 && !A.U.modal && !A.R.ph) A.render();
    else A.tick();
  }
  const send = type => conn ? conn.sendCommand({ type }).catch(() => {}) : Promise.resolve();

  function load() {
    if (root.SmartCube) return Promise.resolve();
    return loading || (loading = new Promise((ok, ng) => {
      const s = document.createElement('script'); s.src = 'smartcube.js';
      s.onload = () => ok(); s.onerror = () => { loading = null; s.remove(); ng(Error(w('noLib'))); };
      document.head.append(s);
    }));
  }
  function macDone(v) { const r = macResolve; macResolve = null; ui.askMac = false; if (r) r(v); }
  function askMac(my, device, fallback) {
    // 広告を受けられる端末では、待つと自動で取れることがあるので、1 回目は聞かない
    if (!fallback && typeof device.watchAdvertisements === 'function' || my !== attempt) return Promise.resolve(null);
    return new Promise(resolve => { macResolve = resolve; ui.askMac = true; if (!A.R.ph && !A.R.insp) A.U.modal = { type: 'cube' }; refresh(); });
  }
  function submitMac() {
    const v = ui.mac.trim();
    if (!/^([0-9a-f]{2}([:-]?))([0-9a-f]{2}\2){4}[0-9a-f]{2}$/i.test(v)) { ui.macBad = true; return refresh(); }
    ui.macBad = false; macDone(v.replace(/[:-]/g, '').match(/../g).join(':').toUpperCase()); refresh();
  }
  const statusText = s => ({ 'Select your cube…': w('pick'), 'Reading advertisements…': w('adv'), 'Connecting…': w('busy'), 'Verifying connection…': w('verify') })[s] || String(s).replace(/^Testing address \((.*)\)…$/, (_, a) => w('testing')(a));
  async function connect() {
    if (ui.phase === 'busy') return;
    const my = ++attempt; ui = { ...ui, phase: 'busy', status: w('loading'), error: '', askMac: false, macBad: false }; refresh();
    try {
      if (!root.SmartCube) { await load(); if (my !== attempt) return; }
      const c = await root.SmartCube.connectSmartCube({ macAddressProvider: (d, fb) => askMac(my, d, fb), onStatus: s => { if (my === attempt) { ui.status = statusText(s); refresh(); } } });
      if (my !== attempt) { c.disconnect().catch(() => {}); return; }
      macDone(null); attach(c);
    } catch (e) {
      if (my !== attempt) return;
      macDone(null);
      // 機器を選ぶのをやめたのは、失敗にしない
      if (e && (e.name === 'AbortError' || /cancell?ed|キャンセル|取り消/i.test(e.message))) { ui.phase = 'off'; if (inModal('cube')) A.ACT.close(); return; }
      ui.phase = 'failed'; ui.error = e && e.name === 'SecurityError' ? w('press') : String(e && e.message || e); refresh();
    }
  }
  function cancel() { if (ui.phase !== 'busy') return; attempt++; ui.phase = 'off'; macDone(null); }

  function drop() {
    if (sub) sub.unsubscribe();
    clearTimeout(askTimer); sub = null; conn = null; cur = null; guide = null; solve = null; serialHi = null; lastMoveAt = -1e9;
  }
  // つないだ相手を受けもつ。試験では、events$.subscribe と sendCommand を持つものを渡す
  function attach(c) {
    drop(); conn = c; lost = false; ui.phase = 'on';
    info = { name: String(c.deviceName || ''), battery: null };
    const caps = c.capabilities || {};
    cur = caps.facelets ? null : C.solved();
    sub = c.events$.subscribe({ next: e => { if (conn === c) onEvent(e); }, error: () => { if (conn === c) onLost(); }, complete: () => { if (conn === c) onLost(); } });
    refresh();
    // つなぐ途中で届いた分は受け取れないので、ここでたずねる
    (async () => { for (const [type, ok] of [['REQUEST_HARDWARE', caps.hardware], ['REQUEST_FACELETS', caps.facelets], ['REQUEST_BATTERY', caps.battery]]) if (ok && conn === c) await send(type); })();
    if (caps.facelets) askTimer = setTimeout(() => { if (conn === c && !cur) send('REQUEST_FACELETS'); }, 1500);   // 返事がなかったときに、もう一度
  }
  function disconnect() {
    const c = conn; drop(); lost = false; ui.phase = 'off';
    if (c && c.disconnect) c.disconnect().catch(() => {});
  }
  // 意図しない切断。計測中なら時計はそのまま動かして、画面を押して止める
  function onLost() {
    if (timing()) { A.R.smart = false; A.R.sp = null; }
    drop(); lost = true; ui.phase = 'off'; refresh();
  }
  function onEvent(e) {
    if (e.type === 'MOVE') onMove(e);
    else if (e.type === 'FACELETS') onFacelets(e);
    else if (e.type === 'BATTERY') { info.battery = e.batteryLevel; if (inModal('cube')) A.renderModal(); }
    else if (e.type === 'DISCONNECT') onLost();
  }
  // serial が、いまの形にもう入っているものか (下 8 桁で比べる。取り直した手は 8 桁で来る)
  const behind = (a, b) => ((a - b) & 255) >= 128;
  function onMove(e) {
    const tok = C.parse(e.move)[0]; if (!tok) return;
    root.dispatchEvent(new Event('kyuburu:turn'));
    lastMoveAt = now();
    clearTimeout(askTimer); if (conn.capabilities.facelets) askTimer = setTimeout(() => send('REQUEST_FACELETS'), 300);
    const seen = e.serial != null && serialHi != null && (((e.serial - serialHi) & 255) === 0 || behind(e.serial, serialHi));
    const turn = () => { if (!seen) { C.turn(cur, tok); if (e.serial != null) serialHi = e.serial; } };
    if (timing()) {
      turn(); solve.log.push({ e, tok }); progress();
      if (keyOf(cur) === SOLVED) finish();
      return;
    }
    if (!cur) return;
    const g = ensure();
    if (!seen && canStart() && isReady(g)) { const start = C.clone(cur); turn(); return begin(e, tok, start); }
    turn(); if (!seen) evaluate(tok);
    if (inModal('cube')) draw(); else A.tick();
  }
  function onFacelets(e) {
    if (typeof e.facelets === 'string' && e.facelets.length === 24) { disconnect(); ui.phase = 'failed'; ui.error = w('not3'); return refresh(); }
    const st = fromFacelets(e.facelets); if (!st) return;
    // 手の直後に届く古い状態で、巻き戻さない
    if (e.serial != null && serialHi != null) { if (behind(e.serial, serialHi)) return; }
    else if (cur && now() - lastMoveAt < 250) return;   // まだ何も知らないときは、そのまま受ける
    if (e.serial != null) serialHi = e.serial;
    const k = keyOf(st);
    if (cur && keyOf(cur) === k) return;
    cur = st;
    if (timing()) {
      progress();
      if (k === SOLVED) finish();   // 手が抜けていても、そろったら止める
      return;
    }
    ensure(); evaluate(null);
    if (inModal('cube')) draw(); else A.tick();
  }

  // ---- スクランブルの案内 ----
  // 正しく回している途中の形をすべて作っておく。向かい合う面の続きはどちらが先でもよく、2 回転は途中も数える
  function build(scr) {
    const toks = C.parse(scr), g = { scr, n: toks.length, map: null, info: null, last: null, good: null, off: [] };
    if (!toks.length || toks.length !== scr.trim().split(/\s+/).length || toks.some(t => !(t.m in AXIS))) return g;
    g.map = new Map();
    const st = C.solved();
    for (let i = 0, j; i < toks.length; i = j) {
      for (j = i + 1; j < toks.length && AXIS[toks[j].m] === AXIS[toks[i].m]; j++);
      let list = [{ st: C.clone(st), done: [], half: -1 }];
      for (let k = i; k < j; k++) {
        const t = toks[k];
        list = list.flatMap(v => (t.k === 2 ? [0, 1, -1, 2] : [0, t.k]).map(q => q ? { st: C.turn(C.clone(v.st), { m: t.m, k: q }), done: q === t.k ? [...v.done, k] : v.done, half: q === t.k ? v.half : k } : v));
      }
      for (const v of list) {
        const done = new Set([...Array(i).keys(), ...v.done]), key = keyOf(v.st), old = g.map.get(key);
        if (!old || done.size >= old.done.size) g.map.set(key, { done, half: v.half });
      }
      for (let k = i; k < j; k++) C.turn(st, toks[k]);
    }
    return g;
  }
  // スクランブルが替わっていたら、いまの形から判定し直す
  function ensure() {
    const s = A.scr();
    if (!guide || guide.scr !== s) { guide = build(s); evaluate(null); }
    return guide;
  }
  function evaluate(tok) {
    if (!cur || !guide || !guide.map) return;
    const k = keyOf(cur), hit = guide.map.get(k);
    guide.info = hit || null;
    if (hit) { guide.last = hit; guide.good = k; guide.off = []; }
    else if (tok && guide.good) guide.off.push(tok);
  }
  const isReady = g => !!(g.info && g.info.done.size === g.n);
  // 最後に合っていた形へ戻す手。戻せない・長すぎるときは null
  function undo(g) {
    if (!g.good) return null;
    const l = reduce(g.off); if (!l.length || l.length > UNDO_MAX) return null;
    const back = l.reverse().map(invert);
    return keyOf(C.apply(C.clone(cur), back)) === g.good ? back : null;
  }
  // 描き直さずに、スクランブルの字の見た目だけ替える
  function mark(info) {
    const l = document.querySelectorAll('.timer .scr .sg > span'); if (!l.length) return;
    let next = -1; if (info) { next = info.half >= 0 ? info.half : 0; if (info.half < 0) while (info.done.has(next)) next++; }
    l.forEach((el, i) => { el.classList.toggle('sm-done', !!info && info.done.has(i)); el.classList.toggle('sm-next', i === next); });
  }
  // 輪の中に出すもの。出すものがなければ null
  function view() {
    if (!A || A.U.view !== 0 || !A.canSplit()) return null;
    const R = A.R;
    if (R.ph === 1 || R.ph === 2 || R.insp) lost = false;   // 切れた知らせは、次の 1 本を始めるまで
    if (!conn) return lost && (R.ph === 3 || !R.ph) ? { hint: w(R.ph === 3 ? 'lostRun' : 'lost'), warn: true } : null;
    if (R.ph) return R.ph === 3 && R.smart ? { hint: '\u00a0' } : null;
    if (!cur) return { hint: w('reading') };
    const g = ensure(); if (!g.map) return null;
    const back = g.info ? null : undo(g);
    mark(g.info || (back ? g.last : null));
    if (isReady(g)) return { ready: true, hint: w(A.daily() ? 'readyDaily' : 'ready') };
    if (!g.info) return { hint: back ? w('undo')(back.map(t => t.t).join(' ')) : w('solveFirst'), warn: true };
    // 解いた直後で、まだ混ぜ始めていない間は、自己ベストなどの知らせを残す
    if (R.fresh && !g.info.done.size && g.info.half < 0) return null;
    const toks = C.parse(g.scr); let i = g.info.half; if (i < 0) { i = 0; while (g.info.done.has(i)) i++; }
    return { hint: w('next')(toks[i].t) };
  }

  // ---- 自動の計測 ----
  const canStart = () => !!conn && A.canSplit() && A.U.view === 0 && !A.U.modal && !A.R.ph && !A.daily();
  function begin(e, tok, start) {
    const R = A.R, n = now(), at = e.localTimestamp ?? e.timestamp;
    const sec = R.insp ? (n - R.i0) / 1000 : 0;
    Object.assign(R, { ph: 3, t0: Math.abs(n - at) < 3000 ? at : n, pen: sec > 17 ? 2 : sec > 15 ? 1 : 0, insp: false, pb: false, sp: [], smart: true });
    solve = { scr: A.scr(), start, log: [{ e, tok }], bottom: -1 };
    A.wake(true); progress(); A.tick(); A.syncBack();   // 画面に触れずに始まるので、「戻る」の段はここで積む
    if (keyOf(cur) === SOLVED) finish();
  }
  // 計測中の輪の色分けのための、おおよその区切り。確定値は止まってから計算し直す
  function progress() {
    const sp = A.R.sp; if (!sp) return;
    const k = keyOf(cur), at = ms(Math.max(0, now() - A.R.t0) / 1000);
    if (sp.length === 0 && NEED.some(n => fits(k, n[0]))) sp.push(at);
    if (sp.length === 1) { solve.bottom = NEED.findIndex(n => fits(k, n[1])); if (solve.bottom >= 0) sp.push(at); }
    if (sp.length === 2 && fits(k, NEED[solve.bottom][2])) sp.push(at);
  }
  // 手の時刻 (最初の手からのミリ秒)。キューブの時計は、まとめて届いても間隔がずれないので、端末の時計に直線で合わせて使う。
  // 合わせられなければ、端末が受けた時刻
  function timesOf(log) {
    const host = [];
    log.forEach((m, i) => { const v = m.e.localTimestamp ?? (i ? host[i - 1] : m.e.timestamp); host.push(i ? Math.max(v, host[i - 1]) : v); });
    const rel = host.map(v => v - host[0]), both = log.map((m, i) => ({ i, c: m.e.cubeTimestamp, l: m.e.localTimestamp })).filter(p => p.c != null && p.l != null);
    if (both.length < 2) return rel;
    const mc = both.reduce((a, p) => a + p.c, 0) / both.length, ml = both.reduce((a, p) => a + p.l, 0) / both.length;
    const vc = both.reduce((a, p) => a + (p.c - mc) ** 2, 0);
    let k = vc ? both.reduce((a, p) => a + (p.c - mc) * (p.l - ml), 0) / vc : 1; if (!(k > 0.9 && k < 1.1)) k = 1;
    // 時計の値がない手 (取り直した手) は、次の手の少し前か、前の手の少し後
    const c = log.map(m => m.e.cubeTimestamp);
    for (let i = c.length - 2; i >= 0; i--) if (c[i] == null && c[i + 1] != null) c[i] = c[i + 1] - 50;
    for (let i = 1; i < c.length; i++) if (c[i] == null) c[i] = c[i - 1] + 50;
    let top = 0; const f = c.map(v => (top = Math.max(top, (v - c[0]) * k)));
    const x = both[0].i, y = both[both.length - 1].i, span = host[y] - host[x];
    return Math.abs(f[y] - f[x] - span) > Math.max(500, span * 0.05) ? rel : f;
  }
  function finish() {
    const s = solve, R = A.R, live = R.sp; solve = null;
    let toks = s.log.map(m => m.tok), rel = timesOf(s.log), res = stages(s.start, toks);
    // 手が 1 つ抜けたときは、そろう 1 手と場所を後ろから探して埋める。最後の手なら、直前の手の少し後とする
    if (!res.solved) for (let at = toks.length; at >= 0; at--) {
      const q = QUARTERS.find(q => keyOf(C.apply(C.clone(s.start), [...toks.slice(0, at), q, ...toks.slice(at)])) === SOLVED);
      if (!q) continue;
      const last = s.log[s.log.length - 1].e, gap = Math.min(150, Math.max(0, now() - (last.localTimestamp ?? last.timestamp)));
      const when = at === rel.length ? rel[at - 1] + gap : ((rel[at - 1] || 0) + rel[at]) / 2;
      toks = [...toks.slice(0, at), q, ...toks.slice(at)]; rel = [...rel.slice(0, at), when, ...rel.slice(at)]; res = stages(s.start, toks); break;
    }
    const t = ms(rel[rel.length - 1] / 1000), x = { t, pen: R.pen || 0, at: Math.floor(Date.now() / 1000), scr: s.scr };
    if (res.solved) x.sp = res.at.slice(0, 3).map(i => i ? ms(rel[i - 1] / 1000) : 0);
    else if (live && live.length === 3) x.sp = live.map(v => Math.min(v, t));
    R.sp = null; R.smart = false; guide = null;   // 計測中は案内を追っていないので、作り直す
    keep(x, s.scr, toks, rel); A.record(x); A.syncBack();
  }
  // 計測中に画面を押した。3 手以内なら取り消し、それより多ければ DNF
  function press() {
    const R = A.R, s = solve; solve = null; R.smart = false; R.sp = null;
    if (!s) { R.ph = 0; return A.render(); }
    const toks = s.log.map(m => m.tok);
    if (htm(toks).length <= 3) {
      Object.assign(R, { ph: 0, stopT: now(), fresh: false, pb: false }); A.wake(false);
      const g = ensure(); if (g.map) { g.off = toks; g.good = keyOf(s.start); g.last = g.map.get(g.good) || null; g.info = g.map.get(keyOf(cur)) || null; }
      return A.render();
    }
    const x = { t: ms((now() - R.t0) / 1000), pen: 2, at: Math.floor(Date.now() / 1000), scr: s.scr };
    guide = null; keep(x, s.scr, toks, timesOf(s.log)); A.record(x);
  }

  // ---- つなぐ画面 ----
  function draw() {
    const cv = document.querySelector('#cnet'); if (!cv || !cur) return;
    const wd = Math.min(264, cv.parentElement.clientWidth - 8), h = wd * 3 / 4, r = Math.min(root.devicePixelRatio || 1, 3);
    cv.style.width = wd + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(wd * r); cv.height = Math.round(h * r);
    const ctx = cv.getContext('2d'); ctx.scale(r, r); C.drawNet(ctx, cur, wd / 12, 0, 0, A.stickers());
  }
  function mCube() {
    const esc = A.esc;
    if (conn) return `<div class="card"><div class="row"><span class="label">${w('name')}</span><b class="grow sm-name">${esc(info.name || '-')}</b></div><div class="row"><span class="label grow">${w('batt')}</span><span class="mono">${info.battery == null ? '-' : esc(info.battery) + '%'}</span></div></div>
      <div class="card" style="margin-top:12px"><div class="label" style="margin-bottom:8px">${w('state')}</div>${cur ? '<canvas id="cnet" role="img" aria-label="' + w('state') + '"></canvas>' : `<div class="small muted">${w('reading')}</div>`}</div>
      ${conn.capabilities.reset ? `<div class="small muted" style="margin:12px 0 6px">${w('wrong')}</div><button class="btn soft" data-a="cubeReset">${w('reset')}</button>` : ''}
      <button class="btn" data-a="cubeCut" style="margin-top:14px">${w('cut')}</button>`;
    if (ui.phase === 'busy' && ui.askMac) return `<form id="macform" novalidate><div class="label" style="margin-bottom:6px">${w('macT')}</div>
      <input id="macin" class="mono" value="${esc(ui.mac)}" placeholder="AA:BB:CC:DD:EE:FF" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false">
      <div class="small muted" style="margin-top:8px">${w('macNote')}</div>${ui.macBad ? `<div class="small" style="margin-top:6px;color:var(--red)">${w('macBad')}</div>` : ''}
      <div class="row" style="margin-top:12px"><button type="button" class="btn grow" data-a="close">${w('stop')}</button><button class="btn main grow">${w('ok')}</button></div></form>`;
    if (ui.phase === 'busy') return `<p class="muted" role="status" style="text-align:center">${esc(ui.status)}</p><button class="btn" data-a="close">${w('stop')}</button>`;
    return `<p role="status" style="text-align:center;color:var(--orange)">${ui.phase === 'failed' ? w('failed') : lost ? w('lost') : ''}</p>${ui.phase === 'failed' ? `<p class="small muted sm-err">${esc(ui.error)}</p>` : ''}<button class="btn main" data-a="cubeRetry">${w('retry')}</button>`;
  }

  // ---- ふり返り ----
  const button = (i, cls = 'pill') => has(A.S.times[i]) ? `<button class="${cls} rv" data-a="review" data-i="${i}">${w('review')}</button>` : '';
  const recordOf = x => x && readMoves().find(r => r.k === recKey(x));
  function analyze(rec) {
    const toks = C.parse(rec.m), rel = rec.t, res = stages(C.make(rec.s), toks), moves = htm(toks, res.at), n = toks.length;
    const when = i => i ? rel[i - 1] : 0, gap = i => i ? rel[i] - rel[i - 1] : 0;
    const steps = res.at.map((end, k) => {
      const from = k ? res.at[k - 1] : 0; if (!isFinite(from)) return null;
      const to = Math.min(end, n), count = moves.filter(m => m.from >= from && m.from < to).length, time = when(to) - when(from);
      let paused = 0; for (let i = from; i < to; i++) paused += Math.max(0, gap(i) - PAUSE);
      return { done: isFinite(end), time, count, paused };
    });
    const pauses = rel.map((_, i) => ({ i, v: gap(i) })).filter(p => p.v > PAUSE).sort((a, b) => b.v - a.v).slice(0, 3)
      .map(p => ({ v: p.v, step: res.at.findIndex(a => p.i < a), no: moves.findIndex(m => p.i <= m.to) }));
    let waste = 0; for (let i = 0; i + 1 < n; i++) if (toks[i].m === toks[i + 1].m && toks[i].k + toks[i + 1].k === 0) { waste++; i++; }
    return { toks, res, moves, steps, pauses, waste };
  }
  // 再生: 底の面が下に来るように持ち替えて見せる。速さは実際の間合いで、長い停止は 1 秒に縮める
  function playerOf(rec, a) {
    const tilt = TILT[a.res.b], held = C.facelets(C.apply(C.solved(), tilt)), name = {};
    held.forEach((face, f) => { name[FACES[face[4]]] = FACES[f]; });
    const toks = a.moves.map(m => tokOf(name[m.m], m.k === -1 ? 3 : m.k));
    const gaps = a.moves.map((m, j) => j ? (rec.t[m.to] - rec.t[a.moves[j - 1].to]) / 1000 : 0);
    const dur = gaps.map((g, j) => j ? Math.min(0.3, Math.max(0.08, g)) : 0.3), rest = gaps.map((g, j) => Math.max(0, Math.min(1, g) - dur[j]));
    return { base: C.apply(C.make(rec.s), tilt), toks, dur, rest };
  }
  function mReview() {
    const x = A.S.times[A.U.modal.i], rec = recordOf(x); if (!rec) return '';
    const a = analyze(rec), total = x.pen === 2 ? rec.t[rec.t.length - 1] / 1000 : x.t, names = A.STEPS(), colors = A.COLORS;
    const tps = (n, sec) => sec > 0 ? (n / sec).toFixed(2) : '—';
    return `<div class="stack">
      <div class="notes"><div class="note"><b>${w('time')}</b><span>${A.show(x)}</span></div><div class="note" style="--c:var(--blue)"><b>${w('moves')}</b><span>${a.moves.length}</span></div><div class="note" style="--c:var(--green)"><b>${w('tps')}</b><span>${tps(a.moves.length, total)}</span></div></div>
      <div class="card"><div class="rvt"><b>${w('stage')}</b><b>${w('time')}</b><b>${w('moves')}</b><b>${w('perSec')}</b><b>${w('paused')}</b>${a.steps.map((s, k) => `<span style="color:${colors[k]}">${names[k]}</span>${s && (s.done || s.count) ? `<i>${A.fmtT(s.time / 1000)}</i><i>${s.count}</i><i>${tps(s.count, s.time / 1000)}</i><i>${(s.paused / 1000).toFixed(2)}</i>` : '<i>—</i><i>—</i><i>—</i><i>—</i>'}`).join('')}</div></div>
      <div class="card"><div class="label">${w('long')}</div>${a.pauses.length ? a.pauses.map(p => `<button class="rvstop" data-a="rvJump" data-i="${p.no}"><span class="grow" style="color:${p.step < 0 ? 'var(--muted)' : colors[p.step]}">${w('before')(p.step < 0 ? '' : names[p.step], p.no + 1)}</span><b class="mono">${w('sec')((p.v / 1000).toFixed(2))}</b></button>`).join('') : `<div class="small muted" style="margin-top:4px">${w('noPause')}</div>`}
        <div class="row small" style="margin-top:10px"><span class="grow muted">${w('waste')}</span><b class="mono">${w('count')(a.waste)}</b></div></div>
      <div class="small muted">${w('note')}</div>
      <div id="rvplay"><div class="label">${w('replay')}</div><canvas id="cv" class="cube drag" data-v="cv"></canvas><div class="alg" id="algline" style="font-size:13px;margin-bottom:10px">${A.algHtml(playerOf(rec, a).toks)}</div>${A.playRow()}<div class="small muted" style="margin-top:6px">${w('replayNote')}</div></div></div>`;
  }

  const ACT = {
    cube() {
      if (A.R.ph || A.R.insp) return;
      A.U.modal = { type: 'cube' }; A.renderModal();
      if (conn) send('REQUEST_BATTERY'); else connect();
    },
    cubeRetry() { connect(); },
    cubeCut() { disconnect(); A.U.modal = null; A.render(); },
    cubeReset() {
      if (!conn || !confirm(w('resetAsk'))) return;
      conn.sendCommand({ type: 'REQUEST_RESET' }).then(() => { serialHi = null; lastMoveAt = -1e9; setTimeout(() => send('REQUEST_FACELETS'), 500); }).catch(() => alert(w('resetFail')));
    },
    review(i) {
      const rec = recordOf(A.S.times[i]); if (!rec) return;
      A.U.modal = { type: 'review', i }; A.player(playerOf(rec, analyze(rec)));
      A.renderModal(); A.paint(); document.querySelector('#modal').scrollTop = 0;
    },
    rvJump(i) { A.jump(i); document.querySelector('#rvplay').scrollIntoView({ block: 'nearest' }); }
  };
  // 画面を閉じたとき
  function closed(k) { if (k === 'cube') cancel(); if (k === 'review') A.setP(); }

  root.Smart = {
    init(a) {
      A = a; Object.assign(a.ACT, ACT);
      document.addEventListener('submit', e => { if (e.target.id === 'macform') { e.preventDefault(); submitMac(); } });
      document.addEventListener('input', e => { if (e.target.id === 'macin') ui.mac = e.target.value; });
    },
    usable: () => !!navigator.bluetooth, on: () => !!conn,
    modals: { cube: mCube, review: mReview }, titles: { cube: () => w('title'), review: () => w('review') },
    attach, view, press, draw, closed, has, button, fromFacelets
  };
})(window);
