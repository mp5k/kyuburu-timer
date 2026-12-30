// 裏で大会方式のスクランブルを作る。画面の動きを止めないよう、アプリ本体とは別に動く
importScripts('solver.js');
let four = null;
const pick = a => a[Math.floor(Math.random() * a.length)];
const make = {
  333: () => Solver.three(),
  // 目隠しは最後に持ちかえを足す。直前の面が持ちかえと打ち消し合わないようにする
  '333bf': () => { const a = pick(['', 'Rw', "Rw'", 'Rw2', 'Fw', "Fw'"]), b = pick(['', 'Uw', "Uw'", 'Uw2']); return [Solver.three(-1, a ? (a[0] === 'R' ? 1 : 2) : b ? 0 : -1), a, b].filter(Boolean).join(' '); },
  '333fm': () => `R' U' F ${Solver.three(2, 1)} R' U' F`,
  sq1: () => Solver.sq1(),
  fto: () => Solver.fto(),
  444: async () => {
    if (!four) { const r = await fetch('four.txt'); if (!r.ok) throw Error('four'); four = (await r.text()).trim().split('\n'); }
    return Solver.four(pick(four));
  }
};
let line = Promise.resolve();
onmessage = e => { line = line.then(async () => { const { kind } = e.data; try { postMessage({ kind, scr: await make[kind]() }); } catch (x) { postMessage({ kind, scr: null }); } }); };
