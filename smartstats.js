// グラフの画面の「解き方」: ためた 1 本ごとの要約 (kyuburu-cases) からの分析。
// 弱点、段階ごとの平均と推移、目標まで、遅い形、インスペクションとタイム。比べる相手は自分の記録だけ。
(root => {
  'use strict';
  const PERIODS = [30, 100, Infinity], POINTS = 120;
  const LEAST = 10, FEW = 5, TREND = 5, SHAPE = 3, RATE = 5, TOP = 5, SMALL = 50;   // 本数の境目と、言うほどもない差 (ミリ秒)
  const BINS = [5000, 8000, 12000, 15000];   // インスペクションの組の上の端。これより長いもの (+2) は入れない
  const GROW = 420, STOPS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const W = {
    ja: { tabs: ['タイム', '解き方'], periods: ['直近 30 本', '100 本', '全部'], practice: '練習する', sec: v => `${v} 秒`, about: v => `約 ${v} 秒`,
      weak: 'いちばん縮めやすい所', weakNote: '調子のよいとき（速いほうから 25%）との、平均の差です', even: 'どの部分も、ばらつきは小さめです', moreWeak: n => `弱い所は、あと ${n} 本で出ます`,
      part: ['クロスの時間', 'F2L を探す時間', 'F2L を回す時間', 'OLL を考える時間', 'OLL を回す時間', 'PLL を考える時間', 'PLL を回す時間'],
      stage: '段階', think: '考えた', turn: '回した', mean: '平均', count: '手数', stageNote: '行を押すと、推移が出ます',
      moreTrend: n => `推移は、あと ${n} 本で出ます`, trendNote: n => `${n} 本ごとの平均です。押すと、その所の値が出ます`, latest: '最新', until: d => `${d} まで`, chart: s => `${s} の推移`,
      goal: '目標まで', unset: '未設定', done: '達成', left: v => `あと ${v} 秒`, cut: v => `あと ${v} 秒`, doneT: (g, m) => `目標の「${g}」、平均 ${m} で達成しています！`, now: (m, g) => `いまの平均 ${m} → 目標「${g}」`,
      short: v => `調子のよいときでも、あと ${v} 秒足りません。まずは、ここを縮められます。`, split: '縮めやすさの割合で分けた目安です', flat: '段階ごとの差が小さいため、割りふりは出せません。', edit: '目標を変える',
      shapes: '遅い形', sorts: ['時間', 'つまずき'], times: n => `${n} 回`, stumble: v => `つまずき ${v}`, shapeNote: '3 回以上出た形です。つまずきは、選んでいる手順より 3 手以上多かった割合（5 回以上の形）。行を押すと、練習を開きます。',
      moreShape: n => `同じ形が 3 回出ると並びます（早ければあと ${n} 本）`, all: n => `もっと見る（${n}）`, fold: 'たたむ',
      insp: 'インスペクションとタイム', bins: ['5 秒まで', '5〜8 秒', '8〜12 秒', '12〜15 秒'], solves: n => `${n} 本`, more: n => `あと ${n} 本`,
      moreInsp: n => `インスペクションを使った記録が、早ければあと ${n} 本で出ます（長さの組 2 つに、5 本ずつ必要です）`, best: b => `${b}のときが、いちばん速い傾向です`, bestHead: b => `${b}が速め`, inspNote: '15 秒を超えた記録は入れていません。' },
    en: { tabs: ['Times', 'Solving'], periods: ['Last 30', '100', 'All'], practice: 'Practice', sec: v => `${v} s`, about: v => `about ${v} s`,
      weak: 'Easiest place to gain', weakNote: 'Your average compared with your good solves (fastest 25%)', even: 'No part varies much', moreWeak: n => `${n} more solves to find your weak spot`,
      part: ['Cross', 'Finding F2L pairs', 'Turning F2L', 'Thinking before OLL', 'Turning OLL', 'Thinking before PLL', 'Turning PLL'],
      stage: 'Step', think: 'Think', turn: 'Turn', mean: 'Mean', count: 'Moves', stageNote: 'Tap a row to see the trend',
      moreTrend: n => `${n} more solves to see the trend`, trendNote: n => `Average of every ${n} solves. Tap the chart for values`, latest: 'Latest', until: d => `Up to ${d}`, chart: s => `${s} trend`,
      goal: 'To your goal', unset: 'not set', done: 'reached', left: v => `${v} s to go`, cut: v => `${v} s`, doneT: (g, m) => `${g} reached: your mean is ${m}!`, now: (m, g) => `Mean ${m} → goal ${g}`,
      short: v => `Even on a good day you would be ${v} s short. Start with these.`, split: 'A rough split by how much each part can give', flat: 'The parts vary too little to split the difference.', edit: 'Change goal',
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
  const ui = { tab: 0, period: 1, step: 0, sort: 0, all: false, open: {}, point: null, go: false };
  let shown = [], stop = null;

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
  const staged = new WeakMap(), gained = new WeakMap();
  function stagesOf(r) {
    let s = staged.get(r); if (s) return s;
    const pairs = r.d.slice(1, 5), one = (d, c) => r.d[d] && r.d[d][2] && r.c[c] !== -1 ? r.d[d] : undefined;
    staged.set(r, s = [r.d[0] && r.d[0][2] ? r.d[0] : undefined, pairs.every(Boolean) ? add(pairs) : undefined, one(5, 4), one(6, 5)]);
    return s;
  }
  // 部分ごとの時間: クロス、F2L の探した・回した、OLL の考えた・回した、PLL の考えた・回した
  const partsOf = s => [s[0] && s[0][0] + s[0][1], ...[1, 2, 3].flatMap(k => s[k] ? [s[k][0], s[k][1]] : [undefined, undefined])];
  const stepOf = i => Math.ceil(i / 2);
  // 部分ごとの縮められる時間: 平均 − 速いほうから 25% の位置。FEW 本に足りない部分は 0
  function gains(rows) {
    if (gained.has(rows)) return gained.get(rows);
    const parts = rows.map(o => partsOf(stagesOf(o.r)));
    const out = [0, 1, 2, 3, 4, 5, 6].map(i => { const l = parts.map(p => p[i]).filter(v => v !== undefined); return l.length < FEW ? 0 : Math.max(0, mean(l) - root.SmartCoach.quantile(Float64Array.from(l).sort(), 0.25)); });   // 先に型付き配列で並べると速い
    gained.set(rows, out); return out;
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

  function weakCard(rows) {
    if (rows.length < LEAST) return `<div class="card small muted">${t('moreWeak')(LEAST - rows.length)}</div>`;
    const top = gains(rows).map((x, i) => ({ i, x })).filter(v => v.x >= SMALL).sort((a, b) => b.x - a.x).slice(0, 3);
    if (!top.length) return `<div class="card small muted">${t('even')}</div>`;
    const color = i => A.COLORS[stepOf(i)], first = top[0];
    return `<div class="card sms-weak"><div class="row"><span class="label grow">${t('weak')}</span><button class="pill" data-a="smGo" data-i="${stepOf(first.i)}" style="--c:${color(first.i)}">${t('practice')}</button></div>
      <div class="sms-top"><b style="color:${color(first.i)}">${t('part')[first.i]}</b> ${t('about')(sec1(first.x))}</div>
      ${top.map((v, n) => `<div class="sms-rank" style="--c:${color(v.i)}"><span>${t('part')[v.i]}</span>${single(v.x, first.x, n * 0.03)}<b>${t('sec')(sec1(v.x))}</b></div>`).join('')}
      <div class="small muted sm-pn">${t('weakNote')}</div></div>`;
  }
  // 1 つの段階の、解いた順の考えた・回した
  const series = k => shown.slice().reverse().map(o => { const s = stagesOf(o.r)[k]; return s && { think: s[0], exec: s[1], at: o.x.at }; }).filter(Boolean);
  // 移動平均の本数: 5 本。200 本を超えたら、線がつぶれないように広げる
  const span = n => Math.max(TREND, Math.ceil(n / 40));
  function stageCard(rows) {
    const list = means(rows), whole = list.reduce((s, v) => s + (v ? v.total : 0), 0), names = A.STEPS(), more = rows.length >= LEAST;
    const head = `<div class="sm-grid sm-ph"><span>${t('stage')}</span><span class="sm-legend"><i class="t"></i>${t('think')}<i></i>${t('turn')}</span><span>${t('mean')}</span><span>${t('count')}</span></div>`;
    const body = list.map((v, k) => {
      const name = `<span class="sm-bn">${names[k]}</span>`;
      if (!v) return `<div class="sm-grid sm-stage" style="--c:${A.COLORS[k]}">${name}<span></span><b>—</b><span>—</span></div>`;
      const cells = `${name}${root.SmartCoach.bar(v, whole, t('think'), k * 0.03)}<b>${A.fmtT(v.total / 1000)}</b><span>${v.count.toFixed(1)}</span>`;
      if (!more) return `<div class="sm-grid sm-stage" style="--c:${A.COLORS[k]}">${cells}</div>`;
      const n = rows.filter(o => stagesOf(o.r)[k]).length, inner = n <= TREND ? line(t('moreTrend')(TREND + 1 - n))
        : `<canvas class="sms-trend" data-k="${k}" role="img" aria-label="${t('chart')(names[k])}"></canvas><div class="small sms-read" data-read="${k}" role="status"></div><div class="small muted">${t('trendNote')(span(n))}</div>`;
      return `<details class="sm-stage" data-k="t${k}" style="--c:${A.COLORS[k]}"${ui.open['t' + k] ? ' open' : ''}><summary class="sm-grid">${cells}</summary>${inner}</details>`;
    }).join('');
    return `<div class="card sm-stages">${head}${body}${more ? line(t('stageNote')) : ''}</div>`;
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
    return fold('goal', t('goal'), t('left')(p.need.toFixed(2)), `<div class="small muted">${t('now')(A.fmtT(p.avg), name)}</div>${p.short ? `<div class="sms-short">${t('short')(p.short.toFixed(2))}</div>` : ''}${body || line(t('flat'))}${body && !p.short ? line(t('split')) : ''}${edit}`);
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

  // タイムを見ている間の手すきに、一度数えて控える (2000 件で、最初に開くのを速くする)
  let warmed = null;
  function warm() {
    const list = root.SmartCoach.summaries(); if (warmed === list) return; warmed = list;
    setTimeout(() => {
      if (A.U.view !== 2) { warmed = null; return; }
      const rows = collect().slice(0, PERIODS[ui.period]); weakCard(rows); stageCard(rows);
      if (rows.length >= LEAST) { goalFold(rows); shapesFold(rows); inspFold(rows); }
    }, 200);
  }
  // グラフの画面の上の部分。使える記録がなければ null (画面は何も変えない)
  function view() {
    if (stop) stop();
    const all = collect(); if (!all.length) return null;
    const tabs = `<div class="seg sms-tabs">${t('tabs').map((x, i) => `<button class="${ui.tab === i ? 'on' : ''}" aria-pressed="${ui.tab === i}" data-a="smsTab" data-i="${i}">${x}</button>`).join('')}</div>`;
    if (!ui.tab) { warm(); return { tabs, chips: '', body: null }; }
    const rows = shown = all.slice(0, PERIODS[ui.period]), full = rows.length >= LEAST, go = ui.go && !calm.matches; ui.go = false;
    if (go) queueMicrotask(enter);
    return { tabs, chips: full ? chips('smsPeriod', t('periods'), ui.period) : '',
      body: `<div class="stack sms${go ? ' sms-go' : ''}">${weakCard(rows)}${stageCard(rows)}${full ? goalFold(rows) + shapesFold(rows) + inspFold(rows) : ''}</div>` };
  }
  // 切りかえた直後に棒が伸びる。何か操作されたら、すぐ最後の姿にする
  function enter() {
    const el = document.querySelector('.sms-go'); if (!el) return;
    const end = () => { stop = null; clearTimeout(timer); STOPS.forEach(k => removeEventListener(k, end, true)); el.classList.remove('sms-go'); };
    const timer = setTimeout(end, GROW);
    stop = end; STOPS.forEach(k => addEventListener(k, end, { capture: true, passive: true }));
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
  const paint = () => document.querySelectorAll('.sms details[open] canvas.sms-trend').forEach(draw);

  // ---- 操作 ----
  const redraw = () => A.render();
  const ACT = {
    smsTab(i) { ui.tab = i; ui.go = !!i; ui.point = null; redraw(); },
    smsPeriod(i) { ui.period = i; ui.go = true; ui.point = null; redraw(); },
    smsStep(i) { ui.step = i; ui.all = false; redraw(); },
    smsSort(i) { ui.sort = i; redraw(); },
    smsMore() { ui.all = !ui.all; redraw(); }
  };

  root.SmartStats = {
    init(a) {
      A = a; Object.assign(a.ACT, ACT);
      // 開き方を覚える。開いたら、中の絵とグラフを描く (閉じている間は大きさがないので描けない)
      document.addEventListener('toggle', e => {
        const d = e.target; if (!d.matches('.sms details')) return;
        ui.open[d.dataset.k] = d.open; if (d.open) { A.paintIcons(); paint(); }
      }, true);
      document.addEventListener('click', e => {
        const s = e.target.closest('.sms details > summary'); if (!s || s.parentNode.open || calm.matches) return;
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
    math: { collect: () => collect(), gains, means, shapes, ranked, bins, goalPlan, ui }
  };
})(window);
