// アップデートの一覧 (設定 › アップデート)。使う人から見て変わったことを、新しい日を先頭に、画面の言葉で書き足す。
// id は「まだ見ていない更新」の印に使う。done の先頭に足したら、next から済んだものを消す。
window.UPDATES = {
  next: [
    { ja: ['スマートキューブにつなぐ', 'Bluetooth のキューブとつないで、計測と段階ごとのタイムを自動で取れるようにします。無駄な手や、止まった所もわかるようにしたいです'], en: ['Smart cube support', 'Connect a Bluetooth cube to time solves and splits automatically, and see wasted moves and pauses'], on: true },
    { ja: ['キューブの着せ替え', '漆や宇宙など、3D のキューブの見た目を選べるようにします'], en: ['Cube skins', 'Choose how the 3D cube looks: lacquer, space and more'], on: true },
    { ja: ['苦手を見つけて練習につなげる', '記録から、時間のかかっている段階や形を見つけて、練習をすすめます'], en: ['Find your weak spots', 'Spot the steps and cases that slow you down and suggest what to practise'] },
    { ja: ['友だちと比べる', '今日の 1 問を、友だちどうしだけの順位でも見られるようにします'], en: ['Friends', 'See the daily scramble ranked among just your friends'] }
  ],
  done: [
    { id: '2026-12-27', ja: ['グラフと計測の画面を見やすく', [
      'グラフを作り直しました。平均の線、タイムの幅、自己ベストの歩みを 1 枚で見られます。なぞると、その回のタイムが出ます',
      '「40 秒を切れた割合」のように、どれだけ切れるようになったかのグラフを足しました',
      '段階ごとに計ると、輪がクロス・F2L・OLL・PLL の色で塗り分けられます。iPhone などの背の低い画面でも、輪が小さくなりません',
      '計測の画面の展開図を押すと、3D で見られます',
      'スクランブルの文字と展開図の大きさを、設定で選べます',
      '計測の画面の下の「インスペクション」と「段階ごと」を、押しやすいボタンにしました',
      '練習の画面を作り直しました。絵つきの一覧から形を選ぶと、動き・手順・タイム計測が 1 つの画面で開きます',
      '練習の F2L・OLL・PLL で「関係する色だけ」を押すと、ほかの色が消えて、動きを目で追いやすくなります',
      '練習の動きは、◀ ▶ で 1 手ずつ送るときも、回るところが見えます。「もう一度」は、最初の形を少し見せてから動き出します',
      '練習で、1 つの形に手順が 2 つ以上あるときは、並べて選べます。計ったタイムも手順ごとに分かれます',
      '練習の「手順を足す」で、自分の手順をいくつでも足せます。標準の手順や、前に入れた手順は消えません',
      'F2L 39・40・41 に、次のペアが見やすい「後ろに入れる」手順を足し、標準にしました',
      '練習で手順のタイムを計るとき、画面のどこを押しても止まります',
      '設定や記録などの画面は、右上の ✕ でいつでも閉じられます。下まで送らなくて済みます',
      '計測を止めたときに、下のボタンまで押されてしまうのを直しました',
      '記録の画面を見やすくしました。上に成績、下に日ごとの回数と平均とタイムが並びます',
      '「記録の控え」を足しました。使うと記録がサーバーにも自動で残り、アプリを消したり端末が変わったりしても、引き継ぎコードで戻せます',
      '同じコードやパスキーを入れた端末どうしで、記録が自動でそろうようになりました。消した記録や +2 の直しもそろいます',
      '記録の控えは「パスキー」でも戻せます。コードを書きとめなくても、顔や指紋などの確認だけで元どおりになります',
      'このアップデートの一覧を足しました']],
      en: ['Clearer charts and timer', [
      'New chart: your average, the spread of your times and every personal best in one place. Drag across it to see a single solve',
      'A second chart shows how often you beat a target time',
      'With splits on, the ring is coloured by cross, F2L, OLL and PLL, and stays large on short screens such as iPhones',
      'Tap the scramble picture to see it in 3D',
      'The practice screen is rebuilt: pick a case from a picture list to see its moves, animation and timer in one place',
      'In F2L, OLL and PLL practice, “Key pieces only” greys out everything else so the moves are easier to follow',
      'Stepping one move at a time with ◀ ▶ is now animated, and “Again” pauses on the starting position before it moves',
      'When a case has more than one algorithm you can now switch between them, and times are kept for each',
      'Add as many algorithms of your own as you like; the standard and earlier ones are kept',
      'F2L 39, 40 and 41 now default to inserting at the back, which keeps the next pair in view',
      'When timing an algorithm, tap anywhere on the screen to stop',
      'Settings, solves and other panels now close with the ✕ at the top right, with no scrolling to the bottom',
      'Choose the size of the scramble text and picture in Settings',
      'Inspection and Splits on the timer screen are now proper buttons',
      'Stopping the timer no longer presses the button underneath',
      'The solves screen is easier to read: your results on top, then each day with its count, mean and times',
      'New Backup: your times are also kept on our server, so you can restore them with your transfer code after deleting the app or changing devices',
      'Devices using the same code or passkey now stay in sync automatically, including deletions and penalties',
      'Backups can also be restored with a passkey: just your face, fingerprint or screen lock, no code to write down',
      'Added this list of updates']] },
    { id: '2026-12-26', ja: ['3D の見た目を新しく、記録の引っ越しも楽に', [
      '3D のキューブが、丸みとツヤのある見た目になりました',
      '2×2 とピラミンクスの練習を足しました',
      'LastCube X と Twisty Timer のバックアップを読み込めます',
      '記録の控えを、Google ドライブなどにファイルで残せます',
      'スマホの「戻る」で、アプリが閉じずに 1 つ前へ戻ります',
      'iPhone のホーム画面から開いたときの、上のぼやけと下の余白を直しました（上のぼやけは、記録を残してから、ホーム画面に追加し直すと消えます）']],
      en: ['New 3D look, easier moving in', [
      'The 3D cube now has rounded, glossy stickers',
      'Practice for 2×2 and Pyraminx',
      'Import backups from LastCube X and Twisty Timer',
      'Save your data as a file, for example to Google Drive',
      'The back button on phones goes back one step instead of closing the app',
      'Fixed the blurred top and the gap at the bottom when opened from the iPhone home screen (to clear the blur, back up your data, then add the app again)']] },
    { id: '2026-12-25', ja: ['今日の 1 問と、14 種目', [
      '今日の 1 問: 毎日、全員が同じ問題に 1 回だけ挑戦するランキングを始めました。前の日の順位や、自分の順位のカレンダーも見られます',
      '2×2 から 7×7、片手、目隠し、メガミンクス、スクエア1 など、14 種目に対応しました',
      '3×3 と片手で、クロス・F2L・OLL・PLL の段階ごとのタイムを残せます',
      '過去の自分との再戦、自己ベストのカード、目標タイムを足しました',
      'csTimer の記録を読み込めます',
      '12 月のホリデーの飾りを付けました']],
      en: ['The daily scramble, and 14 events', [
      'Daily scramble: one shared scramble a day, one attempt, one ranking. You can look back at earlier days and your own calendar',
      '14 events, from 2×2 to 7×7, one-handed, blindfolded, Megaminx, Square-1 and more',
      'Splits for cross, F2L, OLL and PLL on 3×3 and one-handed',
      'Rematches against your past self, personal best cards and goal times',
      'Import from csTimer',
      'Holiday decorations for December']] },
    { id: '2026-12-17', ja: ['キュブルタイマーを公開', [
      'タイマー、記録、グラフと、3D で手順が動く練習帳を公開しました',
      '色のテーマは 6 種類。パソコンではスペースキーで計れます']],
      en: ['Kyuburu Timer is out', [
      'A timer, your solves, charts, and practice with moving 3D algorithms',
      'Six colour themes, and the space bar on computers']] }
  ]
};
