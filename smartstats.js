// グラフの画面の分析: ためた 1 本ごとの要約 (kyuburu-cases) から。
// 縮めやすい所の図とひとこと、段階ごとの推移、目標まで、遅い形、インスペクションとタイム。比べる相手は自分の記録だけ。
(root => {
  'use strict';
  const PERIODS = [30, 100, Infinity], POINTS = 120;
  const LEAST = 10, FEW = 5, TREND = 5, SHAPE = 3, RATE = 5, TOP = 5, SMALL = 50;   // 本数の境目と、言うほどもない差 (ミリ秒)
  const BINS = [5000, 8000, 12000, 15000];   // インスペクションの組の上の端。これより長いもの (+2) は入れない
  const MONTH = 30 * 86400, SHRUNK = 200, BOARD = 2600;   // 比べる相手の境目 (秒)、縮んだと言う最小の差 (ミリ秒)、図の動きの長さ
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const W = {
    ja: { tabs: ['推移', '最新', '伸びしろ'], prevSolve: '前の 1 本', nextSolve: '次の 1 本', toBoard: 'いつもの伸びしろを見る', toNow: '最近の 1 本を見る', noSolve: '手の記録がある 1 本は、まだありません。スマートキューブで解くと、ここに出ます。', periods: ['直近 30 本', '100 本', '全部'], sec: v => `${v} 秒`,
      cap: n => `最近の平均（${n} 本）`, month: '1 か月前', prev: n => `その前の ${n} 本`, same: w => `${w}と同じ`, faster: (w, s) => `${w}より ${s} 秒はやい`, slower: (w, s) => `${w}より ${s} 秒おそい`,
      axis: ['クロス', '探す', '回す', '考える', '回す', '考える', '回す'], short: ['クロス', 'F2L 探す', 'F2L 回す', 'OLL 考える', 'OLL 回す', 'PLL 考える', 'PLL 回す'],
      nowDot: 'いまの平均', range: '速いとき〜遅いとき', room: s => `あと ${s} 秒縮めやすい`, roomSub: 'あと縮めやすい時間', unit: '秒',
      top: p => `いちばん縮めやすいのは <em>${p}</em>`, even: 'どの部分も、ばらつきは小さめです', moreWeak: n => `弱い所は、あと ${n} 本で出ます`, shrunk: (p, w, s) => `${p}は、${w}より ${s} 秒縮みました。`, keep: 'この調子です',
      part: ['クロスの時間', 'F2L を探す時間', 'F2L を回す時間', 'OLL を考える時間', 'OLL を回す時間', 'PLL を考える時間', 'PLL を回す時間'],
      trend: '段階ごとの推移', meanNote: '表の数字は、表示中の記録の平均です。', think: '考えた', turn: '回した',
      moreTrend: n => `推移は、あと ${n} 本で出ます`, trendNote: n => `${n} 本ごとの平均です。押すと、その所の値が出ます`, latest: '最新', until: d => `${d} まで`, chart: s => `${s} の推移`,
      goal: '目標まで', unset: '未設定', done: '達成', left: v => `あと ${v} 秒`, cut: v => `あと ${v} 秒`, doneT: (g, m) => `目標の「${g}」、平均 ${m} で達成しています！`, now: (m, g) => `いまの平均 ${m} → 目標「${g}」`,
      lack: v => `調子のよいときでも、あと ${v} 秒足りません。まずは、ここを縮められます。`, split: '縮めやすさの割合で分けた目安です', flat: '段階ごとの差が小さいため、割りふりは出せません。', edit: '目標を変える',
      shapes: '遅い形', sorts: ['時間', 'つまずき'], times: n => `${n} 回`, stumble: v => `つまずき ${v}`, shapeNote: '3 回以上出た形です。つまずきは、選んでいる手順より 3 手以上多かった割合（5 回以上の形）。行を押すと、練習を開きます。',
      moreShape: n => `同じ形が 3 回出ると並びます（早ければあと ${n} 本）`, all: n => `もっと見る（${n}）`, fold: 'たたむ',
      insp: 'インスペクションとタイム', bins: ['5 秒まで', '5〜8 秒', '8〜12 秒', '12〜15 秒'], solves: n => `${n} 本`, more: n => `あと ${n} 本`,
      moreInsp: n => `インスペクションを使った記録が、早ければあと ${n} 本で出ます（長さの組 2 つに、5 本ずつ必要です）`, best: b => `${b}のときが、いちばん速い傾向です`, bestHead: b => `${b}が速め`, inspNote: '15 秒を超えた記録は入れていません。' },
    en: { tabs: ['Trend', 'Latest', 'To improve'], prevSolve: 'Older', nextSolve: 'Newer', toBoard: 'See where to improve', toNow: 'See your latest solve', noSolve: 'No solve with recorded moves yet. Solve with a smart cube and it will appear here.', periods: ['Last 30', '100', 'All'], sec: v => `${v} s`,
      cap: n => `Recent average (${n} solves)`, month: 'a month ago', prev: n => `the ${n} before`, same: w => `Same as ${w}`, faster: (w, s) => `${s} s faster than ${w}`, slower: (w, s) => `${s} s slower than ${w}`,
      axis: ['Cross', 'find', 'turn', 'think', 'turn', 'think', 'turn'], short: ['Cross', 'F2L find', 'F2L turn', 'OLL think', 'OLL turn', 'PLL think', 'PLL turn'],
      nowDot: 'Average now', range: 'Fast to slow', room: s => `${s} s to gain here`, roomSub: 'you could gain here', unit: 's',
      top: p => `Easiest place to gain: <em>${p}</em>`, even: 'No part varies much', moreWeak: n => `${n} more solves to find your weak spot`, shrunk: (p, w, s) => `${p}: ${s} s faster than ${w}. `, keep: 'Keep it up',
      part: ['Cross', 'Finding F2L pairs', 'Turning F2L', 'Thinking before OLL', 'Turning OLL', 'Thinking before PLL', 'Turning PLL'],
      trend: 'Trend by step', meanNote: 'The table shows the average of the solves in view.', think: 'Think', turn: 'Turn',
      moreTrend: n => `${n} more solves to see the trend`, trendNote: n => `Average of every ${n} solves. Tap the chart for values`, latest: 'Latest', until: d => `Up to ${d}`, chart: s => `${s} trend`,
      goal: 'To your goal', unset: 'not set', done: 'reached', left: v => `${v} s to go`, cut: v => `${v} s`, doneT: (g, m) => `${g} reached: your mean is ${m}!`, now: (m, g) => `Mean ${m} → goal ${g}`,
      lack: v => `Even on a good day you would be ${v} s short. Start with these.`, split: 'A rough split by how much each part can give', flat: 'The parts vary too little to split the difference.', edit: 'Change goal',
      shapes: 'Slow cases', sorts: ['Time', 'Stumbles'], times: n => `${n}×`, stumble: v => `stumbles ${v}`, shapeNote: 'Cases seen 3 times or more. Stumbles: how often you took 3+ moves more than your algorithm (cases seen 5+ times). Tap a row to practise.',
      moreShape: n => `Cases appear after 3 sightings (${n} more solves at the earliest)`, all: n => `Show all (${n})`, fold: 'Show less',
      insp: 'Inspection and time', bins: ['Up to 5 s', '5–8 s', '8–12 s', '12–15 s'], solves: n => `${n} solves`, more: n => `${n} more`,
      moreInsp: n => `${n} more solves with inspection, at the earliest (needs two length groups of 5)`, best: b => `${b} tends to be your fastest`, bestHead: b => `${b} is fastest`, inspNote: 'Solves past 15 s of inspection are left out.' }
  };
  let A = null;
  const t = k => W[A.lang()][k];
  const sec = v => (v / 1000).toFixed(2), sec1 = v => (v / 1000).toFixed(1);
  const mean = l => l.reduce((s, x) => s + x, 0) / l.length;
  // 画面の状態。アプリを開いている間だけ覚える
  // tab: 0 推移、1 最新、2 伸びしろ。sel は「最新」で選んでいる 1 本、seen は見た中でいちばん新しい時刻 (どちらも種目ごと)
  // now は「最新」の中で開いた所 (smartcoach.js が使う)、pad は 1 本を移っても位置を保つための下の余白
  const ui = { tab: 0, sel: {}, seen: {}, period: 1, step: 0, trend: null, sort: 0, all: false, open: {}, point: null, go: false, now: { open: {}, smooth: false }, pad: null };
  let shown = [], solo = null, stop = null, board = null, clock = 0, hov = null;   // 図の材料、動きの時刻、なぞっている所
  const K = () => root.SmartCoach.kit;

  // ---- 材料 ----
  // 使える要約 (新しい順) と、その記録。消した記録・DNF・怪しい印は入らない
  function collect() {
    const C = root.SmartCoach; if (!C) return [];
    const { alive, good } = C.usable();
    return C.summaries().filter(good).map(r => ({ r, x: alive.get(r.k) }));
  }
  const add = l => l.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
  // 段階ごとの [考えた, 回した, 手数]。飛ばした所と、そろわなかった所は undefined
  // 2000 件を何度も数え直すので、要約ごと・絞り込みごとに控える
  const staged = new WeakMap(), spreads = new WeakMap();
  function stagesOf(r) {
    let s = staged.get(r); if (s) return s;
    const pairs = r.d.slice(1, 5), one = (d, c) => r.d[d] && r.d[d][2] && r.c[c] !== -1 ? r.d[d] : undefined;
    staged.set(r, s = [r.d[0] && r.d[0][2] ? r.d[0] : undefined, pairs.every(Boolean) && pairs.some(p => p[2]) ? add(pairs) : undefined, one(5, 4), one(6, 5)]);
    return s;
  }
  // 部分ごとの時間: クロス、F2L の探した・回した、OLL の考えた・回した、PLL の考えた・回した
  const partsOf = s => [s[0] && s[0][0] + s[0][1], ...[1, 2, 3].flatMap(k => s[k] ? [s[k][0], s[k][1]] : [undefined, undefined])];
  const stepOf = i => Math.ceil(i / 2);
  // 7 部分の、本数・平均・速いほうから 25% と 75% の位置 (ミリ秒)。記録がない部分は null
  function spread(rows) {
    if (spreads.has(rows)) return spreads.get(rows);
    const parts = rows.map(o => partsOf(stagesOf(o.r))), q = root.SmartCoach.quantile;
    const out = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const l = Float64Array.from(parts.map(p => p[i]).filter(v => v !== undefined)).sort();   // 先に型付き配列で並べると速い
      return l.length ? { n: l.length, avg: mean(l), lo: q(l, 0.25), hi: q(l, 0.75) } : null;
    });
    spreads.set(rows, out); return out;
  }
  // 部分ごとの縮められる時間: 平均 − 速いほうから 25% の位置。FEW 本に足りない部分は 0
  const gains = rows => spread(rows).map(s => s && s.n >= FEW ? Math.max(0, s.avg - s.lo) : 0);
  // 比べる相手: いちばん新しい記録より 30 日以上前の記録 (10 本以上)。なければ、表示中のすぐ前の同じ本数
  function before(all, n) {
    const newest = all.reduce((m, o) => Math.max(m, o.x.at), 0), old = all.filter(o => o.x.at <= newest - MONTH);
    if (old.length >= LEAST) return { rows: old.slice(0, n), month: true };
    const prev = all.slice(n, n * 2);
    return prev.length >= LEAST ? { rows: prev, month: false } : null;
  }
  // 図とひとことの材料 (描き方はここでは決めない)。all は使える記録の全部、rows は表示中の分
  function boardOf(all, rows) {
    const old = before(all, rows.length), was = old && spread(old.rows), time = l => mean(l.map(o => A.eff(o.x)));
    const parts = spread(rows).map((s, i) => s && { ...s, old: was && was[i] && was[i].n >= FEW ? was[i].avg : null });
    const g = gains(rows); let top = -1, up = null;
    if (rows.length >= LEAST) g.forEach((x, i) => { if (x >= SMALL && (top < 0 || x > g[top])) top = i; });
    // 前より縮んだ部分のうち、いちばん大きいもの
    parts.forEach((p, i) => { const x = p && p.n >= FEW && p.old !== null ? p.old - p.avg : 0; if (x >= SHRUNK && (!up || x > up.x)) up = { i, x }; });
    const avg = time(rows);
    const base = old && { n: old.rows.length, month: old.month };
    return { n: rows.length, avg, diff: old ? avg - time(old.rows) : null, old: base, parts, gains: g, top, up,
      bubble: top < 0 ? '' : t('room')(sec1(g[top])),   // 読み上げに使う文
      big: top < 0 ? null : { num: sec1(g[top]), sub: t('roomSub') },   // 図の右上に出す数字と説明
      reads: parts.map((p, i) => p ? { num: sec(p.avg), sub: p.old === null ? t('short')[i] : `${t('short')[i]}　${against(base)} ${sec(p.old)}` } : null) };   // なぞったときの数字と説明
  }
  // 段階ごとの平均の考えた・回した・手数 (記録がなければ null)
  function means(rows) {
    const all = rows.map(o => stagesOf(o.r));
    return [0, 1, 2, 3].map(k => { const l = all.map(s => s[k]).filter(Boolean); if (!l.length) return null; const [think, exec, count] = add(l).map(v => v / l.length); return { think, exec, total: think + exec, count }; });
  }
  // 出た形ごとの回数・平均の時間・つまずきの割合。数え方は練習の画面の「実戦で遅い形」と同じ
  function shapes(rows, step) {
    return [...root.SmartDrill.totals(step, rows.map(o => o.r))].map(([i, v]) => ({ i, n: v.n, think: v.think / v.n, exec: v.exec / v.n, time: (v.think + v.exec) / v.n, rate: v.of >= RATE ? v.over / v.of : null }));
  }
  const ranked = (l, sort) => l.filter(v => v.n >= SHAPE).sort((x, y) => sort ? (y.rate ?? -1) - (x.rate ?? -1) || y.time - x.time : y.time - x.time);
  // インスペクションの長さで 4 つに分けた、記録のタイム (秒)
  function bins(rows) {
    const out = BINS.map(() => []);
    for (const { r, x } of rows) { const k = typeof r.i === 'number' ? BINS.findIndex(end => r.i <= end) : -1; if (k >= 0) out[k].push(A.eff(x)); }
    return out;
  }

  // ---- 画面 ----
  const chips = (act, list, on) => `<div class="chips">${list.map((x, i) => `<button class="chip ${on === i ? 'on' : ''}" aria-pressed="${on === i}" data-a="${act}" data-i="${i}">${x}</button>`).join('')}</div>`;
  const fold = (k, title, head, body) => `<details class="card sm-fold" data-k="${k}"${ui.open[k] ? ' open' : ''}><summary>${title}<span>${head}</span></summary>${body}</details>`;
  const line = text => `<div class="small muted sm-pn">${text}</div>`;
  // 1 色の横棒
  const single = (value, max, delay) => `<span class="sm-bar" aria-hidden="true"><span class="sm-fill" style="--d:${delay}s"><i style="width:${max > 0 ? (100 * value / max).toFixed(1) : 0}%"></i></span></span>`;

  const against = old => old.month ? t('month') : t('prev')(old.n);
  // グラフのカード: 平均と、比べる相手との差、7 部分の図
  function boardCard(b, go) {
    let diff = '', kind = '';
    if (b.old) { const s = Math.abs(b.diff).toFixed(1); kind = s === '0.0' ? 'even' : b.diff < 0 ? 'fast' : 'slow'; diff = s === '0.0' ? t('same')(against(b.old)) : t(b.diff < 0 ? 'faster' : 'slower')(against(b.old), s); }
    const said = [`${t('cap')(b.n)} ${A.fmtT(b.avg)}`, ...(diff ? [diff] : []), ...(b.top >= 0 ? [`${t('part')[b.top]}: ${b.bubble}`] : []), ...b.parts.map((p, i) => p ? `${t('short')[i]} ${t('sec')(sec(p.avg))}` : '').filter(Boolean)].join('. ');
    const ring = b.old && b.parts.some(p => p && p.old !== null), range = b.parts.some(p => p && p.n >= FEW);
    return `<div class="card sm-board"><div class="sm-cap">${t('cap')(b.n)}</div><div class="sm-total">${K().num(A.fmtT(b.avg), b.avg, 'time', go, 1200)}${diff ? `<em class="${kind}">${diff}</em>` : ''}</div>
      <canvas class="sms-board" role="img" aria-label="${A.esc(said)}"></canvas><div class="sm-lg muted"><span><i class="m"></i>${t('nowDot')}</span>${ring ? `<span><i class="m o"></i>${against(b.old)}</span>` : ''}${range ? `<span><i class="v"></i>${t('range')}</span>` : ''}</div></div>`;
  }
  // ひとことのカード: いちばん縮めやすい所、前より縮んだ部分、練習へのボタン
  function sayCard(b) {
    if (b.n < LEAST) return `<div class="card sm-say"><div class="sm-more muted">${t('moreWeak')(LEAST - b.n)}</div></div>`;
    const up = b.up ? `<div class="sm-more"><b>${t('shrunk')(t('part')[b.up.i], against(b.old), sec1(b.up.x))}</b>${t('keep')}</div>` : '';
    if (b.top < 0) return `<div class="card sm-say"><div class="sm-main">${t('even')}</div>${up}</div>`;
    const step = stepOf(b.top);
    return `<div class="card sm-say"><div class="sm-main">${t('top')(t('part')[b.top])}</div>${up}<button class="btn main" data-a="smGo" data-i="${step}">${K().practice(step)}</button></div>`;
  }
  // 1 つの段階の、解いた順の考えた・回した
  const series = k => shown.slice().reverse().map(o => { const s = stagesOf(o.r)[k]; return s && { think: s[0], exec: s[1], at: o.x.at }; }).filter(Boolean);
  // 移動平均の本数: 5 本。200 本を超えたら、線がつぶれないように広げる
  const span = n => Math.max(TREND, Math.ceil(n / 40));
  // 段階ごとの推移: 段階を選んで折れ線を 1 枚。下に段階の平均の数字
  function trendFold(rows, top) {
    const k = ui.trend ?? (top >= 0 ? stepOf(top) : 1), names = A.STEPS(), n = rows.filter(o => stagesOf(o.r)[k]).length, wait = Math.max(LEAST - rows.length, TREND + 1 - n);
    const tabs = `<div class="seg sms-steps">${[0, 1, 2, 3].map(s => `<button class="${s === k ? 'on' : ''}" aria-pressed="${s === k}" style="--c:${A.COLORS[s]}" data-a="smsTrend" data-i="${s}">${names[s]}</button>`).join('')}</div>`;
    const chart = wait > 0 ? line(t('moreTrend')(wait))
      : `<canvas class="sms-trend" data-k="${k}" role="img" aria-label="${t('chart')(names[k])}"></canvas><div class="small sms-read" data-read="${k}" role="status"></div><div class="small muted">${t('trendNote')(span(n))}</div>`;
    return fold('trend', t('trend'), '', `<div style="--c:${A.COLORS[k]}">${tabs}${chart}</div><div class="sm-pn">${K().table(means(rows), v => v.toFixed(1), { on: k })}</div>${line(t('meanNote'))}`);
  }

  // ---- 目標まで ----
  // 平均と目標の差を、部分ごとの縮めやすさの割合で割りふる。縮めやすさを合わせても届かないときは、そのまま伝える
  function goalPlan(rows, goal) {
    const avg = mean(rows.map(o => A.eff(o.x))), need = avg - goal, g = gains(rows).map(v => v / 1000), sum = g.reduce((s, v) => s + v, 0);
    if (avg < goal) return { avg, done: true };
    const short = need - sum >= 0.005;
    return { avg, need: Math.max(0.01, need), short: short ? need - sum : 0, parts: g.map((v, i) => ({ i, v: short || !sum ? v : need * v / sum })).filter(v => v.v >= 0.05).sort((a, b) => b.v - a.v) };
  }
  function goalFold(rows) {
    const goal = A.S.goal;
    if (!goal || A.U.goalEdit) return fold('goal', t('goal'), goal ? '' : t('unset'), A.goalCard());
    const p = goalPlan(rows, goal), name = A.F('sub', goal), edit = `<button class="pill sms-edit" data-a="goalEdit">${t('edit')}</button>`;
    if (p.done) return fold('goal', t('goal'), t('done'), `<div class="sms-done">${t('doneT')(name, A.fmtT(p.avg))}</div>${edit}`);
    const max = Math.max(...p.parts.map(v => v.v), 0);
    const body = p.parts.map(v => `<div class="sms-rank" style="--c:${A.COLORS[stepOf(v.i)]}"><span>${t('part')[v.i]}</span>${single(v.v, max, 0)}<b>${t('cut')(v.v.toFixed(1))}</b></div>`).join('');
    return fold('goal', t('goal'), t('left')(p.need.toFixed(2)), `<div class="small muted">${t('now')(A.fmtT(p.avg), name)}</div>${p.short ? `<div class="sms-short">${t('lack')(p.short.toFixed(2))}</div>` : ''}${body || line(t('flat'))}${body && !p.short ? line(t('split')) : ''}${edit}`);
  }

  // ---- 遅い形 ----
  function shapesFold(rows) {
    // 段階を選んでいなければ、形が並ぶ最初の段階。数えるのは、見る段階だけ
    const got = [], of = step => got[step] || (got[step] = shapes(rows, step));
    const step = ui.step || [1, 2, 3].find(s => of(s).some(v => v.n >= SHAPE)) || 1, list = ranked(of(step), ui.sort), slow = ranked(of(step), 0)[0], name = i => root.SmartDrill.nameOf(step, i);
    const tabs = `<div class="seg sms-steps">${[1, 2, 3].map(s => `<button class="${s === step ? 'on' : ''}" aria-pressed="${s === step}" style="--c:${A.COLORS[s]}" data-a="smsStep" data-i="${s}">${A.STEPS()[s]}</button>`).join('')}</div>`;
    if (!list.length) return fold('shapes', t('shapes'), '—', tabs + line(t('moreShape')(SHAPE - Math.max(0, ...of(step).map(v => v.n)))));
    const top = ui.all ? list : list.slice(0, TOP), max = Math.max(...top.map(v => v.time));
    const body = top.map(v => `<button class="sms-shape" style="--c:${A.COLORS[step]}" data-a="smCase" data-i="${step * 100 + v.i}"><canvas data-case="${v.i}" data-step="${step}" aria-hidden="true"></canvas>
      <span class="sms-mid"><span class="sms-name"><b>${A.esc(name(v.i))}</b> <small>${t('times')(v.n)}</small></span>${root.SmartCoach.bar(v, max, t('think'), 0)}</span>
      <span class="sms-right"><b>${sec(v.time)}</b><small>${t('stumble')(v.rate === null ? '—' : Math.round(v.rate * 100) + '%')}</small></span></button>`).join('');
    const more = list.length > TOP ? `<button class="algmore" data-a="smsMore" aria-expanded="${ui.all}">${ui.all ? t('fold') : t('all')(list.length - TOP)}<i></i></button>` : '';
    return fold('shapes', t('shapes'), `${A.esc(name(slow.i))} ${t('sec')(sec(slow.time))}`, `${tabs}<div class="sms-sort">${chips('smsSort', t('sorts'), ui.sort)}</div>${body}${more}${line(t('shapeNote'))}`);
  }

  // ---- インスペクションとタイム ----
  function inspFold(rows) {
    const b = bins(rows), enough = b.filter(l => l.length >= FEW).length >= 2;
    if (!enough) {
      const n = b.map(l => l.length).sort((x, y) => y - x).slice(0, 2).reduce((s, v) => s + Math.max(0, FEW - v), 0);
      return fold('insp', t('insp'), t('more')(n), line(t('moreInsp')(n)));
    }
    const avg = b.map(l => l.length >= FEW ? mean(l) : null), max = Math.max(...avg.filter(v => v !== null)), best = avg.reduce((a, v, k) => v !== null && (a < 0 || v < avg[a]) ? k : a, -1);
    const body = b.map((l, k) => `<div class="sms-insp${k === best ? ' best' : ''}"><span>${t('bins')[k]}</span>${single(avg[k] || 0, max, 0)}<b>${avg[k] === null ? '—' : A.fmtT(avg[k])}</b><small>${t('solves')(l.length)}</small></div>`).join('');
    return fold('insp', t('insp'), t('bestHead')(t('bins')[best]), `${body}<div class="sms-done">${t('best')(t('bins')[best])}</div>${line(t('inspNote'))}`);
  }

  // ---- 最新: 手の控えがある 1 本の、分析の画面と同じ中身 ----
  // いまの種目の、手の控えがある記録 (新しい順)
  function solves() {
    const ev = A.S.now.ev, mine = new Map();
    for (const g of A.S.sess) if (g.ev === ev) for (const x of g.times) mine.set(`${ev}|${x.at}|${Math.round(x.t * 1000)}`, x);
    return root.Smart.core.readMoves().filter(r => mine.has(r.k)).map(rec => ({ rec, x: mine.get(rec.k) })).sort((a, b) => b.x.at - a.x.at);
  }
  const link = (tab, text) => `<button class="sms-link" data-a="smsGoto" data-i="${tab}">${text} ›</button>`;
  function nowBody(go) {
    const list = solves(), ev = A.S.now.ev, kit = K(); solo = null;
    if (!list.length) { kit.away(); return `<div class="card small muted">${t('noSolve')}</div>${link(2, t('toBoard'))}`; }
    // 新しく解いたら、いちばん新しい 1 本に戻す
    if (list[0].x.at > (ui.seen[ev] || 0)) delete ui.sel[ev];
    ui.seen[ev] = list[0].x.at;
    const j = Math.max(0, list.findIndex(s => s.rec.k === ui.sel[ev])), { rec, x } = list[j];
    solo = { list, j };
    const when = new Date(x.at * 1000).toLocaleString(A.lang(), { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `<div class="sms-nav"><button data-a="smsSolve" data-i="1"${j < list.length - 1 ? '' : ' disabled'}>‹ ${t('prevSolve')}</button><span>${when}</span><button data-a="smsSolve" data-i="-1"${j ? '' : ' disabled'}>${t('nextSolve')} ›</button></div>
      ${kit.latest(ui.now, rec, x, go)}${link(2, t('toBoard'))}`;
  }

  // タイムを見ている間の手すきに、一度数えて控える (2000 件で、最初に開くのを速くする)
  let warmed = null;
  function warm() {
    const list = root.SmartCoach.summaries(); if (warmed === list) return; warmed = list;
    setTimeout(() => {
      if (A.U.view !== 2) { warmed = null; return; }
      const all = collect(), rows = all.slice(0, PERIODS[ui.period]); boardOf(all, rows); means(rows);
      if (rows.length >= LEAST) { goalFold(rows); shapesFold(rows); inspFold(rows); }
      // 「最新」で使う出た形の表も、手すきに作っておく (初めて開くのを速くする)
      setTimeout(() => { const s = A.U.view === 2 && solves()[0]; if (s) K().prepare(s.rec); }, 0);
    }, 200);
  }
  // グラフの画面の上の部分。使える記録がなければ null (画面は何も変えない)
  function view() {
    if (stop) stop();
    const all = collect(); if (!all.length) return null;
    const tabs = `<div class="seg sms-tabs">${t('tabs').map((x, i) => `<button class="${ui.tab === i ? 'on' : ''}" aria-pressed="${ui.tab === i}" data-a="smsTab" data-i="${i}">${x}</button>`).join('')}</div>`;
    if (!ui.tab) { warm(); return { tabs, chips: '', body: null }; }
    const go = ui.go && !calm.matches; ui.go = false;
    if (ui.tab === 1) {
      const inner = nowBody(go), pad = ui.pad && solo && ui.pad.k === solo.list[solo.j].rec.k ? ` style="padding-bottom:${ui.pad.px}px"` : '';
      const body = `<div class="stack sms sms-now${go ? ' sms-go' : ''}"${pad}>${inner}</div>`;
      if (go) queueMicrotask(() => { const el = document.querySelector('.sms-now.sms-go'); if (el) stop = K().run(el, 'sms-go'); });
      return { tabs, chips: '', body };
    }
    const rows = shown = all.slice(0, PERIODS[ui.period]), full = rows.length >= LEAST;
    board = boardOf(all, rows); clock = go ? 0 : root.Draw.DONE; hov = null;
    if (go) queueMicrotask(enter);
    return { tabs, chips: full ? chips('smsPeriod', t('periods'), ui.period) : '',
      body: `<div class="stack sms${go ? ' sms-go' : ''}">${boardCard(board, go)}${sayCard(board)}${trendFold(rows, board.top)}${full ? goalFold(rows) + shapesFold(rows) + inspFold(rows) : ''}${link(1, t('toNow'))}</div>` };
  }
  // 切りかえた直後に、図を描いて数字を数え上げる。何か操作されたら、すぐ最後の姿にする
  function enter() {
    const el = document.querySelector('.sms-go'); if (!el) return;
    const cv = el.querySelector('canvas.sms-board'), kit = K();
    const { play, DONE } = root.Draw;
    stop = play(el, BOARD, ms => { clock = ms; if (ms === DONE) { stop = null; kit.settle(el, 'sms-go'); } else kit.count(el, ms); if (cv) drawBoard(cv); });
  }

  // ---- 7 部分の図を描く (材料は boardOf。ここは見た目だけ) ----
  // 速いとき (25%) から遅いとき (75%) までを細い目盛りで積み、平均より下 (縮められる分) を明るくする
  function drawBoard(cv) {
    const b = board; if (!b || !cv.clientWidth) return;
    const { cl, mix, out, fade, text, hair, tick, erase, read, readSize, scrub, SANS } = root.Draw;
    const [ctx, w, h] = A.fit(cv), ms = clock, muted = A.css('--muted'), fg = A.css('--fg'), tone = A.COLORS.slice(0, 4).map(c => A.css(c.slice(4, -1)));
    const L = 20, bot = h - 46, bw = (w - L) / 7, X = i => L + bw * (i + 0.5);
    const tops = b.parts.map(p => p ? Math.max(p.avg, p.n >= FEW ? p.hi : 0, p.old || 0) / 1000 : 0), max = Math.max(0.1, ...tops);
    const sel = hov === null ? b.top : cl(Math.floor((hov - L) / bw), 0, 6);
    // 右上の数字。高い列と重なるときは左上へ、どちらも重なるときは、数字の下まで図を低くする
    const shown = sel >= 0 && b.parts[sel], note = hov === null ? b.big : shown ? b.reads[sel] : null, unit = t('unit');
    let top = 10, al = 'right';
    if (note) {
      const size = readSize(ctx, note.num, unit, [note.sub]), clear = side => tops.every((v, i) => (side === 'right' ? X(i) + 13 < w - 2 - size.w : X(i) - 13 > L + 4 + size.w) || bot - (bot - 10) * v / (max * 1.1) > size.h + 8);
      if (!clear('right')) { if (clear('left')) al = 'left'; else top = size.h + 12; }
    }
    const scale = top > 10 ? max : max * 1.1, Y = v => bot - (bot - top) * v / scale;
    const step = [0.2, 0.5, 1, 2, 5, 10, 20, 30, 60, 120].find(s => scale / s <= 4) || 300;
    for (let v = 0; v <= scale; v += step) { hair(ctx, L, Y(v), w, Y(v), fg, 0.07); text(ctx, String(+v.toFixed(1)), 0, Y(v), muted, { a: 0.9 }); }
    b.parts.forEach((p, i) => {
      const col = tone[stepOf(i)], hot = i === sel, x = X(i), at = i * 70;
      text(ctx, t('axis')[i], x, h - 28, hot ? fg : muted, { al: 'center', font: `${hot ? '500 ' : ''}${bw < 40 ? 10 : 11}px ${SANS}`, a: fade(ms, at) });
      if (!p) return;
      const av = p.avg / 1000, old = p.old === null ? null : p.old / 1000, y = Y(old === null ? av : mix(old, av, out((ms - at - 500) / 800)));
      if (p.n >= FEW) {
        // 刻みは図の高さに合わせ、1 本の列は 3〜20 本
        const lo = p.lo / 1000, hi = p.hi / 1000, n = cl(Math.round((hi - lo) / (scale / 50)) + 1, 3, 20);
        const mid = (Y(lo) + Y(hi)) / 2, span = Math.max(Y(lo) - Y(hi), (n - 1) * 3.2);
        for (let j = 0; j < n; j++) {
          const o = (ms - at - j * 22) / 260; if (o <= 0) continue;
          const yy = mid + span / 2 - span * j / (n - 1), gain = lo + (hi - lo) * j / (n - 1) < av;
          tick(ctx, x - (hot ? 8 : 6), yy - 0.9, hot ? 16 : 12, 1.8, col, (hot && gain ? 0.95 : hot ? 0.38 : gain ? 0.42 : 0.22) + 0.6 * Math.max(0, 1 - o / 2.4));
        }
      }
      const g = fade(ms, at + 300, 300);
      if (old !== null) hair(ctx, x - 7, Y(old), x + 7, Y(old), fg, 0.5 * g);
      if (g) { erase(ctx, () => ctx.rect(x - 13, y - 3.4, 26, 6.8)); tick(ctx, x - 12, y - 1.2, 24, 2.4, hot ? fg : col, g); }
    });
    // F2L・OLL・PLL の下線。名前の所は空ける
    [[1, 2, 1], [3, 4, 2], [5, 6, 3]].forEach(([a, z, k]) => {
      const x = (X(a) + X(z)) / 2, name = A.STEPS()[k], font = `500 11px ${SANS}`; ctx.font = font;
      const half = ctx.measureText(name).width / 2 + 7;
      hair(ctx, X(a) - 14, h - 14, x - half, h - 14, tone[k], 0.7); hair(ctx, x + half, h - 14, X(z) + 14, h - 14, tone[k], 0.7);
      text(ctx, name, x, h - 13.5, tone[k], { al: 'center', font });
    });
    if (note) read(ctx, al === 'right' ? w - 2 : L + 4, 24, note.num, unit, [note.sub], tone[stepOf(sel)], muted, hov === null ? fade(ms, 1500) : 1, al);
  }

  // ---- 推移の折れ線 ----
  // 移動平均。考えた (破線) と回した (実線) を同じ軸に描き、線の右端に名前を置く。点は POINTS 個まで
  function draw(cv) {
    const k = +cv.dataset.k, list = series(k); if (list.length <= TREND) return;
    const win = span(list.length), count = list.length - win + 1, m = Math.min(count, POINTS);
    const [ctx, w, h] = A.fit(cv), p = Array.from({ length: m }, (_, j) => {
      const i = m === 1 ? 0 : Math.round(j * (count - 1) / (m - 1)), s = list.slice(i, i + win);
      return { at: s[win - 1].at, think: mean(s.map(x => x.think)) / 1000, exec: mean(s.map(x => x.exec)) / 1000 };
    });
    const n = p.length, L = 38, names = [t('think'), t('turn')], color = getComputedStyle(cv).color, bot = h - 18;
    ctx.font = `600 11px ${A.css('--mono')}`;
    const R = Math.max(...names.map(s => ctx.measureText(s).width)) + 28;   // 名前の前に、その線の見本を置く
    const all = p.flatMap(v => [v.think, v.exec]), lo = Math.min(...all), hi = Math.max(...all), pad = hi - lo || 1, y0 = Math.max(0, lo - pad * 0.15), y1 = hi + pad * 0.12;
    const X = i => L + 5 + (w - R - L - 8) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => 6 + (bot - 12) * (1 - (v - y0) / (y1 - y0));
    const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60].find(s => (y1 - y0) / s <= 4) || 120, ticks = []; for (let v = Math.ceil(y0 / step) * step; v < y1; v += step) ticks.push(v);
    A.axis(ctx, w - R + 4, ticks, Y, v => String(+v.toFixed(1)));
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = color;
    const paths = [p.map(v => v.think), p.map(v => v.exec)];
    paths.forEach((a, i) => { ctx.setLineDash(i ? [] : [5, 5]); ctx.lineWidth = i ? 2.5 : 2; ctx.globalAlpha = i ? 1 : 0.7; A.trace(ctx, a, X, Y); ctx.stroke(); ctx.globalAlpha = 1; });
    ctx.setLineDash([]);
    paths.forEach(a => A.dot(ctx, X(n - 1), Y(a[n - 1]), 3.5, color));
    // 名前は線の端の高さに。近いときは上下に離す
    let ys = paths.map(a => Y(a[n - 1]));
    if (Math.abs(ys[0] - ys[1]) < 13) { const mid = (ys[0] + ys[1]) / 2, up = ys[0] <= ys[1] ? 0 : 1; ys[up] = mid - 6.5; ys[1 - up] = mid + 6.5; }
    ctx.font = `600 11px ${A.css('--mono')}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = A.css('--fg');
    names.forEach((s, i) => {
      ctx.fillText(s, w - R + 26, ys[i]);
      ctx.setLineDash(i ? [] : [4, 3]); ctx.lineWidth = i ? 2.5 : 2; ctx.strokeStyle = color; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(w - R + 10, ys[i]); ctx.lineTo(w - R + 22, ys[i]); ctx.stroke(); ctx.setLineDash([]);
    });
    ctx.font = `10px ${A.css('--mono')}`; A.drawDates(ctx, p, X, w - R, h - 5);
    let at = n - 1;
    const on = ui.point && ui.point.k === k;
    if (on) {
      at = Math.max(0, Math.min(n - 1, Math.round((ui.point.x - L - 5) / (w - R - L - 8) * (n - 1))));
      ctx.strokeStyle = A.css('--muted'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(at), 6); ctx.lineTo(X(at), bot - 6); ctx.stroke();
      paths.forEach(a => A.dot(ctx, X(at), Y(a[at]), 4, A.css('--fg')));
    }
    const read = cv.parentNode.querySelector('.sms-read'), day = new Date(p[at].at * 1000).toLocaleDateString(A.lang(), { month: 'numeric', day: 'numeric' });
    read.textContent = `${on ? t('until')(day) : t('latest')} ・ ${names[0]} ${t('sec')(p[at].think.toFixed(2))} ・ ${names[1]} ${t('sec')(p[at].exec.toFixed(2))}`;
  }
  // 前・次の行を上に残す高さ。ページごと送る作り (iPhone のホーム画面) では、固定した見出しの下
  const scroller = () => { const v = document.querySelector('#view'); return getComputedStyle(v).overflowY === 'visible' ? document.scrollingElement : v; };
  function place() {
    const nav = document.querySelector('.sms-nav'); if (nav) nav.style.top = scroller() === document.scrollingElement ? `${document.querySelector('header').offsetHeight}px` : '';
  }
  // 前・次: 画面に見えている開いた折りたたみは、同じ位置に残す。なければ、送った量をそのまま。競走の動きは、グラフが見えているときだけ
  function turn() {
    const sc = scroller(), nav = document.querySelector('.sms-now .sms-nav'), cv = document.querySelector('.sms-now canvas.sm-race');
    const top = nav ? nav.getBoundingClientRect().bottom : 0, bottom = sc === document.scrollingElement ? document.querySelector('nav').getBoundingClientRect().top : sc.getBoundingClientRect().bottom;
    const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > top && r.top < bottom; };
    // 見出しが見えているものを先に (上に少しだけ残った折りたたみより、読んでいるほうを動かさない)
    const folds = [...document.querySelectorAll('.sms-now details[open]')].filter(seen).map(d => [d.dataset.k, d.getBoundingClientRect().top]).sort((p, q) => (p[1] < top - 1) - (q[1] < top - 1)), y = sc.scrollTop;
    ui.go = !!cv && seen(cv); ui.pad = null;
    redraw();
    let to = y;
    for (const [k, was] of folds) { const d = document.querySelector(`.sms-now details[data-k="${k}"]`); if (d) { to = sc.scrollTop + d.getBoundingClientRect().top - was; break; } }
    // 次の 1 本が短くて下まで送れないときは、余白を足して位置を保つ
    const short = Math.ceil(to - (sc.scrollHeight - sc.clientHeight)), body = document.querySelector('.sms-now');
    if (short > 0 && body && solo) { ui.pad = { k: solo.list[solo.j].rec.k, px: short }; body.style.paddingBottom = `${short}px`; }
    sc.scrollTop = to;
  }
  function paint() {
    place();
    document.querySelectorAll('canvas.sms-board').forEach(cv => { root.Draw.scrub(cv, x => { if (x !== null && stop) stop(); hov = x; drawBoard(cv); }); drawBoard(cv); });
    document.querySelectorAll('.sms details[open] canvas.sms-trend').forEach(draw);
  }

  // ---- 操作 ----
  const redraw = () => A.render();
  const ACT = {
    smsTab(i) { ui.tab = i; ui.go = !!i; ui.point = null; ui.pad = null; redraw(); },
    smsPeriod(i) { ui.period = i; ui.go = true; ui.point = null; redraw(); },
    smsStep(i) { ui.step = i; ui.all = false; redraw(); },
    smsSort(i) { ui.sort = i; redraw(); },
    smsTrend(i) { ui.trend = i; ui.point = null; redraw(); },
    // 画面の下のひと言の行き先。「最新」へは、いちばん新しい 1 本を出す。上から見せる
    smsGoto(i) { if (i === 1) delete ui.sel[A.S.now.ev]; ACT.smsTab(i); document.querySelector('#view').scrollTop = 0; scrollTo(0, 0); },
    smsSolve(i) { if (!solo) return; const s = solo.list[solo.j + i]; if (!s) return; ui.sel[A.S.now.ev] = s.rec.k; turn(); },
    // 分析の画面をはさまずに「止まった場面」の一覧を開く。「戻る」はここへ
    smsStops() { if (solo) root.Smart.open(solo.list[solo.j].x, { i: null, direct: true }); },
    smsMore() { ui.all = !ui.all; redraw(); }
  };

  root.SmartStats = {
    init(a) {
      A = a; Object.assign(a.ACT, ACT);
      // 開き方を覚える。開いたら、中の絵とグラフを描く (閉じている間は大きさがないので描けない)
      document.addEventListener('toggle', e => {
        const d = e.target; if (!d.matches('.sms details') || d.closest('.sms-now')) return;   // 「最新」の折りたたみは smartcoach.js
        ui.open[d.dataset.k] = d.open; if (d.open) { A.paintIcons(); paint(); }
      }, true);
      document.addEventListener('click', e => {
        const s = e.target.closest('.sms details > summary'); if (!s || s.parentNode.open || calm.matches || s.closest('.sms-now')) return;
        const d = s.parentNode; d.classList.add('sm-anim'); setTimeout(() => d.classList.remove('sm-anim'), 250);
      }, true);
      // 折れ線を押す・なぞると、その所の値を出す。ほかの所を押すと戻る
      const rub = e => {
        const cv = e.target.closest && e.target.closest('canvas.sms-trend');
        if (!cv) { if (e.type === 'pointerdown' && ui.point) { ui.point = null; paint(); } return; }
        if (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons) return;
        ui.point = { k: +cv.dataset.k, x: e.clientX - cv.getBoundingClientRect().left }; draw(cv);
      };
      for (const k of ['pointerdown', 'pointermove']) document.addEventListener(k, rub);
    },
    view, paint,
    // 試験で使う
    math: { collect: () => collect(), gains, spread, before, boardOf, means, shapes, ranked, bins, goalPlan, ui, board: () => board }
  };
})(window);
