// 今日の 1 問のランキングと、記録の控えの受け口 (/api/…)。それ以外は、これまでどおり静的なファイルを返す。
import Cube from '../cube.js';
import { check, autoName } from './names.js';

const EVS = ['333', '222', '444', '555', '666', '777', '333oh', '333bf', '333fm', 'minx', 'pyram', 'skewb', 'sq1', 'clock'];
// これより速いものは受け取らない (ミリ秒、最少手数は手数)。世界記録より少し下
const FLOOR = { 333: 2500, 222: 300, 444: 13000, 555: 26000, 666: 50000, 777: 80000, '333oh': 4500, '333bf': 9000, '333fm': 15, minx: 19000, pyram: 500, skewb: 500, sq1: 2800, clock: 1300 };
// 集計で受け取る鍵 (今日の 1 問にない FTO も数える)
const TALLY = new Set(['u', 'smart', ...[...EVS, 'fto'].flatMap(e => ['t:' + e, 'p:' + e, 'u:' + e])]);
const MIN = 60000, DAY = 86400000, DNF = 1e12, limit = ev => ev === '333fm' ? 70 * MIN : 30 * MIN;
const dayOf = ms => Math.floor((ms + 9 * 3600000) / DAY);
class Stop extends Error { constructor(code, status = 400) { super(code); this.code = code; this.status = status; } }
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

async function who(req, env, need = true) {
  const m = /^Bearer ([0-9a-f]{32})$/.exec(req.headers.get('authorization') || ''); if (!m) { if (need) throw new Stop('auth', 401); return null; }
  const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(await hex(m[1])).first(); if (!u && need) throw new Stop('auth', 401); return u;
}
async function owner(req) { const m = /^Bearer ([0-9a-f]{32})$/.exec(req.headers.get('authorization') || ''); if (!m) throw new Stop('auth', 401); return hex(m[1]); }
// 端末ごとの控えの一覧。手の記録の控えもある端末には、その日時を mv に添える (表をまだ作っていなくても、一覧は返す)
async function backups(env, own) {
  const l = (await env.DB.prepare('SELECT dev, n, at FROM backups WHERE owner = ? ORDER BY at DESC').bind(own).all()).results;
  try { const mv = new Map((await env.DB.prepare('SELECT dev, at FROM moves WHERE owner = ?').bind(own).all()).results.map(r => [r.dev, r.at])); for (const x of l) if (mv.has(x.dev)) x.mv = mv.get(x.dev); } catch (e) { console.error(e); }
  return l;
}
let words = null, wordsAt = 0;
async function wordList(env) { if (!words || Date.now() - wordsAt > 300000) { words = (await env.DB.prepare('SELECT w FROM words').all()).results.map(r => r.w); wordsAt = Date.now(); } return words; }
const evOf = v => { if (!EVS.includes(v)) throw new Stop('ev'); return v; };

