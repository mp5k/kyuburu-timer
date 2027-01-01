// キュブルタイマー: 画面と操作。記録はこの端末のブラウザの中 (localStorage) に保存する。控えを使う人の分だけ、サーバーにも置く (backup.js)。
(() => {
  'use strict';
  const D = window.DATA, C = window.Cube, H = window.Holiday, Z = window.Puzzles;
  const $ = s => document.querySelector(s);
  const KEY = 'kyuburu-timer-v1';
  const now = () => performance.now();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- 保存するもの ----
  const S = Store.load();
  let warned = false;
  Store.mark(S);
  // 別のタブが先に書いていたら、合わせてから書く。そのまま書くと、向こうの記録が消えてしまう
  function save() { Store.track(S); if (Store.changed()) { const d = Store.peek(); if (d) Store.sync(S, d); } Backup.touch(); if (!Store.save(S) && !warned) { warned = true; alert(T('saveFail')); } }
  const ev = () => Z.EV[S.now.ev], evName = (id = S.now.ev) => Z.EV[id][lang() === 'ja' ? 'ja' : 'en'];

  // ---- ことば ----
  const X = {
    ja: { pbTop: '自己ベスト', app: 'キュブルタイマー', settings: '設定', language: 'ことば', auto: '自動', close: '閉じる', exportT: '記録を残す', importT: '記録を読み込む', fShare: '共有して残す（ドライブなど）', fSave: 'ファイルを保存', fNote: 'すべての記録を 1 つのファイルにします。「共有して残す」で Google ドライブなどを選べます。', fNote0: 'すべての記録を 1 つのファイルにします。Google ドライブなどに入れておくと安心です。', fSaved: 'ファイルを保存しました', pickNote: '残しておいたファイルか、ほかのタイマーのファイル（csTimer の「ファイルに出力」、LastCube X・Twisty Timer のバックアップ）を選びます。', byText: '文字でコピー・貼り付けする', impAdd: 'いまの記録に足す', impRep: 'いまの記録と置き換える', impNote: '足すときは、同じ記録は増えません。設定はいまのままです。', impStop: 'やめる', cut: '文字が途中で切れているようです。ファイルで残して、ファイルで読み込んでください。', copy: 'コピー', copied: 'コピーしました',
      loadBtn: '読み込む', loaded: '読み込みました', badData: '読み込めませんでした', exportHint: '下の文字をコピーして残すこともできます。記録が多いと途中で切れることがあるので、ふだんはファイルがおすすめです。',
      paste: 'ここに貼り付け', homeHint: 'ブラウザの共有メニューから「ホーム画面に追加」を選ぶと、アプリのように全画面で開けます。記録はこの端末の中に保存されます。端末の外に送るのは、「記録の控え」を使うときの記録と設定、「今日の1問」に参加したときの名前とその 1 本のタイム、それと使われ方の数（どの種目を何本計ったかなど。名前もタイムも付きません。設定の「ことば・飾り・集計」で止められます）だけです。', tally: '使われ方の集計', tallyOn: '協力する', tallyOff: '送らない', tallyNote: 'どの種目を何本計ったか、練習した回数、スマートキューブで計った本数だけを、よりよくするために数えます。タイム・スクランブル・名前・端末を見分ける番号は送りません。',
      count: '回数', best: '最速', mean: '平均', ok: 'OK', dnf: 'DNF', scramble: 'スクランブル', last100: '直近 100', all: '全部', step: '手目', aufNote: '上の面の向きは毎回変わります',
      theme: 'いろ', cur: '現在', single: '単発', timeL: 'タイム', live: '計測中の表示', live0: '0.1 秒まで', live1: '秒だけ', live2: '隠す', kStart: '開始・停止', kCancel: '取り消し', kDel: '直前を消す', kScr: 'スクランブル', prevScr: '前の', nextScr: '次の', recent: '最近の記録', spaceStart: 'スペースキーで下見', spaceHold: 'スペースキーを長押し', anyStop: 'どのキーでもストップ', delAsk: 'この記録を消しますか？', resetAsk: '読み込んで置き換えますか？', known: '覚えた', moves: '手', ao5line: 'ao5',
      deco: 'ホリデーの飾り', deco1: 'いつも', deco2: 'なし', decoNote: '自動は、クリスマス（12 月 1 日〜25 日）と正月（1 月 1 日〜7 日）だけ。計測の画面のツリーを押すとサンタが、鏡餅を押すとおみくじが来ます。', gasho: '賀正', kujiL: 'おみくじ', kuji: [['大吉', 'PLL スキップの気配'], ['大吉', '自己ベストは突然に'], ['吉', 'クロスが 6 手で見つかる'], ['中吉', 'F2L の相方はすぐ隣'], ['小吉', '苦手な形ほど、よく出る'], ['末吉', '最後の 1 本がいちばん速い'], ['末吉', '急がず回すと、なぜか速い'], ['凶', 'G パームが続く。覚えるなら今日']], decoShake: 'スマホを振ると吹雪になります。', merry: 'メリークリスマス！',
      sp: '段階ごとのタイム', spOn: '段階ごと ON', spOff: '段階ごと OFF', spNote: '1 つの段階が終わるたびに画面をタップすると、段階ごとのタイムが残ります。最後の段階のタップで止まります。タップし忘れたら、長押しでその場で終わります。ON と OFF は種目ごとに覚えます。', spNext: 'タップで次へ ・ 長押しで終了', spNextK: 'どのキーでも次へ ・ 長押しで終了', spLast: 'タップでストップ', spNone: '段階ごとのタイムを入れて解くと、どこに時間がかかっているかがここに出ます。', spMean: '平均', spShare: '割合', spBest: '最速', spGo: '練習する',
      rem: '過去の自分と再戦', rem0: 'たまに', remOff: 'なし', remNote: '昔のスクランブルが、ときどき黙って混ざります。再戦だったことは、解き終わってから明かします。', remTitle: '実は、再戦でした', remSame: 'ぴったり同じ！', remDnf: '今回は DNF。また今度',
      card: 'カード', makeCard: 'カードを作る', share: '共有する', saveImg: '画像を保存', record: '記録', pbLabel: '自己ベスト', firstRec: 'はじめての記録', goal: '目標', setGoal: '目標を決める', done: '決定', edit: '変える', noGoal: '目標をなくす', goalHint: '「この秒数を切る」という目標を決めると、グラフに線が出ます。', goalAll: '目標達成！ 次の目標へ',
      saveFail: '記録を保存できませんでした。端末の保存場所がいっぱいのようです。設定から記録を書き出して、控えを取ってください。', event: '種目', sess: '記録の仕分け', sessNote: '「練習用」「新しいキューブ」のように、同じ種目の記録を分けて残せます。', sessMain: 'メイン', sessNew: '＋ 新しく分ける', sessName: '名前', sessDel: 'この仕分けを消す', moveTo: '別の仕分けへ移す', memo: 'メモ', sol: '解答',
      pickFile: 'ファイルを選ぶ', csNone: '読み込める記録が見つかりませんでした', csFull: '保存場所が足りないので、読み込みをやめました。いまの記録はそのままです', holdPyr: 'なぞって回す ・ 前 緑 / 右 青 / 左 赤 / 下 黄', holdFto: 'なぞって回す ・ 角を手前に、上 白 / 下 緑 / 右 赤', holdSq1: 'なぞって回す ・ 上 黄 / 下 白 / 手前 赤 / 右 緑', holdClk: 'なぞって回す ・ 裏にも時計があります', flipView: '反対側を見る',
      fmTap: 'タップで解答を書く', fmHint: "回転記号で書きます（例 R U2 F' Rw x）。持ち替えは数えません。", fmLeft: '残り', fmOk: 'そろいました', fmBad: 'まだそろっていません', fmRead: '読めない記号があります', fmSave: '記録する', fmDnfAsk: 'この問題を DNF にして、次へ進みますか？', fmNote: '1 時間の目安です。過ぎても記録できます。' },
    en: { pbTop: 'Personal best', app: 'Kyuburu Timer', settings: 'Settings', language: 'Language', auto: 'Auto', close: 'Close', exportT: 'Back up your data', importT: 'Import data', fShare: 'Share the file (Drive etc.)', fSave: 'Save as a file', fNote: 'Puts all your data in one file. Share it to keep it in Google Drive and the like.', fNote0: 'Puts all your data in one file. Keep it somewhere safe, such as Google Drive.', fSaved: 'File saved', pickNote: 'Choose a file you saved here, or one from another timer: "Export to file" in csTimer, or a backup from LastCube X or Twisty Timer.', byText: 'Copy or paste as text', impAdd: 'Add to current data', impRep: 'Replace current data', impNote: 'Adding never duplicates a solve, and keeps your settings.', impStop: 'Cancel', cut: 'The text seems to be cut off. Please use a file instead.', copy: 'Copy', copied: 'Copied',
      loadBtn: 'Import', loaded: 'Imported', badData: 'Could not read that', exportHint: 'You can also copy the text below. Long text may get cut off, so a file is safer.',
      paste: 'Paste here', homeHint: 'Choose "Add to Home Screen" in the browser\'s share menu to open it full screen like an app. Your times are stored on this device. The only things sent out are your times and settings if you turn on Backup, your name and that one time when you join the Daily, and usage counts (how many solves of each event, with no name and no times; turn it off under Language, decor, usage).', tally: 'Usage counts', tallyOn: 'Share', tallyOff: 'Off', tallyNote: 'To improve the app, only these are counted: how many solves of each event, how many practice runs, and how many solves with a smart cube. No times, scrambles, names or device numbers are sent.',
      count: 'Solves', best: 'Best', mean: 'Mean', ok: 'OK', dnf: 'DNF', scramble: 'Scramble', last100: 'Last 100', all: 'All', step: '', aufNote: 'The top layer is turned differently each time',
      theme: 'Colours', cur: 'current', single: 'single', timeL: 'time', live: 'While timing, show', live0: 'tenths', live1: 'seconds', live2: 'nothing', kStart: 'start / stop', kCancel: 'cancel', kDel: 'delete last', kScr: 'scramble', prevScr: 'prev', nextScr: 'next', recent: 'Recent', spaceStart: 'press space to inspect', spaceHold: 'hold space', anyStop: 'any key stops', delAsk: 'Delete this time?', resetAsk: 'Replace what is stored now?', known: 'Learned', moves: 'moves', ao5line: 'ao5',
      deco: 'Holiday decorations', deco1: 'Always', deco2: 'Off', decoNote: 'Auto shows them from 1 to 25 December and, for the New Year, 1 to 7 January. Press the tree beside the timer to call Santa, or the rice cakes for a fortune.', gasho: 'Happy New Year', kujiL: 'Fortune', kuji: [['Great luck', 'A PLL skip is near'], ['Great luck', 'A PB out of nowhere'], ['Good luck', 'A 6-move cross awaits'], ['Good luck', 'The pair is right there'], ['Some luck', 'Your worst case shows up'], ['Some luck', 'The last solve is fastest'], ['Some luck', 'Slow down, go faster'], ['Bad luck', 'G perms. Learn them today']], decoShake: 'Shake the phone for a blizzard.', merry: 'Merry Christmas!',
      sp: 'Split times', spOn: 'splits ON', spOff: 'splits OFF', spNote: 'Tap each time you finish a step to keep a time for every step. The tap after the last step stops the timer. Missed a tap? Hold to finish right there. This is remembered for each event.', spNext: 'tap: next step ・ hold: finish', spNextK: 'any key: next ・ hold: finish', spLast: 'tap to stop', spNone: 'Solve with split times on, and this shows where your time goes.', spMean: 'mean', spShare: 'share', spBest: 'best', spGo: 'Practise',
      rem: 'Rematch with your past self', rem0: 'Sometimes', remOff: 'Off', remNote: 'Now and then an old scramble slips in. You only find out after the solve.', remTitle: 'That was a rematch', remSame: 'Exactly the same!', remDnf: 'DNF this time',
      card: 'Card', makeCard: 'Make a card', share: 'Share', saveImg: 'Save image', record: 'Solve', pbLabel: 'Personal best', firstRec: 'First solve', goal: 'Goal', setGoal: 'Set a goal', done: 'Done', edit: 'Change', noGoal: 'Remove goal', goalHint: 'Pick a time to beat and it appears as a line on the chart.', goalAll: 'Goal reached! Set the next one',
      saveFail: 'Could not save. This device seems to be out of storage. Please export your data from Settings.', event: 'Event', sess: 'Sessions', sessNote: 'Keep separate lists for the same event, such as practice or a new cube.', sessMain: 'Main', sessNew: '+ New session', sessName: 'Name', sessDel: 'Delete this session', moveTo: 'Move to another session', memo: 'Note', sol: 'Solution',
      pickFile: 'Choose a file', csNone: 'No solves found to import', csFull: 'Not enough storage, so nothing was imported', holdPyr: 'Drag to turn ・ green front / blue right / red left / yellow bottom', holdFto: 'Drag to turn ・ Corner towards you, white top / green bottom / red right', holdSq1: 'Drag to turn ・ yellow top / white bottom / red front / green right', holdClk: 'Drag to turn ・ there are dials on the back too', flipView: 'Other side',
      fmTap: 'tap to write a solution', fmHint: "Use standard notation (R U2 F' Rw x). Rotations are not counted.", fmLeft: 'left', fmOk: 'Solved', fmBad: 'Not solved yet', fmRead: 'Unknown symbol', fmSave: 'Save', fmDnfAsk: 'Mark this scramble as DNF and move on?', fmNote: 'One hour is the usual limit. You can still save after it.' }
  };
  const unitJ = () => ev().moves ? '手' : '秒';
  const FN = {
    ja: { prevRec: v => `前の記録 ${v}`, pbSay: (t, d) => `自己ベスト ${t}${d ? `、${d} ${unitJ()}更新` : ''}`, spGap: (n, d) => `いちばんムラがあるのは ${n}。調子のいいときより、平均で ${d} 秒おそくなっています。`, spN: k => `${k} 回ぶん`, xmasLeft: k => `あと ${k} 日`, solves: k => `${k} 回`, days: k => `${k} 日`, drilled: k => `${k} 問`, timed: (n, a, k) => `${n} 回 ・ 平均 ${a}（直近 ${k} 回）`, inARow: k => `${k} 連続成功`, problem: k => `問題 ${k}`, shortest: k => `最短 ${k} 手`,
      rndFromKnown: k => `覚えた ${k} ケースから`, rndThis: (t, a, n) => `今回 ${t} ・ 平均 ${a}（${n} 回）`, rightAns: t => `正解  ${t} 秒`, wrongAns: n => `不正解 → ${n}`, secs: t => `${t} 秒`,
      past: (a, t) => `${a}の自分 ${t}`, faster: d => `${d} 秒 速くなった！`, slower: d => `${d} 秒 およばず`, sub: g => `${g} ${unitJ()}を切る`, goalHit: (g, k) => k === 'single' ? `${g} ${unitJ()}切り、達成！` : `${k} でも ${g} ${unitJ()}切り！`, impInfo: (n, d) => `${n} 件の記録が入っています${d ? `（最後は ${d}）` : ''}`, csSkip: n => `。読めない ${n} 件は飛ばしました`, csDone: (n, k, slim) => `${n} 件を読み込みました（新しい仕分け ${k}）${slim ? '。場所が足りないため、古い記録のスクランブルは省きました' : ''}`, sessDelAsk: n => n ? `この仕分けと、中の記録 ${n} 件を消しますか？ 元には戻せません。` : 'この仕分けを消しますか？', mv: n => `${n} 手`, under: (k, n) => `直近 ${n} 回のうち ${k} 回 切れた`, pbUp: d => ev().moves ? `前のベストより ${Math.round(d)} 手短い` : `前のベストより ${d} 秒速い`, remUp: (a, d) => `${a}の自分より ${d} 秒速い`, shareText: (t, pb) => `キュブルタイマーで${S.now.ev === '333' ? '' : ' ' + evName() + ' '}${pb ? '自己ベスト' : ''} ${t}${t.includes(':') ? '' : ' ' + unitJ()}！` },
    en: { prevRec: v => `Previous ${v}`, pbSay: (t, d) => `Personal best ${t}${d ? `, ${d} ${ev().moves ? 'fewer' : 'seconds faster'}` : ''}`, spGap: (n, d) => `${n} varies the most: on average ${d} s slower than on your good solves.`, spN: k => `${k} solves`, xmasLeft: k => `${k} ${k === 1 ? 'day' : 'days'} to go`, solves: k => `${k} solves`, days: k => `${k} d`, drilled: k => `${k} done`, timed: (n, a, k) => `${n} timed ・ mean ${a} (last ${k})`, inARow: k => `${k} in a row`, problem: k => `Problem ${k}`, shortest: k => `Best: ${k} moves`,
      rndFromKnown: k => `From your ${k} learned cases`, rndThis: (t, a, n) => `This ${t} ・ mean ${a} (${n})`, rightAns: t => `Right  ${t} s`, wrongAns: n => `Wrong → ${n}`, secs: t => `${t} s`,
      past: (a, t) => `You, ${a}: ${t}`, faster: d => `${d} s faster!`, slower: d => `${d} s short`, impInfo: (n, d) => `${n} solves in this file${d ? ` (latest ${d})` : ''}`, csSkip: n => `. Skipped ${n} that could not be read`, csDone: (n, k, slim) => `Imported ${n} solves (${k} new sessions)${slim ? '. Older scrambles were left out to save space' : ''}`, sessDelAsk: n => n ? `Delete this session and its ${n} solves? This cannot be undone.` : 'Delete this session?', sub: g => `Sub-${g}`, goalHit: (g, k) => k === 'single' ? `Sub-${g} reached!` : `Sub-${g} ${k}!`, mv: n => `${n} moves`, under: (k, n) => `${k} of the last ${n} were under`, pbUp: d => ev().moves ? `${Math.round(d)} moves off my best` : `${d} s off my best`, remUp: (a, d) => `${d} s faster than ${a}`, shareText: (t, pb) => `${S.now.ev === '333' ? '' : evName() + ' '}${pb ? 'New personal best' : 'Solved'}: ${t}${t.includes(':') ? '' : ev().moves ? ' moves' : ' s'} on Kyuburu Timer!` }
  };
  const THEMES = [['sumi', '墨', 'Sumi'], ['hai', '灰', 'Grey'], ['kami', '紙', 'Paper'], ['umi', '海', 'Sea'], ['mori', '森', 'Forest'], ['sakura', '桜', 'Sakura'], ['hoshi', '星', 'Stars']];
  // テーマごとのキューブの色 (白, 赤, 緑, 黄, 橙, 青)
  const STICKERS = {sumi: ["#dcd7ba", "#c34043", "#76946a", "#c0a36e", "#d27e5a", "#7e9cd8"], hai: ["#f4f4f5", "#e5383b", "#2fbf5b", "#ffd60a", "#ff8a1f", "#2f7bf6"], kami: ["#ffffff", "#c8382f", "#3f8f4a", "#e6b422", "#e07b28", "#2e5fa8"], umi: ["#f2fbff", "#ff6b5e", "#2fc49a", "#ffd166", "#ff9f43", "#3fb2ff"], mori: ["#f1eedc", "#c9443d", "#6fbf4a", "#e9c53b", "#e2853a", "#4f8fc9"], hoshi: ["#f3f5ff", "#f0566e", "#3fc79a", "#ffd97a", "#ff9d5c", "#5b8cff"], sakura: ["#fffafa", "#e0527a", "#8fbf7a", "#f5d76e", "#f6a56b", "#7fa8e0"]};
  const stickers = () => STICKERS[S.theme] || STICKERS.sumi;
  const wide = matchMedia('(min-width: 1100px)');   // 設定を左右 2 列に並べる幅
  const desk = matchMedia('(hover: hover) and (pointer: fine)');
  const colors = new Map();
  function applyTheme() {
    const theme = THEMES.some(t => t[0] === S.theme) ? S.theme : 'sumi';
    if (document.documentElement.dataset.theme !== theme) { document.documentElement.dataset.theme = theme; colors.clear(); }
    if (window.Sky) Sky.set(theme === 'hoshi'); if (window.Scene) Scene.set(theme);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  }
  const lang = () => S.lang || ((navigator.language || 'en').toLowerCase().startsWith('ja') ? 'ja' : 'en');
  const T = k => X[lang()][k] ?? D[lang()][k] ?? D.en[k] ?? k;
  const F = (k, ...a) => FN[lang()][k](...a);

  // ---- 数字 ----
  const eff = x => x.pen === 2 ? Infinity : x.t + (x.pen === 1 ? 2 : 0);
  // 最少手数は手数。平均のときだけ小数にする (練習の画面はいつもタイム)
  const fmt = t => ev().moves && U.view !== 3 && t != null && isFinite(t) ? (Number.isInteger(t) ? String(t) : t.toFixed(2)) : fmtT(t);
  function fmtT(t) {
    if (t == null || !isFinite(t)) return t === Infinity ? 'DNF' : '—';
    const c = Math.floor(t * 100 + 1e-6), m = Math.floor(c / 6000), s = ((c % 6000) / 100).toFixed(2);
    return m ? `${m}:${s.padStart(5, '0')}` : s;
  }
  const show = x => x.pen === 2 ? 'DNF' : fmt(eff(x)) + (x.pen === 1 ? '+' : '');
  // 直近 n 回の平均: 速いほうと遅いほうを 5% ずつ (切り上げ。ao5・ao12 は 1 回、ao50 は 3 回、ao100 は 5 回) 除く。DNF がそれより多ければ DNF。3 回のときは除かずに平均する (mo3)
  const n1 = () => ev().mean ? 3 : 5, aoName = n => n === 3 ? 'mo3' : 'ao' + n, trim = n => Math.ceil(n / 20);
  // 小さい順に並んだ n 回から
  const aoOf = v => { const k = trim(v.length), m = v.length - k; if (!isFinite(v[m - 1])) return Infinity; let s = 0; for (let i = k; i < m; i++) s += v[i]; return s / (m - k); };
  function ao(n, list = S.times) {
    if (list.length < n) return null;
    if (n === 3) return mean(list.slice(0, 3).map(eff));
    return aoOf(list.slice(0, n).map(eff).sort((a, b) => a - b));
  }
  // i 番目 (0 がいちばん新しい) の時点での、直近 n 回の平均
  const aoAt = (n, i) => i + n > S.times.length ? null : ao(n, S.times.slice(i, i + n));
  function bestAo(n, list = S.times) {
    let b = null; if (n > 3) {
      // 並べた窓を 1 回ずつずらす (毎回並べ直すと、記録が多いとき ao100 で遅い)
      const v = list.map(eff), w = v.slice(0, n).sort((p, q) => p - q), at = x => { let l = 0, r = w.length; while (l < r) { const m = (l + r) >> 1; if (w[m] < x) l = m + 1; else r = m; } return l; };
      for (let i = n; i <= v.length; i++) { const a = aoOf(w); if (isFinite(a) && (b == null || a < b)) b = a; if (i < v.length) { w.splice(at(v[i - n]), 1); w.splice(at(v[i]), 0, v[i]); } }
      return b;
    }
    for (let i = 0; i + n <= S.times.length; i++) { const v = aoAt(n, i); if (isFinite(v) && (b == null || v < b)) b = v; } return b; }
  const bestOf = () => { const v = S.times.map(eff).filter(isFinite); return v.length ? Math.min(...v) : null; };
  const mean = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  const dayOf = at => { const d = new Date(at * 1000); return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000 + 0.5); };
  const today = () => dayOf(Date.now() / 1000);
  // 記録の一覧の日付。今年のものは月日だけ。日時のない csTimer の記録 (2000 年にしてある) は「—」
  // 日付の字は、日ごとに 1 回だけ作って使い回す (toLocaleDateString は重く、記録の数だけ呼ぶと目に見えて遅い)
  const dayTexts = new Map();
  const dayText = at => {
    const d = new Date(at * 1000), y = d.getFullYear(); if (y < 2001) return '—';
    const old = y !== new Date().getFullYear(), k = `${lang()} ${old} ${y} ${d.getMonth()} ${d.getDate()}`; let s = dayTexts.get(k);
    if (s === undefined) dayTexts.set(k, s = d.toLocaleDateString(lang(), { ...(old ? { year: 'numeric' } : {}), month: 'numeric', day: 'numeric' }));
    return s;
  };
  const dateText = at => new Date(at * 1000).toLocaleString(lang(), { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  // 「3 か月前」のような言い方
  function ago(at) {
    const d = Math.max(1, Math.floor((Date.now() / 1000 - at) / 86400)), f = new Intl.RelativeTimeFormat(lang());
    return d < 14 ? f.format(-d, 'day') : d < 60 ? f.format(-Math.floor(d / 7), 'week') : d < 365 ? f.format(-Math.floor(d / 30.4), 'month') : f.format(-Math.floor(d / 365), 'year');
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* iPhone は振動できない */ } };

  // ---- 画面の状態 ----
  const U = { view: 0, sort: 0, range: 0, pstep: 1, pm: 0, pcase: Array(40).fill(0), kitAt: [], reveal: false, edit: false, modal: null, rnd: null, q: null, msg: '' };
  const R = { ph: 0, t0: 0, p0: 0, insp: false, i0: 0, skip: false, stopT: -1e9, pb: false, fresh: false, timer: 0, goal: '', lap: null };   // 計測: ph 0 待ち / 1 押している / 2 離せば始まる / 3 計測中
  const M = { ph: 0, t0: 0, val: null, id: '', timer: 0, stopT: -1e9 };                                                        // 練習の小さなタイマー
  const VW = { cv: { yaw: -38, pitch: 28 }, mcv: { yaw: -38, pitch: 28 } };
  let P = null;                                                                                                   // 手順の再生
  // 過去の自分と再戦: 前の再戦から 12 回以上あいたら、ときどき 1 日以上前のスクランブルを黙って出す。明かすのは解き終わってから
  let rem = null;
  const REM = { gap: 12, rate: 0.1, race: 1500 };
  function pickOld() {
    if (S.rem || ev().moves || S.times.length < REM.gap || S.times.slice(0, REM.gap).some(x => x.re) || Math.random() >= REM.rate) return null;
    const lim = Date.now() / 1000 - 86400, used = new Set(S.times.slice(0, 50).filter(x => x.at > lim || x.re).map(x => x.scr));
    const list = S.times.filter(x => x.at <= lim && typeof x.scr === 'string' && !x.re && isFinite(eff(x)) && !used.has(x.scr) && x.scr.length >= 12);
    return list.length ? pick(list) : null;
  }
  // スクランブルは貯めてある大会方式のものを使う。初めて開いた直後などで間に合わないときだけ、でたらめに回したものを出し、
  // 出してすぐ (2.5 秒以内) に大会方式のものが届いたら入れかえる
  let stand = 0, held = null;
  function fresh() { const s = Deck.take(S.now.ev); held = s; stand = !s && Deck.kindOf(S.now.ev) ? performance.now() : 0; return s || Z.scramble(S.now.ev); }
  Deck.listen((kind, s) => {
    if (!stand || kind !== Deck.kindOf(S.now.ev) || Daily.on(scr)) return false;
    const ok = performance.now() - stand < 2500 && hi === hist.length - 1 && !rem && !R.ph && !R.insp && !U.modal; stand = 0; if (!ok) return false;
    hist[hi] = scr = held = s; if (U.view === 0) render(); return true;
  });
  window.addEventListener('pagehide', e => { if (!e.persisted && held && held === scr && R.ph !== 3) { Deck.back(S.now.ev, held); held = null; } });
  function nextScr() { stand = 0; held = null; const o = pickOld(); if (!o) return fresh(); rem = { scr: o.scr, t: eff(o), at: o.at }; return o.scr; }
  let scr = nextScr();
  // スクランブルの履歴: 前のものに戻れる
  const hist = [scr]; let hi = 0;
  function moveScr(d) {
    if (d > 0) { hi++; if (hi >= hist.length) hist.push(fresh()); if (hist.length > 60) { hist.shift(); hi--; } }
    else if (hi > 0) hi--;
    scr = hist[hi];
  }
  function newScr() { hist.push(nextScr()); if (hist.length > 60) hist.shift(); hi = hist.length - 1; scr = hist[hi]; }
  // 種目や仕分けを切り替える
  function go(id) { S.cur = id; rem = null; scr = nextScr(); hist.splice(0, hist.length, scr); hi = 0; Object.assign(R, { fresh: false, pb: false, goal: '' }); U.goalEdit = false; save(); }
  const inspOn = () => S.insp && !ev().noInsp;
  const sessName = s => s.name || T('sessMain');
  let lock = null;

  // ---- 練習のデータ ----
  const STEPS = () => [T('cross'), 'F2L', 'OLL', 'PLL', 'OLL', 'PBL', T('stepPy'), T('stepSq1'), T('stepSq2'), T('stepSq3'), T('stepSq4'), ...Object.values(D.more).map(m => T(m.name))];
  const COLORS = ['var(--cyan)', 'var(--green)', 'var(--accent)', 'var(--purple)', 'var(--accent)', 'var(--purple)', 'var(--green)', 'var(--cyan)', 'var(--accent)', 'var(--green)', 'var(--purple)', ...Object.values(D.more).map(m => `var(${m.color})`)];
  const kitOf = (step = U.pstep) => D.kits.find(k => k.steps.includes(step));
  // 種目ごとの読み・回し・そろったかの判定。3×3 は cube.js、ほかは puzzles.js
  const THREE = { parse: C.parse, make: C.make, clone: C.clone, turn: C.turn, apply: C.apply, auf: ['', 'U', 'U2', "U'"] }, ENG = {};
  const more = (step = U.pstep) => D.more[step], rule = (c, step) => c.rule || more(step).rule;
  const eng = (step = U.pstep) => { const m = more(step); if (m) return ENG['s' + step] || (ENG['s' + step] = { ...Drills.engine(m.id), auf: m.auf ? Drills.engine(m.id).auf : [''] }); const e = kitOf(step).ev; return e === '333' ? THREE : ENG[e] || (ENG[e] = Z.engine(Z.EV[e].p)); };
  const cases = () => D.cases[U.pstep - 1];
  const gname = g => D[lang()][g] ?? D.en[g] ?? g;
  const cid = (i, step = U.pstep) => `${step}:${i}`;
  // かっこのくり返し (R U R' U')*3 をほどく
  const expand = a => { let s = String(a), p; do { p = s; s = s.replace(/\(([^()]*)\)\s*[*x×]?\s*(\d)/, (_, b, n) => Array(+n).fill(b).join(' ')); } while (s !== p); return s; };
  // その形で選べる手順: 標準、ほかの手順 (alt)、自分の手順。自分の手順がはじめからあるものと同じなら、重ねて出さない
  const algKey = toks => toks.map(t => t.t).join(' ');
  // 手順の一覧。最初からあるものも足したものも、同じように直せて、消せて、メモを書ける。
  // メモと「消した」は S.algx に、形と手順ごとに置く (at は書いた時刻。端末どうしで合わせるとき、あとのほうを採る)
  const algAt = (id, key) => (S.algx || []).find(n => n.id === id && n.a === key);
  function algMark(id, key, v) { const n = algAt(id, key); if (n) Object.assign(n, v, { at: Date.now() }); else S.algx = [...(S.algx || []), { id, a: key, ...v, at: Date.now() }]; }
  function algsAll(i, step = U.pstep) {
    const c = D.cases[step - 1][i], id = cid(i, step), l = [c, ...(c.alt || [])].map((x, k) => ({ id: x.id || String(k), k: x.k, text: x.a, toks: eng(step).parse(x.m) })); for (const x of l) x.key = algKey(x.toks);
    for (const m of S.myAlgs) if (m.id === id) { const toks = eng(step).parse(expand(m.a)), key = algKey(toks), same = l.find(x => x.key === key); if (same) same.mine = m; else l.push({ id: 'my:' + key, text: m.a, toks, key, own: true, src: m }); }
    for (const x of l) { const n = algAt(id, x.key); x.memo = n && n.memo != null ? n.memo : x.k ? pt(x.k + 'M') : ''; x.off = !x.own && !!(n && n.off); }
    return l;
  }
  function algsOf(i, step = U.pstep) { const l = algsAll(i, step), on = l.filter(x => !x.off); return on.length ? on : l.slice(0, 1); }
  // いま使う手順: 選んだもの → 自分の手順 → 標準
  const algOf = (i, step = U.pstep) => { const l = algsOf(i, step), p = (S.algSel || {})[cid(i, step)]; return l.find(x => x.id === p) || l.find(x => x.own || x.mine) || l[0]; };
  // 自分の手順が読めて、そのケースをそろえるか
  function algOK(text, i, step = U.pstep) {
    if (more(step)) { const g = eng(step), c = D.cases[step - 1][i], t = expand(text).trim(); return !!t && g.reads(t) && Drills.done(g, rule(c, step), g.apply(g.make(c.s), g.parse(t))); }
    if (kitOf(step).ev === 'sq1') { const g = eng(step), c = D.cases[step - 1][i], ts = g.parse(text), s = g.make(c.s); if (!ts.length || /[^\d\s,()\/+-]/.test(text) || !g.fits(s, ts)) return false; g.apply(s, ts); return step < 9 ? g.done(s, c.g) : g.placed(s, step === 10); }
    const e = expand(text).replace(/[()\[\]]/g, ' ').trim(), g = eng(step), toks = g.parse(e);
    if (!toks.length || toks.length !== e.split(/\s+/).filter(Boolean).length) return false;
    const st = g.apply(g.make(D.cases[step - 1][i].s), toks); return g.id ? g.done(st, step === 4) : C.solvedTo(st, step);
  }
  // 練習を開いたとき、計測の種目が変わっていたら、その種目の練習に合わせる
  // 練習を初めて開くとき: 直近 30 日の記録がいちばん多い種目。なければ、または同じ数なら 3×3。あとは自分で選んだ種目のまま
  function followEv() {
    if (U.kitEv) return; U.kitEv = S.now.ev; const since = Date.now() / 1000 - 30 * 86400, n = {};
    for (const s of S.sess) { const ev = s.ev === '333oh' ? '333' : s.ev; n[ev] = (n[ev] || 0) + s.times.filter(x => x.at > since).length; }
    const top = Object.keys(n).reduce((a, b) => n[b] > (n[a] || 0) ? b : a, '333'), i = Math.max(0, D.kits.findIndex(k => k.ev === (D.near[top] || top))); U.near = D.near[top] ? top : ''; if (D.kits[i] !== kitOf()) U.pstep = U.kitAt[i] ?? D.kits[i].steps[i ? 0 : 1];
  }
  const ptOf = id => S.ptimes.filter(x => x.id === id);
  const last5 = id => mean(ptOf(id).slice(0, 5).map(x => x.t));

  // ---- 段階ごとのタイム ----
  // 記録の sp は、最後のほかの段階が終わった時点の秒数。段階それぞれにかかった秒数に直す (なければ null)。
  // 区切りは種目ごと (Puzzles.STAGES)。入れるかどうかも種目ごとに覚える (3×3 と片手は S.split、ほかは S.splits)
  const is3 = () => S.now.ev === '333' || S.now.ev === '333oh', stages = () => Z.STAGES[S.now.ev] || [], canSplit = () => stages().length > 0;
  const splitSaved = () => !!(is3() ? S.split : (S.splits || {})[S.now.ev]), splitOn = () => canSplit() && splitSaved(), setSplit = v => { if (is3()) S.split = v; else S.splits = { ...S.splits, [S.now.ev]: v }; save(); };
  const stName = k => stages()[k][lang() === 'ja' ? 0 : 1];
  // 直前の 1 本の段階を出すか。キューブで計った記録は、切り替えがオフでも出す
  const splitShown = () => splitOn() || Smart.has(S.times[0]);
  function parts(x) { const p = x && x.sp; if (!Array.isArray(p) || !p.length || p.length !== stages().length - 1) return null; const a = [0, ...p, x.t]; return a.every((v, i) => typeof v === 'number' && isFinite(v) && (!i || v >= a[i - 1])) ? stages().map((_, i) => a[i + 1] - a[i]) : null; }
  // 飛ばした OLL・PLL (0 秒か、要約で分かるもの)。平均・最速・いつもとの差には入れない
  const skipped = (x, p, k) => k > 0 && (p[k] < 0.005 || Smart.skipped(x, k));
  const partsIn = list => { const all = list.map(x => [x, parts(x)]).filter(v => v[1]); return stages().map((_, k) => all.filter(([x, p]) => !skipped(x, p, k)).map(v => v[1][k])); };
  const splitBar = p => { const all = p.reduce((a, b) => a + b, 0) || 1; return `<div class="spbar" aria-hidden="true">${p.map((v, i) => `<i style="--c:${COLORS[i]};width:${v / all * 100}%"></i>`).join('')}</div>`; };
  // 1 本ぶん。それより前の 12 回 (5 回以上あるとき) の平均との差もつける
  function splitRow(i) {
    const p = parts(S.times[i]); if (!p) return '';
    const past = partsIn(S.times.slice(i + 1).filter(x => isFinite(eff(x)) && parts(x)).slice(0, 12));
    return `<div class="splits${S.times[i].re ? ' race' : ''}">${splitBar(p)}<div class="spcols"${p.length === 4 ? '' : ` style="--n:${p.length}"`}>${p.map((v, k) => { const skip = skipped(S.times[i], p, k), d = !skip && past[k].length >= 5 ? v - mean(past[k]) : null; return `<div style="--c:${COLORS[k]}"><b>${stName(k)}</b><span>${fmt(v)}</span>${skip ? `<small>${is3() && k < 2 ? '—' : lang() === 'ja' ? 'スキップ' : 'skipped'}</small>` : d == null ? '' : Math.abs(d) < 0.005 ? '<small>±0.00</small>' : `<small class="${d <= 0 ? 'good' : ''}">${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}</small>`}</div>`; }).join('')}</div></div>`;
  }
  function splitCard() {
    if (!canSplit()) return '';
    const data = statsData(), list = data.map(parts).filter(Boolean), cols = partsIn(data);
    if (!list.length) return splitOn() ? `<div class="card"><div class="label">${T('sp')}</div><div class="small muted" style="margin-top:4px">${T('spNone')}</div></div>` : '';
    const m = cols.map(l => l.length ? mean(l) : 0), all = m.reduce((a, b) => a + b, 0) || 1;
    // ムラ: 平均と、速いほうから 4 分の 1 の平均との差
    const gap = m.map((v, k) => cols[k].length ? v - mean([...cols[k]].sort((a, b) => a - b).slice(0, Math.ceil(cols[k].length / 4))) : 0), g = gap.indexOf(Math.max(...gap));
    return `<div class="card"><div class="row"><div class="label grow">${T('sp')}</div><span class="small muted">${F('spN', list.length)}</span></div>${splitBar(m)}
      <div class="sptable"><span></span><b>${T('spMean')}</b><b>${T('spShare')}</b><b>${T('spBest')}</b>${m.map((v, k) => `<span style="color:${COLORS[k]}">${stName(k)}</span><i>${fmt(v)}</i><i>${Math.round(v / all * 100)}%</i><i>${cols[k].length ? fmt(Math.min(...cols[k])) : '—'}</i>`).join('')}</div>
      ${list.length >= 8 && gap[g] >= 0.05 ? `<div class="row" style="margin-top:10px"><div class="grow small">${F('spGap', stName(g), gap[g].toFixed(2))}</div>${stages()[g][2] == null ? '' : `<button class="pill" data-a="spGo" data-i="${stages()[g][2]}" style="--c:${COLORS[g]}">${T('spGo')}</button>`}</div>` : ''}</div>`;
  }

  // 分析やグラフから練習の手順へ飛んだときの、元の場所。練習を見ている間だけ使い、閉じるか「戻る」で同じ位置へ帰る
  const from = () => U.view === 3 && U.from || null;
  function leaveFor(direct) {
    const m = U.modal && U.modal.type === 'review' ? U.modal : null; if (U.view === 3 && !m) return;
    U.from = { view: U.view, x: m && S.times[m.i], open: m && m.open, smooth: m && m.smooth, my: $('#modal').scrollTop, vy: $('#view').scrollTop, wy: scrollY, d: depth(), direct };
  }
  function goFrom() {
    const f = U.from, i = f.x ? S.times.indexOf(f.x) : -1; U.from = null;
    U.view = f.view; U.edit = false; U.modal = null; setP(); render(); $('#view').scrollTop = f.vy; scrollTo(0, f.wy);
    if (i >= 0) { ACT.review(i); if (U.modal) { Object.assign(U.modal, { open: f.open, smooth: f.smooth }); renderModal(); paint(); $('#modal').scrollTop = f.my; } }
  }
  const backBtn = () => from() ? `<button class="pill from" data-a="goFrom" style="--c:var(--accent)">‹ ${from().x ? (lang() === 'ja' ? '分析に戻る' : 'Analysis') : (lang() === 'ja' ? 'グラフに戻る' : 'Stats')}</button>` : '';

  // ---- 描く ----
  const TABS = [0, 1, 2, 3], ORDER = [0, 1, 2, 3, 4];   // 下に並べる画面。4 (今日の 1 問) は右上のボタンから開く
  // 中身を入れ替えると、iPhone ではスクロールが上に戻る。同じ画面の描き直しなら、入れ替える前の位置に戻す
  let lastView = -1;
  const stay = (el, y) => { if (Math.abs(el.scrollTop - y) > 1) el.scrollTop = y; };
  const mKey = () => U.modal ? [U.modal.type, U.modal.type === 'settings' ? U.set : '', U.modal.stops ? 's' + U.modal.stops.i : ''].join('|') : '';
  function render() {
    const same = lastView === U.view && !U.swapping, page = document.scrollingElement, y = [$('#view').scrollTop, page.scrollTop, $('#modal').scrollTop], mk = $('#modal').dataset.key; lastView = U.view;
    const before = [marks($('#tabs'), true), marks($('#view'), true)];
    document.documentElement.lang = lang(); applyTheme(); H.sync();
    const play = U.view === 0 && Daily.on(scr), day = $('#daybtn');
    $('#title').innerHTML = T('app').replace('タイマー', '<wbr>タイマー');
    $('#pick').innerHTML = play ? Daily.bar() : U.view < 3 ? evChip() : '';
    day.textContent = Daily.tab(); day.hidden = play; day.className = U.view === 4 ? 'on' : Daily.did() ? 'did' : '';
    $('#cancel').textContent = T('stopInsp');
    $('#tabs').innerHTML = TABS.map(i => `<button data-a="tab" data-i="${i}" class="${i === U.view ? 'on' : ''}">${T(['timer', 'times', 'stats', 'practice'][i])}</button>`).join('') + (U.view === 0 ? keyHelp() : '');
    $('#view').classList.remove('fade');   // すべり込む動きは、画面を移った 1 回だけ (swap が付け直す)
    const tree = $('#xtree'); $('header').append(tree);   // 描き直しで消えないよう、いったん見出しへ戻す
    document.body.classList.toggle('long', U.view > 0);   // iPhone のホーム画面用: 計測のほかは、ページごと送る
    $('#view').innerHTML = [vTimer, vTimes, vStats, vPractice, Daily.view][U.view]();
    if (U.view === 0) $(innerWidth < 860 ? '.note' : '.ring').append(tree);   // 広い画面にはカードがないので、輪の左下に添える
    renderModal();
    paintIcons();
    paint();
    if (same) { stay($('#view'), y[0]); stay(page, y[1]); if (mk && mk === mKey()) stay($('#modal'), y[2]); }
    tick();
    // 動きは、描き終わってから始める (途中で場所を測ると、並べ直しが 2 回になる)
    switched($('#tabs'), before[0]); switched($('#view'), before[1], !U.swapping);
    rolls($('#view')); arrive(); lightKnown();
  }
  function renderModal() {
    const m = $('#modal'), open = m.classList.contains('on'), before = marks(m, true), y = m.scrollTop, key = mKey(), same = open && key && m.dataset.key === key;
    m.dataset.key = key;
    if (!U.modal) {
      // 閉じる: 中身を残したまま 0.12 秒で消える。その間も、下の画面の操作は受ける
      if (open && !calm.matches) { m.classList.replace('on', 'bye'); m.inert = true; setTimeout(gone, Draw.time('--t1')); }
      else if (!m.classList.contains('bye')) { m.classList.remove('on'); m.innerHTML = ''; }
      return;
    }
    gone(); m.classList.add('on');
    // どの画面も、上に題名と ✕ の帯を固定する。長い画面を下まで送らなくても閉じられる
    const k = U.modal && U.modal.type, sub = setSub() && U.set, side = sub ? [`<button class="x setback" data-a="setBack" aria-label="${lang() === 'ja' ? '設定に戻る' : 'Back to settings'}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></button>`, ''] : k && Smart.side(k);
    m.innerHTML = k ? `<div class="mtop${side ? ' stp-top' : ''}">${side ? side[0] : ''}<div class="h">${esc(Daily.titles[k] ? Daily.titles[k]() : Smart.titles[k] ? Smart.titles[k]() : { scr: T('scramble'), time: T('record'), settings: sub ? setName(sub) : T('settings'), news: nt('t'), guide: gt('t'), card: T('card'), sess: T('event'), kits: T('event'), fm: evName(), case: k === 'case' ? gname(cases()[U.pcase[U.pstep]].n) : '' }[k])}</div>${side ? side[1] : ''}${k === 'case' ? backBtn() : ''}${k === 'fm' ? '<span class="mono small" id="fmclock"></span>' : ''}<button class="x" data-a="close" aria-label="${T('close')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg></button></div><div class="sheet">${{ scr: mScr, time: mTime, settings: mSettings, news: mNews, guide: mGuide, card: mCard, sess: mSess, kits: mKits, fm: mFm, case: mCase, ...Daily.modals, ...Smart.modals }[k]()}</div>` : '';
    if (U.modal && U.modal.type === 'settings') { paint(); drawPeek(U.pkOld); U.pkOld = null; }
    if (U.modal && U.modal.type === 'card') drawCard();
    if (U.modal && U.modal.type === 'fm') checkFm();
    if (U.modal && U.modal.type === 'guide') drawGuide();
    if (U.modal && U.modal.type === 'dresult') Daily.draw();
    if (U.modal && U.modal.type === 'cube') Smart.draw();
    if (!open) Draw.enter(m, 0, 8);
    if (same) stay(m, y);
    switched(m, before); rolls(m); lightKnown();
  }
  // 閉じている途中の画面を片づける。何か操作されたら、すぐここへ
  function gone() { const m = $('#modal'); if (!m.classList.contains('bye')) return; m.classList.remove('bye'); m.inert = false; m.innerHTML = ''; }
  for (const k of ['pointerdown', 'keydown']) document.addEventListener(k, gone, true);

  // ---- 画面の動き (部品は draw.js) ----
  // 切りかえと下のタブの、選ばれている印の場所
  const marks = (root, measure) => new Map([...root.querySelectorAll('.chips, .seg, .words'), ...(root.id === 'tabs' ? [root] : [])].map(g => {
    const i = [...g.children].findIndex(x => x.classList.contains('on')); return [g.textContent, { g, i, boxes: !measure || i < 0 ? null : [...g.children].map(x => x.getBoundingClientRect()) }];
  }));
  // 描き直しのあと: 印は前の場所から滑って移る。画面の中の切りかえなら、その下の中身も入れかわる
  function switched(root, before, content) {
    for (const [key, { g, i }] of marks(root)) {
      const old = before.get(key); if (!old || old.i === i || !old.boxes || i < 0) continue;
      slideMark(g.children[i], old.boxes[old.i], old.boxes[i]);   // 行き先の場所も、描き直す前に測ったもの (並びは同じ)
      if (!content || root.id !== 'view') continue;
      let el = g; while (el.parentElement && !el.parentElement.classList.contains('stack')) el = el.parentElement;
      for (let x = el.nextElementSibling; x; x = x.nextElementSibling) Draw.enter(x, i > old.i ? 8 : -8);
    }
  }
  // 下線の印は ::after を、地の印は、滑る間だけ ::before に移して動かす
  function slideMark(el, from, to) {
    if (calm.matches) return;
    // ここでは場所を測らない (測ると並べ直しが増える)
    const bg = getComputedStyle(el).backgroundColor, line = bg === 'rgba(0, 0, 0, 0)' || el.parentElement.classList.contains('words');
    if (line) return void Draw.slide(el, from, '::after', false, to);
    const was = el.getAttribute('style'), group = el.parentElement; el.style.setProperty('--g', bg); el.classList.add('slide'); group.classList.add('sliding');
    const clean = () => { el.classList.remove('slide'); group.classList.remove('sliding'); was === null ? el.removeAttribute('style') : el.setAttribute('style', was); };
    Draw.slide(el, from, '::before', true, to).finished.then(clean, clean);
  }
  // 大きな数字が変わったら、前の値から数える。初めて出すときは、そのまま
  const ROLLS = '#view .note span, .sgrid i, .sum > div > span, #view .card > .big > span, .psteps small, .daily > .row > .pill, #modal .dcal + p';
  const shown = new Map();
  function rolls(root) {
    root.querySelectorAll(ROLLS).forEach(el => {
      if (el.closest('.sms-now')) return;   // 「最新」の数字は、1 本を移るときに別に数え上げる
      const p = el.parentElement, of = p.dataset.i ?? p.querySelector(':scope > b')?.textContent.replace('✓ ', '') ?? el.closest('.card')?.querySelector('canvas')?.id ?? el.closest('.sheet')?.querySelector('.dnav b')?.textContent;
      const key = [S.cur, U.view, p.className.split(' ')[0], of, [...p.children].indexOf(el)].join('|'), v = el.textContent, old = shown.get(key);
      shown.set(key, v); if (old !== undefined && old !== v) Draw.roll(el, old);
    });
  }
  // 新しいスクランブルと展開図は、入れかわって出る
  let lastScr = null;
  function arrive() {
    if (U.view !== 0) return;
    if (lastScr !== null && lastScr !== scr && !U.swapping) for (const q of ['.timer .scr', '#net']) Draw.enter($(q), (U.dir || 1) * 8);
    lastScr = scr; U.dir = 0;
  }
  // 覚えた数の目盛り: 初めて見たときは覚えた分が順に、そのあとは増えた分だけが灯る
  const litKnown = new Map();
  function lightKnown() {
    const seen = new Map();
    document.querySelectorAll('.kprog').forEach(el => {
      if (el.closest('.bye')) return;
      const k = el.dataset.k, on = [...el.querySelectorAll('i.on')], old = litKnown.get(k);
      Draw.light(on.filter(t => !old || !old.has(t.dataset.c))); seen.set(k, new Set(on.map(t => t.dataset.c)));
    });
    seen.forEach((v, k) => litKnown.set(k, v));
  }
  // うまくいったとき: el の所から、細い輪が 1 つ広がる
  function cheer(el, color, at = el && el.getBoundingClientRect()) { if (at) Draw.halo(at.left + at.width / 2, at.top + at.height / 2, css(color), { r0: 8, R: 30 }); }

  // いまの種目と仕分け。押すと切り替えの画面が出る
  const evChip = () => `<button class="evchip ${evName().length > 5 ? 'long' : ''}" data-a="sess"><canvas data-ev="${S.now.ev}"></canvas><div><b>${esc(evName())}</b>${S.now.name || S.sess.filter(s => s.ev === S.now.ev).length > 1 ? `<span>${esc(sessName(S.now))}</span>` : ''}</div><i>▼</i></button>`;
  const scrSize = s => { const n = s.split(/\s+/).length; return n > 75 ? 'xl' : n > 45 ? 'l' : n > 30 ? 'm' : ''; };
  // 計測の画面の下の切り替え。絵は計測の輪を小さくしたもの: 下見は 15 本の目盛り、段階ごとは 4 色の輪。押した直後だけ、時計回りに灯る
  const MODEPIC = {
    insp: Array.from({ length: 15 }, (_, k) => `<path d="M14 1.6V${k % 5 ? 4.6 : 5.8}" transform="rotate(${k * 24} 14 14)" style="--d:${k * 24}ms"/>`).join('') + '<text x="14" y="17.2" text-anchor="middle">15</text>',
    split: [[0, 0.19], [0.19, 0.6], [0.6, 0.82], [0.82, 1]].map(([a, z], k) => `<circle cx="14" cy="14" r="10.6" pathLength="100" stroke-dasharray="${((z - a) * 100 - 5).toFixed(1)} 100" transform="rotate(${(a * 360 - 81).toFixed(1)} 14 14)" style="--k:${COLORS[k]};--d:${k * 90}ms"/>`).join(''),
    cube: '<path d="M14 3L24 8.5V19.5L14 25L4 19.5V8.5Z"/><path d="M4 8.5L14 14L24 8.5M14 14V25"/>'
  };
  const modeSw = (a, on, t, more) => `<button class="sw${U.sw === a ? ' lit' : ''}" role="switch" aria-checked="${!!on}" data-a="${a}"${more ? ` aria-label="${more.label}"` : ''}><svg viewBox="0 0 28 28" aria-hidden="true">${MODEPIC[a]}</svg><span>${t}</span>${more ? more.html : ''}</button>`;
  function vTimer() {
    const a5 = ao(n1()), a12 = ao(12), b = bestOf(), last = S.times[0];
    const bt = is3() && Smart.usable(), sw = canSplit() ? modeSw('split', splitOn(), lang() === 'ja' ? '段階ごと' : 'Splits') : '';   // Bluetooth が使える端末だけ、キューブの入口を出す
    return `<div class="timer">
      <div class="top"><div class="scrnav" ${Daily.on(scr) ? 'hidden' : ''}><button data-a="scrMove" data-i="-1">‹ ${T('prevScr')}</button><button data-a="scrMove" data-i="1">${T('nextScr')} ›</button></div><button class="scr ${scrSize(scr)}" data-a="scr3d" style="display:block;width:100%">${scrHtml(scr)}</button>${Smart.liveOn() ? `<canvas id="live" data-a="scr3d" role="img" aria-label="${lang() === 'ja' ? '手もとのキューブ' : 'My cube'}"></canvas>` : `<canvas id="net" data-a="scr3d"${Smart.liveNone() ? ' hidden' : ''}></canvas>`}</div>
      <div class="pad"><div class="ring"><canvas id="ring"></canvas>${Smart.has(last) ? '<button id="sm-best" data-a="review" data-i="0" hidden></button>' : ''}<div id="ilabel"></div><div id="pbname" aria-hidden="true"></div><div id="clock"></div><div id="pbdiff"></div><div id="pbprev"></div><div id="hint"></div><div id="rem"></div></div></div>
      <div class="bottom">${R.fresh && splitShown() ? splitRow(0) : ''}
        <div class="pen">${R.fresh && last ? [T('ok'), '+2', T('dnf')].map((t, i) => ev().moves ? '' : `<button class="pill" data-a="pen" data-i="${i}" style="--c:${last.pen === i ? ['var(--accent)', 'var(--orange)', 'var(--red)'][i] : 'var(--muted)'};${last.pen === i ? 'font-weight:700' : ''}">${t}</button>`).join('') + `<button class="pill" data-a="discard">${T('discard')}</button>${R.pb ? `<button class="pill" data-a="card" data-i="0" style="--c:var(--yellow);font-weight:700">${T('card')}</button>` : ''}${Smart.button(0)}` : firstTime() ? `<button class="pill" data-a="guide" style="--c:var(--accent)">${gt('t')}</button>` : ''}</div>
        <div class="notes">
          <div class="note" style="--c:var(--blue)"><b>${aoName(n1()).toUpperCase()}</b><span>${fmt(a5)}</span></div>
          <div class="note" style="--c:var(--purple)"><b>AO12</b><span>${fmt(a12)}</span></div>
          <div class="note" style="--c:var(--accent)"><b>${T('best').toUpperCase()}</b><span>${fmt(b)}</span></div>
        </div>
        ${ev().noInsp && !sw ? '<div style="height:10px"></div>' : `<div class="modes${bt ? ' m3' : ''}">${ev().noInsp ? '' : modeSw('insp', S.insp, lang() === 'ja' ? 'インスペクション' : 'Inspection')}${sw}${bt ? modeSw('cube', Smart.on(), lang() === 'ja' ? 'キューブ' : 'Cube', Smart.battery()) : ''}</div>`}
      </div>
      <div class="side">${sidePanel(b)}</div>${Smart.timingCanvas()}</div>`;
  }

  // 広い画面で計測の右に出す: 現在と最高の成績、全記録の表 (その時点の ao5 / ao12 つき)、キー操作の早見
  // キー操作の案内。広い画面で、左のメニューの下に出す
  function keyHelp() {
    const k = (keys, label) => `<span><u>${keys.map(x => `<kbd>${x}</kbd>`).join('')}</u>${label}</span>`;
    return `<div class="keys">${k(['Space'], T('kStart'))}${k(['Esc'], T('kCancel'))}${k(['1'], 'OK')}${k(['2'], '+2')}${k(['3'], 'DNF')}${k(['Del'], T('kDel'))}${k(['←', '→'], T('kScr'))}</div>`;
  }
  function sidePanel(b) {
    const n = S.times.length, good = S.times.map(eff).filter(isFinite), hi = (v, best) => `<i class="${v != null && best != null && v === best ? 'hi' : ''}">${fmt(v)}</i>`;
    const rows = [[T('single'), n ? eff(S.times[0]) : null, b], [aoName(n1()), ao(n1()), bestAo(n1())], ['ao12', ao(12), bestAo(12)]];
    for (const k of [50, 100]) if (n >= k) rows.push(['ao' + k, ao(k), bestAo(k)]);
    return `<div class="sgrid"><span></span><b>${T('cur')}</b><b>${T('best')}</b>${rows.map(([l, c, bb]) => `<span>${l}</span>${hi(c, bb)}<i>${fmt(bb)}</i>`).join('')}
        <span>${T('mean')}</span><i>${fmt(mean(good))}</i><i style="color:var(--muted)">${F('solves', n)}</i></div>
      <div class="trow thead"><span>#</span><b>${T('timeL')}</b><i>${aoName(n1())}</i><i>ao12</i></div>
      <div class="tbody">${S.times.slice(0, 300).map((x, i) => `<button class="trow" data-a="time" data-i="${i}"><span>${n - i}</span><b style="color:${eff(x) === b ? 'var(--accent)' : x.pen === 2 ? 'var(--red)' : ''}">${show(x)}</b><i>${fmt(aoAt(n1(), i))}</i><i>${fmt(aoAt(12, i))}</i></button>`).join('')}</div>`;
  }

  function vTimes() {
    if (!S.times.length) return `<div class="row"><div class="h grow">${T('times')}</div></div><p class="muted" style="text-align:center;margin-top:60px">${T('noTimes')}</p>${Backup.on() ? '' : `<button class="btn" data-a="dMoveOpen" style="margin-top:28px">${Backup.t('restore')}</button>`}`;
    const b = bestOf(), idx = S.times.map((x, i) => i);
    if (U.sort) idx.sort((p, q) => eff(S.times[p]) - eff(S.times[q]));
    // キューブの手の控えがある記録には、分析を開く印 (きらめき) を重ねる。小さい星は、段階の自己最速が出た回
    const spark = Smart.sparkles();
    const mark = (i, x, html) => { if (!Smart.has(x)) return html; const s = spark(x); return `<div class="cellw">${html}<button class="cellmark" data-a="review" data-i="${i}" aria-label="${Smart.markLabel(show(x), s)}">${Smart.star(s)}</button></div>`; };
    const cell = (i, nd) => { const x = S.times[i]; return mark(i, x, `<button class="cell ${nd ? 'nd' : ''} ${eff(x) === b ? 'best' : ''} ${x.pen === 2 ? 'dnf' : ''} ${show(x).length > 7 ? 'long' : ''}" data-a="time" data-i="${i}"><b>${show(x)}</b><span>${dayText(x.at)}</span></button>`); };
    const list = idx.slice(0, 400), sum = [[T('best'), fmt(b)], [aoName(n1()).toUpperCase(), fmt(ao(n1()))], ['AO12', fmt(ao(12))], [T('count'), S.times.length]];
    let body = '';
    if (U.sort) body = `<div class="grid">${list.map(i => cell(i)).join('')}</div>`;
    else {   // 日ごとに見出しを付ける。回数と平均は、下で切れた日も 1 日ぶんで数える
      const by = new Map(); S.times.forEach((x, i) => { const k = dayText(x.at); by.has(k) ? by.get(k).push(i) : by.set(k, [i]); }); let left = 400;
      for (const is of by.values()) {
        if (left <= 0) break; const at = S.times[is[0]].at, good = is.map(i => eff(S.times[i])).filter(isFinite);
        const wd = dayText(at) === '—' ? '—' : new Date(at * 1000).toLocaleDateString(lang(), { ...(new Date(at * 1000).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }), month: 'numeric', day: 'numeric', weekday: 'short' });
        body += `<div class="day"><b>${wd}</b><span>${F('solves', is.length)}${good.length ? ` ・ ${T('mean')} ${fmt(mean(good))}` : ''}</span></div><div class="grid">${is.slice(0, left).map(i => cell(i, true)).join('')}</div>`; left -= is.length;
      }
    }
    return `<div class="stack">
      <div class="row"><div class="h">${T('times')}</div><div class="grow"></div><div class="chips">${[T('byDate'), T('byTime')].map((t, i) => `<button class="chip ${U.sort === i ? 'on' : ''}" data-a="sort" data-i="${i}">${t}</button>`).join('')}</div></div>
      <div class="sum ${sum.some(x => String(x[1]).length > 6) ? 'long' : ''}">${sum.map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('')}</div>
      ${Backup.card()}${body}
    </div>`;
  }

  function statsData() {
    let list = S.times.filter(x => isFinite(eff(x)));
    if (U.range === 1) list = list.slice(0, 100);
    if (U.range === 2) list = list.filter(x => dayOf(x.at) === today());
    return list.slice().reverse();
  }
  function vStats() {
    const t = today(), days = new Set(S.times.map(x => dayOf(x.at)));
    let streak = 0; for (let d = days.has(t) ? t : t - 1; days.has(d); d--) streak++;
    const b = bestOf(), since = b == null ? null : S.times.findIndex(x => eff(x) === b);
    // キューブで計った記録があるときだけ、「タイム | 解き方」の切りかえが出る
    const an = Smart.stats();
    if (an && an.body) return `<div class="stack"><div class="row"><div class="h">${T('stats')}</div><div class="grow"></div>${an.chips}</div>${an.tabs}${an.body}</div>`;
    const { per } = days14();
    return `<div class="stack trend">
      <div class="row"><div class="h">${T('stats')}</div><div class="grow"></div><div class="chips">${[T('all'), T('last100'), T('today')].map((x, i) => `<button class="chip ${U.range === i ? 'on' : ''}" data-a="range" data-i="${i}">${x}</button>`).join('')}</div></div>${an ? an.tabs : ''}
      ${growCard()}
      ${aoCard()}
      <div class="notes">
        <div class="note" style="--c:var(--green)"><b>${T('today')}</b><span>${F('solves', S.times.filter(x => dayOf(x.at) === t).length)}</span></div>
        <div class="note" style="--c:var(--orange)"><b>${T('streak')}</b><span>${F('days', streak)}</span></div>
        <div class="note" style="--c:var(--accent)"><b>${T('sincePb')}</b><span>${since == null ? '—' : since === 0 ? T('todayBang') : F('solves', since)}</span></div>
      </div>
      ${rateCard()}
      ${goalCard()}
      ${splitCard()}
      <div class="card"><div class="label" style="margin-bottom:8px">${T('daily')}${per > 1 ? ` ・ ${gx().per(per)}` : ''}</div><canvas id="bars" style="width:100%;height:90px"></canvas></div>
    </div>`;
  }

  // ---- 伸びのグラフ ----
  // 上: ふだんの実力 (太い線)、タイムの幅 (縦の線)、自己ベスト (金の点と階段)。下: 決めた秒数を切れた割合
  const GX = {
    ja: { grow: k => `最近の平均（${k} 回）`, avg: '平均', aos: '速い・遅い記録を除いた平均', up: d => `1 か月前より ${d} ${unitJ()}${ev().moves ? ' 少ない' : ' 速い'}`, lgAvg: k => `${k} 回の平均`, lgBar: 'タイムの幅', pb: '自己ベスト', nth: k => `${k} 回目`,
      rate: (g, k) => `${lim(g)}を切れた割合（最近の ${k} 回）`, next: (g, p) => `次の ${lim(g)}切りは、いま ${p}%`, per: k => `1 本 = ${k} 回` },
    en: { grow: k => `Recent average (${k})`, avg: 'Average', aos: 'Averages without the fastest and slowest', up: d => `${d} ${ev().moves ? 'fewer' : 's faster'} than a month ago`, lgAvg: k => `mean of ${k}`, lgBar: 'range', pb: 'Best', nth: k => `#${k}`,
      rate: (g, k) => `Solves under ${lim(g)} (last ${k})`, next: (g, p) => `Next, sub-${lim(g)}: ${p}% now`, per: k => `1 tick = ${k} solves` }
  };
  const lim = g => !ev().moves && g >= 60 ? fmt(g).replace(/\.\d+$/, '') + (lang() === 'ja' ? ' ' : '') : lang() === 'ja' ? `${g} ${unitJ()}` : g;
  const gx = () => GX[lang()] || GX.en;
  const span = n => Math.min(50, Math.max(5, Math.round(n / 6)));
  // i 回目までの、直近 N 回の f の平均。はじめは N の半分がたまってから
  function rolling(v, N, f = x => x) { let sum = 0; const o = []; v.forEach((x, i) => { sum += f(x); if (i >= N) sum -= f(v[i - N]); o.push(i + 1 >= N / 2 ? sum / Math.min(i + 1, N) : null); }); return o; }
  // その時点での自己ベストだった記録 (いちばん最初の 1 回は数えない)
  function pbSet() { let b = Infinity; const o = new Set(); for (let i = S.times.length - 1; i >= 0; i--) { const t = eff(S.times[i]); if (t < b) { if (b < Infinity) o.add(S.times[i]); b = t; } } return o; }
  function growCard() {
    const v = statsData().map(eff), n = v.length, L = gx();
    if (n < 2) return `<div class="card"><p class="muted small" style="text-align:center;margin:40px 0">${T('needTwo')}</p></div>`;
    const k = Math.min(100, n), r1 = x => ev().moves ? x.toFixed(1) : x >= 60 ? fmt(x).slice(0, -1) : x.toFixed(1), b = mean(v.slice(-k));
    // 1 か月前の時点での、同じ数え方の平均。速くなっているときだけ添える (今日だけを見ているときは比べない)
    const ago = U.range === 2 ? [] : S.times.filter(x => x.at > 1e9 && x.at < Date.now() / 1000 - 30 * 86400 && isFinite(eff(x))).slice(0, k).map(eff), d = ago.length >= 5 ? +(mean(ago).toFixed(1) - b.toFixed(1)).toFixed(1) : 0;
    return `<div class="card grow1"><div class="small muted">${L.grow(k)}</div><div class="big"><span>${r1(b)}</span>${d > 0 ? `<em>${L.up(d.toFixed(1))}</em>` : ''}</div>
        <canvas id="chart" role="img" aria-label="${L.grow(k)} ${r1(b)}"></canvas>
        <div class="lg small muted"><span><b style="background:var(--blue)"></b>${L.lgAvg(span(n))}</span><span><b class="v"></b>${L.lgBar}</span><span><b class="d"></b>${L.pb}</span></div></div>`;
  }
  // 直近の平均と、その最高。回数が足りない行は出さない
  // 年末年始 (12/31〜1/7) だけ、その間に計った分から 108 回の平均も出す (煩悩ソルブ)。届くまでは進みを出す。期間の外なら null
  function joya() {
    const d = new Date(), k = (d.getMonth() + 1) * 100 + d.getDate(); if (k !== 1231 && k > 107) return null;
    const y = d.getFullYear() - (k === 1231 ? 0 : 1), a = new Date(y, 11, 31) / 1000, b = new Date(y + 1, 0, 8) / 1000; return S.times.filter(x => x.at >= a && x.at < b);
  }
  function aoCard() {
    const l = [n1(), 12, 50, 100].filter(k => S.times.length >= k); if (!l.length) return '';
    const row = (k, t) => { const c = ao(k, t), b = bestAo(k, t); return `<span>${aoName(k)}</span><i${b != null && c === b ? ' class="hi"' : ''}>${fmt(c)}</i><i>${fmt(b)}</i>`; };
    const j = joya(), jr = !j || !j.length ? '' : j.length < 108 ? `<span>ao108</span><i>${j.length} / 108</i><i>—</i>` : row(108, j);
    return `<div class="card aocard"><div class="label">${gx().aos}</div><div class="aotable"><span></span><b>${T('cur')}</b><b>${T('best')}</b>${l.map(k => row(k)).join('')}${jr}</div></div>`;
  }
  // 区切り: 目標があればその秒数。なければ、最近の半分以上で切れている、きりのいい秒数
  function cut(v) {
    const r = v.slice(-100), k = r.length, m = r.slice().sort((a, b) => a - b)[r.length >> 1], st = goalStep(m), g = S.goal || (Math.floor(m / st) + 1) * st, rt = (a, g) => Math.round(a.filter(t => t < g).length / a.length * 100);
    const s1 = goalStep(g), nx = +((Math.ceil(g / s1 - 1e-9) - 1) * s1).toFixed(1); return { g, k, b: rt(r, g), nx, np: rt(r, nx) };
  }
  function rateCard() {
    const v = statsData().map(eff); if (v.length < 20) return '';
    const c = cut(v), L = gx();
    return `<div class="card grow1"><div class="small muted">${L.rate(c.g, c.k)}</div><div class="big"><span>${c.b}%</span></div><canvas id="rate" role="img" aria-label="${L.rate(c.g, c.k)} ${c.b}%"></canvas>${c.nx > 0 ? `<div class="small muted" style="margin-top:6px">${L.next(c.nx, c.np)}</div>` : ''}</div>`;
  }

  // ---- 目標 ----
  const goalStep = g => ev().moves ? 1 : g <= 10 ? 0.5 : g <= 30 ? 1 : g <= 120 ? 5 : 10;
  // 最初の候補: ふだんの平均より少し速い、きりのいい秒数
  function goalGuess() { const m = mean(S.times.slice(0, 50).map(eff).filter(isFinite)); if (m == null) return ev().moves ? 40 : { 222: 15, pyram: 15, skewb: 15, clock: 15, 333: 60, '333oh': 90 }[S.now.ev] || 180; const v = m * 0.92, st = goalStep(v); return Math.max(st, Math.floor(v / st) * st); }
  // 単発 → ao5 → ao12 の順に切っていく
  const goalSteps = () => [['single', bestOf()], [aoName(n1()), bestAo(n1())], ['ao12', bestAo(12)]].map(([k, v]) => ({ k, v, ok: v != null && v < S.goal }));
  function goalCard() {
    if (!S.goal) return `<div class="card row"><div class="grow small muted">${T('goalHint')}</div><button class="pill" data-a="goalSet" style="--c:var(--accent)">${T('setGoal')}</button></div>`;
    if (U.goalEdit) return `<div class="card"><div class="label">${T('goal')}</div><div class="row goal-edit"><button class="btn" data-a="goalStep" data-i="-1" aria-label="-">−</button><b class="mono">${F('sub', S.goal)}</b><button class="btn" data-a="goalStep" data-i="1" aria-label="+">＋</button></div>
      <div class="row"><button class="btn grow" data-a="goalOff">${T('noGoal')}</button><button class="btn main grow" data-a="goalDone">${T('done')}</button></div></div>`;
    const st = goalSteps(), rec = S.times.slice(0, 50), k = rec.filter(x => eff(x) < S.goal).length, all = st.every(x => x.ok);
    return `<div class="card" style="--c:var(--accent)"><div class="row"><div class="grow"><span class="label">${T('goal')}</span><div class="h">${F('sub', S.goal)}</div></div><button class="pill" data-a="goalEdit">${T('edit')}</button></div>
      <div class="notes" style="margin:10px 0 12px">${st.map(x => `<div class="note" style="--c:var(${x.ok ? '--green' : '--muted'})"><b>${x.ok ? '✓ ' : ''}${x.k === 'single' ? T('single') : x.k.toUpperCase()}</b><span>${fmt(x.v)}</span></div>`).join('')}</div>
      <div class="bar"><i style="width:${rec.length ? k / rec.length * 100 : 0}%"></i></div><div class="small muted" style="margin-top:6px">${all ? `<b style="color:var(--green)">${T('goalAll')}</b> ・ ` : ''}${F('under', k, rec.length)}</div></div>`;
  }

  function miniTimer(id, color) {
    const list = ptOf(id), b = list.length ? Math.min(...list.map(x => x.t)) : null;
    return `<div class="mt" data-id="${id}" style="--c:${color}"><div class="mt-time">${M.id === id && M.val != null ? fmt(M.val) : '0.00'}</div><div class="small muted mt-hint">${T('holdStart')}</div></div>
      <div class="row small muted"><span class="grow">${list.length ? F('timed', list.length, fmt(last5(id)), Math.min(5, list.length)) : T('notTimed')}</span><span style="color:var(--accent)">${b == null ? T('noBest') : '★ ' + fmt(b)}</span>${M.id === id && M.val != null ? `<button class="pill" data-a="mtDel">${T('delLast')}</button>` : ''}</div>`;
  }
  const playText = () => P && P.playing ? '❚❚' : P && P.toks.length && P.i >= P.toks.length ? '↺ ' + pt('first') : T('playIt');
  // 再生・停止・1 手送りでは、ボタンの字とキューブだけを書き直す。画面を作り直すと、iPhone でスクロールが動く
  function replayed() {
    const l = document.querySelectorAll('[data-a="play"]'); if (!l.length) return render0();
    l.forEach(b => { b.textContent = playText(); }); paintPlay();
  }
  function playRow() {
    const n = P ? P.toks.length : 0, i = P ? P.i : 0;
    return `<div class="row"><button class="btn soft grow" data-a="play">${playText()}</button>
      <button class="pill" data-a="stepB">◀</button><span class="mono small" id="pstat" style="min-width:52px;text-align:center">${i} / ${n}</span><button class="pill" data-a="stepF">▶</button></div>
      <div class="paces" role="group" aria-label="${pt('pace')}"><span>${pt('pace')}</span>${PACES.map(v => `<button class="${v === pace() ? 'on' : ''}" aria-pressed="${v === pace()}" data-a="pace" data-v="${v}">${v}×</button>`).join('')}</div>`;
  }
  // 再生の速さ。選んだものは、どの再生でも使い、次に開いたときも残る
  const PACES = [0.25, 0.5, 1, 2], pace = () => PACES.includes(S.pace) ? S.pace : 1;
  // 長い手順は / のあとで折り返す
  const algText = s => esc(s).replace(/\//g, '/<wbr>');
  const algHtml = toks => toks.map((t, k) => `<span data-k="${k}">${esc(t.t)}</span>`).join(' ');

  // 練習の画面だけで使う言葉
  const PT = { ja: { list: '一覧', open: '押すと、動き・手順・タイム計測が開きます', first: '最初に戻す', pace: '速さ', fast: '数字はいちばん速いタイム', inDrill: '練習', inSolve: '実戦', tips: '練習のコツ', stop: 'どこを押しても止まります', cancel: 'やめる', prev: '前の形', next: '次の形', know: '覚えた', tick: '✓ 覚えた', cross: '7 手以内', dim: '関係する色だけ', std: '標準', own: '自分の手順', add: '手順を足す', addT: '足す手順（いまの手順は残ります）', fix: '直す・メモ', fixT: '手順を直す', memo: 'メモ', memoPh: '使いどころ、気をつける所など', goneBack: n => `最初からあった手順を戻す（${n}）`, same3M: "出だしを 37〜41 で R U' R' にそろえる", backM: '後ろに入れる。次のペアが見やすい', frontM: '前に入れる。最後のペアや、右後ろが空いているときに', otherM: '', del: '消す', delAsk: 'この手順を消しますか？ ほかの手順は残ります。', more: n => `ほかの手順 ${n}`, fold: 'たたむ', mv: n => `${n} 手`, avg: t => `平均 ${t}` },
    en: { list: 'All cases', open: 'Tap a case for its moves, animation and timer', first: 'Back to start', pace: 'Speed', fast: 'Fastest time for each case', inDrill: 'Practice', inSolve: 'Solves', tips: 'Practice tips', stop: 'Tap anywhere to stop', cancel: 'Cancel', prev: 'Previous case', next: 'Next case', know: 'Mark as learned', tick: '✓ Learned', cross: '7 moves', dim: 'Key pieces only', std: 'Standard', own: 'My own', add: 'Add', addT: 'New algorithm (the others are kept)', fix: 'Edit / note', memo: 'Note', memoPh: 'When to use it, what to watch for…', goneBack: n => `Bring back the original algorithms (${n})`, same3M: "37–41 all begin with R U' R'", backM: 'Insert at the back: easier to see the next pair', frontM: 'Insert at the front: for the last pair, or when back right is empty', otherM: '', fixT: 'Edit my algorithm', del: 'Delete', delAsk: 'Delete this algorithm? The others stay.', more: n => `Other ways ${n}`, fold: 'Fold', mv: n => `${n} moves`, avg: t => `mean ${t}` } };
  const pt = k => (PT[lang()] || PT.en)[k];

  // 覚えた数の目盛り: 1 本 = 1 つの形 (60 を超えるときは数個ずつまとめる)。並びは一覧と同じ
  function knownTicks() {
    const ids = byGroup().flatMap(x => x[1]), on = i => S.known.includes(cid(i)), per = Math.ceil(ids.length / 60), ticks = [];
    for (let k = 0; k < ids.length; k += per) ticks.push(ids.slice(k, k + per));
    return `<div class="kprog" data-k="${U.pstep}" role="img" aria-label="${pt('know')} ${ids.filter(on).length} / ${ids.length}" style="--c:${COLORS[U.pstep]}">${ticks.map(l => `<i class="${l.every(on) ? 'on' : ''}" data-c="${l[0]}"></i>`).join('')}</div>`;
  }
  // 上から、種目 → 段階 (覚えた数つき) → 練習のしかた → 中身
  function vPractice() {
    const kit = kitOf(), near = D.near[U.near] === kit.ev ? U.near : '', tag = near || kit.ev, got = i => more(i) && more(i).quiz ? ckMean(i) : i ? `${D.cases[i - 1].filter((_, k) => S.known.includes(cid(k, i))).length} / ${D.cases[i - 1].length}` : pt('cross');
    let h = `<div class="stack" style="--c:${COLORS[U.pstep]}">${from() && !from().direct ? `<div>${backBtn()}</div>` : ''}<div class="row kits"><div class="h grow">${T('practice')}</div><button class="evchip" data-a="kits" aria-haspopup="dialog"><canvas data-ev="${tag}"></canvas><div><b>${Z.EV[tag][lang()]}</b></div><i>▼</i></button></div>
      <div class="seg psteps">${kit.steps.map(i => `<button class="${U.pstep === i ? 'on' : ''}" style="--c:${COLORS[i]}" data-a="pstep" data-i="${i}">${STEPS()[i]}<small>${got(i)}</small></button>`).join('')}</div>${U.pstep && !(more() && more().quiz) ? knownTicks() : ''}${near ? `<div class="small muted">${T('near' + near)}</div>` : ''}`;
    if (U.pstep >= 2 && !(more() && more().quiz)) h += `<div class="words pmodes">${[pt('list'), T('mRandom'), T('mQuiz')].slice(0, U.pstep === 3 ? 3 : 2).map((t, i) => `<button class="${pm() === i ? 'on' : ''}" data-a="pm" data-i="${i}">${t}</button>`).join('')}</div>`;
    if (kit.flow && pm() === 0) h += `<details class="card flow" data-k="flow" ${U.flow ? 'open' : ''}><summary>${T('kitFlow')}</summary><ol>${kit.flow.map(k => `<li>${T(k)}</li>`).join('')}</ol></details>`;
    h += U.pstep === 0 ? vCross() : more() && more().quiz ? vClock() : pm() === 0 ? Smart.weak(U.pstep) + vLearn() : pm() === 1 ? vRandom() : vQuiz();
    const dr = D.drills[U.pstep] || [];
    if (pm() === 0 && dr.length) h += `<details class="card flow" data-k="tips" ${U.tips ? 'open' : ''}><summary>${pt('tips')}</summary>${dr.map(([t, x]) => `<div style="margin-top:10px"><b>${esc(T(t))}</b><div class="small muted">${esc(T(x))}</div></div>`).join('')}</details>`;
    return h + '</div>';
  }
  const pm = () => U.pstep < 2 || more() && more().quiz ? 0 : U.pstep === 3 ? U.pm : Math.min(U.pm, 1);

  // 一覧: 仲間ごとに、絵・名前・いちばん速いタイム。押すと 1 つの形の画面 (mCase) が開く
  const byGroup = () => D.groups[U.pstep - 1].map(g => [g, cases().map((_, k) => k).filter(k => cases()[k].g === g)]).filter(x => x[1].length);
  function vLearn() {
    // スマートキューブの記録があるときだけ、数字を練習と実戦で切り替えられる
    const fast = Smart.fastest(U.pstep), real = fast && U.real;
    return (fast ? `<div class="row"><div class="small muted grow">${pt('fast')}</div><div class="seg src" role="group" aria-label="${pt('fast')}">${[pt('inDrill'), pt('inSolve')].map((t, i) => `<button class="${i === +!!real ? 'on' : ''}" aria-pressed="${i === +!!real}" data-a="src" data-i="${i}">${t}</button>`).join('')}</div></div>` : `<div class="small muted">${pt('open')}</div>`) + byGroup().map(([g, ids]) => `<div><div class="label" style="margin-bottom:6px">${esc(gname(g))}</div><div class="cases${U.pstep > 6 && U.pstep < 11 || more() && more().blind ? ' two' : more() && more().id === 'fto' ? ' tall' : ''}">${ids.map(k => {
      const b = ptOf(cid(k)), on = S.known.includes(cid(k)); return `<button class="case ${on ? 'known' : ''}" data-a="case" data-i="${k}"><canvas data-case="${k}"></canvas><b>${esc(gname(cases()[k].n).replace(/^(F2L|OLL) /, ''))}</b><small>${real ? fast.has(k) ? fmt(fast.get(k)) : '' : b.length ? fmt(Math.min(...b.map(x => x.t))) : ''}</small>${on ? '<i>✓</i>' : ''}</button>`;
    }).join('')}</div></div>`).join('');
  }
  // 1 つの形: 絵と動き、手順、タイム。‹ › で一覧の順にとなりへ移る
  function mCase() {
    // 使っている手順だけを出し、ほかは畳んでおく。開いて押すと替わる。タイムは手順ごとに分けて出す
    const opts = algsOf(U.pcase[U.pstep]), now1 = algOf(U.pcase[U.pstep]).id, one = x => {
      const l = ptOf(cid(U.pcase[U.pstep])).filter(p => p.a === x.key).slice(0, 5), on = x.id === now1;
      return `<button class="${on ? 'on' : ''}" role="radio" aria-checked="${on}" data-a="algPick" data-v="${esc(x.id)}"><span class="alg" ${on ? 'id="algline"' : ''}>${on ? algHtml(x.toks) : esc(x.key)}</span><span class="meta"><span class="memo">${esc(x.memo)}</span><small class="mono">${eng().slices ? T('slices').replace('%', eng().slices(x.toks)) : pt('mv')(x.toks.filter(t => !/^[xyz]/.test(t.t)).length)}${l.length ? ` ・ ${pt('avg')(fmt(mean(l.map(p => p.t))))}` : ''}</small></span></button>`;
    }, gone = algsAll(U.pcase[U.pstep]).filter(x => x.off).length;
    const i = U.pcase[U.pstep], c = cases()[i], a = algOf(i), known = S.known.includes(cid(i)), arrow = (d, t, p) => `<button class="cside" style="${d < 0 ? 'left' : 'right'}:-6px" data-a="caseMove" data-i="${d}" aria-label="${t}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg></button>`;
    let h = `<div class="stack mcase" style="--c:${COLORS[U.pstep]}"><div class="row"><div class="small muted grow">${esc(gname(c.g))}${c.h ? ` ・ ${T(c.h)}` : ''}</div>${canDim() ? `<button class="pill dimsw" role="switch" aria-checked="${!!S.dim}" data-a="dim"><i></i>${pt('dim')}</button>` : ''}</div>${Smart.caseLine(U.pstep, i)}
      <div style="position:relative"><canvas id="cv" class="cube drag" data-v="cv"></canvas>${arrow(-1, pt('prev'), 'M15 5L8 12L15 19')}${arrow(1, pt('next'), 'M9 5L16 12L9 19')}</div>
      ${Smart.drill(U.pstep, i) || `<div><div class="label">${T(kitOf().setup || 'setupHint')}</div><div class="alg muted" style="font-size:13px">${algText(c.s)}</div></div>`}`;
    if (U.edit) h += `<div><div class="label" style="margin-bottom:4px">${pt(U.edit === 'new' ? 'addT' : 'fixT')}</div><input id="algin" value="${esc(U.editVal ?? '')}" placeholder="${T('algHint')}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">
      <div class="small" id="algmsg" style="min-height:16px"></div><div class="label" style="margin:6px 0 4px">${pt('memo')}</div><textarea id="algmemo" maxlength="300" rows="3" placeholder="${pt('memoPh')}">${esc(U.memoVal ?? '')}</textarea></div>
      <div class="row"><button class="btn grow" data-a="algCancel">${pt('cancel')}</button>${U.edit === 'new' || opts.length < 2 ? '' : `<button class="btn grow" data-a="algDel" style="--c:var(--red);color:var(--red)">${pt('del')}</button>`}<button class="btn main grow" data-a="algSave">OK</button></div>${U.edit === 'new' && gone ? `<button class="btn" data-a="algBack">${pt('goneBack')(gone)}</button>` : ''}`;
    else h += `<div><div class="row"><span class="label grow">${T('solution')}</span><button class="pill" data-a="algEdit">✎ ${pt('fix')}</button><button class="pill" data-a="algAdd">＋ ${pt('add')}</button></div><div class="algs" role="radiogroup" aria-label="${T('solution')}">${opts.filter(x => U.algAll || x.id === now1).map(one).join('')}</div>${opts.length > 1 ? `<button class="algmore" data-a="algAll" aria-expanded="${!!U.algAll}">${U.algAll ? pt('fold') : pt('more')(opts.length - 1)}<i></i></button>` : ''}</div>${playRow()}
      <div>${miniTimer(cid(i), 'var(--c)')}</div>${knownTicks()}<button class="btn ${known ? 'soft' : 'main'}" data-a="known" aria-pressed="${known}">${known ? pt('tick') : pt('know')}</button>`;
    return h + '</div>';
  }

  // 一覧の小さな絵。平らな絵なので軽い。一度描いたものは取っておく
  const thumbs = new Map(); addEventListener('look-renew', () => thumbs.clear());
  function paintThumbs() {
    const l = document.querySelectorAll('canvas[data-case]'); if (!l.length) return;
    const p = stickers(), pal = [p[3], p[4], p[2], p[0], p[1], p[5], css('--line')], gray = css('--line'), step = U.pstep;
    // 大きさをまとめて読んでから描く (1 枚ずつ読み書きすると、枚数だけ並べ直しが走る)。畳んだ中の絵は、開いたときに描く
    [...l].map(cv => [cv, cv.closest('details:not([open])') ? 0 : cv.clientWidth, cv.clientHeight]).forEach(([cv, cw, ch]) => {
      if (!cw) return;
      // 段階がいまの練習と違う絵 (グラフの画面) は、data-step で指定する
      const [ctx, w, h] = fit(cv, cw, ch), k = +cv.dataset.case, st = +cv.dataset.step || step, key = [st, k, cv.width, S.theme].join(); let c = thumbs.get(key);
      if (!c) { c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.scale(cv.width / w, cv.height / h); thumb(x, w, h, st, k, pal, gray); if (thumbs.size > 400) thumbs.clear(); thumbs.set(key, c); }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0); ctx.restore();
    });
  }
  // 3×3 で、その段階に関係ない色を 6 (無彩色) に替える。F2L は入れるペア、OLL は上の面の色、PLL は上の段だけを残す。真ん中の色は向きの目印に残す
  function dim(st, step) {
    let keep;
    if (step === 1) {
      const at = q => q.p.join() + q.st.map(s => s.n.join() + s.c).sort().join(), ok = new Set(C.make('').map(at)), off = st.find(q => q.st.length > 1 && !ok.has(at(q)) && q.st.every(s => s.c !== 0));
      const side = off ? off.st.map(s => s.c).filter(x => x !== 3) : []; keep = q => side.every(x => q.st.some(s => s.c === x)) && q.st.every(s => s.c === 3 || side.includes(s.c));
    } else keep = q => q.st.some(s => s.c === 0);
    for (const q of st) if (q.st.length > 1) for (const s of q.st) if (!keep(q) || (step === 2 && s.c !== 0)) s.c = 6;
    return st;
  }
  // 4×4 からあとの種目の絵: 上の層を真上から見た図、最後の 2 エッジ、目隠しは行き先のシールだけを塗った展開図
  function moreThumb(ctx, w, h, step, c, gray) {
    const m = more(step), g = eng(step), pal = stickers(), k = m.id === 'minx' ? Z.HELD.minx.map(i => Z.colors('minx', pal)[i]) : [3, 4, 2, 0, 1, 5].map(i => pal[i]);
    if (m.blind) { const t = blindAt(c), st = g.P.st, a = st.map(s => s.f); return Z.drawNet(ctx, '333', a.map((v, i) => t.length && i !== t[0] ? 6 : v), w, h, [...pal, gray], 0); }
    if (m.rule === 'pair') return Drills.pairView(ctx, g, g.make(c.s), w, h, k);
    if (g.last) return Drills.lastView(ctx, g, g.make(c.s), w, h, rule(c, step), Z.HELD.fto.map(i => Z.colors('fto', pal)[i]), gray);
    Drills.topView(ctx, g, g.make(c.s), w, h, rule(c, step), k, gray, '#23232c');
  }
  // 目隠しの行き先 (UFR など。先頭がシールの面) のマス。先頭がそのシール、あとは同じ駒のほかのシール
  function blindAt(c) {
    const f = (c.n.split(' ')[1] || '').split('').map(x => 'URFDLB'.indexOf(x)); if (f.length < 2) return [];
    const l = eng().slots.find(s => s.faces.join() === [...f].sort((a, b) => a - b).join()).ps[0], P = eng().P; return f.map(x => l.find(i => P.st[i].f === x));
  }
  const canDim = () => U.pstep > 0 && U.pstep < 4;
  function thumb(ctx, w, h, step, k, pal, gray) {
    const c = D.cases[step - 1][k], st = eng(step).make(c.s);
    if (more(step)) return moreThumb(ctx, w, h, step, c, gray);
    if (step > 6) return Z.sq1Thumb(ctx, st, w, h, step, c.g === 'kqEo', stickers(), [css('--muted'), gray, step < 9 ? '' : '#23232c', css('--bg')]);
    if (step > 3) return Z.draw3d(ctx, kitOf(step).ev, st, w, h, { ...VIEW0, palette: stickers(), yellowTop: step !== 6, flat: true });
    if (step === 1) {   // F2L: 入れるペアだけに色をつける
      dim(st, 1);
      return C.draw(ctx, st, w, h, { yaw: c.l ? 38 : -38, pitch: 28, palette: pal, flat: true });
    }
    // OLL / PLL: 真上から見た図。まわりの細い帯は横の面の色
    const f = C.facelets(st), top = f[0][4], q = w / 3.9, o = (w - q * 3) / 2, b = q * 0.2, tone = v => step === 2 ? v === top ? pal[0] : gray : pal[v], box = (x, y, a, d, v) => { ctx.fillStyle = v; ctx.beginPath(); ctx.roundRect(x, y, a, d, Math.min(a, d) * 0.22); ctx.fill(); };
    for (let i = 0; i < 9; i++) box(o + (i % 3) * q + 0.8, o + Math.floor(i / 3) * q + 0.8, q - 1.6, q - 1.6, tone(f[0][i]));
    for (let i = 0; i < 3; i++) {
      const u = o + i * q + 1.2, L = q - 2.4, e = o + 3 * q + 1.2, s = o - b - 1.2;
      for (const [x, y, a, d, v] of [[u, e, L, b, f[2][i]], [u, s, L, b, f[5][2 - i]], [e, u, b, L, f[1][2 - i]], [s, u, b, L, f[4][i]]]) if (step === 3 || v === top) box(x, y, a, d, tone(v));
    }
    if (step === 3) {   // どの駒がどこへ動くか。上の段の回し残しは、動く駒がいちばん少なくなる向きで見る
      const mid = {}; for (const x of st) if (x.st.length === 1) mid[x.st[0].c] = x.st[0].n;
      const ps = st.filter(x => x.p[1] === 1 && x.st.length > 1).map(x => { const g = x.st.filter(s => s.c !== top).map(s => mid[s.c]); return [x.p, [g.reduce((m, n) => m + n[0], 0), g.reduce((m, n) => m + n[2], 0)]]; });
      const best = [0, 1, 2, 3].map(r => ps.map(([a, g]) => { let [x, z] = g; for (let i = 0; i < r; i++) [x, z] = [-z, x]; return [[a[0], a[2]], [x, z]]; }).filter(([a, g]) => a[0] !== g[0] || a[1] !== g[1])).sort((x, y) => x.length - y.length)[0];
      ctx.strokeStyle = ctx.fillStyle = '#23232c'; ctx.lineWidth = Math.max(1.3, w * 0.026); ctx.lineCap = 'round';
      for (const [a, g] of best) {
        const X = v => w / 2 + v * q * 0.92, x0 = X(a[0]), y0 = X(a[1]), x1 = X(g[0]), y1 = X(g[1]), t = Math.atan2(y1 - y0, x1 - x0), s = w * 0.085;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(t) * s, y1 - Math.sin(t) * s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x1, y1); for (const d of [0.5, -0.5]) ctx.lineTo(x1 - Math.cos(t + d) * s * 1.35, y1 - Math.sin(t + d) * s * 1.35); ctx.fill();
      }
    }
  }
  const VIEW0 = { yaw: -38, pitch: 28 };

  function vCross() {
    const q = D.cross[S.crossN % D.cross.length];
    let run = 0; while (run < S.cres.length && S.cres[run].ok) run++;
    const t = today(), week = S.cres.filter(x => dayOf(x.at) > t - 7).length;
    let h = `<div class="notes"><div class="note" style="--c:var(--cyan)"><b>${T('last7')}</b><span>${F('drilled', week)}</span></div><div class="note" style="--c:var(--green)"><b>${T('streak')}</b><span>${run}</span></div></div>
      <div class="card stack" style="gap:10px"><div class="row"><div class="h grow">${T('crossTitle')}</div><span class="small muted">${F('problem', S.crossN % D.cross.length + 1)}</span></div>
      <div><div class="label">${T('scrHint')}</div><div class="alg">${esc(q.s)}</div></div>
      <canvas id="cv" class="cube drag" data-v="cv"></canvas>
      <div class="row small muted"><span class="grow">${T('viewHint')}</span><button class="pill" data-a="resetView">${T('resetView')}</button></div>`;
    if (U.reveal) h += `<div><div class="label">${F('shortest', q.n)}</div><div class="alg" id="algline">${algHtml(C.parse(q.a))}</div></div>${playRow()}`;
    else h += `<button class="btn soft" data-a="reveal">${T('showBest')}</button>`;
    h += `<div class="row"><button class="btn grow" data-a="crossRes" data-i="0">${T('missed')}</button><button class="btn main grow" data-a="crossRes" data-i="1">${T('made')}</button></div></div>`;
    return h;
  }

  const pool = () => { const k = cases().map((_, i) => i).filter(i => S.known.includes(cid(i))); return k.length >= 2 ? k : cases().map((_, i) => i); };
  const AUF = ['', 'U', 'U2', "U'"];
  function vRandom() {
    const r = U.rnd && U.rnd.step === U.pstep ? U.rnd : null, nk = cases().filter((_, i) => S.known.includes(cid(i))).length;
    let h = `<div class="card stack" style="gap:10px"><div class="row"><div class="h grow">${T('rndTitle')}</div><span class="small muted">${nk >= 2 ? F('rndFromKnown', nk) : T('rndFromAll')}</span></div>`;
    if (!r) h += `<div class="small muted">${T('rndHint')}</div><button class="btn main" data-a="rndNext">${T('rndStart')}</button>`;
    else {
      const c = cases()[r.c], a = algOf(r.c), id = 'r' + cid(r.c);
      h += `<div><div class="label">${T(kitOf().setup || 'setupHint')}</div><div class="alg">${algText(eng().tidy ? eng().tidy(c.s + ' ' + eng().auf[r.auf]) : (c.s + ' ' + eng().auf[r.auf]).trim())}</div></div>
        <canvas id="cv" class="cube drag" data-v="cv"></canvas>
        ${miniTimer(id, 'var(--c)')}
        ${r.show ? `<div><div class="label">${esc(gname(c.n))} ・ ${T('solution')}</div><div class="alg" id="algline">${algHtml(a.toks)}</div><div class="small muted">${T('aufNote')}</div></div>${playRow()}` : `<button class="btn soft" data-a="rndShow">${T('showAns')}</button>`}
        <button class="btn main" data-a="rndNext">${T('nextQ')}</button>`;
    }
    h += '</div>';
    const slow = cases().map((c, i) => ({ c, v: last5('r' + cid(i)) })).filter(x => x.v != null).sort((p, q) => q.v - p.v).slice(0, 6);
    if (slow.length) h += `<div class="card"><div class="label" style="margin-bottom:6px">${T('slowTitle')}</div>${slow.map(x => `<div class="row" style="padding:3px 0"><span class="grow">${esc(gname(x.c.n))}</span><span class="mono">${fmt(x.v)}</span></div>`).join('')}</div>`;
    return h;
  }

  // クロック: 立体の時計を見て、回す量を選ぶ。正解したら、すぐ次へ進む。記録は PLL のクイズと同じ所に、c を 'ck22:数' にして残す
  const ckLog = (s = U.pstep) => S.qlog.filter(x => String(x.c).startsWith(`ck${s}:`)), ckText = v => `${Math.abs(v)}${v < 0 ? '−' : '+'}`;
  const ckMean = s => { const l = ckLog(s).slice(0, 30).filter(x => x.ok); return l.length ? F('secs', mean(l.map(x => x.t)).toFixed(1)) : '—'; };
  function ckNext() {
    const n = k => Math.floor(Math.random() * k), two = more().quiz === 2; let scr, a, i, j, v;
    do { scr = Z.scramble('clock').replace(' y2', ''); a = Z.clockState(scr).a; i = n(9); j = n(9); v = ((two ? a[j] : 0) - a[i] + 24) % 12; if (v > 6) v -= 12; } while (!v || two && i === j || U.ck && U.ck.i === i && U.ck.v === v);
    clearTimeout(U.ckT); U.ck = { step: U.pstep, scr, i, j: two ? j : -1, v, pick: null, t0: now() }; render0();
  }
  function vClock() {
    const q = U.ck && U.ck.step === U.pstep ? U.ck : null, two = more().quiz === 2, done = q && q.pick != null, l = ckLog(), rec = l.slice(0, 30);
    let h = `<div class="card stack" style="gap:10px"><div class="h">${T(two ? 'ckAsk2' : 'ckAsk1')}</div><div class="small muted">${T('ckSub')}</div>`;
    if (!q) h += `<button class="btn main" data-a="ckGo">${T('ckGo')}</button>`;
    else h += `<canvas id="ckcv" class="cube" role="img" aria-label="${T(two ? 'ckTwo' : 'ckOne')}"></canvas><div class="opts six">${[1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5].map(o => `<button class="opt ${!done ? '' : o === q.v ? 'right' : o === q.pick ? 'wrong' : 'off'}" data-a="ckPick" data-i="${o}">${ckText(o)}</button>`).join('')}</div>
      <div class="row" style="min-height:24px"><span class="grow" style="color:${done && q.pick === q.v ? 'var(--green)' : 'var(--red)'}">${done ? q.pick === q.v ? T('ckRight')(q.t.toFixed(2)) : T('ckWrong')(ckText(q.v)) : ''}</span></div>${done && q.pick !== q.v ? `<button class="btn main" data-a="ckGo">${T('nextQ')}</button>` : ''}`;
    return h + `</div><div class="notes"><div class="note" style="--c:var(--green)"><b>${T('accuracy')}</b><span>${rec.length ? Math.round(rec.filter(x => x.ok).length / rec.length * 100) + '%' : '—'}</span></div>
      <div class="note" style="--c:var(--blue)"><b>${T('meanT')}</b><span>${ckMean(U.pstep)}</span></div><div class="note"><b>${T('answered')}</b><span>${l.length}</span></div></div>`;
  }
  function drawCk() {
    const cv = $('#ckcv'), q = U.ck; if (!cv || !q) return; const [ctx, w, h] = fit(cv), k = Math.min(w, h) / 2.2 * 1.04;
    Z.draw3d(ctx, 'clock', q.scr, w, h, { yaw: 0, pitch: 0, palette: stickers() });
    for (const [i, c] of [[q.i, '--yellow'], [q.j, '--blue']]) if (i >= 0) { ctx.beginPath(); ctx.arc(w / 2 + (i % 3 - 1) * 0.56 * k, h / 2 + (Math.floor(i / 3) - 1) * 0.56 * k, 0.255 * k, 0, 7); ctx.strokeStyle = css(c); ctx.lineWidth = Math.max(3, k * 0.045); ctx.stroke(); }
  }
  const qStats = i => { const l = S.qlog.filter(x => x.c === i).slice(0, 5); return l.length ? l.filter(x => x.ok).length / l.length : null; };
  function vQuiz() {
    const q = U.q, cs = D.cases[2], all = S.qlog.filter(x => typeof x.c === 'number'), rec = all.slice(0, 30), okT = rec.filter(x => x.ok).map(x => x.t);
    let h = `<div class="card stack" style="gap:10px"><div class="row"><div class="h grow">${T('quizTitle')}</div><span class="small muted">${T('quizHint')}</span></div>`;
    if (!q) h += `<button class="btn main" data-a="qNext">${T('quizStart')}</button>`;
    else {
      h += `<canvas id="cv" class="cube"></canvas><div class="opts">${q.opts.map(o => `<button class="opt ${q.pick < 0 ? '' : o === q.c ? 'right' : o === q.pick ? 'wrong' : 'off'}" data-a="qPick" data-i="${o}">${esc(cs[o].n)}</button>`).join('')}</div>`;
      if (q.pick >= 0) h += `<div class="row"><span class="grow" style="color:${q.pick === q.c ? 'var(--green)' : 'var(--red)'}">${q.pick === q.c ? F('rightAns', q.t.toFixed(1)) : F('wrongAns', cs[q.c].n)}</span></div><button class="btn main" data-a="qNext">${T('nextQ')}</button>`;
    }
    h += `</div><div class="notes"><div class="note" style="--c:var(--green)"><b>${T('accuracy')}</b><span>${rec.length ? Math.round(rec.filter(x => x.ok).length / rec.length * 100) + '%' : '—'}</span></div>
      <div class="note" style="--c:var(--blue)"><b>${T('meanT')}</b><span>${okT.length ? F('secs', mean(okT).toFixed(1)) : '—'}</span></div>
      <div class="note"><b>${T('answered')}</b><span>${all.length}</span></div></div>`;
    const weak = cs.map((c, i) => ({ c, v: qStats(i) })).filter(x => x.v != null && x.v < 1).sort((p, r) => p.v - r.v).slice(0, 6);
    if (weak.length) h += `<div class="card"><div class="label" style="margin-bottom:6px">${T('weakTitle')}</div>${weak.map(x => `<div class="row" style="padding:3px 0"><span class="grow">${esc(x.c.n)}</span><span class="mono">${Math.round(x.v * 100)}%</span></div>`).join('')}</div>`;
    return h;
  }

  // ---- 重ねて出す画面 ----
  function mScr() {
    const e = S.now.ev, turn = e === 'clock' || e === 'sq1', hold = { pyram: 'holdPyr', fto: 'holdFto', sq1: 'holdSq1', clock: 'holdClk' }[e] || 'dragHint';
    return `<div class="alg pre" style="font-size:${scrSize(U.modal.scr) ? 13 : 17}px;margin:0 0 4px">${scrHtml(U.modal.scr)}</div>
      <canvas id="mcv" class="cube drag" data-v="mcv" style="height:min(52vh,360px)"></canvas><div class="small muted" style="text-align:center">${T(hold)}</div>
      <div class="row" style="margin-top:14px">${turn ? `<button class="btn soft grow" data-a="flipView">${T('flipView')}</button>` : ''}<button class="btn grow" data-a="resetView">${T('resetView')}</button></div>`;
  }
  function mTime() {
    const x = S.times[U.modal.i];
    if (!x) return '';
    return `<div class="mono" style="font-size:44px;text-align:center;margin-top:6px">${show(x)}</div><div class="small muted" style="text-align:center">${dateText(x.at)}</div>
      <div class="seg" style="margin:18px 0 12px">${[T('ok'), '+2', T('dnf')].map((t, i) => ev().moves && i === 1 ? '' : `<button class="${x.pen === i ? 'on' : ''}" style="--c:${['var(--accent)', 'var(--orange)', 'var(--red)'][i]}" data-a="mpen" data-i="${i}">${t}</button>`).join('')}</div>
      ${parts(x) ? `<div class="card" style="margin-bottom:12px"><div class="label">${T('sp')}</div>${splitRow(U.modal.i)}</div>` : ''}${Smart.button(U.modal.i, 'btn main')}
      ${x.scr ? `<div class="card"><div class="label">${T('scramble')}</div><div class="alg pre" style="font-size:13px">${esc(x.scr)}</div></div>` : ''}
      ${x.sol ? `<div class="card" style="margin-top:12px"><div class="label">${T('sol')}</div><div class="alg" style="font-size:13px">${esc(x.sol)}</div></div>` : ''}${x.c ? `<div class="card" style="margin-top:12px"><div class="label">${T('memo')}</div>${esc(x.c)}</div>` : ''}
      ${x.re ? `<div class="card" style="margin-top:12px;--c:var(--blue)"><div class="label">${T('rem')}</div>${F('past', ago(+x.re.at), fmt(+x.re.t))}<div style="color:var(${remDiff(x) > 0 ? '--green' : '--blue'})">${remText(x)}</div></div>` : ''}
      ${isFinite(eff(x)) ? `<button class="btn soft" data-a="card" data-i="${U.modal.i}" style="margin-top:14px">${T('makeCard')}</button>` : ''}
      ${others().length ? `<div class="label" style="margin:16px 0 6px">${T('moveTo')}</div><div class="wrap">${others().map(s => `<button class="pill" data-a="moveTo" data-i="${s.id}">${esc(sessName(s))}</button>`).join('')}</div>` : ''}
      <button class="btn soft" data-a="mdel" style="--c:var(--red);margin-top:14px">${T('del')}</button>`;
  }
  const others = () => S.sess.filter(s => s.ev === S.now.ev && s.id !== S.cur);

  // ---- 種目と仕分けの切り替え ----
  // 練習の種目を選ぶ。並びはいつも同じ。下の数は 覚えた数 / 全部
  function mKits() {
    return `<div class="evs">${D.kits.map((k, i) => { const l = k.steps.filter(s => s && !(more(s) && more(s).quiz)), n = l.reduce((a, s) => a + D.cases[s - 1].length, 0), on = l.reduce((a, s) => a + D.cases[s - 1].filter((_, c) => S.known.includes(cid(c, s))).length, 0); return `<button class="${k === kitOf() && D.near[U.near] !== k.ev ? 'on' : ''}" data-a="kit" data-i="${i}"><canvas data-ev="${k.ev}"></canvas><b>${esc(Z.EV[k.ev][lang()])}</b><span>${n ? `${on} / ${n}` : ''}</span></button>${k.ev === '555' ? Object.keys(D.near).map(v => `<button class="${U.near === v && D.near[v] === kitOf().ev ? 'on' : ''}" data-a="near" data-v="${v}"><canvas data-ev="${v}"></canvas><b>${Z.EV[v][lang()]}</b><span>${T('nearTo').replace('%', Z.EV[D.near[v]][lang()])}</span></button>`).join('') : ''}`; }).join('')}</div>`;
  }
  function mSess() {
    const list = S.sess.filter(s => s.ev === S.now.ev), one = s => { const v = s.times.map(eff).filter(isFinite); return `${F('solves', s.times.length)}${v.length ? ` ・ ${T('best')} ${fmt(Math.min(...v))}` : ''}`; };
    return `<div class="evs">${Z.EVENTS.map(e => { const n = S.sess.filter(s => s.ev === e.id).reduce((a, s) => a + s.times.length, 0); return `<button class="${e.id === S.now.ev ? 'on' : ''}" data-a="ev" data-v="${e.id}"><canvas data-ev="${e.id}"></canvas><b>${esc(evName(e.id))}</b><span>${n || ''}</span></button>`; }).join('')}</div>
      <div class="label" style="margin:20px 0 6px">${T('sess')} ・ ${esc(evName())}</div>
      <div class="sesslist">${list.map(s => `<button class="${s.id === S.cur ? 'on' : ''}" data-a="pickSess" data-i="${s.id}"><b>${esc(sessName(s))}</b><span>${one(s)}</span></button>`).join('')}</div>
      <button class="btn" data-a="newSess" style="margin-top:8px">${T('sessNew')}</button><div class="small muted" style="margin-top:6px">${T('sessNote')}</div>
      <div class="row" style="margin-top:14px"><input id="sessname" maxlength="24" value="${esc(S.now.name)}" placeholder="${T('sessMain')}" aria-label="${T('sessName')}">${S.sess.length > 1 ? `<button class="pill" data-a="delSess" style="--c:var(--red);padding:10px 12px">${T('sessDel')}</button>` : ''}</div>`;
  }

  // ---- 最少手数: 手順を書いて、そろうか確かめる ----
  function mFm() {
    return `<div class="label">${T('scramble')}</div><div class="alg" style="font-size:17px;margin:6px 0 4px">${esc(scr)}</div>
      <canvas id="mcv" class="cube drag" data-v="mcv" style="height:min(30vh,220px)"></canvas>
      <textarea id="fmin" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="R U R' U' …" style="min-height:90px;font-size:16px;margin-top:8px">${esc(U.fm.val)}</textarea>
      <div class="row" style="min-height:26px;margin-top:6px"><span class="grow" id="fmmsg"></span><b class="mono" id="fmn"></b></div><div class="small muted">${T('fmHint')} ${T('fmNote')}</div>
      <div class="row" style="margin-top:14px"><button class="btn grow" data-a="fmDnf">DNF</button><button class="btn main grow" id="fmsave" data-a="fmSave">${T('fmSave')}</button></div>`;
  }
  function readFm(text) {
    const raw = text.replace(/[()\[\]]/g, ' ').split(/\s+/).filter(Boolean), toks = C.parse(text), n = toks.reduce((a, t) => a + ('xyz'.includes(t.m) ? 0 : 'MES'.includes(t.m) ? 2 : 1), 0);
    if (raw.length !== toks.length) return { n, bad: true };
    return { n, ok: n > 0 && C.facelets(C.apply(C.make(scr), toks)).every(f => f.every(c => c === f[0])) };
  }
  function checkFm() {
    const el = $('#fmin'); if (!el) return;
    U.fm.val = el.value; const q = readFm(el.value), m = $('#fmmsg');
    $('#fmn').textContent = q.n ? F('mv', q.n) : ''; m.textContent = !el.value.trim() ? '' : q.bad ? T('fmRead') : q.ok ? T('fmOk') : T('fmBad'); m.style.color = q.ok ? 'var(--green)' : 'var(--orange)'; $('#fmsave').disabled = !q.ok;
  }
  function fmTick() { const el = $('#fmclock'); if (!el || !U.fm) return; const s = Math.max(0, 3600 - Math.floor((Date.now() - U.fm.t0) / 1000)); el.textContent = `${T('fmLeft')} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; el.style.color = s < 300 ? 'var(--red)' : ''; }

  // ---- 再戦の結果 ----
  const remDiff = x => Math.round((+x.re.t - eff(x)) * 100) / 100;   // 正なら今回のほうが速い
  const remText = x => { const d = remDiff(x); return !isFinite(d) ? T('remDnf') : d === 0 ? T('remSame') : F(d > 0 ? 'faster' : 'slower', Math.abs(d).toFixed(2)); };

  // ---- 記録のカード ----
  const isPb = i => { const v = eff(S.times[i]); return isFinite(v) && !S.times.slice(i + 1).some(x => eff(x) <= v); };
  let cardFile = null;
  function mCard() {
    return `<canvas id="card" role="img" aria-label="${esc(F('shareText', fmt(eff(S.times[U.modal.i])), isPb(U.modal.i)))}"></canvas>
      <div class="row" style="margin-top:14px"><button class="btn grow" data-a="cardSave">${T('saveImg')}</button><button class="btn main grow" id="cardShare" data-a="cardShare" hidden>${T('share')}</button></div>`;
  }
  function drawCard() {
    const i = U.modal.i, x = S.times[i], cv = $('#card'), v = eff(x), pb = isPb(i), old = S.times.slice(i + 1).map(eff).filter(isFinite), prev = old.length ? Math.min(...old) : null;
    const up = x.re && remDiff(x) > 0 ? F('remUp', ago(+x.re.at), remDiff(x).toFixed(2)) : pb && prev != null ? F('pbUp', (prev - v).toFixed(2)) : '';
    Card.draw(cv, { css, stickers: stickers(), sans: getComputedStyle(document.body).fontFamily, time: fmt(v), title: (S.now.ev === '333' ? '' : evName() + (lang() === 'ja' ? ' ' : ' · ')) + (pb ? T(prev == null ? 'firstRec' : 'pbLabel') : T('record')), unit: ev().moves ? T('moves') : '', icon: (ctx, w, h) => Z.draw3d(ctx, S.now.ev, x.scr, w, h, { ...Z.viewIcon(S.now.ev), palette: stickers() }), sub: up, app: T('app'), url: 'kyuburu.amanolab.jp', date: new Date(x.at * 1000).toLocaleDateString(lang(), { year: 'numeric', month: 'numeric', day: 'numeric' }), scr: x.scr });
    // 共有は押した直後でないと断られるので、画像は先に作っておく
    cardFile = null;
    cv.toBlob(b => {
      if (!b || !cv.isConnected) return;
      cardFile = new File([b], `kyuburu-${fmt(v).replace(':', 'm')}.png`, { type: 'image/png' });
      $('#cardShare').hidden = !(navigator.canShare && navigator.canShare({ files: [cardFile] }));
    }, 'image/png');
  }

  // 記録を 1 つのファイルに。共有できるのは .txt まで (.json は Chrome が断る)
  // スマートキューブの手の記録があれば、smv に添える
  function dataFile() { const d = new Date(), p = v => String(v).padStart(2, '0'), smv = Smart.core.readMoves(); return new File([JSON.stringify(smv.length ? { ...S, smv } : S)], `kyuburu-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.txt`, { type: 'text/plain' }); }
  const canFile = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'kyuburu.txt', { type: 'text/plain' })] })); } catch (e) { return false; } };

  // ---- アップデートの一覧 ----
  const NEWS = window.UPDATES, tx = x => x[lang()] || x.en, newsNew = () => S.news !== NEWS.done[0].id;
  const dayId = id => new Date(id.slice(0, 10) + 'T12:00:00').toLocaleDateString(lang(), { year: 'numeric', month: 'long', day: 'numeric' });
  const NT = { ja: { t: 'アップデート', done: 'これまで', next: 'これから', new: '新着', on: '準備中', idea: '考え中', note: '順番や中身は変わることがあります。' }, en: { t: 'Updates', done: 'So far', next: 'Coming up', new: 'New', on: 'In progress', idea: 'Idea', note: 'Order and details may change.' } };
  const nt = k => (NT[lang()] || NT.en)[k];
  // まだ見ていない更新があれば、設定の歯車に点を付ける。はじめて使う人には付けない
  const gearDot = () => $('.gear').classList.toggle('new', newsNew());
  function mNews() {
    const nx = U.newsTab === 1;
    return `<div class="seg" style="margin:2px 0 12px">${[nt('done'), nt('next')].map((t, i) => `<button class="${(nx ? 1 : 0) === i ? 'on' : ''}" data-a="newsTab" data-i="${i}">${t}</button>`).join('')}</div>
      <div class="stack news">${nx ? NEWS.next.map(x => `<div class="card" style="--c:var(${x.on ? '--accent' : '--muted'})"><div class="row"><b class="grow">${esc(tx(x)[0])}</b><span class="tag">${nt(x.on ? 'on' : 'idea')}</span></div><p>${esc(tx(x)[1])}</p></div>`).join('') + `<div class="small muted">${nt('note')}</div>`
        : NEWS.done.map((x, i) => `<div class="card"><div class="row small muted"><span class="grow">${dayId(x.id)}</span>${i === 0 && U.newsNew ? `<span class="tag" style="--c:var(--accent)">${nt('new')}</span>` : ''}</div><b>${esc(tx(x)[0])}</b>${x.pic ? `<button class="newspic" data-a="${x.pic.go}"><img src="${tx(x.pic)}" width="${x.pic.w}" height="${x.pic.h}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><span>${esc(tx(x.pic.to))} ›</span></button>` : ''}<ul>${tx(x)[1].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  }

  // iPhone アプリの中か。Safari とホーム画面版では Bluetooth が使えないので、接続確認の入口はアプリだけに出す
  const inApp = /KyuburuiOS/.test(navigator.userAgent);
  // 設定: 表はテーマと行き先だけ。細かい項目は、行き先ごとの画面に分ける
  const SET = { time: ['計測のしかた', 'Timing'], scr: ['スクランブルと展開図', 'Scramble view'], data: ['記録の控えと読み込み', 'Backup and files'], etc: ['ことば・飾り・集計', 'Language, decor, usage'] };
  const setName = k => SET[k][lang() === 'ja' ? 0 : 1];
  // 行の右に出す、いまの設定
  function setNow(k) {
    const ja = lang() === 'ja', sz = i => (ja ? ['小', '標準', '大', 'なし'] : ['Small', 'Normal', 'Large', 'Off'])[i ?? 1];
    if (k === 'time') return [T('live' + (S.live || 0)), S.insp ? (ja ? '下見 15 秒' : '15 s inspection') : ''].filter(Boolean).join(ja ? '・' : ', ');
    if (k === 'scr') return S.netSz === 3 ? (ja ? '展開図なし' : 'No picture') : `${sz(S.netSz)}${ja ? '・' : ', '}${NET_STYLES[netStyle()][ja ? 0 : 1]}`;
    if (k === 'data') return Backup.on() ? (ja ? '控えあり' : 'Backup on') : (ja ? '控えなし' : 'Backup off');
    return S.lang ? (S.lang === 'ja' ? '日本語' : 'English') : T('auto');
  }
  const setPages = {
    time: () => `<div class="label" style="margin:18px 0 6px">${T('live')}</div><div class="seg">${[T('live0'), T('live1'), T('live2')].map((t, i) => `<button class="${S.live === i ? 'on' : ''}" data-a="live" data-i="${i}">${t}</button>`).join('')}</div>
      <div class="label" style="margin:18px 0 6px">${lang() === 'ja' ? '下見（インスペクション）' : 'Inspection'}</div><div class="seg">${(lang() === 'ja' ? ['なし', '15 秒'] : ['Off', '15 s']).map((t, i) => `<button class="${(S.insp ? 1 : 0) === i ? 'on' : ''}" data-a="inspSet" data-i="${i}">${t}</button>`).join('')}</div>
      ${canSplit() ? `<div class="label" style="margin:18px 0 6px">${T('sp')} ・ ${ev()[lang()]}</div><div class="seg">${[T('spOff'), T('spOn')].map((t, i) => `<button class="${(splitSaved() ? 1 : 0) === i ? 'on' : ''}" data-a="splitSet" data-i="${i}">${t}</button>`).join('')}</div>
      <div class="small muted" style="margin-top:6px">${T('spNote')}</div>` : ''}
      <div class="label" style="margin:18px 0 6px">${T('rem')}</div><div class="seg">${[T('rem0'), T('remOff')].map((t, i) => `<button class="${S.rem === i ? 'on' : ''}" data-a="rem" data-i="${i}">${t}</button>`).join('')}</div>
      <div class="small muted" style="margin-top:6px">${T('remNote')}</div>`,
    scr: () => `<div class="card pv" aria-hidden="true"><div class="scr ${scrSize(scr)}">${scrHtml(scr)}</div>${S.netSz === 3 ? '' : '<canvas id="pvnet"></canvas>'}</div>
      ${[['scrSz', lang() === 'ja' ? 'スクランブルの文字' : 'Scramble text', 3], ['netSz', lang() === 'ja' ? '展開図' : 'Scramble picture', 4]].map(([k, t, n]) => `<div class="label" style="margin:18px 0 6px">${t}</div><div class="seg">${(lang() === 'ja' ? ['小', '標準', '大', 'なし'] : ['Small', 'Normal', 'Large', 'Off']).slice(0, n).map((x, i) => `<button class="${(S[k] ?? 1) === i ? 'on' : ''}" data-a="${k}" data-i="${i}">${x}</button>`).join('')}</div>`).join('')}${netPick()}`,
    data: () => `${Backup.settings()}
      <div class="label" style="margin:18px 0 6px">${T('exportT')}</div><div class="small muted" style="margin-bottom:6px">${T(canFile() ? 'fNote' : 'fNote0')}</div>
      ${canFile() ? `<button class="btn soft" data-a="fShare" style="margin-bottom:6px">${T('fShare')}</button>` : ''}<button class="btn${canFile() ? '' : ' soft'}" data-a="fSave">${T('fSave')}</button>
      <div class="label" style="margin:18px 0 6px">${T('importT')}</div>
      ${U.imp ? `<div class="card" id="impbox" style="margin:0"><b>${F('impInfo', U.imp.n, U.imp.last)}</b><div class="small muted" style="margin:6px 0 10px">${T('impNote')}</div>
        <button class="btn main" data-a="impAdd">${T('impAdd')}</button>${Backup.on() ? '' : `<button class="btn" data-a="impRep" style="margin-top:6px">${T('impRep')}</button>`}<button class="btn" data-a="impStop" style="margin-top:6px">${T('impStop')}</button></div>`
      : `<div class="small muted" style="margin-bottom:6px">${T('pickNote')}</div><label class="btn soft" style="cursor:pointer">${T('pickFile')}<input type="file" id="csfile" accept=".txt,.json,.csv,text/plain,application/json,text/csv,text/comma-separated-values,application/vnd.ms-excel" hidden></label>`}
      <div class="small" id="setmsg" style="min-height:18px;margin-top:6px;color:var(--accent)">${esc(U.msg)}</div>
      <details style="margin-top:4px"><summary class="small muted" style="padding:8px 0;cursor:pointer">${T('byText')}</summary><div class="small muted" style="margin-bottom:6px">${T('exportHint')}</div>
      <textarea id="exp" readonly>${esc(JSON.stringify(S))}</textarea><button class="btn" data-a="copy" style="margin:6px 0 12px">${T('copy')}</button>
      <textarea id="imp" placeholder="${T('paste')}" style="min-height:70px"></textarea><button class="btn" data-a="import" style="margin-top:6px">${T('loadBtn')}</button></details>`,
    etc: () => `<div class="label" style="margin:14px 0 6px">${T('language')}</div><div class="seg">${[['', T('auto')], ['ja', '日本語'], ['en', 'English']].map(([v, t]) => `<button class="${S.lang === v ? 'on' : ''}" data-a="lang" data-v="${v}">${t}</button>`).join('')}</div>
      <div class="label" style="margin:18px 0 6px">${T('deco')}</div><div class="seg">${[T('auto'), T('deco1'), T('deco2')].map((t, i) => `<button class="${S.deco === i ? 'on' : ''}" data-a="deco" data-i="${i}">${t}</button>`).join('')}</div>
      <div class="small muted" style="margin-top:6px">${T('decoNote')}${H.canShake ? (lang() === 'ja' ? '' : ' ') + T('decoShake') : ''}</div>
      <div class="label" style="margin:18px 0 6px">${T('tally')}</div><div class="seg">${[T('tallyOn'), T('tallyOff')].map((t, i) => `<button class="${(S.noTally ? 1 : 0) === i ? 'on' : ''}" data-a="tally" data-i="${i}">${t}</button>`).join('')}</div>
      <div class="small muted" style="margin-top:6px">${T('tallyNote')}</div>`
  };
  // 広い画面では、左に一覧、右に選んだ項目の中身を並べる
  const setSub = () => !!U.modal && U.modal.type === 'settings' && !!U.set && !wide.matches;
  function mSettings() {
    if (wide.matches) return `<div class="set2"><div>${setMain()}</div><section class="setpage"><h2>${setName(U.set || 'time')}</h2>${setPages[U.set || 'time']()}</section></div>`;
    return U.set ? `<div class="setpage">${setPages[U.set]()}</div>` : setMain();
  }
  function setMain() {
    const ja = lang() === 'ja', row = (act, t, v) => `<button class="setrow" ${act}><span class="grow">${t}</span>${v}<i aria-hidden="true">›</i></button>`;
    return `<div class="peek" id="peek" aria-hidden="true"><canvas class="pk-b"></canvas><div class="pk-d"></div><canvas class="pk-r"></canvas><b>12.34</b></div>
      <div class="words">${THEMES.map(([v, ja, en]) => `<button class="${S.theme === v ? 'on' : ''}" data-a="theme" data-v="${v}">${lang() === 'ja' ? ja : en}</button>`).join('')}</div>
      <div class="small muted pknote">${ja ? '自己ベストの演出は、出したときのお楽しみ' : 'Each theme celebrates a personal best its own way. Go and find out.'}</div>
      <div class="setlist">${Object.keys(SET).map(k => row(`data-a="setGo" data-v="${k}"${wide.matches && (U.set || 'time') === k ? ' aria-current="true"' : ''}`, setName(k), `<span class="now">${setNow(k)}</span>`)).join('')}
        <button class="setrow newsbtn" data-a="news"><span class="grow">${nt('t')}</span>${newsNew() ? `<span class="tag" style="--c:var(--accent)">${nt('new')}</span>` : ''}<i aria-hidden="true">›</i></button>${inApp ? `
        <a class="setrow" href="cube-check.html"><span class="grow">${ja ? 'スマートキューブの接続確認' : 'Smart cube connection check (in Japanese)'}</span><i aria-hidden="true">›</i></a>` : ''}
        <button class="setrow" data-a="guide"><span class="grow">${gt('t')}</span><i aria-hidden="true">›</i></button></div>
      <a class="xlink" href="https://x.com/kyuburu_timer" target="_blank" rel="noopener" aria-label="${ja ? '公式 X' : 'Kyuburu on X'} @kyuburu_timer"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>@kyuburu_timer</a>
      <div class="small muted sethint">${T('homeHint')}</div>`;
  }
  // 小窓: 本物の景色と輪。テーマを替えると、前の景色が溶けて、目盛りの光が 1 周する
  function drawPeek(old) {
    const el = $('#peek'); if (!el) return; const W = el.clientWidth, H = el.clientHeight, b = $('#peek .pk-b'), r = $('#peek .pk-r'), t0 = now(), run = old && !calm.matches;
    if (S.theme === 'hoshi') Sky.peek(b, W, H); else if (window.Scene) Scene.peek(b, W, H); if (window.Scene) Scene.drift($('#peek .pk-d'));
    if (run) { old.className = 'pk-o'; r.before(old); old.addEventListener('animationend', () => old.remove()); }
    const step = () => {
      if (!r.isConnected) return; const k = run ? Math.min((now() - t0) / 900, 1) : 1, [ctx, w, h] = fit(r), R = 116, head = lapEase(k) * 60; ctx.translate(w / 2, h / 2); ctx.scale(h / 2 / 132, h / 2 / 132); ctx.fillStyle = css('--accent');
      for (let i = 0; i < 60; i++) {
        const five = i % 5 === 0, d = head - i; ctx.save(); ctx.rotate(i * Math.PI / 30); ctx.globalAlpha = Math.max(.42, k < 1 && d >= 0 ? 1 - d / 22 : 0);
        if (S.theme === 'hoshi') starTick(ctx, R, five); else if (!(five && window.Scene && Scene.mark(ctx, R))) { ctx.beginPath(); ctx.roundRect(-1.2, -R, 2.4, five ? 13 : 8, 1.2); ctx.fill(); } ctx.restore();
      }
      ctx.globalAlpha = .25; ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R - 24, 0, 7); ctx.stroke(); if (k < 1) requestAnimationFrame(step);
    }; step();
  }

  // ---- キャンバス ----
  // w, h は、まとめて描くときに、先に読んでおいた大きさ
  function fit(cv, w = cv.clientWidth, h = cv.clientHeight) {
    const r = Math.min(window.devicePixelRatio || 1, 3);
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h);
    return [ctx, w, h];
  }
  // 色はテーマが変わるまで同じ。描くたびに読むと、画面を書きかえた直後はそこで並べ直しになるので、1 回だけ読む (消すのは applyTheme)
  const css = v => { let c = colors.get(v); if (c === undefined) colors.set(v, c = getComputedStyle(document.documentElement).getPropertyValue(v).trim()); return c; };

  // いま画面にある立方体が見せるもの
  function scene() {
    if (U.view !== 3) return null;
    if (U.pstep === 0) return { base: C.make(D.cross[S.crossN % D.cross.length].s + ' z2'), toks: U.reveal ? C.parse(D.cross[S.crossN % D.cross.length].a) : [], yellowTop: false };
    if (pm() === 0) { const i = U.pcase[U.pstep], st = eng().make(cases()[i].s); return { base: S.dim && canDim() ? dim(st, U.pstep) : blindBase(st, cases()[i]), toks: algOf(i).toks, yellowTop: upSide() }; }
    if (pm() === 1) { const r = U.rnd; return r && r.step === U.pstep ? { base: blindBase(eng().make(cases()[r.c].s + ' ' + eng().auf[r.auf]), cases()[r.c]), toks: [...eng().parse((eng().invert || C.invert)(eng().auf[r.auf])), ...algOf(r.c).toks], yellowTop: upSide(), hold: !r.show } : null; }
    const q = U.q; return q ? { base: C.make(D.cases[2][q.c].s + ' ' + AUF[q.auf] + ' ' + ['', 'y', 'y2', "y'"][q.rot]), toks: [], yellowTop: true, fixed: { yaw: -45, pitch: 14 } } : null;
  }
  const upSide = () => more() ? !!more().up : U.pstep < 6;
  // 目隠しは、置き場の駒と行き先の駒、面の真ん中だけに色を付ける
  function blindBase(st, c) {
    const m = more(), t = m && m.blind && blindAt(c); if (!t || !t.length) return st;
    const g = eng(), key = new Set([[...new Set(t.map(i => g.P.st[i].f))].sort().join(), m.blind === 'DF' ? '2,3' : '0,4,5']), keep = new Set(g.centers);
    for (const s of g.slots) for (const l of s.ps) if (key.has(l.map(i => st[i]).sort((a, b) => a - b).join())) l.forEach(i => keep.add(i)); return st.map((v, i) => keep.has(i) ? v : -1);
  }
  // 練習の立体を見る向き。FTO は上の面とそのまわりが見えるように、少し上から
  const cvHome = () => U.view === 3 && kitOf() && kitOf().ev === 'fto' ? { yaw: -12, pitch: 38 } : { yaw: -38, pitch: 28 };
  function setPlayer() {
    if (more() && more().quiz) { P = null; return; }
    const s = scene();
    P = s ? { ...s, e: eng(), ev: kitOf().ev, i: 0, t: 0, playing: false, step: 0, wait: 0, cur: eng().clone(s.base) } : null;
  }
  function seek(i) {
    if (!P) return;
    P.i = Math.max(0, Math.min(P.toks.length, i)); P.t = 0; if (P.run) { P.i = P.snap(P.i); P.tau = null; }
    P.cur = P.e.apply(P.e.clone(P.base), P.toks.slice(0, P.i));
  }

  // 計測の画面の、スクランブルの文字と展開図の大きさ (設定で選ぶ)。0 小 / 1 標準 / 2 大、展開図は 3 で出さない
  const SCRK = [0.85, 1, 1.25], NETK = [0.75, 1, 1.35], netK = () => NETK[S.netSz] || 1;
  // 展開図の形の名前 (日・英)。番号は cube.js の style と同じ。知らない値は 0
  const NET_STYLES = [['丸', 'Round'], ['四角', 'Square'], ['面ごと', 'By face'], ['色ごと', 'By color']], NET_SAMPLE = "R U F' L2 D B' R2 U'";
  const netStyle = () => [1, 2, 3].includes(S.netStyle) ? S.netStyle : 0;
  function netPick() {
    if (S.netSz === 3) return '';
    const ja = lang() === 'ja';
    return `<div class="label" style="margin:18px 0 6px">${ja ? '展開図の形' : 'Scramble picture style'}</div><div class="seg netpick">${NET_STYLES.map((n, i) => `<button class="${netStyle() === i ? 'on' : ''}" aria-pressed="${netStyle() === i}" data-a="netStyle" data-i="${i}"><canvas data-net="${i}" aria-hidden="true"></canvas>${n[ja ? 0 : 1]}</button>`).join('')}</div>${Z.square(S.now.ev) ? '' : `<div class="small muted" style="margin-top:6px">${ja ? '四角いキューブの種目で使います' : 'Used for cube events (2×2 to 7×7)'}</div>`}`;
  }
  const sizes = () => { const d = document.documentElement; d.style.setProperty('--sk', SCRK[S.scrSz] || 1); d.classList.toggle('nonet', S.netSz === 3); };
  // 計測の画面が、下にどれだけはみ出しているか。計測の前後は上下の部品がすべって動くので、動きを除いた置き場所で測る
  function spill() { const t = $('.timer'), l = t ? [...t.children].filter(x => !x.matches('.side, #livet')) : []; return l.length ? Math.max(0, Math.max(...l.map(x => x.offsetTop + x.offsetHeight)) - Math.min(...l.map(x => x.offsetTop)) - t.clientHeight) : 0; }
  // スクランブルを、行が変わっても縦にそろうように並べる。1 行に入る数を数えて、各行の数をなるべく同じにする
  const scrHtml = s => { const l = s.trim().split(/ +/); return s.includes('\n') || S.now.ev === 'sq1' || l.length < 8 ? esc(s) : `<span class="sg" style="--w:${Math.max(...l.map(x => x.length))}">${l.map(x => `<span>${esc(x)}</span>`).join(' ')}</span>`; };
  function alignScr() {
    for (const el of document.querySelectorAll('.sg')) {
      const n = el.children.length, w = el.children[0].getBoundingClientRect().width, gap = parseFloat(getComputedStyle(el).columnGap) || 0, max = Math.max(1, Math.floor((el.clientWidth + gap + 0.5) / (w + gap)));
      el.style.setProperty('--n', Math.ceil(n / Math.ceil(n / max)));
    }
  }
  // 再生のキューブだけを描く。再生の間は毎コマ呼ぶので、画面のほかの所には触らない
  function paintPlay() {
    drawCk();
    const cv = $('#cv');
    if (cv && P) {
      const [ctx, w, h] = fit(cv), v = P.fixed || VW.cv;
      const o = { yaw: v.yaw, pitch: v.pitch, palette: [...stickers(), css('--dim')], dim: css('--dim'), yellowTop: P.yellowTop, anim: P.t > 0 && P.i < P.toks.length && !(P.dur && calm.matches) ? { ...P.toks[P.i], t: ease(P.t) } : null, ...(P.view && P.view(v, ease(P.t))) };
      if (P.e.id) Z.draw3d(ctx, P.ev, P.cur, w, h, o); else C.draw(ctx, P.cur, w, h, o);
      const st = $('#pstat'); if (st) st.textContent = `${P.i} / ${P.toks.length}`;
      document.querySelectorAll('#algline span').forEach(el => { const k = +el.dataset.k + (P.toks.length - document.querySelectorAll('#algline span').length); el.style.color = k === P.i && (P.playing || P.step) ? 'var(--c)' : k < P.i ? 'var(--muted)' : ''; });
    }
  }
  function paint() {
    alignScr(); const net = S.netSz === 3 ? $('#live') : $('#net:not([hidden]), #live');   // #live は手もとのキューブ (同じ場所・同じ大きさ。展開図が「なし」でも出す)
    if (net) {
      const q = Z.ratio(S.now.ev), big = scrSize(scr), low = innerHeight < 690 && innerWidth < 860, h0 = Math.min((low ? (big ? 64 : 88) : big ? 104 : 135) * netK(), (net.parentElement.clientWidth - 20) / q);
      // 大きくしたときは、画面からはみ出すぶんだけ縮める
      net.style.height = h0 + 'px'; const vw = $('#view'), over = netK() > 1 ? spill() : 0, h = Math.max(60, h0 - over), w = h * q;
      net.style.width = w + 'px'; net.style.height = h + 'px';
      if (net.id === 'live') Smart.liveDraw(); else { const [ctx] = fit(net); Z.drawNet(ctx, S.now.ev, scr, w, h, stickers(), netStyle()); if (Math.abs(q - 4 / 3) < 0.01) H.capNet(ctx, ...(Z.square(S.now.ev) ? C.netTop(w) : [w / 4, w / 4])); }
    }
    if (window.Scene) Scene.fit();
    paintPlay();
    const pv = $('#pvnet');
    if (pv) { const q = Z.ratio(S.now.ev), h = Math.min((scrSize(scr) ? 104 : 135) * netK(), (pv.parentElement.clientWidth - 20) / q); pv.style.width = h * q + 'px'; pv.style.height = h + 'px'; const [ctx] = fit(pv); Z.drawNet(ctx, S.now.ev, scr, h * q, h, stickers(), netStyle()); }
    // 展開図の形の見本。四角いキューブでない種目のときは、3×3 の決まった並びで形を見せる
    document.querySelectorAll('canvas[data-net]').forEach(cv => { const own = Z.square(S.now.ev), [ctx, w, h] = fit(cv); Z.drawNet(ctx, own ? S.now.ev : '333', own ? scr : NET_SAMPLE, w, h, stickers(), +cv.dataset.net); });
    const mcv = $('#mcv');
    if (mcv && U.modal) { const [ctx, w, h] = fit(mcv); Z.draw3d(ctx, S.now.ev, U.modal.scr, w, h, { ...VW.mcv, palette: stickers() }); }
    const ch = $('#chart'); if (ch) drawChart(ch);
    const rate = $('#rate'); if (rate) drawRate(rate);
    const bars = $('#bars'); if (bars) drawBars(bars);
    Smart.statsPaint();
    Smart.oneLine();
  }
  const ease = t => t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);

  // 下の目盛り: 月の変わり目。1 か月に収まるなら日付。重なるものは省く
  // 日付の目盛り [字, 横の位置]。記録の数だけ調べるので、動きの間は一度作ったものを使う
  function dateMarks(ctx, list, X, w) {
    const d = list.map(x => new Date(x.at * 1000)), out = []; if (d[0].getFullYear() < 2001) return out;
    const mo = d.some(x => x.getMonth() !== d[0].getMonth()), key = x => x.getFullYear() * 10000 + x.getMonth() * 100 + (mo ? 0 : x.getDate()); let end = -1, last;
    d.forEach((x, i) => { const k = key(x); if (k === last) return; last = k; const at = X(i); if (at < end) return; const t = mo ? x.toLocaleDateString(lang(), { month: 'short' }) : dayText(list[i].at), tw = ctx.measureText(t).width; if (at + tw > w) return; out.push([t, at]); end = at + tw + 8; });
    return out;
  }
  function drawDates(ctx, list, X, w, y, marks = dateMarks(ctx, list, X, w)) {
    ctx.fillStyle = css('--muted'); ctx.textAlign = 'left'; for (const [t, x] of marks) ctx.fillText(t, x, y);
  }
  function axis(ctx, w, ts, Y, name) { ctx.font = `10px ${css('--mono')}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineWidth = 1; ctx.lineCap = 'butt'; for (const t of ts) { ctx.strokeStyle = css('--line'); ctx.beginPath(); ctx.moveTo(38, Y(t)); ctx.lineTo(w, Y(t)); ctx.stroke(); ctx.fillStyle = css('--muted'); ctx.fillText(name(t), 0, Y(t)); } }
  function trace(ctx, a, X, Y) { let on = false; ctx.beginPath(); a.forEach((t, i) => { if (t == null) return; on ? ctx.lineTo(X(i), Y(t)) : ctx.moveTo(X(i), Y(t)); on = true; }); }
  const dot = (ctx, x, y, r, c) => { ctx.fillStyle = css('--bg'); ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  // このタブの図は、初めて見たときと、中身が変わったとき (期間の切りかえ、新しい記録) だけ、線を描いていく。ほかはすぐ最後の姿
  const DRAW_MS = 900, figs = {};
  function figure(cv, sig, draw, dur = DRAW_MS) {
    const f = figs[cv.id] || (figs[cv.id] = {}); f.cv = cv;
    if (f.sig === sig) return draw(cv, f.ms, f);
    if (f.stop) f.stop();
    f.sig = sig; f.place = f.d = null; f.ms = calm.matches ? Draw.DONE : 0;
    if (calm.matches) return draw(cv, f.ms, f);
    f.stop = Draw.play(document.body, dur, t => { f.ms = t; if (f.cv.isConnected && f.cv.clientWidth) draw(f.cv, t, f); });
  }
  const sigOf = list => `${S.cur}|${U.range}|${list.length}|${list.length ? list[list.length - 1].at : 0}`;
  // 横の目盛り線と、左の数字
  function grid(ctx, w, ts, Y, name) { for (const t of ts) { Draw.hair(ctx, 38, Y(t), w, Y(t), css('--fg'), 0.07); Draw.text(ctx, name(t), 0, Y(t), css('--muted'), { font: `10px ${css('--mono')}` }); } }
  // 線の先頭: 小さい点と細い輪
  const head = (ctx, x, y, c) => { Draw.pt(ctx, x, y, 2.8, c); Draw.ring(ctx, x, y, 7, c, 0.4); };
  // 描いている間は、数え直さず、線も下絵を左から見せるだけ (1 コマを軽くする)。最後の姿は、いつも数え直して描く
  function figureData(cv, f, w, h, done, make) {
    const key = `${w} ${h} ${S.theme} ${S.goal} ${lang()}`;
    if (done || !f.d || f.d.key !== key) f.d = { ...make(), key };
    return f.d;
  }
  // 線の部分を描く。描いている途中は、下絵 (d.layer) の左から x1 の所まで
  function reveal(ctx, cv, d, w, h, done, x1, draw) {
    if (done) return draw(ctx);
    const r = cv.width / w;
    if (!d.layer) { d.layer = document.createElement('canvas'); d.layer.width = cv.width; d.layer.height = cv.height; const c = d.layer.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); draw(c); }
    const sw = Math.min(Math.ceil(x1 * r), cv.width); ctx.drawImage(d.layer, 0, 0, sw, cv.height, 0, 0, sw / r, cv.height / r);
  }
  function drawChart(cv) { figure(cv, sigOf(statsData()), paintChart); }
  function chartData(ctx, w, h) {
    const list = statsData(), v = list.map(eff), n = v.length, L = 38, bot = h - 20;
    if (n < 2) return { n };
    // 縦の範囲: とびぬけて遅い記録に引っぱられないよう、上は遅いほうの 5% を切る
    const so = v.slice().sort((a, b) => a - b), lo = Math.min(so[0], S.goal || Infinity), hi = Math.max(so[Math.floor((n - 1) * 0.95)], S.goal || 0, so[0] * 1.05), pad = (hi - lo || 1), y0 = Math.max(0, lo - pad * 0.2), y1 = hi + pad * 0.06;
    const X = i => L + 5 + (w - L - 12) * (n === 1 ? 0.5 : i / (n - 1)), Y = t => 6 + (bot - 12) * (1 - (Math.min(t, y1) - y0) / (y1 - y0));
    const st = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60, 120, 300, 600].find(s => (y1 - y0) / s <= 4.5) || 1200, ts = []; for (let t = Math.ceil(y0 / st) * st; t < y1; t += st) ts.push(t);
    // 縦の帯: となり合う数回ぶんの、いちばん速い〜遅い
    const m = Math.min(n, Math.floor((w - L) / 5)), bars = [];
    for (let b = 0; b < m; b++) { const i = Math.floor(b * n / m), j = Math.floor((b + 1) * n / m), s = v.slice(i, j), x = X((i + j - 1) / 2); bars.push([x, Y(Math.max(...s)), x, Y(Math.min(...s))]); }
    // 自己ベストの階段
    const set = pbSet(), pb = []; list.forEach((x, i) => { if (set.has(x)) pb.push(i); });
    const stairs = []; pb.forEach((i, k) => { const next = pb[k + 1] ?? n - 1; stairs.push([X(i), Y(v[i]), X(next), Y(v[i])]); if (pb[k + 1] !== undefined) stairs.push([X(next), Y(v[i]), X(next), Y(v[next])]); });
    const av = rolling(v, span(n));
    ctx.font = `10px ${css('--mono')}`;
    return { list, v, n, L, bot, X, Y, ts, bars, stairs, pb, av, dates: dateMarks(ctx, list, X, w) };
  }
  function paintChart(cv, ms, f) {
    const [ctx, w, h] = fit(cv), done = ms >= DRAW_MS, d = figureData(cv, f, w, h, done, () => chartData(ctx, w, h));
    if (d.n < 2) return;
    const { list, v, n, L, bot, X, Y, ts, bars, stairs, pb, av } = d, blue = css('--blue'), gold = css('--yellow'), green = css('--green'), fg = css('--fg'), muted = css('--muted'), G = gx();
    const { hair, pt, ring, erase, read, readSize, crosses, spot, text, cl } = Draw;
    grid(ctx, w, ts, Y, t => ev().moves ? String(+t.toFixed(1)) : t >= 60 ? fmt(t).replace(/\.\d+$/, '') : String(+t.toFixed(1)));
    if (S.goal) hair(ctx, L, Y(S.goal), w, Y(S.goal), green, 0.9, 1, [1.5, 3.5]);
    // 描いている途中は、左から cut の所まで
    const cut = done ? w : L + (w - L) * Draw.out(ms / DRAW_MS);
    reveal(ctx, cv, d, w, h, done, cut, c => {
      for (const [x, p, , q] of bars) { if (q - p < 2) pt(c, x, q, 1.4, blue, 0.55); else hair(c, x, p, x, q, blue, 0.45); }
      for (const l of stairs) hair(c, ...l, gold, 0.55);
      trace(c, av, X, Y); c.strokeStyle = blue; c.lineWidth = 2; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
    });
    // 自己ベストは、小さい縁だけの丸
    for (const i of pb) if (X(i) <= cut) { erase(ctx, () => ctx.arc(X(i), Y(v[i]), 3, 0, 7)); ring(ctx, X(i), Y(v[i]), 3, gold, 1, 1.2); }
    const tip = done ? n - 1 : cl(Math.round((cut - L - 5) / (w - L - 12) * (n - 1)), 0, n - 1);
    if (av[tip] != null) head(ctx, X(tip), Y(av[tip]), blue);
    ctx.font = `10px ${css('--mono')}`;
    if (S.goal) { const t = F('sub', S.goal), font = `10px ${Draw.MONO}`; ctx.font = font; const tw = ctx.measureText(t).width; ctx.clearRect(w - tw - 7, Y(S.goal) + 3, tw + 7, 14); text(ctx, t, w - 2, Y(S.goal) + 10, green, { al: 'right', font }); }
    ctx.font = `10px ${css('--mono')}`; ctx.textBaseline = 'middle'; drawDates(ctx, list, X, w, h - 6, d.dates);
    // 大きく細い数字を、線をよけて置く (平均の線は数回おきに間引いて調べる)。薄い縦の帯は、字の下だけ消す
    const lines = () => {
      const l = [...stairs], step = Math.max(1, Math.ceil(n / 160)); let a = null;
      for (let i = 0; i < n + step - 1; i += step) { const k = Math.min(i, n - 1); if (av[k] == null) continue; const b = [X(k), Y(av[k])]; if (a) l.push([...a, ...b]); a = b; }
      if (S.goal) l.push([L, Y(S.goal), w, Y(S.goal)]);
      return l;
    };
    const note = (at, box, num, unit, subs, color, a) => { if (a >= 1) ctx.clearRect(at.x - 3, at.y - 1, box.w + 6, box.h - 6); read(ctx, at.x, at.y + 15, num, unit, subs, color, muted, a); };
    const place = (box, want, l) => spot({ x0: L + 2, x1: w - 2, y0: 2, y1: bot - 2 }, box.w, box.h, want, (a, b, c, d) => l.some(s => crosses(s, a - 3, b - 2, c + 3, d + 2)));
    const unit = ev().moves ? T('moves') : '';
    // なぞっている間は、その 1 回。離しているときは、いちばん新しい自己ベスト
    if (U.gx != null) {
      let i = cl(Math.round((U.gx - L - 5) / (w - L - 12) * (n - 1)), 0, n - 1); const near = pb.reduce((a, k) => Math.abs(X(k) - U.gx) < Math.abs(X(a ?? -1e6) - U.gx) ? k : a, null); if (near != null && Math.abs(X(near) - U.gx) < 9) i = near;
      const is = pb.includes(i), color = is ? gold : fg, num = fmt(v[i]), subs = [`${dayText(list[i].at)}${is ? '  ★ ' + G.pb : ''}`, ...(av[i] == null ? [] : [`${G.avg} ${fmt(av[i])}`])];
      const box = readSize(ctx, num, unit, subs), at = place(box, { x: X(i) + 10 + box.w > w ? X(i) - 10 - box.w : X(i) + 10, y: 4 }, lines());
      const under = X(i) > at.x - 4 && X(i) < at.x + box.w + 4;
      hair(ctx, X(i), under ? Math.max(6, at.y + box.h + 2) : 6, X(i), bot - 6, fg, 0.35); pt(ctx, X(i), Y(v[i]), 3.5, color);
      note(at, box, num, unit, subs, color, 1);
    } else if (pb.length) {
      const a = done ? 1 : Draw.fade(ms, DRAW_MS - 300, 300); if (!a) return;
      const i = pb[pb.length - 1], num = fmt(v[i]), box = readSize(ctx, num, unit, [G.pb]), x = X(i), y = Y(v[i]);
      const key = `${w} ${S.goal}`;
      if (!f.place || f.place.key !== key) f.place = { key, ...place(box, { x: x - box.w / 2, y: y + 14 }, lines()) };
      // 離れた所に置いたときは、細い線で結ぶ
      const ex = cl(x, f.place.x + 2, f.place.x + box.w - 2), ey = cl(y, f.place.y, f.place.y + box.h), far = Math.hypot(ex - x, ey - y);
      note(f.place, box, num, unit, [G.pb], gold, a);
      if (far > 18) hair(ctx, x + (ex - x) * 7 / far, y + (ey - y) * 7 / far, ex, ey, gold, 0.4 * a);
      ring(ctx, x, y, 6, gold, 0.4 * a);
    }
  }
  function drawRate(cv) { figure(cv, sigOf(statsData()), paintRate); }
  function rateData(ctx, w) {
    const list = statsData(), v = list.map(eff), n = v.length; if (n < 2) return { n };
    const g = cut(v).g, a = rolling(v, Math.max(10, span(n)), t => t < g ? 100 : 0), X = i => 43 + (w - 50) * i / (n - 1);
    ctx.font = `10px ${css('--mono')}`;
    return { list, n, a, X, dates: dateMarks(ctx, list, X, w) };
  }
  function paintRate(cv, ms, f) {
    const [ctx, w, h] = fit(cv), done = ms >= DRAW_MS, d = figureData(cv, f, w, h, done, () => rateData(ctx, w));
    if (d.n < 2) return;
    const { list, n, a, X } = d, c = css('--green'), Y = p => 8 + (h - 30) * (1 - p / 100);
    grid(ctx, w, [0, 50, 100], Y, p => p + '%');
    const x1 = done ? w : 38 + (w - 38) * Draw.out(ms / DRAW_MS), tip = done ? n - 1 : Draw.cl(Math.round((x1 - 43) / (w - 50) * (n - 1)), 0, n - 1);
    reveal(ctx, cv, d, w, h, done, x1, l => {
      trace(l, a, X, Y); l.lineTo(X(n - 1), Y(0)); l.lineTo(X(a.findIndex(x => x != null)), Y(0)); l.fillStyle = c; l.globalAlpha = 0.07; l.fill(); l.globalAlpha = 1;
      trace(l, a, X, Y); l.strokeStyle = c; l.lineWidth = 2; l.lineJoin = 'round'; l.lineCap = 'round'; l.stroke();
    });
    if (a[tip] != null) head(ctx, X(tip), Y(a[tip]), c);
    ctx.font = `10px ${css('--mono')}`; ctx.textBaseline = 'middle'; drawDates(ctx, list, X, w, h - 6, d.dates);
  }
  // 直近 14 日の回数。1 本の目盛りが何回分か (per) は、いちばん多い日が高さに収まるように決める
  const ROWS = 18;
  function days14() {
    const t = today(), n = Array(14).fill(0); for (const x of S.times) { const k = dayOf(x.at) - t + 13; if (k >= 0 && k < 14) n[k]++; }
    const mx = Math.max(...n, 1);
    return { t, n, per: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(s => mx / s <= ROWS) || Math.ceil(mx / ROWS) };
  }
  function drawBars(cv) { const d = days14(); figure(cv, `${S.cur}|${d.t}|${d.n.join()}`, (c, ms) => paintBars(c, ms, d), 1200); }
  function paintBars(cv, ms, { n, per }) {
    const [ctx, w, h] = fit(cv), bw = w / 14, { tick, text, fade } = Draw, muted = css('--muted'), tw = Math.min(bw - 8, 18);
    n.forEach((c, k) => {
      const x = k * bw + (bw - tw) / 2, rows = Math.ceil(c / per), col = k === 13 ? css('--accent') : css('--blue');
      if (!c) return tick(ctx, x, h - 2, tw, 2, muted, 0.25);
      // 下から順に灯り、通った直後が明るい
      for (let j = 0; j < rows; j++) { const o = (ms - k * 25 - j * 14) / 260; if (o > 0) tick(ctx, x, h - 2 - j * 4, tw, 2, col, Math.min(o, 1) * ((k === 13 ? 0.8 : 0.6) + 0.4 * Math.max(0, 1 - o / 2.4))); }
      text(ctx, String(c), k * bw + bw / 2, h - rows * 4 - 6, muted, { al: 'center', font: `10px ${css('--mono')}`, a: fade(ms, k * 25 + rows * 14) });
    });
  }

  // ---- 計測 ----
  function tick() {
    const away = R.insp || R.ph > 0;
    if (away) { R.lap = null; Draw.hush(); }   // 下見と計測の間は、動きを持ちこまない
    document.body.classList.toggle('away', away);
    if (window.Scene) { Scene.state(away); if (away || U.view !== 0 || !R.pb) Scene.end(); }
    if (window.Sky) Sky.state(R.ph === 3, R.ph === 0 && R.fresh && R.pb);
    document.body.classList.toggle('insp', R.insp && R.ph === 0);
    const ring = $('.ring'), clock = $('#clock'), hint = $('#hint');
    let pb = false;
    if (ring) {
      const cu = Smart.view(), ready = !!(cu && cu.ready);
      pb = !!(R.pb && R.fresh && R.ph === 0 && !R.insp && !ready && R.top && R.top.x === S.times[0]);
      const inI = R.insp && R.ph !== 3, e = R.insp ? (now() - R.i0) / 1000 : 0, last = S.times[0];
      // 色: 下見は 水色 → 黄 (8 秒) → 橙 (12 秒) → 赤 (15 秒)。長押しは赤、準備ができたら緑、計測中は文字の色
      const iTone = e >= 15 ? '--red' : e >= 12 ? '--orange' : e >= 8 ? '--yellow' : '--cyan';
      const tone = css(inI ? (R.ph === 2 ? '--green' : iTone) : ready ? '--green' : R.ph === 1 ? '--red' : R.ph === 2 ? '--green' : R.ph === 3 ? '--fg' : pb ? '--gold' : R.pb ? '--yellow' : '--accent');
      ring.classList.toggle('insp', inI);
      $('#ilabel').textContent = inI ? 'INSPECTION' : ''; $('#ilabel').style.color = css(iTone);
      clock.style.color = tone;
      if (R.ph === 3) { const el = (now() - R.t0) / 1000; clock.textContent = S.live === 2 ? '···' : S.live === 1 ? String(Math.floor(el)) : fmt(el).slice(0, -1); }
      else if (R.insp) clock.textContent = e > 17 ? 'DNF' : e > 15 ? '+2' : String(Math.ceil(15 - e));
      else clock.textContent = last && R.fresh && !ready ? show(last) : ev().moves ? '—' : '0.00';
      clock.classList.toggle('long', clock.textContent.length > 6);
      const k = desk.matches;
      hint.textContent = R.ph ? '\u00a0' : R.insp ? T(k ? 'spaceHold' : 'holdStart') : R.fresh && last && last.pen === 1 ? T('plus2') : R.pb ? T('pb') : ev().moves ? T('fmTap') : inspOn() ? T(k ? 'spaceStart' : 'tapStart') : T(k ? 'spaceHold' : 'holdStart');
      hint.style.color = R.pb && !away ? 'var(--yellow)' : '';
      // 再戦だったら、輪の上で今と昔の光が競走してから結果を出す
      const re = !away && R.fresh && last && last.re, end = re && raceT() >= 1;
      ring.classList.toggle('re', !!re);
      if (re) {
        // 輪の中は 3 行まで: 走っている間は「再戦」、着いたら 昔の自分 / 今回 / 差
        $('#ilabel').textContent = end ? F('past', ago(+re.at), fmt(+re.t)) : T('remTitle'); $('#ilabel').style.color = css('--blue');
        hint.textContent = R.pb && end ? '★ ' + T('pb') : ''; hint.style.color = R.pb ? 'var(--gold)' : '';
      } else if (!away && R.fresh && R.goal) { hint.textContent = F('goalHit', S.goal, R.goal); hint.style.color = 'var(--green)'; }
      if (R.ph === 3 && R.sp) {
        const n = R.sp.length; $('#ilabel').textContent = stName(n); $('#ilabel').style.color = COLORS[n];
        hint.textContent = T(n === stages().length - 1 ? 'spLast' : k ? 'spNextK' : 'spNext');
      }
      ring.classList.toggle('sp', R.ph === 3 && !!R.sp);
      // キューブの案内 (次の手・戻す手・回すとスタート) は、いつもの案内より先に出す
      if (cu && cu.hint != null) { hint.textContent = cu.hint; hint.style.color = cu.warn ? css('--orange') : ready ? css('--green') : ''; }
      hint.classList.toggle('cu', !!(cu && cu.hint != null));
      const rm = $('#rem'); rm.textContent = end ? remText(last) : ''; rm.style.color = end ? css(remDiff(last) > 0 ? '--green' : '--blue') : '';
      // 自己ベストの文字の組 (再戦の画面とキューブの案内があるときは、いまの言葉のまま)
      const top = pb && !re && !(cu && cu.hint != null);
      ring.classList.toggle('pb', pb); ring.classList.toggle('pbt', top);
      if (top) pbText();
      drawRing(tone, css(iTone), e, inI, re && last, ready && !inI, pb);
      showBest(!away && R.fresh && !ready && !re && !R.pb && !R.sweep);
    }
    document.body.classList.toggle('pbest', pb);   // 輪の外へ出る線を、地の色の手前・文字の後ろに描くため
    if (!(R.lap && R.lap.pb)) pbEnd();
    // 手順のタイムを計っている間は、画面いっぱいに出す。どこを押しても止まる
    const go3 = M.ph === 3, run = $('#run');
    if (run.hidden === go3) { run.hidden = !go3; if (go3) { const c = U.modal && U.modal.type === 'case'; run.style.setProperty('--c', COLORS[U.pstep]); $('#runname').textContent = c ? gname(cases()[U.pcase[U.pstep]].n) : ''; $('#runalg').textContent = c ? algOf(U.pcase[U.pstep]).toks.map(t => t.t).join(' ') : ''; $('#runhint').textContent = pt('stop'); } }
    if (go3) $('#runtime').textContent = fmt((now() - M.t0) / 1000).slice(0, -1);
    const mt = document.querySelector('.mt');
    if (mt && mt.dataset.id === M.id) {
      mt.dataset.ph = M.ph;
      if (M.ph === 3) mt.querySelector('.mt-time').textContent = fmt((now() - M.t0) / 1000).slice(0, -1);
      mt.querySelector('.mt-hint').textContent = M.ph === 3 ? T('touchStop') : M.ph === 2 ? T('releaseStart') : M.ph === 1 ? T('holdOn') : T('holdStart');
    }
  }
  // 輪: 60 個の目盛り。待ちは薄く灯る。長押しで赤が満ち、緑で準備完了。計測中は 1 秒で 1 周する光と、1 分で 1 周する内側の線。
  // 下見中は残り時間のぶんだけ灯って時計回りに消えていき、1 秒ごとに内側の輪から波が広がる (残り 3 秒からは倍の速さ)
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // キューブで計ってそろった直後は、段階の色を実際の時間の割合のまま順に塗る。塗る長さ (ミリ秒) を返す
  const SWEEP = 700;
  // 止めた直後は、輪の目盛りが 1 周灯って落ち着く (lap)。段階の色を塗るときは、同じ速さで一緒に進む
  const LAP = 500, TAIL = 350, lapEase = k => 1 - (1 - k) * (1 - k);
  function sweep() { if (R.lap && R.lap.pb) return PB.race;   // 自己ベストのときは、前の記録との競走が色の線も塗る
    R.sweep = calm.matches ? 0 : now(); if (R.sweep && R.lap) Object.assign(R.lap, { at: R.sweep, dur: SWEEP }); tick(); return R.sweep ? SWEEP : 0; }
  // 1 周のあとの輪: 目標の達成は緑で 1 つ (自己ベストは、下の専用の演出)
  function lapRings({ c, rings }) {
    const cv = $('#ring'); if (!cv || U.modal) return;
    const b = cv.getBoundingClientRect(); Draw.halo(b.left + b.width / 2, b.top + b.height / 2, css(c), { r0: b.width / 2 - 6, R: 24 });
  }
  // 自己ベストの演出 (抜いてから、金の輪)。止めた瞬間が 0: 前の自己ベスト (白) と今回 (金) が輪を走り、
  // 抜いた差に目盛りが灯って、金の目盛りと細い輪が広がる。動く間は R.lap.pb があり、ほかの操作で lap が消えると終わりの形になる
  const PB = { race: 950, rest: 2350, spread: 1850, pad: 18 };   // pad: 外へ伸びる目盛りのぶん、輪の canvas を広げる幅 (index.html と同じ値)
  const pbAt = () => R.top.x.re ? REM.race : R.top.prev == null ? 0 : PB.race;   // 再戦は、いまの競走が終わってから広がる
  const io = v => { const k = Draw.cl(v); return k * k * (3 - 2 * k); };
  // 前の記録との差。画面に出ているタイム同士の引き算にする
  function pbDiff(k = 1) {
    const v = eff(R.top.x), p = R.top.prev; if (p == null) return '';
    if (ev().moves) return Number.isInteger(v) && Number.isInteger(p) ? String(Math.round((p - v) * k)) : ((p - v) * k).toFixed(2);
    const cs = t => Math.floor(t * 100 + 1e-6);
    return fmtT(Math.round((cs(p) - cs(v)) * k) / 100);
  }
  function pbText() {
    const el = $('#pbname'), p = R.top.prev, key = [R.top.x.at, eff(R.top.x), p, lang(), R.goal].join('|');
    if (el.dataset.k === key) return;
    el.dataset.k = key;
    el.innerHTML = [...T('pbTop')].map(c => `<span>${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    $('#pbdiff').textContent = p == null ? '' : '−' + pbDiff();
    $('#pbprev').innerHTML = (p == null ? '' : `<span>${F('prevRec', fmt(p))}</span>`) + (R.goal ? `<b>${F('goalHit', S.goal, R.goal)}</b>` : '');
    if (R.lap && R.lap.pb) pbMove();
  }
  // 文字の動き (不透明度と位置だけ)。canvas と同じ時刻に合わせる。動きの途中で描き直されたら、続きから
  let pbAnims = [], spread = null;
  function pbMove() {
    pbAnims.forEach(a => a.cancel()); pbAnims = [];
    const m = pbAt(), past = now() - R.lap.at;
    const go = (el, frames, delay, duration) => { const a = el.animate(frames, { delay, duration, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards' }); a.currentTime = past; pbAnims.push(a); };
    const spans = [...$('#pbname').children];
    spans.forEach((el, i) => go(el, [{ opacity: 0, transform: `translateX(${(i - (spans.length - 1) / 2) * 0.45}em)` }, { opacity: 1, transform: 'none' }], m, 450));
    if (m) go($('#clock'), [{ color: 'var(--fg)' }, { color: 'var(--fg)' }], 0, m);
    go($('#pbdiff'), [{ opacity: 0 }, { opacity: 1 }], m + 120, 300);
    go($('#pbprev'), [{ opacity: 0 }, { opacity: 1 }], m + 650, 350);
  }
  function pbEnd() {
    if (spread) { spread.el.remove(); spread = null; }
    if (!pbAnims.length) return;
    pbAnims.forEach(a => a.finish()); pbAnims = [];
    const d = $('#pbdiff'); if (d && R.top && R.top.prev != null) d.textContent = '−' + pbDiff();
  }
  // 広がる輪 3 つと光の線。画面に固定した層に描く (文字とボタンの後ろ。画面の端では切れる)
  function pbSpread(cv, r, b) {
    if (b <= 0 || b >= PB.spread) { if (spread) { spread.el.remove(); spread = null; } return; }
    const k = r / 144, TAU = Math.PI * 2, { out } = Draw;
    if (!spread) {
      const box = cv.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2, half = Math.ceil(r + 176 * k);
      const l = Math.floor(Math.max(0, x - half)), t = Math.floor(Math.max(0, y - half)), w = Math.ceil(Math.min(innerWidth, x + half)) - l, h = Math.ceil(Math.min(innerHeight, y + half)) - t;
      const el = document.createElement('canvas'), q = Math.min(window.devicePixelRatio || 1, 1.5);
      el.className = 'burst'; el.setAttribute('aria-hidden', 'true'); el.width = w * q; el.height = h * q; el.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${h}px`;
      document.body.append(el);
      // GPU に置くと、この大きな層を作って消したあと、次の解き終わりの表示が待たされることがある。この層だけ CPU で描く (そのぶん重いので、細かさは 1.5 倍まで)
      const ctx = el.getContext('2d', { willReadFrequently: true }); ctx.scale(q, q); ctx.translate(x - l, y - t);
      spread = { el, ctx, far: half };
    }
    const { ctx, far } = spread, gold = css('--gold'), fg = css('--fg');
    ctx.clearRect(-far, -far, far * 2, far * 2); ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const u = (b - 430 - i * 190) / 1000; if (u <= 0 || u >= 1) continue;
      ctx.globalAlpha = 0.75 * (1 - u) ** 1.4; ctx.strokeStyle = gold; ctx.beginPath(); ctx.arc(0, 0, r + (6 + 72 * out(u)) * k, 0, TAU); ctx.stroke();
    }
    for (let i = 0; i < 60; i++) {
      const u = (b - 470 - (i * 7 % 5) * 28) / (820 + (i * 13 % 7) * 50); if (u <= 0 || u >= 1) continue;
      const s = r + (20 + (58 + (i * 29 % 11) * 7) * out(u)) * k, len = (5 + (i * 17 % 4) * 3) * (1 - u * 0.7) * k, a = (i + 0.5) / 60 * TAU, x = Math.sin(a), y = -Math.cos(a);
      ctx.globalAlpha = 0.95 * (1 - u) ** 1.2; ctx.strokeStyle = i % 4 ? gold : fg; ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo(x * (s + len), y * (s + len)); ctx.stroke();
    }
  }
  // 輪の内側の線にかからない大きさにする。字が小さくなりすぎる狭い輪では、差を省く
  function fitBest(el, b) {
    el.textContent = b.text; el.style.fontSize = '';
    const ring = el.parentNode.getBoundingClientRect(), r = el.getBoundingClientRect(), ri = ring.width / 2 - 32, dy = ring.top + ring.height / 2 - r.top - 3;
    const room = 2 * Math.sqrt(Math.max(0, ri * ri - dy * dy)), text = document.createRange(), size = parseFloat(getComputedStyle(el).fontSize);
    const wide = () => { text.selectNodeContents(el); return text.getBoundingClientRect().width; };
    if (wide() > room && size * room / wide() < 8) el.textContent = b.short;
    if (wide() > room) el.style.fontSize = `${Math.floor(size * room / wide() * 10) / 10}px`;
  }
  // 部分の最速は、輪の上の行に小さく出す。出た直後だけ短く光る (描き直しても続きから)
  function showBest(can) {
    const el = $('#sm-best'); if (!el) return;
    const b = can ? Smart.best(S.times[0]) : null; el.hidden = !b; if (!b) return el.classList.remove('lit');
    const key = `${b.key} ${el.parentNode.clientWidth}`; if (el.dataset.k === key) return;
    el.dataset.k = key; el.classList.remove('lit'); fitBest(el, b);
    if (!R.lit || R.lit.key !== b.key) R.lit = { key: b.key, at: now() };
    const past = now() - R.lit.at; if (past < 900) { el.style.animationDelay = `${-Math.round(past)}ms`; el.classList.add('lit'); }
  }
  const raceT = () => calm.matches ? 1 : Math.min((now() - R.stopT) / REM.race, 1);
  // 自己ベストの輪の大きさ。外へ伸びた目盛りが、上の展開図と下のボタンに 4px より近づかない半径にする。
  // 小さい輪は、線の太さと長さも同じ比 (s) で細く短くする
  function pbSize(cv, half) {
    const lim = half + Math.max(0, (cv.parentNode.parentNode.clientHeight - 2 * half) / 2) - 4;
    let r = Math.min(half - 6, lim * 139 / 161); if (r >= 139) r = Math.min(half - 6, lim - 22);
    return { r, s: Math.min(1, r / 139) };
  }
  // 前の記録と目標の行は、内側の線にかかるなら省く (自己ベストと縮めた秒数は、いつも出す)
  function pbFit(cv, rad) {
    const o = cv.getBoundingClientRect(), cx = o.left + o.width / 2, cy = o.top + o.height / 2;
    for (const el of document.querySelectorAll('#pbprev > *')) {
      if (el.dataset.r === String(rad)) continue;
      if (el.hidden) el.hidden = false; const b = el.getBoundingClientRect(); if (!b.width) continue;
      el.dataset.r = rad; el.hidden = Math.hypot(Math.max(cx - b.left, b.right - cx), Math.max(cy - b.top, b.bottom - cy) - 2) > rad;
    }
  }
  // 星のテーマの目盛り: 5 つごとに四方へ光る星、間は小さな星
  const starTick = (ctx, r, five) => { ctx.beginPath(); if (!five) { ctx.arc(0, -r + 5, 1.25, 0, 7); ctx.fill(); return; } const y = -r + 6; ctx.moveTo(0, y - 7); ctx.quadraticCurveTo(.7, y - .7, 5, y); ctx.quadraticCurveTo(.7, y + .7, 0, y + 7); ctx.quadraticCurveTo(-.7, y + .7, -5, y); ctx.quadraticCurveTo(-.7, y - .7, 0, y - 7); ctx.fill(); };
  function drawRing(tone, iTone, e, inI, race, ready, pb) {
    const cv = $('#ring'); if (!cv) return;
    const [ctx, w] = fit(cv), c = w / 2, { r, s } = pb ? pbSize(cv, c - PB.pad) : { r: c - 6, s: 1 }, t = now() / 1000, TAU = Math.PI * 2;
    // 自己ベスト: ms は止めてから、b は抜いてから (広がりの始まり) の時間。動いていないときは終わりの形
    const ms = pb ? (R.lap && R.lap.pb ? now() - R.lap.at : Draw.DONE) : 0, b = pb ? ms - pbAt() : 0, gold = pb ? css('--gold') : '';
    const hold = R.ph === 1 ? Math.min((now() - R.p0) / 300, 1) : 0, el = R.ph === 3 ? (now() - R.t0) / 1000 : 0, sweep = (el % 1) * 60, left = Math.max(1 - e / 15, 0) * 60;
    const xmas = H.on && !inI && R.ph === 0 && !ready;   // 飾りがある間、待ちの目盛りは電球になる
    ctx.fillStyle = tone;
    if (pb) {
      // 抜いた所から目盛りが金色に灯り、外へ伸びて少し長いまま残る
      const base = css('--accent');
      for (let i = 0; i < 60; i++) {
        const five = i % 5 === 0, q = b - (1 - Math.sqrt(1 - i / 60)) * 620, on = q > 0, ext = on ? Draw.out(q / 260) * (1 - 0.55 * io((q - 420) / 700)) * (five ? 22 : 13) * s : 0;
        ctx.save(); ctx.translate(c, c); ctx.rotate(i * TAU / 60); ctx.fillStyle = on ? gold : base; ctx.globalAlpha = on ? 0.72 + 0.28 * (1 - Draw.cl((q - 300) / 900)) : 0.22;
        ctx.beginPath(); ctx.roundRect(-s, -r - ext, 2 * s, (five ? 12 : 7) * s + ext, s); ctx.fill(); ctx.restore();
      }
    } else for (let i = 0; i < 60; i++) {
      const lit = inI ? (e >= 15 ? 0.35 + 0.3 * Math.sin(t * 10) : i >= 60 - left ? 1 : 0.12) : R.ph === 2 || ready ? 1 : R.ph === 1 ? (i < hold * 60 ? 1 : 0.15) : R.ph === 3 ? Math.min(Math.max(1 - ((sweep - i + 60) % 60) / 24, 0.15), 1) : 0.22;
      ctx.save(); ctx.translate(c, c); ctx.rotate(i * TAU / 60); ctx.globalAlpha = lit;
      if (xmas) [ctx.fillStyle, ctx.globalAlpha] = H.bulb(i);
      if (!xmas && S.theme === 'hoshi') { ctx.globalAlpha = Math.min(1, lit * 1.5 + .06); starTick(ctx, r, i % 5 === 0); ctx.restore(); continue; }
      if (!xmas && i % 5 === 0 && window.Scene && Scene.mark(ctx, r)) { ctx.restore(); continue; }
      ctx.beginPath(); if (xmas) ctx.roundRect(-1.5, -r, 3, i % 5 === 0 ? 12 : 8, 1.5); else ctx.roundRect(-1, -r, 2, i % 5 === 0 ? 12 : 7, 1); ctx.fill(); ctx.restore();
    }
    // 1 周の明るさ: 通った直後がいちばん明るく、TAIL かけて落ち着く
    const lap = !inI && R.ph === 0 && R.lap && !R.lap.pb;
    if (lap) {
      const ms = now() - lap.at, lit = lapEase(Math.min(Math.max(ms / lap.dur, 0), 1)) * 60;
      ctx.fillStyle = lap.c ? css(lap.c) : tone;
      for (let i = 0; i < lit; i++) {
        const glow = 1 - Math.max(0, ms - (1 - Math.sqrt(1 - i / 60)) * lap.dur) / TAIL; if (glow <= 0) continue;
        ctx.save(); ctx.translate(c, c); ctx.rotate(i * TAU / 60); ctx.globalAlpha = glow; ctx.beginPath(); ctx.roundRect(-1, -r, 2, i % 5 === 0 ? 12 : 7, 1); ctx.fill(); ctx.restore();
      }
    }
    const ri = r - 22 * s, circle = (rad, col, a, lw, from = 0, to = TAU) => { ctx.globalAlpha = Math.max(a, 0); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(c, c, rad, from - TAU / 4, to - TAU / 4); ctx.stroke(); };
    circle(ri, css('--muted'), 0.18, 1);
    // 段階ごとに計るときは、1 分で 1 周する線を段階の色で塗り分ける (1 分を過ぎたら、いまの段階の色だけ)
    if (R.ph === 3 && R.sp) { const cols = ['--cyan', '--green', '--accent', '--purple'], b = [0, ...R.sp, el]; if (el < 60) for (let i = 0; i < b.length - 1; i++) circle(ri, css(cols[i]), 0.95, 4, b[i] / 60 * TAU, b[i + 1] / 60 * TAU); else circle(ri, css(cols[R.sp.length]), 0.95, 4, 0, (el % 60) / 60 * TAU); }
    else if (R.ph === 3) circle(ri, tone, 0.7, 2, 0, (el % 60) / 60 * TAU);
    // 解いた直後は、棒の代わりに輪を段階の色で塗り分ける (再戦の競走のときは、輪はそちらが使う)
    const sp = !inI && !race && !ready && R.ph === 0 && R.fresh && splitShown() && S.times[0] && parts(S.times[0]);
    if (sp) {
      const all = sp.reduce((a, b) => a + b, 0) || 1, k = R.sweep ? Math.min((now() - R.sweep) / SWEEP, 1) : 1, head = (pb && R.top.prev != null ? io(ms / 900) : lapEase(k)) * TAU; let a = 0;
      sp.forEach((v, i) => { const z = a + v / all * TAU, g = Math.min(0.05, (z - a) / 3); if (head > a + g) circle(ri, css(['--cyan', '--green', '--accent', '--purple'][i]), 1, 5 * s, a + g, Math.min(z - g, head)); a = z; });
    }
    if (inI) {
      const beat = e >= 12 ? (e * 2) % 1 : e % 1;
      circle(ri + beat * 14, iTone, 0.55 * (1 - beat), 2);
      circle(ri, iTone, 0.35, 1);
      if (R.ph === 1) circle(ri, css('--green'), 1, 3, 0, hold * TAU);
      if (R.ph === 2) circle(ri, css('--green'), 0.6 + 0.4 * Math.sin(t * 8), 3);
    } else if (R.ph === 2) circle(ri, css('--green'), 0.3 + 0.3 * Math.sin(t * 8), 2);
    if (race && !inI && R.ph === 0) {
      // 先に着くほうが 1 周した所で止まる。遅いほうは、その時点で進んでいた所まで
      const a = eff(race), b = +race.re.t, m = Math.min(a, b), k = 1 - Math.pow(1 - raceT(), 2);
      for (const [v, col, rad] of [[b, '--blue', ri - 4 * s], [a, '--accent', ri + 4 * s]]) {
        const to = (isFinite(v) ? m / v : 0) * k * TAU, th = to - TAU / 4;
        circle(rad, css(col), 0.75, 2.5 * s, 0, to);
        ctx.globalAlpha = 1; ctx.fillStyle = css(col); ctx.beginPath(); ctx.arc(c + rad * Math.cos(th), c + rad * Math.sin(th), 4.5 * s, 0, TAU); ctx.fill();
      }
    }
    if (pb && !race && R.top.prev != null) {
      // 前の自己ベスト (白) と今回 (金)。金が 1 周し、白は縮めた差のぶんだけ手前で止まる。段階の色の線があれば、それが今回の線
      const q = io(ms / 900), gap = Draw.cl((1 - eff(R.top.x) / R.top.prev) * TAU, 0.09, TAU / 4), past = q * (TAU - gap), f = Draw.out((ms - PB.race) / 400);
      const at = (rad, a) => [c + rad * Math.sin(a), c - rad * Math.cos(a)], dot = (rad, a, col, size) => { ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(...at(rad, a), size * s, 0, TAU); ctx.fill(); };
      const mine = sp ? ri : ri + 4 * s, old = sp ? ri - 6 * s : ri - 4 * s, fg = css('--fg');
      if (!sp) circle(mine, gold, 0.95, 2.4 * s, 0, q * TAU);
      circle(old, fg, 0.7 - 0.35 * f, Math.max(1, 1.6 * s), 0, past);
      if (q < 1) { dot(mine, q * TAU, gold, 3.4); dot(old, past, fg, 2.6); }
      // 差の目盛りは 3.5px より詰めない (詰まると塗りつぶしに見える)
      const n = Draw.cl(Math.floor(gap * ri / 3.5), 1, 5);
      if (f > 0) for (let i = 0; i <= n; i++) {
        const a = TAU - gap * (i / n);
        ctx.globalAlpha = f * 0.95; ctx.strokeStyle = gold; ctx.lineWidth = Math.max(1, 1.5 * s); ctx.beginPath(); ctx.moveTo(...at(ri - (sp ? 10 : 9) * s, a)); ctx.lineTo(...at(ri + (sp ? -4 : 1) * s, a)); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    if (pb) pbFit(cv, ri - 4 * s - 1);
    if (pb && R.lap && R.lap.pb) {
      // 広がりは、テーマごとの演出に任せる (動きを減らす設定や、演出のないテーマでは輪と光の線)
      const own = b > 380 && window.Scene && Scene.burst(S.theme, cv, r, b - 380); if (b > 380 && (!own || S.theme === 'hoshi')) pbSpread(cv, r, b);
      // 縮めた秒数を数え上げる
      const d = $('#pbdiff'), v = R.top.prev == null ? '' : '−' + pbDiff(io((b - 120) / 520));
      if (d && !race && d.textContent !== v) d.textContent = v;
    }
  }
  let prevT = now();
  function frame() {
    const t = now(), dt = (t - prevT) / 1000; prevT = t;
    const race = t - R.stopT < REM.race + 200;   // 終わった次の 1 回も描く (端末が重くて間があいても、結果が出ないまま止まらないように)
    const swept = R.sweep && t - R.sweep >= SWEEP; if (swept) R.sweep = 0;
    const lap = R.lap;
    if (lap && lap.rings && !lap.rung && t - lap.at >= lap.dur * 0.7) { lap.rung = true; lapRings(lap); }
    const lapped = lap && t - lap.at >= lap.dur + (lap.pb ? 0 : TAIL); if (lapped) R.lap = null;
    if ((spread || pbAnims.length) && !(R.lap && R.lap.pb)) pbEnd();
    if (H.frame(dt) || R.ph > 0 || R.insp || M.ph === 3 || race || R.tail || R.sweep || swept || R.lap || lapped) tick();
    R.tail = race;
    // 手順の再生。step は 1 手だけの送り (1) と戻し (-1)、wait は動き出す前に最初の形を見せておく秒数
    const go = dt * pace();
    if (P && P.playing && P.wait > 0) { P.wait -= go; if (P.view) paintPlay(); }
    else if (P && P.step < 0) { P.t = Math.max(0, P.t - dt / 0.38); if (!P.t) P.step = 0; paintPlay(); }
    // 記録の時計どおりに進む再生 (smartcoach.js)。1 本の時計で動かすので、時刻も傾きも後戻りしない
    else if (P && P.playing && P.run) { if (P.run(go * 1000)) paintPlay(); else { P.playing = false; replayed(); } }
    else if (P && (P.playing || P.step)) {
      P.t += P.step ? dt / 0.38 : go / (P.dur ? P.dur[P.i] : 0.3);
      if (P.t >= 1) { for (let n = P.size ? P.size(P.i) : 1; n; n--) P.e.turn(P.cur, P.toks[P.i++]); P.t = 0; P.step = 0; if (P.i >= P.toks.length) { P.playing = false; replayed(); } else if (P.playing && P.rest) P.wait = P.rest[P.i]; }
      paintPlay();
    }
    if (U.modal && U.modal.type === 'fm') fmTick();
    requestAnimationFrame(frame);
  }
  // 再生が終わったときなど: 立方体の向きと再生位置を保ったまま描き直す
  function render0() { const keep = P; render(); if (keep) { P = keep; paint(); } }

  // 画面を消さない理由 (計測 / キューブを回している) ごとに持つ。どれか 1 つでも残っていれば放さない
  const awake = new Set(); let asking = false;
  async function wake(on, why = 'time') {
    if (on) awake.add(why); else awake.delete(why);
    try {
      if (awake.size && navigator.wakeLock && (!lock || lock.released) && !asking) { asking = true; try { lock = await navigator.wakeLock.request('screen'); } finally { asking = false; } }
      if (!awake.size && lock) { const l = lock; lock = null; await l.release(); }
    } catch (e) { /* 使えない端末ではそのまま */ }
  }
  function press() {
    if (R.ph === 3) return tap();
    if (R.sweep) { R.sweep = 0; R.lap = null; tick(); }   // そろった直後の動きの途中でも、始める操作が来たらすぐ終える
    if (now() - R.stopT < 400 || Smart.justStopped()) return;
    R.lap = null;
    if (ev().moves) { if (!U.fm || U.fm.scr !== scr) U.fm = { scr, val: '', t0: Date.now() }; U.modal = { type: 'fm', scr }; renderModal(); paint(); fmTick(); return; }
    if (inspOn() && !R.insp) { R.insp = true; R.i0 = now(); R.skip = true; R.pb = false; wake(true); return tick(); }
    R.ph = 1; R.p0 = now(); R.skip = false; tick();
    clearTimeout(R.timer);
    R.timer = setTimeout(() => { if (R.ph === 1) { R.ph = 2; buzz(15); tick(); } }, 300);
  }
  function release() {
    if (R.skip) { R.skip = false; return; }
    if (R.ph === 2) {
      const e = R.insp ? (now() - R.i0) / 1000 : 0;
      R.pen = e > 17 ? 2 : e > 15 ? 1 : 0; R.ins = R.insp ? e * 1000 : null; R.insp = false; R.ph = 3; R.smart = false; R.t0 = now(); R.pb = false; R.sp = splitOn() ? [] : null; R.tapT = R.t0; wake(true); Smart.handStart();
    } else if (R.ph === 1) R.ph = 0;
    tick();
  }
  const ms = v => Math.round(v * 1000) / 1000;
  // 計測中のタップ。段階ごとに計るときは、最後の 1 回の前までが区切りになる。
  // 両手で同時に触れたときに 2 回と数えないよう、0.25 秒以内の続きは無視する。0.7 秒押し続けたら、押した瞬間のタイムで終わる
  function tap() {
    if (R.smart) return Smart.press();   // キューブが見ている計測は、smart.js が止め方を決める
    if (!R.sp) return stop();
    const t = now(); if (t - R.tapT < 250) return; R.tapT = t;
    if (R.sp.length === stages().length - 1) return stop();
    R.sp.push(ms((t - R.t0) / 1000)); buzz(12); tick();
    clearTimeout(R.hold); R.hold = setTimeout(() => { if (R.ph === 3 && R.tapT === t) { R.sp = null; stop(t); } }, 700);
  }
  const letGo = () => clearTimeout(R.hold);
  function stop(at = now()) {
    letGo(); const x = { t: ms((at - R.t0) / 1000), pen: R.pen || 0, at: Math.floor(Date.now() / 1000), scr };
    if (R.sp && R.sp.length && R.sp.length === stages().length - 1) x.sp = R.sp; R.sp = null;
    record(x);
  }
  // 1 本の記録を残して、自己ベストや目標の達成を調べる
  const hush = () => { $('#say').textContent = ''; };   // 読み上げ用の「自己ベスト」。取り消したら一緒に消す
  function record(x, smart) {
    const b = bestOf(); hush();
    if (rem && rem.scr === scr) { x.re = { t: rem.t, at: rem.at }; rem = null; }
    const g0 = S.goal ? goalSteps() : [];
    S.times.unshift(x); save(); Tally.hit('t:' + S.now.ev, ...(smart ? ['smart'] : []));
    const hit = S.goal ? goalSteps().filter((g, i) => g.ok && !g0[i].ok).pop() : null; R.goal = hit ? hit.k : '';
    R.ph = 0; R.stopT = now(); R.fresh = true; R.pb = isFinite(eff(x)) && (b == null || eff(x) < b);
    R.top = { x, prev: b };
    R.lap = calm.matches ? null : R.pb ? { at: R.stopT, pb: true, dur: pbAt() + PB.rest } : { at: R.stopT, dur: LAP, c: R.goal ? '--green' : '', rings: R.goal ? 1 : 0 };
    buzz(R.pb ? [20, 60, 20] : 25); wake(false);
    Smart.ended();
    const was = scr; newScr(); render(); if (R.pb && b != null) H.best(); if (Daily.done(x, was)) { R.fresh = false; R.lap = null; }
    if (R.pb && R.fresh) $('#say').textContent = F('pbSay', fmt(eff(x)), pbDiff());
  }
  // 止めた直後の動きの途中でほかの操作をしたら、すぐ最後の姿に (両手で止めたときの 2 本めの指は数えない)
  for (const k of ['pointerdown', 'keydown']) document.addEventListener(k, () => { if (now() - R.stopT < 400) return; if (window.Scene) Scene.end(); if (R.lap) { R.lap = null; tick(); } }, true);
  // 直前の記録を OK / +2 / DNF に直す。自己ベストかどうかも数え直す
  function setPen(i) {
    if (S.times[0].pen !== i) R.goal = ''; S.times[0].pen = i; save(); R.fresh = true; R.pb = isPb(0); if (!R.pb) hush();
    if (R.lap && R.lap.pb) R.lap = null;
    if (!R.top || R.top.x !== S.times[0]) { const old = S.times.slice(1).map(eff).filter(isFinite); R.top = { x: S.times[0], prev: old.length ? Math.min(...old) : null }; }
    render();
  }
  function cancelInsp() { R.insp = false; R.ph = 0; wake(false); tick(); }

  // 練習の印 (段階:番号) から種目
  const evOfPt = id => { const k = kitOf(+String(id).split(':')[0]); return k ? k.ev : '333'; };
  function mtPress(el) {
    if (M.ph === 3) {
      M.val = Math.round((now() - M.t0)) / 1000; M.ph = 0; M.stopT = now();
      const x = { id: M.id, t: M.val, at: Math.floor(Date.now() / 1000) }; if (U.modal && U.modal.type === 'case') x.a = algKey(algOf(U.pcase[U.pstep]).toks);   // どの手順で計ったか
      const l = ptOf(M.id), best = l.length && x.t < Math.min(...l.map(p => p.t));
      S.ptimes.unshift(x); save(); Tally.hit('p:' + evOfPt(x.id)); buzz(25); Smart.ended(); render0();
      // 計測の輪と同じ、細い輪が 1 つ (自己ベストは金色)
      return cheer($(`.mt[data-id="${M.id}"] .mt-time`), best ? '--yellow' : COLORS[U.pstep].slice(4, -1));
    }
    if (now() - M.stopT < 400) return;
    M.id = el.dataset.id; M.ph = 1; tick();
    clearTimeout(M.timer);
    M.timer = setTimeout(() => { if (M.ph === 1) { M.ph = 2; buzz(15); tick(); } }, 300);
  }
  function mtCancel() { M.ph = 0; M.stopT = now(); render0(); }
  function mtRelease() {
    if (M.ph === 2) { M.ph = 3; M.t0 = now(); M.val = null; } else if (M.ph === 1) M.ph = 0;
    tick();
  }

  // ---- 練習の出題 ----
  function rndNext() {
    const p = pool(), prev = U.rnd && U.rnd.step === U.pstep ? U.rnd.c : -1;
    let c; do { c = pick(p); } while (p.length > 1 && c === prev);
    U.rnd = { step: U.pstep, c, auf: Math.floor(Math.random() * eng().auf.length), show: false }; M.val = null; M.ph = 0;
  }
  function qNext() {
    const cs = D.cases[2], prev = U.q ? U.q.c : -1;
    // 苦手なケースほど出やすくする
    const w = cs.map((_, i) => i === prev ? 0 : 1 + 3 * (1 - (qStats(i) ?? 0.5)));
    let r = Math.random() * w.reduce((a, b) => a + b, 0), c = 0;
    while ((r -= w[c]) > 0) c++;
    const same = cs.map((_, i) => i).filter(i => i !== c && cs[i].g === cs[c].g).sort(() => Math.random() - 0.5);
    const rest = cs.map((_, i) => i).filter(i => i !== c && cs[i].g !== cs[c].g).sort(() => Math.random() - 0.5);
    const opts = [c, ...[...same, ...rest].slice(0, 3)].sort(() => Math.random() - 0.5);
    U.q = { c, opts, auf: Math.floor(Math.random() * 4), rot: Math.floor(Math.random() * 4), pick: -1, t0: now(), t: 0 };
  }

  // ---- はじめての方へ: スクランブルの読み方、計り方、画面の言葉 ----
  // 計測の画面の入口は、記録が 5 本たまるまで。あとは設定から開ける
  const firstTime = () => S.now.ev === '333' && !Daily.on(scr) && S.sess.reduce((a, s) => a + s.times.length, 0) < 5;
  const GT = {
    ja: {
      t: 'はじめての方へ', read: '記号の読み方', hold: '白を上、緑を手前にして持ちます。記号を押すと、キューブが動きます。',
      face: { R: '右', L: '左', U: '上', D: '下', F: '手前', B: '奥' }, say: (f, k) => `${f}の面を、${['', '時計回りに 90 度', '180 度', '反時計回りに 90 度'][k]}`, cw: '時計回りは、その面を正面から見たときの向きです。', kinds: '回し方',
      how: '計り方',
      steps: k => ['上に並んだ記号を、左から順に回して混ぜます。絵と同じ模様になれば準備完了です。', ...(S.insp ? [`${k ? 'スペースキーを押す' : '画面をタップする'}と、15 秒の下見が始まります。この間に、どこからそろえるか考えます。いらないときは「インスペクション」を押すと切れます。`] : []), `${k ? 'スペースキー' : '画面'}を長押しして、${k ? '' : '指を'}離すとスタートです。`, `そろったら、${k ? 'スペースキーを押して' : '画面をタップして'}止めます。`],
      words: '画面の言葉',
      list: [['+2', '最後の面が 45 度より大きくずれて止まったとき。2 秒足します。'], ['DNF', 'そろわないまま終わったとき。平均では、いちばん遅い回として数えます。'], ['ao5・ao12', '最近の 5 回と 12 回の平均。いちばん速い回と遅い回は除きます。'], ['段階ごと', 'そろえる途中の区切りで画面をタップすると、どこに時間がかかったかが分かります。自分の解き方が決まってからで大丈夫です。']],
      go: '計ってみる'
    },
    en: {
      t: 'New to timing?', read: 'Reading the scramble', hold: 'Hold the cube with white on top and green in front. Press a letter to see the turn.',
      face: { R: 'right', L: 'left', U: 'top', D: 'bottom', F: 'front', B: 'back' }, say: (f, k) => `Turn the ${f} face ${['', '90° clockwise', '180°', '90° counterclockwise'][k]}`, cw: 'Clockwise is as seen when you look straight at that face.', kinds: 'Kind of turn',
      how: 'Timing a solve',
      steps: k => ['Follow the letters from left to right to mix your cube. When it matches the picture, you are ready.', ...(S.insp ? [`${k ? 'Press space' : 'Tap the screen'} to start a 15-second inspection, time to plan your first moves. Press “Inspection” to turn it off.`] : []), `Hold ${k ? 'space' : 'the screen'}, then let go to start.`, `${k ? 'Press space' : 'Tap the screen'} when it is solved.`],
      words: 'Words on the screen',
      list: [['+2', 'The last face stopped more than 45° out of line. Adds 2 seconds.'], ['DNF', 'Did not finish. It counts as the slowest solve in an average.'], ['ao5, ao12', 'The average of your last 5 or 12 solves, without the fastest and the slowest.'], ['Splits', 'Tap at each step of your solve to see where the time goes. This can wait until you have a method of your own.']],
      go: 'Try it'
    }
  };
  const gt = k => GT[lang() === 'ja' ? 'ja' : 'en'][k];
  let G = { f: 'R', k: 1, raf: 0 };
  const gTok = () => G.f + ['', '', '2', "'"][G.k];
  function mGuide() {
    const on = v => `class="${v ? 'on' : ''}" aria-pressed="${v}"`;
    return `<div class="guide"><h2>${gt('read')}</h2><p>${gt('hold')}</p>
      <canvas id="gcv" class="cube" aria-hidden="true"></canvas><div class="g-say" aria-live="polite"><b class="mono" id="gtok"></b><span id="gsay"></span></div>
      <div class="g-face">${Object.keys(gt('face')).map(f => `<button ${on(G.f === f)} data-a="gFace" data-v="${f}">${f}</button>`).join('')}</div>
      <div class="seg g-kind" role="group" aria-label="${gt('kinds')}">${[1, 3, 2].map(k => `<button ${on(G.k === k)} data-a="gKind" data-i="${k}"></button>`).join('')}</div><p class="small muted">${gt('cw')}</p>
      <h2>${gt('how')}</h2><ol>${gt('steps')(desk.matches).map(x => `<li>${x}</li>`).join('')}</ol>
      <h2>${gt('words')}</h2><dl>${gt('list').map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
      <button class="btn soft" data-a="gGo">${gt('go')}</button></div>`;
  }
  // 選んだ記号の文を書き、そろった形から 1 回だけ回して見せる
  function drawGuide(run) {
    if (!$('#gcv')) return;
    for (const b of document.querySelectorAll('.guide [data-a="gFace"], .guide [data-a="gKind"]')) { const kind = b.dataset.a === 'gKind', v = kind ? +b.dataset.i === G.k : b.dataset.v === G.f; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); if (kind) b.textContent = G.f + ['', '', '2', "'"][b.dataset.i]; }
    $('#gtok').textContent = gTok(); $('#gsay').textContent = gt('say')(gt('face')[G.f], G.k);
    cancelAnimationFrame(G.raf); const tok = C.parse(gTok())[0], t0 = now(), dur = G.k === 2 ? 900 : 600;
    const step = () => {
      const cv = $('#gcv'); if (!cv) return; const k = run && !calm.matches ? Math.max(0, Math.min((now() - t0 - 150) / dur, 1)) : 1, [ctx, w, h] = fit(cv);
      C.draw(ctx, k < 1 ? C.solved() : C.apply(C.solved(), [tok]), w, h, { yaw: -38, pitch: 28, palette: stickers(), anim: k > 0 && k < 1 ? { ...tok, t: ease(k) } : null });
      if (k < 1) G.raf = requestAnimationFrame(step);
    }; step();
  }

  // ---- 操作 ----
  const ACT = {
    guide() { G.f = 'R'; G.k = 1; U.modal = { type: 'guide' }; renderModal(); }, gFace(_, el) { G.f = el.dataset.v; drawGuide(true); }, gKind(k) { G.k = +k; drawGuide(true); }, gGo() { if (U.view) { U.modal = null; ACT.tab(0); } else ACT.close(); },
    tab(i) { if (R.ph || R.insp || M.ph === 3) return; if (U.modal) { const k = U.modal.type; U.modal = null; Smart.closed(k); } R.lap = null; U.from = null; const d = ORDER.indexOf(i) > ORDER.indexOf(U.view) ? 1 : -1; U.view = i; if (i === 4) Daily.open(); if (i === 3) followEv(); R.fresh = false; R.pb = false; U.edit = false; setP(); swap(d); H.tab(); },
    settings() { U.msg = ''; U.imp = null; U.set = ''; U.modal = { type: 'settings' }; renderModal(); },
    setGo(_, el) { const k = el.dataset.v; U.set = k; U.msg = ''; U.imp = null; renderModal(); if (wide.matches) { Draw.enter($('#modal .setpage'), 8); const e = $(`#modal [data-a="setGo"][data-v="${k}"]`); if (e) e.focus({ preventScroll: true }); } else { $('#modal').scrollTop = 0; Draw.enter($('#modal .sheet'), 8); } },
    setBack() { const k = U.set; U.set = ''; U.imp = null; renderModal(); $('#modal').scrollTop = 0; Draw.enter($('#modal .sheet'), -8); const e = $(`#modal [data-v="${k}"]`); if (e) e.focus({ preventScroll: true }); },
    close() { const k = U.modal && U.modal.type; U.modal = null; Smart.closed(k); if (k === 'case' && from() && from().direct) return goFrom(); render0(); },
    goFrom() { if (U.from) goFrom(); },
    scr3d() { if (VW.ev !== S.now.ev) { VW.ev = S.now.ev; VW.mcv = Z.view0(VW.ev); } U.modal = { type: 'scr', scr }; renderModal(); paint(); },
    resetView() { cancelAnimationFrame(VW.raf); VW.cv = cvHome(); VW.mcv = Z.view0(S.now.ev); paint(); },
    // 反対側: クロックは左右に、スクエア1 は上下にくるりと回す
    flipView() {
      cancelAnimationFrame(VW.raf); const v = VW.mcv, a = { ...v }, clock = S.now.ev === 'clock', to = clock ? { yaw: a.yaw + 180, pitch: a.pitch } : { yaw: a.yaw, pitch: Math.abs(a.pitch) < 10 ? -28 : -a.pitch }, t0 = now();
      const step = () => { const k = calm.matches ? 1 : Math.min((now() - t0) / 450, 1), e = ease(k); v.yaw = a.yaw + (to.yaw - a.yaw) * e; v.pitch = a.pitch + (to.pitch - a.pitch) * e; paint(); if (k < 1 && VW.mcv === v) VW.raf = requestAnimationFrame(step); }; step();
    },
    insp() { S.insp = !S.insp; save(); U.sw = 'insp'; render(); U.sw = ''; },
    split() { setSplit(splitSaved() ? 0 : 1); U.sw = 'split'; render(); U.sw = ''; },
    scrSz(i) { S.scrSz = i; save(); sizes(); render0(); },
    netSz(i) { S.netSz = i; save(); sizes(); render0(); },
    netStyle(i) { S.netStyle = i; save(); render0(); },
    inspSet(i) { S.insp = !!i; save(); render0(); },
    news() { U.newsNew = newsNew(); U.newsTab = 0; S.news = NEWS.done[0].id; save(); U.modal = { type: 'news' }; render0(); gearDot(); $('#modal').scrollTop = 0; },
    toTheme() { ACT.settings(); const e = $('#modal [data-a="theme"]'); if (e) e.parentElement.scrollIntoView({ block: 'center' }); },
    newsTab(i) { const d = i > U.newsTab ? 8 : -8; U.newsTab = i; renderModal(); $('#modal').scrollTop = 0; Draw.enter($('#modal .news'), d); },
    splitSet(i) { setSplit(i); render0(); },
    spGo(i) { leaveFor(false); U.kitEv = S.now.ev; U.pstep = i; U.view = 3; U.edit = false; setP(); swap(1); },
    pen(i) { setPen(i); },
    discard() { S.times.shift(); save(); hush(); R.fresh = false; R.pb = false; render(); },
    cancelInsp,
    sort(i) { U.sort = i; render(); },
    range(i) { U.range = i; render(); },
    time(i) { U.modal = { type: 'time', i }; renderModal(); },
    mpen(i) { S.times[U.modal.i].pen = i; save(); render(); },
    mdel() { if (!confirm(T('delAsk'))) return; S.times.splice(U.modal.i, 1); save(); U.modal = null; render(); },
    lang(_, el) { S.lang = el.dataset.v; save(); render0(); },
    theme(_, el) { if (S.theme === el.dataset.v) return; U.pkOld = $('#peek .pk-b'); S.theme = el.dataset.v; save(); render0(); },
    live(i) { S.live = i; save(); render0(); },
    deco(i) { S.deco = i; save(); render0(); },
    sleigh() { H.sleigh(); },
    rem(i) { S.rem = i; if (i && rem && !R.ph && !R.insp) { if (scr === rem.scr) newScr(); rem = null; } save(); render0(); },
    card(i) { U.modal = { type: 'card', i }; renderModal(); },
    async cardShare() {
      if (!cardFile) return;
      const i = U.modal.i, text = F('shareText', fmt(eff(S.times[i])), isPb(i)) + '\nhttps://kyuburu.amanolab.jp';
      try { await navigator.share({ files: [cardFile], text }); } catch (e) { if (e.name !== 'AbortError') ACT.cardSave(); }
    },
    cardSave() { if (!cardFile) return; const a = document.createElement('a'), u = URL.createObjectURL(cardFile); a.href = u; a.download = cardFile.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); },
    goalSet() { S.goal = goalGuess(); U.goalEdit = true; save(); render(); },
    goalEdit() { U.goalEdit = true; render(); },
    goalStep(i) { const st = goalStep(i > 0 ? S.goal + 0.01 : S.goal); S.goal = Math.max(1, Math.min(600, i > 0 ? Math.floor(S.goal / st + 1) * st : Math.ceil(S.goal / st - 1) * st)); save(); render(); },
    goalDone() { U.goalEdit = false; render(); },
    goalOff() { S.goal = 0; U.goalEdit = false; save(); render(); },
    scrMove(i) { if (R.ph || R.insp || Daily.on(scr)) return; moveScr(i); R.fresh = false; R.pb = false; U.dir = i; render(); },
    copy() { const el = $('#exp'); el.select(); (navigator.clipboard ? navigator.clipboard.writeText(el.value) : Promise.reject()).catch(() => document.execCommand('copy')); U.msg = T('copied'); $('#setmsg').textContent = U.msg; },
    async fShare() { try { await navigator.share({ files: [dataFile()] }); } catch (e) { if (e.name !== 'AbortError') ACT.fSave(); } },
    fSave() { const f = dataFile(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); say(T('fSaved')); },
    import() { readData($('#imp').value); },
    impStop() { U.imp = null; U.msg = ''; renderModal(); },
    impAdd() { fold(); const { d, smv } = U.imp; U.imp = null; const res = Store.addData(S, d); if (!res) { renderModal(); return say(T('csFull')); } save(); addMoves(smv); done(F('csDone', res.times, res.sess, res.slim)); },
    impRep() {
      if (!confirm(T('resetAsk'))) return;
      const { d, smv } = U.imp; U.imp = null; adopt(d); addMoves(smv); done(T('loaded'));
    },
    sess() { if (R.ph || R.insp) return; U.modal = { type: 'sess' }; renderModal(); paintIcons(); },
    // 種目を選ぶ: その種目の仕分けのうち、最後に記録した所へ。なければ作る
    ev(_, el) { const id = el.dataset.v; if (id !== S.now.ev) { hush(); const l = S.sess.filter(s => s.ev === id).sort((a, b) => (b.times[0] ? b.times[0].at : 0) - (a.times[0] ? a.times[0].at : 0)); const from = S.now; go((l[0] || Store.add(S, id)).id); if (!from.times.length && !from.name && !from.goal && S.sess.length > 1) { S.sess = S.sess.filter(s => s !== from); save(); } } render(); paintIcons(); $('#modal').scrollTop = 0; },
    pickSess(i) { if (i !== S.cur) go(i); U.modal = null; render(); },
    newSess() { go(Store.add(S, S.now.ev, String(S.sess.filter(s => s.ev === S.now.ev).length + 1)).id); render(); paintIcons(); const el = $('#sessname'); el.focus(); el.select(); },
    delSess() { const s = S.now; if (S.sess.length < 2 || !confirm(F('sessDelAsk', s.times.length))) return; const l = others()[0] || S.sess.find(x => x !== s); S.sess = S.sess.filter(x => x !== s); go(l.id); render(); paintIcons(); },
    moveTo(i) { const to = S.sess.find(s => s.id === i), x = S.times[U.modal.i]; if (!to || !x) return; S.times.splice(U.modal.i, 1); Store.merge(to, [x]); save(); U.modal = null; R.fresh = false; R.pb = false; render(); },
    fmSave() { const q = readFm(U.fm.val); if (!q.ok) return; const sol = U.fm.val.trim().replace(/\s+/g, ' '); U.modal = null; U.fm = null; record({ t: q.n, pen: 0, at: Math.floor(Date.now() / 1000), scr, sol }); },
    fmDnf() { if (!confirm(T('fmDnfAsk'))) return; U.modal = null; U.fm = null; record({ t: 0, pen: 2, at: Math.floor(Date.now() / 1000), scr }); },
    pstep(i) { clearTimeout(U.ckT); U.ck = null; const d = i > U.pstep ? 1 : -1; U.kitAt[D.kits.indexOf(kitOf(i))] = i; U.pstep = i; VW.cv = cvHome(); U.edit = false; U.reveal = false; M.val = null; setP(); swap(d); },
    kits() { if (M.ph === 3) return; U.modal = { type: 'kits' }; renderModal(); paintIcons(); },
    near(_, el) { const v = el.dataset.v; ACT.kit(D.kits.findIndex(k => k.ev === D.near[v])); U.near = v; render0(); },
    kit(i) { U.modal = null; U.near = ''; const s = D.kits[i].steps; if (s.includes(U.pstep)) return render0(); if (!s.includes(U.pstep)) ACT.pstep(U.kitAt[i] ?? s[i ? 0 : 1]); },
    src(i) { U.real = !!+i; render0(); },
    pm(i) { VW.cv = cvHome(); U.pm = i; U.edit = false; M.val = null; setP(); render0(); },
    case(i) { U.pcase[U.pstep] = i; U.edit = false; U.editVal = null; U.algAll = false; M.val = null; U.modal = { type: 'case' }; VW.cv = cvHome(); if (cases()[i].l) VW.cv.yaw = 38; setP(); render0(); $('#modal').scrollTop = 0; },
    dim() { S.dim = S.dim ? 0 : 1; save(); const { i, t, playing, step, wait } = P; setP(); seek(i); Object.assign(P, { t, playing, step, wait }); render0(); },   // 再生の途中でも、その続きから
    caseMove(d) { const l = byGroup().flatMap(x => x[1]), k = l.indexOf(U.pcase[U.pstep]); ACT.case(l[(k + d + l.length) % l.length]); },
    known() {
      const id = cid(U.pcase[U.pstep]), k = S.known.indexOf(id); k < 0 ? S.known.push(id) : S.known.splice(k, 1); save(); render0();
      // 覚えたら、✓ の印から細い輪が 1 つ広がる
      const el = k < 0 && $('#modal [data-a="known"]'); if (!el) return;
      const mark = document.createRange(); mark.setStart(el.firstChild, 0); mark.setEnd(el.firstChild, 1); cheer(el, COLORS[U.pstep].slice(4, -1), mark.getBoundingClientRect());
    },
    // 最初から見るときは、始まりの形をひと呼吸見せてから動かす。「もう一度」は形が一気に戻るので長めに
    // 終わったあとに押すと、最初に戻して止めておく。動き出すのは、もう一度押したとき
    play() { if (!P || !P.toks.length) return; P.step = 0; if (P.i >= P.toks.length) { P.playing = false; P.wait = 0; seek(0); return replayed(); } P.playing = !P.playing; P.wait = !P.playing || P.i || P.t ? 0 : 0.4; replayed(); },
    pace(_, el) { S.pace = +el.dataset.v; save(); document.querySelectorAll('.paces button').forEach(b => { const on = +b.dataset.v === S.pace; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); },
    // 1 手ずつ。動いている途中で押したら、同じ向きなら次の手へ、逆向きならその場から引き返す
    stepF() { if (!P) return; const next = () => P.i + (P.size ? P.size(P.i) : 1); if (P.step > 0) seek(next()); P.playing = false; P.wait = 0; P.tau = null; P.step = P.i < P.toks.length ? 1 : 0; if (P.step && calm.matches) { seek(next()); P.step = 0; } replayed(); },
    stepB() { if (!P) return; const on = P.step > 0 || (P.t > 0 && !P.step); P.playing = false; P.wait = 0; P.tau = null; if (!on && P.i) { seek(P.i - 1); P.t = 1; } else if (!on) P.t = 0; P.step = P.t ? -1 : 0; if (calm.matches) P.t = P.step = 0; replayed(); },
    algAll() { U.algAll = !U.algAll; render0(); if (U.algAll) Draw.enter($('#modal .algs'), 0, -8); },
    algPick(_, el) { U.algAll = false; S.algSel = { ...S.algSel, [cid(U.pcase[U.pstep])]: el.dataset.v }; save(); if (el.dataset.v === algOf(U.pcase[U.pstep]).id && P && algKey(P.toks) === algKey(algOf(U.pcase[U.pstep]).toks)) return render0(); M.val = null; setP(); render0(); },
    // U.edit は 'new' (足す) か、直す手順の id
    algAdd() { U.edit = 'new'; U.editVal = U.memoVal = ''; render0(); $('#algin').focus(); checkAlg(); },
    algEdit() { const a = algOf(U.pcase[U.pstep]); U.edit = a.id; U.editVal = a.text; U.memoVal = a.memo; render0(); checkAlg(); },
    algCancel() { U.edit = false; render0(); },
    algDel() {
      if (!confirm(pt('delAsk'))) return; const i = U.pcase[U.pstep], id = cid(i), x = algsOf(i).find(q => q.id === U.edit); if (!x) return;
      if (x.own) { S.myAlgs = S.myAlgs.filter(m => m !== x.src); if (algAt(id, x.key)) algMark(id, x.key, { memo: '' }); } else { if (x.mine) S.myAlgs = S.myAlgs.filter(m => m !== x.mine); algMark(id, x.key, { off: 1 }); }
      if (S.algSel) delete S.algSel[id]; save(); U.edit = false; M.val = null; setP(); render0();
    },
    // 消した「最初からある手順」を、まとめて元に戻す
    algBack() { const i = U.pcase[U.pstep]; for (const x of algsAll(i)) if (x.off) algMark(cid(i), x.key, { off: 0 }); save(); U.edit = false; U.algAll = true; setP(); render0(); },
    algSave() {
      const i = U.pcase[U.pstep], id = cid(i), v = $('#algin').value.trim(), memo = $('#algmemo').value.trim(); if (!v || !algOK(v, i)) return checkAlg();
      const key = algKey(eng().parse(expand(v))), l = algsAll(i), old = l.find(x => x.id === U.edit), same = l.find(x => x.key === key && x !== old);
      if (old && old.key === key) { if (old.own) old.src.a = v; }
      else {
        // 中身を替えた。最初からある手順なら、それを消して新しいものを足す。もうある手順になったら、増やさずにそれを使う
        if (old && old.own && !same) old.src.a = v; else if (!same) S.myAlgs.push({ id, a: v }); if (old && old.own && same) S.myAlgs = S.myAlgs.filter(m => m !== old.src);
        if (old && !old.own) { if (old.mine) S.myAlgs = S.myAlgs.filter(m => m !== old.mine); algMark(id, old.key, { off: 1 }); }
        if (same && same.off) algMark(id, key, { off: 0 });
      }
      const x = algsAll(i).find(q => q.key === key); if (x && x.memo !== memo && (memo || old)) algMark(id, key, { memo });
      S.algSel = { ...S.algSel, [id]: x ? x.id : 'my:' + key }; save(); U.edit = false; M.val = null; setP(); render0();
    },
    mtDel() { if (M.val == null) return; const k = S.ptimes.findIndex(x => x.id === M.id); if (k >= 0) S.ptimes.splice(k, 1); M.val = null; save(); render0(); },
    reveal() { U.reveal = true; setP(); render0(); },
    crossRes(i) { S.cres.unshift({ ok: i === 1, at: Math.floor(Date.now() / 1000) }); S.crossN++; U.reveal = false; save(); setP(); render0(); },
    rndNext() { rndNext(); setP(); render0(); },
    rndShow() { U.rnd.show = true; const v = P; render(); P = v; P.hold = false; paint(); },
    qNext() { qNext(); setP(); render0(); },
    tally(i) { S.noTally = i; if (i) Tally.off(); save(); renderModal(); },
    ckGo() { ckNext(); },
    ckPick(i) { const q = U.ck; if (!q || q.pick != null) return; q.pick = i; q.t = (now() - q.t0) / 1000; S.qlog.unshift({ c: `ck${q.step}:${q.v}`, ok: i === q.v, t: Math.round(q.t * 100) / 100, at: Math.floor(Date.now() / 1000) }); Tally.hit('p:' + kitOf().ev); if (S.qlog.length > 2000) S.qlog.length = 2000; save(); buzz(i === q.v ? 15 : [30, 40, 30]); render0(); if (i === q.v) U.ckT = setTimeout(() => { if (U.ck === q && U.view === 3 && U.pstep === q.step && !U.modal) ckNext(); }, 450); },
    qPick(i) { const q = U.q; if (q.pick >= 0) return; q.pick = i; q.t = (now() - q.t0) / 1000; S.qlog.unshift({ c: q.c, ok: i === q.c, t: Math.round(q.t * 10) / 10, at: Math.floor(Date.now() / 1000) }); Tally.hit('p:' + kitOf().ev); if (S.qlog.length > 2000) S.qlog.length = 2000; save(); buzz(i === q.c ? 15 : [30, 40, 30]); render0(); }
  };
  // ほかのタブが書いたものに、手もとをそろえる。変更はそのつど保存しているので、書かれているほうが新しい
  function fold() {
    if (!Store.changed()) return; const cur = S.cur, ev = S.now.ev, m = U.modal, at = m && m.i != null ? S.times[m.i] : null, d = Store.load();
    for (const k of Object.keys(S)) if (!(k in d)) delete S[k]; for (const k of Object.keys(d)) S[k] = d[k];
    S.cur = (S.sess.find(s => s.id === cur && s.ev === ev) || S.sess.find(s => s.ev === ev) || S.sess[0]).id; Store.mark(S);
    let lost = false; if (at) { m.i = S.times.findIndex(x => x.at === at.at && x.t === at.t); if (m.i < 0) { U.modal = null; lost = true; } }
    if (!app.busy()) { R.fresh = false; R.pb = false; if (S.now.ev !== ev) go(S.cur); if (lost || app.calm() && U.view < 3) render(); }
  }
  addEventListener('storage', e => { if (e.key === Store.KEY) fold(); }); addEventListener('pageshow', fold); document.addEventListener('visibilitychange', () => { if (!document.hidden) fold(); });
  // 書き出しや控えの中身で、設定ごと置き換える
  function adopt(d) {
    const n = Store.shape(d); for (const k of Object.keys(n)) S[k] = n[k];
    for (const k of ['known', 'ptimes', 'cres', 'myAlgs', 'qlog', 'algx']) if (!Array.isArray(S[k])) S[k] = [];
    S.insp = S.insp !== false; S.crossN = +S.crossN || 0; S.live = +S.live || 0; S.deco = +S.deco || 0; S.rem = +S.rem || 0;
    // 置き換えでなくなった分は「消した」に数えない。いまある記録に、前の「消した」印が残らないようにもする
    S.del = { ...d.del }; S.mod = { ...d.mod }; S.ren = { ...d.ren }; Store.mark(S); Store.undel(S); go(S.cur);
  }
  // ファイルにあった手の記録を合わせる。足せたら、控えにも送れるようにする
  const addMoves = l => { if (Smart.merge(l)) Backup.moved(); };
  const say = m => { U.msg = m; const el = $('#setmsg'); if (el) { el.textContent = m; el.scrollIntoView({ block: 'center' }); } };
  const done = m => { U.msg = m; render(); say(m); };
  // ファイルか貼り付けの中身を読む。csTimer のものはすぐ足し、自分の書き出しなら「足す・置き換える」を聞く
  function readData(text) {
    let d = null; text = String(text).replace(/^\uFEFF/, '').trim(); const l = Store.csv(text); if (l) return addCs(l); try { d = JSON.parse(text); } catch (e) { return say(T(text[0] === '{' ? 'cut' : 'badData')); }
    if (Store.csTimer(d)) return addCs(Store.csTimer(d));
    // 手の記録は本体と分けて持つ。記録を足す・置き換えるときに、手の記録の置き場所へ合わせる
    const smv = d && d.smv; if (d) delete d.smv;
    const okList = l => Array.isArray(l) && l.every(x => x && typeof x.t === 'number');
    if (!d || !(okList(d.times) || Array.isArray(d.sess) && d.sess.length && d.sess.every(s => s && Z.EV[s.ev] && okList(s.times)))) return say(T('badData'));
    const at = Store.shape(d).sess.flatMap(s => s.times.map(x => x.at)), last = at.reduce((a, b) => Math.max(a, b), 0);
    U.imp = { d, smv, n: at.length, last: last ? new Date(last * 1000).toLocaleDateString(lang()) : '' }; U.msg = ''; renderModal(); $('#impbox').scrollIntoView({ block: 'center' });
  }
  // ほかのタイマーの記録を足す
  function addCs(l) {
    if (!l.length) return say(T('csNone'));
    fold(); const res = Store.addAll(S, l); if (!res) return say(T('csFull')); save();
    U.msg = F('csDone', res.times, res.sess, res.slim) + (l.skip ? F('csSkip', l.skip) : ''); render(); say(U.msg);
  }
  // 種目の一覧の小さな絵
  function paintIcons() { document.querySelectorAll('canvas[data-ev]').forEach(cv => { const [ctx, w, h] = fit(cv); Look.icon(cv, ctx, w, h, cv.dataset.ev, stickers()); }); paintThumbs(); }
  function setP() { setPlayer(); }
  function swap(dir) { const m = $('#view'); m.style.setProperty('--dir', dir); m.classList.remove('fade'); U.swapping = true; render0(); U.swapping = false; void m.offsetWidth; m.classList.add('fade'); m.scrollTop = 0; scrollTo(0, 0); }
  function checkAlg() {
    const el = $('#algin'), msg = $('#algmsg'); if (!el) return;
    U.editVal = el.value;
    const ok = el.value.trim() && algOK(el.value, U.pcase[U.pstep]);
    msg.textContent = !el.value.trim() ? '' : ok ? T('algOk') : T('algBad'); msg.style.color = ok ? 'var(--green)' : 'var(--orange)';
  }

  // 計測を止めた指を離すと、下から現れた画面のボタンが押されたことになる。その 1 回は受けない
  let eat = false;
  document.addEventListener('click', e => {
    if (eat && e.detail) { eat = false; return; }
    const el = e.target.closest('[data-a]'); if (!el) return;
    const f = ACT[el.dataset.a]; if (f) f(el.dataset.i == null ? undefined : +el.dataset.i, el);
  });
  document.addEventListener('input', e => { if (e.target.id === 'algin') checkAlg(); if (e.target.id === 'algmemo') U.memoVal = e.target.value; if (e.target.id === 'fmin') checkFm();
    if (e.target.id === 'sessname') { S.now.name = e.target.value.trim(); save(); const b = $('.sesslist .on b'); if (b) b.textContent = sessName(S.now); } });
  document.addEventListener('change', async e => {
    if (e.target.id === 'csfile' && e.target.files[0]) { let t = ''; try { t = await e.target.files[0].text(); } catch (err) { /* 下で伝える */ } e.target.value = ''; readData(t); }
  });
  // グラフをなぞると、その回のタイムを出す
  const rub = e => { const c = e.target.id === 'chart' ? e.target : null, x = c && (e.type === 'pointerdown' || e.pointerType === 'mouse' || e.buttons) ? e.clientX - c.getBoundingClientRect().left : null; if (x === (U.gx ?? null)) return; U.gx = x; const ch = $('#chart'); if (ch) drawChart(ch); };
  for (const k of ['pointerdown', 'pointermove']) document.addEventListener(k, rub);
  for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, e => { if (U.gx != null && e.pointerType !== 'mouse') { U.gx = null; const ch = $('#chart'); if (ch) drawChart(ch); } });
  let drag = null;
  document.addEventListener('pointerdown', e => {
    if (M.ph === 3) { eat = true; e.preventDefault(); return mtPress(); }
    eat = !!e.target.closest('#catch') || now() - M.stopT < 400;   // 両手で止めたときの 2 本めの指も、下のボタンに届かせない
    if (e.target.closest('#cancel')) return;
    if (e.target.closest('.pad, #catch') && !e.target.closest('#xtree, #sm-best')) { e.preventDefault(); return press(); }
    const mt = e.target.closest('.mt'); if (mt) { e.preventDefault(); return mtPress(mt); }
    const cv = e.target.closest('canvas.drag'); if (cv) cancelAnimationFrame(VW.raf), drag = { v: cv.dataset.v, x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const v = VW[drag.v]; v.yaw += (e.clientX - drag.x) * 0.6; v.pitch = Math.max(-85, Math.min(85, v.pitch + (e.clientY - drag.y) * 0.6));
    drag.x = e.clientX; drag.y = e.clientY; paint();
  });
  const up = e => {
    letGo();
    if (drag && e.pointerId === drag.id) { drag = null; return; }
    if (R.ph === 1 || R.ph === 2 || R.skip) release();
    if (M.ph === 1 || M.ph === 2) mtRelease();
  };
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  document.addEventListener('keydown', e => {
    if ((e.target.closest && e.target.closest('input, textarea')) || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (R.ph === 3) { e.preventDefault(); if (e.code === 'Escape') R.sp = null; return tap(); }   // 計測中はどのキーでも止まる (段階ごとのときは次へ。Esc はその場で終わる)
    if (M.ph === 3) { e.preventDefault(); return e.code === 'Escape' ? mtCancel() : mtPress(); }
    if (e.code === 'Space' && $('.mt')) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); return mtPress($('.mt')); }
    if (U.modal && U.modal.type === 'case' && !U.edit && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) { e.preventDefault(); return ACT.caseMove(e.code === 'ArrowRight' ? 1 : -1); }
    if (e.code === 'Escape') { if (R.insp || R.ph) cancelInsp(); else if (U.modal) ACT.close(); return; }
    if (U.view === 0 && !U.modal && !R.insp && !R.ph) {
      const d = ev().moves ? null : { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
      if (d != null && S.times[0]) return setPen(d);     // 直前の記録を OK / +2 / DNF に
      if ((e.code === 'Delete' || e.code === 'Backspace') && S.times[0]) { if (confirm(T('delAsk'))) { S.times.shift(); save(); hush(); R.fresh = false; R.pb = false; render(); } return; }
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); return ACT.scrMove(e.code === 'ArrowRight' ? 1 : -1); }
    }
    if (e.code === 'Space' && U.view === 0 && !U.modal) { e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); press(); }
  });
  document.addEventListener('keyup', e => {
    letGo();
    if (e.code === 'Space' && (M.ph === 1 || M.ph === 2)) { e.preventDefault(); return mtRelease(); }
    if (e.code !== 'Space' || (e.target.closest && e.target.closest('input, textarea'))) return;
    if (U.view === 0 && !U.modal) { e.preventDefault(); release(); }       // 選ばれているボタンがスペースで押されないようにする
  });
  document.addEventListener('toggle', e => { if (e.target.matches('.flow')) U[e.target.dataset.k] = e.target.open; }, true);
  // 折りたたみを開くときも、中身が入れかわる
  document.addEventListener('click', e => {
    const s = e.target.closest('details.flow > summary'); if (!s || s.parentNode.open) return;
    const d = s.parentNode; d.classList.add('sm-anim'); setTimeout(() => d.classList.remove('sm-anim'), 250);
  }, true);
  document.addEventListener('contextmenu', e => { if (!(e.target.closest && e.target.closest('input, textarea'))) e.preventDefault(); });
  wide.addEventListener('change', () => { if (U.modal && U.modal.type === 'settings') renderModal(); });
  window.addEventListener('resize', () => { if (U.view === 0) $(innerWidth < 860 ? '.note' : '.ring').append($('#xtree')); paint(); paintIcons(); tick(); });

  // スマホの「戻る」: 開いているものを 1 段ずつ閉じ、計測の画面まで戻ったら、次でアプリを出る。
  // 段の数だけ履歴を積んでおく。触れる前に積んだ履歴は Chrome が「戻る」で飛ばすので、指を離したあとにそろえる
  // 画面の位置は自分で戻す。ブラウザに任せると、ページごと送る作り (iPhone のホーム画面) で、戻ったあとに古い位置へ送り直される
  try { history.scrollRestoration = 'manual'; } catch (e) { /* 使えなければ、そのまま */ }
  let step = (history.state && history.state.step) || 0, moving = false;
  const depth = () => (U.view ? 1 : Daily.on(scr) ? 2 : 0) + (U.modal ? setSub() ? 2 : 1 : 0) + (R.insp || R.ph || M.ph === 3 ? 1 : 0) + (from() ? from().d : 0) + Smart.depth();
  function syncBack() {
    if (moving) return; const d = depth();
    if (d < step) { moving = true; history.go(d - step); return; }
    while (step < d) history.pushState({ step: ++step }, '');
  }
  function stepBack() {
    if (M.ph === 3) mtCancel(); else if (R.ph === 3) { R.sp = null; tap(); } else if (R.ph || R.insp) cancelInsp();
    else if (U.modal) { if (setSub()) ACT.setBack(); else if (!Smart.back()) ACT.close(); } else if (from()) goFrom(); else if (U.view) ACT.tab(0); else if (Daily.on(scr)) ACT.dQuit();
  }
  window.addEventListener('popstate', e => {
    step = (e.state && e.state.step) || 0;
    if (moving) moving = false; else for (let k = 0; k < 5 && depth() > step; k++) { const d = depth(); stepBack(); if (depth() >= d) break; }
    syncBack();
  });
  for (const ev of ['click', 'pointerup', 'keyup']) document.addEventListener(ev, () => setTimeout(syncBack, 0));

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__app = { S, U, R, M, ACT, render, press, release, REM, newScr, go, get scr() { return scr; }, get rem() { return rem; }, get P() { return P; } };   // 動作確認用
  Tally.init(S);
  H.init({ S, T, xmasLeft: k => F('xmasLeft', k), render: render0, view: () => U.view, modal: () => !!U.modal, busy: () => R.insp || R.ph > 0 || M.ph > 0 });
  const app = { S, U, ACT, T, lang, esc, fmtT, render, renderModal, adopt, fold, cheer, busy: () => R.insp || R.ph > 0 || M.ph > 0,
    // ほかの端末の記録を合わせてもよいとき。何かを開いている間や、書いている間、今日の 1 問の間は待つ
    calm: () => !(R.insp || R.ph || M.ph || U.modal || U.edit || U.goalEdit || Daily.on(scr) || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)),
    synced(moved) { R.fresh = false; R.pb = false; if (moved) go(S.cur); if (U.view < 3) render(); },
    look: () => ({ css, stickers: stickers(), sans: getComputedStyle(document.body).fontFamily }) };
  Smart.init({ ...app, R, canSplit: is3, record, wake, tick, sweep, isPb, goalCard, F, eff, fit, css, axis, trace, dot, drawDates, paintIcons, paint, setP, syncBack, playRow, algHtml, show, STEPS, COLORS, stickers, netStyle, render0, algsOf, algOf, gname, cid,
    scr: () => scr, daily: () => Daily.on(scr), manual: () => M.ph,
    // キューブで計った手順のタイム。画面を押して計ったときと同じ形で残す
    practiced(id, t, a) { M.id = id; M.val = t; S.ptimes.unshift({ id, t, at: Math.floor(Date.now() / 1000), a }); save(); Tally.hit('p:' + evOfPt(id)); buzz(25); render0(); },
    openCase(step, i) { leaveFor(true); U.kitEv = S.now.ev; U.pstep = step; U.pm = 0; U.view = 3; U.edit = false; U.modal = null; setP(); render(); ACT.case(i); },
    openList(step) { leaveFor(false); U.kitEv = S.now.ev; U.pstep = step; U.pm = 0; U.view = 3; U.edit = false; U.modal = null; setP(); render(); $('#view').scrollTop = 0; scrollTo(0, 0); },
    // ふり返りの再生は、練習の手順の再生をそのまま使う。作ったものは、getP で見分けて resume で戻せる (分析を重ねて閉じても続きから)
    player(p) { P = { ...p, e: THREE, yellowTop: false, i: 0, t: 0, playing: false, step: 0, wait: 0, cur: C.clone(p.base) }; VW.cv = { yaw: -38, pitch: 28 }; return P; },
    getP: () => P, resume(p) { P = p; },
    pause() { if (P) { P.playing = false; P.step = 0; P.wait = 0; } },
    jump(i) { if (!P) return; P.playing = false; P.step = 0; P.wait = 0; seek(i); replayed(); } });
  Backup.init(app, Daily.acct);
  // 今日の 1 問: その種目の仕分けに切りかえて、もらった問題を出す。解いた 1 本は、ふだんの記録にも残る
  if (Daily.init({ ...app,
    play(id, s) { if (S.now.ev !== id) go((S.sess.find(x => x.ev === id) || Store.add(S, id)).id); rem = null; stand = 0; if (held && held === scr) Deck.back(id, held); held = null; scr = s; hist.splice(0, hist.length, scr); hi = 0; Object.assign(R, { fresh: false, pb: false, goal: '' }); U.modal = null; U.view = 0; render(); $('#view').scrollTop = 0; scrollTo(0, 0); },
    leave() { newScr(); hist.splice(0, hist.length, scr); hi = 0; },
    pen(p, i) { const x = S.times.find(y => y.at === p.at); if (x) { x.pen = i; save(); } } })) U.view = 4;
  if (S.news == null && !S.sess.some(x => x.times.length)) S.news = NEWS.done[0].id;
  sizes(); setPlayer(); render(); requestAnimationFrame(frame); gearDot();
  setTimeout(Deck.warm, 1500);   // ほかの種目のぶんも、落ち着いてから裏で用意しておく
})();
