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
      moves: n => `${n} 手`, tps: '1 秒あたり', smooth: 'なめらかさ', smoothNote: '手を回すリズムの点数（0〜100）です。速さは入りません。段階やペアの最初の手の前の間は数えません。', smoothNone: '手の記録が足りないので、この 1 本は出しません。',
      same: '最近の平均と同じです', diff: d => `最近の平均より ${d}`, hitch: 'いちばん引っかかった所', before: n => `全体の ${n} 手目の前`, sec: v => `${v} 秒`, about: v => `約 ${v} 秒`,
      cap: latest => latest ? '今回のタイム' : 'タイム', me: latest => latest ? '今回' : 'この 1 本', usualMe: 'いつもの自分', moveCount: '手数', unit: ' 秒',
      slower: s => `いつもより ${s} 秒おそい`, faster: s => `いつもより ${s} 秒はやい`, level: 'いつもどおり', hoverSlow: s => `${s} 秒おそい`, hoverFast: s => `${s} 秒はやい`, hoverSame: 'いつもと同じ',
      seg: i => i === 0 ? 'クロス' : i <= 4 ? `${i} ペア目` : i === 5 ? 'OLL' : 'PLL',
      gap: '差', thinking: i => i === 0 ? 'クロスを考える' : i <= 4 ? `${i} ペア目を探す` : `${i === 5 ? 'OLL' : 'PLL'} を考える`,
      titleNow: '今回の分析', titleOn: d => `${d} の 1 本`, seeIt: '分析を見る ›', seeShort: '分析 ›',
      oneSlow: (p, s) => [`${p}で +${s} 秒 ›`, `${p.replace('目', '')} +${s} ›`], oneFast: (p, s) => [`${p}が ${s} 秒速い ›`, `${p.replace('目', '')} −${s} ›`],
      mark: '最速', spotName: (step, n, turn) => step === 0 ? 'クロス' : step === 1 ? `${n} ペア目を${turn ? '回す' : '探す'}` : `${step === 2 ? 'OLL' : 'PLL'} を${turn ? '回す' : '考える'}`,
      lateMain: (step, n, turn, s) => `${step === 0 ? 'クロス' : step === 1 ? `F2L の ${n} ペア目を${turn ? '回すの' : '探すの'}` : `${step === 2 ? 'OLL' : 'PLL'} を${turn ? '回すの' : '考えるの'}`}に、いつもより <em>${s} 秒</em>長くかかりました`,
      fastMain: (step, n, turn, s) => `${step === 0 ? 'クロス' : step === 1 ? `F2L の ${n} ペア目を${turn ? '回すの' : '探すの'}` : `${step === 2 ? 'OLL' : 'PLL'} を${turn ? '回すの' : '考えるの'}`}が、いつもより <em>${s} 秒</em>速くできました`,
      fastSub: (step, n, turn, s) => `<b>${step === 0 ? 'クロス' : step === 1 ? `${n} ペア目を${turn ? '回すの' : '探すの'}` : `${step === 2 ? 'OLL' : 'PLL'} を${turn ? '回すの' : '考えるの'}`}は ${s} 秒速く</b>できています`,
      levelMain: 'いつもどおりのペースです', longMain: (step, n, s) => `いちばん長く止まったのは、${step === 0 ? 'クロスの途中' : step === 1 ? `F2L の ${n} ペア目を探す間` : `${step === 2 ? 'OLL' : 'PLL'} を考える間`}（${s} 秒）です`, noStop: '長く止まった所はありませんでした',
      needSub: n => `あと ${n} 本で、いつもと比べられます`, practiceT: n => `${n}${/[A-Za-z0-9]$/.test(n) ? ' ' : ''}を練習する`, chartSum: l => l.join('、'), numbers: '段階ごとの数字',
      markFlow: '最高', crossName: 'クロス', bestT: (n, v) => `${n}${/[A-Za-z0-9]$/.test(n) ? ' ' : ''}最速 ${v}`, bestF: v => `なめらかさ最高 ${v}`, gained: d => `（${d}）`,
      grownT: (p, s) => `${p}が、前より ${s} 秒縮みました`,
      part: (step, n, turn) => step === 0 ? 'クロスの時間' : step === 1 ? `F2L ${n} ペア目を${turn ? '回す' : '探す'}時間` : `${step === 2 ? 'OLL' : 'PLL'} を${turn ? '回す' : '考える'}時間`,
      stage: '段階', think: '考えた', turn: '回した', total: '合計', count: '手数', stageNote: '「考えた」は、最初の手までの間と、途中で 0.6 秒を超えて止まった分です。', crossNote: 'キューブで始めた計測のクロスは、途中の停止だけです（インスペクションは含みません）。',
      tips: '縮められる所', tipsHead: (n, s) => `${n} つ ・ 約 ${s} 秒`, noTipsHead: 'なし', noTips: '大きな無駄はありませんでした', tipsLead: 'この 1 本で直せること', tipsNote: '秒数は見積もりです。行を押すと、練習や該当の所を開きます。', tipsDoubt: '手の記録に抜けがあるため、この 1 本では出しません。',
      tipAlg: (at, own, best, name) => `${at}の手順: ${own} 手 → ${best} 手（${name}）`, tipCross: (own, best) => `クロス: ${own} 手 → ${best} 手`, tipThink: at => `${at}を短くする`,
      at: (step, n) => step === 0 ? 'クロス' : step === 1 ? `F2L ${n} ペア目` : step === 2 ? 'OLL' : 'PLL', stop: (step, n) => step === 0 ? 'クロスの途中の停止' : step === 1 ? `F2L ${n} ペア目を探す間` : `${step === 2 ? 'OLL' : 'PLL'} を考える間`,
      pairs: 'F2L の 4 ペア', find: '探した', pairHead: (n, s) => `${n} ペア目 探す ${s} 秒`, withCross: 'クロスと一緒に', withPrev: '前のペアと一緒に', pair: (n, c) => `${n} ペア目（${c[0]}と${c[1]}）`, row: (p, f, t, m, s) => `${p}: 合計 ${s} 秒、探した ${f} 秒、回した ${t} 秒、${m} 手`, pairsNote: '「探した」は最初の手までの間と、途中で 0.6 秒を超えて止まった分。行を押すと、その始まりから再生します。',
      cross: 'クロス', versus: (own, best) => `自分 ${own} 手 ・ 最短 ${best} 手`, bestYou: n => `最短でそろえました（${n} 手）`, computing: '計算中…', searching: 'ほかの手順を探しています…', rows: ['自分', '最短', '1 ペア目も一緒に', '2 ペア目まで一緒に'], replays: ['自分のクロス', '最短のクロス', '1 ペア目も一緒に', '2 ペア目まで一緒に'], hold: (d, f) => `持ち方: ${d}を下、${f}を手前。行を押すと、下の再生で動きを見られます。`, back: '自分の手順に戻す',
      cases: '出た形', stops: '持ち替えと止まった所', regrip: '持ち替え', regripHead: (n, s) => `${n} 回 ・ ${s} 秒`, regripT: '持ち替えの前後で止まった時間', regripBy: '段階ごとの持ち替え', long: 'いちばん長く止まった所', longHead: s => `最長 ${s} 秒`, noLong: '停止なし', noPause: '0.6 秒を超えて止まった所はありません', waste: "すぐ打ち消した手（R R' など）", times: n => `${n} 回`,
      stopsNote: '手数は、同じ面を同じ向きに 2 回続けると 1 手です。', regripNote: '持ち替えの時間は、持ち替えをはさんだ手と手の間のうち 0.3 秒を超えた分の合計です。', replay: '手順の再生', replayNote: '底にした面を下にしています。1 秒より長い停止は 1 秒に縮めます。' },
    en: { colors: ['white', 'red', 'green', 'yellow', 'orange', 'blue'],
      moves: n => `${n} moves`, tps: 'Per second', smooth: 'Flow', smoothNote: 'A 0–100 score for the rhythm of your turning, not your speed. The wait before the first move of each step and pair is left out.', smoothNone: 'Not enough moves to score this solve.',
      same: 'Same as your recent average', diff: d => `${d} from your recent average`, hitch: 'Biggest hitch', before: n => `before move ${n} overall`, sec: v => `${v} s`, about: v => `about ${v} s`,
      cap: latest => latest ? 'This time' : 'Time', me: latest => latest ? 'This solve' : 'This one', usualMe: 'Usual you', moveCount: 'Moves', unit: ' s',
      slower: s => `${s} s slower than usual`, faster: s => `${s} s faster than usual`, level: 'About usual', hoverSlow: s => `${s} s slower`, hoverFast: s => `${s} s faster`, hoverSame: 'same as usual',
      seg: i => i === 0 ? 'Cross' : i <= 4 ? `Pair ${i}` : i === 5 ? 'OLL' : 'PLL',
      gap: 'Gap', thinking: i => i === 0 ? 'Cross, thinking' : i <= 4 ? `Finding pair ${i}` : `Before ${i === 5 ? 'OLL' : 'PLL'}`,
      titleNow: 'Latest analysis', titleOn: d => `Solve of ${d}`, seeIt: 'See analysis ›', seeShort: 'Analysis ›',
      oneSlow: (p, s) => [`${p}: +${s} s ›`, `${p} +${s} ›`], oneFast: (p, s) => [`${p} ${s} s faster ›`, `${p} −${s} ›`],
      mark: 'best', spotName: (step, n, turn) => step === 0 ? 'Cross' : step === 1 ? `${turn ? 'Turning' : 'Finding'} pair ${n}` : `${turn ? 'Turning' : 'Before'} ${step === 2 ? 'OLL' : 'PLL'}`,
      lateMain: (step, n, turn, s) => `${step === 0 ? 'The cross' : step === 1 ? `${turn ? 'Turning' : 'Finding'} F2L pair ${n}` : `${turn ? 'Turning' : 'Thinking before'} ${step === 2 ? 'OLL' : 'PLL'}`} took <em>${s} s</em> longer than usual`,
      fastMain: (step, n, turn, s) => `${step === 0 ? 'The cross' : step === 1 ? `${turn ? 'Turning' : 'Finding'} F2L pair ${n}` : `${turn ? 'Turning' : 'Thinking before'} ${step === 2 ? 'OLL' : 'PLL'}`} was <em>${s} s</em> faster than usual`,
      fastSub: (step, n, turn, s) => `<b>${step === 0 ? 'The cross' : step === 1 ? `${turn ? 'Turning' : 'Finding'} pair ${n}` : `${turn ? 'Turning' : 'Thinking before'} ${step === 2 ? 'OLL' : 'PLL'}`}: ${s} s faster</b> than usual`,
      levelMain: 'About your usual pace', longMain: (step, n, s) => `Your longest stop was ${step === 0 ? 'in the cross' : step === 1 ? `finding F2L pair ${n}` : `before ${step === 2 ? 'OLL' : 'PLL'}`} (${s} s)`, noStop: 'No long stops',
      needSub: n => `${n} more solves to compare with your usual`, practiceT: n => `Practice ${n}`, chartSum: l => l.join(', '), numbers: 'Step times',
      markFlow: 'best', crossName: 'cross', bestT: (n, v) => `Best ${n} ${v}`, bestF: v => `Best flow ${v}`, gained: d => ` (${d})`,
      grownT: (p, s) => `${p[0].toUpperCase()}${p.slice(1)} is ${s} s faster than before`,
      part: (step, n, turn) => step === 0 ? 'the cross' : step === 1 ? `${turn ? 'turning' : 'finding'} F2L pair ${n}` : `${turn ? 'turning' : 'thinking before'} ${step === 2 ? 'OLL' : 'PLL'}`,
      stage: 'Step', think: 'Think', turn: 'Turn', total: 'Total', count: 'Moves', stageNote: '"Think" is the wait before the first move plus any stop beyond 0.6 s.', crossNote: 'When the cube starts the timer, the cross only counts stops (inspection is not included).',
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
      // いつもの自分は、比べる記録の平均 (競走のグラフの点線と同じ)
      late: mine && pick(h.others.map(d => d.v), (i, l) => mine[i] === undefined ? null : mine[i] - mean(l)),
      fast: mine && pick(h.others.map(d => d.v), (i, l) => mine[i] === undefined ? null : mean(l) - mine[i]),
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
      const over = v - mean(l);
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
  // 分析の画面、グラフの画面の「今回」、計測の画面のボタンが使う材料。base はいつもの自分 (比べられないときは null)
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
  const races = {};   // 置き場所 (分析の画面 modal / グラフの画面の「今回」 now) ごとの、描くもの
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

  // グラフのカード (分析の画面と、グラフの画面の「今回」で同じもの)。x は記録、latest はいちばん新しい 1 本か
  function raceCard(key, v, x, { latest = true, moving = false } = {}) {
    const r = races[key] = { ...raceOf(v), ms: moving ? 0 : DONE, hov: null }, { me, us, max } = r;
    const dur = Math.max(RUN * (me.end / max) + AFTER, RUN + 900);
    let diff = '', kind = '';
    if (us) { const d = me.end - us.end, s = sec1(Math.abs(d)); kind = s === '0.0' ? 'even' : d > 0 ? 'slow' : 'fast'; diff = s === '0.0' ? w('level') : w(d > 0 ? 'slower' : 'faster')(s); }
    const time = A.show(x), names = A.STEPS(), p = v.parts, sum = l => l.reduce((s, q) => s + q[0] + q[1], 0);
    const steps = [p[0] && sum([p[0]]), p.length >= 5 ? sum(p.slice(1, 5)) : undefined, p[5] && sum([p[5]]), p[6] && sum([p[6]])].map((t, k) => t === undefined ? '' : `${names[k]} ${sec1(t)}${w('unit')}`).filter(Boolean);
    const spoken = [`${w('cap')(latest)} ${time}`, ...(steps.length ? [w('chartSum')(steps)] : []), ...(diff ? [diff] : []), ...(v.point ? [`${w('spotName')(...spotOf(v.point.i))} ${w(v.point.slow ? 'hoverSlow' : 'hoverFast')(sec1(v.point.x))}`] : [])].join('. ');
    return `<div class="card sm-board"><div class="sm-cap">${w('cap')(latest)}</div><div class="sm-total">${num(time, x.pen === 1 ? x.t + 2 : x.t, 'time', moving, RUN * me.end / max, true)}${diff ? `<em class="${kind}">${diff}</em>` : ''}</div>
      <canvas class="sm-race" data-race="${key}" data-dur="${Math.round(dur)}" role="img" aria-label="${esc(spoken)}"></canvas><div class="sm-lg muted"><span><i></i>${w('me')(latest)}</span>${us ? `<span><i class="h"></i>${w('usualMe')}</span><span><i class="d2${kind === 'fast' ? ' fast' : ''}"></i>${w('gap')}</span>` : ''}</div></div>`;
  }
  // 練習へのボタンの言葉
  const practice = step => w('practiceT')(A.STEPS()[step]);
  // ひとことのカード: 太字の主な指摘、良かった所と伸びた所、練習へのボタン
  function sayCard(v) {
    const { d, m, base, point: p } = v, more = [];
    let main, kind = '';
    if (!base) {
      // 比べられないときは、いちばん長く止まった所。0.6 秒以下の間しかなければ、そう言う
      const i = m.th.reduce((a, t, k) => t > 0 && (a < 0 || t > m.th[a]) ? k : a, -1);
      main = i < 0 ? w('noStop') : w('longMain')(i === 0 ? 0 : i <= 4 ? 1 : i - 3, i, sec1(m.th[i]));
    } else {
      main = p ? w(p.slow ? 'lateMain' : 'fastMain')(...spotOf(p.i), sec1(p.x)) : w('levelMain'); kind = p && !p.slow ? ' fast' : '';
      if (p && p.slow && d.fast && d.fast.x >= SLOW && !(d.grown && d.grown.i === d.fast.i)) more.push(w('fastSub')(...spotOf(d.fast.i), sec1(d.fast.x)));
    }
    if (d.grown) more.push(`<span class="sm-good">${w('grownT')(partName(d.grown.i), sec1(d.grown.x))}</span>`);
    if (d.need) more.push(w('needSub')(d.need));
    const step = p && p.slow ? stepOf(p.i) : d.gain && d.gain.x >= 50 ? stepOf(d.gain.i) : null;
    return `<div class="card sm-say"><div class="sm-main${kind}">${main}</div>${more.slice(0, 2).map(t => `<div class="sm-more">${t}</div>`).join('')}${step === null ? '' : `<button class="btn main" data-a="smGo" data-i="${step}">${practice(step)}</button>`}</div>`;
  }
  // 開いた直後の動き: 数字を数え上げながら、競走を描く。返すのは、最後の姿にする関数
  function run(el, cls) {
    const cv = el.querySelector('canvas.sm-race'), r = cv && races[cv.dataset.race];
    const end = play(el, cv ? +cv.dataset.dur : RUN, t => { if (t === DONE) settle(el, cls); else count(el, t); if (r) { r.ms = t; drawRace(cv); } });
    if (r) r.stop = end;
    return end;
  }
  function paint() {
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
    const k = recKey(x), sig = [k, x.pen, summaries(), A.lang()];
    if (said && said.sig.every((v, i) => v === sig[i])) return said.v;
    const rec = K.readMoves().find(r => r.k === k), p = rec && !(badge(x) && !x.re) ? look(rec).point : null;
    const name = p ? w('seg')(Math.ceil(p.i / 2)) : '', v = [...(p ? w(p.slow ? 'oneSlow' : 'oneFast')(name, sec1(p.x)) : [w('seeIt')]), w('seeShort')];
    said = { sig, v }; return v;
  }
  // el はボタン。同じ行に収まる言い方を選ぶ (行を増やさない)
  function oneLine(el, x) {
    const row = el.parentNode, first = row.firstElementChild;
    for (const text of oneTexts(x)) { el.textContent = text; if (el.offsetTop === first.offsetTop && row.scrollWidth <= row.clientWidth) return; }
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
  let motion = null;   // 開いた直後の動きを、最後の姿にする関数
  function enter() {
    const el = document.querySelector('#modal .sm-enter'); if (el) motion = run(el, 'sm-enter');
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
    const total = x.pen === 2 ? rec.t[rec.t.length - 1] / 1000 : x.t, m = modal(), r = view.m.rhythm, score = r && !rec.x ? r.score : null, on = view.enter;
    const tps = total > 0 ? (a.moves.length / total).toFixed(2) : '—', flow = view.best && view.best.stage < 0;
    let h = `<div class="notes"><div class="note"><b>${w('moveCount')}</b>${num(String(a.moves.length), a.moves.length, 'int', on)}</div><div class="note" style="--c:var(--blue)"><b>${w('tps')}</b>${num(tps, tps, 'dec', on)}</div><button class="note" style="--c:var(--green)" data-a="smSmooth" aria-expanded="${!!m.smooth}"><b>${w('smooth')} <u aria-hidden="true">?</u>${flow ? ` <em class="sm-mark">★${w('markFlow')}</em>` : ''}</b>${num(score === null ? '—' : String(score), score, 'int', on)}</button></div>`;
    if (!m.smooth) return h;
    const past = view.h.others.map(d => d.score).filter(v => v !== undefined), mean = past.length >= FEW ? Math.round(past.reduce((s, v) => s + v, 0) / past.length) : null;
    const diff = score === null || mean === null ? '' : `<div>${score === mean ? w('same') : w('diff')((score > mean ? '+' : '') + (score - mean))}</div>`;
    return h + `<div class="card sm-smooth"><div class="small muted">${w('smoothNote')}</div>${score === null ? `<div>${w('smoothNone')}</div>` : `${diff}<button class="rvstop" data-a="smSeek" data-i="${r.at}"><span class="grow">${w('hitch')}: ${w('before')(r.at + 1)}</span><b class="mono">${w('sec')(sec(r.worst))}</b></button>`}</div>`;
  }
  function stagesFold() {
    const mark = view.best && view.best.stage >= 0 ? view.best.stage : -1;
    return { head: mark < 0 ? '' : `<em class="sm-mark">★${A.STEPS()[mark]} ${w('mark')}</em>`, body: `${table(view.m.st, c => c, { mark })}${note(`${w('stageNote')} ${w('crossNote')}`)}` };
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
  const titles = () => ({ stages: w('numbers'), tips: w('tips'), pairs: w('pairs'), cross: w('cross'), cases: w('cases'), stops: w('stops') });

  function page(rec, a, x) {
    const m = modal();
    // 「止まった場面」は、同じモーダルの中の別のページ (smartstops.js)
    if (m.stops && root.SmartStops) { if (motion) motion(); const h = root.SmartStops.page(rec); if (h) return h; m.stops = null; }
    const v = look(rec, a), me = v.m;
    // 競走と数え上げの動きは、その 1 本を初めて開いたときだけ (開き直しと、開いたままの描き直しでは動かさない)
    if (motion) motion();
    const first = !seen.has(rec.k) && !calm.matches; seen.add(rec.k);
    view = { rec, a, m: me, h: v.h, key: rec.k, cross: null, tips: [], best: best(rec.k), enter: first };
    if (first) queueMicrotask(enter);
    // クロスは、始めからそろっていたり、そろわなかったりしたら出さない
    if (me.st[0] && me.st[0].done && a.res.at[0]) {
      const p = K.playerOf(rec, a), own = p.toks.slice(0, a.steps[0].count);
      view.cross = { base: p.base, own, r: ask(rec.k + rec.s + rec.m, p.base) };
    }
    const t = titles(), alt = m.alt !== undefined && m.alt !== null && view.cross ? crossLists()[m.alt] : null;
    return `<div class="stack sm-review${first ? ' sm-enter' : ''}">
      ${raceCard('modal', v, x, { latest: isLatest(x), moving: first })}
      ${sayCard(v)}
      ${root.SmartStops ? root.SmartStops.entry(rec, a, me.list) : ''}
      ${boxes(rec, a, x)}
      ${fold('stages', t.stages, stagesFold())}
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
      document.addEventListener('click', e => { const s = e.target.closest('.sm-fold > summary'); if (s && !s.parentNode.open) animate(s.parentNode); }, true);
      // 開き方は、そのふり返りを開いている間だけ覚える
      document.addEventListener('toggle', e => { const m = A.U.modal; if (e.target.matches('.sm-fold') && m && m.type === 'review') m.open = { ...m.open, [e.target.dataset.k]: e.target.open }; }, true);
      try { if (localStorage.getItem(TODO)) catchUp(3000); } catch (e) { /* 読めなければ、作らずに進む */ }   // 前に作りかけた要約の続き
    },
    page, closed, keep, shrink, catchUp, summaries, badge, paint, title, oneLine,
    // グラフの画面の分析 (smartstats.js) も使う
    usable, bar, quantile,
    kit: { num, count, settle, table, look, raceCard, sayCard, run, practice, isLatest },
    // 試験で使う
    math: { best, growth, analyzed: rec => { const a = K.analyze(rec); return { a, ...measure(rec, a) }; }, summary, fromSummary, history, diagnose: rec => diagnose(history(rec), measure(rec, K.analyze(rec))), look, course, height, sameAt, raceOf, readAt, race: key => races[key], tips: (rec, best = null) => { const a = K.analyze(rec); return tips(rec, a, measure(rec, a), history(rec), best); }, frCode, caseOfPair, algLen, worker: () => ({ alive: !!worker, busy: !!job }) }
  };
})(window);