// その日の問題。表にない日は、1 年以上前の問題から決まった選び方で使い回す
async function scrambleOf(env, day, ev) {
  const r = await env.DB.prepare('SELECT scr FROM scrambles WHERE day = ? AND ev = ?').bind(day, ev).first(); if (r) return r.scr;
  const n = (await env.DB.prepare('SELECT count(*) n FROM scrambles WHERE ev = ? AND day < ?').bind(ev, day - 365).first()).n; if (!n) throw new Stop('scramble', 503);
  return (await env.DB.prepare('SELECT scr FROM scrambles WHERE ev = ? AND day < ? ORDER BY day LIMIT 1 OFFSET ?').bind(ev, day - 365, (day * 7919) % n).first()).scr;
}
// 名前を隠された人・止められた人のあつかいをそろえた、順位表
const SHOWN = 'tries t JOIN users u ON u.id = t.user WHERE t.day = ?1 AND t.ev = ?2 AND t.done = 1 AND u.blocked = 0';
async function board(env, day, ev, me) {
  const [top, n] = await env.DB.batch([
    env.DB.prepare(`SELECT t.id, u.name, t.t, t.pen, t.score, t.user FROM ${SHOWN} ORDER BY t.score, t.at LIMIT 100`).bind(day, ev),
    env.DB.prepare(`SELECT count(*) n FROM ${SHOWN}`).bind(day, ev)]);
  let rank = 0, prev = null; const list = top.results.map((r, i) => { if (r.score !== prev) { rank = i + 1; prev = r.score; } return { id: r.id, rank: r.pen === 2 ? null : rank, name: r.name, t: r.t, pen: r.pen, me: !!me && r.user === me.id }; });
  const out = { day, ev, n: n.results[0].n, list };
  if (me) { const m = (await mine(env, me, day)).find(x => x.ev === ev); if (m) out.me = m;
    // 前の日にも同じ種目を解いていれば、くらべられるように添える
    if (m && m.rank) { const p = await env.DB.prepare('SELECT score FROM tries WHERE day = ? AND ev = ? AND user = ? AND done = 1 AND pen < 2').bind(day - 1, ev, me.id).first(); if (p) out.prev = p.score; } }
  // 終わった日の問題と、自分が解き終えた問題だけ見せる
  if (day < dayOf(Date.now()) || (out.me && out.me.done)) out.scr = await scrambleOf(env, day, ev);
  return out;
}
async function mine(env, me, day) {
  const r = await env.DB.prepare(`SELECT a.ev, a.t, a.pen, a.done, a.start, CASE WHEN a.done = 1 AND a.pen < 2 THEN 1 + (SELECT count(*) FROM tries b JOIN users u ON u.id = b.user WHERE b.day = a.day AND b.ev = a.ev AND b.done = 1 AND b.score < a.score AND u.blocked = 0) END rank FROM tries a WHERE a.user = ? AND a.day = ?`).bind(me.id, day).all();
  return r.results.map(x => ({ ev: x.ev, t: x.t, pen: x.pen, done: !!x.done, rank: x.rank, left: x.done ? 0 : Math.max(0, x.start + limit(x.ev) - Date.now()) }));
}
// ある期間の、自分の順位 (カレンダー用)
const span = async (env, me, a, b) => (await env.DB.prepare(`SELECT a.day, a.ev, CASE WHEN a.pen < 2 THEN 1 + (SELECT count(*) FROM tries b JOIN users u ON u.id = b.user WHERE b.day = a.day AND b.ev = a.ev AND b.done = 1 AND b.score < a.score AND u.blocked = 0) END rank FROM tries a WHERE a.user = ? AND a.done = 1 AND a.day BETWEEN ? AND ?`).bind(me.id, a, b).all()).results.map(r => [r.day, r.ev, r.rank]);
async function streak(env, me, today) {
  const ds = (await env.DB.prepare('SELECT DISTINCT day FROM tries WHERE user = ? AND done = 1 ORDER BY day DESC LIMIT 400').bind(me.id).all()).results.map(r => r.day);
  let n = 0, d = ds[0] === today ? today : today - 1; for (const x of ds) { if (x !== d) break; n++; d--; } return n;
}
const profile = u => ({ name: u.name, auto: !!u.auto, hidden: !!u.hidden, canName: u.named < dayOf(Date.now()) });

