// スマートキューブ: Bluetooth のキューブとつないで、スクランブルの案内、自動の計測、段階ごとの時刻、ふり返りを受けもつ。
// 画面のキューブ (傾き・持ち替え) は smartview.js、形の練習と苦手な形は smartdrill.js、ふり返りは smartcoach.js、グラフの画面の分析は smartstats.js、F2L で止まった場面は smartstops.js。
// 通信の部品 (smartcube.js) は重いので、つなぐときに初めて読み込む。
(root => {
  'use strict';
  const C = root.Cube;
  const FACES = 'URFDLB', AXIS = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 }, OPP = [3, 4, 5, 0, 1, 2];
  const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  // 底にする面を下へ持ってくる持ち替え (U R F D L B の順)
  const TILT = ['z2', 'z', "x'", '', "z'", 'x'];
  const KEY = 'kyuburu-moves', MAX = 300, RAW = 20, PAUSE = 600, UNDO_MAX = 8, REGRIP = 300;
  const now = () => performance.now();
  const ms = v => Math.round(v * 1000) / 1000;

  const W = {
    ja: { title: 'スマートキューブ', review: '分析', loading: '準備しています…', busy: 'つないでいます…', pick: 'キューブを選んでください', adv: '広告データを読んでいます…', verify: 'データを確かめています…', testing: a => `アドレスを試しています (${a})…`,
      stop: 'やめる', failed: 'つなげませんでした', retry: 'もう一度つなぐ', noLib: '部品を読み込めませんでした。通信できる所で、もう一度試してください', press: 'もう一度押してください', not3: '3×3 のキューブでつないでください',
      macT: 'MAC アドレスを入力してください', macNote: '自動で取れませんでした。Android の Chrome では、chrome://flags の「Experimental Web Platform features」を Enabled にすると自動で取れることがあります。手で調べるときは chrome://bluetooth-internals の Devices に出ます。', macBad: '2 桁ずつ 6 組 (例 AA:BB:CC:DD:EE:FF) で入力してください。', ok: '決定',
      name: '機器名', batt: '電池', state: 'いまの状態', wrong: '展開図が手もとのキューブと違うときは、キューブをそろえてから、下のボタンを押してください。', reset: 'そろった状態として覚え直す', left: 'しばらく離れていたので、\n接続を切りました', other: 'ほかのスマホにつながっていませんか？', resetAsk: 'キューブは本当にそろっていますか？ いまの状態を「そろった状態」としてキューブに覚えさせます。', resetFail: '覚え直せませんでした', cut: '接続を切る',
      reading: 'キューブを読んでいます', lost: 'キューブの接続が切れました', lostRun: '接続が切れました\n画面を押してストップ', ready: '回すとスタート', readyDaily: '自動では始まりません\n画面を押してスタート', noAuto: '自動では始まりません', stopDaily: '画面を押してストップ', dailyT: 'スマートキューブの自動スタートは使えません', daily: '今日の 1 問は、全員が同じ計り方です。画面を押してスタートし、そろったら画面を押して止めてください。スクランブルの案内は使えます。', next: m => `次の手 ${m}`, undo: m => `戻す: ${m}`, solveFirst: '一度そろえてから\n回し直してください',
            just: 'つながりました', mark: t => `${t} の分析を開く`, markBest: '（段階の最速が出ました）', low: n => `キューブの電池が\n残り ${n}% です`, cubeB: n => `キューブ（電池 ${n}%）` },
    en: { title: 'Smart cube', review: 'Analysis', loading: 'Getting ready…', busy: 'Connecting…', pick: 'Select your cube', adv: 'Reading advertisements…', verify: 'Verifying connection…', testing: a => `Testing address (${a})…`,
      stop: 'Cancel', failed: 'Could not connect', retry: 'Try again', noLib: 'Could not load the Bluetooth parts. Try again while online', press: 'Please press again', not3: 'Please connect a 3×3 cube',
      macT: 'Enter the MAC address', macNote: 'It could not be read automatically. In Chrome on Android, enabling "Experimental Web Platform features" in chrome://flags may help. You can look it up under Devices in chrome://bluetooth-internals.', macBad: 'Six pairs of characters, like AA:BB:CC:DD:EE:FF.', ok: 'OK',
      name: 'Device', batt: 'Battery', state: 'Current state', wrong: 'If this picture does not match your cube, solve the cube and press the button below.', reset: 'Remember this as solved', left: 'Disconnected while\nyou were away', other: 'Is it connected to another phone?', resetAsk: 'Is your cube really solved? It will remember the current state as solved.', resetFail: 'Could not reset', cut: 'Disconnect',
      reading: 'Reading the cube', lost: 'Cube disconnected', lostRun: 'Disconnected\nTap to stop', ready: 'Turn to start', readyDaily: 'No auto start here\nPress the screen', noAuto: 'No auto start here', stopDaily: 'Tap to stop', dailyT: 'Smart cube auto start is off here', daily: 'Everyone is timed the same way in the Daily: press the screen to start, and tap it when you are done. Scramble guidance still works.', next: m => `Next ${m}`, undo: m => `Undo: ${m}`, solveFirst: 'Solve the cube,\nthen scramble again',
            just: 'Connected', mark: t => `Analysis of ${t}`, markBest: ' (best step time yet)', low: n => `Cube battery is\ndown to ${n}%`, cubeB: n => `Cube (battery ${n}%)` }
  };
  let A = null;
  const w = k => W[A.lang()][k];
  const View = () => root.SmartView, Drill = () => root.SmartDrill, Coach = () => root.SmartCoach, Stats = () => root.SmartStats, Stops = () => root.SmartStops;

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
  // 傾きの生の値 (q) は大きいので、新しい 20 件にだけ残す
  const lighten = l => l.map((r, i) => { if (i < RAW || !r.q) return r; const { q, ...rest } = r; return rest; });
  function keep(x, scr, toks, rel, regrips, doubt, insp, raw) {
    const rec = { k: recKey(x), s: scr, m: toks.map(t => t.t).join(' '), t: rel.map(Math.round) };
    if (regrips) rec.r = regrips; if (raw) rec.q = raw; if (doubt) rec.x = 1;
    // 1 本ごとの要約は、結果を出したあとで作る
    if (Coach()) setTimeout(() => { Coach().keep(rec, insp); A.tick(); }, 0);   // 部分の最速が出せるようになるので描き直す
    let l = lighten([rec, ...readMoves().filter(r => r.k !== rec.k)].slice(0, MAX));
    // 書けなければ、まず要約を減らし、それでもだめなら古い手の記録から減らす
    while (l.length) { try { localStorage.setItem(KEY, JSON.stringify(l)); keys = new Set(l.map(r => r.k)); break; } catch (e) { if (!(Coach() && Coach().shrink())) l = l.slice(0, Math.floor(l.length * 0.8)); } }
    if (root.Backup) root.Backup.moved();   // 控えを使う人には、送り残しがあると覚えてもらう
  }
  addEventListener('storage', e => { if (e.key === KEY) keys = null; });

  // ---- 控えとファイルのための出し入れ (backup.js と app.js が使う) ----
  const atOf = r => +String(r.k).split('|')[1] || 0;
  // この端末の記録に、いまもあるタイムの鍵
  const alive = () => new Set(A.S.sess.flatMap(g => g.times.map(x => `${g.ev}|${x.at}|${Math.round(x.t * 1000)}`)));
  // いまもある記録の手を、新しい順に n 件まで
  function mine(n) { const l = readMoves(); if (!l.length) return l; const a = alive(); return l.filter(r => a.has(r.k)).slice(0, n); }
  // 分析が読める形かどうか
  function sound(r) {
    if (!r || typeof r.k !== 'string' || typeof r.s !== 'string' || typeof r.m !== 'string' || !Array.isArray(r.t) || !r.t.length || !r.t.every(Number.isFinite)) return false;
    if (r.r !== undefined && !(Array.isArray(r.r) && r.r.every(v => Array.isArray(v) && Number.isFinite(v[0])))) return false;
    return C.parse(r.m).length === r.t.length;
  }
  // ほかの端末やファイルの手の記録を合わせて、足した数を返す。記録にないタイムの分 (消したもの) は入れない
  function merge(list) {
    if (!Array.isArray(list) || !list.length) return 0;
    const old = readMoves(), have = new Set(old.map(r => r.k)), a = alive();
    const add = list.filter(r => sound(r) && a.has(r.k) && !have.has(r.k) && have.add(r.k)).sort((x, y) => atOf(y) - atOf(x));
    // 書けなければ足す分を減らす。手元の記録や要約を、取り込みのために削ることはしない
    for (let n = add.length; n; n = Math.floor(n / 2)) {
      const fresh = new Set(add.slice(0, n)), l = [...old, ...fresh].sort((x, y) => atOf(y) - atOf(x)).slice(0, MAX), got = l.filter(r => fresh.has(r)).length;
      if (!got) return 0;
      try { localStorage.setItem(KEY, JSON.stringify(lighten(l))); } catch (e) { continue; }
      keys = new Set(l.map(r => r.k)); if (Coach()) Coach().catchUp();
      if ((A.U.view === 1 || A.U.view === 2) && A.calm()) A.render();
      return got;
    }
    return 0;
  }

  // ---- 接続 ----
  let conn = null, sub = null, cur = null, serialHi = null, lastMoveAt = -1e9, askTimer = 0, lost = false;
  let info = { name: '', battery: null }, ui = { phase: 'off', status: '', error: '', askMac: false, mac: '', macBad: false, just: false }, attempt = 0, macResolve = null, loading = null;
  let battTimer = 0, lowShown = false, lowPending = false, lowUntil = 0, holdTimer = 0, autoAt = -1e9;
  const BATT_EVERY = 5 * 60 * 1000, HOLD = 60 * 1000;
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
      macDone(null);
      const shown = inModal('cube'); ui.just = shown; attach(c);
      // つながったことを短く見せて、画面を閉じる
      if (shown) setTimeout(() => { if (conn !== c || !ui.just) return; ui.just = false; if (inModal('cube')) { A.ACT.close(); A.syncBack(); } }, 1000);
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
    clearTimeout(askTimer); clearInterval(battTimer); sub = null; conn = null; cur = null; guide = null; solve = null; serialHi = null; lastMoveAt = -1e9;
    lowShown = lowPending = false; lowUntil = 0;
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; A.wake(false, 'turn'); }
    if (View()) View().reset(); if (Drill()) Drill().reset();
  }
  // つないだ相手を受けもつ。試験では、events$.subscribe と sendCommand を持つものを渡す
  function attach(c) {
    drop(); conn = c; lost = false; ui.phase = 'on'; leftPending = false; leftUntil = 0;
    if (document.hidden) setTimeout(recount);
    info = { name: String(c.deviceName || ''), battery: null };
    const caps = c.capabilities || {};
    cur = caps.facelets ? null : C.solved();
    sub = c.events$.subscribe({ next: e => { if (conn === c) onEvent(e); }, error: () => { if (conn === c) onLost(); }, complete: () => { if (conn === c) onLost(); } });
    if (View()) View().attach(caps);
    if (caps.battery) battTimer = setInterval(() => send('REQUEST_BATTERY'), BATT_EVERY);
    refresh();
    // つなぐ途中で届いた分は受け取れないので、ここでたずねる
    (async () => { for (const [type, ok] of [['REQUEST_HARDWARE', caps.hardware], ['REQUEST_FACELETS', caps.facelets], ['REQUEST_BATTERY', caps.battery]]) if (ok && conn === c) await send(type); })();
    if (caps.facelets) askTimer = setTimeout(() => { if (conn === c && !cur) send('REQUEST_FACELETS'); }, 1500);   // 返事がなかったときに、もう一度
  }
  function disconnect() {
    const c = conn; drop(); lost = false; ui.phase = 'off'; ui.just = false;
    if (c && c.disconnect) c.disconnect().catch(() => {});
  }
  // 切り忘れを防ぐ: つないだまま画面が隠れて 3 分たったら切る。数えるのは隠れている間だけで、戻ったら 0 から。
  // 隠れている間に回されても延ばさない (もう 1 人が回しているだけのことがある)。
  // 隠れている間はタイマーが遅れることがあるので、戻ったときにも経った時間で判断する
  const LEFT = 3 * 60 * 1000;
  let hiddenAt = 0, leftTimer = 0, leftPending = false, leftUntil = 0, drilling = false;
  // 下見・計測の最中か。形の練習は、隠れる前から計っていたものだけを数える (隠れてから回された分は数えない)
  const measuring = () => !!(A.R.ph || A.R.insp || A.manual() || drilling && Drill().busy());
  function recount() {
    clearTimeout(leftTimer); hiddenAt = document.hidden ? Date.now() : 0; drilling = !!(Drill() && Drill().busy());
    if (hiddenAt && conn) leftTimer = setTimeout(leftAlone, LEFT);
  }
  function leftAlone() {
    clearTimeout(leftTimer); if (!conn || !hiddenAt || Date.now() - hiddenAt < LEFT) return;
    if (measuring()) { leftTimer = setTimeout(leftAlone, 30000); return; }   // 下見と計測の間は切らない。終わったら ended が数え直す
    const practising = inModal('case');
    disconnect(); leftPending = true; if (practising) A.render0(); else refresh();
  }
  // 1 本が終わった。まだ隠れていたら、そこから数え直す
  const ended = () => { if (hiddenAt) recount(); };
  function watch() {
    if (document.hidden) return recount();
    leftAlone(); clearTimeout(leftTimer); hiddenAt = 0;
    if (leftPending) A.tick();   // 戻ったときに、切ったことを知らせる
  }
  // 意図しない切断。計測中なら時計はそのまま動かして、画面を押して止める
  function onLost() {
    if (timing()) { A.R.smart = false; A.R.sp = null; }
    const practising = inModal('case');
    drop(); lost = true; ui.phase = 'off'; ui.just = false; if (practising) A.render0(); else refresh();
  }
  function onEvent(e) {
    if (e.type === 'MOVE') onMove(e);
    else if (e.type === 'FACELETS') onFacelets(e);
    else if (e.type === 'GYRO') { if (View()) View().gyro(e); }
    else if (e.type === 'BATTERY') onBattery(e.batteryLevel);
    else if (e.type === 'DISCONNECT') onLost();
  }
  // serial が、いまの形にもう入っているものか (下 8 桁で比べる。取り直した手は 8 桁で来る)
  const behind = (a, b) => ((a - b) & 255) >= 128;
  function onMove(e) {
    const tok = C.parse(e.move)[0]; if (!tok) return;
    root.dispatchEvent(new Event('kyuburu:turn'));
    lastMoveAt = now();
    // 回している間は画面を消さない (最後の手から 1 分)。計測の分とは別に持つ
    A.wake(true, 'turn'); clearTimeout(holdTimer); holdTimer = setTimeout(() => A.wake(false, 'turn'), HOLD);
    clearTimeout(askTimer); if (conn.capabilities.facelets) askTimer = setTimeout(() => send('REQUEST_FACELETS'), 300);
    const seen = e.serial != null && serialHi != null && (((e.serial - serialHi) & 255) === 0 || behind(e.serial, serialHi));
    const turn = () => { if (!seen) { C.turn(cur, tok); if (e.serial != null) serialHi = e.serial; if (View()) View().moved(tok); } };
    if (timing()) {
      turn(); solve.log.push({ e, tok }); progress();
      if (keyOf(cur) === SOLVED) finish();
      return;
    }
    if (!cur) return;
    const g = ensure();
    if (!seen && canStart() && isReady(g)) { const start = C.clone(cur); turn(); return begin(e, tok, start); }
    A.R.sweep = 0; A.R.lap = null;   // 次を回し始めたら、そろった直後の動きはすぐ終える
    turn(); if (!seen) { evaluate(tok); if (View()) View().scrambled(g); if (Drill()) Drill().moved(e, tok); }
    if (inModal('cube')) draw(); else A.tick();
  }
  function onBattery(level) {
    info.battery = level;
    if (level <= 20 && !lowShown) lowShown = lowPending = true;
    paintBattery();
    if (inModal('cube')) A.renderModal(); else A.tick();
  }
  // 下の「キューブ」のボタンに出す、電池の絵と読み上げる言葉
  const cell = n => `<i class="bat${n <= 20 ? ' low' : n <= 40 ? ' mid' : ''}" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, n))}%"></i></i>`;
  const battery = () => conn && info.battery != null ? { html: cell(+info.battery), label: w('cubeB')(+info.battery) } : null;
  function paintBattery() {
    const b = document.querySelector('#view [data-a="cube"]'), v = battery(); if (!b || !v) return;
    const old = b.querySelector('.bat'); if (old) old.remove();
    b.insertAdjacentHTML('beforeend', v.html); b.setAttribute('aria-label', v.label);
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
    if (View()) View().synced();
    if (timing()) {
      progress();
      if (k === SOLVED) finish();   // 手が抜けていても、そろったら止める
      return;
    }
    ensure(); evaluate(null); if (Drill()) Drill().synced();
    if (inModal('cube')) draw(); else A.tick();
  }

  // ---- スクランブルの案内 ----
  // 正しく回している途中の形をすべて作っておく。向かい合う面の続きはどちらが先でもよく、2 回転は途中も数える
  function build(scr) {
    const toks = C.parse(scr), g = { scr, n: toks.length, map: null, info: null, last: null, good: null, off: [] };
    if (!toks.length || toks.length !== scr.trim().split(/\s+/).length || toks.some(t => !(t.m in AXIS))) return g;
    g.map = mapOf(C.solved(), toks);
    return g;
  }
  // start から toks を回していく途中の形 → 済んだ手 (done) と、2 回転の途中の手 (half)
  function mapOf(start, toks) {
    const map = new Map(), st = C.clone(start);
    for (let i = 0, j; i < toks.length; i = j) {
      for (j = i + 1; j < toks.length && AXIS[toks[j].m] === AXIS[toks[i].m]; j++);
      let list = [{ st: C.clone(st), done: [], half: -1 }];
      for (let k = i; k < j; k++) {
        const t = toks[k];
        list = list.flatMap(v => (t.k === 2 ? [0, 1, -1, 2] : [0, t.k]).map(q => q ? { st: C.turn(C.clone(v.st), { m: t.m, k: q }), done: q === t.k ? [...v.done, k] : v.done, half: q === t.k ? v.half : k } : v));
      }
      for (const v of list) {
        const done = new Set([...Array(i).keys(), ...v.done]), key = keyOf(v.st), old = map.get(key);
        if (!old || done.size >= old.done.size) map.set(key, { done, half: v.half });
      }
      for (let k = i; k < j; k++) C.turn(st, toks[k]);
    }
    return map;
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
  function undo(g, st = cur) {
    if (!g.good) return null;
    const l = reduce(g.off); if (!l.length || l.length > UNDO_MAX) return null;
    const back = l.reverse().map(invert);
    return keyOf(C.apply(C.clone(st), back)) === g.good ? back : null;
  }
  // 描き直さずに、スクランブルの字の見た目だけ替える
  function mark(info) {
    const l = document.querySelectorAll('.timer .scr .sg > span'); if (!l.length) return;
    let next = -1; if (info) { next = info.half >= 0 ? info.half : 0; if (info.half < 0) while (info.done.has(next)) next++; }
    l.forEach((el, i) => { el.classList.toggle('sm-done', !!info && info.done.has(i)); el.classList.toggle('sm-next', i === next); });
  }
  // 輪の中に出すもの。出すものがなければ null
  function view() {
    if (View()) View().ping();   // 計測の前後で、画面のキューブの置き場所が替わる
    if (!A || A.U.view !== 0 || !A.canSplit()) return null;
    const v = base(), R = A.R;
    // 離れていて切ったことは、戻ったときに短く出す (意図しない切断の知らせとは別)
    if (leftPending && !document.hidden && !R.ph && !R.insp && !A.U.modal) { leftPending = false; leftUntil = now() + 5000; setTimeout(A.tick, 5100); }
    if (!conn && now() < leftUntil && !R.ph && !R.insp) return { hint: w('left'), warn: true };
    // 電池が少ない知らせは、接続ごとに 1 回だけ、手が空いているときに短く出す
    if (lowPending && conn && !R.ph && !R.insp && !A.U.modal) { lowPending = false; lowUntil = now() + 5000; setTimeout(A.tick, 5100); }
    if (conn && now() < lowUntil && !R.ph && !R.insp) return { ...v, hint: w('low')(info.battery), warn: true };
    return v;
  }
  function base() {
    const R = A.R;
    if (R.ph === 1 || R.ph === 2 || R.insp) lost = false;   // 切れた知らせは、次の 1 本を始めるまで
    if (!conn) return lost && (R.ph === 3 || !R.ph) ? { hint: w(R.ph === 3 ? 'lostRun' : 'lost'), warn: true } : null;
    if (R.ph) return R.ph === 3 && R.smart ? { hint: '\u00a0' } : R.ph === 3 && !R.sp && A.daily() ? { hint: w('stopDaily') } : null;
    if (!cur) return { hint: w('reading') };
    const g = ensure(); if (!g.map) return null;
    const back = g.info ? null : undo(g);
    mark(g.info || (back ? g.last : null));
    // 今日の 1 問で、始まると思って回してしまったとき。戻す手と一緒に、自動では始まらないことを出す
    if (isReady(g)) g.was = true;
    const no = A.daily() && g.was ? w('noAuto') + '\n' : '';
    if (isReady(g)) return { ready: true, hint: w(A.daily() ? 'readyDaily' : 'ready') };
    if (!g.info) return { hint: no + (back ? w('undo')(back.map(t => t.t).join(' ')) : w('solveFirst')), warn: true };
    // 解いた直後で、まだ混ぜ始めていない間は、自己ベストなどの知らせを残す
    if (R.fresh && !g.info.done.size && g.info.half < 0) return null;
    const toks = C.parse(g.scr); let i = g.info.half; if (i < 0) { i = 0; while (g.info.done.has(i)) i++; }
    return { hint: w('next')(toks[i].t) };
  }

  // ---- 自動の計測 ----
  const canStart = () => !!conn && A.canSplit() && A.U.view === 0 && !A.U.modal && !A.R.ph && !A.daily();
  function begin(e, tok, start) {
    const R = A.R, n = now(), at = e.localTimestamp ?? e.timestamp;
    const sec = R.insp ? (n - R.i0) / 1000 : 0, insp = R.insp ? n - R.i0 : null;
    Object.assign(R, { ph: 3, t0: Math.abs(n - at) < 3000 ? at : n, pen: sec > 17 ? 2 : sec > 15 ? 1 : 0, insp: false, pb: false, sp: [], smart: true });
    solve = { scr: A.scr(), start, log: [{ e, tok }], bottom: -1, insp };
    if (View()) View().solveStart(tok);
    A.wake(true); progress(); A.tick(); A.syncBack();   // 画面に触れずに始まるので、「戻る」の段はここで積む
    if (keyOf(cur) === SOLVED) finish();
  }
  // 画面を押して (離して) 始めた計測。スクランブルの形になっていれば、そろった所で自動で止める
  function handStart() {
    if (!conn || !cur || !A.canSplit() || A.U.view !== 0 || A.daily()) return;
    const g = ensure(); if (!g.map || !isReady(g)) return;
    Object.assign(A.R, { sp: [], smart: true });
    solve = { scr: A.scr(), start: C.clone(cur), log: [], bottom: -1, hand: true, insp: A.R.ins };
    if (View()) View().solveStart();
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
  const hostOf = m => m.e.localTimestamp ?? m.e.timestamp;
  // 始まりからのミリ秒。手で始めた計測は、押して離した時刻が 0。キューブで始めた計測は、最初の手が 0
  function relOf(s) {
    const rel = timesOf(s.log); if (!s.hand || !rel.length) return rel;
    const off = Math.max(0, hostOf(s.log[0]) - A.R.t0); return rel.map(v => v + off);
  }
  // 手が 1 つ抜けたときは、そろう 1 手と場所を後ろから探して埋める。最後の手なら、直前の手の少し後とする
  function fill(start, toks, rel, last, done) {
    if (done(C.apply(C.clone(start), toks))) return { toks, rel, filled: false };
    for (let at = toks.length; at >= 0; at--) {
      const q = QUARTERS.find(q => done(C.apply(C.clone(start), [...toks.slice(0, at), q, ...toks.slice(at)])));
      if (!q) continue;
      const gap = Math.min(150, Math.max(0, now() - (last.localTimestamp ?? last.timestamp)));
      const when = at === rel.length ? (rel[at - 1] || 0) + gap : ((rel[at - 1] || 0) + rel[at]) / 2;
      return { toks: [...toks.slice(0, at), q, ...toks.slice(at)], rel: [...rel.slice(0, at), when, ...rel.slice(at)], filled: true };
    }
    return { toks, rel, filled: false };
  }
  // 持ち替えを、手の時刻と同じ数え方にする。傾きのない機種は null
  const zeroOf = s => s.hand || !s.log.length ? A.R.t0 : hostOf(s.log[0]);
  const regripsOf = (s, list) => { if (!list) return null; const zero = zeroOf(s); return list.map(([at, name]) => [Math.max(0, Math.round(at - zero)), name]); };
  const stamp = () => Math.floor(Date.now() / 1000);
  function finish() {
    const s = solve, R = A.R, live = R.sp, turned = View() && View().solveEnd(); solve = null; autoAt = now();
    if (!s.log.length) {   // 手が 1 つも届かなかった (状態の知らせだけでそろった)
      R.sp = null; R.smart = false; guide = null; A.record({ t: ms((now() - R.t0) / 1000), pen: R.pen || 0, at: stamp(), scr: s.scr }); return A.syncBack();
    }
    const got = fill(s.start, s.log.map(m => m.tok), relOf(s), s.log[s.log.length - 1].e, st => keyOf(st) === SOLVED), { toks, rel } = got, res = stages(s.start, toks);
    const t = ms(rel[rel.length - 1] / 1000), x = { t, pen: R.pen || 0, at: stamp(), scr: s.scr };
    if (res.solved) x.sp = res.at.slice(0, 3).map(i => i ? ms(rel[i - 1] / 1000) : 0);
    else if (live && live.length === 3) x.sp = live.map(v => Math.min(v, t));
    R.sp = null; R.smart = false; guide = null;   // 計測中は案内を追っていないので、作り直す
    const doubt = got.filled || !res.solved;   // 手が抜けていて、段階の区切りが怪しい
    keep(x, s.scr, toks, rel, regripsOf(s, turned), doubt, s.insp, View() && View().raw(zeroOf(s)));
    A.record(x, true); if (x.sp) A.sweep(); A.syncBack();   // 輪の目盛りと段階の色は、app.js が一緒に灯す
  }
  // 計測中に画面を押した。手で始めた計測はその場で止める。キューブで始めた計測は、3 手以内なら取り消し、それより多ければ DNF
  function press() {
    const R = A.R, s = solve; solve = null; R.smart = false; R.sp = null;
    if (!s) { R.ph = 0; return A.render(); }
    const turned = View() && View().solveEnd(), toks = s.log.map(m => m.tok);
    if (!s.hand && htm(toks).length <= 3) {
      Object.assign(R, { ph: 0, stopT: now(), fresh: false, pb: false }); A.wake(false);
      const g = ensure(); if (g.map) { g.off = toks; g.good = keyOf(s.start); g.last = g.map.get(g.good) || null; g.info = g.map.get(keyOf(cur)) || null; }
      return A.render();
    }
    const x = { t: ms((now() - R.t0) / 1000), pen: s.hand ? R.pen || 0 : 2, at: stamp(), scr: s.scr };
    guide = null; if (toks.length) keep(x, s.scr, toks, relOf(s), regripsOf(s, turned), keyOf(C.apply(C.clone(s.start), toks)) !== SOLVED, s.insp); A.record(x, true);
  }

  // ---- つなぐ画面 ----
  function draw() {
    const cv = document.querySelector('#cnet'); if (!cv || !cur) return;
    const wd = Math.min(264, cv.parentElement.clientWidth - 8), h = wd * 3 / 4, r = Math.min(root.devicePixelRatio || 1, 3);
    cv.style.width = wd + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(wd * r); cv.height = Math.round(h * r);
    const ctx = cv.getContext('2d'); ctx.scale(r, r); C.drawNet(ctx, cur, wd / 12, 0, 0, A.stickers(), A.netStyle());
  }
  function mCube() {
    const esc = A.esc;
    if (conn && ui.just) return `<p class="sm-just" role="status">${w('just')}</p><p class="muted small sm-err">${esc(info.name)}</p>`;
    if (conn) return `<div class="card"><div class="row"><span class="label">${w('name')}</span><b class="grow sm-name">${esc(info.name || '-')}</b></div><div class="row"><span class="label grow">${w('batt')}</span>${info.battery == null ? '' : cell(+info.battery)}<span class="mono">${info.battery == null ? '-' : esc(info.battery) + '%'}</span></div><button class="btn" data-a="cubeCut" style="margin-top:10px;min-height:44px">${w('cut')}</button></div>
      ${View() ? View().panel() : ''}
      <div class="card" style="margin-top:12px"><div class="label" style="margin-bottom:8px">${w('state')}</div>${cur ? '<canvas id="cnet" role="img" aria-label="' + w('state') + '"></canvas>' : `<div class="small muted">${w('reading')}</div>`}</div>
      ${conn.capabilities.reset ? `<div class="small muted" style="margin:12px 0 6px">${w('wrong')}</div><button class="btn soft" data-a="cubeReset">${w('reset')}</button>` : ''}`;
    if (ui.phase === 'busy' && ui.askMac) return `<form id="macform" novalidate><div class="label" style="margin-bottom:6px">${w('macT')}</div>
      <input id="macin" class="mono" value="${esc(ui.mac)}" placeholder="AA:BB:CC:DD:EE:FF" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false">
      <div class="small muted" style="margin-top:8px">${w('macNote')}</div>${ui.macBad ? `<div class="small" style="margin-top:6px;color:var(--red)">${w('macBad')}</div>` : ''}
      <div class="row" style="margin-top:12px"><button type="button" class="btn grow" data-a="close">${w('stop')}</button><button class="btn main grow">${w('ok')}</button></div></form>`;
    if (ui.phase === 'busy') return `<p class="muted" role="status" style="text-align:center">${esc(ui.status)}</p><button class="btn" data-a="close">${w('stop')}</button>`;
    return `<p role="status" style="text-align:center;color:var(--orange)">${ui.phase === 'failed' ? w('failed') : lost ? w('lost') : ''}</p>${ui.phase === 'failed' ? `<p class="small muted sm-err">${esc(ui.error)}</p>` : ''}${(ui.phase === 'failed' ? ui.error !== w('not3') : lost) ? `<p class="small muted" style="text-align:center">${w('other')}</p>` : ''}<button class="btn main" data-a="cubeRetry">${w('retry')}</button>`;
  }

  // ---- ふり返り ----
  // 分析の印のきらめき (4 つ角の星)。small は小さい星も添える。ボタンは大きい星だけなので、その分に切りつめる
  const star = small => `<svg class="sm-star" viewBox="${small === undefined ? '.5 2.5 12 12' : '0 0 16 16'}" aria-hidden="true"><path d="M6.5 2.5C7.2 6.8 8.2 7.8 12.5 8.5 8.2 9.2 7.2 10.2 6.5 14.5 5.8 10.2 4.8 9.2.5 8.5 4.8 7.8 5.8 6.8 6.5 2.5Z"/>${small ? '<path d="M13 .8c.3 1.8.7 2.2 2.5 2.5-1.8.3-2.2.7-2.5 2.5-.3-1.8-.7-2.2-2.5-2.5 1.8-.3 2.2-.7 2.5-2.5Z"/>' : ''}</svg>`;
  const button = (i, cls = 'pill') => has(A.S.times[i]) ? `<button class="${cls} rv" data-a="review" data-i="${i}">${star()}${w('review')}</button>` : '';
  const recordOf = x => x && readMoves().find(r => r.k === recKey(x));
  // 手の番号 from から to の手前まで。考えた = 最初の手までの間 + 途中で 0.6 秒を超えて止まった分、回した = 残り
  function span(rel, from, to) {
    if (to <= from) return { total: 0, think: 0, exec: 0 };
    const start = from ? rel[from - 1] : 0, total = rel[to - 1] - start; let think = rel[from] - start;
    for (let i = from + 1; i < to; i++) think += Math.max(0, rel[i] - rel[i - 1] - PAUSE);
    return { total, think, exec: total - think };
  }
  function analyze(rec) {
    const toks = C.parse(rec.m), rel = rec.t, res = stages(C.make(rec.s), toks), moves = htm(toks, res.at), n = toks.length;
    const gap = i => i ? rel[i] - rel[i - 1] : 0;
    const steps = res.at.map((end, k) => {
      const from = k ? res.at[k - 1] : 0; if (!isFinite(from)) return null;
      const to = Math.min(end, n), count = moves.filter(m => m.from >= from && m.from < to).length;
      return { done: isFinite(end), count };
    });
    const pauses = rel.map((_, i) => ({ i, v: gap(i) })).filter(p => p.v > PAUSE).sort((a, b) => b.v - a.v).slice(0, 3)
      .map(p => ({ v: p.v, step: res.at.findIndex(a => p.i < a), no: moves.findIndex(m => p.i <= m.to) }));
    let waste = 0; for (let i = 0; i + 1 < n; i++) if (toks[i].m === toks[i + 1].m && toks[i].k + toks[i + 1].k === 0) { waste++; i++; }
    return { toks, res, moves, steps, pauses, waste };
  }
  // 持ち替えの回数と、持ち替えをはさんだ手と手の間のうち 0.3 秒を超えた分
  function regripStats(rec, a) {
    if (!Array.isArray(rec.r)) return null;
    const by = [0, 0, 0, 0], gaps = new Set();
    for (const [at] of rec.r) {
      let i = rec.t.findIndex(v => v > at); if (i < 0) i = rec.t.length;
      const k = a.res.at.findIndex(end => i < end); by[k < 0 ? 3 : k]++;
      if (i > 0 && i < rec.t.length) gaps.add(i);
    }
    let paused = 0; for (const i of gaps) paused += Math.max(0, rec.t[i] - rec.t[i - 1] - REGRIP);
    return { n: rec.r.length, by, paused };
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
  // ふり返りの画面と分析は smartcoach.js
  // 開いている 1 本: いまの仕分けの何番目か (i)、ほかの仕分けの記録そのもの (x)
  const reviewed = () => A.U.modal.x || A.S.times[A.U.modal.i];
  function mReview() {
    const x = reviewed(), rec = recordOf(x); return rec ? Coach().page(rec, analyze(rec), x) : '';
  }
  function openReview(x, at) {
    const rec = recordOf(x); if (!rec) return;
    if (Coach()) Coach().closed();
    if (Stops()) Stops().closed();
    A.pause(); A.U.modal = { type: 'review', ...at };   // 再生の材料は、「手順の再生」を開いたときに作る
    A.renderModal(); A.paint(); document.querySelector('#modal').scrollTop = 0;
  }
  // 「止まった場面」を開いているときの、その 1 本
  const stopped = () => Stops() && A.U.modal && A.U.modal.stops ? recordOf(reviewed()) : null;
  function reviewTitle() {
    const rec = stopped(), t = rec && Stops().title(rec, reviewed());
    return t || (Coach() && reviewed() ? Coach().title(reviewed()) : w('review'));
  }
  // 計測の画面のボタンを、直前の 1 本のひとことにする。解き終わりの表示を遅らせないように、描いたあとで数える
  function oneLine() {
    const el = document.querySelector('.timer .pen .rv'); if (!el || el.dataset.said) return;
    el.dataset.said = '1';
    requestAnimationFrame(() => setTimeout(() => { if (el.isConnected && Coach() && A.S.times[0]) Coach().oneLine(el, A.S.times[0]); }));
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
    review(i) { openReview(A.S.times[i], { i }); }
  };
  // 画面を閉じたとき
  function closed(k) { if (k === 'cube') { cancel(); ui.just = false; } if (k === 'review') { if (Coach()) Coach().closed(); if (Stops()) Stops().closed(); A.setP(); } if (k === 'case' && Drill()) Drill().close(); }

  // smartview.js、smartdrill.js、smartcoach.js、smartstats.js が使うもの
  const core = { C, FACES, AXIS, NEED, TILT, NORMALS, POS, PAUSE, htm, span, readMoves, analyze, playerOf, regripStats, SOLVED, keyOf, fits, stages, reduce, invert, tokOf, mapOf, undo, timesOf, fill, recKey: x => recKey(x), lang: () => A.lang(), get app() { return A; }, get cur() { return cur; }, get conn() { return conn; } };
  root.Smart = {
    // 今日の 1 問に挑戦する前の説明。キューブをつないでいるときだけ、自動では始まらないことを出す
    dailyNote: ev => conn && (ev === '333' || ev === '333oh') ? `<div class="card small sm-daily" style="--c:var(--orange);margin:10px 0"><b>${w('dailyT')}</b><br>${w('daily')}</div>` : '',
    skipped: (x, k) => !!Coach() && Coach().skipped(x, k),   // 飛ばした OLL・PLL か
    init(a) {
      A = a; Object.assign(a.ACT, ACT);
      if (View()) View().init(a); if (Drill()) Drill().init(a); if (Coach()) Coach().init(a); if (Stats()) Stats().init(a); if (Stops()) Stops().init(a);
      document.addEventListener('visibilitychange', watch);
      document.addEventListener('submit', e => { if (e.target.id === 'macform') { e.preventDefault(); submitMac(); } });
      document.addEventListener('input', e => { if (e.target.id === 'macin') ui.mac = e.target.value; });
    },
    core,
    usable: () => !!navigator.bluetooth, on: () => !!conn,
    // 自動で止まった直後の「止めるつもりの」ひと押しは受けない
    justStopped: () => now() - autoAt < 1200,
    modals: { cube: mCube, review: mReview }, titles: { cube: () => w('title'), review: reviewTitle },
    // 上の帯の左右に足すもの、「戻る」で戻る段の数と、1 段戻る (戻れなければ false)
    side: k => { const rec = k === 'review' && stopped(); return rec ? Stops().side(rec) : null; },
    depth: () => Stops() ? Stops().depth() : 0, back: () => !!Stops() && Stops().back(),
    attach, view, press, draw, ended, closed, has, button, oneLine, fromFacelets, handStart, battery, mine, merge,
    // 仕分けを選ばずに、記録の分析を開く
    open: (x, stops) => openReview(x, stops ? { x, stops } : { x }),
    markLabel: (time, best) => w('mark')(time) + (best ? w('markBest') : ''), star,
    // 記録の画面の小さい星: 段階の自己最速が出た回かを答える関数
    sparkles: () => Coach() ? Coach().sparkles() : () => false,
    // 画面のキューブと形の練習 (つないでいなければ、何も足さない)
    liveOn: () => !!(conn && View() && View().on()),
    liveNone: () => !!(conn && View() && View().none()),
    liveDraw: () => View().draw(true),
    // 直前の 1 本で出た部分の最速 (なければ null)
    best: x => Coach() ? Coach().badge(x) : null,
    // グラフの画面の「解き方」(使える記録がなければ null)
    stats: () => Stats() ? Stats().view() : null, statsPaint: () => { if (Stats()) Stats().paint(); if (Coach()) Coach().paint(); },
    timingCanvas: () => conn && View() ? View().timingCanvas() : '',
    drill: (step, i) => Drill() ? Drill().panel(step, i) : '',
    weak: step => Drill() ? Drill().weak(step) : '',
    fastest: step => Drill() ? Drill().fastest(step) : null,
    caseLine: (step, i) => Drill() ? Drill().line(step, i) : ''
  };
})(window);
