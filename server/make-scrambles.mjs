// 今日の 1 問の問題を先の日付まで作り、D1 に入れる SQL を出す。出力は公開リポジトリに入れないこと。
// 使い方: node server/make-scrambles.mjs 始まりの日 日数 > どこか外の場所/scrambles.sql   (日は 2026-12-26 の形)
import { createRequire } from 'module'; import { readFileSync } from 'fs'; import { webcrypto } from 'crypto';
const require = createRequire(import.meta.url), u = new Uint32Array(2);
Math.random = () => { webcrypto.getRandomValues(u); return (u[0] * 2 ** 21 + (u[1] >>> 11)) / 2 ** 53; };   // 先が読めない乱数にする
const Cube = globalThis.Cube = require('../cube.js'), P = require('../puzzles.js'), V = require('../solver.js');
const four = readFileSync(new URL('../four.txt', import.meta.url), 'utf8').trim().split('\n'), pick = a => a[Math.floor(Math.random() * a.length)];
const make = { 333: () => V.three(), '333oh': () => V.three(), 444: () => V.four(pick(four)), sq1: () => V.sq1(), '333fm': () => `R' U' F ${V.three(2, 1)} R' U' F`,
  '333bf': () => { const a = pick(['', 'Rw', "Rw'", 'Rw2', 'Fw', "Fw'"]), b = pick(['', 'Uw', "Uw'", 'Uw2']); return [V.three(-1, a ? (a[0] === 'R' ? 1 : 2) : b ? 0 : -1), a, b].filter(Boolean).join(' '); } };
const from = Math.floor(Date.parse(process.argv[2] + 'T00:00:00Z') / 86400000), n = +process.argv[3]; if (!(from > 20000 && n > 0)) throw Error('日付と日数を指定してください');
const q = s => `'${s.replace(/'/g, "''")}'`; let rows = [];
const out = () => { if (rows.length) console.log(`INSERT OR IGNORE INTO scrambles (day, ev, scr) VALUES\n${rows.join(',\n')};`); rows = []; };
for (let d = 0; d < n; d++) for (const { id } of P.EVENTS) { rows.push(`(${from + d},'${id}',${q((make[id] || (() => P.scramble(id)))())})`); if (rows.length >= 100) out(); }
out();
