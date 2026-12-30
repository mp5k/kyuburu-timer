// 大会方式のスクランブルを、先に何本か作って端末に貯めておく係。計算は worker.js が裏でする。
(root => {
  'use strict';
  const KEY = 'kyuburu-deck-v1', WANT = { 333: 6, sq1: 4, '333bf': 3, '333fm': 2, 444: 6, fto: 3 };
  const kindOf = ev => ev === '333oh' ? '333' : WANT[ev] ? ev : null;
  let deck = {}, worker = null, off = false, sleep = 0, onAdd = () => {};
  const asked = {};
  try { const d = JSON.parse(localStorage.getItem(KEY)); for (const k in WANT) if (d && Array.isArray(d[k])) deck[k] = d[k].filter(s => typeof s === 'string' && s).slice(0, WANT[k]); } catch (e) { /* 壊れていたら作り直す */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(deck)); } catch (e) { /* 貯められなくても、その場では使える */ } };
  function stop() { clearTimeout(sleep); if (worker) worker.terminate(); worker = null; for (const k in asked) asked[k] = 0; }
  function start() {
    if (worker || off) return;
    try { worker = new Worker('worker.js'); } catch (e) { off = true; return; }
    worker.onerror = () => { stop(); off = true; };
    worker.onmessage = ({ data: { kind, scr } }) => {
      asked[kind]--;
      if (scr && !onAdd(kind, scr)) { (deck[kind] = deck[kind] || []).push(scr); keep(); }
      // 頼まれた分が終わったら、少し待って表ごと片付ける
      if (Object.values(asked).every(n => !n)) { clearTimeout(sleep); sleep = setTimeout(stop, 30000); }
    };
  }
  function fill(kind) {
    let n = WANT[kind] - (deck[kind] || []).length - (asked[kind] || 0); if (n <= 0) return;
    start(); if (!worker) return; clearTimeout(sleep);
    asked[kind] = (asked[kind] || 0) + n; while (n--) worker.postMessage({ kind });
  }
  // 1 本取り出す。まだなければ null (その間は、これまでのやり方で作る)
  function take(ev) { const k = kindOf(ev); if (!k) return null; const s = (deck[k] || []).shift() || null; if (s) keep(); fill(k); return s; }
  // 解かずに閉じたときは戻しておく。次に開くと同じものがすぐ出る
  function back(ev, scr) { const k = kindOf(ev); if (k) { deck[k] = [scr, ...(deck[k] || [])]; keep(); } }
  // 4×4 は手順の束を読みに行き、FTO は表づくりが重いので、選んだときだけ
  function warm() { for (const k of ['333', 'sq1', '333bf', '333fm']) fill(k); }
  root.Deck = { take, back, warm, kindOf, listen: f => { onAdd = f; }, get size() { return Object.fromEntries(Object.entries(deck).map(([k, v]) => [k, v.length])); } };
})(window);
