// 今日の 1 問: 全員が同じ問題を 1 日 1 回だけ解いて、種目ごとに順位を競う。受け口は server/index.js の /api/。
// 端末の外に出るのは、参加した人の名前とその 1 本のタイム、端末を見分ける番号だけ。見るだけなら何も送らない。
(root => {
  'use strict';
  const KEY = 'kyuburu-daily-v1', SITE = 'https://kyuburu.amanolab.jp/';
  const X = {
    ja: { tab: '今日の1問', next: h => `次の問題まで ${h}`, streak: n => `${n} 日連続`, hot: (e, n) => `にぎわっている種目: ${e}（${n} 人）`, free: n => `まだ誰もいない種目: ${n}`, vs: (d, up) => up ? `昨日の自分より ${d} 速い` : `昨日の自分より ${d} 遅い`, vsM: (d, up) => `昨日の自分より ${d} 手${up ? '少ない' : '多い'}`, vsE: '昨日の自分と同じ', empty: '今なら 1 位', n: n => `${n} 人`, resume: 'つづきから', today: '今日', yest: '昨日', go: '挑戦する', goOn: 'つづきから挑戦する', none: 'まだ誰もいません。いま解けば 1 位です。', noneY: '参加した人はいませんでした。',
      load: '読み込んでいます…', fail: 'つながりませんでした。電波のある所で、もう一度試してください。', retry: 'もう一度', rank: (r, n) => `${n} 人中 ${r} 位`, rankS: r => `${r}位`, mv: n => `${n} 手`, change: '名前を変える', scr: 'この日の問題', you: 'あなた', late: '時間切れ', lateNote: '時間を過ぎたので、この種目の今日の挑戦は終わりました。',
      startT: '今日の 1 問に挑戦', rule1: '全員が同じ問題を解いて、タイムを競います。挑戦できるのは 1 日 1 回です。', rule2: m => `問題を見てから ${m} 分以内に解いて、登録してください。`, send: '参加すると、名前・この 1 本のタイム・端末を見分ける番号がサーバーに送られ、名前とタイムは順位表に載ります。ほかの記録は送りません。名前は最初に自動で付き、あとで変えられます。', see: '問題を見る', quit: 'やめる',
      sendT: 'このタイムで登録しますか？', sendNote: '登録すると、あとから変えられません。', reg: '登録する', later: 'あとで', pend: 'まだ登録していないタイムがあります', wait: '送っています…',
      share: '共有する', copy: '文をコピー', copied: 'コピーしました', post: 'X に投稿', img: '画像を保存', board: '順位表を見る', best: '今のところ 1 位！', cardT: e => `今日の${e}`, invite: '同じ問題に挑戦できます', text: (e, r, n, t, u) => `今日の${e} ${r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : ''}${r}位（${n}人中）${t}\n同じ問題に挑戦 → ${u}\n#キュブルタイマー`, textD: (e, u) => `今日の${e}に挑戦しました\n同じ問題に挑戦 → ${u}\n#キュブルタイマー`,
      nameT: '順位表の名前', nameNote: '12 文字まで。変えられるのは 1 日 1 回です。本名や連絡先は書かないでください。', nameDay: '今日はもう変えています。明日また変えられます。', nameBad: 'この名前は使えません', nameHid: '通報があったため、名前を自動のものに戻しました。', nameAuto: '自動で付ける', ok: '決定', leave: '参加をやめて、記録を消す', leaveAsk: 'サーバーにある名前と順位の記録をすべて消しますか？ 元には戻せません。端末の中の記録は残ります。',
      rep: n => `「${n}」を、ふさわしくない名前として通報しますか？`, repOk: '通報しました', repNo: '通報できるのは、今日の 1 問に参加したことがある人だけです。', close: '閉じる', busy: '少し待ってから、もう一度試してください。', blocked: 'この端末からは参加できません。', time: 'このタイムは登録できませんでした。', playing: '今日の1問' },
    en: { tab: 'Daily', next: h => `next in ${h}`, streak: n => `${n}-day streak`, hot: (e, n) => `Busiest: ${e} (${n})`, free: n => `Still empty: ${n}`, vs: (d, up) => `${d} ${up ? 'faster' : 'slower'} than yesterday`, vsM: (d, up) => `${d} ${up ? 'fewer' : 'more'} moves than yesterday`, vsE: 'Same as yesterday', empty: 'be the first', n: n => `${n} in`, resume: 'resume', today: 'Today', yest: 'Yesterday', go: 'Take the challenge', goOn: 'Resume the challenge', none: 'Nobody yet. Solve now and you are first.', noneY: 'Nobody took part.',
      load: 'Loading…', fail: 'Could not connect. Please try again when you are online.', retry: 'Try again', rank: (r, n) => `#${r} of ${n}`, rankS: r => `#${r}`, mv: n => `${n} moves`, change: 'Change name', scr: 'Scramble of the day', you: 'you', late: 'time is up', lateNote: 'Time ran out, so today\'s attempt for this event is over.',
      startT: 'Daily challenge', rule1: 'Everyone solves the same scramble. You get one attempt per day.', rule2: m => `Solve and submit within ${m} minutes after seeing the scramble.`, send: 'If you take part, your name, this one time and a number that identifies this device are sent to the server, and the name and time appear on the board. Your other times are never sent. You start with an automatic name and can change it later.', see: 'Show the scramble', quit: 'Leave',
      sendT: 'Submit this time?', sendNote: 'You cannot change it afterwards.', reg: 'Submit', later: 'Later', pend: 'You have a time that is not submitted yet', wait: 'Sending…',
      share: 'Share', copy: 'Copy text', copied: 'Copied', post: 'Post on X', img: 'Save image', board: 'See the board', best: 'First so far!', cardT: e => `Daily ${e}`, invite: 'Try the same scramble', text: (e, r, n, t, u) => `Daily ${e}: ${r === 1 ? '🥇 ' : r === 2 ? '🥈 ' : r === 3 ? '🥉 ' : ''}#${r} of ${n}, ${t}\nSame scramble → ${u}\n#KyuburuTimer`, textD: (e, u) => `I took on today's ${e}\nSame scramble → ${u}\n#KyuburuTimer`,
      nameT: 'Name on the board', nameNote: 'Up to 12 characters, once a day. Please do not use your full name or contact details.', nameDay: 'You already changed it today. Try again tomorrow.', nameBad: 'That name cannot be used', nameHid: 'Your name was reported, so it was set back to an automatic one.', nameAuto: 'Automatic', ok: 'OK', leave: 'Leave and delete my results', leaveAsk: 'Delete your name and all results on the server? This cannot be undone. Times on this device stay.',
      rep: n => `Report "${n}" as an inappropriate name?`, repOk: 'Reported', repNo: 'Only people who have taken part can report.', close: 'Close', busy: 'Please wait a moment and try again.', blocked: 'This device cannot take part.', time: 'This time could not be submitted.', playing: 'Daily' }
  };
  let A, me = {}, info = null, brd = null, ev = '333', back = 0, busy = false, msg = '', res = null, file = null, seq = 0;
  try { me = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { me = {}; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { /* 残せなくても、その場では使える */ } };
  const t = (k, ...a) => { const v = X[A.lang()][k]; return typeof v === 'function' ? v(...a) : v; }, esc = s => A.esc(s);
  const evN = id => Puzzles.EV[id][A.lang()], time = (id, x) => x.pen === 2 ? 'DNF' : id === '333fm' ? t('mv', x.t) : A.fmtT((x.t + (x.pen === 1 ? 2000 : 0)) / 1000) + (x.pen === 1 ? '+' : '');
  const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function call(method, path, body) {
    const h = {}; if (me.uid) h.authorization = 'Bearer ' + me.uid; if (body) h['content-type'] = 'application/json';
    const c = new AbortController(), k = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch('api/' + path, { method, headers: h, body: body && JSON.stringify(body), signal: c.signal, cache: 'no-store' }), o = await r.json(); if (!r.ok) throw Object.assign(Error(o.error), { code: o.error }); return o; }
    catch (e) { if (!e.code || typeof e.code !== 'string') e.code = 'net'; throw e; } finally { clearTimeout(k); }
  }
  const why = e => ({ busy: t('busy'), blocked: t('blocked'), late: t('lateNote'), time: t('time'), sol: t('time'), nameBad: t('nameBad'), nameDay: t('nameDay') })[e.code] || t('fail');
  const show = () => { if (A.U.view === 4 && !A.U.modal) A.render(); }, modal = m => { A.U.modal = m; A.renderModal(); };

  // 順位表を読みにいく。続けて押されたときは、最後のものだけを使う
  async function load() {
    const n = ++seq; brd = null; msg = ''; show();
    try { const [a, b] = await Promise.all([call('GET', 'today'), back ? null : call('GET', 'board?ev=' + ev)]); if (n !== seq) return; info = a; info.at = Date.now(); if (a.mine && a.mine.some(m => m.done) && me.did !== a.day) { me.did = a.day; keep(); } brd = b || await call('GET', `board?ev=${ev}&day=${a.day - 1}`); if (n !== seq) return; if (me.pend && me.pend.day < a.day - 1) { delete me.pend; keep(); } }
    catch (e) { if (n !== seq) return; msg = why(e); }
    show();
  }
  const mineOf = id => info && info.mine && info.mine.find(m => m.ev === id), medal = r => ['🥇', '🥈', '🥉'][r - 1] || '';
  const hm = ms => { const m = Math.max(0, Math.ceil(ms / 60000)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  function state(id) {
    const m = mineOf(id), n = info ? info.n[id] || 0 : null; if (n == null) return ''; if (m && m.done) return m.pen === 2 ? 'DNF' : `<em>${medal(m.rank)}${t('rankS', m.rank)}</em> / ${n}`; if (m) return m.left > 0 ? `<em>${t('resume')}</em>` : t('late');
    return n ? t('n', n) : `<u>${t('empty')}</u>`;
  }
  function view() {
    if (!info && !msg && !busy) { busy = true; setTimeout(() => load().finally(() => { busy = false; }), 0); }
    const m = back ? null : mineOf(ev), u = info && info.user;
    let h = `<div class="stack daily"><div class="row"><div class="h grow">${t('tab')}</div>${info && info.streak > 1 ? `<span class="pill" style="--c:var(--orange)">${t('streak', info.streak)}</span>` : ''}<span class="small muted">${info ? t('next', hm(info.left - (Date.now() - info.at))) : ''}</span></div>`;
    if (u) h += `<div class="card row"><div class="grow"><b>${esc(u.name)}</b>${u.hidden ? `<div class="small" style="color:var(--orange)">${t('nameHid')}</div>` : ''}</div><button class="pill" data-a="dName">${t('change')}</button></div>`;
    if (me.pend) h += `<button class="btn main" data-a="dSendOpen">${t('pend')}</button>`;
    if (info) { const top = Puzzles.EVENTS.map(e => [e.id, info.n[e.id] || 0]).sort((a, b) => b[1] - a[1]), free = top.filter(x => !x[1]).length; if (top[0][1]) h += `<div class="small muted">${esc(t('hot', evN(top[0][0]), top[0][1]))}${free ? ' ・ ' + t('free', free) : ''}</div>`; }
    h += `<div class="evs">${Puzzles.EVENTS.map(e => `<button class="${e.id === ev ? 'on' : ''}" data-a="dEv" data-v="${e.id}"><canvas data-ev="${e.id}"></canvas><b>${esc(evN(e.id))}</b><span>${state(e.id)}</span></button>`).join('')}</div>`;
    h += `<div class="row"><div class="h grow">${esc(evN(ev))}</div><div class="chips">${[t('today'), t('yest')].map((x, i) => `<button class="chip ${back === i ? 'on' : ''}" data-a="dDay" data-i="${i}">${x}</button>`).join('')}</div></div>`;
    if (msg) return h + `<div class="card" style="text-align:center"><p class="small muted">${esc(msg)}</p><button class="btn soft" data-a="dLoad">${t('retry')}</button></div></div>`;
    if (!back && !(m && m.done) && info) h += m && m.left <= 0 ? `<div class="card small muted">${t('lateNote')}</div>` : `<button class="btn main" data-a="dStart">${m ? t('goOn') : t('go')}</button>`;
    if (m && m.done && m.rank) h += `<button class="btn soft" data-a="dResult">${medal(m.rank)} ${t('rank', m.rank, info.n[ev] || 1)} ・ ${t('share')}</button>`;
    if (!brd) return h + `<p class="small muted" style="text-align:center">${t('load')}</p></div>`;
    h += brd.list.length ? `<div class="board">${brd.list.map(r => `<div class="${r.me ? 'me' : ''}"><i>${r.rank ? medal(r.rank) || r.rank : '—'}</i>${r.me ? `<b>${esc(r.name)}<small>${t('you')}</small></b>` : `<button data-a="dReport" data-i="${r.id}" data-v="${esc(r.name)}">${esc(r.name)}</button>`}<span>${time(ev, r)}</span></div>`).join('')}</div>` : `<p class="small muted" style="text-align:center">${t(back ? 'noneY' : 'none')}</p>`;
    if (brd.scr) h += `<div class="card"><div class="label">${t('scr')}</div><div class="alg pre" style="font-size:13px">${esc(brd.scr)}</div></div>`;
    return h + '</div>';
  }

  // ---- 重ねて出す画面 ----
  const M = {
    dstart: () => `<div class="h">${t('startT')} ・ ${esc(evN(ev))}</div><p>${t('rule1')}</p><p>${t('rule2', ev === '333fm' ? 70 : 30)}</p>${me.uid ? '' : `<div class="card small muted">${t('send')}</div>`}
      <div class="small" style="min-height:18px;margin-top:10px;color:var(--orange)">${esc(msg)}</div><div class="row"><button class="btn grow" data-a="close">${t('close')}</button><button class="btn main grow" data-a="dGo" ${busy ? 'disabled' : ''}>${busy ? t('wait') : t('see')}</button></div>`,
    dsend: () => { const p = me.pend; if (!p) return ''; return `<div class="label" style="text-align:center;margin-top:20px">${t('playing')} ・ ${esc(evN(p.ev))}</div><div class="mono" style="font-size:52px;text-align:center">${time(p.ev, p)}</div>
      <div class="seg" style="margin:14px 0">${['OK', '+2', 'DNF'].map((x, i) => p.ev === '333fm' && (i === 1 || !p.t) ? '' : `<button class="${p.pen === i ? 'on' : ''}" style="--c:${['var(--accent)', 'var(--orange)', 'var(--red)'][i]}" data-a="dPen" data-i="${i}">${x}</button>`).join('')}</div>
      <p style="text-align:center;margin:6px 0"><b>${t('sendT')}</b><br><span class="small muted">${t('sendNote')}</span></p><div class="small" style="min-height:18px;color:var(--orange);text-align:center">${esc(msg)}</div>
      <div class="row"><button class="btn grow" data-a="close">${t('later')}</button><button class="btn main grow" data-a="dSend" ${busy ? 'disabled' : ''}>${busy ? t('wait') : t('reg')}</button></div>`; },
    dresult: () => { const m = res.me; return `<div class="label" style="text-align:center;margin-top:8px">${t('playing')} ・ ${esc(evN(res.ev))}</div><div class="drank">${m.rank ? `${medal(m.rank)} ${t('rank', m.rank, res.n)}` : 'DNF'}</div><div class="small" style="text-align:center;color:var(--green);min-height:18px">${m.rank === 1 ? t('best') : ''}${info && info.streak > 1 ? ` ${t('streak', info.streak)}` : ''}</div>${versus() ? `<div class="small" id="dvs" style="text-align:center;margin-bottom:6px">${versus()}</div>` : ''}
      <canvas id="card" role="img" aria-label="${esc(shareText())}"></canvas><div class="small" id="dmsg" style="min-height:18px;text-align:center;color:var(--accent)"></div>
      <button class="btn main" id="dshare" data-a="dShare" ${navigator.share ? '' : 'hidden'}>${t('share')}</button><div class="row" style="margin-top:8px"><button class="btn grow" data-a="dCopy">${t('copy')}</button><button class="btn grow" data-a="dPost">${t('post')}</button><button class="btn grow" data-a="dImg">${t('img')}</button></div>
      <button class="btn" data-a="dBoard" style="margin-top:14px">${t('board')}</button>`; },
    dname: () => { const u = info.user; return `<div class="h">${t('nameT')}</div><p class="small muted">${t('nameNote')}</p>${u.canName ? `<input id="dnamein" maxlength="24" value="${u.auto ? '' : esc(u.name)}" placeholder="${esc(u.name)}" autocomplete="off" aria-label="${t('nameT')}">` : `<p>${t('nameDay')}</p>`}
      <div class="small" style="min-height:20px;margin-top:6px;color:var(--orange)" role="status">${esc(msg)}</div>${u.canName ? `<div class="row"><button class="btn grow" data-a="dNameAuto">${t('nameAuto')}</button><button class="btn main grow" data-a="dNameSet">${t('ok')}</button></div>` : ''}
      <button class="btn" data-a="close" style="margin-top:14px">${t('close')}</button><button class="btn soft" data-a="dLeave" style="--c:var(--red);margin-top:28px">${t('leave')}</button>`; }
  };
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
  const ACT = {
    dLoad() { info = null; load(); }, dEv(i, el) { ev = el.dataset.v; load(); }, dDay(i) { back = i; load(); },
    dStart() { msg = ''; modal({ type: 'dstart' }); },
    async dGo() {
      if (busy) return; busy = true; msg = ''; A.renderModal();
      try {
        if (!me.uid) { me.uid = newId(); try { await call('POST', 'join', { lang: A.lang() }); keep(); } catch (e) { delete me.uid; throw e; } }
        const r = await call('POST', 'start', { ev }); me.act = { day: r.day, ev, scr: r.scr }; keep(); busy = false; info = null; A.play(ev, r.scr);
      } catch (e) {
        // サーバーから消えていたら、次は新しく参加し直す
        if (e.code === 'auth') { me = {}; keep(); }
        busy = false; msg = why(e); if (A.U.modal) A.renderModal();
      }
    },
    dQuit() { delete me.act; keep(); A.leave(); A.U.view = 4; info = null; A.render(); },
    dPen(i) { me.pend.pen = i; keep(); A.pen(me.pend, i); A.renderModal(); },
    dSendOpen() { msg = ''; modal({ type: 'dsend' }); },
    async dSend() {
      if (busy || !me.pend) return; busy = true; msg = ''; A.renderModal(); const p = me.pend;
      try { const r = await call('POST', 'submit', p); delete me.pend; me.did = p.day; keep(); busy = false; ev = p.ev; back = 0; info = null; await load(); if (info) info.streak = r.streak; openResult(r.board); }
      catch (e) { busy = false; if (['late', 'none', 'time', 'sol', 'auth', 'blocked'].includes(e.code)) { delete me.pend; keep(); msg = why(e); A.U.modal = null; alert(msg); msg = ''; info = null; A.U.view = 4; A.render(); } else { msg = why(e); if (A.U.modal) A.renderModal(); } }
    },
    dResult() { if (brd && brd.me) openResult(brd); },
    dBoard() { A.U.modal = null; A.U.view = 4; A.render(); },
    async dShare() { const d = { text: shareText() }; if (file && navigator.canShare && navigator.canShare({ files: [file] })) d.files = [file]; try { await navigator.share(d); } catch (e) { /* やめたとき */ } },
    async dCopy() { try { await navigator.clipboard.writeText(shareText()); say(t('copied')); } catch (e) { prompt('', shareText()); } },
    dPost() { window.open('https://x.com/intent/post?text=' + encodeURIComponent(shareText()), '_blank', 'noopener'); },
    dImg() { if (!file) return; const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
    dName() { msg = ''; modal({ type: 'dname' }); }, dNameSet() { const v = document.querySelector('#dnamein').value; if (v.trim()) rename({ name: v }); }, dNameAuto() { rename({ auto: true }); },
    async dLeave() { if (!confirm(t('leaveAsk'))) return; try { await call('POST', 'leave', {}); me = {}; keep(); A.U.modal = null; info = null; A.render(); } catch (e) { msg = why(e); A.renderModal(); } },
    async dReport(i, el) { const name = el.dataset.v; if (!me.uid) return alert(t('repNo')); if (!confirm(t('rep', name))) return; try { await call('POST', 'report', { id: i, name }); alert(t('repOk')); load(); } catch (e) { alert(e.code === 'auth' ? t('repNo') : why(e)); } }
  };
  // 計測が終わったとき。今日の 1 問だったら、登録するか聞く
  function done(x, scr) {
    const a = me.act; if (!a || a.scr !== scr) return false;
    me.pend = { day: a.day, ev: a.ev, t: a.ev === '333fm' ? x.t : Math.round(x.t * 1000), pen: x.pen, at: x.at }; if (x.sol) me.pend.sol = x.sol; delete me.act; keep(); msg = ''; info = null; modal({ type: 'dsend' }); return true;
  }
  root.Daily = { init(a) { A = a; Object.assign(a.ACT, ACT); const q = new URLSearchParams(location.search).get('today'); if (q == null) return false; if (Puzzles.EV[q]) ev = q; history.replaceState(null, '', location.pathname); return true; }, view, modals: M, draw, done, tab: () => X[A.lang()].tab, did: () => me.did === Math.floor((Date.now() + 32400000) / 86400000), open() { info = null; msg = ''; }, on: scr => !!(me.act && me.act.scr === scr), bar: () => `<button class="evchip play" data-a="dQuit"><div><b>${t('playing')} ・ ${esc(evN(me.act.ev))}</b><span>${t('quit')} ×</span></div></button>`, stop() { if (me.act) { delete me.act; keep(); } } };
})(window);