const API = {
  // いまの様子: 種目ごとの参加人数と、自分の結果
  // ?day= を付けると、その日の人数と自分の結果も past に入れて返す
  async 'GET today'(req, env, q) {
    const now = Date.now(), day = dayOf(now), me = await who(req, env, false);
    const heads = async d => Object.fromEntries((await env.DB.prepare('SELECT t.ev, count(*) n FROM tries t JOIN users u ON u.id = t.user WHERE t.day = ? AND t.done = 1 AND u.blocked = 0 GROUP BY t.ev').bind(d).all()).results.map(r => [r.ev, r.n]));
    const o = { day, left: (day + 1) * DAY - 9 * 3600000 - now, n: await heads(day) };
    if (q.get('day')) { const d = Math.floor(+q.get('day')); if (!(d < day && d > day - 400)) throw new Stop('day'); o.past = { day: d, n: await heads(d), mine: me ? await mine(env, me, d) : [] }; }
    if (me) Object.assign(o, { user: profile(me), mine: await mine(env, me, day), streak: await streak(env, me, day) }); return o;
  },
  async 'GET month'(req, env, q) {
    const a = Math.floor(+q.get('from')), b = Math.floor(+q.get('to')); if (!(a > 0 && b >= a && b - a <= 31)) throw new Stop('day');
    return { list: await span(env, await who(req, env), a, b) };
  },
  async 'GET board'(req, env, q) {
    const today = dayOf(Date.now()), day = Math.floor(+(q.get('day') || today)); if (!(day <= today && day > today - 400)) throw new Stop('day');
    return board(env, day, evOf(q.get('ev')), await who(req, env, false));
  },
  // 初めて参加するとき。合言葉は端末が作り、こちらはハッシュだけを持つ
  async 'POST join'(req, env, q, b) {
    const m = /^Bearer ([0-9a-f]{32})$/.exec(req.headers.get('authorization') || ''); if (!m) throw new Stop('auth', 401);
    await env.DB.prepare('INSERT OR IGNORE INTO users (id, name, created) VALUES (?, ?, ?)').bind(await hex(m[1]), autoName(b.lang), Date.now()).run();
    return { user: profile(await who(req, env)) };
  },
  async 'POST name'(req, env, q, b) {
    const me = await who(req, env), day = dayOf(Date.now()); if (me.blocked) throw new Stop('blocked', 403);
    if (me.named >= day) throw new Stop('nameDay');
    const name = b.auto ? autoName(b.lang) : check(b.name, await wordList(env)); if (!name) throw new Stop('nameBad');
    // 一度隠された名前には戻せない
    if (!b.auto && await env.DB.prepare('SELECT 1 FROM reports WHERE user = ? AND name = ? GROUP BY user HAVING count(*) >= 2').bind(me.id, name).first()) throw new Stop('nameBad');
    await env.DB.prepare('UPDATE users SET name = ?, auto = ?, named = ?, hidden = NULL WHERE id = ?').bind(name, b.auto ? 1 : 0, day, me.id).run();
    return { user: profile(await who(req, env)) };
  },
  // 参加をやめる: 名前・順位・通報の記録をすべて消す
  async 'POST leave'(req, env) {
    const me = await who(req, env); if (me.blocked) throw new Stop('blocked', 403);
    await env.DB.batch(['DELETE FROM tries WHERE user = ?', 'DELETE FROM reports WHERE user = ?', 'DELETE FROM reports WHERE by = ?', 'DELETE FROM users WHERE id = ?'].map(q => env.DB.prepare(q).bind(me.id))); return { ok: true };
  },
  // 問題を受け取る。ここから時間を数える。もう受け取っていれば同じものを返す
  async 'POST start'(req, env, q, b) {
    const me = await who(req, env), ev = evOf(b.ev), now = Date.now(), day = dayOf(now); if (me.blocked) throw new Stop('blocked', 403);
    const scr = await scrambleOf(env, day, ev);
    await env.DB.prepare('INSERT OR IGNORE INTO tries (day, ev, user, start) VALUES (?, ?, ?, ?)').bind(day, ev, me.id, now).run();
    const t = await env.DB.prepare('SELECT start, done FROM tries WHERE day = ? AND ev = ? AND user = ?').bind(day, ev, me.id).first();
    if (t.done) throw new Stop('done', 409); const left = t.start + limit(ev) - now; if (left <= 0) throw new Stop('late', 409);
    return { day, ev, scr, left };
  },
  async 'POST submit'(req, env, q, b) {
    const me = await who(req, env), ev = evOf(b.ev), now = Date.now(), day = Math.floor(+b.day), pen = b.pen === 1 || b.pen === 2 ? b.pen : 0; if (me.blocked) throw new Stop('blocked', 403);
    const row = await env.DB.prepare('SELECT * FROM tries WHERE day = ? AND ev = ? AND user = ?').bind(day, ev, me.id).first(); if (!row) throw new Stop('none', 404);
    if (!row.done) {
      const fm = ev === '333fm', t = Math.round(+b.t), used = now - row.start; let sol = null;
      if (used > limit(ev) + MIN) throw new Stop('late', 409);
      if (pen < 2) {
        if (!Number.isFinite(t) || t < FLOOR[ev] || (!fm && t > used + 2000)) throw new Stop('time');
        if (fm) { sol = String(b.sol || '').slice(0, 1000); if (count(await scrambleOf(env, day, ev), sol) !== t) throw new Stop('sol'); }
      }
      const score = pen === 2 ? DNF : t + (pen === 1 && !fm ? 2000 : 0);
      await env.DB.prepare('UPDATE tries SET done = 1, t = ?, pen = ?, score = ?, sol = ?, at = ? WHERE id = ? AND done = 0').bind(pen === 2 ? null : t, pen, score, sol, now, row.id).run();
    }
    return { board: await board(env, day, ev, me), streak: await streak(env, me, dayOf(now)) };
  },
  // 名前の通報。1 回でも参加した人だけができる。別々の 2 人から来たら、自動の名前に置きかえる
  async 'POST report'(req, env, q, b) {
    const me = await who(req, env); if (me.blocked || !await env.DB.prepare('SELECT 1 FROM tries WHERE user = ? AND done = 1 LIMIT 1').bind(me.id).first()) throw new Stop('auth', 403);
    const u = await env.DB.prepare('SELECT u.* FROM tries t JOIN users u ON u.id = t.user WHERE t.id = ?').bind(Math.floor(+b.id) || 0).first(); if (!u || u.id === me.id) throw new Stop('none', 404);
    if (!u.auto && u.name === String(b.name)) {
      await env.DB.prepare('INSERT OR IGNORE INTO reports (user, name, by, at) VALUES (?, ?, ?, ?)').bind(u.id, u.name, me.id, Date.now()).run();
      const n = (await env.DB.prepare('SELECT count(*) n FROM reports WHERE user = ? AND name = ?').bind(u.id, u.name).first()).n;
      if (n >= 2) await env.DB.prepare('UPDATE users SET hidden = name, name = ?, auto = 1 WHERE id = ? AND name = ?').bind(autoName('ja'), u.id, u.name).run();
    }
    return { ok: true };
  },
  // ---- 記録の控え ----
  // 今日の 1 問に参加していなくても使える。持ち主は合言葉のハッシュで見分け、端末ごとに 1 つずつ持つ
  async 'GET backup'(req, env, q) {
    const own = await owner(req); if (!q.get('dev')) return { list: await backups(env, own) };
    const r = await env.DB.prepare('SELECT data FROM backups WHERE owner = ? AND dev = ?').bind(own, q.get('dev')).first(); if (!r) throw new Stop('none', 404); return r;
  },
  async 'POST backup'(req, env, q, b) {
    const own = await owner(req), dev = String(b.dev), data = String(b.data), size = data.length, n = Math.floor(+b.n) || 0; if (!/^[0-9a-f]{16}$/.test(dev) || !/^[gj][A-Za-z0-9+/]+=*$/.test(data) || n < 0) throw new Stop('data');
    const old = await env.DB.prepare('SELECT size FROM backups WHERE owner = ? AND dev = ?').bind(own, dev).first();
    // 控えで表がいっぱいになり、順位表まで止まるのを防ぐ
    if (size - (old ? old.size : 0) > (old ? 50000 : 0) && (await env.DB.prepare('SELECT coalesce(sum(size), 0) s FROM backups').first()).s + size > 300e6) throw new Stop('full', 507);
    await env.DB.batch([
      env.DB.prepare('INSERT INTO backups (owner, dev, n, size, at, data) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (owner, dev) DO UPDATE SET n = excluded.n, size = excluded.size, at = excluded.at, data = excluded.data').bind(own, dev, n, size, Date.now(), data),
      env.DB.prepare('DELETE FROM backups WHERE owner = ?1 AND dev NOT IN (SELECT dev FROM backups WHERE owner = ?1 ORDER BY at DESC LIMIT 8)').bind(own)]);
    return { ok: true, list: await backups(env, own) };
  },
  // ---- 手の記録の控え (スマートキューブの 1 手ごと) ----
  async 'GET bkmoves'(req, env, q) {
    const own = await owner(req), r = await env.DB.prepare('SELECT data FROM moves WHERE owner = ? AND dev = ?').bind(own, String(q.get('dev'))).first(); if (!r) throw new Stop('none', 404); return r;
  },
  async 'POST bkmoves'(req, env, q, b) {
    const own = await owner(req), dev = String(b.dev), data = String(b.data), size = data.length; if (!/^[0-9a-f]{16}$/.test(dev) || !/^[gj][A-Za-z0-9+/]+=*$/.test(data)) throw new Stop('data');
    const old = await env.DB.prepare('SELECT size FROM moves WHERE owner = ? AND dev = ?').bind(own, dev).first(), grow = size - (old ? old.size : 0);
    // 手の記録だけで 100 MB、タイムの控えと合わせて 300 MB まで。タイムの控えの側は、手の記録を数えない
    if (grow > (old ? 5000 : 0)) { const s = await env.DB.prepare('SELECT (SELECT coalesce(sum(size), 0) FROM moves) m, (SELECT coalesce(sum(size), 0) FROM backups) b').first(); if (s.m + grow > 100e6 || s.m + s.b + grow > 300e6) throw new Stop('full', 507); }
    await env.DB.batch([
      env.DB.prepare('INSERT INTO moves (owner, dev, size, at, data) VALUES (?, ?, ?, ?, ?) ON CONFLICT (owner, dev) DO UPDATE SET size = excluded.size, at = excluded.at, data = excluded.data').bind(own, dev, size, Date.now(), data),
      env.DB.prepare('DELETE FROM moves WHERE owner = ?1 AND dev NOT IN (SELECT dev FROM moves WHERE owner = ?1 ORDER BY at DESC LIMIT 8)').bind(own)]);
    return { ok: true };
  },
  // dev があればその端末の分だけ、なければすべて消す
  async 'POST unbackup'(req, env, q, b) {
    const own = await owner(req), del = table => (b.dev ? env.DB.prepare(`DELETE FROM ${table} WHERE owner = ? AND dev = ?`).bind(own, String(b.dev)) : env.DB.prepare(`DELETE FROM ${table} WHERE owner = ?`).bind(own)).run();
    try { await del('moves'); } catch (e) { if (!/no such table/.test(e.message)) throw e; }
    await del('backups'); return { ok: true };
  },
  // ---- 使われ方の集計 ----
  // だれが送ったかは見ない・残さない。知らない鍵や大きすぎる数は捨てる。表をまだ作っていないときも、エラーにしない
  async 'POST tally'(req, env, q, b) {
    const today = dayOf(Date.now()), day = Math.floor(+b.day), c = b.c && typeof b.c === 'object' ? Object.entries(b.c) : []; if (!(day <= today && day > today - 15)) throw new Stop('day');
    const ok = c.map(([k, n]) => [k, Math.floor(+n)]).filter(([k, n]) => TALLY.has(k) && n > 0).map(([k, n]) => [k, Math.min(n, k[0] === 'u' ? 1 : 1000)]); if (!ok.length) return { ok: true };
    try { await env.DB.batch(ok.map(([k, n]) => env.DB.prepare('INSERT INTO counts (day, key, n) VALUES (?, ?, ?) ON CONFLICT (day, key) DO UPDATE SET n = n + excluded.n').bind(day, k, n))); } catch (e) { if (!/no such table/.test(e.message)) throw e; }
    return { ok: true };
  },
  // ---- 管理 (kanri.html) ----
  // 使われ方: 今日の 1 問の参加者・種目・続き具合と、集計した数。記録の控えは、人数と大きさだけを数え、中身は読まない
  async 'GET stats'(req, env, q) {
    await admin(req, env); const day = dayOf(Date.now()), span = [7, 30, 90].includes(+q.get('span')) ? +q.get('span') : 30, from = day - span + 1, db = env.DB;
    const [users, fav, evs, days, fresh, bk, total] = (await db.batch([
      db.prepare('SELECT u.id user, u.name now, u.auto, u.hidden, u.blocked, u.created, count(DISTINCT t.day) days, max(t.day) last, count(t.id) n FROM users u LEFT JOIN tries t ON t.user = u.id GROUP BY u.id ORDER BY last DESC, days DESC LIMIT 500'),
      db.prepare('SELECT user, ev, count(*) n FROM tries GROUP BY user, ev ORDER BY n DESC'),
      db.prepare('SELECT ev, count(DISTINCT user) users, count(*) n, sum(CASE WHEN done = 0 AND day < ?2 THEN 1 ELSE 0 END) quit FROM tries WHERE day >= ?1 GROUP BY ev ORDER BY n DESC').bind(from, day),
      db.prepare('SELECT day, count(DISTINCT user) users, count(*) n FROM tries WHERE day >= ? GROUP BY day').bind(from),
      // 初めて参加した日ごとに、次の日と、7〜13 日後にも来た人数
      db.prepare('SELECT f.d day, count(*) n, sum(EXISTS (SELECT 1 FROM tries t WHERE t.user = f.user AND t.day = f.d + 1)) d1, sum(EXISTS (SELECT 1 FROM tries t WHERE t.user = f.user AND t.day BETWEEN f.d + 7 AND f.d + 13)) w1 FROM (SELECT user, min(day) d FROM tries GROUP BY user) f WHERE f.d >= ? GROUP BY f.d').bind(from),
      db.prepare('SELECT count(DISTINCT owner) users, count(*) devs, coalesce(sum(size), 0) size FROM backups'),
      db.prepare('SELECT count(*) n FROM users')])).map(r => r.results);
    const top = {}; for (const r of fav) (top[r.user] ||= []).length < 3 && top[r.user].push([r.ev, r.n]); for (const u of users) u.top = top[u.user] || [];
    const some = async (sql, ...a) => { try { return (await db.prepare(sql).bind(...a).all()).results; } catch (e) { if (!/no such table/.test(e.message)) throw e; return []; } };
    return { day, from, span, users, evs, days, fresh, total: total[0].n, backup: { ...bk[0], moves: (await some('SELECT coalesce(sum(size), 0) s FROM moves'))[0]?.s || 0 }, counts: (await some('SELECT day, key, n FROM counts WHERE day >= ?', from)).map(r => [r.day, r.key, r.n]) };
  },
  async 'GET admin'(req, env) {
    await admin(req, env); const day = dayOf(Date.now());
    const [rep, usr, cnt, last] = await env.DB.batch([
      env.DB.prepare('SELECT r.user, r.name, count(*) n, max(r.at) at, u.name now, u.hidden, u.blocked FROM reports r JOIN users u ON u.id = r.user GROUP BY r.user, r.name ORDER BY at DESC LIMIT 100'),
      env.DB.prepare('SELECT DISTINCT u.id user, u.name now, u.auto, u.hidden, u.blocked FROM users u JOIN tries t ON t.user = u.id WHERE t.day >= ? AND (u.auto = 0 OR u.hidden IS NOT NULL OR u.blocked = 1) LIMIT 500').bind(day - 7),
      env.DB.prepare('SELECT day, count(*) n, count(DISTINCT user) users FROM tries WHERE done = 1 AND day > ? GROUP BY day ORDER BY day DESC').bind(day - 14),
      env.DB.prepare('SELECT max(day) d FROM scrambles')]);
    return { day, reports: rep.results, users: usr.results, days: cnt.results, scramblesUntil: last.results[0].d, words: (await env.DB.prepare('SELECT w FROM words ORDER BY w').all()).results.map(r => r.w) };
  },
  async 'POST admin'(req, env, q, b) {
    await admin(req, env); const db = env.DB, id = String(b.user || '');
    if (b.act === 'hide') await db.prepare('UPDATE users SET hidden = name, name = ?, auto = 1 WHERE id = ? AND auto = 0').bind(autoName('ja'), id).run();
    else if (b.act === 'restore') await db.batch([db.prepare('DELETE FROM reports WHERE user = ? AND name = (SELECT hidden FROM users WHERE id = ?)').bind(id, id), db.prepare('UPDATE users SET name = hidden, auto = 0, hidden = NULL WHERE id = ? AND hidden IS NOT NULL').bind(id)]);
    else if (b.act === 'block' || b.act === 'unblock') await db.prepare('UPDATE users SET blocked = ? WHERE id = ?').bind(b.act === 'block' ? 1 : 0, id).run();
    else if (b.act === 'clear') await db.prepare('DELETE FROM reports WHERE user = ? AND name = ?').bind(id, String(b.name)).run();
    else if (b.act === 'word' && String(b.w || '').trim()) { await db.prepare('INSERT OR IGNORE INTO words (w) VALUES (?)').bind(String(b.w).trim().slice(0, 40)).run(); words = null; }
    else if (b.act === 'unword') { await db.prepare('DELETE FROM words WHERE w = ?').bind(String(b.w)).run(); words = null; }
    else throw new Stop('act'); return { ok: true };
  }
};
async function admin(req, env) {
  const got = req.headers.get('x-admin-key') || ''; if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 20 || await hex(got) !== await hex(env.ADMIN_KEY)) throw new Stop('auth', 403);
}
// 最少手数: 解答がそろうなら手数、だめなら null。数え方はアプリと同じ (持ち替え 0、真ん中の層 2)
function count(scr, sol) {
  const raw = sol.replace(/[()\[\]]/g, ' ').split(/\s+/).filter(Boolean), toks = Cube.parse(sol); if (!raw.length || raw.length !== toks.length || toks.length > 200) return null;
  if (!Cube.facelets(Cube.apply(Cube.make(scr), toks)).every(f => f.every(c => c === f[0]))) return null;
  return toks.reduce((a, t) => a + ('xyz'.includes(t.m) ? 0 : 'MES'.includes(t.m) ? 2 : 1), 0);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url); if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      const f = API[`${req.method} ${url.pathname.slice(5)}`]; if (!f) throw new Stop('path', 404);
      if (req.method === 'POST' && req.headers.get('origin') !== url.origin) throw new Stop('origin', 403);
      if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'x' })).success) throw new Stop('busy', 429);
      let body = {}; if (req.method === 'POST') { const max = url.pathname === '/api/backup' ? 1500000 : url.pathname === '/api/bkmoves' ? 200000 : 4000; if (+req.headers.get('content-length') > max * 3) throw new Stop('big', 413); const s = await req.text(); if (s.length > max) throw new Stop('big', 413); try { body = JSON.parse(s) || {}; } catch (e) { throw new Stop('json'); } }
      return json(await f(req, env, url.searchParams, body));
    } catch (e) { if (e instanceof Stop) return json({ error: e.code }, e.status); console.error(e); return json({ error: 'server' }, 500); }
  }
};
