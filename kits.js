// 3×3 のほかの練習: 2×2 (Ortega 法の OLL と PBL)、ピラミンクス (最後の 3 辺)、スクエア1 (形・上下・角・辺)。
// data.js の並びに続けて置くので、段階の番号は 4 = 2×2 の OLL、5 = 2×2 の PBL、6 = ピラミンクスの上の 3 辺、7〜10 = スクエア1 の形・上下・角・辺。
(root => {
  'use strict';
  const D = root.DATA;
  const inv = a => a.split(' ').reverse().map(t => t.endsWith('2') ? t : t.endsWith("'") ? t.slice(0, -1) : t + "'").join(' ');
  // [名前, 仲間, 解き方, 見分け方・持ち方]。作り方は解き方の逆
  const list = l => l.map(([n, g, a, h]) => ({ n, g, a, m: a, s: inv(a), h }));
  D.cases.push(
    list([
      ['Sune', 'k2One', "R U R' U R U2 R'", 'h2Sune'], ['Anti-Sune', 'k2One', "R U2 R' U' R U' R'", 'h2Anti'],
      ['T', 'k2Two', "R U R' U' R' F R F'", 'h2T'], ['U', 'k2Two', "F R U R' U' F'", 'h2U'], ['L', 'k2Two', "F R U' R' U' R U R' F'", 'h2L'],
      ['H', 'k2None', 'R2 U2 R U2 R2', 'h2H'], ['Pi', 'k2None', "F R U R' U' R U R' U' F'", 'h2Pi']
    ]),
    list([
      ['b2A0', 'k2Top', "R U R' F' R U R' U' R' F R2 U' R'", 'h2A0'], ['b2D0', 'k2Top', "F R U' R' U' R U R' F' R U R' U' R' F R F'", 'h2D0'],
      ['b2AA', 'k2Both', "R2 U' B2 U2 R2 U' R2", 'h2AA'], ['b2DD', 'k2Both', 'R2 F2 R2', 'h2DD'], ['b2AD', 'k2Both', "R U' R F2 R' U R'", 'h2AD']
    ]),
    list([
      ['pyFlip', 'kpFlip', "R' U L' U' L U' R U", 'hpFlip'],
      ['pyCw', 'kpCyc', "R U' R' U' R U' R'", 'hpCw'], ['pyCcw', 'kpCyc', "R U R' U R U R'", 'hpCcw'],
      ['pyCwF', 'kpCycF', "R' L' U' L U R", 'hpCwF'], ['pyCcwF', 'kpCycF', "L R U R' U' L'", 'hpCcwF']
    ])
  );
  // スクエア1。1 行に 仲間|上の層 / 下の層|手順。角と辺は CubeZone (Lars Vandenbergh)、形は Christian Eggermont の一覧をもとに、全部を計算で確かめた。
  // Ua は 3 本が反時計回り、Ub は時計回り、O+ O− は 4 本が時計回り・反時計回り (下の層は、下から見た向き)
  const back = a => a.split('/').reverse().map(t => { const m = /(-?\d+),(-?\d+)/.exec(t); return m ? `(${[-m[1], -m[2]].map(v => v === -6 ? 6 : v || 0)})` : ''; }).join('/');
  const sq = l => l.split('\n').map(x => { const [g, n, a] = x.split('|'); return { n, g, a, m: a, s: back(a) }; });
  D.cases.push(
    sq(`kqA|Kite / Kite|/
kqA|Barrel / Barrel|/(3,3)/(-1,1)
kqA|Left fist / Right fist|/(0,-3)/
kqA|Kite / Barrel|/(0,-3)/(0,-3)/
kqA|Left pawn / Right pawn|/(-1,4)/(0,-3)/
kqA|Mushroom / Mushroom|/(-2,0)/(3,3)/
kqA|Mushroom / Square|/(6,4)/(0,-3)/
kqA|Scallop / Kite|/(5,4)/(0,-3)/
kqA|Scallop / Scallop|/(1,2)/(3,3)/(-1,1)
kqA|Shield / Shield|/(0,-1)/(3,3)/
kqA|Shield / Square|/(5,6)/(0,-3)/
kqB|2-2-2 / Paired|/(0,2)/(0,-1)/(3,3)/
kqB|3-1-2 / Perpendicular|/(-4,0)/(5,6)/(0,-3)/
kqB|3-2-1 / Perpendicular|/(-4,1)/(5,6)/(0,-3)/
kqB|3-3 / Perpendicular|/(0,-2)/(5,-2)/(0,-3)/
kqB|4-1-1 / Paired|/(-4,0)/(5,-2)/(0,-3)/
kqB|4-1-1 / Perpendicular|/(-2,0)/(5,4)/(0,-3)/
kqB|4-4 / Star|/(-2,-2)/(-1,-2)/(3,3)/(-1,1)
kqB|6 / Paired|/(-4,0)/(-1,-2)/(3,3)/(-1,1)
kqB|6-2 / Star|/(-4,-2)/(5,-2)/(0,-3)/
kqB|8 / Star|/(2,4)/(1,2)/(3,3)/(-1,1)
kqB|Left 4-2 / Paired|/(-2,0)/(-1,-2)/(3,3)/(-1,1)
kqB|Left 4-2 / Parallel|/(-4,-3)/(5,4)/(0,-3)/
kqB|Left 5-1 / Paired|/(-2,3)/(5,4)/(0,-3)/
kqB|Left 5-1 / Perpendicular|/(-4,0)/(5,4)/(0,-3)/
kqB|Left pawn / Right fist|/(4,0)/(5,6)/(0,-3)/
kqB|Right 4-2 / Paired|/(0,2)/(1,2)/(3,3)/(-1,1)
kqB|Right 4-2 / Parallel|/(-2,-3)/(5,4)/(0,-3)/
kqB|Right 5-1 / Paired|/(-4,3)/(5,4)/(0,-3)/
kqB|Right 5-1 / Perpendicular|/(-2,6)/(5,4)/(0,-3)/
kqB|Right pawn / Left fist|/(0,1)/(5,6)/(0,-3)/
kqB|Scallop / Barrel|/(4,0)/(-1,0)/(3,3)/(-1,1)
kqB|Shield / Mushroom|/(6,-3)/(5,4)/(0,-3)/
kqC|3-1-2 / Paired|/(-4,4)/(-2,6)/(5,4)/(0,-3)/
kqC|3-1-2 / Parallel|/(-5,2)/(0,-2)/(5,-2)/(0,-3)/
kqC|3-2-1 / Paired|/(-1,6)/(-4,3)/(5,4)/(0,-3)/
kqC|3-2-1 / Parallel|/(5,-2)/(0,2)/(1,2)/(3,3)/(-1,1)
kqC|3-3 / Paired|/(-1,4)/(-4,3)/(5,4)/(0,-3)/
kqC|3-3 / Parallel|/(5,-4)/(0,2)/(1,2)/(3,3)/(-1,1)
kqC|4-1-1 / Parallel|/(-3,4)/(-2,6)/(5,4)/(0,-3)/
kqC|6 / Parallel|/(3,0)/(2,4)/(1,2)/(3,3)/(-1,1)
kqC|6 / Perpendicular|/(3,4)/(-4,3)/(5,4)/(0,-3)/
kqC|Left 4-2 / Perpendicular|/(3,-4)/(-4,3)/(5,4)/(0,-3)/
kqC|Left 5-1 / Parallel|/(-3,6)/(-2,6)/(5,4)/(0,-3)/
kqC|Left pawn / Barrel|/(3,0)/(-4,-3)/(5,4)/(0,-3)/
kqC|Left pawn / Kite|/(1,2)/(-2,0)/(-1,-2)/(3,3)/(-1,1)
kqC|Left pawn / Left fist|/(6,-4)/(0,-2)/(5,-2)/(0,-3)/
kqC|Left pawn / Left pawn|(1,1)/(0,1)/(-2,-2)/(1,2)/(3,3)/(-1,1)
kqC|Left pawn / Mushroom|/(1,4)/(-2,0)/(-1,-2)/(3,3)/(-1,1)
kqC|Left pawn / Square|/(1,0)/(-2,0)/(5,4)/(0,-3)/
kqC|Right 4-2 / Perpendicular|/(3,6)/(-4,3)/(5,4)/(0,-3)/
kqC|Right 5-1 / Parallel|/(5,0)/(0,2)/(1,2)/(3,3)/(-1,1)
kqC|Right pawn / Barrel|/(-1,2)/(-4,3)/(5,4)/(0,-3)/
kqC|Right pawn / Kite|/(5,4)/(0,2)/(1,2)/(3,3)/(-1,1)
kqC|Right pawn / Mushroom|/(5,6)/(0,2)/(1,2)/(3,3)/(-1,1)
kqC|Right pawn / Right fist|/(-4,6)/(0,-2)/(5,-2)/(0,-3)/
kqC|Right pawn / Right pawn|/(3,0)/(-2,-2)/(-1,-2)/(3,3)/(-1,1)
kqC|Right pawn / Shield|/(-1,0)/(-4,3)/(5,4)/(0,-3)/
kqC|Right pawn / Square|/(-3,2)/(-2,0)/(5,4)/(0,-3)/
kqC|Scallop / Left fist|/(3,0)/(-4,3)/(5,4)/(0,-3)/
kqC|Scallop / Left pawn|/(-5,-4)/(-2,3)/(5,4)/(0,-3)/
kqC|Scallop / Mushroom|/(0,2)/(-4,3)/(5,4)/(0,-3)/
kqC|Scallop / Right fist|/(3,-2)/(-4,3)/(5,4)/(0,-3)/
kqC|Scallop / Right pawn|/(5,4)/(-4,3)/(5,4)/(0,-3)/
kqC|Scallop / Shield|/(5,0)/(-4,-2)/(5,-2)/(0,-3)/
kqC|Scallop / Square|/(0,-2)/(-2,6)/(5,4)/(0,-3)/
kqC|Shield / Barrel|/(4,6)/(0,2)/(1,2)/(3,3)/(-1,1)
kqC|Shield / Kite|/(0,-2)/(-4,0)/(5,6)/(0,-3)/
kqC|Shield / Left fist|/(-5,6)/(0,-2)/(5,-2)/(0,-3)/
kqC|Shield / Left pawn|(-1,-5)/(1,0)/(3,-2)/(-1,-2)/(0,-3)/
kqC|Shield / Right fist|/(-5,-4)/(0,-2)/(5,-2)/(0,-3)/
kqD|2-2-2 / Parallel|/(-1,-2)/(-1,4)/(-4,3)/(5,4)/(0,-3)/
kqD|2-2-2 / Perpendicular|/(-1,-2)/(-4,4)/(-2,6)/(5,4)/(0,-3)/
kqD|5-3 / Star|/(4,0)/(-5,-4)/(-2,3)/(5,4)/(0,-3)/
kqD|7-1 / Star|/(-2,2)/(3,4)/(-4,3)/(5,4)/(0,-3)/
kqD|Barrel / Left fist|/(0,-4)/(-5,-4)/(-2,3)/(5,4)/(0,-3)/
kqD|Barrel / Square|/(-2,-2)/(0,3)/(-2,-2)/(1,2)/(3,3)/(-1,1)
kqD|Kite / Left fist|/(-2,0)/(-3,2)/(-2,0)/(5,4)/(0,-3)/
kqD|Left fist / Left fist|/(-2,-1)/(-4,6)/(0,-2)/(5,-2)/(0,-3)/
kqD|Left fist / Square|/(4,-3)/(5,4)/(0,2)/(1,2)/(3,3)/(-1,1)
kqD|Mushroom / Barrel|/(-2,0)/(0,2)/(-4,3)/(5,4)/(0,-3)/
kqD|Mushroom / Kite|/(4,-1)/(-4,6)/(0,-2)/(5,-2)/(0,-3)/
kqD|Mushroom / Left fist|/(-4,5)/(3,-2)/(-4,3)/(5,4)/(0,-3)/
kqD|Mushroom / Right fist|/(2,-3)/(3,0)/(-4,3)/(5,4)/(0,-3)/
kqD|Right fist / Barrel|(1,-1)/(2,-3)/(0,1)/(-2,0)/(1,-4)/(3,0)/(-1,1)
kqD|Right fist / Kite|(1,-4)/(2,0)/(0,1)/(-2,0)/(1,-4)/(3,0)/(-1,1)
kqD|Right fist / Right fist|(1,-1)/(2,0)/(-2,0)/(2,0)/(-1,0)/(-3,0)/
kqD|Right fist / Square|/(-4,3)/(1,2)/(-2,0)/(-1,-2)/(3,3)/(-1,1)
kqD|Kite / Square|/(3,1)/(-2,-1)/(-4,6)/(0,-2)/(5,-2)/(0,-3)/`),
    sq(`kqCo|Adj / Adj|(1,0)/(-1,0)
kqCo|Diag / Diag|(1,0)/(3,3)/(-1,0)
kqCo|1 / 1|(1,0)/(3,0)/(-1,0)
kqCo|Adj / Diag|(1,0)/(0,3)/(0,3)/(-1,0)
kqCo|Diag / Adj|(1,0)/(3,0)/(3,0)/(-1,0)
kqEo|1 / 1|(0,-1)/(-3,0)/(4,1)/(-4,-1)/(3,0)/(0,1)
kqEo|Adj / Adj|(1,0)/(-3,0)/(-1,-1)/(4,1)/(-1,0)
kqEo|Opp / Opp|(0,-1)/(1,1)/(-1,0)
kqEo|3 / 3|(1,0)/(-3,0)/(-3,0)/(1,1)/(3,0)/(3,0)/(-1,0)
kqEo|Opp / Adj|(0,-1)/(3,0)/(-3,0)/(1,-2)/(0,3)/(-1,0)
kqEo|4 / 4|(0,-1)/(1,1)/(3,3)/(-1,-1)/(0,1)`),
    sq(`kqOne|Adj / —|/(0,3)/(0,-3)/(0,3)/(-3,0)/(3,-3)/
kqOne|Diag / —|/(3,3)/(3,0)/(3,3)/(3,0)/(3,3)/
kqOne|— / Adj|/(-3,0)/(3,0)/(-3,0)/(0,3)/(3,-3)/
kqOne|— / Diag|/(3,3)/(0,3)/(3,3)/(0,3)/(3,3)/
kqBoth|Adj / Adj|/(-3,0)/(3,3)/(0,-3)/
kqBoth|Adj / Diag|/(0,3)/(0,-3)/(0,3)/(0,-3)/
kqBoth|Diag / Adj|/(-3,0)/(3,0)/(-3,0)/(3,0)/
kqBoth|Diag / Diag|/(-3,3)/(3,-3)/`),
    sq(`kqTop|Z / —|/(3,3)/(0,3)/(1,1)/(-1,-4)/(-3,-3)/
kqTop|H / —|/(3,-3)/(3,-3)/(0,1)/(-3,3)/(-3,3)/(-1,0)
kqTop|Ub / —|/(3,0)/(1,0)/(0,-3)/(-1,0)/(-3,0)/(1,0)/(0,3)/(-1,0)
kqTop|Ua / —|(1,0)/(0,-3)/(-1,0)/(3,0)/(1,0)/(0,3)/(-1,0)/(-3,0)/
kqBoth|Z / Z|(1,0)/(0,3)/(-1,-1)/(4,-2)/(-1,-1)/(-2,1)/(-1,0)
kqBoth|H / Z|/(3,3)/(0,-3)/(1,-5)/(4,-2)/(-2,1)/(3,3)/
kqBoth|Ub / Z|(1,0)/(0,3)/(-1,-1)/(1,-2)/(-3,0)/(3,0)/(-1,-1)/(-2,1)/(2,0)
kqBoth|Ua / Z|(1,0)/(0,3)/(-1,-1)/(1,-2)/(3,0)/(3,0)/(-1,-1)/(-2,1)/(-4,0)
kqBoth|H / H|(1,0)/(5,-1)/(3,3)/(1,1)/(3,-3)/(5,0)
kqBoth|Ub / H|(1,0)/(-1,5)/(3,1)/(-3,0)/(0,5)/(0,-5)/(3,0)/(-5,0)/(0,-3)/(5,0)
kqBoth|Ua / H|(1,0)/(0,3)/(5,0)/(-3,0)/(0,5)/(0,-5)/(3,0)/(-3,-1)/(1,-5)/(5,0)
kqBoth|Ua / Ub|(1,0)/(5,-1)/(-5,1)/(-3,0)/(0,3)/(-1,-1)/(1,-2)/(-4,0)
kqBoth|Ub / Ub|(1,0)/(5,-1)/(-3,0)/(1,1)/(-3,0)/(5,0)
kqBoth|Ua / Ua|(1,0)/(3,0)/(-1,-1)/(3,0)/(-5,1)/(5,0)
kqOdd|Adj / —|/(-3,0)/(0,3)/(0,-3)/(0,3)/(2,0)/(0,2)/(-2,0)/(4,0)/(0,-2)/(0,2)/(-1,4)/(0,-3)/(0,3)
kqOdd|Opp / —|/(3,3)/(-1,0)/(2,-4)/(4,-2)/(0,-2)/(-4,2)/(1,-5)/(3,0)/(3,3)/(3,0)
kqOdd|O+ / —|(1,0)/(2,2)/(0,-2)/(3,3)/(1,0)/(4,4)/(0,-2)/(2,2)/(0,-1)/(3,3)/
kqOdd|O− / —|/(-3,-3)/(0,1)/(-2,-2)/(0,2)/(-4,-4)/(-1,0)/(-3,-3)/(0,2)/(-2,-2)/(-1,0)
kqOdd|W / —|(0,-1)/(1,-2)/(-4,0)/(0,3)/(1,0)/(3,-2)/(-4,0)/(-4,0)/(-2,2)/(-1,0)/(0,-3)/(-3,0)
kqOdd2|Adj / Adj|(1,0)/(0,3)/(-1,-1)/(1,-2)/(-1,0)
kqOdd2|Opp / Adj|(1,0)/(0,-1)/(0,-3)/(5,0)/(-5,0)/(0,3)/(0,1)/(5,0)
kqOdd2|Opp / Opp|(1,0)/(5,-1)/(-5,1)/(5,0)`)
  );
  // 3×3 の F2L で、使い分けのできる形。先頭が標準: 入れたペアが右後ろに隠れ、左後ろのスロットが手前に出るので、次のペアを探しやすい。
  // alt は前に入れる手順 (もとの標準)。k は名前と使いどころの鍵 (app.js の PT)
  for (const [n, a] of [[39, "(R U' R') (U' R U' R') (d R' U' R)"], [41, "(R U' R') (d R' U2 R) (U R' U2 R)"]]) {
    const c = D.cases[0][n - 1]; c.alt = [{ a: c.a, m: c.m, k: 'front' }]; c.a = a; c.m = a.replace(/[()]/g, ''); c.k = 'back';
  }
  // 両方スロットの 37〜41 は、どれも R U' R' で始める形を標準にする (39 と 41 は上の手順がもうその形)。
  // id は選んだ手順の控え (S.algSel) に残る番号。並びを変えても、前に選んだものが別の手順にならないように付けておく。40 の 0 は前の標準 (R U R' で始まる 11 手) の欠番
  for (const [n, a, id] of [[37, "(R U' R') (U' R U R') (U2 R U' R')", '1'], [38, "(R U' R') (U R U2 R') (U R U' R')", '1'], [40, "(R U' R') (U2 R U R') y' (R' U' R)", '2']]) {
    const c = D.cases[0][n - 1]; c.alt = [{ a: c.a, m: c.m, ...(n === 40 ? { k: 'front', id: '1' } : { k: 'other', id: '0' }) }]; c.a = a; c.m = a.replace(/[()]/g, ''); c.k = 'same3'; c.id = id;
  }
  D.groups.push(['k2One', 'k2Two', 'k2None'], ['k2Top', 'k2Both'], ['kpFlip', 'kpCyc', 'kpCycF'], ['kqA', 'kqB', 'kqC', 'kqD'], ['kqCo', 'kqEo'], ['kqOne', 'kqBoth'], ['kqTop', 'kqBoth', 'kqOdd', 'kqOdd2']);
  D.kits = [
    { ev: '333', steps: [0, 1, 2, 3] },
    { ev: '222', steps: [4, 5], flow: ['f21', 'f22', 'f23'], setup: 'setupHint' },
    { ev: 'pyram', steps: [6], flow: ['fp1', 'fp2', 'fp3'], setup: 'setupPy' },
    { ev: 'sq1', steps: [7, 8, 9, 10], flow: ['fq1', 'fq2', 'fq3', 'fq4', 'fq5'], setup: 'setupSq' }
  ];
  Object.assign(D.ja, {
    slices: '切る % 回', stepSq1: '形', stepSq2: '上下', stepSq3: '角', stepSq4: '辺', setupSq: '作り方（黄色を上、赤を手前。そろった状態から）',
    fq1: '形を立方体に戻す（89 個）。切る回数の少ないものから覚えると、残りはそこへつながる', fq2: '角を自分の色の層へ、次に辺を自分の色の層へ入れる。逆の色のほうが多いときは、上下を持ちかえると同じ形になる',
    fq3: '上と下の角の位置を、同時にそろえる（8 個）', fq4: '辺の位置をそろえる。上だけの 4 個と、奇数の入れ替え（パリティ）から始めるとよい', fq5: '最後に真ん中の層だけがずれていたら /(6,0)/(6,0)/(6,0)',
    kqA: '切る回数 3 回まで', kqB: '切る回数 4 回', kqC: '切る回数 5 回', kqD: '切る回数 6 回から', kqCo: '角を自分の層へ', kqEo: '辺を自分の層へ', kqOne: '片方の層だけ', kqBoth: '上も下も', kqTop: '上の層だけ', kqOdd: '上の層だけ（パリティ）', kqOdd2: '上も下も 2 本ずつ',
    kitFlow: 'そろえ方の流れ', stepPy: '最後の 3 辺', setupPy: '作り方（黄色を下、緑を手前。そろった状態から）',
    f21: '白い面をそろえる。横の色は合っていなくてよい', f22: '白を下にして、上の面を黄色にする（OLL・7 個）', f23: '上の段と下の段を同時にそろえる（PBL・5 個）',
    fp1: '4 つの先端を回して、となりの色に合わせる', fp2: '黄色を下にして、下の段をそろえる', fp3: '上の段を回して中の色を合わせ、残った 3 辺をそろえる（5 個）',
    k2One: '黄色が 1 つ上を向く', k2Two: '黄色が 2 つ上を向く', k2None: '黄色が上に 1 つもない', k2Top: '上の段だけ', k2Both: '上も下も',
    h2Sune: '上を向いた黄色を左手前に置き、手前の面の右にも黄色があれば Sune', h2Anti: '上を向いた黄色を右奥に置き、手前の面の左にも黄色があれば Anti-Sune',
    h2T: '上を向いた 2 つを右に置く。残りの 2 つは手前と奥を向いている', h2U: '上を向いた 2 つを右に置く。残りの 2 つは、どちらも左を向いている', h2L: '上を向いた 2 つが対角。手前の面の左に黄色が来るように置く', h2H: '黄色が手前に 2 つ、奥に 2 つ', h2Pi: '黄色が 2 つ並んだ面を左に置く',
    b2A0: '上: となり', b2D0: '上: 対角', b2AA: 'となり・となり', b2DD: '対角・対角', b2AD: 'となり・対角', h2A0: '上の段で、横の 2 つが同じ色の面を左に置く。下の段はそろっている', h2D0: '上の段に、横の 2 つが同じ色の面がない。どの向きから始めてもよい', h2AA: '上も下も、横の 2 つが同じ色の面を手前に置く', h2DD: '上も下も、横の 2 つが同じ色の面がない', h2AD: '上の段で、横の 2 つが同じ色の面を手前に置く。下の段にはない（上下が逆のときは、ひっくり返して持つ）',
    kpFlip: '向きだけ違う', kpCyc: '3 辺の入れ替え', kpCycF: '入れ替え＋向き', pyFlip: '2 辺の反転', pyCw: '時計回り', pyCcw: '反時計回り', pyCwF: '時計回り＋反転', pyCcwF: '反時計回り＋反転',
    hpFlip: '裏返しの 2 辺が、どちらも手前の面に来るように持つ', hpCw: 'どの辺も、色が 1 枚も面と合わない。手前の左の辺が「左の面の色」ならこれ', hpCcw: 'どの辺も、色が 1 枚も面と合わない。手前の左の辺が「右の面の色」ならこれ', hpCwF: '1 枚も面と合わない辺が 1 つだけある。それを左手前に置いて、手前の右の辺が合っていればこれ', hpCcwF: '1 枚も面と合わない辺が 1 つだけある。それを右手前に置いて、手前の左の辺が合っていればこれ'
  });
  Object.assign(D.en, {
    slices: '% slices', stepSq1: 'Shape', stepSq2: 'Layers', stepSq3: 'Corners', stepSq4: 'Edges', setupSq: 'Setup (yellow top, red front, from solved)',
    fq1: 'Get back to a cube shape (89 cases). Start with the ones that need few slices; the rest lead into them', fq2: 'Bring the corners to the layer of their colour, then the edges. If most are on the wrong side, turn the puzzle over and it becomes one of these',
    fq3: 'Place the corners of both layers at once (8 cases)', fq4: 'Place the edges. Start with the 4 top-only cases and parity', fq5: 'If only the middle layer is off at the end: /(6,0)/(6,0)/(6,0)',
    kqA: 'Up to 3 slices', kqB: '4 slices', kqC: '5 slices', kqD: '6 slices or more', kqCo: 'Corners to their layer', kqEo: 'Edges to their layer', kqOne: 'One layer', kqBoth: 'Both layers', kqTop: 'Top layer only', kqOdd: 'Top layer only (parity)', kqOdd2: 'Two edges on each layer',
    kitFlow: 'How the solve goes', stepPy: 'Last 3 edges', setupPy: 'Setup (yellow bottom, green front, from solved)',
    f21: 'Solve the white face. The side colours do not have to match yet', f22: 'White on the bottom, make the top all yellow (OLL, 7 cases)', f23: 'Solve both layers at once (PBL, 5 cases)',
    fp1: 'Turn the 4 tips to match the colours next to them', fp2: 'Yellow on the bottom, solve the bottom layer', fp3: 'Turn the top to line up its centres, then solve the last 3 edges (5 cases)',
    k2One: 'One yellow facing up', k2Two: 'Two yellows facing up', k2None: 'No yellow facing up', k2Top: 'Top layer only', k2Both: 'Both layers',
    h2Sune: 'Put the yellow facing up at front left. It is Sune if the front also has yellow on the right', h2Anti: 'Put the yellow facing up at back right. It is Anti-Sune if the front also has yellow on the left',
    h2T: 'Put the two facing up on the right. The other two face front and back', h2U: 'Put the two facing up on the right. The other two both face left', h2L: 'The two facing up are diagonal. Hold it with a yellow on the left of the front', h2H: 'Two yellows on the front, two on the back', h2Pi: 'Put the side with two yellows on the left',
    b2A0: 'Top adj', b2D0: 'Top diag', b2AA: 'Adj / adj', b2DD: 'Diag / diag', b2AD: 'Adj / diag',
    h2A0: 'Put the matching pair of the top layer on the left. The bottom layer is solved', h2D0: 'No matching pair on the top layer. Start from any side', h2AA: 'Put the matching pairs of both layers in front', h2DD: 'No matching pair on either layer', h2AD: 'Put the matching pair of the top layer in front; the bottom has none (if it is the other way round, turn the cube over)',
    kpFlip: 'Flipped in place', kpCyc: '3-cycles', kpCycF: '3-cycles with flips', pyFlip: 'Two flipped', pyCw: 'Clockwise', pyCcw: 'Counterclockwise', pyCwF: 'Clockwise + flip', pyCcwF: 'Counterclockwise + flip',
    hpFlip: 'Hold it so both flipped edges are on the front face', hpCw: 'No edge sticker matches its face, and the front left edge shows the colour of the left face', hpCcw: 'No edge sticker matches its face, and the front left edge shows the colour of the right face', hpCwF: 'Only one edge has no matching sticker. Put it front left; it is this case if the front right edge matches the front', hpCcwF: 'Only one edge has no matching sticker. Put it front right; it is this case if the front left edge matches the front'
  });
})(window);
