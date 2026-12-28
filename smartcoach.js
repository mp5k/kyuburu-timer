// ふり返りの画面と、その分析: 診断のひとこと、段階ごとの考えた・回した、縮められる所、F2L を 1 ペアずつ、
// もっと短いクロス、なめらかさの点数。ふり返りは手と時刻の控え (kyuburu-moves) からその場で計算する。
// 保存するのは 1 本ごとの要約 (kyuburu-cases) だけ。あとでためた記録から分析するのと、直近との比較に使う。
// 短い手順さがしは smartsolve.js (worker)。
(root => {
  'use strict';
  const C = root.Cube, K = root.Smart.core;
  const RECENT = 30, FEW = 5, SLOW = 300, HESITATE = 500, EXTRA = 3, BEAT = 1.5, LEAST = 50, BUDGET = 3000, KEEP = 60000;
  const LATELY = 10, GROWN = 300, RATE = 0.1;          // 伸び: 直近の本数、縮んだと言う最小の時間と割合
  const FORM = 3;                                      // 形ごとの最速を言うのに要る、前の回数
  const COUNT = 650, ENTER = 750;                      // 開いた直後の数え上げと、動き全体の長さ (ミリ秒)
  const SIDES = [2, 1, 5, 4];               // 横の面 (緑・赤・青・橙)
  const SKEY = 'kyuburu-cases', SMAX = 2000, VER = 2;
  const ROT = ['', 'y', 'y2', "y'"], AUF = ['', 'U', 'U2', "U'"];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const W = {
    ja: { colors: ['白', '赤', '緑', '黄', '橙', '青'],
      time: 'タイム', moves: n => `${n} 手`, tps: '1 秒あたり', smooth: 'なめらかさ', smoothNote: '手を回すリズムの点数（0〜100）です。速さは入りません。段階やペアの最初の手の前の間は数えません。', smoothNone: '手の記録が足りないので、この 1 本は出しません。',
      same: '最近の平均と同じです', diff: d => `最近の平均より ${d}`, hitch: 'いちばん引っかかった所', before: n => `全体の ${n} 手目の前`, sec: v => `${v} 秒`, about: v => `約 ${v} 秒`,
      now: '今回', usual: 'いつもと比べて、いつもどおりのペースです', slow: (p, s) => `いつもと比べて、${p}が ${s} 秒長めでした`, recent: n => `最近の ${n} 本`, gain: (p, s) => `${p}が、縮めやすい所です。調子のよいときと同じなら、平均で約 ${s} 秒縮みます`, even: 'どの部分も、ばらつきは小さめです', practice: '練習する', more: n => `あと ${n} 本で、弱い所がわかります`,
      mark: '最速', markFlow: '最高', crossName: 'クロス', bestT: (n, v) => `${n}${/[A-Za-z0-9]$/.test(n) ? ' ' : ''}最速 ${v}`, bestF: v => `なめらかさ最高 ${v}`, gained: d => `（${d}）`,
      grown: '伸びた所', grownT: (p, s) => `${p}が、前より ${s} 秒縮みました`, next: n => `次に縮める所 ・ 最近の ${n} 本`, nextT: (p, s) => `${p}（平均で約 ${s} 秒）`,
      part: (step, n, turn) => step === 0 ? 'クロスの時間' : step === 1 ? `F2L ${n} ペア目を${turn ? '回す' : '探す'}時間` : `${step === 2 ? 'OLL' : 'PLL'} を${turn ? '回す' : '考える'}時間`,
      stage: '段階', think: '考えた', turn: '回した', total: '合計', count: '手数', perSec: v => `1 秒あたり ${v} 手`, stageNote: '「考えた」は、最初の手までの間と、途中で 0.6 秒を超えて止まった分です。', crossNote: 'キューブで始めた計測のクロスは、途中の停止だけです（インスペクションは含みません）。', stageTap: '行を押すと、くわしく見られます。',
      tips: '縮められる所', tipsHead: (n, s) => `${n} つ ・ 約 ${s} 秒`, noTipsHead: 'なし', noTips: '大きな無駄はありませんでした', tipsLead: 'この 1 本で直せること', tipsNote: '秒数は見積もりです。行を押すと、練習や該当の所を開きます。', tipsDoubt: '手の記録に抜けがあるため、この 1 本では出しません。',
      tipAlg: (at, own, best, name) => `${at}の手順: ${own} 手 → ${best} 手（${name}）`, tipCross: (own, best) => `クロス: ${own} 手 → ${best} 手`, tipThink: at => `${at}を短くする`,
      at: (step, n) => step === 0 ? 'クロス' : step === 1 ? `F2L ${n} ペア目` : step === 2 ? 'OLL' : 'PLL', stop: (step, n) => step === 0 ? 'クロスの途中の停止' : step === 1 ? `F2L ${n} ペア目を探す間` : `${step === 2 ? 'OLL' : 'PLL'} を考える間`,
      pairs: 'F2L の 4 ペア', find: '探した', pairHead: (n, s) => `${n} ペア目 探す ${s} 秒`, withCross: 'クロスと一緒に', withPrev: '前のペアと一緒に', pair: (n, c) => `${n} ペア目（${c[0]}と${c[1]}）`, row: (p, f, t, m, s) => `${p}: 合計 ${s} 秒、探した ${f} 秒、回した ${t} 秒、${m} 手`, pairsNote: '「探した」は最初の手までの間と、途中で 0.6 秒を超えて止まった分。行を押すと、その始まりから再生します。',
      cross: 'クロス', versus: (own, best) => `自分 ${own} 手 ・ 最短 ${best} 手`, bestYou: n => `最短でそろえました（${n} 手）`, computing: '計算中…', searching: 'ほかの手順を探しています…', rows: ['自分', '最短', '1 ペア目も一緒に', '2 ペア目まで一緒に'], replays: ['自分のクロス', '最短のクロス', '1 ペア目も一緒に', '2 ペア目まで一緒に'], hold: (d, f) => `持ち方: ${d}を下、${f}を手前。行を押すと、下の再生で動きを見られます。`, back: '自分の手順に戻す',
      cases: '出た形', stops: '持ち替えと止まった所', regrip: '持ち替え', regripHead: (n, s) => `${n} 回 ・ ${s} 秒`, regripT: '持ち替えの前後で止まった時間', regripBy: '段階ごとの持ち替え', long: 'いちばん長く止まった所', longHead: s => `最長 ${s} 秒`, noLong: '停止なし', noPause: '0.6 秒を超えて止まった所はありません', waste: "すぐ打ち消した手（R R' など）", times: n => `${n} 回`,
      stopsNote: '手数は、同じ面を同じ向きに 2 回続けると 1 手です。', regripNote: '持ち替えの時間は、持ち替えをはさんだ手と手の間のうち 0.3 秒を超えた分の合計です。', replay: '手順の再生', replayNote: '底にした面を下にしています。1 秒より長い停止は 1 秒に縮めます。' },
    en: { colors: ['white', 'red', 'green', 'yellow', 'orange', 'blue'],
      time: 'Time', moves: n => `${n} moves`, tps: 'Per second', smooth: 'Flow', smoothNote: 'A 0–100 score for the rhythm of your turning, not your speed. The wait before the first move of each step and pair is left out.', smoothNone: 'Not enough moves to score this solve.',
      same: 'Same as your recent average', diff: d => `${d} from your recent average`, hitch: 'Biggest hitch', before: n => `before move ${n} overall`, sec: v => `${v} s`, about: v => `about ${v} s`,
      now: 'This solve', usual: 'Compared with usual, about your normal pace', slow: (p, s) => `Compared with usual, ${p} took ${s} s longer`, recent: n => `Last ${n} solves`, gain: (p, s) => `The easiest place to gain is ${p}. Matching your good solves would save about ${s} s on average`, even: 'No part varies much', practice: 'Practice', more: n => `${n} more solves to find your weak spot`,
      mark: 'best', markFlow: 'best', crossName: 'cross', bestT: (n, v) => `Best ${n} ${v}`, bestF: v => `Best flow ${v}`, gained: d => ` (${d})`,
      grown: 'Improved', grownT: (p, s) => `${p[0].toUpperCase()}${p.slice(1)} is ${s} s faster than before`, next: n => `Work on next ・ last ${n}`, nextT: (p, s) => `${p[0].toUpperCase()}${p.slice(1)} (about ${s} s)`,
      part: (step, n, turn) => step === 0 ? 'the cross' : step === 1 ? `${turn ? 'turning' : 'finding'} F2L pair ${n}` : `${turn ? 'turning' : 'thinking before'} ${step === 2 ? 'OLL' : 'PLL'}`,
      stage: 'Step', think: 'Think', turn: 'Turn', total: 'Total', count: 'Moves', perSec: v => `${v} moves per second`, stageNote: '"Think" is the wait before the first move plus any stop beyond 0.6 s.', crossNote: 'When the cube starts the timer, the cross only counts stops (inspection is not included).', stageTap: 'Tap a row for details.',
      tips: 'Where to save', tipsHead: (n, s) => `${n} ・ about ${s} s`, noTipsHead: 'none', noTips: 'Nothing big was wasted', tipsLead: 'What you could fix in this solve', tipsNote: 'The seconds are estimates. Tap a line to practise or to see the spot.', tipsDoubt: 'Some moves are missing from this solve, so there are no estimates.',
      tipAlg: (at, own, best, name) => `${at} algorithm: ${own} → ${best} moves (${name})`, tipCross: (own, best) => `Cross: ${own} → ${best} moves`, tipThink: at => `Shorten ${at}`,
      at: (step, n) => step === 0 ? 'Cross' : step === 1 ? `F2L pair ${n}` : step === 2 ? 'OLL' : 'PLL', stop: (step, n) => step === 0 ? 'the stops in the cross' : step === 1 ? `the search for F2L pair ${n}` : `the wait before ${step === 2 ? 'OLL' : 'PLL'}`,
      pairs: 'F2L pairs', find: 'Find', pairHead: (n, s) => `Pair ${n}: find ${s} s`, withCross: 'With the cross', withPrev: 'With the pair before', pair: (n, c) => `Pair ${n} (${c[0]} and ${c[1]})`, row: (p, f, t, m, s) => `${p}: total ${s} s, find ${f} s, turn ${t} s, ${m} moves`, pairsNote: '"Find" is the wait before the first move plus any stop beyond 0.6 s. Tap a row to replay from its start.',
      cross: 'Cross', versus: (own, best) => `Yours ${own} ・ shortest ${best}`, bestYou: n => `Shortest possible (${n})`, computing: 'Working…', searching: 'Looking for more…', rows: ['Yours', 'Shortest', 'With pair 1', 'With pairs 1 and 2'], replays: ['Your cross', 'Shortest cross', 'With pair 1', 'With pairs 1 and 2'], hold: (d, f) => `Hold ${d} down, ${f} in front. Tap a line to watch it below.`, back: 'Back to yours',
      cases: 'Cases', stops: 'Regrips and stops', regrip: 'Regrips', regripHead: (n, s) => `${n} ・ ${s} s`, regripT: 'Stopped around regrips', regripBy: 'Regrips by step', long: 'Longest pauses', longHead: s => `longest ${s} s`, noLong: 'no stops', noPause: 'No pause longer than 0.6 s', waste: "Undone right away (R R' etc.)", times: n => `${n}`,
      stopsNote: 'Two turns of the same face in the same direction count as one move.', regripNote: 'Regrip time adds up the time beyond 0.3 s between the two moves around each regrip.', replay: 'Replay', replayNote: 'The side you built on is at the bottom. Pauses longer than 1 s are shortened to 1 s.' }
  };
  let A = null;
  const w = k => W[A.lang()][k];
  const sec = v => (v / 1000).toFixed(2), sec1 = v => (v / 1000).toFixed(1);
  const esc = s => A.esc(s);

  // ---- F2L を 1 ペアずつ ----
  // 底の面が b のときの 4 つの差し込み口 (角と中段の辺) のマスと、横の 2 色
  const slotsOf = [];
  function slots(b) {
    if (slotsOf[b]) return slotsOf[b];
    const all = K.POS.map((_, i) => i), of = p => all.filter(i => K.POS[i].join() === p), corners = new Map();
    K.POS.forEach(p => { if (p.every(v => v) && p.reduce((s, v, k) => s + v * K.NORMALS[b][k], 0) === 1) corners.set(p.join(), p); });
    return slotsOf[b] = [...corners.values()].map(c => {
      const edge = of(c.map((v, k) => K.NORMALS[b][k] ? 0 : v).join());
      return { need: [...edge, ...of(c.join())], colors: edge.map(i => Math.floor(i / 9)).sort((x, y) => SIDES.indexOf(x) - SIDES.indexOf(y)) };
    });
  }
  // クロスがそろっていて、そろった差し込み口が n 個以上に初めてなった手を、n ペア目の完成とする。あとで崩れても取り消さない
  function pairs(rec, a) {
    const b = a.res.b, cross = a.res.at[0]; if (!isFinite(cross)) return [];
    const list = slots(b), since = list.map(() => null), done = [], st = C.make(rec.s);
    for (let i = 0; i <= a.toks.length && done.length < 4; i++) {
      if (i) C.turn(st, a.toks[i - 1]);
      const k = K.keyOf(st), ok = list.map(s => K.fits(k, s.need));
      ok.forEach((v, s) => { if (!v) since[s] = null; else if (since[s] === null) since[s] = i; });
      if (i < cross || !K.fits(k, K.NEED[b][0])) continue;
      const count = ok.filter(Boolean).length;
      // 新しくそろった口のうち、先にそろったものから数える
      while (done.length < count) done.push({ slot: list.map((_, s) => s).filter(s => ok[s] && !done.some(d => d.slot === s)).sort((x, y) => since[x] - since[y])[0], to: i });
    }
    return done.map((d, n) => {
      const from = n ? done[n - 1].to : cross, to = d.to, v = { colors: list[d.slot].colors, from, to, jump: Math.max(0, a.moves.findIndex(m => m.to >= from)) };
      if (to === from) return Object.assign(v, { with: n ? 'withPrev' : 'withCross', total: 0, think: 0, exec: 0, count: 0 });
      return Object.assign(v, K.span(rec.t, from, to), { count: a.moves.filter(m => m.from >= from && m.from < to).length });
    });
  }
  // 段階ごとの合計・考えた・回した。F2L は 4 ペアの合計 (そろわなかった残りがあれば足す)
  function stages(rec, a, list) {
    const n = a.toks.length;
    return a.res.at.map((end, k) => {
      const from = k ? a.res.at[k - 1] : 0; if (!isFinite(from)) return null;
      const to = Math.min(end, n);
      let sum;
      if (k === 1) {
        const rest = list.length ? list[list.length - 1].to : from;
        sum = [...list, K.span(rec.t, rest, to)].reduce((s, p) => ({ total: s.total + p.total, think: s.think + p.think, exec: s.exec + p.exec }), { total: 0, think: 0, exec: 0 });
      } else sum = K.span(rec.t, from, to);
      return { ...sum, done: isFinite(end), count: a.steps[k].count };
    });
  }

  // ---- なめらかさ ----
  // 同じ軸の続きの手は 1 つにまとめ、部分の最初の手の前の間は除いて、間がどれだけそろっているかを 0〜100 で表す
  function rhythm(rec, a, list) {
    const heads = new Set([0, ...a.res.at, ...list.flatMap(p => [p.from, p.to])]), units = [];
    a.toks.forEach((t, i) => { const u = units[units.length - 1]; if (u && !heads.has(i) && K.AXIS[a.toks[u.last].m] === K.AXIS[t.m]) u.last = i; else units.push({ first: i, last: i }); });
    const gaps = units.slice(1).map((u, k) => ({ i: u.first, g: rec.t[u.first] - rec.t[units[k].last] })).filter(v => !heads.has(v.i));
    if (gaps.length < 10) return null;
    const sorted = gaps.map(v => v.g).sort((x, y) => x - y), h = sorted.length >> 1, m = Math.max(LEAST, sorted.length % 2 ? sorted[h] : (sorted[h - 1] + sorted[h]) / 2);
    const sum = gaps.reduce((s, v) => s + v.g, 0); if (!sum) return null;
    const worst = gaps.reduce((x, v) => v.g > x.g ? v : x);
    return { score: Math.round(100 * gaps.reduce((s, v) => s + Math.min(v.g, BEAT * m), 0) / sum), worst: worst.g, at: Math.max(0, a.moves.findIndex(mv => mv.to >= worst.i)) };
  }

  // ---- 1 本ぶんの材料 ----
  // v: 診断の部分ごとの時間。0 クロス / 1〜8 F2L の各ペアの探した・回した / 9, 10 OLL の考えた・回した / 11, 12 PLL
  // th: 考えた時間。0 クロス / 1〜4 F2L の各ペア / 5 OLL / 6 PLL。飛ばした所と一緒にそろったペアは空けておく
  function measure(rec, a) {
    const list = pairs(rec, a), st = stages(rec, a, list), v = new Array(13), th = new Array(7), at = a.res.at;
    if (st[0] && st[0].done && at[0]) { v[0] = st[0].total; th[0] = st[0].think; }
    list.forEach((p, n) => { if (!p.with) { v[1 + n * 2] = p.think; v[2 + n * 2] = p.exec; th[1 + n] = p.think; } });
    [[9, 5, 2], [11, 6, 3]].forEach(([i, j, k]) => { if (st[k] && st[k].done && at[k] > at[k - 1]) { v[i] = st[k].think; v[i + 1] = st[k].exec; th[j] = st[k].think; } });
    const r = rhythm(rec, a, list);
    return { list, st, v, th, rhythm: r, score: r ? r.score : undefined };
  }

  // ---- 出た形の見分け ----
  // 右手前の角と辺が、どこにどの向きであるか
  function frCode(st) {
    const f = C.facelets(st).flat(), c = n => f[n * 9 + 4];
    const spot = colors => {
      const groups = new Map(); K.POS.forEach((p, i) => { if (p.filter(v => v).length === colors.length) groups.set(p.join(), [...(groups.get(p.join()) || []), i]); });
      for (const [id, g] of groups) if (colors.every(v => g.some(i => f[i] === v))) return `${id}:${g.findIndex(i => f[i] === colors[0])}`;
    };
    return `${spot([c(3), c(2), c(1)])} ${spot([c(2), c(1)])}`;
  }
  let f2l = null;
  // 左の口の手順（l）の形は、y' で右手前の口へ回してから控える
  const f2lTable = () => f2l || (f2l = new Map(root.DATA.cases[0].flatMap((c, i) => AUF.map(u => [frCode(C.apply(C.apply(C.make(c.s), c.l ? "y'" : ''), u)), i]))));
  // 底を下にした持ち方 held で、横の 2 色が colors の口の形。角か辺がほかの口にあるなど、41 形に当てはまらなければ -1
  function caseOfPair(held, colors) {
    for (const r of ROT) {
      const st = C.apply(C.clone(held), r), f = C.facelets(st), pair = [f[2][4], f[1][4]];
      if (colors.every(c => pair.includes(c))) { const i = f2lTable().get(frCode(st)); return i === undefined ? -1 : i; }
    }
    return -1;
  }
  // 出た形の番号 [F2L の 4 ペア, OLL, PLL]。わからなければ null、前と一緒にそろったペアは -2、OLL と PLL の飛ばしは -1
  function casesOf(rec, a, list) {
    const out = [null, null, null, null, null, null], st = C.make(rec.s); let done = 0;
    list.forEach((p, n) => {
      if (p.with) { out[n] = -2; return; }
      while (done < p.from) C.turn(st, a.toks[done++]);
      const i = caseOfPair(C.apply(C.clone(st), K.TILT[a.res.b]), p.colors);
      if (i >= 0) out[n] = i;
    });
    const found = root.SmartDrill.math.cased(C.make(rec.s), a.toks, rec.t, a.res) || {};
    if (found[2]) out[4] = found[2].c; if (found[3]) out[5] = found[3].c;
    return out;
  }
  // 手順の手数: キューブが数えるのと同じ数え方 (中段は 2 手、持ち替えは数えない)
  const algLen = alg => K.htm(root.SmartDrill.math.outer(alg.toks).list).length;
  // 形の番号から、その形で選んでいる手順の手数
  const chosen = cases => cases.map((c, k) => { const step = k < 4 ? 1 : k - 2; return c !== null && c >= 0 ? algLen(A.algOf(c, step)) : null; });

  // ---- 1 本ごとの要約 ----
  // { k: 記録の鍵, v: 版, b: 底の面, d: [クロス, ペア 1〜4, OLL, PLL] の [考えた ms, 回した ms, 手数] (そろわなければ null),
  //   c: 形の番号, n: 選んでいた手順の手数, s: なめらかさ, x: 怪しい印, i: インスペクションの ms (使ったときだけ) }
  let sums = null;
  const valid = r => !!r && r.v === VER && typeof r.k === 'string' && Array.isArray(r.d) && r.d.length === 7 && r.d.every(v => v === null || Array.isArray(v) && v.length === 3) && Array.isArray(r.c) && r.c.length === 6 && Array.isArray(r.n);
  function summaries() {
    if (sums) return sums;
    try { const l = JSON.parse(localStorage.getItem(SKEY)); return sums = Array.isArray(l) ? l.filter(valid) : []; } catch (e) { return sums = []; }
  }
  addEventListener('storage', e => { if (e.key === SKEY) sums = null; });
  function summary(rec, insp) {
    const a = K.analyze(rec), m = measure(rec, a), c = casesOf(rec, a, m.list), seg = v => v ? [Math.round(v.think), Math.round(v.exec), v.count] : null;
    const stage = k => m.st[k] && m.st[k].done ? seg(m.st[k]) : null;
    const out = { k: rec.k, v: VER, b: a.res.b, d: [stage(0), ...[0, 1, 2, 3].map(n => seg(m.list[n])), stage(2), stage(3)], c, n: chosen(c), s: m.score === undefined ? null : m.score };
    if (rec.x) out.x = 1; if (insp !== null && insp !== undefined) out.i = Math.round(insp);
    return out;
  }
  // 新しい順に 2000 件まで。書けなければ古いものから減らす
  function write(l) {
    while (l.length) { try { localStorage.setItem(SKEY, JSON.stringify(l)); sums = l; return; } catch (e) { l = l.slice(0, Math.floor(l.length * 0.8)); } }
    localStorage.removeItem(SKEY); sums = [];
  }
  const keep = (rec, insp) => { const v = summary(rec, insp); write([v, ...summaries().filter(r => r.k !== v.k)].slice(0, SMAX)); return v; };
  // 手の記録が書けないときは、要約のほうを先に減らす。減らせたら true
  function shrink() { const l = summaries(); if (!l.length) return false; write(l.slice(0, Math.floor(l.length * 0.8))); return true; }
  // 要約から、診断の材料を読む
  function fromSummary(r) {
    const v = new Array(13), th = new Array(7);
    if (r.d[0] && r.d[0][2]) { v[0] = r.d[0][0] + r.d[0][1]; th[0] = r.d[0][0]; }
    for (let n = 0; n < 4; n++) { const p = r.d[1 + n]; if (p && r.c[n] !== -2) { v[1 + n * 2] = p[0]; v[2 + n * 2] = p[1]; th[1 + n] = p[0]; } }
    [[9, 5], [11, 6]].forEach(([i, j]) => { const s = r.d[j]; if (s && s[2]) { v[i] = s[0]; v[i + 1] = s[1]; th[j] = s[0]; } });
    return { v, th, score: typeof r.s === 'number' ? r.s : undefined };
  }
  const recKey = x => `${A.S.now.ev}|${x.at}|${Math.round(x.t * 1000)}`;
  // 比べられる記録か: 同じ種目で、消していない、DNF でない、最後までそろった、怪しい印がない
  function usable() {
    const ev = A.S.now.ev, alive = new Map();
    for (const g of A.S.sess) if (g.ev === ev) for (const x of g.times) if (x.pen !== 2) alive.set(`${ev}|${x.at}|${Math.round(x.t * 1000)}`, x);
    return { alive, good: r => !r.x && alive.has(r.k) && !!r.d[6] };
  }
  // 比べる記録: 比べられる記録の、直近の 30 本
  function history(rec) {
    const { alive, good } = usable(), list = [];
    for (const r of summaries()) { if (good(r)) list.push(r); if (list.length > RECENT) break; }
    return { others: list.filter(r => r.k !== rec.k).slice(0, RECENT).map(fromSummary), recent: list.slice(0, RECENT).map(fromSummary), mine: !rec.x && alive.has(rec.k) };
  }

  // ---- 部分の最速 ----
  // それより前の記録と比べて、いちばん先に当てはまる 1 つ: F2L、OLL と PLL の全体、その形、クロス、なめらかさ。全体の自己ベストのときは出さない
  const part = (r, k) => r.d[k] && r.d[k][2] ? r.d[k][0] + r.d[k][1] : undefined;
  const whole = [r => r.d.slice(1, 5).every(Boolean) ? r.d.slice(1, 5).reduce((s, p) => s + p[0] + p[1], 0) : undefined,
    r => r.c[4] === -1 ? undefined : part(r, 5), r => r.c[5] === -1 ? undefined : part(r, 6), r => part(r, 0)];
  function best(key) {
    const all = summaries(), at = all.findIndex(r => r.k === key); if (at < 0) return null;
    const me = all[at], { good } = usable(); if (!good(me)) return null;
    const i = A.S.times.findIndex(x => recKey(x) === key); if (i >= 0 && A.isPb(i)) return null;
    const older = all.slice(at + 1).filter(good);
    // short は、置き場所が狭いときの、差を省いた形
    const found = (stage, gain, short, diff) => ({ stage, gain, short, text: short + w('gained')(diff) });
    // 時間は画面の表示 (100 分の 1 秒で切り捨て) で上回ったときだけ
    const faster = (value, need, name, stage, list = older) => {
      const now = value(me); if (now === undefined) return null;
      const past = list.map(value).filter(v => v !== undefined); if (past.length < need) return null;
      const gain = Math.floor(Math.min(...past) / 10) - Math.floor(now / 10);
      return gain > 0 ? found(stage, gain, w('bestT')(name(), A.fmtT(now / 1000)), `−${(gain / 100).toFixed(2)}`) : null;
    };
    const form = step => {
      const j = step + 2, c = me.c[j]; if (c === null || c < 0) return null;
      const name = () => (step === 3 ? 'PLL ' : '') + A.gname(root.DATA.cases[step - 1][c].n);
      return faster(whole[step - 1], FORM, name, step, older.filter(r => r.c[j] === c));
    };
    const top = (...l) => l.filter(Boolean).sort((x, y) => y.gain - x.gain)[0];
    const smooth = () => {
      const past = older.map(r => r.s).filter(v => typeof v === 'number'); if (typeof me.s !== 'number' || past.length < FEW) return null;
      const gain = me.s - Math.max(...past);
      return gain > 0 ? found(-1, gain, w('bestF')(me.s), `+${gain}`) : null;
    };
    return faster(whole[0], FEW, () => 'F2L', 1)
      || top(faster(whole[1], FEW, () => 'OLL', 2), faster(whole[2], FEW, () => 'PLL', 3))
      || top(form(2), form(3))
      || faster(whole[3], FEW, () => w('crossName'), 0)
      || smooth();
  }
  // 計測の画面の輪の中に出すひとこと。描き直しのたびに呼ばれるので、変わらない間は控えを返す
  let badged = null;
  function badge(x) {
    if (!x) return null;
    const sig = [recKey(x), x.pen, summaries(), A.S.times.length, A.lang()];
    if (!badged || badged.sig.some((v, i) => v !== sig[i])) { const b = best(sig[0]); badged = { sig, v: b && { key: sig[0], text: b.text, short: b.short } }; }
    return badged.v;
  }
  // 速いほうから q の位置
  const quantile = (l, q) => { const s = [...l].sort((x, y) => x - y), p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i); };
  const column = (rows, i) => rows.map(v => v[i]).filter(x => x !== undefined);
  // 値がいちばん大きい部分。FEW 本に足りない部分は候補にしない
  function pick(rows, value) {
    let top = null;
    for (let i = 0; i < 13; i++) {
      const l = column(rows, i); if (l.length < FEW) continue;
      const x = value(i, l); if (x !== null && (!top || x > top.x)) top = { i, x };
    }
    return top;
  }
  const stepOf = i => i === 0 ? 0 : i <= 8 ? 1 : i <= 10 ? 2 : 3;
  const partName = i => w('part')(stepOf(i), Math.ceil(i / 2), i > 0 && i % 2 === 0);
  const mean = l => l.reduce((s, x) => s + x, 0) / l.length;
  // 直近の 10 本の平均が、その前の 20 本より 0.3 秒以上かつ 1 割以上縮んだ部分のうち、縮みがいちばん大きいもの。
  // たまたまの速い 1 本で伸びと言わないように、中央値も小さくなっていることを見る
  function growth(rows) {
    const now = rows.slice(0, LATELY), before = rows.slice(LATELY, RECENT); if (before.length < LATELY) return null;
    let top = null;
    for (let i = 0; i < 13; i++) {
      const l = column(now, i), p = column(before, i); if (l.length < FEW || p.length < LATELY) continue;
      const x = mean(p) - mean(l);
      if (x >= GROWN && x >= mean(p) * RATE && quantile(l, 0.5) < quantile(p, 0.5) && (!top || x > top.x)) top = { i, x };
    }
    return top;
  }
  // now: この 1 本の材料
  function diagnose(h, now) {
    if (h.others.length < FEW) return { need: FEW - h.others.length };
    const mine = h.mine && now.st[3] && now.st[3].done ? now.v : null, grown = growth(h.recent.map(d => d.v));
    return {
      n: h.recent.length, mine: !!mine, grown,
      late: mine && pick(h.others.map(d => d.v), (i, l) => mine[i] === undefined ? null : mine[i] - quantile(l, 0.5)),
      // 伸びた部分は、前の遅い記録のせいでばらつきが大きく見えるので、次に縮める所には選ばない
      gain: pick(h.recent.map(d => d.v), (i, l) => grown && grown.i === i ? null : mean(l) - quantile(l, 0.25))
    };
  }

  // ---- 縮められる所 ----
  // best: 最短のクロスの手数 (まだ分からなければ null)
  function tips(rec, a, m, h, best) {
    if (rec.x) return null;
    const out = new Map(), put = (key, ms, v) => { if (ms > 0 && (!out.has(key) || out.get(key).ms < ms)) out.set(key, { ms, ...v }); };
    // 回している間の 1 手の平均
    const think = m.st.reduce((s, v) => s + (v ? v.think : 0), 0), per = a.moves.length ? (rec.t[rec.t.length - 1] - think) / a.moves.length : 0;
    const found = casesOf(rec, a, m.list), lens = chosen(found);
    // 手順より 3 手以上多い所 (F2L の 4 ペア、OLL、PLL)
    ['p1', 'p2', 'p3', 'p4', 'o', 'l'].forEach((key, k) => {
      const step = k < 4 ? 1 : k - 2, i = found[k], own = k < 4 ? m.list[k] && m.list[k].count : a.steps[step] && a.steps[step].count, len = lens[k];
      if (len === null || own - len < EXTRA) return;
      const name = (step === 3 ? 'PLL ' : '') + A.gname(root.DATA.cases[step - 1][i].n);
      put(key, (own - len) * per, { kind: 'alg', step, i, text: w('tipAlg')(w('at')(step, k + 1), own, len, name) });
    });
    // 考えた時間が、いつもより長い所
    const keys = ['c', 'p1', 'p2', 'p3', 'p4', 'o', 'l'], steps = [0, 1, 1, 1, 1, 2, 3];
    m.th.forEach((v, i) => {
      const l = column(h.others.map(d => d.th), i); if (v === undefined || l.length < FEW) return;
      const over = v - quantile(l, 0.5);
      if (over >= HESITATE) put(keys[i], over, { kind: 'think', step: steps[i], text: w('tipThink')(w('stop')(steps[i], i)) });
    });
    if (best !== null && m.st[0] && m.st[0].done && a.steps[0].count - best >= EXTRA) put('c', (a.steps[0].count - best) * per, { kind: 'cross', text: w('tipCross')(a.steps[0].count, best) });
    return [...out.values()].sort((x, y) => y.ms - x.ms).slice(0, 3);
  }

  // ---- 短い手順さがし (worker) ----
  let worker = null, job = null, idle = 0, seq = 0;
  const results = new Map();
  function stop() { clearTimeout(idle); if (worker) worker.terminate(); worker = null; job = null; }
  // 手が空いた worker は、表を作り直さずに済むように少しの間残す
  const rest = () => { clearTimeout(idle); idle = setTimeout(stop, KEEP); };
  function ask(key, held) {
    if (results.has(key)) return results.get(key);
    if (job && job.key === key) return job.r;
    if (job) stop();
    clearTimeout(idle);
    try {
      if (!worker) {
        worker = new Worker('smartsolve.js'); worker.onmessage = hear;
        worker.onerror = () => { const j = job; stop(); if (j) { Object.assign(j.r, { done: true }); refresh(j.key); } };
      }
    } catch (e) { return { done: true }; }
    job = { id: ++seq, key, r: {} }; worker.postMessage({ id: job.id, st: held, budget: BUDGET });
    return job.r;
  }
  function hear(e) {
    const d = e.data; if (!job || d.id !== job.id) return;
    const { id, ...got } = d, key = job.key; Object.assign(job.r, got);
    if (got.done) { results.set(key, job.r); job = null; rest(); }
    refresh(key);
  }

  // ---- 画面 ----
  let view = null;   // いま開いているふり返り
  const modal = () => A.U.modal && A.U.modal.type === 'review' ? A.U.modal : null;
  const isOpen = k => modal().open && modal().open[k] ? ' open' : '';
  const fold = (k, title, inner) => inner ? `<details class="card sm-fold" data-k="${k}"${isOpen(k)}>${heading(title, inner.head)}${inner.body}</details>` : '';
  const heading = (title, head) => `<summary>${title}<span>${head}</span></summary>`;
  const note = t => `<div class="small muted sm-pn">${t}</div>`;
  // 考えた (薄い色) と回した (濃い色) の 1 本の横棒と、その下の秒。delay は伸び始めるまでの秒
  const bar = (v, whole, label, delay) => {
    const pct = x => whole > 0 ? Math.min(100, 100 * x / whole).toFixed(1) : 0;
    return `<span class="sm-bm"><span class="sm-bar" aria-hidden="true"><span class="sm-fill" style="--d:${delay}s"><i class="t" style="width:${pct(v.think)}%"></i><i style="width:${pct(v.exec)}%"></i></span></span><small><b>${label} ${sec(v.think)}</b> <span>${w('turn')} ${sec(v.exec)}</span></small></span>`;
  };
  const legend = (first, label) => `<div class="sm-grid sm-ph"><span>${first}</span><span class="sm-legend"><i class="t"></i>${label}<i></i>${w('turn')}</span><span>${w('total')}</span><span>${w('count')}</span></div>`;

  // ---- 開いた直後の動き ----
  const counted = (kind, v) => kind === 'time' ? A.fmtT(v) : kind === 'int' ? String(Math.round(v)) : v.toFixed(2);
  // 数え上げる数字。本当の値は始めから置いて (場所がずれず、読み上げもこの値だけ)、途中の値は data-v に入れて上に重ねる
  const num = (text, to, kind) => view.enter && /^[\d:.]+\+?$/.test(text) ? `<span class="sm-count" data-k="${kind}" data-to="${to}" data-v="${counted(kind, 0)}">${text}</span>` : `<span>${text}</span>`;
  let motion = null;   // 動いている間の、最後の姿にする関数
  const STOPS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  function enter() {
    const el = document.querySelector('#modal .sm-enter'); if (!el) return;
    const list = [...el.querySelectorAll('.sm-count')], t0 = performance.now(); let raf = 0;
    const end = () => {
      motion = null; cancelAnimationFrame(raf); clearTimeout(timer); STOPS.forEach(k => removeEventListener(k, end, true));
      el.classList.remove('sm-enter'); list.forEach(n => { n.classList.remove('sm-count'); delete n.dataset.v; });
    };
    const step = () => {
      const p = Math.min(1, (performance.now() - t0) / COUNT), k = 1 - (1 - p) ** 3;
      list.forEach(n => { if (n.dataset.v !== undefined) n.dataset.v = counted(n.dataset.k, n.dataset.to * k); });
      if (p < 1) raf = requestAnimationFrame(step);
    };
    const timer = setTimeout(end, ENTER);
    motion = end; STOPS.forEach(k => addEventListener(k, end, { capture: true, passive: true })); step();
  }
  // 折りたたみを開くときは中身をなめらかに出す。4 ペアの棒は、その 1 本で最初に開いたときだけ伸びる
  const seen = new Set(), grown = new Set();
  function animate(d) {
    if (calm.matches || !view) return;
    const mark = (c, ms) => { d.classList.add(c); setTimeout(() => d.classList.remove(c), ms); };
    mark('sm-anim', 250);
    if (d.dataset.k === 'pairs' && !grown.has(view.key)) { grown.add(view.key); mark('sm-grow', 700); }
  }

  function boxes(rec, a, x) {
    const total = x.pen === 2 ? rec.t[rec.t.length - 1] / 1000 : x.t, m = modal(), r = view.m.rhythm, score = r && !rec.x ? r.score : null;
    const time = A.show(x), tps = total > 0 ? (a.moves.length / total).toFixed(2) : '—', flow = view.best && view.best.stage < 0;
    let h = `<div class="notes"><div class="note"><b>${w('time')}</b>${num(time, x.pen === 1 ? x.t + 2 : x.t, 'time')} <small class="muted">${w('moves')(a.moves.length)}</small></div><div class="note" style="--c:var(--blue)"><b>${w('tps')}</b>${num(tps, tps, 'dec')}</div><button class="note" style="--c:var(--green)" data-a="smSmooth" aria-expanded="${!!m.smooth}"><b>${w('smooth')} <u aria-hidden="true">?</u>${flow ? ` <em class="sm-mark">★${w('markFlow')}</em>` : ''}</b>${num(score === null ? '—' : String(score), score, 'int')}</button></div>`;
    if (!m.smooth) return h;
    const past = view.h.others.map(d => d.score).filter(v => v !== undefined), mean = past.length >= FEW ? Math.round(past.reduce((s, v) => s + v, 0) / past.length) : null;
    const diff = score === null || mean === null ? '' : `<div>${score === mean ? w('same') : w('diff')((score > mean ? '+' : '') + (score - mean))}</div>`;
    return h + `<div class="card sm-smooth"><div class="small muted">${w('smoothNote')}</div>${score === null ? `<div>${w('smoothNone')}</div>` : `${diff}<button class="rvstop" data-a="smSeek" data-i="${r.at}"><span class="grow">${w('hitch')}: ${w('before')(r.at + 1)}</span><b class="mono">${w('sec')(sec(r.worst))}</b></button>`}</div>`;
  }
  function diagCard() {
    const d = diagnose(view.h, view.m);
    if (d.need) return `<div class="card sm-diag small muted">${w('more')(d.need)}</div>`;
    const even = !d.gain || d.gain.x < 50, up = d.grown;
    const go = even ? '' : `<button class="pill" data-a="smGo" data-i="${stepOf(d.gain.i)}">${w('practice')}</button>`;
    // 伸びた所があるときは「今回」「伸びた所」「次に縮める所」の 3 つを、短い言葉で
    const next = !up ? (even ? w('even') : w('gain')(partName(d.gain.i), sec1(d.gain.x))) : even ? w('even') : w('nextT')(partName(d.gain.i), sec1(d.gain.x));
    return `<div class="card sm-diag">${d.mine ? `<div class="sm-dl"><b>${w('now')}</b><div>${d.late && d.late.x >= SLOW ? w('slow')(partName(d.late.i), sec1(d.late.x)) : w('usual')}</div></div>` : ''}${up ? `
      <div class="sm-dl sm-up"><b>${w('grown')}</b><div>${w('grownT')(partName(up.i), sec1(up.x))}</div></div>` : ''}
      <div class="sm-dl"><div class="row"><b class="grow">${w(up ? 'next' : 'recent')(d.n)}</b>${go}</div><div>${next}</div></div></div>`;
  }
  function stageCard(rec) {
    const names = A.STEPS(), colors = A.COLORS, whole = rec.t[rec.t.length - 1];
    const rows = view.m.st.map((s, k) => {
      const mark = view.best && view.best.stage === k ? `<em class="sm-mark">★${w('mark')}</em>` : '';
      const name = `<span class="sm-bn${mark ? ' marked' : ''}">${names[k]}${mark}</span>`;
      if (!s || !s.done && !s.count) return `<div class="sm-grid sm-stage" style="--c:${colors[k]}">${name}<span></span><b>—</b><span>—</span></div>`;
      return `<details class="sm-stage" data-k="s${k}" style="--c:${colors[k]}"${isOpen('s' + k)}><summary class="sm-grid">${name}${bar(s, whole, w('think'), k * 0.12)}<b>${A.fmtT(s.total / 1000)}</b><span>${s.count}</span></summary><div class="small muted">${w('perSec')(s.total > 0 ? (s.count * 1000 / s.total).toFixed(2) : '—')}<br>${w('stageNote')}${k ? '' : ' ' + w('crossNote')}</div></details>`;
    }).join('');
    return `<div class="card sm-stages">${legend(w('stage'), w('think'))}${rows}${note(w('stageTap'))}</div>`;
  }
  function pairsFold() {
    const l = view.m.list; if (!l.length) return null;
    const timed = l.filter(p => !p.with), whole = l.reduce((s, p) => s + p.total, 0), pal = A.stickers();
    const worst = timed.reduce((x, p) => !x || p.think > x.think ? p : x, null), long = timed.length > 1 && worst.think > 0 ? worst : null;
    const rows = [0, 1, 2, 3].map(n => {
      const p = l[n];
      if (!p) return `<div class="sm-grid sm-pr"><span class="sm-bn">${n + 1}</span><span class="sm-with">—</span></div>`;
      const name = w('pair')(n + 1, p.colors.map(c => w('colors')[c]));
      const head = `<span class="sm-bn">${n + 1}${p.colors.map(c => `<i class="sm-dot" style="background:${pal[c]}" aria-hidden="true"></i>`).join('')}</span>`;
      const body = p.with ? `<span class="sm-with">${w(p.with)}</span>` : `${bar(p, whole, w('find'), n * 0.08)}<b>${A.fmtT(p.total / 1000)}</b><span>${p.count}</span>`;
      return `<button class="sm-grid sm-pr${p === long ? ' long' : ''}" data-a="smPair" data-i="${p.jump}" aria-label="${esc(p.with ? `${name}: ${w(p.with)}` : w('row')(name, sec(p.think), sec(p.exec), p.count, sec(p.total)))}">${head}${body}</button>`;
    }).join('');
    return { head: worst ? w('pairHead')(l.indexOf(worst) + 1, sec1(worst.think)) : w(l[0].with), body: `<div style="--c:var(--green)">${legend('', w('find'))}${rows}</div>${note(w('pairsNote'))}` };
  }
  // クロスの段の、並べて比べる手順 (再生と同じ持ち方)。0 自分 / 1 最短 / 2 1 ペア目も / 3 2 ペア目まで
  function crossLists() {
    const r = view.cross.r, parse = l => l && C.parse(l.join(' '));
    return [view.cross.own, parse(r.cross), parse(r.x), parse(r.xx)];
  }
  function crossFold() {
    if (!view.cross) return null;
    const { r, own, base } = view.cross, f = C.facelets(base), lists = crossLists(), n = own.length, alt = modal().alt;
    const head = r.cross ? (n <= r.cross.length ? w('bestYou')(n) : w('versus')(n, r.cross.length)) : r.done ? '—' : w('computing');
    const rows = lists.map((l, k) => l ? `<button class="sm-alt${k === 1 && r.cross && n > r.cross.length ? ' long' : ''}" data-a="smAlt" data-i="${k}" aria-pressed="${alt === k}"><span>${w('rows')[k]}</span><b>${w('moves')(l.length)}</b><span class="alg">${l.map(t => esc(t.t)).join(' ')}</span></button>` : '').join('');
    return { head, body: `${rows}${r.done ? '' : note(w('searching'))}${note(w('hold')(w('colors')[f[3][4]], w('colors')[f[2][4]]))}` };
  }
  function tipsFold(rec, a) {
    const r = view.cross && view.cross.r, l = tips(rec, a, view.m, view.h, r && r.cross ? r.cross.length : null);
    view.tips = l || [];
    if (!l) return { head: '—', body: note(w('tipsDoubt')) };
    const head = l.length ? w('tipsHead')(l.length, sec1(l.reduce((s, v) => s + v.ms, 0))) : r && !r.done && !r.cross ? w('computing') : w('noTipsHead');
    const rows = l.map((v, k) => `<button class="rvstop" data-a="smTip" data-i="${k}"><span class="grow">${esc(v.text)}</span><b class="mono">${w('about')(sec1(v.ms))}</b></button>`).join('');
    return { head, body: `${l.length ? `<div class="small muted">${w('tipsLead')}</div>${rows}${note(w('tipsNote'))}` : `<div class="small muted">${w('noTips')}</div>`}` };
  }
  const casesFold = (rec, a) => root.SmartDrill.review(rec, a) || null;
  function stopsFold(rec, a) {
    const names = A.STEPS(), colors = A.COLORS, turned = K.regripStats(rec, a);
    const head = turned ? w('regripHead')(turned.n, sec1(turned.paused)) : a.pauses.length ? w('longHead')(sec(a.pauses[0].v)) : w('noLong');
    const regrip = turned ? `<div class="sm-regrip"><div class="row small"><span class="grow muted">${w('regrip')}</span><b class="mono">${w('times')(turned.n)}</b></div>
      <div class="row small"><span class="grow muted">${w('regripT')}</span><b class="mono">${w('sec')(sec(turned.paused))}</b></div>
      <div class="small muted">${w('regripBy')}: ${turned.by.map((n, k) => `<span style="color:${colors[k]}">${names[k]} ${n}</span>`).join(' ・ ')}</div></div>` : '';
    const pauses = a.pauses.length ? a.pauses.map(p => `<button class="rvstop" data-a="rvJump" data-i="${p.no}"><span class="grow" style="color:${p.step < 0 ? 'var(--muted)' : colors[p.step]}">${p.step < 0 ? '' : names[p.step]} ・ ${w('before')(p.no + 1)}</span><b class="mono">${w('sec')(sec(p.v))}</b></button>`).join('') : `<div class="small muted">${w('noPause')}</div>`;
    return { head, body: `${regrip}<div class="label sm-sub">${w('long')}</div>${pauses}<div class="row small sm-sub"><span class="grow muted">${w('waste')}</span><b class="mono sm-waste">${w('times')(a.waste)}</b></div>${note(w('stopsNote') + (turned ? ' ' + w('regripNote') : ''))}` };
  }
  const titles = () => ({ tips: w('tips'), pairs: w('pairs'), cross: w('cross'), cases: w('cases'), stops: w('stops') });

  function page(rec, a, x) {
    const m = modal(), me = measure(rec, a);
    // 数え上げと棒が伸びる動きは、その 1 本を初めて開いたときだけ (開き直しと、開いたままの描き直しでは動かさない)
    if (motion) motion();
    const first = !seen.has(rec.k) && !calm.matches; seen.add(rec.k);
    view = { rec, a, m: me, h: history(rec), key: rec.k, cross: null, tips: [], best: best(rec.k), enter: first };
    if (first) queueMicrotask(enter);
    // クロスは、始めからそろっていたり、そろわなかったりしたら出さない
    if (me.st[0] && me.st[0].done && a.res.at[0]) {
      const p = K.playerOf(rec, a), own = p.toks.slice(0, a.steps[0].count);
      view.cross = { base: p.base, own, r: ask(rec.k + rec.s + rec.m, p.base) };
    }
    const t = titles(), alt = m.alt !== undefined && m.alt !== null && view.cross ? crossLists()[m.alt] : null;
    return `<div class="stack sm-review${first ? ' sm-enter' : ''}">
      ${boxes(rec, a, x)}
      ${diagCard()}
      ${stageCard(rec)}
      ${fold('tips', t.tips, tipsFold(rec, a))}
      ${fold('pairs', t.pairs, pairsFold())}
      ${fold('cross', t.cross, crossFold())}
      ${fold('cases', t.cases, casesFold(rec, a))}
      ${fold('stops', t.stops, stopsFold(rec, a))}
      <div id="rvplay">${alt ? `<div class="row"><span class="label grow">${w('replays')[m.alt]}</span><button class="pill" data-a="smBack">${w('back')}</button></div>` : `<div class="label">${w('replay')}</div>`}<canvas id="cv" class="cube drag" data-v="cv"></canvas><div class="alg" id="algline" style="font-size:13px;margin-bottom:10px">${A.algHtml(alt || K.playerOf(rec, a).toks)}</div>${A.playRow()}${alt ? '' : `<div class="small muted" style="margin-top:6px">${w('replayNote')}</div>`}</div></div>`;
  }
  // あとから届いた結果は、その折りたたみだけを書き直す (開き方と再生はそのまま)
  function refresh(key) {
    if (!view || !modal() || !view.cross || view.rec.k + view.rec.s + view.rec.m !== key) return;
    const t = titles();
    for (const [k, inner] of [['cross', crossFold()], ['tips', tipsFold(view.rec, view.a)]]) {
      const el = document.querySelector(`#modal details[data-k="${k}"]`); if (el && inner) el.innerHTML = heading(t[k], inner.head) + inner.body;
    }
  }

  // ---- 操作 ----
  const show = el => el && el.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  const toReplay = () => show(document.querySelector('#rvplay'));
  // 下の再生を、並べた手順の k 番目にする (null は自分の手順の全部)
  function load(k) {
    const m = modal(); m.alt = k;
    A.player(k === null ? K.playerOf(view.rec, view.a) : { base: view.cross.base, toks: crossLists()[k] });
    A.renderModal(); A.paint();
  }
  function seek(i) { if (modal().alt !== undefined && modal().alt !== null) load(null); A.jump(i); toReplay(); }
  const leave = () => { closed(); A.setP(); };
  const ACT = {
    rvJump: seek, smPair: seek, smSeek: seek,
    smAlt(k) { load(k); A.ACT.play(); toReplay(); },
    smBack() { load(null); toReplay(); },
    smSmooth() { const m = modal(); m.smooth = !m.smooth; A.renderModal(); A.paint(); },
    smGo(step) { leave(); A.openList(step); },
    smTip(k) {
      const v = view.tips[k]; if (!v) return;
      if (v.kind === 'alg') { leave(); return A.openCase(v.step, v.i); }
      if (v.kind === 'think') { leave(); return A.openList(v.step); }
      const el = document.querySelector('#modal details[data-k="cross"]'); if (el) { if (!el.open) animate(el); el.open = true; show(el); }
    }
  };
  // 画面を閉じたら、途中の探索は止める
  function closed() { if (motion) motion(); view = null; if (job) stop(); else if (worker) rest(); }

  root.SmartCoach = {
    init(a) {
      A = a; Object.assign(a.ACT, ACT);
      document.addEventListener('click', e => { const s = e.target.closest('.sm-fold > summary, .sm-stage > summary'); if (s && !s.parentNode.open) animate(s.parentNode); }, true);
      // 開き方は、そのふり返りを開いている間だけ覚える
      document.addEventListener('toggle', e => { const m = A.U.modal; if (e.target.matches('.sm-fold, .sm-stage') && m && m.type === 'review') m.open = { ...m.open, [e.target.dataset.k]: e.target.open }; }, true);
    },
    page, closed, keep, shrink, summaries, badge,
    // グラフの画面の分析 (smartstats.js) も使う
    usable, bar, quantile,
    // 試験で使う
    math: { best, growth, analyzed: rec => { const a = K.analyze(rec); return { a, ...measure(rec, a) }; }, summary, fromSummary, history, diagnose: rec => diagnose(history(rec), measure(rec, K.analyze(rec))), tips: (rec, best = null) => { const a = K.analyze(rec); return tips(rec, a, measure(rec, a), history(rec), best); }, frCode, caseOfPair, algLen, worker: () => ({ alive: !!worker, busy: !!job }) }
  };
})(window);
