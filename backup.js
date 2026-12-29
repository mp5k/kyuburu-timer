// 記録の控え: 使うと決めた人の記録を、まとめてサーバーにも置く。戻すときは引き継ぎコード (daily.js) かパスキーを使う。
// パスキーには、引き継ぎコードと同じ合言葉を利用者の番号 (user.id) として入れておく。取り出すには端末の本人確認が要り、サーバーには何も置かない。
// 控えは端末ごとに 1 つ。空の新しい端末や、もう 1 台の端末が、ほかの端末の控えを上書きすることはない。
// 同じ合言葉の端末どうしは、開いたときにお互いの控えを合わせる。合わせ方は store.js の sync。
// スマートキューブの 1 手ごとの記録は、タイムとは別に控える (新しい 100 件まで)。合わせ方は smart.js の merge。
(root => {
  'use strict';
  // 続けて計っている間は 3 分ぶんをまとめて送る (サーバーの負担を減らすため)。画面を離れたときは、その場で送る
  const KEY = 'kyuburu-backup-v1', GAP = 180000;
  // 手の記録を送る数と、送る文字数の上限 (サーバーの上限 200000 より少し下)
  const SENT = 100, ROOM = 190000;
  const X = {
    ja: {
      t: '記録の控え', off: '記録（スマートキューブの 1 手ごとの記録も）をサーバーにも自動で置きます。アプリを消したときや、端末が壊れたときに戻せて、ほかの端末とも自動でそろいます。', start: '控えを使う', restore: '前の記録を戻す', pkMake: 'パスキーで残す（顔・指紋など）', pkAdd: 'パスキーも作る（顔・指紋などで戻せる）', pkGet: 'パスキーで戻す', pkGetNote: '前の端末で「パスキーで残す」を選んだ人は、顔や指紋などの確認だけで戻せます。', pkDone: 'パスキーを作りました。アプリを入れ直しても「パスキーで戻す」から戻せます。', pkHave: '戻す方法: パスキーと引き継ぎコード', pkNg: 'パスキーを作れませんでした。引き継ぎコードを書きとめてください。', pkNone: 'パスキーを確かめられませんでした。取り消したか、この端末にキュブルタイマーのパスキーがないようです。', pkGone: 'このパスキーの記録は、サーバーに残っていませんでした。', pkName: d => `キュブルタイマーの記録（${d}）`, pkBegun: '控えを始めました。戻すときの鍵を残してください。アプリを消しても、パスキーなら端末のパスワード管理（iCloud キーチェーンや Google など）に残ります。', orCode: 'またはコードを書きとめる', code: '引き継ぎコードを見る', stop: '控えをやめて、サーバーから消す',
      same: '同じコードやパスキーを入れた端末どうしは、記録が自動でそろいます。消した記録は、ほかの端末からも消えます。', got: (n, d) => ` ほかの端末から ${n} 件の変更を取り込みました（${d}）`,
      ok: (d, n) => `控えています ・ ${n} 件（${d}）`, wait: 'まだ送っていない記録があります。つながったときに自動で送ります。', none: '記録ができたら、自動で控えます。', full: 'いまは控えを置けません。設定の「記録を残す」で、ファイルに残してください。', big: '記録が多すぎて控えを置けません。設定の「記録を残す」で、ファイルに残してください。',
      ask: '大事な記録に、控えを取りませんか', later: '今はしない', unseen: '記録を戻すための鍵を、まだ残していません', unseenNote: 'パスキーを作るか、引き継ぎコードを書きとめてください。どちらもないと、アプリを消したときに戻せません。', show: '鍵を残す', wrote: '書きとめた', begun: '控えを始めました。下のコードを、メモアプリや紙など、このアプリの外に残してください。',
      stopAsk: 'サーバーにある控えをすべて消しますか？ 元には戻せません。この端末の中の記録は残ります。\nほかの端末でも同じコードで控えを使っているときは、その端末でもやめてください。', stopNg: '消せませんでした。つながっているときに、もう一度お試しください。',
      add: (n, d, same) => `控えの記録を、この端末に足しますか？（いちばん新しい控えは ${n} 件、${d}）${same ? '' : '\nこれからは、この端末と前の端末の記録が自動でそろいます。'}`, back: n => n ? `${n} 件の記録を戻しました` : '新しく足す記録はありませんでした', ng: '控えを読み込めませんでした。端末の空きが足りないか、ブラウザが古いようです。'
    },
    en: {
      t: 'Backup', off: 'Your times, including smart cube moves, are also kept on our server, automatically. If you delete the app or the device breaks, you can get them back. They also stay in sync across your devices.', start: 'Turn on backup', restore: 'Restore my times', pkMake: 'Save with a passkey (face, fingerprint…)', pkAdd: 'Add a passkey (restore with face or fingerprint)', pkGet: 'Restore with a passkey', pkGetNote: 'If you saved a passkey on your previous device, just confirm with your face, fingerprint or screen lock.', pkDone: 'Passkey saved. After reinstalling, choose "Restore with a passkey".', pkHave: 'Restore with: passkey or transfer code', pkNg: 'Could not save a passkey. Please write down the transfer code.', pkNone: 'No passkey was confirmed. It was cancelled, or this device has no passkey for Kyuburu Timer.', pkGone: 'Nothing is stored on the server for this passkey.', pkName: d => `Kyuburu Timer (${d})`, pkBegun: 'Backup is on. Now save the key to restore it. A passkey stays in your password manager (iCloud Keychain, Google and so on) even if you delete the app.', orCode: 'Or write down the code', code: 'Show my transfer code', stop: 'Turn off and delete the backup',
      same: 'Devices using the same code or passkey stay in sync. Times you delete are also deleted on the other devices.', got: (n, d) => ` ${n} changes came from another device (${d})`,
      ok: (d, n) => `Backed up ・ ${n} solves (${d})`, wait: 'Some times are not backed up yet. They will be sent when you are online.', none: 'Your times will be backed up once you have some.', full: 'The backup cannot be stored right now. Please export a file from Settings.', big: 'There are too many times to back up. Please export a file from Settings.',
      ask: 'Keep a backup of your times?', later: 'Not now', unseen: 'You have not saved a way to restore yet', unseenNote: 'Save a passkey or write down your transfer code. Without either, your times cannot be restored if you delete the app.', show: 'Save it now', wrote: 'I wrote it down', begun: 'Backup is on. Keep the code below somewhere outside this app, such as a notes app or on paper.',
      stopAsk: 'Delete every backup on the server? This cannot be undone. Times on this device stay.\nIf another device uses backup with the same code, turn it off there too.', stopNg: 'Could not delete it. Please try again when you are online.',
      add: (n, d, same) => `Add the backed-up times to this device? (The newest backup has ${n} solves, ${d})${same ? '' : '\nFrom now on, this device and the previous one stay in sync.'}`, back: n => n ? `Restored ${n} solves` : 'There were no new times to add', ng: 'Could not read the backup. This device may be out of storage, or the browser may be too old.'
    }
  };
  let A, D, wait = false, b = {}, ver = 0, timer = 0, run = Promise.resolve(), err = '';
  try { b = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { b = {}; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) { /* 残せなくても、その場では使える */ } };
  const t = (k, ...a) => { const v = (X[A.lang()] || X.en)[k]; return typeof v === 'function' ? v(...a) : v; };
  const newDev = () => [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
  const total = () => A.S.sess.reduce((n, s) => n + s.times.length, 0), empty = () => !total() && !['ptimes', 'myAlgs', 'known', 'qlog', 'cres'].some(k => (A.S[k] || []).length);
  const when = ms => new Date(ms).toLocaleString(A.lang(), { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  // 縮めて文字にする。縮められない古いブラウザは、そのまま送る (先頭の 1 文字で見分ける)
  const b64 = blob => new Promise((ok, ng) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = ng; r.readAsDataURL(blob); });
  async function pack(s) { const raw = new Blob([s]); if (!root.CompressionStream) return 'j' + await b64(raw); return 'g' + await b64(await new Response(raw.stream().pipeThrough(new CompressionStream('gzip'))).blob()); }
  async function unpack(s) { const raw = new Blob([Uint8Array.from(atob(s.slice(1)), c => c.charCodeAt(0))]); return JSON.parse(await (s[0] === 'g' ? new Response(raw.stream().pipeThrough(new DecompressionStream('gzip'))) : raw).text()); }

  async function pull(uid, l) { const out = []; for (const x of l) out.push(await unpack((await D.call('GET', 'backup?dev=' + x.dev, null, uid, 60000)).data)); return out; }
  // 手の記録は、手の時刻を前の手との差にして縮める。整数でない時刻はそのまま入れる (戻したときに、元と同じになるように)
  const thin = r => Array.isArray(r.t) && r.t.every(Number.isSafeInteger) ? Object.fromEntries(Object.entries(r).map(([k, v]) => k === 't' ? ['d', v.map((x, i) => x - (i ? v[i - 1] : 0))] : [k, v])) : r;
  const thick = r => r && Array.isArray(r.d) ? Object.fromEntries(Object.entries(r).map(([k, v]) => { let at = 0; return k === 'd' ? ['t', v.map(x => at += x)] : [k, v]; })) : r;
  const pullMoves = async (uid, dev) => (await unpack((await D.call('GET', 'bkmoves?dev=' + dev, null, uid, 30000)).data)).map(thick);

  // ---- パスキー ----
  const canPk = () => !!(root.PublicKeyCredential && navigator.credentials && root.isSecureContext), rnd = n => crypto.getRandomValues(new Uint8Array(n));
  async function pkMake() {
    const uid = D.uid(true), name = t('pkName', new Date().toLocaleDateString(A.lang(), { year: 'numeric', month: 'numeric', day: 'numeric' }));
    const c = await navigator.credentials.create({ publicKey: {
      rp: { name: A.T('app') }, user: { id: Uint8Array.from(uid.match(/../g), x => parseInt(x, 16)), name, displayName: name }, challenge: rnd(32), pubKeyCredParams: [-8, -7, -257].map(alg => ({ type: 'public-key', alg })),
      authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, attestation: 'none', extensions: { credProps: true } } });
    const p = c && c.getClientExtensionResults().credProps; if (!c || p && p.rk === false) throw Error('rk');   // 鍵だけの古い方式では、あとで合言葉を取り出せない
  }
  // 選んだパスキーの合言葉を返す
  async function pkGet() {
    const c = await navigator.credentials.get({ publicKey: { challenge: rnd(32), userVerification: 'required', allowCredentials: [] } }), h = c && c.response.userHandle && new Uint8Array(c.response.userHandle);
    if (!h || h.length !== 16) throw Error('handle'); return [...h].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  // ---- 送る・取り込む ----
  let mine = false, due = 0, want = false, seenAt = 0, last = [], lastMv = [], mver = 0, taking = false;
  const later = ms => { const at = Date.now() + ms; if (timer && due <= at) return; clearTimeout(timer); due = at; timer = setTimeout(() => { timer = 0; push(); }, ms); };
  const push = () => (run = run.then(cycle, cycle));
  const fresh = l => l.filter(x => x.dev !== b.dev && (b.saw || {})[x.dev] !== x.at);   // まだ取り込んでいない、ほかの端末の控え
  const failed = e => { err = e.code === 'big' || e.code === 'full' ? e.code : ''; if (e.code === 'busy') later(60000); };
  // まだ取り込んでいない、ほかの端末の手の記録 (mv は置いた日時)
  const freshMoves = l => l.filter(x => x.dev !== b.dev && x.mv && (b.sawM || {})[x.dev] !== x.mv);
  // 手の記録を合わせる。失敗しても、タイムの控えの表示や送り残しには響かせず、次の機会にまた試す。
  // タイムの控えを待たせないように、順番の列には入れない
  async function takeMoves(uid, l) {
    if (taking) return; taking = true;
    for (const x of l) {
      try {
        if (!A.calm()) { want = true; later(5000); break; }
        const got = await pullMoves(uid, x.dev); if (!b.on || D.uid() !== uid) break;
        if (!A.calm()) { want = true; later(5000); break; }
        root.Smart.merge(got); b.sawM = { ...b.sawM, [x.dev]: x.mv }; keep();
      } catch (e) { /* 次の機会に */ }
    }
    taking = false;
  }
  // 手の記録を送る。画面を離れたとき (タイムの控えのあと) と、送り残したまま開いたときだけ。
  // b.mleft は 1 で送り残しあり、0 で送りずみ、ないときは、まだ調べていない。b.msig は前に送った中身の目印
  async function sendMoves() {
    const today = new Date().toDateString();
    if (!b.on || !b.at || b.dirty || b.mleft === 0 || b.mstop === today || A.busy()) return;
    const uid = D.uid(), mark = mver;
    try {
      let l = root.Smart.mine(SENT);
      const sig = l.length ? [b.dev, l.length, l[0].k, l[l.length - 1].k].join() : '';
      if (sig && sig !== b.msig) {
        let data = await pack(JSON.stringify(l.map(thin)));
        while (data.length > ROOM && l.length > 1) { l = l.slice(0, Math.floor(l.length * 0.7)); data = await pack(JSON.stringify(l.map(thin))); }
        if (mver !== mark) return;
        await D.call('POST', 'bkmoves', { dev: b.dev, data }, uid, 30000);
      }
      if (mver === mark) { b.msig = sig; b.mleft = 0; keep(); }
    } catch (e) { if (e.code === 'full' || e.code === 'big') { b.mstop = today; keep(); } }
  }
  const pushMoves = () => { if (b.on && b.mleft !== 0) run = run.then(sendMoves, sendMoves); };
  // ほかの端末の控えを合わせる。計っている間や何かを開いている間は、手もとの表示が変わらないように待つ
  async function join(uid, l) {
    for (const x of l) {
      if (!A.calm()) return false; const [d] = await pull(uid, [x]); if (!A.calm() || D.uid() !== uid) return false;
      A.fold(); const cur = A.S.cur, r = Store.sync(A.S, d); if (!r) { A.adopt(Store.load()); Store.mark(A.S); err = 'ng'; return true; }
      b.saw = { ...b.saw, [x.dev]: x.at }; const n = r.add + r.gone + r.upd; if (n) { b.dirty = 1; ver++; b.got = { n, at: Date.now() }; } keep(); if (n) A.synced(cur !== A.S.cur);
    }
    return true;
  }
  async function cycle() {
    if (!b.on) return; if (A.busy()) return later(5000);   // 計っている間は動かさない
    const uid = D.uid(true);
    try {
      if (want && !document.hidden) {
        if (!A.calm()) later(5000);
        else { const l = (await D.call('GET', 'backup', null, uid)).list; seenAt = Date.now(); if (b.at && !l.some(x => x.dev === b.dev)) { b.dirty = 1; delete b.msig; b.mleft = 1; } if (await join(uid, fresh(l))) { want = false; takeMoves(uid, freshMoves(l)); } else later(5000); }
      }
      if (b.dirty && !(empty() && !Object.keys(A.S.del || {}).length)) {
        const mark = ver, n = total();
        // 消した覚えのない記録が半分より減っていたら、まちがいかもしれない。前の控えは残して、新しい控えを作る
        if (!b.dev || (b.n >= 20 && n + Object.keys(A.S.del || {}).length < b.n / 2)) { b.dev = newDev(); b.n = 0; keep(); }
        const r = await D.call('POST', 'backup', { dev: b.dev, n, data: await pack(JSON.stringify(A.S)) }, uid, 60000);
        b.at = Date.now(); b.n = n; if (err !== 'ng') err = ''; if (ver === mark) { b.dirty = 0; mine = false; } keep(); if (b.dirty) later(GAP);
        if (b.old) { await D.call('POST', 'unbackup', { dev: b.dev }, b.old); delete b.old; keep(); }   // 前のコードで置いた、この端末の控えを片付ける
        if (r.list && fresh(r.list).length) { want = true; later(5000); }
        else if (r.list && !document.hidden) takeMoves(uid, freshMoves(r.list));
      }
    } catch (e) { failed(e); }
    const el = document.querySelector('#bkst'); if (el) el.textContent = status();
  }
  const look = ms => { if (b.on && !document.hidden && Date.now() - seenAt > ms) { want = true; push(); } };
  const status = () => (err ? t(err) : b.dirty && !empty() ? t('wait') : b.at ? t('ok', when(b.at), b.n) : t('none')) + (b.got ? t('got', b.got.n, when(b.got.at)) : '');

  // ---- 画面 ----
  const settings = () => `<div class="label" style="margin:18px 0 6px">${t('t')}</div>${b.on
    ? `<div class="card" style="--c:var(--accent);margin:0 0 6px"><div class="small" id="bkst" role="status">${status()}</div>${b.seen ? '' : `<div class="small" style="color:var(--orange);margin-top:4px">${t('unseen')}</div>`}${b.pk ? `<div class="small muted" style="margin-top:4px">${t('pkHave')}</div>` : ''}<div class="small muted" style="margin-top:4px">${t('same')}</div></div>
      ${canPk() && !b.pk ? `<button class="btn soft" data-a="bkPk" style="margin-bottom:6px">${t('pkAdd')}</button>` : ''}
      <button class="btn soft" data-a="dMoveOpen">${t('code')}</button><button class="btn" data-a="bkStop" style="margin-top:6px">${t('stop')}</button>`
    : `<div class="small muted" style="margin-bottom:6px">${t('off')}</div><button class="btn soft" data-a="bkStart">${t('start')}</button><button class="btn" data-a="dMoveOpen" style="margin-top:6px">${t('restore')}</button>`}`;
  // 記録の画面に出す案内。使うかどうかを一度だけ聞き、使う人にはコードを書きとめるまで知らせる
  function card() {
    if (b.on ? b.seen : b.no || total() < 5) return '';
    const [h, p, x, y] = b.on ? ['unseen', 'unseenNote', '', `<button class="btn main grow" data-a="dMoveOpen">${t('show')}</button>`] : ['ask', 'off', `<button class="btn grow" data-a="bkNo">${t('later')}</button>`, `<button class="btn main grow" data-a="bkStart">${t('start')}</button>`];
    return `<div class="card" id="bkcard" style="--c:var(${b.on ? '--orange' : '--accent'})"><b>${t(h)}</b><p class="small muted" style="margin:4px 0 10px">${t(p)}</p><div class="row">${x}${y}</div></div>`;
  }
  const ACT = {
    bkStart() { D.uid(true); b = { on: 1, dirty: 1, dev: newDev(), mleft: 1 }; Store.mark(A.S); ver++; mver++; keep(); push(); A.render(); A.ACT.dMoveOpen(); },
    bkNo() { b.no = 1; keep(); A.render(); },
    async bkPk() {
      if (wait) return; wait = true; try { await pkMake(); b.pk = b.seen = 1; keep(); if (A.U.modal && A.U.modal.type === 'dmove') A.U.modal = null; A.render(); alert(t('pkDone')); } catch (e) { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') alert(t('pkNg')); } finally { wait = false; }
    },
    async bkPkGet() { if (wait) return; wait = true; let uid = null; try { uid = await pkGet(); } catch (e) { D.say(t('pkNone')); } finally { wait = false; } if (uid) D.take(uid, t('pkGone')); },
    bkSeen() { b.seen = 1; keep(); A.U.modal = null; A.render(); },
    async bkStop() {
      if (!confirm(t('stopAsk'))) return;
      await (run = run.catch(() => {}).then(async () => { try { if (b.old) await D.call('POST', 'unbackup', { dev: b.dev }, b.old); await D.call('POST', 'unbackup', {}); b = { no: 1 }; err = ''; keep(); } catch (e) { alert(t('stopNg')); } }));
      A.render();
    }
  };
  root.Backup = {
    init(a, daily) {
      A = a; D = daily; Object.assign(a.ACT, ACT); if (b.on) {
        // 使っていたのに中身が空なら、端末の側で消えている。自分の前の控えも含めて、取り込み直す
        if (empty() && b.n && !Object.keys(A.S.del || {}).length) { b.dev = newDev(); b.n = b.at = 0; b.saw = {}; b.sawM = {}; delete b.msig; keep(); }
        Store.mark(A.S); want = true; later(1500);
        // 送り残した手の記録は、落ち着いてから送る。印がまだない人 (手の記録を控える前から使っている人) も、ここで一度調べる
        if (b.mleft !== 0) setTimeout(() => { if (b.dirty) push(); pushMoves(); }, 4000); }
      // ほかのタブで控えを始めた・やめたとき。このタブの送り残しは忘れない
      addEventListener('storage', e => { if (e.key !== KEY) return; mver++; try { b = JSON.parse(e.newValue) || {}; } catch (x) { b = {}; } if (b.on && mine) b.dirty = 1; });
      addEventListener('online', () => { look(0); if (b.dirty) push(); }); document.addEventListener('visibilitychange', () => { look(20000); if (b.dirty) push(); if (document.hidden) pushMoves(); });
      setInterval(() => look(290000), 300000);   // 開いたまま置いてある画面も、ときどき見にいく
    },
    // 記録を保存する前に呼ぶ
    touch() { if (!b.on) return; ver++; mine = true; if (!b.dirty) { b.dirty = 1; keep(); } later(GAP); },
    // 手の記録が増えたときに呼ぶ。ここでは送らない
    moved() { if (!b.on) return; mver++; if (b.mleft !== 1) { b.mleft = 1; keep(); } },
    settings, card, t, canPk, on: () => !!b.on, seen: () => !!b.seen,
    // ---- 戻す ----
    async peek(uid) { return (await D.call('GET', 'backup', null, uid)).list.filter(x => uid !== D.uid() || x.dev !== b.dev); },
    ask: (l, same) => t('add', l[0].n, when(l[0].at), same),
    // 全部そろって読めてから、はじめて端末の記録にさわる
    async pull(uid, l) {
      const out = await pull(uid, l); last = l; lastMv = [];
      // 手の記録は、読めない端末の分があっても、タイムは戻す。読めなかった分は、あとで合わせる
      for (const x of l) if (x.mv) try { lastMv.push([x, await pullMoves(uid, x.dev)]); } catch (e) { /* 次の機会に */ }
      return out;
    },
    // 足した数を返す。だめなら false。何もない端末には、いちばん新しい控えの設定ごと入れる
    apply(ds) { A.fold(); const had = total(); if (empty() && ds.length) A.adopt(ds[0]); for (const d of ds) if (!Store.sync(A.S, d)) { A.adopt(Store.load()); Store.mark(A.S); return false; } root.Smart.merge(lastMv.flatMap(v => v[1])); return Math.max(0, total() - had); },
    joined(old, pk) { if (old && b.on && !b.old) b.old = old; if (old !== false) { delete b.pk; b.saw = {}; b.sawM = {}; } b.saw = { ...b.saw, ...Object.fromEntries(last.map(x => [x.dev, x.at])) }; b.sawM = { ...b.sawM, ...Object.fromEntries(lastMv.map(([x]) => [x.dev, x.mv])) }; last = []; lastMv = []; delete b.msig; b.mleft = 1; mver++; if (pk) b.pk = 1; Object.assign(b, { on: 1, seen: 1, dirty: 1 }); delete b.no; Store.mark(A.S); ver++; keep(); push(); }
  };
})(window);
