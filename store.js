// 記録の入れ物: 種目と仕分けごとに分けて、端末の中 (localStorage) に置く。csTimer の書き出しも読む。
(root => {
  'use strict';
  const KEY = 'kyuburu-timer-v1', OLD = 'kyuburu-timer-before-events', EV = root.Puzzles.EV;
  const num = (v, d = 0) => isFinite(+v) ? +v : d;
  const okTime = x => x && typeof x.t === 'number' && isFinite(x.t) && isFinite(x.at);

  // 読み込んだものを、いまの形 (sess の並び) にそろえる。昔の形は times が 1 本だけだった
  function shape(d) {
    const S = Object.assign({ insp: true, known: [], ptimes: [], cres: [], crossN: 0, myAlgs: [], qlog: [], lang: '', theme: 'sumi', live: 0, deco: 0, rem: 0, split: 0, splits: {} }, d);
    const old = Array.isArray(d.times) ? d.times.filter(okTime) : [];
    let sess = Array.isArray(d.sess) ? d.sess.filter(s => s && EV[s.ev] && Array.isArray(s.times)).map((s, i) => ({ id: num(s.id, i + 1), ev: s.ev, name: String(s.name || ''), times: s.times.filter(okTime), goal: num(s.goal) })) : [];
    const ids = new Set(); for (const s of sess) { while (ids.has(s.id)) s.id++; ids.add(s.id); }
    if (!sess.length) sess = [{ id: 1, ev: '333', name: '', times: old, goal: num(d.goal) }];
    else if (old.length) { const to = sess.find(s => s.ev === '333') || (sess.push({ id: Math.max(...sess.map(s => s.id)) + 1, ev: '333', name: '', times: [], goal: 0 }), sess[sess.length - 1]); merge(to, old); }   // 古い版のアプリが書き足したぶん
    delete S.times; delete S.goal; delete S.smv;   // smv はファイルに添えた手の記録。本体には入れない (smart.js の置き場所へ合わせる)
    S.sess = sess; S.cur = sess.some(s => s.id === d.cur) ? d.cur : sess[0].id;
    // times と goal は、いま選んでいる仕分けのもの
    Object.defineProperties(S, { now: { get: () => S.sess.find(s => s.id === S.cur) }, times: { get: () => S.now.times, set: v => { S.now.times = v; } }, goal: { get: () => S.now.goal, set: v => { S.now.goal = v; } } });
    return S;
  }
  // raw は、このタブが最後に読んだか書いた中身。いまの中身と違えば、ほかのタブが書いている
  let raw = null;
  const changed = () => { try { const v = localStorage.getItem(KEY); return v != null && v !== raw; } catch (e) { return false; } };
  function load() {
    let d = null; raw = null; try { raw = localStorage.getItem(KEY); d = JSON.parse(raw); } catch (e) { /* 初めての人と同じに扱う */ }
    if (d && !d.sess && d.times && d.times.length) try { localStorage.setItem(OLD, raw); } catch (e) { /* 控えが置けなくても進む */ }
    return shape(d || {});
  }
  // 保存できたら true。いっぱいのときは、移行前の控えを消してもう一度だけ試す
  function save(S) {
    const s = JSON.stringify(S);
    try { localStorage.setItem(KEY, s); raw = s; return true; } catch (e) { /* 下でもう一度 */ }
    try { localStorage.removeItem(OLD); localStorage.setItem(KEY, s); raw = s; return true; } catch (e) { return false; }
  }
  function add(S, ev, name = '') { const s = { id: Math.max(0, ...S.sess.map(x => x.id)) + 1, ev, name, times: [], goal: 0 }; S.sess.push(s); return s; }
  // 同じ記録 (時刻とタイムが同じ) は足さない。新しい順に並べる。足した数を返す
  function merge(s, list) {
    const k = x => x.at + '|' + Math.round(x.t * 1000), have = new Set(s.times.map(k)), fresh = list.filter(x => !have.has(k(x)) && have.add(k(x)));
    s.times = [...s.times, ...fresh].map((x, i) => [x, i]).sort((a, b) => b[0].at - a[0].at || a[1] - b[1]).map(x => x[0]); return fresh.length;
  }

  // ---- csTimer ----
  const TYPE = [[/^333oh/, '333oh'], [/^(333ni|333bld|r3ni|nocache_333bld)/, '333bf'], [/^333fm/, '333fm'], [/^222/, '222'], [/^444/, '444'], [/^555/, '555'], [/^666/, '666'], [/^777/, '777'], [/^(mgm|minx)/, 'minx'], [/^pyr/, 'pyram'], [/^skb/, 'skewb'], [/^(sq|sq1)/, 'sq1'], [/^clk/, 'clock'], [/^fto/, 'fto']];
  const NAME = [[/one.?hand|\boh\b|片手/i, '333oh'], [/\bbld\b|blind|目隠/i, '333bf'], [/\bfmc?\b|最少/i, '333fm'], [/mega|メガ/i, 'minx'], [/pyra|ピラ/i, 'pyram'], [/skewb|スキューブ/i, 'skewb'], [/sq(uare)?[- ]?1|スクエア/i, 'sq1'], [/clock|クロック/i, 'clock'], [/\bfto\b|octahedron/i, 'fto'], [/([2-7])\s*[x×]\s*\1/i, m => ({ 2: '222', 3: '333', 4: '444', 5: '555', 6: '666', 7: '777' })[m[1]]]];
  function guess(type, name) {
    for (const [re, ev] of TYPE) if (re.test(type || '')) return ev;
    if (!type || type === '333') for (const [re, ev] of NAME) { const m = re.exec(name); if (m) return typeof ev === 'function' ? ev(m) : ev; }
    return '333';
  }
  // 読めたら [{ev, name, times}]、csTimer のものでなければ null
  function csTimer(d) {
    if (!d || typeof d !== 'object') return null;
    const ks = Object.keys(d).filter(k => /^session\d+$/.test(k)); if (!ks.length) return null;
    let info = {}; try { const p = d.properties || {}; info = typeof p.sessionData === 'string' ? JSON.parse(p.sessionData) : p.sessionData || {}; } catch (e) { /* 名前なしで読む */ }
    const out = [];
    for (const k of ks) {
      let list = d[k]; if (typeof list === 'string') try { list = JSON.parse(list); } catch (e) { list = []; }
      if (!Array.isArray(list) || !list.length) continue;
      const n = k.slice(7), i = info[n] || {}, raw = String(i.name ?? n), name = /^\d+$/.test(raw) ? `csTimer ${raw}` : raw, ev = guess((i.opt || {}).scrType, raw), times = [];
      list.forEach((e, j) => {
        if (!Array.isArray(e) || !Array.isArray(e[0]) || !isFinite(e[0][1])) return;
        const [pen, ms] = e[0]; let t = ms / 1000;
        if (ev === '333fm') t = Math.round(t < 1.5 ? t * 100 : t); else if (pen > 2000) t += (pen - 2000) / 1000;
        const x = { t, pen: pen < 0 ? 2 : pen > 0 ? 1 : 0, at: num(e[3], 0) || 946684800 + j }; if (e[1]) x.scr = String(e[1]).trim(); if (e[2]) x.c = String(e[2]);
        // 段階に分けて計った記録 (段階の数が合うものだけ)。途中の時刻が後ろに並んでいる
        const sp = e[0].slice(2).map(v => v / 1000).sort((a, b) => a - b); if (sp.length && sp.length === (root.Puzzles.STAGES[ev] || []).length - 1 && sp.every(v => v > 0 && v <= ms / 1000)) x.sp = sp;
        times.push(x);
      });
      if (times.length) out.push({ ev, name, times: times.reverse() });
    }
    return out;
  }
  // ---- LastCube X・Twisty Timer のバックアップ (; で区切った CSV) ----
  const PUZ = { 333: '333', 222: '222', 444: '444', 555: '555', 666: '666', 777: '777', mega: 'minx', megaminx: 'minx', pyra: 'pyram', pyraminx: 'pyram', skewb: 'skewb', sq1: 'sq1', square1: 'sq1', clock: 'clock', rubiksclock: 'clock', fto: 'fto' };
  function cells(text) {
    const sep = /;/.test(text.slice(0, text.search(/\n|$/))) ? ';' : ',', rows = []; let row = [], v = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c !== '"') v += c; else if (text[i + 1] === '"') { v += c; i++; } else q = false; }
      else if (c === '"') q = true; else if (c === sep) { row.push(v); v = ''; }
      else if (c === '\n') { row.push(v); rows.push(row); row = []; v = ''; } else if (c !== '\r') v += c;
    }
    if (v || row.length) { row.push(v); rows.push(row); } return rows;
  }
  // 読めたら [{ev, name, times}] (skip に読めなかった件数)、この形でなければ null
  function csv(text) {
    if (!/^[^\n]*time\(millis\)[^\n]*date\(millis\)/i.test(text)) return null;
    const [head, ...rows] = cells(text), col = (...n) => head.findIndex(h => n.includes(h.trim().toLowerCase())), at = { p: col('puzzle'), s: col('session', 'category'), t: col('time(millis)'), d: col('date(millis)'), scr: col('scramble'), pen: col('penalty'), c: col('remark', 'comment'), r: col('reconstruction') }, by = new Map(), out = []; out.skip = 0;
    for (const r of rows) {
      const g = k => (r[at[k]] || '').trim(); if (r.length < 2) continue;
      const raw = g('s'), key = s => s.toLowerCase().replace(/([2-7])\s*[x×]\s*\1(\s*[x×]\s*\1)?/, '$1$1$1').replace(/[^a-z0-9]/g, ''), puz = key(g('p')), base = PUZ[puz] || (NAME.some(([re]) => re.test(g('p'))) ? guess('', g('p')) : null);
      const pen = +g('pen'), ms = +g('t') - (pen === 1 ? 2000 : 0), day = +g('d');   // +2 のタイムは、2 秒を足した形で入っている
      if (!base || base === '333fm' || !g('t') || !(ms >= 0) || !(day > 0) || ![0, 1, 2].includes(pen)) { out.skip++; continue; }
      let ev = base; if (base === '333') { const e = guess('', raw); if (e === '333oh' || e === '333bf') ev = e; }
      const name = !raw || /^normal$/i.test(raw) || key(raw) === puz ? '' : raw, k = ev + '|' + name; if (!by.has(k)) { const l = { ev, name, times: [] }; by.set(k, l); out.push(l); }
      const x = { t: ms / 1000, pen, at: Math.floor(day / 1000) }, c = [g('c'), g('r')].filter(Boolean).join('\n'); if (g('scr')) x.scr = g('scr'); if (c) x.c = c; by.get(k).times.push(x);
    }
    return out;
  }
  // 読み込んだものを足す。場所が足りなければ、読み込む側の古い記録のスクランブルとメモを省いてもう一度。それでもだめなら元に戻して false
  function addAll(S, list) {
    const before = S.sess.slice(), keep = before.map(s => s.times);
    for (const slim of [false, true]) {
      const res = { sess: 0, times: 0, slim };
      for (const l of list) {
        let s = S.sess.find(x => x.ev === l.ev && x.name === l.name); if (!s) { s = add(S, l.ev, l.name); res.sess++; }
        res.times += merge(s, slim ? l.times.map((x, i) => i < 500 ? x : { t: x.t, pen: x.pen, at: x.at }) : l.times);
      }
      if (save(S)) return res;
      S.sess = before.slice(); S.sess.forEach((s, i) => { s.times = keep[i]; });
    }
    save(S); return false;
  }
  // 別の端末の書き出しや控えを足す。練習の記録も合わせ、手順は自分で変えていないものだけ入れる。設定はそのまま
  function addData(S, d) {
    const n = shape(d), arr = v => Array.isArray(v) ? v.filter(Boolean) : [], old = {}, KS = ['known', 'ptimes', 'cres', 'myAlgs', 'qlog', 'crossN', 'algx']; for (const k of KS) old[k] = S[k];
    const join = (k, key) => { const have = new Set(), l = [...arr(S[k]), ...arr(n[k])].filter(x => !have.has(key(x)) && have.add(key(x))); return l; }, newest = l => l.sort((a, b) => num(b.at) - num(a.at));
    S.algx = notes(S.algx, n.algx); S.known = join('known', x => x); S.myAlgs = join('myAlgs', x => x.id + '|' + x.a);
    S.ptimes = newest(join('ptimes', x => [x.id, x.at, Math.round(x.t * 1000)].join('|'))); S.cres = newest(join('cres', x => x.at + '|' + x.ok)); S.qlog = newest(join('qlog', x => x.at + '|' + x.c));
    S.crossN = Math.max(num(S.crossN), num(n.crossN));
    const res = addAll(S, n.sess.filter(s => s.times.length)); if (!res) { Object.assign(S, old); save(S); } return res;
  }

  // ---- 端末どうしでそろえる ----
  // S.del は消した時刻、S.mod は直した (+2・メモ・仕分けの移動・入れ直し) 時刻。鍵は記録 1 件ごと。同じ記録で食いちがったら、あとの操作を採る
  const LISTS = { known: x => 'k|' + x, myAlgs: x => 'a|' + x.id + '|' + x.a, ptimes: x => ['p', x.id, x.at, Math.round(x.t * 1000)].join('|') }, tkey = (ev, x) => ['t', ev, x.at, Math.round(x.t * 1000)].join('|'), rec = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const sig = (s, x) => [s.name, x.pen, x.c || '', x.sol || ''].join('|');
  function index(S) { const m = new Map(); for (const s of S.sess) for (const x of s.times) m.set(tkey(s.ev, x), sig(s, x)); for (const k in LISTS) for (const x of S[k] || []) m.set(LISTS[k](x), ''); return m; }
  let base = null, names = null;
  const nameOf = S => new Map(S.sess.map(s => [s.id, [s.ev, s.name]]));
  const mark = S => { base = index(S); names = nameOf(S); };   // ここまでの違いは、消した・直したに数えない
  const undel = S => { for (const k of base.keys()) if (S.del[k]) delete S.del[k]; };
  // 前に見たときとくらべて、なくなった記録と変わった記録に時刻を付ける
  function track(S) {
    if (!base) return mark(S); const cur = index(S), at = Date.now(); S.del = rec(S.del); S.mod = rec(S.mod);
    // 仕分けの名前を変えたことは S.ren に。まだ知らない端末で計った分も、新しい名前の側へ入れるため
    S.ren = rec(S.ren); for (const s of S.sess) { const o = names.get(s.id); if (o && o[0] === s.ev && o[1] !== s.name) S.ren[s.ev + '|' + o[1]] = [s.name, at]; } names = nameOf(S);
    for (const [k, v] of base) if (!cur.has(k)) { S.del[k] = at; delete S.mod[k]; } else if (cur.get(k) !== v) S.mod[k] = at;
    for (const k of cur.keys()) if (S.del[k] && !base.has(k)) { delete S.del[k]; S.mod[k] = at; }
    const ks = Object.keys(S.del); if (ks.length > 5000) for (const k of ks.sort((a, b) => S.del[a] - S.del[b]).slice(0, ks.length - 5000)) delete S.del[k];
    base = cur;
  }
  // ほかの端末の控え d を合わせる。変わった数を返す。保存できなければ false (呼んだ側で読み直す)
  // from が知っていて to が知らない名前の変更を、list の仕分けに当てる (古い順)
  const renew = (from, to) => Object.entries(from).filter(([k, v]) => Array.isArray(v) && !(to[k] && to[k][1] >= v[1])).sort((a, b) => a[1][1] - b[1][1]).map(([k, v]) => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1), String(v[0])]; });
  // 手順のメモと「消した」印。同じ手順のものは、あとに書いたほうを採る
  function notes(p, q) { const m = new Map(), txt = x => x.at + JSON.stringify([x.memo, x.off]); for (const x of [...(Array.isArray(p) ? p : []), ...(Array.isArray(q) ? q : [])]) { if (!x || !x.id) continue; const k = x.id + '|' + x.a, o = m.get(k); if (!o || num(x.at) > num(o.at) || num(x.at) === num(o.at) && txt(x) > txt(o)) m.set(k, x); } return [...m.values()]; }
  function sync(S, d) {
    const n = shape(d), mine = rec(S.ren), theirs = rec(d.ren);
    for (const [ev, a, z] of renew(mine, theirs)) for (const s of n.sess) if (s.ev === ev && s.name === a) s.name = z;
    for (const [ev, a, z] of renew(theirs, mine)) for (const s of S.sess.filter(s => s.ev === ev && s.name === a)) {
      const to = S.sess.find(x => x !== s && x.ev === ev && x.name === z); if (!to) { s.name = z; continue; }
      merge(to, s.times); if (S.cur === s.id) S.cur = to.id; S.sess = S.sess.filter(x => x !== s);
    }
    S.ren = { ...mine }; for (const k in theirs) if (Array.isArray(theirs[k]) && !(mine[k] && mine[k][1] >= theirs[k][1])) S.ren[k] = theirs[k];
    const rd = rec(d.del), rm = rec(d.mod), res = { add: 0, gone: 0, upd: 0 }; S.del = rec(S.del); S.mod = rec(S.mod);
    const kill = new Set(); for (const k in rd) if (!(S.mod[k] > rd[k])) { kill.add(k); S.del[k] = Math.max(num(S.del[k]), num(rd[k])); delete S.mod[k]; }
    // 相手の持っている 1 件を入れてよいか。こちらで消していたら、相手がそのあとに触ったときだけ
    const may = k => { if (kill.has(k)) return false; if (S.del[k]) { if (!(rm[k] > S.del[k])) return false; delete S.del[k]; } return true; };
    const loc = new Map(), drop = new Set(), put = new Map(); let moved = null;
    for (const s of S.sess) for (const x of s.times) { const k = tkey(s.ev, x); if (kill.has(k)) { drop.add(x); res.gone++; } else loc.set(k, [s, x]); }
    for (const r of n.sess) for (const x of r.times) {
      const k = tkey(r.ev, x), h = loc.get(k); if (!may(k)) continue;
      // 時刻で決まらない食いちがい (両方で仕分けの名前を変えたときなど) は、どの端末でも同じ答えになるよう文字の順で決める
      if (h && !(num(rm[k]) > num(S.mod[k]) || num(rm[k]) === num(S.mod[k]) && sig(r, x) > sig(h[0], h[1]))) continue;
      if (rm[k]) S.mod[k] = rm[k]; if (h && sig(h[0], h[1]) === sig(r, x)) continue;
      let to = S.sess.find(s => s.ev === r.ev && s.name === r.name); if (!to) { to = add(S, r.ev, r.name); to.goal = r.goal; }
      if (h) { drop.add(h[1]); res.upd++; if (h[0] !== to && h[0].id === S.cur) moved = to; } else res.add++;
      if (!put.has(to)) put.set(to, []); put.get(to).push(x); loc.set(k, [to, x]);
    }
    for (const s of S.sess.slice()) {
      const had = s.times.length; if (drop.size) s.times = s.times.filter(x => !drop.has(x)); if (put.has(s)) merge(s, put.get(s));
      // 相手の側で名前を変えた・消した仕分けは、空のまま残さない。いま開いているものは、移った先があるときだけ
      if (had && !s.times.length && S.sess.length > 1 && (s.id !== S.cur || moved)) { if (s.id === S.cur) S.cur = moved.id; S.sess = S.sess.filter(x => x !== s); }
    }
    for (const k in LISTS) {
      const f = LISTS[k], old = Array.isArray(S[k]) ? S[k] : [], have = new Set(), l = old.filter(x => !kill.has(f(x)) && !have.has(f(x)) && have.add(f(x))); res.gone += old.filter(x => kill.has(f(x))).length;
      for (const x of Array.isArray(n[k]) ? n[k] : []) if (x != null && !have.has(f(x)) && may(f(x))) { have.add(f(x)); l.push(x); if (rm[f(x)]) S.mod[f(x)] = rm[f(x)]; res.add++; }
      S[k] = k === 'ptimes' ? l.sort((a, b) => num(b.at) - num(a.at)) : l;
    }
    for (const [k, f] of [['cres', x => x.at + '|' + x.ok], ['qlog', x => x.at + '|' + x.c]]) {
      const old = Array.isArray(S[k]) ? S[k] : [], have = new Set(old.map(f)), l = [...old, ...(Array.isArray(n[k]) ? n[k] : []).filter(x => x && !have.has(f(x)) && have.add(f(x)))].sort((a, b) => num(b.at) - num(a.at)).slice(0, Math.max(2000, old.length));
      const was = new Set(old.map(f)); res.add += l.filter(x => !was.has(f(x))).length; S[k] = l;
    }
    S.crossN = Math.max(num(S.crossN), num(n.crossN));
    const nt = notes(S.algx, n.algx), had = new Set(S.algx || []); res.upd += nt.filter(x => !had.has(x)).length; S.algx = nt;
    if (!save(S)) return false; mark(S); return res;
  }
  root.Store = { load, save, add, merge, shape, csTimer, csv, addAll, addData, mark, undel, track, sync, changed, KEY, peek: () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } } };
})(window);
