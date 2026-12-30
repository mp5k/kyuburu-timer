// 分析の画面の 4 枚のカード: 段階ごとのタイム、F2L で手が止まった所、手の速さと持ち替え、手数と縮められる所。
// 材料 (look の結果と段階の行) は smartcoach.js が渡す。ここは見た目と、このカードだけで使う数え方を持つ。
// c は { A, v: いま出している 1 本の材料, rows: 段階の行, open: 開いている行, detail: 行の中身, pair: F2L のカードで選んでいるペア,
//        withWord: 前と一緒にそろったペアの言葉, few: 「いつも」を出すのに要る本数 }
(root => {
  'use strict';
  const W = {
    ja: {
      steps: '段階ごとのタイム', tap: '行を押すと手順が出ます', least: n => n ? `最短 ${n} 手` : '最短と比べる', usual: 'いつも', think: '考えた', turn: '回した', count: '手数', regrip: '持ち替え', total: '合計', unit: '秒',
      cross: 'クロス', pair: n => `${n} ペア目`, skip: 'スキップ', best: '★最速',
      f2l: 'F2L で手が止まった所', sum: s => `合計 ${s} 秒`, top: '・いちばん長く止まった', stopped: '秒 停止', done: s => `${s} 秒で完成`, vs: s => `（いつも ${s}）`, again: 'この場面を解き直す', choose: 'ペアを選ぶ', cube: n => `${n} ペア目の、手が止まった瞬間のキューブ`, first: 'ペアを探した',
      kind: { none: ['止まらず入った', '止まらず'], mid: ['組む途中で迷った', '途中で迷った'], seek: ['次のペアを探した', 'ペアを探した'], quick: ['すぐ見つけた', 'すぐ見つけた'] },
      speed: '手の速さと持ち替え', speedOnly: '手の速さ', tps: '手/秒', longest: at => `秒 いちばん長い停止${at ? `（${at}）` : ''}`, times: '回', paused: '持ち替えの前後で止まった',
      moves: '手数', hand: '手', each: '1 本 = 1 手', save: s => `約 ${s} 秒縮められる`, over: '標準の手順より多い分', guess: '秒は手数の差からの見積もりです', practice: n => `${n} を練習する`
    },
    en: {
      steps: 'Time by step', tap: 'Tap a row for moves', least: n => n ? `Best: ${n}` : 'vs shortest', usual: 'Usual', think: 'Think', turn: 'Turn', count: 'Moves', regrip: 'Rotations', total: 'Total', unit: 's',
      cross: 'Cross', pair: n => `Pair ${n}`, skip: 'skipped', best: '★best',
      f2l: 'Where you stopped in F2L', sum: s => `${s} s in all`, top: ' · longest stop', stopped: 's stopped', done: s => `Done in ${s} s`, vs: s => ` (usual ${s})`, again: 'Retry this moment', choose: 'Pick a pair', cube: n => `The cube when you stopped on pair ${n}`, first: 'Searched for a pair',
      kind: { none: ['Went in without stopping', 'No stops'], mid: ['Got stuck mid-pair', 'Mid-pair'], seek: ['Searched for the next pair', 'Searched'], quick: ['Found it quickly', 'Quick find'] },
      speed: 'Turn speed and rotations', speedOnly: 'Turn speed', tps: 'moves/s', longest: at => `s longest stop${at ? ` (${at})` : ''}`, times: '', paused: 'Stopped around rotations',
      moves: 'Moves', hand: 'moves', each: '1 tick = 1 move', save: s => `about ${s} s to gain`, over: 'Beyond the standard algorithm', guess: 'Seconds are estimated from the extra moves', practice: n => `Practice ${n}`
    }
  };
  const sec1 = v => (v / 1000).toFixed(1);
  const sum = l => l.reduce((s, x) => s + x, 0);
  const STEPOF = [0, 1, 1, 1, 1, 2, 3];
  const pct = v => Math.max(0, Math.min(100, 100 * v)).toFixed(2);
  // 部分ごとの [始まり, 終わり] の時刻
  const bounds = parts => { let a = 0; return parts.map(p => [a, a += p[0] + p[1]]); };
  // 0.6 秒を超えた手と手の間 (最初の手の前を含む)。i は、間の次の手の番号
  const stopsOf = rec => rec.t.map((t, i) => ({ i, a: i ? rec.t[i - 1] : 0, b: t })).filter(s => s.b - s.a > root.Smart.core.PAUSE);

  // ---- 目盛り ----
  // 1 本ずつの要素にせず、色と濃さと太さごとに 1 つの path にまとめる
  function pen() {
    const m = new Map();
    return {
      add(color, o, x, y, h, w = 2) { const k = `${color}|${o}|${w}`; m.set(k, `${m.get(k) || ''}M${+x.toFixed(1)} ${+(y + 1).toFixed(1)}v${+Math.max(0, h - 2).toFixed(1)}`); },
      out: () => [...m].map(([k, d]) => { const [c, o, w] = k.split('|'); return `<path d="${d}" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}"/>`; }).join('')
    };
  }
  // 横は幅に合わせて伸ばし、縦と線の太さは px のまま
  const svg = (w, h, body, top = 0) => `<svg class="cd-g" viewBox="0 ${top} ${w} ${h}" preserveAspectRatio="none" height="${h}" aria-hidden="true">${body}</svg>`;
  const TICKS = 84, WIDE = TICKS * 4;
  const tris = at => `<div class="cd-tri" aria-hidden="true">${at.map(x => `<i style="left:${pct(x)}%"></i>`).join('')}</div>`;
  const cap = (l, r = '') => `<div class="cd-l"><span>${l}</span>${r ? `<span>${r}</span>` : ''}</div>`;
  const big = (n, unit, em = '') => `<div class="cd-b">${n}<small>${unit}</small>${em}</div>`;
  const card = (cls, label, body, more = '') => `<div class="card cd ${cls}" role="group" aria-label="${label}"${more}>${body}</div>`;

  // ---- 段階ごとのタイム ----
  // 考えた = 手が 0.6 秒より長く止まっていた時間、回した = 残り。2 つを足すと合計になる
  function stepsTable(c) {
    const { A, v, rows } = c, w = W[A.lang()], { rec, a } = v, tot = rec.t[rec.t.length - 1], stops = stopsOf(rec), cs = t => Math.floor(t / 10) / 100;
    const got = (total, stop, count) => ({ total: A.fmtT(total / 1000), think: A.fmtT(cs(stop)), turn: A.fmtT(Math.max(0, Math.round((cs(total) - cs(stop)) * 100) / 100)), count });
    const cells = g => `<span>${g.think}</span><span>${g.turn}</span><span class="now">${g.total}</span><span>${g.count}</span>`;
    const said = (name, g) => `${name}, ${w.think} ${g.think}, ${w.turn} ${g.turn}, ${w.total} ${g.total}, ${w.count} ${g.count}`;
    const html = rows.map(r => {
      const { s } = r, sub = r.pair !== undefined, name = sub ? w.pair(r.pair + 1) : r.name, cls = `cd-tr${sub ? ' p' : ''}`, style = `--c:${A.COLORS[r.k]}`;
      // そろった扱いの所と飛ばした段階は、0 秒でなく言葉で出す
      const word = r.word || (r.skip && r.k === 1 ? c.withWord('withCross') : ''), skipped = r.skip && !word, none = word || (skipped && !s.total ? w.skip : '');
      const least = r.key === 0 && !none && v.cross ? w.least(v.cross.r && v.cross.r.cross ? v.cross.r.cross.length : 0) : '';
      const nm = `<span class="cd-nm"><span>${name}${r.word ? '' : '<i class="cd-v"></i>'}</span>${least ? `<small>${least}</small>` : ''}${r.star ? `<small class="sm-mark">${w.best}</small>` : ''}${skipped && s.total ? `<small>${w.skip}</small>` : ''}</span>`;
      const g = got(s.total, sum(stops.filter(x => x.i >= r.from && x.i < r.to).map(x => x.b - x.a)), s.count); if (!r.done) g.total = '—';
      const line = `${nm}${none ? `<span class="cd-word">${none}</span>` : cells(g)}`;
      if (r.word) return `<div class="${cls}" style="${style}">${line}</div>`;
      return `<button class="${cls}" data-a="smRoad" data-i="${r.key}" aria-expanded="${c.open === r.key}" aria-label="${none ? `${name} ${none}` : said(skipped ? `${name} ${w.skip}` : name, g) + (least ? `, ${least}` : '')}" style="${style}">${line}</button>${c.open === r.key ? c.detail(r) : ''}`;
    }).join('');
    // 合計は、段階に入らない手も含めた全体の数
    const all = got(tot, sum(stops.map(x => x.b - x.a)), a.moves.length);
    return `<div class="cd-tbl${tot >= 60000 ? ' long' : ''}"><div class="cd-tr cd-th" aria-hidden="true">${['', w.think, w.turn, w.total, w.count].map(t => `<span>${t}</span>`).join('')}</div>${html}<div class="cd-tr ttl" role="group" aria-label="${said(w.total, all)}"><span class="cd-nm">${w.total}</span>${cells(all)}</div></div>`;
  }
  function steps(c) {
    const w = W[c.A.lang()], tot = c.v.rec.t[c.v.rec.t.length - 1];
    return card('cd-steps', `${w.steps}, ${w.total} ${c.A.fmtT(tot / 1000)} ${w.unit}`, `${cap(w.steps, w.tap)}<div data-slot="steps">${stepsTable(c)}</div>`);
  }

  // ---- F2L で手が止まった所 ----
  // ペアごとの、止まった時間と言葉と、絵にする停止。止まった所が 1 つもない、F2L が読めない記録は null
  // QUICK: 探した時間がいつもの (ペアごとの考えた時間の平均の) この割合までなら「すぐ見つけた」。いつもがなければ LIMIT ミリ秒未満
  const QUICK = .6, LIMIT = 1000, TONE = { none: 'var(--green)', mid: 'var(--cyan)', seek: 'var(--orange)', quick: 'var(--green)' };
  function pairsOf(v) {
    const { rec, a, m, base } = v, S = root.SmartStops, look = !rec.x && S && S.math.look(rec, a, m.list); if (!look) return null;
    const usual = base && sum([1, 2, 3, 4].map(k => base[k][0])) / 4;
    const list = m.list.map((p, n) => {
      const mine = look.stops.filter(s => s.n === n), of = find => sum(mine.filter(s => s.find === find).map(s => s.gap)), seek = of(true), mid = of(false);
      const kind = !mine.length ? 'none' : mid > seek ? 'mid' : (base ? seek <= usual * QUICK : seek < LIMIT) ? 'quick' : 'seek';
      // 絵は、言葉どおりの場面のいちばん長い停止。止まらなかったペアは、そのペアを始めた瞬間
      const stop = mine.filter(s => s.find === (kind !== 'mid')).sort((x, y) => y.gap - x.gap)[0] || null;
      const pic = stop || { i: p.from, n, at: p.from ? rec.t[p.from - 1] : 0, gap: 0, find: true };
      return { n, kind, stop, pic, with: p.with, stopped: seek + mid, total: p.total, usual: base ? base[n + 1][0] + base[n + 1][1] : null };
    });
    return { list, look, all: sum(look.stops.map(s => s.gap)), top: list.reduce((b, p) => p.stopped > list[b].stopped ? p.n : b, 0) };
  }
  // 上は選んだペア (c.pair。選んでいなければ、いちばん長く止まったペア)、下は 1〜4 ペア目。
  // 上の字はどのペアの分も重ねて置いて見えなくしておく: 押して替えても高さが変わらず、下のボタンが動かない
  function f2lBody(c) {
    const { A, v } = c, w = W[A.lang()], d = pairsOf(v); if (!d) return '';
    const on = d.list[c.pair] && !d.list[c.pair].with ? c.pair : d.top, p = d.list[on], scenes = root.SmartStops.math.scenesOf(d.look);
    const word = q => q.n === 0 && q.kind === 'seek' ? w.first : w.kind[q.kind][0];
    const text = q => q.with ? '' : `<div${q.n === on ? '' : ' aria-hidden="true"'}><small><span>${w.pair(q.n + 1)}</span>${q.n === d.top ? `<span>${w.top}</span>` : ''}</small><p style="color:${TONE[q.kind]}">${word(q)}</p><b>${sec1(q.stopped)}<em>${w.stopped}</em></b><small class="f-t">${w.done(sec1(q.total))}${q.usual === null ? '' : `<span>${w.vs(sec1(q.usual))}</span>`}</small></div>`;
    const j = p.stop ? scenes.findIndex(s => s.i === p.stop.i) : -1;
    // 開ける場面がないペアでは行を出さない (場所だけ残して、下を動かさない)
    const go = p.stop ? `<button class="sy-go" data-a="smScene" data-i="${j}" data-s="${p.stop.i}"><span>${w.again}</span><u aria-hidden="true">›</u></button>` : '<div class="sy-go sy-none" aria-hidden="true"><span>&nbsp;</span></div>';
    const tabs = d.list.map(q => q.with ? `<div class="f-w"><small>${w.pair(q.n + 1)}</small><span>${c.withWord(q.with)}</span></div>`
      : `<button data-a="smPick" data-i="${q.n}" aria-pressed="${q.n === on}"><small>${w.pair(q.n + 1)}</small><canvas class="sy-cube" data-p="${q.n}" aria-hidden="true"></canvas><span style="color:${TONE[q.kind]}">${q.n === 0 && q.kind === 'seek' ? w.kind.seek[1] : w.kind[q.kind][1]}</span><b>${sec1(q.stopped)}<em>${w.unit}</em></b></button>`).join('');
    return `<div class="f-top"><canvas class="sy-cube" data-p="${on}" role="img" aria-label="${w.cube(on + 1)}"></canvas><div class="f-say">${d.list.map(text).join('')}</div></div>${go}<div class="f-pairs" role="group" aria-label="${w.choose}">${tabs}</div>`;
  }
  function f2l(c) {
    const w = W[c.A.lang()], d = pairsOf(c.v); if (!d) return '';
    return card('cd-f2l', `${w.f2l}, ${w.sum(sec1(d.all))}`, `${cap(w.f2l, w.sum(sec1(d.all)))}<div data-slot="f2l">${f2lBody(c)}</div>`);
  }
  // カードのキューブを描く。同じ見た目なら描き直さない (再生のたびに呼ばれる)
  function paintCube(cv, v, A) {
    const sig = `${v.key}|${cv.dataset.p}|${A.stickers()}|${cv.clientWidth}|${devicePixelRatio}`; if (!cv.clientWidth || cv.sig === sig) return;
    const d = pairsOf(v); if (!d) return; cv.sig = sig;
    root.SmartStops.thumb(cv, v.rec, v.a, v.m.list, d.list[+cv.dataset.p].pic);
  }

  // ---- 手の速さと持ち替え ----
  // 1 秒の窓で数えた手数を、時間の順の目盛りにする
  const AXIS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
  function speed(c) {
    const { A, v } = c, { rec, a, m, parts, usualTps } = v, w = W[A.lang()], end = rec.t[rec.t.length - 1]; if (!end || !a.moves.length) return '';
    const tps = a.moves.length / end * 1000, at = a.moves.map(mv => rec.t[mv.to]), B = bounds(parts), step = end / TICKS, half = Math.max(500, step / 2);
    const list = Array.from({ length: TICKS }, (_, k) => {
      const t = (k + .5) * step, lo = Math.max(0, t - half), hi = Math.min(end, t + half), i = B.findIndex(q => t < q[1]);
      return { i, n: at.filter(q => q >= lo && (q < hi || hi === end && q === end)).length / (hi - lo) * 1000 };
    });
    const top = Math.max(...list.map(p => p.n), tps), H = 84, FULL = 72, y = n => H - FULL * n / top, ink = pen();
    list.forEach(({ i, n }, k) => {
      const x = k * 4 + 1, color = i < 0 ? 'var(--muted)' : A.COLORS[STEPOF[i]];
      if (n < .5) ink.add('var(--muted)', .6, x, H - 2, 2); else ink.add(color, n < 2 ? .5 : 1, x, y(n), H - y(n));
    });
    let body = `${ink.out()}<path d="M0 ${y(tps).toFixed(1)}H${WIDE}" stroke="var(--fg)" stroke-opacity=".6" stroke-width="1" stroke-dasharray="1.5 3"/>`, gap = '';
    // いちばん長く止まった所 (0.6 秒を超えたときだけ)
    const long = stopsOf(rec).reduce((best, s) => !best || s.b - s.a > best.b - best.a ? s : best, null);
    if (long) {
      const x0 = long.a / end * WIDE, x1 = long.b / end * WIDE, k = B.findIndex(q => long.a < q[1]);
      body += `<path d="M${x0.toFixed(1)} 6V2H${x1.toFixed(1)}V6" stroke="var(--orange)" stroke-width="1"/>`;
      // 右寄りで字が入らないときは、左の空きが先に縮んで、右の端でそろう
      gap = `<div class="cd-gap"><i style="flex-basis:${pct(long.a / end)}%"></i><span><b>${sec1(long.b - long.a)}</b> ${w.longest(k < 0 ? '' : k === 0 ? w.cross : k <= 4 ? w.pair(k) : k === 5 ? 'OLL' : 'PLL')}</span></div>`;
    }
    const tick = AXIS.find(s => end / 1000 / s <= 6) || AXIS[AXIS.length - 1], labels = [];
    for (let s = 0; s * 1000 <= end; s += tick) if (s * 1000 / end < .96) labels.push(`<span style="left:${pct(s * 1000 / end)}%">${s}</span>`);
    const grips = Array.isArray(rec.r) ? rec.r : null, regrip = grips && root.Smart.core.regripStats(rec, a);
    // いつもの持ち替えの回数は、同じ種目のほかの記録が FEW 本以上のときだけ
    const ev = rec.k.split('|')[0], others = grips ? root.Smart.core.readMoves().filter(r => r.k !== rec.k && r.k.split('|')[0] === ev && Array.isArray(r.r)) : [];
    const usual = others.length >= c.few ? sum(others.map(r => r.r.length)) / others.length : null;
    const rows = grips ? `<div class="cd-row"><i class="tri"></i><span>${w.regrip}${usual === null ? '' : `<small>${w.usual} ${usual.toFixed(1)} ${w.times}</small>`}</span><b>${grips.length}<small>${w.times}</small></b></div><div class="cd-row"><i class="bar"></i><span>${w.paused}</span><b>${sec1(regrip.paused)}<small>${w.unit}</small></b></div>` : '';
    const title = grips ? w.speed : w.speedOnly;
    return card('cd-speed', `${title}, ${tps.toFixed(2)} ${w.tps}${usualTps === null ? '' : `, ${w.usual} ${usualTps.toFixed(2)}`}`, `${cap(title)}${big(tps.toFixed(2), w.tps, usualTps === null ? '' : `<em>${w.usual} ${usualTps.toFixed(2)}</em>`)}${gap}${svg(WIDE, H, body)}${grips ? tris(grips.map(r => r[0] / end)) : ''}<div class="cd-ax" aria-hidden="true">${labels.join('')}</div>${rows}`);
  }

  // ---- 手数と縮められる所 ----
  // 1 本 = 1 手。標準の手順より多い分がオレンジ。標準が分からない段階は、手数だけ
  function movesBody(c) {
    const { A, v } = c, { rec, a, m, skip, saving, cross, lens } = v, w = W[A.lang()], done = k => a.steps[k] && a.steps[k].done;
    const rows = [];
    if (done(0)) rows.push({ name: w.cross, k: 0, n: a.steps[0].count, std: !rec.x && cross && cross.r && cross.r.cross ? cross.r.cross.length : null });
    m.list.forEach((p, n) => rows.push({ name: w.pair(n + 1), k: 1, n: p.count, std: lens[n], word: p.with ? c.withWord(p.with) : '' }));
    [2, 3].forEach(k => { if (done(k)) rows.push({ name: k === 2 ? 'OLL' : 'PLL', k, n: a.steps[k].count, std: lens[k + 2], word: skip[k] && !a.steps[k].count ? w.skip : '' }); });
    // 1 行に入らない多い手数は、間隔を詰める
    const units = Math.max(28, ...rows.map(r => Math.max(r.n, r.std || 0))); let over = false;
    const html = rows.map(r => {
      const color = A.COLORS[r.k], std = r.word ? null : r.std, ink = pen(), thick = units > 60 ? 1 : 2;
      for (let k = 0; k < Math.max(r.n, std || 0); k++) {
        if (k >= r.n) ink.add('var(--muted)', .6, k + .5, 11, 2, thick);
        else if (std !== null && k >= std) { over = true; ink.add('var(--orange)', 1, k + .5, 0, 13, thick); } else ink.add(color, .9, k + .5, 0, 13, thick);
      }
      const value = r.word ? '–' : std !== null && r.n > std ? `<em>${r.n}</em> → ${std}` : `<em>${r.n}</em>`;
      return `<div class="cd-mv" style="--c:${color}"><span>${r.name}</span>${r.word ? `<span class="cd-word">${r.word}</span>` : svg(units, 13, ink.out())}<b>${value}</b></div>`;
    }).join('');
    // 縮められる所: 手順が長かった所を、大きい順に 3 つ。押すと、その形の練習
    const tips = (saving || []).filter(t => t.kind === 'alg').sort((x, y) => y.ms - x.ms).slice(0, 3), gain = sum(tips.map(t => t.ms));
    const room = tips.map(t => `<button class="cd-row" data-a="smAlg" data-i="${t.step * 100 + t.i}" aria-label="${A.esc(w.practice(t.name))}, ${sec1(t.ms)} ${w.unit}"><i class="bar" style="background:${A.COLORS[t.step]}"></i><span>${A.esc(t.name)}</span><b>${sec1(t.ms)}</b><u aria-hidden="true">›</u></button>`).join('');
    return `${cap(w.moves, w.each)}${big(a.moves.length, w.hand, tips.length ? `<em class="fast">${w.save(sec1(gain))}</em>` : '')}${html}${over ? `<div class="cd-lg"><span><i class="over"></i>${w.over}</span></div>` : ''}${room ? `<div class="cd-room">${room}</div><div class="cd-guess">${w.guess}</div>` : ''}`;
  }
  const moves = c => card('cd-moves', `${W[c.A.lang()].moves} ${c.v.a.moves.length}`, movesBody(c), ' data-slot="moves"');

  root.SmartCards = { steps, stepsTable, f2l, f2lBody, paintCube, speed, moves, movesBody };
})(window);
