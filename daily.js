// 今日の 1 問: 全員が同じ問題を 1 日 1 回だけ解いて、種目ごとに順位を競う。受け口は server/index.js の /api/。
// ここから端末の外に出るのは、参加した人の名前とその 1 本のタイム、端末を見分ける番号だけ (記録の控えは backup.js)。見るだけなら何も送らない。
(root => {
  'use strict';
  const KEY = 'kyuburu-daily-v1', SITE = 'https://kyuburu.amanolab.jp/';
  const X = {
    ja: { tab: '今日の1問', next: h => `次の問題まで ${h}`, streak: n => `${n} 日連続`, hot: (e, n) => `にぎわっている種目: ${e}（${n} 人）`, free: n => `まだ誰もいない種目: ${n}`, vs: (d, up) => up ? `昨日の自分より ${d} 速い` : `昨日の自分より ${d} 遅い`, vsM: (d, up) => `昨日の自分より ${d} 手${up ? '少ない' : '多い'}`, vsE: '昨日の自分と同じ', n: n => `${n} 人`, resume: 'つづきから', today: '今日', yest: '昨日', older: '前の日', newer: '次の日', pickDay: 'カレンダーを開く', calT: '自分の順位', calAll: '全種目', calSum: (d, a) => `参加 ${d} 日${a.map((n, i) => n ? ` ・ ${['🥇', '🥈', '🥉'][i]}${n}` : '').join('')}`, calNone: 'この月の参加はまだありません', calNote: '日付を押すと、その日の順位表を開きます。', week: '日月火水木金土', go: '挑戦する', goOn: 'つづきから挑戦する', none: 'まだ誰もいません。いま解けば 1 位です。', noneY: '参加した人はいませんでした。',
      load: '読み込んでいます…', fail: 'つながりませんでした。電波のある所で、もう一度試してください。', retry: 'もう一度', rank: (r, n) => `${n} 人中 ${r} 位`, rankS: r => `${r}位`, mv: n => `${n} 手`, change: '名前を変える', scr: 'この日の問題', you: 'あなた', late: '時間切れ', lateNote: '時間を過ぎたので、この種目の今日の挑戦は終わりました。',
      startT: '今日の 1 問に挑戦', rule1: '全員が同じ問題を解いて、タイムを競います。挑戦できるのは 1 日 1 回です。', rule2: m => `問題を見てから ${m} 分以内に解いて、登録してください。`, send: '参加すると、名前・この 1 本のタイム・端末を見分ける番号がサーバーに送られ、名前とタイムは順位表に載ります。ほかのタイムは送りません。名前は最初に自動で付き、あとで変えられます。', see: '問題を見る', quit: 'やめる',
      sendT: 'このタイムで登録しますか？', sendNote: '登録すると、あとから変えられません。', reg: '登録する', later: 'あとで', pend: 'まだ登録していないタイムがあります', wait: '送っています…',
      share: '共有する', copy: '文をコピー', copied: 'コピーしました', post: 'X に投稿', img: '画像を保存', board: '順位表を見る', best: '今のところ 1 位！', cardT: e => `今日の${e}`, invite: '同じ問題に挑戦できます', text: (e, r, n, t, u) => `今日の${e} ${r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : ''}${r}位（${n}人中）${t}\n同じ問題に挑戦 → ${u}\n#キュブルタイマー`, textD: (e, u) => `今日の${e}に挑戦しました\n同じ問題に挑戦 → ${u}\n#キュブルタイマー`,
      nameT: '順位表の名前', nameNote: '12 文字まで。変えられるのは 1 日 1 回です。本名や連絡先は書かないでください。', nameDay: '今日はもう変えています。明日また変えられます。', nameBad: 'この名前は使えません', nameHid: '通報があったため、名前を自動のものに戻しました。', nameAuto: '自動で付ける', ok: '決定', leave: '参加をやめて、記録を消す', leaveAsk: 'サーバーにある名前と順位の記録をすべて消しますか？ 元には戻せません。端末の中の記録は残ります。', leaveBk: '\n「記録の控え」もそのまま残ります。',
      rep: n => `「${n}」を、ふさわしくない名前として通報しますか？`, repOk: '通報しました', repNo: '通報できるのは、今日の 1 問に参加したことがある人だけです。', busy: '少し待ってから、もう一度試してください。', blocked: 'この端末からは参加できません。', time: 'このタイムは登録できませんでした。', playing: '今日の1問',
      mvT: '引き継ぎと復元', mvOpen: 'ほかの端末でも続ける（引き継ぎ）', mvFrom: '前の端末から引き継ぐ', mvMine: 'あなたの引き継ぎコード', mvNote: '新しい端末でこのコードを入れると、同じ人として続けられます。両方の端末で使うこともできます。端末が壊れたときのために、控えておくと安心です。', mvWarn: 'コードを知っている人は、あなたとして参加できてしまいます。人に見せないでください。', mvIn: 'コードを入れて引き継ぐ', mvGo: '引き継ぐ', mvPh: '前の端末のコード', mvCopy: 'コードをコピー', mvBad: 'このコードでは見つかりませんでした。打ちまちがいがないか確かめてください。', mvSame: 'この端末の記録と同じです。新しく足すものはありません。', mvAsk: (n, o) => `「${n}」として続けますか？${o ? `\nこの端末でいま使っている「${o}」の順位は、この端末からは見られなくなります。` : ''}`, mvOk: n => `「${n}」として続けられます`, mvOnly: 'ふだんの計測の記録もコードで移せるのは、前の端末で「記録の控え」を使っているときです。使っていないときは、今日の1問の名前と順位だけを引き継ぎます。', mvNoteB: 'アプリを入れ直したときや新しい端末で、このコードを入れると、記録も今日の1問も続きから使えます。コードをなくすと、こちらでも戻せません。', mvWarnB: 'コードを知っている人は、あなたの記録を見たり、あなたとして参加したりできてしまいます。人に見せないでください。' },
    en: { tab: 'Daily', next: h => `next in ${h}`, streak: n => `${n}-day streak`, hot: (e, n) => `Busiest: ${e} (${n})`, free: n => `Still empty: ${n}`, vs: (d, up) => `${d} ${up ? 'faster' : 'slower'} than yesterday`, vsM: (d, up) => `${d} ${up ? 'fewer' : 'more'} moves than yesterday`, vsE: 'Same as yesterday', n: n => `${n} in`, resume: 'resume', today: 'Today', yest: 'Yesterday', older: 'Previous day', newer: 'Next day', pickDay: 'Open the calendar', calT: 'My ranks', calAll: 'All events', calSum: (d, a) => `${d} day${d === 1 ? '' : 's'}${a.map((n, i) => n ? ` · ${['🥇', '🥈', '🥉'][i]}${n}` : '').join('')}`, calNone: 'No results in this month yet', calNote: 'Press a day to open its board.', week: 'SMTWTFS', go: 'Take the challenge', goOn: 'Resume the challenge', none: 'Nobody yet. Solve now and you are first.', noneY: 'Nobody took part.',
      load: 'Loading…', fail: 'Could not connect. Please try again when you are online.', retry: 'Try again', rank: (r, n) => `#${r} of ${n}`, rankS: r => `#${r}`, mv: n => `${n} moves`, change: 'Change name', scr: 'Scramble of the day', you: 'you', late: 'time is up', lateNote: 'Time ran out, so today\'s attempt for this event is over.',
      startT: 'Daily challenge', rule1: 'Everyone solves the same scramble. You get one attempt per day.', rule2: m => `Solve and submit within ${m} minutes after seeing the scramble.`, send: 'If you take part, your name, this one time and a number that identifies this device are sent to the server, and the name and time appear on the board. Your other times are never sent. You start with an automatic name and can change it later.', see: 'Show the scramble', quit: 'Leave',
      sendT: 'Submit this time?', sendNote: 'You cannot change it afterwards.', reg: 'Submit', later: 'Later', pend: 'You have a time that is not submitted yet', wait: 'Sending…',
      share: 'Share', copy: 'Copy text', copied: 'Copied', post: 'Post on X', img: 'Save image', board: 'See the board', best: 'First so far!', cardT: e => `Daily ${e}`, invite: 'Try the same scramble', text: (e, r, n, t, u) => `Daily ${e}: ${r === 1 ? '🥇 ' : r === 2 ? '🥈 ' : r === 3 ? '🥉 ' : ''}#${r} of ${n}, ${t}\nSame scramble → ${u}\n#KyuburuTimer`, textD: (e, u) => `I took on today's ${e}\nSame scramble → ${u}\n#KyuburuTimer`,
      nameT: 'Name on the board', nameNote: 'Up to 12 characters, once a day. Please do not use your full name or contact details.', nameDay: 'You already changed it today. Try again tomorrow.', nameBad: 'That name cannot be used', nameHid: 'Your name was reported, so it was set back to an automatic one.', nameAuto: 'Automatic', ok: 'OK', leave: 'Leave and delete my results', leaveAsk: 'Delete your name and all results on the server? This cannot be undone. Times on this device stay.', leaveBk: '\nYour backup also stays.',
      rep: n => `Report "${n}" as an inappropriate name?`, repOk: 'Reported', repNo: 'Only people who have taken part can report.', busy: 'Please wait a moment and try again.', blocked: 'This device cannot take part.', time: 'This time could not be submitted.', playing: 'Daily',
      mvT: 'Transfer and restore', mvOpen: 'Use on another device', mvFrom: 'Continue from another device', mvMine: 'Your transfer code', mvNote: 'Enter this code on a new device to continue as the same person. You can use both devices. Keep a copy in case this device breaks.', mvWarn: 'Anyone with the code can take part as you. Do not show it to others.', mvIn: 'Enter a code', mvGo: 'Continue', mvPh: 'Code from the other device', mvCopy: 'Copy the code', mvBad: 'No one was found with this code. Please check it for typos.', mvSame: 'This is the same as this device. There is nothing new to add.', mvAsk: (n, o) => `Continue as "${n}"?${o ? `\nThe ranks of "${o}", now used on this device, will no longer be visible here.` : ''}`, mvOk: n => `You can continue as "${n}"`, mvOnly: 'Your other times come along only if Backup is turned on on the previous device. If not, only your daily name and ranks are moved.', mvNoteB: 'Enter this code after reinstalling the app or on a new device to get back your times and the Daily. If you lose the code, we cannot recover it.', mvWarnB: 'Anyone with the code can see your times and take part as you. Do not show it to others.' }
  };
  let A, me = {}, info = null, brd = null, ev = '333', back = 0, busy = false, loading = false, stale = false, msg = '', res = null, file = null, seq = 0;
  try { me = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { me = {}; }
  addEventListener('storage', e => { if (e.key === KEY) try { me = JSON.parse(e.newValue) || {}; } catch (x) { me = {}; } });   // ほかのタブで参加した・引き継いだとき
  // 参加の記録がなくなったとき。記録の控えを使っている人の合言葉は残す
  const gone = () => { me = Backup.on() ? { uid: me.uid } : {}; };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { /* 残せなくても、その場では使える */ } };
  const t = (k, ...a) => { const v = X[A.lang()][k]; return typeof v === 'function' ? v(...a) : v; }, esc = s => A.esc(s);
  const FIRST = 20812;   // 始めた日 (2026-12-25)。これより前には遡らない
  const today = () => Math.floor((Date.now() + 32400000) / 86400000);
  const EVS = () => Puzzles.EVENTS.filter(e => !e.solo);
  const evN = id => Puzzles.EV[id][A.lang()], time = (id, x) => x.pen === 2 ? 'DNF' : id === '333fm' ? t('mv', x.t) : A.fmtT((x.t + (x.pen === 1 ? 2000 : 0)) / 1000) + (x.pen === 1 ? '+' : '');
  const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  // 引き継ぎコード: 合言葉 (16 進 32 桁) を、まちがえにくい英数字 26 文字にしたもの。0 と O、1 と I・L は同じに読む
  const AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function toCode(uid) { let n = BigInt('0x' + uid), s = ''; for (let i = 0; i < 26; i++) { s = AB[Number(n & 31n)] + s; n >>= 5n; } return s.match(/.{1,5}/g).join('-'); }
  function fromCode(s) {
    s = s.normalize('NFKC').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); if (s.length !== 26 || [...s].some(c => !AB.includes(c))) return null;
    const n = [...s].reduce((a, c) => a * 32n + BigInt(AB.indexOf(c)), 0n); return n >> 128n ? null : n.toString(16).padStart(32, '0');
  }
  async function call(method, path, body, as = me.uid, ms = 12000) {
    const h = {}; if (as) h.authorization = 'Bearer ' + as; if (body) h['content-type'] = 'application/json';
    const c = new AbortController(), k = setTimeout(() => c.abort(), ms);
    const s = body && JSON.stringify(body);
    try { const r = await fetch('api/' + path, { method, headers: h, body: s, keepalive: !!s && s.length < 60000, signal: c.signal, cache: 'no-store' }), o = await r.json(); if (!r.ok) throw Object.assign(Error(o.error), { code: o.error }); return o; }
    catch (e) { if (!e.code || typeof e.code !== 'string') e.code = 'net'; throw e; } finally { clearTimeout(k); }
  }
  const why = e => ({ busy: t('busy'), blocked: t('blocked'), late: t('lateNote'), time: t('time'), sol: t('time'), nameBad: t('nameBad'), nameDay: t('nameDay') })[e.code] || t('fail');
  const show = () => { if (A.U.view === 4 && !A.U.modal) A.render(); }, modal = m => { A.U.modal = m; A.renderModal(); };

  const base = () => info ? info.day : today(), dayAt = () => base() - back;
  const dayName = () => back === 0 ? t('today') : back === 1 ? t('yest') : new Date(dayAt() * 86400000).toLocaleDateString(A.lang(), { timeZone: 'UTC', month: 'numeric', day: 'numeric', weekday: 'short' });
  const past = () => info && info.past && info.past.day === dayAt() ? info.past : null;
  function goDay(b) { b = Math.max(0, Math.min(base() - FIRST, b)); if (b !== back) { back = b; load(); } }
  // 順位表を読みにいく。続けて押されたときは、最後のものだけを使う。quiet: いまの表示を残したまま、裏で新しくする
  async function load(quiet) {
    const n = ++seq; stale = false; msg = ''; if (!quiet) { brd = null; show(); }
    const who = me.uid;
    try { const d = back ? 'day=' + dayAt() : '', [a, b] = await Promise.all([call('GET', 'today' + (d && '?' + d)), call('GET', 'board?ev=' + ev + (d && '&' + d))]); if (n !== seq) return;
      if (who && who === me.uid && !a.user && !busy) { gone(); hist = {}; }   // 別の端末で「参加をやめる」を押したとき
      info = a; info.at = Date.now(); brd = b; me.name = a.user && a.user.name; keep(); if (a.mine && a.mine.some(m => m.done) && me.did !== a.day) { me.did = a.day; keep(); } if (me.pend && me.pend.day < a.day - 1) { delete me.pend; keep(); } }
    catch (e) { if (n !== seq) return; msg = why(e); }
    show();
  }
  const mineOf = id => info && info.mine && info.mine.find(m => m.ev === id), medal = r => ['🥇', '🥈', '🥉'][r - 1] || '';
  const hm = ms => { const m = Math.max(0, Math.ceil(ms / 60000)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  function state(id) {
    if (back) { const p = past(), m = p && p.mine.find(x => x.ev === id && x.done), n = p && p.n[id]; return !p ? '' : m ? m.pen === 2 ? 'DNF' : `<em>${medal(m.rank)}${t('rankS', m.rank)}</em> / ${n}` : n ? t('n', n) : '—'; }
    const m = mineOf(id), n = info ? info.n[id] || 0 : null; if (n == null) return ''; if (m && m.done) return m.pen === 2 ? 'DNF' : `<em>${medal(m.rank)}${t('rankS', m.rank)}</em> / ${n}`; if (m) return m.left > 0 ? `<em>${t('resume')}</em>` : t('late');
    return n ? t('n', n) : '—';
  }
  function view() {
    if (!info) brd = null;
    if ((!info || stale) && !msg && !loading) { loading = true; setTimeout(() => load(true).finally(() => { loading = false; }), 0); }
    const m = back ? null : mineOf(ev), u = info && info.user;
    let h = `<div class="stack daily"><div class="row" style="min-height:34px"><div class="h grow">${t('tab')}</div>${info && info.streak > 1 ? `<span class="pill" style="--c:var(--orange)">${t('streak', info.streak)}</span>` : ''}<span class="small muted">${info ? t('next', hm(info.left - (Date.now() - info.at))) : ''}</span></div>`;
    if (u) h += `<div class="card row"><div class="grow"><b>${esc(u.name)}</b>${u.hidden ? `<div class="small" style="color:var(--orange)">${t('nameHid')}</div>` : ''}</div><button class="pill" data-a="dName">${t('change')}</button></div>`;
    else if (!info && me.name) h += `<div class="card row"><div class="grow"><b>${esc(me.name)}</b></div><button class="pill" disabled>${t('change')}</button></div>`;   // 届くまでの間も場所を取っておき、一覧がずれないようにする
    if (me.pend) h += `<button class="btn main" data-a="dSendOpen">${t('pend')}</button>`;
    const src = back ? past() : info;
    if (src) { const top = EVS().map(e => [e.id, src.n[e.id] || 0]).sort((a, b) => b[1] - a[1]), free = top.filter(x => !x[1]).length; h += `<div class="small muted">${[top[0][1] ? esc(t('hot', evN(top[0][0]), top[0][1])) : back ? t('noneY') : '', free && !back ? t('free', free) : ''].filter(Boolean).join(' ・ ')}</div>`; } else h += '<div class="small muted">&nbsp;</div>';
    h += `<div class="evs">${EVS().map(e => `<button class="${e.id === ev ? 'on' : ''}" data-a="dEv" data-v="${e.id}"><canvas data-ev="${e.id}"></canvas><b>${esc(evN(e.id))}</b><span>${state(e.id)}</span></button>`).join('')}</div>`;
    h += `<div class="row"><div class="h grow">${esc(evN(ev))}</div><div class="dnav"><button data-a="dDay" data-i="1" aria-label="${t('older')}" ${dayAt() <= FIRST ? 'disabled' : ''}>‹</button><button class="dlab" data-a="dCal" aria-label="${dayName()} ${t('pickDay')}"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2 4.5h12v9H2zM2 7h12M5 2.5v3M11 2.5v3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span>${dayName()}</span></button><button data-a="dDay" data-i="-1" aria-label="${t('newer')}" ${back ? '' : 'disabled'}>›</button></div></div>`;
    if (msg) return h + `<div class="card" style="text-align:center"><p class="small muted">${esc(msg)}</p><button class="btn soft" data-a="dLoad">${t('retry')}</button></div></div>`;
    if (!back && !(m && m.done) && info) h += m && m.left <= 0 ? `<div class="card small muted">${t('lateNote')}</div>` : `<button class="btn main" data-a="dStart">${m ? t('goOn') : t('go')}</button>`;
    if (m && m.done && m.rank) h += `<button class="btn soft" data-a="dResult">${medal(m.rank)} ${t('rank', m.rank, info.n[ev] || 1)} ・ ${t('share')}</button>`;
    if (!info) h += `<button class="btn soft" disabled>${t('load')}</button>`;
    if (!brd) return h + `<p class="small muted" style="text-align:center">${info ? t('load') : '&nbsp;'}</p></div>`;
    h += brd.list.length ? `<div class="board">${brd.list.map(r => `<div class="${r.me ? 'me' : ''}"><i>${r.rank ? medal(r.rank) || r.rank : '—'}</i>${r.me ? `<b>${esc(r.name)}<small>${t('you')}</small></b>` : `<button data-a="dReport" data-i="${r.id}" data-v="${esc(r.name)}">${esc(r.name)}</button>`}<span>${time(ev, r)}</span></div>`).join('')}</div>` : `<p class="small muted" style="text-align:center">${t(back ? 'noneY' : 'none')}</p>`;
    if (brd.scr) h += `<div class="card"><div class="label">${t('scr')}</div><div class="alg pre" style="font-size:13px">${esc(brd.scr)}</div></div>`;
    if (info && !u) h += `<button class="btn" data-a="dMoveOpen">${t('mvFrom')}</button>`;   // まだ参加していない端末だけに出す
    return h + '</div>';
  }

  // カレンダー: 月ごとに自分の順位を読む。参加していない人のときは、日付を選ぶためだけに使う
  let cal = null, hist = {};
  const calRange = () => [Date.UTC(cal.y, cal.m, 1) / 86400000, Date.UTC(cal.y, cal.m + 1, 0) / 86400000];
  async function month() {
    if (!me.uid || !me.name) return; const [a, b] = calRange(), k = me.uid + a; msg = '';
    try { hist[k] = (await call('GET', `month?from=${a}&to=${b}`)).list; } catch (e) { msg = why(e); }
    if (A.U.modal && A.U.modal.type === 'dcal' && calRange()[0] === a) A.renderModal();
  }
  function calView() {
    const [a, b] = calRange(), all = (hist[me.uid + a] || []).filter(r => cal.all || r[1] === ev), best = {}, cnt = [0, 0, 0];
    for (const r of all) { if (r[2] && r[2] < 4) cnt[r[2] - 1]++; const c = best[r[0]]; if (!c || (r[2] || 1e9) < (c[2] || 1e9)) best[r[0]] = r; }
    const cells = Array(new Date(a * 86400000).getUTCDay()).fill('<span></span>');
    for (let d = a; d <= b; d++) { const r = best[d], off = d < FIRST || d > base(); cells.push(`<button data-a="dCalDay" data-i="${d}" ${r && cal.all ? `data-v="${r[1]}"` : ''} ${off ? 'disabled' : ''} class="${r ? 'got' : ''} ${d === dayAt() ? 'on' : ''}"><i>${d - a + 1}</i><b>${!r ? '' : r[2] ? medal(r[2]) || t('rankS', r[2]) : 'DNF'}</b></button>`); }
    const n = Object.keys(best).length;
    return `<div class="row"><div class="chips grow"><button class="chip ${cal.all ? 'on' : ''}" data-a="dCalAll" data-i="1">${t('calAll')}</button><button class="chip ${cal.all ? '' : 'on'}" data-a="dCalAll" data-i="0">${esc(evN(ev))}</button></div></div>
      <div class="dnav wide"><button data-a="dCalM" data-i="-1" aria-label="${t('older')}" ${a <= FIRST ? 'disabled' : ''}>‹</button><b>${new Date(a * 86400000).toLocaleDateString(A.lang(), { timeZone: 'UTC', year: 'numeric', month: 'long' })}</b><button data-a="dCalM" data-i="1" aria-label="${t('newer')}" ${b >= base() ? 'disabled' : ''}>›</button></div>
      <div class="dcal">${[...t('week')].map(x => `<small>${x}</small>`).join('')}${cells.join('')}</div>
      <p class="small" style="text-align:center;min-height:22px">${msg ? esc(msg) : n ? t('calSum', n, cnt) : me.uid && me.name && !hist[me.uid + a] ? t('load') : t('calNone')}</p><p class="small muted" style="text-align:center">${t('calNote')}</p>`;
  }

  // ---- 重ねて出す画面 ----
  const M = {
    dmove: () => { const on = Backup.on(), fresh = on && !Backup.seen(), pk = Backup.canPk(), B = Backup.t; return `${fresh ? `<div class="card" style="--c:var(--orange);margin-bottom:14px">${B(pk ? 'pkBegun' : 'begun')}</div>${pk ? `<button class="btn main" data-a="bkPk" style="margin-bottom:22px">${B('pkMake')}</button>` : ''}` : ''}
      ${me.uid ? `<div class="label" style="margin:2px 0 6px">${fresh && pk ? B('orCode') : t('mvMine')}</div><div class="card mono" id="dcode">${toCode(me.uid)}</div><button class="btn soft" data-a="dCodeCopy" style="margin-top:8px">${t('mvCopy')}</button>${fresh ? `<button class="btn ${pk ? 'soft' : 'main'}" data-a="bkSeen" style="margin-top:6px">${B('wrote')}</button>` : ''}<p class="small muted">${t(on ? 'mvNoteB' : 'mvNote')}</p><p class="small" style="color:var(--orange)">${t(on ? 'mvWarnB' : 'mvWarn')}</p>` : ''}
      ${fresh ? '' : `${pk ? `<button class="btn ${me.uid ? 'soft' : 'main'}" style="margin-top:${me.uid ? 26 : 4}px" data-a="bkPkGet" ${busy ? 'disabled' : ''}>${busy ? t('wait') : B('pkGet')}</button><p class="small muted">${B('pkGetNote')}</p>` : ''}
      <div class="label" style="margin:22px 0 6px">${t('mvIn')}</div><input id="dcodein" maxlength="60" placeholder="${t('mvPh')}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${t('mvIn')}" value="${esc(typed)}"><div class="small" id="dmsg" role="status" style="min-height:20px;margin-top:6px;color:var(--orange)">${esc(msg)}</div>
      <button class="btn ${pk ? 'soft' : 'main'}" data-a="dMove" ${busy ? 'disabled' : ''}>${busy ? t('wait') : t('mvGo')}</button><p class="small muted">${t('mvOnly')}</p>`}`; },
    dcal: calView,
    dstart: () => `<p>${t('rule1')}</p><p>${t('rule2', ev === '333fm' ? 70 : 30)}</p>${Smart.dailyNote(ev)}${me.name ? '' : `<div class="card small muted">${t('send')}</div>`}
      <div class="small" style="min-height:18px;margin-top:10px;color:var(--orange)">${esc(msg)}</div><div class="row"><button class="btn main grow" data-a="dGo" ${busy ? 'disabled' : ''}>${busy ? t('wait') : t('see')}</button></div>`,
    dsend: () => { const p = me.pend; if (!p) return ''; return `<div class="mono" style="font-size:52px;text-align:center">${time(p.ev, p)}</div>
      <div class="seg" style="margin:14px 0">${['OK', '+2', 'DNF'].map((x, i) => p.ev === '333fm' && (i === 1 || !p.t) ? '' : `<button class="${p.pen === i ? 'on' : ''}" style="--c:${['var(--accent)', 'var(--orange)', 'var(--red)'][i]}" data-a="dPen" data-i="${i}">${x}</button>`).join('')}</div>
      <p style="text-align:center;margin:6px 0"><b>${t('sendT')}</b><br><span class="small muted">${t('sendNote')}</span></p><div class="small" style="min-height:18px;color:var(--orange);text-align:center">${esc(msg)}</div>
      <div class="row"><button class="btn grow" data-a="close">${t('later')}</button><button class="btn main grow" data-a="dSend" ${busy ? 'disabled' : ''}>${busy ? t('wait') : t('reg')}</button></div>`; },
    dresult: () => { const m = res.me; return `<div class="drank">${m.rank ? `${medal(m.rank)} ${t('rank', m.rank, res.n)}` : 'DNF'}</div><div class="small" style="text-align:center;color:var(--green);min-height:18px">${m.rank === 1 ? t('best') : ''}${info && info.streak > 1 ? ` ${t('streak', info.streak)}` : ''}</div>${versus() ? `<div class="small" id="dvs" style="text-align:center;margin-bottom:6px">${versus()}</div>` : ''}
      <canvas id="card" role="img" aria-label="${esc(shareText())}"></canvas><div class="small" id="dmsg" style="min-height:18px;text-align:center;color:var(--accent)"></div>
      <button class="btn main" id="dshare" data-a="dShare" ${navigator.share ? '' : 'hidden'}>${t('share')}</button><div class="row" style="margin-top:8px"><button class="btn grow" data-a="dCopy">${t('copy')}</button><button class="btn grow" data-a="dPost">${t('post')}</button><button class="btn grow" data-a="dImg">${t('img')}</button></div>
      <button class="btn" data-a="dBoard" style="margin-top:14px">${t('board')}</button>`; },
    dname: () => { const u = info.user; return `<p class="small muted" style="margin-top:0">${t('nameNote')}</p>${u.canName ? `<input id="dnamein" maxlength="24" value="${u.auto ? '' : esc(u.name)}" placeholder="${esc(u.name)}" autocomplete="off" aria-label="${t('nameT')}">` : `<p>${t('nameDay')}</p>`}
      <div class="small" style="min-height:20px;margin-top:6px;color:var(--orange)" role="status">${esc(msg)}</div>${u.canName ? `<div class="row"><button class="btn grow" data-a="dNameAuto">${t('nameAuto')}</button><button class="btn main grow" data-a="dNameSet">${t('ok')}</button></div>` : ''}
      <button class="btn soft" data-a="dMoveOpen" style="margin-top:22px">${t('mvOpen')}</button><button class="btn soft" data-a="dLeave" style="--c:var(--red);margin-top:28px">${t('leave')}</button>`; }
  };
  // 上の帯に出す題名
  const titles = { dmove: () => t('mvT'), dcal: () => t('calT'), dstart: () => `${t('startT')} ・ ${evN(ev)}`, dsend: () => `${t('playing')} ・ ${evN(me.pend ? me.pend.ev : ev)}`, dresult: () => `${t('playing')} ・ ${evN(res.ev)}`, dname: () => t('nameT') };
  const link = () => SITE + '?today=' + res.ev, shareText = () => res.me.rank ? t('text', evN(res.ev), res.me.rank, res.n, time(res.ev, res.me), link()) : t('textD', evN(res.ev), link());
  function versus() {
    if (res.prev == null || !res.me.rank) return ''; const fm = res.ev === '333fm', d = res.prev - (res.me.t + (res.me.pen === 1 && !fm ? 2000 : 0));
    return !d ? t('vsE') : t(fm ? 'vsM' : 'vs', fm ? Math.abs(d) : A.fmtT(Math.abs(d) / 1000), d > 0);
  }
  function openResult(b) { res = b; msg = ''; modal({ type: 'dresult' }); }
  // 絵には問題を載せない。これから挑戦する人に見えてしまうため
  function draw() {
    const cv = document.querySelector('#card'); if (!cv || !res) return; const c = A.look();
    Card.draw(cv, { ...c, time: time(res.ev, res.me).replace(/ .*/, ''), unit: res.ev === '333fm' && res.me.pen !== 2 ? A.T('moves') : '', title: t('cardT', evN(res.ev)), sub: res.me.rank ? t('rank', res.me.rank, res.n) : '', app: A.T('app'), url: 'kyuburu.amanolab.jp', date: new Date(res.day * 86400000).toLocaleDateString(A.lang(), { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' }), invite: t('invite'),
      icon: (ctx, w, h) => Puzzles.draw3d(ctx, res.ev, '', w, h, { ...Puzzles.view0(res.ev), palette: c.stickers }) });
    file = null; cv.toBlob(b => { if (b) file = new File([b], `kyuburu-today-${res.ev}.png`, { type: 'image/png' }); }, 'image/png');
  }
  const say = s => { const el = document.querySelector('#dmsg'); if (el) el.textContent = s; };

  // ---- 操作 ----
  async function rename(body) { try { msg = ''; info.user = (await call('POST', 'name', { ...body, lang: A.lang() })).user; A.U.modal = null; A.render(); load(); } catch (e) { msg = why(e); A.renderModal(); } }
  let typed = '';
  // 合言葉を受け取って、その人の続きにする。gone0 はパスキーから来たときの「見つからない」の言葉
  async function take(uid, gone0) {
    if (busy) return; const old = me.uid, same = uid === old;
    const wait = on => { busy = on; if (A.U.modal && A.U.modal.type === 'dmove') A.renderModal(); };
    let a = null, l = [], ds = [], n = 0; msg = ''; wait(true);
    try { [a, l] = await Promise.all([call('GET', 'today', null, uid), Backup.peek(uid)]); if (same ? !l.length : !a.user && !l.length) msg = same ? t('mvSame') : gone0 || t('mvBad'); } catch (e) { msg = why(e); } wait(false);
    if (msg || !A.U.modal || !confirm([!same && a.user ? t('mvAsk', a.user.name, me.name) : '', l.length ? Backup.ask(l, same) : ''].filter(Boolean).join('\n\n'))) return;
    if (l.length) {
      wait(true); try { ds = await Backup.pull(uid, l); } catch (e) { msg = e.code && e.code !== 'net' || !e.code ? Backup.t('ng') : why(e); } wait(false); if (msg) return A.renderModal();
      n = Backup.apply(ds); if (n === false) { msg = Backup.t('ng'); return A.render(); }
    }
    if (!same) { if (me.act) A.leave(); me = { uid }; if (a.user) me.name = a.user.name; keep(); hist = {}; info = null; brd = null; back = 0; }
    if (l.length || Backup.on()) Backup.joined(same ? false : old, !!gone0);
    typed = ''; A.U.modal = null; A.U.view = l.length ? 1 : 4; A.render(); alert([!same && a.user ? t('mvOk', a.user.name) : '', l.length ? Backup.t('back', n) : ''].filter(Boolean).join('\n'));
  }
  const ACT = {
    dMoveOpen() { msg = typed = ''; modal({ type: 'dmove' }); },
    async dCodeCopy(i, el) { try { await navigator.clipboard.writeText(toCode(me.uid)); el.textContent = t('copied'); } catch (e) { prompt('', toCode(me.uid)); } },
    dMove() { typed = document.querySelector('#dcodein').value; if (!typed.trim()) return; const uid = fromCode(typed); if (!uid) { msg = t('mvBad'); return A.renderModal(); } take(uid); },
    dLoad() { info = null; load(); }, dEv(i, el) { ev = el.dataset.v; load(); }, dDay(i) { goDay(back + i); }, dCal() { const d = new Date(dayAt() * 86400000); cal = { y: d.getUTCFullYear(), m: d.getUTCMonth(), all: cal ? cal.all : true }; modal({ type: 'dcal' }); month(); }, dCalM(i) { const d = new Date(Date.UTC(cal.y, cal.m + i, 1)); cal.y = d.getUTCFullYear(); cal.m = d.getUTCMonth(); A.renderModal(); month(); }, dCalAll(i) { cal.all = !!i; A.renderModal(); },
    dCalDay(i, el) { if (el.dataset.v) ev = el.dataset.v; A.U.modal = null; back = Math.max(0, base() - i); load(); A.renderModal(); },
    dStart() { msg = ''; modal({ type: 'dstart' }); },
    async dGo() {
      if (busy) return; busy = true; msg = ''; A.renderModal();
      try {
        if (!me.name) { const had = me.uid; if (!had) me.uid = newId(); try { me.name = (await call('POST', 'join', { lang: A.lang() })).user.name; keep(); } catch (e) { if (!had) delete me.uid; throw e; } }
        const r = await call('POST', 'start', { ev }); me.act = { day: r.day, ev, scr: r.scr }; keep(); busy = false; info = null; A.play(ev, r.scr);
      } catch (e) {
        // サーバーから消えていたら、次は新しく参加し直す
        if (e.code === 'auth') { gone(); keep(); }
        busy = false; msg = why(e); if (A.U.modal) A.renderModal();
      }
    },
    dQuit() { delete me.act; keep(); A.leave(); A.U.view = 4; info = null; A.render(); },
    dPen(i) { me.pend.pen = i; keep(); A.pen(me.pend, i); A.renderModal(); },
    dSendOpen() { msg = ''; modal({ type: 'dsend' }); },
    async dSend() {
      if (busy || !me.pend) return; busy = true; msg = ''; A.renderModal(); const p = me.pend;
      try { const r = await call('POST', 'submit', p); delete me.pend; me.did = p.day; keep(); busy = false; ev = p.ev; back = 0; info = null; await load(); if (info) info.streak = r.streak; openResult(r.board); A.cheer(document.querySelector('#modal .drank'), r.board.me.rank === 1 ? '--yellow' : '--accent'); }
      catch (e) { busy = false; if (['late', 'none', 'time', 'sol', 'auth', 'blocked'].includes(e.code)) { delete me.pend; keep(); msg = why(e); A.U.modal = null; alert(msg); msg = ''; info = null; A.U.view = 4; A.render(); } else { msg = why(e); if (A.U.modal) A.renderModal(); } }
    },
    dResult() { if (brd && brd.me) openResult(brd); },
    dBoard() { A.U.modal = null; A.U.view = 4; A.render(); },
    async dShare() { const d = { text: shareText() }; if (file && navigator.canShare && navigator.canShare({ files: [file] })) d.files = [file]; try { await navigator.share(d); } catch (e) { /* やめたとき */ } },
    async dCopy() { try { await navigator.clipboard.writeText(shareText()); say(t('copied')); } catch (e) { prompt('', shareText()); } },
    dPost() { window.open('https://x.com/intent/post?text=' + encodeURIComponent(shareText()), '_blank', 'noopener'); },
    dImg() { if (!file) return; const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
    dName() { msg = ''; modal({ type: 'dname' }); }, dNameSet() { const v = document.querySelector('#dnamein').value; if (v.trim()) rename({ name: v }); }, dNameAuto() { rename({ auto: true }); },
    async dLeave() { if (!confirm(t('leaveAsk') + (Backup.on() ? t('leaveBk') : ''))) return; try { await call('POST', 'leave', {}); gone(); keep(); A.U.modal = null; info = null; A.render(); } catch (e) { msg = why(e); A.renderModal(); } },
    async dReport(i, el) { const name = el.dataset.v; if (!me.uid) return alert(t('repNo')); if (!confirm(t('rep', name))) return; try { await call('POST', 'report', { id: i, name }); alert(t('repOk')); load(); } catch (e) { alert(e.code === 'auth' ? t('repNo') : why(e)); } }
  };
  // 計測が終わったとき。今日の 1 問だったら、登録するか聞く
  function done(x, scr) {
    const a = me.act; if (!a || a.scr !== scr) return false;
    me.pend = { day: a.day, ev: a.ev, t: a.ev === '333fm' ? x.t : Math.round(x.t * 1000), pen: x.pen, at: x.at }; if (x.sol) me.pend.sol = x.sol; delete me.act; keep(); msg = ''; info = null; modal({ type: 'dsend' }); return true;
  }
  root.Daily = { acct: { call, take, say: m => { msg = m; A.renderModal(); }, uid(make) { if (!me.uid && make) { me.uid = newId(); keep(); } return me.uid; } }, init(a) { A = a; Object.assign(a.ACT, ACT); const q = new URLSearchParams(location.search).get('today'); if (q == null) return false; if (Puzzles.EV[q]) ev = q; history.replaceState(null, '', location.pathname); return true; }, view, modals: M, titles, draw, done, tab: () => X[A.lang()].tab, did: () => me.did === today(), open() { msg = ''; back = 0; brd = brd && info && brd.day === info.day ? brd : null; if (info && info.day !== today()) info = null; stale = true; }, on: scr => !!(me.act && me.act.scr === scr), bar: () => `<button class="evchip play" data-a="dQuit"><div><b>${t('playing')} ・ ${esc(evN(me.act.ev))}</b><span>${t('quit')} ×</span></div></button>`, stop() { if (me.act) { delete me.act; keep(); } } };
})(window);
