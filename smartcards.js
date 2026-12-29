// 分析の画面の 4 枚のカード: 段階ごとのタイム、F2L で手が止まった時間、手の速さと持ち替え、手数と縮められる所。
// 材料 (look の結果と段階の行) は smartcoach.js が渡す。ここは見た目と、このカードだけで使う数え方を持つ。
// c は { A, v: いま出している 1 本の材料, rows: 段階の行, open: 開いている行, detail: 行の中身, act: 止まった場面の一覧を開く操作,
//        withWord: 前と一緒にそろったペアの言葉, few: 「いつも」を出すのに要る本数 }
(root => {
  'use strict';
  const W = {
    ja: {
      steps: '段階ごとのタイム', per: v => `1 本 = ${v} 秒`, now: '今回', usual: 'いつも', diff: '差', stop: '止まった', count: '手数', grip: '持ち替え', regrip: '持ち替え', total: '合計', unit: '秒',
      cross: 'クロス', pair: n => `${n} ペア目`, skip: 'スキップ', best: '★最速',
      f2l: 'F2L で手が止まった時間', of: (t, p) => `${t} 秒のうち ${p}%`, seek: '探した', mid: '組む途中', none: '止まらず', turning: '回していた', length: 'いつもの長さ', retry: '止まった場面を解き直す',
      speed: '手の速さと持ち替え', speedOnly: '手の速さ', tps: '手/秒', longest: at => `秒 いちばん長い停止${at ? `（${at}）` : ''}`, times: '回', paused: '持ち替えの前後で止まった',
      moves: '手数', hand: '手', each: '1 本 = 1 手', save: s => `約 ${s} 秒縮められる`, over: '標準の手順より多い分', guess: '秒は手数の差からの見積もりです', practice: n => `${n} を練習する`
    },
    en: {
      steps: 'Time by step', per: v => `1 tick = ${v} s`, now: 'Now', usual: 'Usual', diff: 'Diff', stop: 'Stops', count: 'Moves', grip: 'Rot.', regrip: 'Rotations', total: 'Total', unit: 's',
      cross: 'Cross', pair: n => `Pair ${n}`, skip: 'skipped', best: '★best',
      f2l: 'Time stopped in F2L', of: (t, p) => `${p}% of ${t} s`, seek: 'Searching', mid: 'Mid-pair', none: 'no stops', turning: 'Turning', length: 'Usual length', retry: 'Retry the moments you stopped',
      speed: 'Turn speed and rotations', speedOnly: 'Turn speed', tps: 'moves/s', longest: at => `s longest stop${at ? ` (${at})` : ''}`, times: '', paused: 'Stopped around rotations',
      moves: 'Moves', hand: 'moves', each: '1 tick = 1 move', save: s => `about ${s} s to gain`, over: 'Beyond the standard algorithm', guess: 'Seconds are estimated from the extra moves', practice: n => `Practice ${n}`
    }
  };
  const sec1 = v => (v / 1000).toFixed(1), per = v => (v / 1000).toFixed(v < 1000 ? 2 : 1);
  // 100 秒以上の差は、列に収まるように小数を省く
  const signed = x => (Math.abs(x) < 50 ? '±' : x > 0 ? '+' : '−') + (Math.abs(x) >= 99950 ? Math.round(Math.abs(x) / 1000) : sec1(Math.abs(x)));
  const sum = l => l.reduce((s, x) => s + x, 0);
  const STEPOF = [0, 1, 1, 1, 1, 2, 3];
  const pct = v => Math.max(0, Math.min(100, 100 * v)).toFixed(2);
  // 部分ごとの [始まり, 終わり] の時刻
  const bounds = parts => { let a = 0; return parts.map(p => [a, a += p[0] + p[1]]); };
  // 0.6 秒を超えた手と手の間 (最初の手の前を含む)。i は、間の次の手の番号
  const stopsOf = rec => rec.t.map((t, i) => ({ i, a: i ? rec.t[i - 1] : 0, b: t })).filter(s => s.b - s.a > root.Smart.core.PAUSE);
  // 持ち替えの次の手の番号。傾きのない記録は null
  const gripsOf = rec => Array.isArray(rec.r) ? rec.r.map(([at]) => { const i = rec.t.findIndex(v => v > at); return i < 0 ? rec.t.length : i; }) : null;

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
  // 今回といつもを同じ物差しの目盛りで 2 段にする。止まっていた所は薄い
  function stepsChart(c, w) {
    const { rec, parts, base } = c.v, tot = rec.t[rec.t.length - 1], B = bounds(parts), U = base && bounds(base), utot = U ? U[6][1] : 0, step = Math.max(tot, utot) / TICKS, stops = stopsOf(rec);
    if (!step) return { html: '', step };
    const row = (l, end, h, o, faded, name) => {
      const p = pen(); let n = 0;
      for (let t = step / 2; t < end; t += step, n++) {
        const i = l.findIndex(q => t < q[1]);
        p.add(i < 0 ? 'var(--muted)' : c.A.COLORS[STEPOF[i]], faded && stops.some(s => t > s.a && t < s.b) ? +(o * .35).toFixed(2) : o, n * 4 + 1, 0, h);
      }
      return `<div class="cd-lb"><span>${name}</span><b style="left:clamp(3.5em, calc(${pct(n / TICKS)}% - 4em), calc(100% - 4em))">${sec1(end)}</b></div>${svg(WIDE, h, p.out())}`;
    };
    return { html: `${row(B, tot, 16, 1, true, w.now)}${U ? row(U, utot, 8, .5, false, w.usual) : ''}`, step };
  }
  function stepsTable(c) {
    const { A, v, rows } = c, w = W[A.lang()], { rec, a, base } = v, tot = rec.t[rec.t.length - 1], stops = stopsOf(rec), grips = gripsOf(rec);
    const utot = base ? sum(base.map(p => p[0] + p[1])) : 0, time = t => A.fmtT(t / 1000);
    // cells: [今回, いつも, 差, 止まった, 手数, 持ち替え]
    const cells = ({ now, us, d, stop, count, grip }) => [`<span class="now">${now}</span>`, ...(base ? [`<span>${us === null ? '–' : sec1(us)}</span>`, `<span class="${d === null || d.plain || Math.abs(d.x) < 300 ? '' : d.x > 0 ? 'slow' : 'fast'}">${d === null ? '–' : signed(d.x)}</span>`] : []), `<span>${stop ? sec1(stop) : '–'}</span>`, `<span>${count}</span>`, ...(grips ? [`<span>${grip || '–'}</span>`] : [])].join('');
    const said = (name, { now, us, d, stop, count, grip }) => [name, `${w.now} ${now.replace(/<[^>]*>/g, '')}`, us === null ? '' : `${w.usual} ${sec1(us)}`, d === null ? '' : `${w.diff} ${signed(d.x)}`, `${w.stop} ${sec1(stop)}`, `${w.count} ${count}`, grips ? `${w.grip} ${grip}` : ''].filter(Boolean).join(', ');
    const html = rows.map(r => {
      const { s } = r, sub = r.pair !== undefined, name = sub ? w.pair(r.pair + 1) : r.name, cls = `cd-tr${sub ? ' p' : ''}`, style = `--c:${A.COLORS[r.k]}`;
      // そろった扱いで時間のない所は、0 秒でなく言葉で出す
      const word = r.word || (r.skip && r.k === 1 ? c.withWord('withCross') : ''), skipped = r.skip && !word;
      const nm = `<span class="cd-nm">${name}${r.star ? `<small class="sm-mark">${w.best}</small>` : ''}${skipped && s.total ? `<small>${w.skip}</small>` : ''}</span>`;
      if (word) {
        const line = `${nm}<span class="cd-word">${word}</span>`;
        return r.word ? `<div class="${cls}" style="${style}">${line}</div>` : `<button class="${cls}" data-a="smRoad" data-i="${r.key}" aria-expanded="${c.open === r.key}" style="${style}">${line}</button>${c.open === r.key ? c.detail(r) : ''}`;
      }
      const us = r.us && !(r.skip && !r.us.think && !r.us.exec) ? r.us.think + r.us.exec : null;
      const got = {
        now: skipped && !s.total ? `<i>${w.skip}</i>` : r.done ? time(s.total) : '—', us,
        // 飛ばした段階の差には色を付けない (速かった所にも遅かった所にも数えない)
        d: us === null || !r.done ? null : { x: s.total - us, plain: skipped },
        stop: sum(stops.filter(x => x.i >= r.from && x.i < r.to).map(x => x.b - x.a)), count: s.count,
        grip: grips ? grips.filter(i => i >= r.from && (i < r.to || r.k === 3)).length : 0
      };
      const label = said(skipped ? `${name} ${w.skip}` : name, got);
      return `<button class="${cls}" data-a="smRoad" data-i="${r.key}" aria-expanded="${c.open === r.key}" aria-label="${label}" style="${style}">${nm}${cells(got)}</button>${c.open === r.key ? c.detail(r) : ''}`;
    }).join('');
    // 合計の手数・止まった・持ち替えは、段階に入らない手も含めた全体の数
    const all = { now: time(tot), us: base ? utot : null, d: base ? { x: tot - utot } : null, stop: sum(stops.map(x => x.b - x.a)), count: a.moves.length, grip: grips ? grips.length : 0 };
    const head = ['', w.now, ...(base ? [w.usual, w.diff] : []), w.stop, w.count, ...(grips ? [w.grip] : [])];
    return `<div class="cd-tbl${base ? '' : ' nb'}${grips ? '' : ' ng'}${Math.max(tot, utot) >= 60000 ? ' long' : ''}"><div class="cd-tr cd-th" aria-hidden="true">${head.map(t => `<span${t === w.grip ? ' class="g"' : ''}>${t}</span>`).join('')}</div>${html}<div class="cd-tr ttl" role="group" aria-label="${said(w.total, all)}"><span class="cd-nm">${w.total}</span>${cells(all)}</div></div>`;
  }
  function steps(c) {
    const w = W[c.A.lang()], chart = stepsChart(c, w), tot = c.v.rec.t[c.v.rec.t.length - 1];
    return card('cd-steps', `${w.steps}, ${w.total} ${c.A.fmtT(tot / 1000)} ${w.unit}`, `${cap(w.steps, chart.step ? w.per(per(chart.step)) : '')}${chart.html}<div data-slot="steps">${stepsTable(c)}</div>`);
  }

  // ---- F2L で手が止まった時間 ----
  // ペアごとに 1 本の時間の流れ。止まった所が 1 つもない、F2L が読めない記録では、何も出さない
  function f2l(c) {
    const { A, v } = c, { rec, a, m, base, found } = v, S = root.SmartStops, look = !rec.x && S && S.math.look(rec, a, m.list); if (!look) return '';
    const w = W[A.lang()], scenes = S.math.scenesOf(look), usual = n => base ? base[n + 1][0] + base[n + 1][1] : 0;
    const max = Math.max(...m.list.map((p, n) => Math.max(p.total, usual(n)))), step = max / TICKS, all = sum(look.stops.map(s => s.gap)), whole = m.st[1].total;
    const grips = Array.isArray(rec.r) ? rec.r : null;
    const rows = m.list.map((p, n) => {
      const form = found[n] >= 0 && found[n] !== null ? `<small>${A.esc(A.gname(root.DATA.cases[0][found[n]].n))}</small>` : '', head = q => `<div class="cd-ph"><span>${w.pair(n + 1)}${form}</span><span class="cd-q">${q}</span></div>`;
      if (p.with) return `<div class="cd-p">${head(`<span>${c.withWord(p.with)}</span>`)}</div>`;
      const from = p.from ? rec.t[p.from - 1] : 0, end = rec.t[p.to - 1], mine = look.stops.filter(s => s.n === n), ink = pen();
      for (let k = 0; k < TICKS; k++) {
        const t = from + (k + .5) * step, x = k * 4 + 1;
        if (t >= end) { ink.add('var(--muted)', .3, x, 14, 2); continue; }
        const z = mine.find(s => t >= s.at && t < s.at + s.gap);
        ink.add(z ? z.find ? 'var(--orange)' : 'var(--cyan)' : 'var(--green)', z ? 1 : .55, x, 0, 16);
      }
      const mark = base ? `<path d="M${+Math.min(WIDE - 1, usual(n) / max * WIDE).toFixed(1)} -3v22" stroke="var(--fg)" stroke-width="1.5"/>` : '';
      const of = find => sum(mine.filter(s => s.find === find).map(s => s.gap)), seek = of(true), mid = of(false);
      const note = [seek && `<span class="f">${w.seek} <b>${sec1(seek)}</b></span>`, mid && `<span class="b">${w.mid} <b>${sec1(mid)}</b></span>`].filter(Boolean).join('') || `<span>${w.none}</span>`;
      const body = `${head(note)}${svg(WIDE, 22, ink.out() + mark, -3)}${grips ? tris(grips.filter(r => r[0] >= from && r[0] < end).map(r => (r[0] - from) / max)) : ''}`;
      // このペアに場面があれば、押すとその場面へ (いちばん長いもの)
      const j = scenes.reduce((best, s, i) => s.n === n + 1 && (best < 0 || s.gap > scenes[best].gap) ? i : best, -1);
      return j < 0 ? `<div class="cd-p">${body}</div>` : `<button class="cd-p" data-a="smScene" data-i="${j}">${body}</button>`;
    }).join('');
    const share = w.of(sec1(whole), Math.round(all / whole * 100));
    const legend = `<div class="cd-lg"><span><i class="turn"></i>${w.turning}</span>${base ? `<span><i class="len"></i>${w.length}</span>` : ''}${grips ? `<span><i class="tri"></i>${w.regrip}</span>` : ''}</div>`;
    return card('cd-f2l', `${w.f2l} ${sec1(all)} ${w.unit}, ${share}`, `${cap(w.f2l, w.per(per(step)))}${big(sec1(all), w.unit, `<em>${share}</em>`)}${rows}${legend}<button class="cd-row cd-retry" data-a="${c.act}"><span>${w.retry}</span><u aria-hidden="true">›</u></button>`);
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

  root.SmartCards = { steps, stepsTable, f2l, speed, moves, movesBody };
})(window);
