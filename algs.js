// 4×4・5×5・メガミンクス・スキューブ・目隠しの練習の手順。1 行に 仲間|名前|手順|作り方|ほかの手順…。作り方が空なら手順の逆。
// 全部を計算で確かめてある。もと: 4×4・5×5・メガミンクスは Andy Klise と J Perm、メガミンクスの中身は Odder と Erik Akkersdijk、
// スキューブは Sarah Strong の中級、FTO は LowCubes (8 つの面だけの記号に直したもの)、目隠しは M2 (Stefan Pochmann・Erik Akkersdijk) と Old Pochmann。
// data.js・kits.js に続けて置くので、段階の番号は 11 から。番号は覚えた形の控えに残るので、あとから並べ替えない
(root => {
  'use strict';
  const D = root.DATA, L = root.Drills, more = D.more = {};
  const add = (step, o, text) => {
    more[step] = o; D.cases[step - 1] = text.split('\n').map(x => { const [g, n, a, s, ...alt] = x.split('|'); return { n, g, a, m: a, s: s || L.engine(o.id).invert(a), alt: alt.map(a => ({ a, m: a })) }; });
    D.groups[step - 1] = [...new Set(D.cases[step - 1].map(c => c.g))];
  };
  add(11, { id: 'c4', rule: 'pair', name: 'd4L2', color: '--green', up: 1 }, /*l4*/ `d4L2|d4Same|Dw R F' U R' F Dw'||Dw R U R' F R' F' R Dw'
d4L2|d4Diag|L2 Dw2 R F' U R' F Dw2`);
  add(12, { id: 'c4', rule: 'all', name: 'd4Par', color: '--purple', up: 1, auf: 1 }, /*p4*/ `d4Ollp|d4Oll|Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'||Rw2 B2 Rw' U2 Rw' U2 x' U2 Rw' U2 Rw U2 Rw' U2 Rw2 U2|Lw' U2 Lw U2 Lw' U2 Lw' U2 Rw U2 Lw' U2 Lw U2 x' U2 Lw2
d4Edge|Pure-E|2R2 U2 2R2 Uw2 2R2 Uw2||Uw2 Rw2 U2 Rw2 R2 U2 Rw2 Uw2|Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2
d4Edge|Adj-E|R U R' U' 2R2 U2 2R2 Uw2 2R2 Uw2 U' R U' R'
d4Edge|O+|M' U' M2 U' M2 U' M' U2 M2 2R2 U2 2R2 Uw2 2R2 Uw2
d4Edge|O−|M' U' M2 U' M2 U' M' U2 M2 U' 2R2 U2 2R2 Uw2 2R2 Uw2
d4Edge|W|R U' R U R U R U' R' U' R2 2R2 U2 2R2 Uw2 2R2 Uw2
d4Adj|Ba|2R2 U2 2R2 Uw2 2R2 Uw2 U R U R' F' R U R' U' R' F R2 U' R'
d4Adj|Bb|R U R' U' R' F R2 U' R' 2R2 U2 2R2 Uw2 2R2 Uw2 U R U R' F'
d4Adj|Ca|2R2 U2 2R2 Uw2 2R2 Uw2 U R' U2 R U2 R' F R U R' U' R' F' R2
d4Adj|Cb|2R2 U2 2R2 Uw2 2R2 Uw2 R U R' F' R U2 R' U2 R' F R U R U2 R'
d4Adj|Da|R' U L' U2 R U' R' U2 R L U' 2R2 U2 2R2 Uw2 2R2 Uw2
d4Adj|Db|R U R' F' R U R' U' R' F R2 U' R' 2R2 U2 2R2 Uw2 2R2 Uw2
d4Adj|Pa|R U R' F' R U R' U' R' F R2 U' R' U' 2R2 U2 2R2 Uw2 2R2 Uw2
d4Adj|Pb|2R2 U2 2R2 Uw2 2R2 Uw2 R U R' F' R U R' U' R' F R2 U' R'
d4Adj|Ka|2R2 U2 2R2 Uw2 2R2 Uw2 x R2 D2 R U R' D2 R U' R|x R' U R' D2 R U' R' D2 R2 x' Uw2 2R2 Uw2 2R2 U2 2R2
d4Adj|Kb|2R2 U2 2R2 Uw2 2R2 Uw2 U x R' U R' D2 R U' R' D2 R2|x R2 D2 R U R' D2 R U' R x' U' Uw2 2R2 Uw2 2R2 U2 2R2
d4Dia|Q|R U' R' D R U R' D' R U R' D R U' R' D' x U 2R2 U2 2R2 Uw2 2R2 Uw2|x Uw2 2R2 Uw2 2R2 U2 2R2 U' x' D R U R' D' R U' R' D R U' R' D' R U R'
d4Dia|Sa|F R U' R' U' R U R' F' R U R' U' R' F R F' U' 2R2 U2 2R2 Uw2 2R2 Uw2
d4Dia|Sb|F R U' R' U' R U R' F' R U R' U' R' F R F' 2R2 U2 2R2 Uw2 2R2 Uw2
d4Dia|X|R U' R' D R U R' D' R U R' D R U' R' D' x 2R2 U2 2R2 Uw2 2R2 Uw2|x Uw2 2R2 Uw2 2R2 U2 2R2 x' D R U R' D' R U' R' D R U' R' D' R U R'
d4Adj|M|R U R' U' R' F R2 U' R' U' R U R' F' 2R2 U2 2R2 Uw2 2R2 Uw2
d4Adj|Adj-C|R U R' U' R' F R2 U' R' U' R U R' F' U' 2R2 U2 2R2 Uw2 2R2 Uw2
d4Dia|Diag-C|F R U' R' U' R U R' F' U' 2R2 U2 2R2 Uw2 2R2 Uw2 U' R U R' U' R' F R F'`);
  add(13, { id: 'c5', rule: 'pair', name: 'd4L2', color: '--green', up: 1 }, /*l5*/ `d5No|1|2D R F' U R' F 2D'||2D R U R' F R' F' R 2D'
d5No|2|2D' y' R F' U R' F 2D|y' 2D' F' R U' F R' y 2D|2D' L' U' L F' L F L' 2D
d5No|3|Uw2 Rw2 F2 U2 Uw2 F2 Rw2 Uw2
d5No|4|x y F2 2R D2 2R' F2 U2 F2 2L B2 2L'|x y 2L B2 2L' F2 U2 F2 2R D2 2R' F2 y' x'
d5No|5|2U' 2D R U R' F R' F' R 2D' 2U
d5Par|P1|z' 2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2|z' 2R2 B2 2L F2 2R' F2 U2 2R' U2 2R U2 2L' U2 B2 2R2 z|z' Rw U2 x Rw U2 Rw U2 3Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'
d5Par|P2|x y 2R2 B2 2R' U2 2R' U2 B2 2R' B2 2R B2 2R' B2 2R2|x y 2R2 B2 2R B2 2R' B2 2R B2 U2 2R U2 2R B2 2R2 y' x'
d5Par|P3|x y 2L' U2 2L' U2 F2 2L' F2 2R U2 2R' U2 2L2|x y 2L2 U2 2R U2 2R' F2 2L F2 U2 2L U2 2L y' x'
d5Par|P4|x y 2L U2 2L2 U2 2L' U2 2L U2 2L' U2 2L2 U2 2L|x y 2L' U2 2L2 U2 2L U2 2L' U2 2L U2 2L2 U2 2L' y' x'
d5Par|P5|x y 2R' U2 2R2 U2 2R U2 2R' U2 2R U2 2R2 U2 2R'|x y 2R U2 2R2 U2 2R' U2 2R U2 2R' U2 2R2 U2 2R y' x'`);
  add(14, { id: 'minx', rule: 'eo', name: 'mxEo', color: '--cyan', up: 1, auf: 1 }, /*eo*/ `mxEo|mxE2|F U R U' R' F'
mxEo|mxE2b|F R U R' U' F'
mxEo|mxE4|F R U2 R2' F R F' U2' F'||y' R BR BL U BL' U BR' U2' R'`);
  add(15, { id: 'minx', rule: 'co', name: 'mxCo', color: '--accent', up: 1, auf: 1 }, /*co*/ `mxCo2|1|R U R' U R U R' U2' R U' R'||y2' R2' DR' R U2 R' DR R U2' R
mxCo2|2|R' U' R' DR' R U R' DR R2||R BR R' F R BR' R' F'
mxCo2|3|R U R U R' U R U2' R' U' R'||y R' F R BR' R' F' R BR
mxCo2|4|R U2 R' U R U2 R'||y2 F R BR R' F' R BR' R'
mxCo3|5|R U R' U R U2' R'||y2 L U L' U L U2' L'
mxCo3|6|R' U' R U' R' U2 R
mxCo3|7|R' U2' R U R' U R
mxCo3|8|R U2 R' U' R U' R'||y2 L U2 L' U' L U' L'
mxCo4|9|R U R' U R U R' U' R U2' R'||y R' U' R U' R' U2 R U' R' U' R U' R' U2 R U'
mxCo4|10|R U R' U R U' R' U R U2' R'
mxCo4|11|R' U2 R U R' U' R U R' U2 R||y2 R U2 R2' U' R2 U' R2' U2 R
mxCo4|12|R U2' R' U' R U R' U' R U2' R'
mxCo4|13|R U2 R' U' R U R' U' R U' R'
mxCo4|14|R U2 R' U' R U' R2' U' R U' R' U2 R
mxCo5|15|R U R' U2 R U2' R' U R U2' R'
mxCo5|16|R U2 R' U' R U2 R' U2' R U' R'`);
  add(16, { id: 'minx', rule: 'ep', name: 'mxEp', color: '--green', up: 1, auf: 1 }, /*ep*/ `mxP3|mx3nL|R' U' R U' R U R2' U R U' R U' R' U2||U2' R' U2' R U R' U2 L U' R U L'
mxP3|mx3nR|R U R' U R' U' R2 U' R' U R' U R U2'||U' F R U' R' U' R U R' F' R U R' U' R' F R F'
mxP3|mx3fL|R2 U2' R2' U' R2 U2' R2'||U R U R' U' R' F R2 U' R' U' R U R' F' U2
mxP3|mx3fR|R2 U2 R2' U R2 U2 R2'
mxP2|mx2nf|R2 U2' R2' U' R2 U2' R' U R' U R' U' R2 U' R' U R' U R||L R U2 L' U R' L U' R U2 L' U2 R'`);
  add(17, { id: 'minx', rule: 'all', name: 'mxCp', color: '--purple', up: 1, auf: 1 }, /*cp*/ `mxP3|mx3nL|[R'] R' U' R U R' DR' R U' R' DR U R|[R'] R' U' DR' R U R' DR R U' R' U R [R]
mxP3|mx3nR|[R'] R' U' DR' R U R' DR R U' R' U R|[R'] R' U' R U R' DR' R U' R' DR U R [R]
mxP3|mx3fL|R' DR R U2' R' DR' R U2' R' DR R U' R' DR' R
mxP3|mx3fR|R' DR R U R' DR' R U2 R' DR R U2 R' DR' R
mxP2|mx2nn|R' U' R' DR' R U' R' DR R U R' DR' R U R' DR R2
mxP2|mx2ff|L' R U R' U R U' R' U R U' R' U R U2' R' L
mxP2|mx2nf|[R'] R' DR R U' R' DR' R U R' DR' R U' R' DR R U|[R'] U' R' DR' R U R' DR R U' R' DR R U R' DR' R [R]|U' R' DR R U2' R' DR' R U2 R' DR R U R' DR' R U R' DR R U' R' DR' R`);
  add(18, { id: 'skewb', rule: 'cap', name: 'skTop', color: '--accent', up: 1, auf: 1 }, /*cl*/ `skTop|S|L' U L B'|x y B L' U' L
skTop|H|B R' L' R|z' y' R' L R B'
skTop|S y2 S|L' U L B' L' B R U'
skTop|S S|L' U L B' U' R U B'|z' y' B U' R' U B L' U' L
skTop|S y S|L' U L B' R' U B L'
skTop|S y H|L' U L B' U B' R' L|z' y' L' R B U' B L' U' L
skTop|H y H|B R' L' R' B' L' U
skTop|H y S|B R' L' R L' R B U'|x y U B' R' L R' L R B'
skTop|S y S y H|L' U L B' R' U B L' U R' B' L|x y L' B R U' L B' U' R B L' U' L
skTop|S y' S y H|L' U L B U L U' B U' R' U|x y U' R U B' U L' U' B' L' U' L
skTop|S y' H y H|L' U L B' L R' L' B' R' L' R|z' y' R' L R B L R L' B L' U' L`);
  add(19, { id: 'skewb', rule: 'home', name: 'skCen', color: '--purple', up: 1, auf: 1 }, /*sc*/ `skCen|U|R' L U L' U' B U B'
skCen|Z|R L' U' L U L R L' R
skCen|H|R L' B R' U' B U' B`);
  add(20, { id: 'c3', rule: 'home', name: 'blEdge', color: '--green', blind: 'DF' }, /*be*/ `blM|A UB|M2
blM|Q BU|F' D R' F D' M2 D F' R D' F
blR|B UR|R' U R U' M2 U R' U' R
blR|J FR|U R U' M2 U R' U'
blR|M RU|x' U' R U M2 U' R' U x
blR|N RB|l U' R' U M2 U' R U l'
blR|O RD|x' U' R' U M2 U' R U x
blR|P RF|x' U' R2 U M2 U' R2 U x
blR|T BR|U R' U' M2 U R U'
blR|V DR|U R2 U' M2 U R2 U'
blL|D UL|L U' L' U M2 U' L U L'
blL|E LU|x' U L' U' M2 U L U' x
blL|F LF|x' U L2 U' M2 U L2 U' x
blL|G LD|x' U L U' M2 U L' U' x
blL|H LB|r' U L U' M2 U L' U' r
blL|L FL|U' L' U M2 U' L U
blL|R BL|U' L U M2 U' L' U
blL|X DL|U' L2 U M2 U' L2 U
blM2|C UF|U2 M' U2 M'
blM2|I FU|D M' U R2 U' M U R2 U' D' M2
blM2|S BD|M2 D U R2 U' M' U R2 U' M D'
blM2|W DB|M U2 M U2`);
  add(21, { id: 'c3', rule: 'home', name: 'blCorner', color: '--purple', blind: 'UBL' }, /*bc*/ `blTop|B URB|R' U' R' U' R U R' F' R U R' U' R' F R'
blTop|C URF|F2 D R U' R' U' R U R' F' R U R' U' R' F R D' F2
blTop|D UFL|F2 R U' R' U' R U R' F' R U R' U' R' F R F2
blTop|F LUF|F' D R U' R' U' R U R' F' R U R' U' R' F R D' F
blBot|G LFD|F' R U' R' U' R U R' F' R U R' U' R' F R F
blBot|H LDB|D' R2 U' R' U' R U R' F' R U R' U' R' F D
blTop|I FUL|F U' R' U' R U R' F' R U R' U' R' F R2 F'
blTop|J FUR|U' R' U' R U R' F' R U R' U' R' F R2
blBot|K FRD|D' F' R U' R' U' R U R' F' R U R' U' R' F R F D
blBot|L FDL|D2 R2 U' R' U' R U R' F' R U R' U' R' F D2
blTop|M RUF|F R U' R' U' R U R' F' R U R' U' R' F R F'
blTop|N RUB|R' F R U' R' U' R U R' F' R U R' U' R' F R F' R
blBot|O RDB|D2 F' R U' R' U' R U R' F' R U R' U' R' F R F D2
blBot|P RFD|D R2 U' R' U' R U R' F' R U R' U' R' F D'
blTop|Q BUR|R D' R U' R' U' R U R' F' R U R' U' R' F R D R'
blBot|S BDL|D F' R U' R' U' R U R' F' R U R' U' R' F R F D'
blBot|T BRD|R2 U' R' U' R U R' F' R U R' U' R' F
blBot|U DFL|D R U' R' U' R U R' F' R U R' U' R' F R D'
blBot|V DRF|R U' R' U' R U R' F' R U R' U' R' F R
blBot|W DRB|D' R U' R' U' R U R' F' R U R' U' R' F R D
blBot|X DLB|D2 R U' R' U' R U R' F' R U R' U' R' F R D2
blParG|blPar|D' L2 D M2 D' L2 D`);
  // クロックは形を覚えないので、針を読む問題を出す (app.js の vClock)
  more[22] = { quiz: 1, name: 'ckOne', color: '--cyan' }; more[23] = { quiz: 2, name: 'ckTwo', color: '--purple' }; for (const s of [22, 23]) { D.cases[s - 1] = []; D.groups[s - 1] = []; }
  add(24, { id: 'fto', rule: 'pf', name: 'ftPf', color: '--cyan', up: 1, auf: 1 }, /*f1*/ `ftPfG|V|L R' L' R U' L R' L' R U|R B' R' B U' R' L R L' U R' L R L'
ftPfG|Q|R' L R L' U|R B' R' B U' L R' L' R
ftPfG|W|L R' L' R U' R B' R' B U|R B' R' B U' B' R B R' U R' L R L'
ftPfG|J|L R' L' R U|R' L R L' R' L R L' U' R' L R L'
ftPfG|L|R' L R L' U'|R' L R L' U L R' L' R
ftPfG|B|L R' L' R U' L R' L' R U'|R' L R L' U R' L R L' U R' L R L'
ftPfG|Z|R' L R L' U|R' L R L' R' L R L' U' L R' L' R
ftPfG|S|L R' L' R U'|R' L R L' U R' L R L'
ftPfG|X|L R' L' R U' L R' L' R U' R B' R' B U|R B' R' B U' B' R B R' U R' L R L' U R' L R L'
ftPfG|Y|L R' L' R U' B' R B R' U'|R' L R L' R' L R L' U R B' R' B U R' L R L'`);
  add(25, { id: 'fto', rule: 'tl', name: 'ftTl', color: '--accent', up: 1, auf: 1 }, /*f2*/ `ftTlG|1|R' L R L'
ftTlG|2|R B' R' B
ftTlG|3|R B' R' B R' L R L'
ftTlG|4|L R' L' R' B' R' B
ftTlG|5|B' R B R L R L'`);
  add(26, { id: 'fto', rule: 'all', name: 'ftLt', color: '--green', up: 1, auf: 1 }, /*f3*/ `ftLtG|1|U R D' R' D U' B D B' D'
ftLtG|2|B' R B' R' BL L R' L' R BL' B'
ftLtG|3|B BL R' L R L' BL' R B R' B`);
  add(27, { id: 'fto', rule: 'all', name: 'ftTcp', color: '--purple', up: 1, auf: 1 }, /*f4*/ `ftTcpG|T|R B' R' B R' L R L'||L' B L B' L R' L' R|R B' D B' D' B R' B
ftTcpG|T+|B' R' F' B L' B L B' F R||B' R' F' B L' B L F B' R
ftTcpG|T−|B L B' F R B' R' B F' L'||B L F B' R B' R' F' B L'
ftTcpG|Tc|B' R' F R' B R F' R||U B BL' B R B' BL B' R'
ftTcpG|Tc+|B' R B R'
ftTcpG|Tc−|B' R B R F R' B' R F' R' B R'||B' R B R' B' R B' BL' B R' B' BL B'
ftTcpG|Ta|B L F' L B' L' F L'||U' B' BR B' L' B BR' B L
ftTcpG|Ta+|B L' B' L' F' L B L' F L B' L||B L' B' L B L' B BR B' L B BR' B
ftTcpG|Ta−|B L' B' L
ftTcpG|Tb|D' B' D F' D B' D' F D' B' D
ftTcpG|Tb+|R F' L' B L F B R' B
ftTcpG|Tb−|L' F R B' R' F' B' L B'
ftTcpG|Tr|U L F L' B L F' L B' L||U B L' B BR' B L B' BR B
ftTcpG|Tr+|B' BR B' L' B BR B L B' BR B||U L F L' B L F L B' L' F L'
ftTcpG|Tr−|L' BR B' L B BR' B' R B R'||U L R' F' R' D R D' F R L'|U R U R' L R L' U' R B' R B
ftTcpG|Tl|U' R' F' R B' R' F R' B R'
ftTcpG|Tl+|R BL' B R' B' BL B L' B' L||U' B L' BL D L' D' L BL' L B'|U' L' U' L R' L' R U L' B L' B'
ftTcpG|Tl−|U' R' F' R B' R' F' R' B R F' R`);
  // 4×4 の OLL パリティは、上の辺の向きがそろえばよい
  D.cases[11][0].rule = 'eo'; for (const s of [20, 21]) for (const c of D.cases[s - 1]) c.l = / .*L/.test(c.n);
  D.kits.push(
    { ev: '444', steps: [11, 12], flow: ['f41', 'f42', 'f43', 'f44'], setup: 'setupBig' }, { ev: '555', steps: [13], flow: ['f51', 'f52', 'f53'], setup: 'setupBig' },
    { ev: 'minx', steps: [14, 15, 16, 17], flow: ['fm1', 'fm2', 'fm3', 'fm4', 'fm5', 'fm6'], setup: 'setupMx' }, { ev: 'skewb', steps: [18, 19], flow: ['fs1', 'fs2', 'fs3', 'fs4'], setup: 'setupSk' },
    { ev: '333bf', steps: [20, 21], flow: ['fb1', 'fb2', 'fb3', 'fb4', 'fb5'], setup: 'setupBf' },
    { ev: 'clock', steps: [22, 23], flow: ['fc1', 'fc2', 'fc3'] }, { ev: 'fto', steps: [24, 25, 26, 27], flow: ['ff1', 'ff2', 'ff3', 'ff4'], setup: 'setupFt' }
  );
  // 6×6 と 7×7 は手順が同じなので、4×4 と 5×5 の練習へ案内する
  D.near = { 666: '444', 777: '555' };
  Object.assign(D.ja, {
    d4L2: '最後のエッジ', d4Par: 'パリティ', d4Same: '同じ高さ', d4Diag: '斜め', d4Ollp: '向きのパリティ（上の辺が 1 本だけ裏返る）', d4Oll: 'OLL パリティ', d4Edge: '辺だけ', d4Adj: '角はとなりどうし', d4Dia: '角は対角', d5No: 'パリティなし', d5Par: 'パリティ',
    setupBig: '作り方（黄色を上、緑を手前。そろった状態から）', f41: 'センターを 6 面とも作る', f42: '同じ色のエッジを 2 本ずつくっつける。残り 2 組になったら「最後のエッジ」', f43: '3×3 と同じように解く。上の辺が 1 本か 3 本だけ裏返っていたら OLL パリティ', f44: 'PLL にない形が出たら PLL パリティ。Pure-E だけ覚えて、あとは普段の PLL でもよい',
    f51: 'センターを 6 面とも作り、エッジを 3 本ずつそろえる', f52: '残り 2 組になったら「最後のエッジ」。絵は左手前と右手前の辺', f53: '絵と合わないときは、R U R\' F R\' F\' R で右の辺を裏返すと、どれかの形になる',
    setupMx: '作り方（灰色を上、黄緑を手前。そろった状態から）', mxEo: '辺の向き', mxCo: '角の向き', mxEp: '辺の位置', mxCp: '角の位置', mxE2: 'となりの 2 本', mxE2b: '離れた 2 本', mxE4: '4 本', mxCo2: '向きの違う角が 2 つ', mxCo3: '向きの違う角が 3 つ', mxCo4: '向きの違う角が 4 つ', mxCo5: '向きの違う角が 5 つ',
    mxP3: '3 つの入れ替え', mxP2: '2 組の入れ替え', mx3nL: 'となり 左回り', mx3nR: 'となり 右回り', mx3fL: '離れ 左回り', mx3fR: '離れ 右回り', mx2nn: 'となり 2 組', mx2ff: '離れ 2 組', mx2nf: '離れと となり',
    fm1: '最後の面だけを残して、ほかを全部そろえる', fm2: '上の辺の向きをそろえる（3 個）', fm3: '上の角の向きをそろえる（16 個）', fm4: '辺の位置をそろえる（5 個）', fm5: '角の位置をそろえる。5 つとも動く形は、3 つの入れ替えを 2 回', fm6: 'DR は F と R の下の面。[R\'] は、全体を R と逆の向きに持ちかえる印',
    setupSk: '作り方（黄色を上、緑を手前。そろった状態から。R・L・U・B は大会と同じ記号）', skTop: '角と上のセンター', skCen: '残りのセンター',
    fs1: '1 面を、横の色も合わせてそろえる', fs2: 'その面を下にして、上の 4 つの角と上のセンターを一度にそろえる（11 個）', fs3: '残ったセンターを入れ替える（3 個）', fs4: 'S は R\' F R F\'、H はその逆の F R\' F\' R（S と H は、角を手前に持つ書き方）',
    nearTo: '% と同じ', near666: '6×6 も、最後のエッジとパリティは 4×4 の手順と同じ考え方。一緒に回す層の数だけが変わる', near777: '7×7 も、最後のエッジは 5×5 の手順と同じ考え方。一緒に回す層の数だけが変わる',
    setupFt: '作り方（角を正面に、上が黄色、下が青。そろった状態から）', ftPf: 'ペア', ftTl: '角の位置', ftLt: '残りの三角', ftTcp: 'まとめて', ftPfG: '塗ったマスは上の面の色', ftTlG: '灰色の三角は気にしない', ftLtG: '三角だけが残った形', ftTcpG: 'ペアができたあとを 1 回で',
    ff1: '上の面の角 3 つと辺 3 つ、そのまわりの三角だけが残るまでそろえる。ここから先が、下の 4 つの練習', ff2: '「ペア」で、角のマスと、そのとなりの三角を、上の色どうしかほかの色どうしの組にする', ff3: '「角の位置」で角をそろえ、「残りの三角」で終わり', ff4: '慣れたら、「角の位置」と「残りの三角」を「まとめて」の 18 個で 1 回にする。18 個に見つからない形は、2 回に分けて解く',
    ckOne: '12 時に戻す', ckTwo: '2 つの差', ckAsk1: '印の針を 12 時に戻すには？', ckAsk2: '黄色の印の針を、青の印の針と同じ向きにするには？', ckSub: '+ は右回り、− は左回り', ckGo: 'はじめる', ckRight: t => `正解 ${t} 秒`, ckWrong: a => `正しくは ${a}`,
    fc1: '回す量は、いまの時刻から決まる。1〜6 時は左回りに同じ数、7〜11 時は右回りに 12 から引いた数', fc2: '速い人は、針どうしの差をそのまま回す量にする（7-Simul など）。2 つの差をすぐ言えると、考える間がなくなる', fc3: '1 秒を切るのを目安に、見た瞬間に答える',
    setupBf: '作り方（白を上、緑を手前。そろった状態から）', blEdge: '辺（M2）', blCorner: '角（Old Pochmann）', blM: '準備なし・奥の辺', blR: '右の辺', blL: '左の辺', blM2: '真ん中の列（1 文字目の手順）', blTop: '上の段にかかる角', blBot: '下の段の角', blParG: '辺と角の間に 1 回', blPar: 'パリティ',
    fb1: '辺は DF、角は LUB を置き場（バッファ）にする。そこにある駒の行き先を文字で覚えていく', fb2: '文字ごとに、準備 → 本体（M2 か、角の手順）→ 準備の逆。1 回で駒が 1 つ行き先に入る', fb3: 'M2 を奇数回したあと（2・4 文字目…）は、C と W、I と S の手順が入れ替わる', fb4: '文字の数が奇数なら、辺と角の間でパリティの手順を 1 回', fb5: '絵で色が付いているのが行き先のシール'
  });
  Object.assign(D.en, {
    d4L2: 'Last edges', d4Par: 'Parity', d4Same: 'Same height', d4Diag: 'Diagonal', d4Ollp: 'OLL parity (one top edge flipped)', d4Oll: 'OLL parity', d4Edge: 'Edges only', d4Adj: 'Adjacent corners', d4Dia: 'Diagonal corners', d5No: 'No parity', d5Par: 'Parity',
    setupBig: 'Setup (yellow top, green front, from solved)', f41: 'Build all six centers', f42: 'Pair the edges. When two pairs are left, use "Last edges"', f43: 'Solve it like a 3×3. If one or three top edges are flipped, it is OLL parity', f44: 'A case that is not a PLL is PLL parity. You can learn just Pure-E and finish with a normal PLL',
    f51: 'Build all six centers and group the edges in threes', f52: 'When two groups are left, use "Last edges". The picture shows the front left and front right edges', f53: "No match? Flip the right edge with R U R' F R' F' R and it becomes one of these",
    setupMx: 'Setup (grey top, light green front, from solved)', mxEo: 'Orient edges', mxCo: 'Orient corners', mxEp: 'Place edges', mxCp: 'Place corners', mxE2: 'Two adjacent', mxE2b: 'Two apart', mxE4: 'Four', mxCo2: 'Two twisted corners', mxCo3: 'Three twisted corners', mxCo4: 'Four twisted corners', mxCo5: 'Five twisted corners',
    mxP3: '3-cycles', mxP2: 'Two swaps', mx3nL: 'Near, left', mx3nR: 'Near, right', mx3fL: 'Apart, left', mx3fR: 'Apart, right', mx2nn: 'Near / near', mx2ff: 'Apart / apart', mx2nf: 'Apart / near',
    fm1: 'Solve everything but the last face', fm2: 'Orient the top edges (3 cases)', fm3: 'Orient the top corners (16 cases)', fm4: 'Place the edges (5 cases)', fm5: 'Place the corners. If all five move, do two 3-cycles', fm6: "DR is the face below F and R. [R'] means turn the whole puzzle the way of R'",
    setupSk: 'Setup (yellow top, green front, from solved; R L U B as in competition)', skTop: 'Corners + top', skCen: 'Last centers',
    fs1: 'Solve one face with matching sides', fs2: 'Put it on the bottom, then solve the top corners and the top center at once (11 cases)', fs3: 'Swap the centers that are left (3 cases)', fs4: "S is R' F R F' and H is its inverse F R' F' R, written for a corner-front hold",
    nearTo: 'same as %', near666: 'On 6×6, the last edges and parity work just like 4×4. Only the number of layers you turn together changes', near777: 'On 7×7, the last edges work just like 5×5. Only the number of layers you turn together changes',
    setupFt: 'Setup (corner facing you, yellow top, blue bottom, from solved)', ftPf: 'Pairs', ftTl: 'Corners', ftLt: 'Triangles', ftTcp: 'One look', ftPfG: 'Colored cells belong to the top face', ftTlG: 'Ignore the gray triangles', ftLtG: 'Only triangles left', ftTcpG: 'Everything after the pairs, in one go',
    ff1: 'Solve until only the 3 corners and 3 edges of the top face and the triangles around them are left. The four drills start here', ff2: 'Pairs: match each corner cell with the triangle next to it, both top color or both not', ff3: 'Corners, then Triangles, and it is solved', ff4: 'Later, replace those two with the 18 One look cases. If a case is not among them, solve it in two steps',
    ckOne: 'Back to 12', ckTwo: 'Difference', ckAsk1: 'How far to bring the marked hand to 12?', ckAsk2: 'How far to turn the yellow dial to match the blue one?', ckSub: '+ is clockwise, − is counterclockwise', ckGo: 'Start', ckRight: t => `Right, ${t} s`, ckWrong: a => `It is ${a}`,
    fc1: 'The time on the dial gives the turn: 1 to 6 goes back by the same number, 7 to 11 goes forward by 12 minus it', fc2: 'Fast methods such as 7-Simul turn by the difference between two dials. Knowing it at a glance removes the pause', fc3: 'Aim to answer in under a second',
    setupBf: 'Setup (white top, green front, from solved)', blEdge: 'Edges (M2)', blCorner: 'Corners (Old Pochmann)', blM: 'No setup / back edge', blR: 'Right edges', blL: 'Left edges', blM2: 'Middle slice (first letter)', blTop: 'Corners on the top layer', blBot: 'Corners on the bottom layer', blParG: 'Once, between edges and corners', blPar: 'Parity',
    fb1: 'The buffer is DF for edges and LUB for corners. Memorize as letters where the piece in the buffer has to go', fb2: 'For each letter: setup, then the main move (M2, or the corner algorithm), then undo the setup. One piece is solved each time', fb3: 'After an odd number of M2 (2nd, 4th… letter), C swaps with W and I swaps with S', fb4: 'If the number of letters is odd, do the parity algorithm once between edges and corners', fb5: 'The coloured sticker in the picture is the target'
  });
})(window);
