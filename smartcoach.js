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
  const COUNT = 650;                                   // 開いた直後の数え上げの長さ (ミリ秒)
  const SIDES = [2, 1, 5, 4];               // 横の面 (緑・赤・青・橙)
  const SKEY = 'kyuburu-cases', SMAX = 2000, VER = 2;
  const ROT = ['', 'y', 'y2', "y'"], AUF = ['', 'U', 'U2', "U'"];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const W = {
    ja: { colors: ['白', '赤', '緑', '黄', '橙', '青'],
      moves: n => `${n} 手`, smooth: 'なめらかさ', smoothNote: '手を回すリズムの点数（0〜100）です。速さは入りません。段階やペアの最初の手の前の間は数えません。',
      same: '最近の平均と同じです', diff: d => `最近の平均より ${d}`, hitch: 'いちばん引っかかった所', before: n => `全体の ${n} 手目の前`, sec: v => `${v} 秒`, 
      cap: latest => latest ? '今回のタイム' : 'タイム', me: latest => latest ? '今回' : 'この 1 本', usualMe: 'いつもの自分', unit: ' 秒',
      slower: s => `いつもより ${s} 秒おそい`, faster: s => `いつもより ${s} 秒はやい`, level: 'いつもどおり', hoverSlow: s => `${s} 秒おそい`, hoverFast: s => `${s} 秒はやい`, hoverSame: 'いつもと同じ',
      seg: i => i === 0 ? 'クロス' : i <= 4 ? `${i} ペア目` : i === 5 ? 'OLL' : 'PLL',
      thinking: i => i === 0 ? 'クロスを考える' : i <= 4 ? `${i} ペア目を探す` : `${i === 5 ? 'OLL' : 'PLL'} を考える`,
      titleNow: '今回の分析', titleOn: d => `${d} の 1 本`, seeIt: '分析を見る ›', seeShort: '分析 ›',
      oneSlow: (p, s) => [`${p}で +${s} 秒 ›`, `${p.replace('目', '')} +${s} ›`], oneFast: (p, s) => [`${p}が ${s} 秒速い ›`, `${p.replace('目', '')} −${s} ›`],
      mark: '最速', spotName: (step, n, turn) => step === 0 ? 'クロス' : step === 1 ? `${n} ペア目を${turn ? '回す' : '探す'}` : `${step === 2 ? 'OLL' : 'PLL'} を${turn ? '回す' : '考える'}`,
      
      algMain: (at, n, s) => `${at}${/[A-Za-z0-9]$/.test(at) ? ' ' : ''}の手順が ${n} 手長く、約 <em>${s} 秒</em>かかりました`, 
      oneAlg: (p, s) => [`${p}${/[A-Za-z0-9]$/.test(p) ? ' ' : ''}の手順で +${s} 秒 ›`, `${p.replace('目', '')} +${s} ›`],
      levelMain: 'いつもどおりのペースです', longMain: (step, n, s) => `いちばん長く止まったのは、${step === 0 ? 'クロスの途中' : step === 1 ? `F2L の ${n} ペア目を探す間` : `${step === 2 ? 'OLL' : 'PLL'} を考える間`}（${s} 秒）です`, noStop: '長く止まった所はありませんでした',
      needSub: n => `あと ${n} 本で、いつもと比べられます`, practiceT: n => `${n}${/[A-Za-z0-9]$/.test(n) ? ' ' : ''}を練習する`, chartSum: l => l.join('、'), 
      markFlow: '最高', crossName: 'クロス', bestT: (n, v) => `${n}${/[A-Za-z0-9]$/.test(n) ? ' ' : ''}最速 ${v}`, bestF: v => `なめらかさ最高 ${v}`, gained: d => `（${d}）`,
      grownT: (p, s) => `${p}が、前より ${s} 秒縮みました`,
      part: (step, n, turn) => step === 0 ? 'クロスの時間' : step === 1 ? `F2L ${n} ペア目を${turn ? '回す' : '探す'}時間` : `${step === 2 ? 'OLL' : 'PLL'} を${turn ? '回す' : '考える'}時間`,
      lost: (n, s) => `${n}${/[A-Za-z0-9]$/.test(n) ? ' ' : ''}で <em>${s} 秒</em>失いました`, won: (n, s) => `${n}${/[A-Za-z0-9]$/.test(n) ? ' ' : ''}で <em>${s} 秒</em>稼ぎました`, causes: ['止まった', '手数', '回す速さ'], whyLate: t => `いちばんの原因は、${t}`, whyFast: t => `いちばん効いたのは、${t}`, versusU: (now, usual) => `${now}（いつもは ${usual}）`, small: '小さい字は、今回 / いつも', where: 'どこで起きたか',
      u: [v => `${v} 秒`, v => `${v} 手`, v => `${v} 手/秒`],
      road: '時間の道', long: n => `${n} 手長い`, detour: n => `${n} 手遠回り`, slowBy: ['止まりがち', '手数が多い', '回すのが遅い'], skip: 'スキップ', pairN: n => `${n} ペア目`, stopped: s => `<b>${s}</b> 秒止まった`, sought: s => `<b>${s}</b> 秒探した`, again: '解き直す ›', paused: '止まった', own: '自分', std: '標準', 
      stage: '段階', think: '考えた', turn: '回した', total: '合計', count: '手数', 
      tipAlg: (at, own, best, name) => `${at}の手順: ${own} 手 → ${best} 手（${name}）`, tipCross: (own, best) => `クロス: ${own} 手 → ${best} 手`, tipThink: at => `${at}を短くする`,
      at: (step, n) => step === 0 ? 'クロス' : step === 1 ? `F2L ${n} ペア目` : step === 2 ? 'OLL' : 'PLL', stop: (step, n) => step === 0 ? 'クロスの途中の停止' : step === 1 ? `F2L ${n} ペア目を探す間` : `${step === 2 ? 'OLL' : 'PLL'} を考える間`,
      withCross: 'クロスと一緒に', withPrev: '前のペアと一緒に', 
      cross: 'クロス', searching: 'ほかの手順を探しています…', rows: ['自分', '最短', '1 ペア目も一緒に', '2 ペア目まで一緒に'], replays: ['自分のクロス', '最短のクロス', '1 ペア目も一緒に', '2 ペア目まで一緒に'], hold: (d, f) => `持ち方: ${d}を下、${f}を手前。行を押すと、下の再生で動きを見られます。`, back: '自分の手順に戻す',
      },
    en: { colors: ['white', 'red', 'green', 'yellow', 'orange', 'blue'],
      moves: n => `${n} moves`, smooth: 'Flow', smoothNote: 'A 0–100 score for the rhythm of your turning, not your speed. The wait before the first move of each step and pair is left out.',
      same: 'Same as your recent average', diff: d => `${d} from your recent average`, hitch: 'Biggest hitch', before: n => `before move ${n} overall`, sec: v => `${v} s`, 
      cap: latest => latest ? 'This time' : 'Time', me: latest => latest ? 'This solve' : 'This one', usualMe: 'Usual you', unit: ' s',
      slower: s => `${s} s slower than usual`, faster: s => `${s} s faster than usual`, level: 'About usual', hoverSlow: s => `${s} s slower`, hoverFast: s => `${s} s faster`, hoverSame: 'same as usual',
      seg: i => i === 0 ? 'Cross' : i <= 4 ? `Pair ${i}` : i === 5 ? 'OLL' : 'PLL',
      thinking: i => i === 0 ? 'Cross, thinking' : i <= 4 ? `Finding pair ${i}` : `Before ${i === 5 ? 'OLL' : 'PLL'}`,
      titleNow: 'Latest analysis', titleOn: d => `Solve of ${d}`, seeIt: 'See analysis ›', seeShort: 'Analysis ›',
      oneSlow: (p, s) => [`${p}: +${s} s ›`, `${p} +${s} ›`], oneFast: (p, s) => [`${p} ${s} s faster ›`, `${p} −${s} ›`],
      mark: 'best', spotName: (step, n, turn) => step === 0 ? 'Cross' : step === 1 ? `${turn ? 'Turning' : 'Finding'} pair ${n}` : `${turn ? 'Turning' : 'Before'} ${step === 2 ? 'OLL' : 'PLL'}`,
      
      algMain: (at, n, s) => `Your ${at} algorithm ran ${n} moves long, about <em>${s} s</em>`, 
      oneAlg: (p, s) => [`${p} algorithm: +${s} s ›`, `${p} +${s} ›`],
      levelMain: 'About your usual pace', longMain: (step, n, s) => `Your longest stop was ${step === 0 ? 'in the cross' : step === 1 ? `finding F2L pair ${n}` : `before ${step === 2 ? 'OLL' : 'PLL'}`} (${s} s)`, noStop: 'No long stops',
      needSub: n => `${n} more solves to compare with your usual`, practiceT: n => `Practice ${n}`, chartSum: l => l.join(', '), 
      markFlow: 'best', crossName: 'cross', bestT: (n, v) => `Best ${n} ${v}`, bestF: v => `Best flow ${v}`, gained: d => ` (${d})`,
      grownT: (p, s) => `${p[0].toUpperCase()}${p.slice(1)} is ${s} s faster than before`,
      part: (step, n, turn) => step === 0 ? 'the cross' : step === 1 ? `${turn ? 'turning' : 'finding'} F2L pair ${n}` : `${turn ? 'turning' : 'thinking before'} ${step === 2 ? 'OLL' : 'PLL'}`,
      lost: (n, s) => `<em>${s} s</em> lost in ${n}`, won: (n, s) => `<em>${s} s</em> gained in ${n}`, causes: ['Stopped', 'Moves', 'Turn speed'], whyLate: t => `Biggest cause: ${t}`, whyFast: t => `What helped most: ${t}`, versusU: (now, usual) => `${now} (usually ${usual})`, small: 'Small print: this solve / usual', where: 'Where it happened',
      u: [v => `${v} s`, v => `${v}`, v => `${v}/s`],
      road: 'Timeline', long: n => `+${n} moves`, detour: n => `+${n} moves`, slowBy: ['many pauses', 'more moves', 'slow turns'], skip: 'skipped', pairN: n => `Pair ${n}`, stopped: s => `stopped <b>${s}</b> s`, sought: s => `searched <b>${s}</b> s`, again: 'Try it again ›', paused: 'Paused', own: 'Yours', std: 'Standard', 
      stage: 'Step', think: 'Think', turn: 'Turn', total: 'Total', count: 'Moves', 
      tipAlg: (at, own, best, name) => `${at} algorithm: ${own} → ${best} moves (${name})`, tipCross: (own, best) => `Cross: ${own} → ${best} moves`, tipThink: at => `Shorten ${at}`,
      at: (step, n) => step === 0 ? 'Cross' : step === 1 ? `F2L pair ${n}` : step === 2 ? 'OLL' : 'PLL', stop: (step, n) => step === 0 ? 'the stops in the cross' : step === 1 ? `the search for F2L pair ${n}` : `the wait before ${step === 2 ? 'OLL' : 'PLL'}`,
      withCross: 'With the cross', withPrev: 'With the pair before', 
      cross: 'Cross', searching: 'Looking for more…', rows: ['Yours', 'Shortest', 'With pair 1', 'With pairs 1 and 2'], replays: ['Your cross', 'Shortest cross', 'With pair 1', 'With pairs 1 and 2'], hold: (d, f) => `Hold ${d} down, ${f} in front. Tap a line to watch it below.`, back: 'Back to yours',
      }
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

  // ---- 取り込んだ手の記録の要約 ----
  // ほかの端末やファイルから来た分は、要約がまだない。画面を固めないように少しずつ作り、下見と計測の間は待つ。
  // 途中で閉じても次に開いたときに続けられるように、印を残す
  const TODO = 'kyuburu-cases-todo', SLICE = 12, atOf = r => +r.k.split('|')[1] || 0;
  let todo = null, filling = 0;
  function catchUp(wait = 100) {
    try { localStorage.setItem(TODO, '1'); } catch (e) { /* 印が残せなくても、いまは作る */ }
    todo = null; clearTimeout(filling); filling = setTimeout(makeSome, wait);
  }
  function makeSome() {
    if (A.busy() || root.SmartDrill && root.SmartDrill.busy()) { filling = setTimeout(makeSome, 2000); return; }
    if (!todo) { const have = new Set(summaries().map(r => r.k)); todo = K.readMoves().filter(r => !have.has(r.k)); }
    const made = [], t0 = performance.now();
    while (todo.length && performance.now() - t0 < SLICE) { const rec = todo.shift(); try { made.push(summary(rec)); } catch (e) { /* 読めない 1 本は飛ばす */ } }
    // 要約は新しい順。部分の最速や直近との比較が順番を使うので、時刻の所へ入れる
    if (made.length) { const ks = new Set(made.map(v => v.k)); write([...made, ...summaries().filter(r => !ks.has(r.k))].sort((x, y) => atOf(y) - atOf(x)).slice(0, SMAX)); }
    if (todo.length) { filling = setTimeout(makeSome, 30); return; }
    todo = null; filling = 0; localStorage.removeItem(TODO);
    if (A.U.view === 2 && A.calm()) A.render();
  }
  // 要約から、診断の材料を読む
  function fromSummary(r) {
    const v = new Array(13), th = new Array(7);
    if (r.d[0] && r.d[0][2]) { v[0] = r.d[0][0] + r.d[0][1]; th[0] = r.d[0][0]; }
    for (let n = 0; n < 4; n++) { const p = r.d[1 + n]; if (p && r.c[n] !== -2) { v[1 + n * 2] = p[0]; v[2 + n * 2] = p[1]; th[1 + n] = p[0]; } }
    [[9, 5], [11, 6]].forEach(([i, j]) => { const s = r.d[j]; if (s && s[2]) { v[i] = s[0]; v[i + 1] = s[1]; th[j] = s[0]; } });
    return { v, th, n: r.d.map(p => p ? p[2] : undefined), score: typeof r.s === 'number' ? r.s : undefined };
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
  // ---- 記録の画面の印の、小さい星 ----
  // クロス・F2L・OLL・PLL の全体のどれかが、それより前の記録と比べて自己最速だった回。比べ方は部分の最速 (best) と同じで、
  // 全体の自己ベストの回も数える。記録の画面はマスが多いので、古い順に 1 回なめて鍵を控え、「その回か」を答える関数を返す
  let sparked = null;
  function sparkles() {
    const ev = A.S.now.ev; let n = 0, dnf = '';
    for (const g of A.S.sess) if (g.ev === ev) { n += g.times.length; for (const x of g.times) if (x.pen === 2) dnf += `${x.at},`; }
    const sig = [summaries(), ev, n, dnf];
    if (!sparked || sparked.sig.some((v, i) => v !== sig[i])) {
      const { good } = usable(), keys = new Set(), low = whole.map(() => Infinity), seen = whole.map(() => 0);
      for (let i = sig[0].length - 1; i >= 0; i--) {
        const r = sig[0][i]; if (!good(r)) continue;
        whole.forEach((value, k) => {
          const now = value(r); if (now === undefined) return;
          if (seen[k] >= FEW && Math.floor(low[k] / 10) > Math.floor(now / 10)) keys.add(r.k);
          seen[k]++; low[k] = Math.min(low[k], now);
        });
      }
      sparked = { sig, has: x => keys.has(recKey(x)) };
    }
    return sparked.has;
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
      // いつもの自分は、比べる記録の平均 (競走のグラフの点線と同じ)
      late: mine && pick(h.others.map(d => d.v), (i, l) => mine[i] === undefined ? null : mine[i] - mean(l)),
      fast: mine && pick(h.others.map(d => d.v), (i, l) => mine[i] === undefined ? null : mean(l) - mine[i]),
      // 伸びた部分は、前の遅い記録のせいでばらつきが大きく見えるので、次に縮める所には選ばない
      gain: pick(h.recent.map(d => d.v), (i, l) => grown && grown.i === i ? null : mean(l) - quantile(l, 0.25))
    };
  }

  // ---- 縮められる所 ----
  // 見積もりの候補。key は所 (c クロス / p1〜p4 / o / l)、kind は alg (手順が長い) / think (考えた時間が長い) / cross (最短のクロスより長い)
  // best: 最短のクロスの手数 (まだ分からなければ null)
  const KEYS = ['c', 'p1', 'p2', 'p3', 'p4', 'o', 'l'], STEPOF = [0, 1, 1, 1, 1, 2, 3];
  function savings(rec, a, m, h, best) {
    if (rec.x) return null;
    const out = [], put = (key, ms, v) => { if (ms > 0) out.push({ key, ms, ...v }); };
    const per = perMove(rec, a, m);
    const found = casesOf(rec, a, m.list), lens = chosen(found);
    // 手順より 3 手以上多い所 (F2L の 4 ペア、OLL、PLL)
    KEYS.slice(1).forEach((key, k) => {
      const step = k < 4 ? 1 : k - 2, i = found[k], own = k < 4 ? m.list[k] && m.list[k].count : a.steps[step] && a.steps[step].count, len = lens[k];
      if (len === null || own - len < EXTRA) return;
      const name = (step === 3 ? 'PLL ' : '') + A.gname(root.DATA.cases[step - 1][i].n);
      put(key, (own - len) * per, { kind: 'alg', step, pair: k + 1, seg: k + 1, i, n: own - len, name, text: w('tipAlg')(w('at')(step, k + 1), own, len, name) });
    });
    // 考えた時間が、いつもより長い所
    m.th.forEach((v, i) => {
      const l = column(h.others.map(d => d.th), i); if (v === undefined || l.length < FEW) return;
      const over = v - mean(l);
      if (over >= HESITATE) put(KEYS[i], over, { kind: 'think', step: STEPOF[i], pair: i, seg: i, text: w('tipThink')(w('stop')(STEPOF[i], i)) });
    });
    const long = best !== null && crossSaving(rec, a, m, best); if (long) out.push(long);
    return out;
  }
  // 回している間の 1 手の平均
  const perMove = (rec, a, m) => a.moves.length ? (rec.t[rec.t.length - 1] - m.st.reduce((s, v) => s + (v ? v.think : 0), 0)) / a.moves.length : 0;
  // クロスが最短より長いぶん (3 手以上のとき)
  function crossSaving(rec, a, m, best) {
    if (!m.st[0] || !m.st[0].done || a.steps[0].count - best < EXTRA) return null;
    const ms = (a.steps[0].count - best) * perMove(rec, a, m);
    return ms > 0 ? { key: 'c', ms, kind: 'cross', text: w('tipCross')(a.steps[0].count, best) } : null;
  }
  // 同じ所は大きいほうだけにして、大きい順に 3 つ
  function merge(l) {
    const out = new Map(); for (const v of l) if (!out.has(v.key) || out.get(v.key).ms < v.ms) out.set(v.key, v);
    return [...out.values()].sort((x, y) => y.ms - x.ms).slice(0, 3);
  }
  // いつもの自分がいないときのひとこと: 手順がいちばん長かった所。なければ、いちばん長く止まった所 (0.6 秒以下の間しかなければ i は -1)
  function headline(v, saving = savings(v.rec, v.a, v.m, v.h, null)) {
    return (saving || []).filter(t => t.kind === 'alg').reduce((x, t) => !x || t.ms > x.ms ? t : x, null)
      || { kind: 'long', i: v.m.th.reduce((a, t, k) => t > 0 && (a < 0 || t > v.m.th[a]) ? k : a, -1) };
  }
  // いつもの自分がいるときのひとこと: 段階ごとの差 (ミリ秒) と、いちばん失った (全体で速ければ、いちばん稼いだ) 段階。どこも差が小さければ k は -1
  // 分析結果のカードと、計測の画面のひとことで同じ
  const fourOf = l => { const s = l.map(p => p[0] + p[1]); return [s[0], s[1] + s[2] + s[3] + s[4], s[5], s[6]]; };
  function verdict(v) {
    const us = fourOf(v.base), diff = fourOf(v.parts).map((x, k) => x - us[k]), late = diff.reduce((s, x) => s + x, 0) > 0, top = late ? Math.max(...diff) : Math.min(...diff);
    return { diff, late, k: Math.abs(top) < SLOW ? -1 : diff.indexOf(top), worst: diff.indexOf(Math.max(...diff)) };
  }

  // 遅れの原因: 段階ごとの差を、止まった・手数・回す速さの 3 つに分ける (ミリ秒)。3 つを足すと、ちょうど段階の差になる。
  // me と us は [止まった, 回した, 手数]。いつもの自分がいなければ us はなく、差も出さない。そろわなかった段階は null
  const GROUP = [[0], [1, 2, 3, 4], [5], [6]];
  function causes(v) {
    return GROUP.map((g, k) => {
      const s = v.m.st[k]; if (!s || s.done === false) return null;
      const add = (l, i) => g.reduce((t, j) => t + l[j][i], 0); if (!v.base) return { me: [s.think, s.exec, s.count], us: null, d: null };
      const me = [add(v.parts, 0), add(v.parts, 1), s.count], count = g.reduce((t, j) => { const l = v.h.others.map(o => o.n[j]).filter(n => n); return t + (l.length ? mean(l) : 0); }, 0), us = [add(v.base, 0), add(v.base, 1), count];
      const each = count ? us[1] / count : 0, moves = each ? (me[2] - count) * each : 0;
      return { me, us, d: [me[0] - us[0], moves, me[1] - us[1] - moves] };
    });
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

  // 描く部品と動きは draw.js
  const { DONE, cl, mix, out, fade, text, hair, tick, pt, ring, beat, erase, read, readSize, crosses, spot, play, scrub } = root.Draw;

  // ---- 開いた直後の数え上げ ----
  const counted = (kind, v) => kind === 'time' ? A.fmtT(v) : kind === 'int' ? String(Math.round(v)) : v.toFixed(2);
  // 数え上げる数字。本当の値は始めから置いて (場所がずれず、読み上げもこの値だけ)、途中の値は data-v に入れて上に重ねる。lin は等速
  const num = (s, to, kind, on, ms = COUNT, lin = false) => on && /^[\d:.]+\+?$/.test(s) ? `<span class="sm-count" data-k="${kind}" data-to="${to}" data-ms="${Math.max(1, Math.round(ms))}"${lin ? ' data-lin="1"' : ''} data-v="${counted(kind, 0)}">${s}</span>` : `<span>${s}</span>`;
  const count = (el, t) => el.querySelectorAll('.sm-count').forEach(n => { const p = cl(t / n.dataset.ms); n.dataset.v = counted(n.dataset.k, n.dataset.to * (n.dataset.lin ? p : out(p))); });
  const settle = (el, cls) => { el.classList.remove(cls); el.querySelectorAll('.sm-count').forEach(n => { n.classList.remove('sm-count'); delete n.dataset.v; }); };

  // 段階ごとの数字の表。list は 4 段階の {think, exec, total, count} か null。mark は ★ を付ける段階、on は色を敷く段階
  function table(list, moves, { mark = -1, on = -1 } = {}) {
    const names = A.STEPS(), rows = list.map((s, k) => `<tr class="${k === on ? 'on' : ''}" style="--c:${A.COLORS[k]}"><th scope="row">${names[k]}${k === mark ? `<em class="sm-mark">★${w('mark')}</em>` : ''}</th>${s && (s.done !== false || s.count) ? `<td>${sec(s.think)}</td><td>${sec(s.exec)}</td><td><b>${A.fmtT(s.total / 1000)}</b></td><td>${moves(s.count)}</td>` : '<td>—</td><td>—</td><td>—</td><td>—</td>'}</tr>`).join('');
    return `<table class="sm-tbl"><thead><tr><th scope="col">${w('stage')}</th><th scope="col">${w('think')}</th><th scope="col">${w('turn')}</th><th scope="col">${w('total')}</th><th scope="col">${w('count')}</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  // ---- 1 本の見どころ ----
  // 部分はクロス、F2L の 4 ペア、OLL、PLL。今回の [考えた, 回した] を、そろった所まで
  function splits(me) {
    const list = [], st = me.st, two = v => [v.think, v.exec];
    if (!st[0] || !st[0].done) return list;
    list.push(two(st[0]));
    for (let n = 0; n < 4; n++) { const p = me.list[n]; if (!p) return list; list.push(p.with ? [0, 0] : two(p)); }
    for (const k of [2, 3]) { if (!st[k] || !st[k].done) break; list.push(two(st[k])); }
    return list;
  }
  // いつもの自分: 比べる記録の、部分ごとの [考えた, 回した] の平均
  function usual(others) {
    const rows = others.map(d => d.v), avg = l => l.length ? mean(l) : 0, cross = others.filter(d => d.v[0] !== undefined);
    return [[avg(cross.map(d => d.th[0])), avg(cross.map(d => d.v[0] - d.th[0]))], ...[1, 2, 3, 4, 5, 6].map(k => [avg(column(rows, k * 2 - 1)), avg(column(rows, k * 2))])];
  }
  // 主な指摘: いつもより長くかかった所。なければ、速くできた所
  const point = d => d.late && d.late.x >= SLOW ? { ...d.late, slow: true } : d.fast && d.fast.x >= SLOW ? { ...d.fast, slow: false } : null;
  // 分析の画面、グラフの画面の「最新」、計測の画面のボタンが使う材料。base はいつもの自分 (比べられないときは null)
  function look(rec, a = K.analyze(rec)) {
    const m = measure(rec, a), h = history(rec), d = diagnose(h, m), parts = splits(m);
    const base = h.mine && h.others.length >= FEW && parts.length === 7 ? usual(h.others) : null;
    return { rec, a, m, h, d, parts, base, point: base ? point(d) : null };
  }
  // 部分の番号 (13 個) から、言葉に渡す [段階, ペア, 回すほうか]
  const spotOf = i => [stepOf(i), Math.ceil(i / 2), i > 0 && i % 2 === 0];

  // ---- 競走のグラフ ----
  const WEIGHT = [1.1, 0.95, 0.95, 0.95, 0.95, 1.15, 1.35];   // 部分ごとの、縦の取り分
  const LEVEL = WEIGHT.reduce((l, v) => [...l, l[l.length - 1] + v], [0]).map((v, i, l) => v / l[l.length - 1]);
  const PARTSTEP = [0, 1, 1, 1, 1, 2, 3], TONES = ['--cyan', '--green', '--accent', '--purple'];
  const RUN = 3000, AFTER = 1300, RUNGS = 72;   // 走る時間 (タイムの長さによらない) と、着いたあとの時間。2 人の間の横線の数
  // 時間 t と高さ y (0〜1) の折れ点。考えている間は平ら、回している間はのぼる
  function course(parts) {
    const knots = [], ends = []; let t = 0;
    parts.forEach(([think, exec], i) => { knots.push({ t, y: LEVEL[i], i }, { t: t + think, y: LEVEL[i], i }, { t: t + think + exec, y: LEVEL[i + 1], i }); t += think + exec; ends.push(t); });
    return { knots, ends, end: t };
  }
  // 時刻 t の高さと、時刻 t までの折れ点
  const height = (l, t) => { let j = -1; while (j + 1 < l.length && l[j + 1].t <= t) j++; if (j < 0) return 0; const a = l[j], b = l[j + 1]; return b ? mix(a.y, b.y, (t - a.t) / (b.t - a.t)) : a.y; };
  const upto = (l, t) => { const j = l.findIndex(p => p.t > t); if (j < 0) return l; const a = l[j - 1], b = l[j]; return a ? [...l.slice(0, j), { t, y: mix(a.y, b.y, (t - a.t) / (b.t - a.t)), i: b.i }] : []; };
  const partAt = (ends, t) => { const i = ends.findIndex(e => t < e); return i < 0 ? ends.length - 1 : i; };
  // 今回の時刻 t と同じ所を、いつもの自分が通った時刻。考えた・回したの区切りごとに合わせる。着いた所 (と後) は、いつもの合計
  function sameAt(r, t) {
    if (t >= r.me.end) return r.us.end;
    const i = partAt(r.me.ends, t), [th, ex] = r.parts[i], [uth, uex] = r.base[i], e = t - (i ? r.me.ends[i - 1] : 0);
    return (i ? r.us.ends[i - 1] : 0) + (e < th ? uth * e / th : uth + (ex ? uex * (e - th) / ex : uex));
  }
  const races = {};   // 置き場所 (分析の画面 modal / グラフの画面の「最新」 now) ごとの、描くもの
  // 競走の材料 (描き方はここでは決めない): 今回といつもの自分の折れ点、時間の幅、2 人の間、主な指摘の所
  function raceOf(v) {
    const me = course(v.parts), us = v.base && course(v.base), p = v.point;
    const r = { parts: v.parts, base: v.base, me, us, max: Math.max(me.end, us ? us.end : 0) || v.rec.t[v.rec.t.length - 1] || 1000, rungs: [], mark: null };
    // 2 人の間: 同じ高さに着いた時刻の組
    if (us) for (let k = 1; k < RUNGS; k++) {
      const y = k / RUNGS, i = LEVEL.findIndex(l => l >= y) - 1, f = (y - LEVEL[i]) / (LEVEL[i + 1] - LEVEL[i]), [th, ex] = v.parts[i], [uth, uex] = v.base[i];
      r.rungs.push({ y, t: (i ? me.ends[i - 1] : 0) + th + ex * f, u: (i ? us.ends[i - 1] : 0) + uth + uex * f });
    }
    if (p) {
      // 主な指摘の時間の区切り (クロスは全体、ほかは考えたか回した)
      const part = Math.ceil(p.i / 2), [th, ex] = v.parts[part], s = part ? me.ends[part - 1] : 0, [from, to] = p.i === 0 ? [s, s + th + ex] : p.i % 2 ? [s, s + th] : [s + th, s + th + ex];
      r.mark = { i: p.i, part, from, to, slow: p.slow, num: sec1(v.m.v[p.i]), sub: w('spotName')(...spotOf(p.i)) };
    }
    return r;
  }
  // なぞった時刻 s の所: 部分と高さと、出す言葉 (どこで、いつもより何秒)
  function readAt(r, s) {
    const part = partAt(r.me.ends, s), thinking = s < (part ? r.me.ends[part - 1] : 0) + r.parts[part][0]; let diff = '';
    if (r.us) { const d = s - sameAt(r, s), v = sec1(Math.abs(d)); diff = v === '0.0' ? w('hoverSame') : w(d > 0 ? 'hoverSlow' : 'hoverFast')(v); }
    return { y: height(r.me.knots, s), part, num: sec1(s), where: thinking ? w('thinking')(part) : w('seg')(part), diff };
  }

  // ---- 競走を描く (材料は raceOf と readAt。ここは見た目だけ) ----
  // 秒の目盛りの刻みと、数字を添える間隔 (ミリ秒)。目盛りは輪と同じく 5 本ごとに長くする
  const SCALE = [[100, 500], [200, 1000], [500, 5000], [1000, 5000], [2000, 10000], [3000, 15000], [6000, 30000], [12000, 60000], [30000, 300000], [60000, 300000]];
  function drawRace(cv) {
    const r = races[cv.dataset.race]; if (!r || !cv.clientWidth) return;
    const [ctx, W2, H] = A.fit(cv), ms = r.ms, muted = A.css('--muted'), fg = A.css('--fg'), tone = TONES.map(A.css), warm = A.css('--orange'), cool = A.css('--green');
    const L = 46, bot = H - 40, x0 = L + 4, x1 = W2 - 10, top = 12, by = bot - 8, max = r.max, me = r.me, us = r.us, m = r.mark;
    const X = t => x0 + (x1 - x0) * t / max, Y = y => by - (by - top) * y;
    const t = cl(ms / RUN) * max, tm = Math.min(t, me.end), arrive = RUN * me.end / max, flash = Math.max(0, 1 - Math.abs(ms - arrive - 180) / 260);
    const s = r.hov === null || !me.end ? null : cl((r.hov - x0) / (x1 - x0) * max, 0, me.end);
    const clip = (x, y, w, h, f) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); f(); ctx.restore(); };
    // 段階の区切りと名前。いま走っている段階と、そろった段階の名前は濃くする
    const names = A.STEPS(), bands = [[0, 0], [1, 4], [5, 5], [6, 6]];
    bands.forEach(([f, last], k) => {
      const lo = Y(LEVEL[f]), hi = Y(LEVEL[last + 1]), lit = me.ends[f - 1] !== undefined && tm >= me.ends[f - 1] || !f && tm > 0;
      hair(ctx, x0, lo, W2, lo, fg, 0.07);
      text(ctx, names[k], 0, (lo + hi) / 2, tone[k], { font: `500 11px ${root.Draw.SANS}`, a: lit ? 1 : 0.4 });
    });
    // 秒の目盛り: 回していた所は段階の色で灯り、止まっていた所は暗い。通った直後がいちばん明るい
    const [step, label] = SCALE.find(v => max / v[0] <= 60) || SCALE[SCALE.length - 1];
    let labelled = -99;
    clip(x0 - 3, bot, W2 - x0 + 3, H - bot, () => {
      for (let i = 0; i * step <= max; i++) {
        const v = i * step, p = me.ends.length ? partAt(me.ends, v) : 0, stop = v < (p ? me.ends[p - 1] : 0) + (r.parts[p] ? r.parts[p][0] : 0), big = i % 5 === 0, past = t - v;
        const hot = !!m && v >= m.from && v < m.to && past >= 0, lit = past < 0 || v >= me.end ? 0.16 : (stop ? 0.2 : 0.62) + Math.max(0, 1 - past / (max / 9)) * 0.6 + (stop ? 0 : flash * 0.4);
        const color = past < 0 || v >= me.end ? muted : hot ? A.css(m.slow ? '--orange' : '--green') : stop ? muted : tone[PARTSTEP[p]];
        tick(ctx, X(v) - 1, bot + 4, 2, big ? 12 : 7, color, hot ? Math.max(lit, 0.3 + 0.7 * fade(ms, arrive + 500)) : lit);
        if (v % label === 0 && X(v) - labelled >= 28) { labelled = X(v); const sec = String(v / 1000); ctx.font = `10px ${root.Draw.MONO}`; text(ctx, sec, Math.min(X(v), W2 - ctx.measureText(sec).width / 2), H - 12, muted, { al: 'center', a: 0.9 }); }
      }
    });
    const path = pts => A.trace(ctx, pts, i => X(pts[i].t), p => Y(p.y));
    clip(x0 - 6, 0, W2 - x0 + 6, bot + 2, () => {
      // 2 人の間を細い横線でつなぐ。長いほど離れている。遅れているときは橙、先に行っているときは緑
      r.rungs.forEach(g => {
        const d = g.t - g.u; if (g.t > tm || Math.abs(d) < 120) return;
        const a = Math.min(X(g.t), X(g.u)) + 2, b = Math.max(X(g.t), X(g.u)) - 2; if (b <= a) return;
        hair(ctx, a, Y(g.y), b, Y(g.y), d > 0 ? warm : cool, 0.2 + 0.45 * Math.max(0, 1 - (tm - g.t) / (max / 8)) + 0.2 * flash);
      });
      ctx.lineJoin = 'round';
      if (us) { ctx.strokeStyle = fg; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.3; ctx.lineCap = 'butt'; ctx.setLineDash([2, 3.5]); path(upto(us.knots, t)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
      const mine = upto(me.knots, t); ctx.lineCap = 'round';
      tone.forEach((c, k) => { ctx.strokeStyle = c; ctx.lineWidth = 2.2; path(mine.filter(p => PARTSTEP[p.i] === k)); ctx.stroke(); });
      // 段階が終わるたびに、細い輪が 1 つ広がる
      bands.forEach(([, last], k) => {
        const end = me.ends[last]; if (end === undefined) return;
        const q = (ms - end / max * RUN) / 900, x = X(end), y = Y(LEVEL[last + 1]);
        beat(ctx, x, y, q, tone[k], k === 3 ? 32 : 24); if (q > 0 && k < 3) pt(ctx, x, y, 2, tone[k]);
      });
      if (!r.parts.length) return;
      // 走者: いつもの自分は白い輪、今回は塗った点
      if (us) {
        beat(ctx, X(us.end), Y(1), (ms - us.end / max * RUN) / 900, fg, 24);
        const u = Math.min(t, us.end), x = X(u), y = Y(height(us.knots, u));
        erase(ctx, () => ctx.arc(x, y, 3.4, 0, 7)); ring(ctx, x, y, 3.4, fg, 1, 1.4);
      }
      const x = X(tm), y = Y(height(me.knots, tm)), c = tone[PARTSTEP[partAt(me.ends, tm)]];
      pt(ctx, x, y, 3.4, c); ring(ctx, x, y, 8, c, 0.4);
    });
    // 線と目盛りの上の字の置き場所を避けるための、線分の一覧
    const segs = () => {
      const l = r.rungs.map(g => [X(g.t), Y(g.y), X(g.u), Y(g.y)]);
      for (const k of [me.knots, us ? us.knots : []]) for (let i = 1; i < k.length; i++) l.push([X(k[i - 1].t), Y(k[i - 1].y), X(k[i].t), Y(k[i].y)]);
      return l;
    };
    const place = (box, want, lines) => spot({ x0: x0 - 2, x1: W2 - 1, y0: 0, y1: bot - 1 }, box.w, box.h, want, (a, b, c, d) => lines.some(v => crosses(v, a - 3, b - 2, c + 3, d + 2)));
    if (s !== null) {
      // なぞっている所の値は左上に (線が通るときだけ、空いた所へよける)。縦線は、値にかかるときは下から引く
      const at = readAt(r, s), one = at.diff ? `${at.where}　${at.diff}` : at.where, unit = w('unit').trim();
      const subs = readSize(ctx, at.num, unit, [one]).w > W2 - x0 - 12 && at.diff ? [at.where, at.diff] : [one], box = readSize(ctx, at.num, unit, subs);
      const tip = place(box, { x: x0 + 4, y: 6 }, segs()), under = X(s) > tip.x - 5 && X(s) < tip.x + box.w + 5;
      hair(ctx, X(s), under ? Math.max(top, tip.y + box.h + 2) : top, X(s), bot + 2, fg, 0.35); pt(ctx, X(s), Y(at.y), 3, tone[PARTSTEP[at.part]]);
      return read(ctx, tip.x, tip.y + 15, at.num, unit, subs, tone[PARTSTEP[at.part]], muted);
    }
    // 走っている間、いまの差を今回の点の下に出し続ける
    const live = us && r.parts.length ? (1 - fade(ms, arrive + 60, 260)) * fade(ms, 250, 250) : 0;
    if (live > 0) {
      // 右端では、字の幅の分だけ左に止めて、点と重ならないように下げる
      const d = tm - sameAt(r, tm), flat = sec1(Math.abs(d)) === '0.0', label = (flat ? '±' : d > 0 ? '+' : '−') + sec1(Math.abs(d)), font = `300 20px ${root.Draw.MONO}`;
      ctx.font = font; const right = W2 - ctx.measureText(label).width - 2, over = Math.max(0, X(tm) + 12 - right);
      text(ctx, label, Math.min(X(tm) + 12, right), Math.min(Y(height(me.knots, tm)) + 22 + over * 1.5, by), flat ? fg : d > 0 ? warm : cool, { font, a: live });
    }
    // 主な指摘の所: 両端つきの細い線と、その時間
    const at = arrive + 650, z = m ? fade(ms, at, 520) : 0; if (!z) return;
    const c = m.slow ? warm : cool, a = X(m.from), b = X(m.to);
    // 線は、遅かった所なら下、速かった所なら上 (2 本の線のない側)。クロスは底の線のすぐ下
    const low = Math.min(height(me.knots, m.from), us ? height(us.knots, m.from) : 1), high = Math.max(height(me.knots, m.to), us ? height(us.knots, m.to) : 0);
    let y = Y(low) + (m.part === 0 ? 4 : 12); if (!m.slow || y > bot - 4) y = Math.max(6, Y(high) - 11);
    hair(ctx, a, y, mix(a, b, z), y, c, 0.9); tick(ctx, a - 0.5, y - 4, 1, 8, c, z); tick(ctx, b - 0.5, y - 4, 1, 8, c, fade(ms, at + 400, 200));
    const unit = w('unit').trim(), box = readSize(ctx, m.num, unit, [m.sub]), key = `${W2}`;
    if (r.place?.key !== key) r.place = { key, ...place(box, { x: b + 12, y: y - 11 }, [...segs(), [a - 6, y, b + 6, y], [a - 6, y - 5, b + 6, y - 5], [a - 6, y + 5, b + 6, y + 5]]) };
    read(ctx, r.place.x, r.place.y + 15, m.num, unit, [m.sub], c, muted, fade(ms, at + 300));
  }

  // いちばん上のタイムと、いつもとの差
  function timeRow(v, x, latest, moving) {
    const r = raceOf(v), dur = RUN * r.me.end / r.max; let diff = '', kind = '';
    if (r.us) { const d = r.me.end - r.us.end, s = sec1(Math.abs(d)); kind = s === '0.0' ? 'even' : d > 0 ? 'slow' : 'fast'; diff = s === '0.0' ? w('level') : w(d > 0 ? 'slower' : 'faster')(s); }
    return `<div class="sm-total" role="group" aria-label="${w('cap')(latest)}">${num(A.show(x), x.pen === 1 ? x.t + 2 : x.t, 'time', moving, dur, true)}${diff ? `<em class="${kind}">${diff}</em>` : ''}</div>`;
  }
  // いつもの自分との競走のグラフ。x は記録、latest はいちばん新しい 1 本か
  function raceHtml(key, v, x, { latest = true, moving = false, end = '' } = {}) {
    const r = races[key] = { ...raceOf(v), mark: null, ms: moving ? 0 : DONE, hov: null }, { me, us, max } = r;
    const dur = Math.max(RUN * (me.end / max) + AFTER, RUN + 900), p = v.parts, names = A.STEPS(), sum = l => l.reduce((s, q) => s + q[0] + q[1], 0);
    const steps = [p[0] && sum([p[0]]), p.length >= 5 ? sum(p.slice(1, 5)) : undefined, p[5] && sum([p[5]]), p[6] && sum([p[6]])].map((t, k) => t === undefined ? '' : `${names[k]} ${sec1(t)}${w('unit')}`).filter(Boolean);
    const spoken = [`${w('cap')(latest)} ${A.show(x)}`, ...(steps.length ? [w('chartSum')(steps)] : [])].join('. ');
    return `<canvas class="sm-race" data-race="${key}" data-dur="${Math.round(dur)}" role="img" aria-label="${esc(spoken)}"></canvas><div class="sm-lg muted"><span><i></i>${w('me')(latest)}</span>${us ? `<span><i class="h"></i>${w('usualMe')}</span>` : ''}${end}</div>`;
  }
  // 練習へのボタンの言葉
  const practice = step => w('practiceT')(A.STEPS()[step]);
  // 原因の表: 行は段階、列は原因。遅れが大きいほど濃い。押すと、時間の道のその段階が開く
  const measureOf = (c, j) => j === 0 ? sec1(c[0]) : j === 1 ? String(Math.round(c[2])) : c[1] ? (c[2] / c[1] * 1000).toFixed(1) : '—';
  const signed = x => (Math.abs(x) < 50 ? '±' : x > 0 ? '+' : '−') + sec1(Math.abs(x)), toneOf = x => Math.abs(x) < 50 ? 'even' : x > 0 ? 'slow' : 'fast';
  function matrix(list) {
    const names = A.STEPS(), have = list.filter(Boolean), base = have.every(c => c.d), top = base ? Math.max(1000, ...have.flatMap(c => c.d.map(Math.abs))) : 1, all = (l, i) => l.reduce((t, c) => t + c[i], 0), sum = l => l.reduce((t, x) => t + x, 0);
    const pair = (me, us, j) => w('u')[j](`${measureOf(me, j)} / ${measureOf(us, j)}`), me = [0, 1, 2].map(i => all(have.map(c => c.me), i)), us = base && [0, 1, 2].map(i => all(have.map(c => c.us), i));
    const rows = list.map((c, k) => !c ? '' : `<i style="--c:${A.COLORS[k]}">${names[k]}</i>${[0, 1, 2].map(j => {
      const value = w('u')[j](measureOf(c.me, j)), label = `${names[k]} ${w('causes')[j]} ${base ? `${signed(c.d[j])}${w('unit')}, ${w('versusU')(value, w('u')[j](measureOf(c.us, j)))}` : value}`;
      return `<button class="mx-c ${base ? toneOf(c.d[j]) : ''}" data-a="smCell" data-i="${k}" aria-label="${esc(label)}" style="--a:${base ? Math.round(Math.abs(c.d[j]) / top * 44) : 0}%">${base ? `<b>${signed(c.d[j])}</b><small>${pair(c.me, c.us, j)}</small>` : `<b>${measureOf(c.me, j)}</b>`}</button>`; }).join('')}<b class="mx-s ${base ? toneOf(sum(c.d)) : ''}">${base ? signed(sum(c.d)) : sec1(c.me[0] + c.me[1])}</b>`).join('');
    const foot = [0, 1, 2].map(j => `<span class="mx-f"><b>${base ? signed(sum(have.map(c => c.d[j]))) : w('u')[j](measureOf(me, j))}</b>${base ? `<small>${pair(me, us, j)}</small>` : ''}</span>`).join('');
    return `<div class="mx"><span></span>${w('causes').map(t => `<span class="mx-h">${t}</span>`).join('')}<span class="mx-h end">${w('total')}</span>${rows}<span class="mx-f">${w('total')}</span>${foot}<span class="mx-f end"><b>${base ? signed(sum(have.flatMap(c => c.d))) : sec1(me[0] + me[1])}</b></span></div>${base ? note(w('small')) : ''}`;
  }
  // 分析結果のカード: 太字のひとこと、いちばんの原因、原因の表、練習へのボタン (1 つ)
  function resultCard(pl, v) {
    const { d, m } = v, head = pl.view.head, t = v.base && verdict(v), more = [], names = A.STEPS(), list = v.rec.x ? [] : causes(v); let main, kind = '', button = '', why = '';
    if (t) {
      main = t.k < 0 ? w('levelMain') : w(t.late ? 'lost' : 'won')(names[t.k], sec1(Math.abs(t.diff[t.k]))); if (!t.late) kind = ' fast';
      const c = t.k < 0 ? null : list[t.k], j = c && c.d.indexOf(t.late ? Math.max(...c.d) : Math.min(...c.d));
      if (c) why = w(t.late ? 'whyLate' : 'whyFast')(`${w('causes')[j]} ${w('versusU')(w('u')[j](measureOf(c.me, j)), w('u')[j](measureOf(c.us, j)))}`);
      button = `<button class="btn main" data-a="smGo" data-i="${t.worst}">${practice(t.worst)}</button>`;
    } else if (head.kind === 'alg') {
      main = w('algMain')(w('at')(head.step, head.pair), head.n, sec1(head.ms)); button = `<button class="btn main" data-a="smAlg" data-i="${head.step * 100 + head.i}">${esc(w('practiceT')(head.name))}</button>`;
    } else { const i = head.i; main = i < 0 ? w('noStop') : w('longMain')(i === 0 ? 0 : i <= 4 ? 1 : i - 3, i, sec1(m.th[i])); }
    if (d.grown) more.push(`<span class="sm-good">${w('grownT')(partName(d.grown.i), sec1(d.grown.x))}</span>`);
    if (d.need) more.push(w('needSub')(d.need));
    return `<div class="card sm-say sm-res"><div class="sm-main${kind}">${main}</div>${why ? `<div class="sm-why">${why}</div>` : ''}${more.map(l => `<div class="sm-more">${l}</div>`).join('')}${list.some(Boolean) ? matrix(list) : ''}${button}</div>`;
  }
  // 開いた直後の動き: 数字を数え上げながら、競走を描く。返すのは、最後の姿にする関数
  function run(el, cls) {
    const cv = el.querySelector('canvas.sm-race'), r = cv && races[cv.dataset.race];
    const end = play(el, cv ? +cv.dataset.dur : RUN, t => { if (t === DONE) settle(el, cls); else count(el, t); if (r) { r.ms = t; drawRace(cv); } });
    if (r) r.stop = end;
    return end;
  }
  function paint() {
    document.querySelectorAll('.rd-pair canvas').forEach(cv => { const pl = placeOf(cv); if (pl && pl.view) root.SmartStops.thumb(cv, pl.view.rec, pl.view.a, pl.view.m.list, +cv.dataset.j); });
    document.querySelectorAll('canvas.sm-race').forEach(cv => {
      scrub(cv, x => { const r = races[cv.dataset.race]; if (!r) return; if (x !== null && r.ms !== DONE && r.stop) r.stop(); r.hov = x; drawRace(cv); });
      drawRace(cv);
    });
  }

  // いちばん新しい 1 本か (同じ種目で、これより後の記録がない)
  const isLatest = x => !A.S.sess.some(g => g.ev === A.S.now.ev && g.times.some(y => y.at > x.at));
  // 分析の画面の見出し
  const title = x => isLatest(x) ? w('titleNow') : w('titleOn')(new Date(x.at * 1000).toLocaleDateString(A.lang(), { month: 'numeric', day: 'numeric' }));

  // ---- 計測の画面の、直前の 1 本のひとこと ----
  let said = null;   // 数え直さないための控え
  // ひとことの言い方を、長い順に。主な指摘はひとことのカードと同じ。部分の最速が輪の上に出る 1 本は、重ならない言葉にする
  function oneTexts(x) {
    const k = recKey(x), sig = [k, x.pen, summaries(), A.lang(), A.S.algSel, A.S.myAlgs];
    if (said && said.sig.every((v, i) => v === sig[i])) return said.v;
    const rec = K.readMoves().find(r => r.k === k), v = rec && !(badge(x) && !x.re) ? look(rec) : null, t = v && v.base && verdict(v), h = v && !t && headline(v);
    const first = t ? t.k < 0 ? null : w(t.late ? 'oneSlow' : 'oneFast')(A.STEPS()[t.k], sec1(Math.abs(t.diff[t.k]))) : h && h.kind === 'alg' ? w('oneAlg')(w('seg')(h.seg), sec1(h.ms)) : null;
    const texts = [...(first || [w('seeIt')]), w('seeShort')];
    said = { sig, v: texts }; return texts;
  }
  // el はボタン。同じ行に収まる言い方を選ぶ (行を増やさない)
  function oneLine(el, x) {
    const row = el.parentNode, first = row.firstElementChild;
    for (const text of oneTexts(x)) { el.innerHTML = root.Smart.star() + esc(text); if (el.offsetTop === first.offsetTop && row.scrollWidth <= row.clientWidth) return; }
  }

  // ---- 画面 ----
  // 分析を置く所は、分析のモーダルと、グラフの画面の「最新」の 2 つ。中身はどちらも content で作る。
  // st は開いた所 (open / smooth / alt)、root は中身の根の要素、act は「止まった場面」を開く操作。
  // view はいま出している 1 本の材料、wait は最短のクロスを探し始める予約、player は下の再生 (描き直しても続きから)
  const WATCH = 1000;   // 同じ 1 本をこれだけ見続けたら、最短のクロスを探し始める (ミリ秒)
  const modal = () => A.U.modal && A.U.modal.type === 'review' ? A.U.modal : null;
  const inTab = () => document.querySelector('#view .sms-now');
  let nowState = null;   // 「最新」で開いた所。アプリを開いている間、smartstats.js が持つ
  const places = {
    modal: { act: 'stOpen', st: modal, root: () => modal() && document.querySelector('#modal .sm-review'), redraw() { A.renderModal(); A.paint(); } },
    now: { act: 'smsStops', st: () => nowState, root: inTab, redraw() { A.render(); } }
  };
  const placeOf = el => el.closest('#modal') ? (modal() ? places.modal : null) : el.closest('.sms-now') ? places.now : null;
  // 上に別の画面が重なって、見えていない
  const covered = pl => pl === places.now ? !!A.U.modal : !!(modal() && modal().stops);

  const note = t => `<div class="small muted sm-pn">${t}</div>`;
  // 考えた (薄い色) と回した (濃い色) の 1 本の横棒と、その下の秒。delay は伸び始めるまでの秒
  const bar = (v, whole, label, delay) => {
    const pct = x => whole > 0 ? Math.min(100, 100 * x / whole).toFixed(1) : 0;
    return `<span class="sm-bm"><span class="sm-bar" aria-hidden="true"><span class="sm-fill" style="--d:${delay}s"><i class="t" style="width:${pct(v.think)}%"></i><i style="width:${pct(v.exec)}%"></i></span></span><small><b>${label} ${sec(v.think)}</b> <span>${w('turn')} ${sec(v.exec)}</span></small></span>`;
  };

  // ---- 開いた直後の動き ----
  let motion = null;   // 開いた直後の動きを、最後の姿にする関数
  function enter() {
    const el = document.querySelector('#modal .sm-enter'); if (el) motion = run(el, 'sm-enter');
  }
  const seen = new Set();

  // いちばん上のカードの、凡例の右に置く「なめらかさ」と、押したときの説明。数が出せないときは何も出さない
  const flowOf = pl => { const { rec, m } = pl.view; return m.rhythm && !rec.x ? m.rhythm.score : null; };
  function flowButton(pl) {
    const score = flowOf(pl), top = pl.view.best; if (score === null) return '';
    return `<button class="sm-flow" data-a="smSmooth" aria-expanded="${!!pl.st().smooth}">${top && top.stage < 0 ? `<em class="sm-mark">★${w('markFlow')}</em> ` : ''}${w('smooth')} ${num(String(score), score, 'int', pl.view.enter)} <u aria-hidden="true">?</u></button>`;
  }
  function flowNote(pl) {
    const score = flowOf(pl), r = pl.view.m.rhythm; if (!pl.st().smooth || score === null) return '';
    const list = pl.view.h.others.map(d => d.score).filter(v => v !== undefined), avg = list.length >= FEW ? Math.round(mean(list)) : null;
    const diff = avg === null ? '' : `<div>${score === avg ? w('same') : w('diff')((score > avg ? '+' : '') + (score - avg))}</div>`;
    return `<div class="sm-smooth"><div class="small muted">${w('smoothNote')}</div>${diff}<button class="rvstop" data-a="smSeek" data-i="${r.at}"><span class="grow">${w('hitch')}: ${w('before')(r.at + 1)}</span><b class="mono">${w('sec')(sec(r.worst))}</b></button></div>`;
  }

  // クロスの段の、並べて比べる手順 (再生と同じ持ち方)。0 自分 / 1 最短 / 2 1 ペア目も / 3 2 ペア目まで
  function crossLists(pl) {
    const c = pl.view.cross, r = c.r || {}, parse = l => l && C.parse(l.join(' '));
    return [c.own, parse(r.cross), parse(r.x), parse(r.xx)];
  }
  // クロスの行を押したときの中身
  function crossBody(pl) {
    const c = pl.view.cross, r = c.r || {}, n = c.own.length, f = C.facelets(c.base), alt = pl.st().alt;
    const rows = crossLists(pl).map((l, k) => l ? `<button class="sm-alt${k === 1 && r.cross && n > r.cross.length ? ' long' : ''}" data-a="smAlt" data-i="${k}" aria-pressed="${alt === k}"><span>${w('rows')[k]}</span><b>${w('moves')(l.length)}</b><span class="alg">${l.map(t => esc(t.t)).join(' ')}</span></button>` : '').join('');
    return `${rows}${r.done ? '' : note(w('searching'))}${note(w('hold')(w('colors')[f[3][4]], w('colors')[f[2][4]]))}`;
  }

  // ---- 時間の道 ----
  // 上から下へ、始めから終わりまで。回していた所は線、止まっていた所は粒。右に段階とペア、止まった場面を並べる
  const RX = 40, RTOP = 16;
  // 道の材料 (描き方はここでは決めない)
  function roadOf(pl) {
    const { rec, a, m, saving } = pl.view, t = rec.t, end = t[t.length - 1], time = i => i ? t[i - 1] : 0, least = cl(end * 0.05, K.PAUSE, 1000);
    const algs = (saving || []).filter(v => v.kind === 'alg'), toks = K.playerOf(rec, a).toks, segs = [];
    let from = 0, used = 0;
    for (let k = 0; k < 4; k++) {
      const s = m.st[k], done = s && s.done !== false && isFinite(a.res.at[k]), to = done ? a.res.at[k] : t.length; if (!s || !done && from >= t.length) break;
      const stops = []; for (let i = from; i < to; i++) { const at = i ? t[i - 1] : 0, gap = t[i] - at; if (gap > K.PAUSE) stops.push({ at, gap }); }
      const count = a.steps[k] ? a.steps[k].count : 0;
      segs.push({ k, from: time(from), to: time(to), s, done, stops, own: toks.slice(used, used + count) });
      used += count; from = to; if (!done) break;
    }
    const found = rec.x ? [] : casesOf(rec, a, m.list), shape = {};
    [2, 3].forEach(k => { const i = found[k + 2]; if (i !== null && i !== undefined && i !== -2) shape[k] = i < 0 ? { skip: true } : { i, name: A.gname(root.DATA.cases[k - 1][i].n), alg: A.algOf(i, k).toks }; });
    const v = root.SmartStops && root.SmartStops.math.look(rec, a, m.list), scenes = v ? root.SmartStops.math.scenesOf(v) : [];
    const pairs = m.list.map((p, n) => ({ ...p, n, t0: time(p.from), t1: time(p.to), over: algs.find(g => g.step === 1 && g.pair === n + 1),
      scene: scenes.map((s, j) => ({ ...s, j })).filter(s => s.n === n + 1 && s.gap >= least).sort((x, y) => y.gap - x.gap)[0] }));
    return { end, segs, pairs, shape, algs, least };
  }
  function roadCard(pl) {
    const { rec, m, base, cross } = pl.view; if (!m.st[0]) return '<i data-slot="road" hidden></i>';   // DNF や手の抜けた記録 (rec.x) は、時間だけを出して、判定はしない
    const d = roadOf(pl), names = A.STEPS(), pal = A.stickers(), open = pl.st().road ?? null, t = base && !rec.x ? verdict(pl.view) : null, worst = t && t.diff[t.worst] >= SLOW ? t.worst : -1, why = worst < 0 ? null : causes(pl.view)[worst];
    // 1 秒の長さ: 速い 1 本は伸ばし、長い 1 本は縮める
    const px = cl(430 / (d.end / 1000), Math.min(26, 860 / (d.end / 1000)), 44), Y = v => RTOP + v / 1000 * px, L = [];
    const best = cross && cross.r && cross.r.cross ? cross.r.cross.length : null;
    d.segs.forEach(({ k, from, to, s, done, stops }) => {
      const shape = d.shape[k], g = d.algs.find(v => v.step === k && k > 1), far = k === 0 && !rec.x && best !== null && cross.own.length - best >= EXTRA ? w('detour')(cross.own.length - best) : g ? w('long')(g.n) : '';
      // いちばん遅れた段階には、必ず理由を出す。原因が道の上にもう見えていれば (遠回り・長い手順・止まった所)、重ねて言わない
      const top = worst === k && why && why.d ? why.d.indexOf(Math.max(...why.d)) : -1, long = far || k === 1 && d.pairs.some(p => p.over), seen = top === 0 ? k === 1 ? d.pairs.some(p => p.scene) : stops.some(v => v.gap >= d.least) : top === 1 && long;
      const slow = top < 0 || seen ? '' : w('slowBy')[top], star = pl.view.best && pl.view.best.stage === k, words = [shape ? shape.skip ? w('skip') : shape.name : '', slow || (star ? '' : far)].filter(Boolean);   // 言うことは 1 つだけ
      L.push({ k, y: Y(from) + 6, h: 33, html: y => `<button class="rd-at rd-st" data-a="smRoad" data-i="${k}" aria-expanded="${open === k}" style="--c:${A.COLORS[k]};top:${y}px"><i>${names[k]}</i><b>${done ? sec(s.total) : '—'}</b>${star ? `<em class="sm-mark">★${w('mark')}</em>` : ''}${words.map(t => `<u class="${(t === far || t === slow) && worst === k ? 'hot' : ''}">${esc(t)}</u>`).join('')}</button>` });
      // 段階の途中の停止は、長いほうから 3 つまで
      if (k !== 1) stops.filter(v => v.gap >= d.least).sort((x, y) => y.gap - x.gap).slice(0, 3).forEach(v => { const y = Y(v.at + v.gap / 2); L.push({ y, a: y, h: 22, html: y => `<div class="rd-at rd-stop" style="top:${y}px">${w('stopped')(sec1(v.gap))}</div>` }); });
    });
    d.pairs.forEach(p => {
      const head = `<span class="rd-h">${p.colors.map(c => `<i style="background:${pal[c]}"></i>`).join('')} ${w('pairN')(p.n + 1)}${p.with ? ` ・ ${w(p.with)}` : `<b>${sec1(p.total)}</b>`}</span>`, over = p.over ? `<br><span class="${worst === 1 ? 'hot' : ''}">${w('long')(p.over.n)}</span>` : '', s = p.scene;
      if (s) { const y = Y(s.at + s.gap / 2); L.push({ y, a: y, h: over ? 87 : 75, html: y => `<button class="rd-at rd-pair${over ? ' more' : ''}" data-a="smScene" data-i="${s.j}" style="top:${y}px"><span>${head}${over}<br>${w(s.find ? 'sought' : 'stopped')(sec1(s.gap))}<br><em>${w('again')}</em></span><canvas data-j="${s.j}" aria-hidden="true"></canvas></button>` }); }
      else L.push({ y: Y((p.t0 + p.t1) / 2), h: over ? 46 : 28, html: y => `<button class="rd-at rd-pair lite${over ? ' more' : ''}" data-a="smPair" data-i="${p.jump}" style="top:${y}px"><span>${head}${over}</span></button>` });
    });
    // 重なったら、上下に均して置く
    L.sort((x, y) => x.y - y.y); L.forEach(l => { l.s = l.y; });
    for (let q = 0; q < 400; q++) { let moved = 0; for (let i = 1; i < L.length; i++) { const need = (L[i].h + L[i - 1].h) / 2 + 1, gap = L[i].s - L[i - 1].s; if (gap < need - 0.05) { const v = (need - gap) / 2; L[i - 1].s -= v; L[i].s += v; moved = 1; } } if (L[0].s < RTOP + 4) { L[0].s = RTOP + 4; moved = 1; } if (!moved) break; }
    const last = L[L.length - 1], H = Math.ceil(Math.max(Y(d.end) + 12, last.s + last.h / 2 + 4)), out = [], line = (a, b, c, more) => `<path d="M${RX} ${a.toFixed(1)}V${b.toFixed(1)}" stroke="${c}" stroke-linecap="round" ${more}/>`;
    const [step, label] = SCALE.find(v => v[0] >= 1000 && v[0] / 1000 * px >= 9) || SCALE[SCALE.length - 1];
    for (let v = 0; v <= d.end; v += step) { const big = v % label === 0; out.push(`<path d="M${RX - 9} ${Y(v).toFixed(1)}h${big ? -8 : -4}" stroke="var(--muted)" stroke-width="1.4" opacity="${big ? .8 : .35}"/>`, big ? `<text x="${RX - 21}" y="${Y(v).toFixed(1)}">${v / 1000}</text>` : ''); }
    d.segs.forEach(({ k, from, to, stops }) => { let a = from; const c = A.COLORS[k]; for (const { at, gap } of [...stops, { at: to, gap: 0 }]) { if (at > a) out.push(line(Y(a), Y(at), c, 'stroke-width="4"')); if (gap) out.push(line(Y(at) + 6, Math.max(Y(at) + 6.1, Y(at + gap) - 4), c, 'stroke-width="2.6" stroke-dasharray=".1 5.6"')); a = at + gap; } });
    d.pairs.slice(1).forEach(p => { if (!p.with) out.push(`<path d="M${RX - 5} ${Y(p.t0).toFixed(1)}h10" stroke="var(--rd-bg)" stroke-width="2.4"/>`); });
    L.forEach(l => { if (l.a) out.push(`<path d="M${RX + 6} ${l.a.toFixed(1)}h4L${RX + 15} ${l.s.toFixed(1)}" fill="none" stroke="var(--muted)" opacity=".5"/>`); });
    out.push(`<circle cx="${RX}" cy="${Y(d.end).toFixed(1)}" r="5" fill="var(--fg)"/>`);
    const at = open === null ? null : L.find(l => l.k === open);
    return `<section class="card sm-road" data-slot="road" aria-label="${w('road')}"><div class="rd-cap">${w('where')}</div><div class="rd" style="height:${H}px"><svg aria-hidden="true">${out.join('')}</svg>${L.map(l => l.html(l.s.toFixed(1)) + (l === at ? roadPop(pl, d, open, l.s + 20) : '')).join('')}</div></section>`;
  }
  // 段階の行を押したときに、その場で開く内訳
  function roadPop(pl, d, k, y) {
    const g = d.segs.find(v => v.k === k), shape = d.shape[k], row = (t, l) => `<div class="rd-al">${t}<span>${w('moves')(l.length)}</span><b>${l.map(v => esc(v.t)).join(' ')}</b></div>`;
    const body = k === 0 ? pl.view.cross ? crossBody(pl) : '' : k === 1 ? '' : `${g.own.length ? row(w('own'), g.own) : ''}${shape && !shape.skip ? `${row(w('std'), shape.alg)}<button class="btn" data-a="smAlg" data-i="${k * 100 + shape.i}">${esc(w('practiceT')((k === 3 ? 'PLL ' : 'OLL ') + shape.name.replace(/^(OLL|PLL) /, '')))}</button>` : ''}`;
    return `<div class="rd-pop" style="top:${y.toFixed(1)}px"><div class="rd-tw"><span>${w(k ? 'think' : 'paused')}<b>${sec1(g.s.think)}</b></span><span>${w('turn')}<b>${sec1(g.s.exec)}</b></span>${k === 1 ? `<span>${w('count')}<b>${g.s.count}</b></span>` : ''}</div>${body}</div>`;
  }
  // 道だけを書き直す (再生と、ほかのカードはそのまま)
  function redoRoad(pl) {
    const el = pl.root()?.querySelector('[data-slot="road"]'); if (!el || !pl.view) return;
    const on = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset : null;
    el.outerHTML = roadCard(pl); if (on && on.a) pl.root().querySelector(`[data-slot="road"] [data-a="${on.a}"][data-i="${on.i}"]`)?.focus({ preventScroll: true });
    paint();
  }

  // 下の再生。分析のモーダルが同じ中身を出している間、「最新」には作らない (id と再生は 1 つ)
  const replayCard = pl => pl === places.now && modal() && !modal().stops ? '' : `<div class="card sm-rep" data-k="replay">${replayBody(pl)}</div>`;
  function replayBody(pl) {
    const v = pl.view, alt = pl.st().alt ?? null, key = `${v.key}|${alt}`, mine = K.playerOf(v.rec, v.a);
    const toks = alt === null ? mine.toks : crossLists(pl)[alt];
    // 同じ 1 本の同じ手順なら、続きから (描き直しや、上に画面を重ねても、位置を失わない)
    if (pl.player && pl.player.key === key) A.resume(pl.player.p);
    else pl.player = { key, p: A.player(alt === null ? mine : { base: v.cross.base, toks }) };
    return `<div id="rvplay">${alt === null ? '' : `<div class="row"><span class="label grow">${w('replays')[alt]}</span><button class="pill" data-a="smBack">${w('back')}</button></div>`}<canvas id="cv" class="cube drag" data-v="cv"></canvas>${alt === null ? '' : `<div class="alg" id="algline" style="font-size:13px;margin-bottom:10px">${A.algHtml(toks)}</div>`}${A.playRow()}</div>`;
  }
  // ---- 最短のクロスを探し始める時 ----
  function start(pl) { const c = pl.view && pl.view.cross; if (c) c.r = ask(c.key, c.base); }
  function unwait(pl) { if (pl.wait) clearTimeout(pl.wait.id); pl.wait = null; }
  // 予約と、途中の計算を取り消す
  function cancel(pl) { unwait(pl); const c = pl.view && pl.view.cross; if (job && c && job.key === c.key) stop(); }
  function later(pl) {
    const c = pl.view.cross;
    if (!c || c.r || pl.wait && pl.wait.key === c.key) return;
    unwait(pl);
    pl.wait = { key: c.key, id: setTimeout(() => {
      pl.wait = null;
      if (!pl.view?.cross || pl.view.cross.key !== c.key || covered(pl) || !pl.root()) return;
      start(pl);
    }, WATCH) };
  }
  function refresh(key) {
    for (const pl of Object.values(places)) {
      const c = pl.view && pl.view.cross; if (!c || c.key !== key || !pl.root()) continue;
      c.r = results.get(key) || (job && job.key === key ? job.r : c.r);
      redoRoad(pl);
    }
  }

  // ---- 中身 ----
  // どれだけ (タイムと競走)、なぜ (原因の表)、どこで (時間の道)、手順の再生。v は look の結果、go は開いた直後の動きを付けるか
  function content(pl, name, v, x, go) {
    const { rec, a, m } = v;
    // 別の 1 本に移ったら、探し始める予約も途中の計算も取り消す
    if (pl.view && pl.view.key !== rec.k) cancel(pl);
    const view = pl.view = { ...v, x, key: rec.k, enter: go, best: best(rec.k), cross: null };
    // クロスは、始めからそろっていたり、そろわなかったりしたら出さない
    if (m.st[0] && m.st[0].done && a.res.at[0]) {
      const p = K.playerOf(rec, a), key = rec.k + rec.s + rec.m;
      view.cross = { key, base: p.base, own: p.toks.slice(0, a.steps[0].count), r: results.get(key) || (job && job.key === key ? job.r : null) };
    }
    // 下の再生に並べた手順は、同じ 1 本の間だけ
    const st = pl.st(); if (st.altKey !== rec.k || st.alt != null && !(view.cross && crossLists(pl)[st.alt])) st.alt = null; st.altKey = rec.k;
    view.saving = savings(rec, a, m, v.h, null); view.head = v.base ? null : headline(view, view.saving);
    // クロスを開いていればすぐ、そうでなければ、しばらく見ていたら探し始める
    if (st.road === 0 && !covered(pl)) start(pl); else later(pl);
    const latest = isLatest(x);
    return `<div class="sm-4"><div class="sm-cols"><div class="card sm-head">${timeRow(v, x, latest, go)}${raceHtml(name, v, x, { latest, moving: go, end: flowButton(pl) })}${flowNote(pl)}</div>${resultCard(pl, v)}${roadCard(pl)}${replayCard(pl)}</div></div>`;
  }
  // 分析のモーダルの中身
  function page(rec, a, x) {
    const m = modal(), pl = places.modal;
    // 「止まった場面」は、同じモーダルの中の別のページ (smartstops.js)
    if (m.stops && root.SmartStops) { if (motion) motion(); unwait(pl); const h = root.SmartStops.page(rec); if (h) return h; m.stops = null; }
    // 競走と数え上げの動きは、その 1 本を初めて開いたときだけ (開き直しと、開いたままの描き直しでは動かさない)
    if (motion) motion();
    const first = !seen.has(rec.k) && !calm.matches; seen.add(rec.k);
    // 下の画面に「最新」の再生が残っていたら、先に外す (同じ id を 2 つにしない)
    inTab()?.querySelector('[data-k="replay"]')?.remove();
    if (first) queueMicrotask(enter);
    return `<div class="stack sm-review${first ? ' sm-enter' : ''}">${content(pl, 'modal', look(rec, a), x, first)}</div>`;
  }
  // グラフの画面の「最新」の中身 (smartstats.js)。st は開いた所
  function latest(st, rec, x, go) { nowState = st; return content(places.now, 'now', look(rec), x, go); }
  // 「最新」を離れたら、探し始める予約も再生もやめる (開いた所と再生の位置は残す)
  function away() {
    const pl = places.now; cancel(pl); pl.view = null;
    const p = pl.player && pl.player.p; if (p) { p.playing = false; p.step = p.wait = 0; if (A.getP() === p) A.setP(); }
  }

  // ---- 操作 ----
  const show = el => el && el.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  const toReplay = pl => show(pl.root()?.querySelector('#rvplay'));
  // 下の再生を開いて、並べた手順の k 番目にする (null は自分の手順の全部)。again なら始めから
  function load(pl, k, again = true) {
    const st = pl.st(); st.alt = k; if (k !== null) st.road = null; if (again) pl.player = null;
    pl.redraw();
  }
  function seek(i, el) {
    const pl = placeOf(el); if (!pl || !pl.view) return;
    if (!pl.root()?.querySelector('#rvplay') || pl.st().alt != null) load(pl, null, false);
    A.jump(i); toReplay(pl);
  }
  const leave = () => { closed(); A.setP(); };
  const ACT = {
    smPair: seek, smSeek: seek,
    smAlt(k, el) { const pl = placeOf(el); if (!pl || !pl.view) return; load(pl, k); A.ACT.play(); toReplay(pl); },
    smBack(_, el) { const pl = placeOf(el); if (!pl || !pl.view) return; load(pl, null); toReplay(pl); },
    smSmooth(_, el) { const pl = placeOf(el); if (!pl) return; const st = pl.st(); st.smooth = !st.smooth; pl.redraw(); },
    smGo(step) { leave(); A.openList(step); },
    smAlg(v) { leave(); A.openCase(Math.floor(v / 100), v % 100); },
    smRoad(k, el) { const pl = placeOf(el); if (!pl || !pl.view) return; const st = pl.st(); st.road = st.road === k ? null : k; if (st.road === 0) start(pl); redoRoad(pl); },
    // 原因の表のマス: 時間の道の、その段階の内訳を開いて見せる
    smCell(k, el) { const pl = placeOf(el); if (!pl || !pl.view || !pl.root()?.querySelector('.sm-road')) return; pl.st().road = k; if (k === 0) start(pl); redoRoad(pl); const b = pl.root().querySelector(`.rd-st[data-i="${k}"]`); if (b) { b.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); b.focus({ preventScroll: true }); } },
    // 止まった場面を、その場面から開く
    smScene(i, el) { const pl = placeOf(el); if (pl && pl.view) root.SmartStops.at(pl.view.x, i, pl === places.modal); }
  };
  // 分析の画面を閉じたら、途中の探索は止める
  function closed() {
    if (motion) motion();
    const pl = places.modal; unwait(pl); pl.view = pl.player = null;
    if (job) stop(); else if (worker) rest();
  }
  function paintAll() {
    const now = places.now;
    if (now.view && !inTab()) away();
    // 描き直しで前の再生が戻されたときは、いま出している 1 本のものにする
    else if (now.player && !A.U.modal && document.querySelector('#view #cv') && A.getP() !== now.player.p) { A.resume(now.player.p); return A.paint(); }
    paint();
  }

  root.SmartCoach = {
    init(a) {
      A = a; Object.assign(a.ACT, ACT);
      // 道の内訳は、外を押すと閉じる
      document.addEventListener('click', e => {
        if (!document.querySelector('.rd-pop') || e.target.closest('.rd-pop, [data-a="smRoad"], [data-a="smCell"]')) return;
        for (const pl of Object.values(places)) if (pl.view && pl.root() && pl.st().road != null) { pl.st().road = null; setTimeout(() => { if (pl.st() && pl.st().road == null) redoRoad(pl); }); }
      });
      try { if (localStorage.getItem(TODO)) catchUp(3000); } catch (e) { /* 読めなければ、作らずに進む */ }   // 前に作りかけた要約の続き
    },
    page, closed, keep, shrink, catchUp, summaries, badge, sparkles, paint: paintAll, title, oneLine,
    // グラフの画面の分析 (smartstats.js) も使う
    usable, bar, quantile,
    kit: { num, count, settle, table, run, practice, latest, away, prepare: rec => { headline(look(rec)); } },
    // 試験で使う
    math: { best, growth, analyzed: rec => { const a = K.analyze(rec); return { a, ...measure(rec, a) }; }, summary, fromSummary, history, diagnose: rec => diagnose(history(rec), measure(rec, K.analyze(rec))), look, verdict, causes, course, height, sameAt, raceOf, readAt, race: key => races[key], tips: (rec, best = null) => { const a = K.analyze(rec), l = savings(rec, a, measure(rec, a), history(rec), best); return l && merge(l); }, headline: rec => headline(look(rec)), frCode, caseOfPair, algLen, worker: () => ({ alive: !!worker, busy: !!job }) }
  };
})(window);
