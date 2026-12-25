# キュブルタイマー (Kyuburu Timer)

3D で手順が動く、キューブのタイマーと練習帳です。ブラウザで動き、ホーム画面に追加するとアプリのように使えます。

**開く: https://kyuburu.amanolab.jp/**

- 種目: 2×2〜7×7、片手、目隠し、最少手数、メガミンクス、ピラミンクス、スキューブ、スクエア1、クロック (tribox Contest と同じ 14 種目)。種目ごとにスクランブルと図が出ます
- 大会に近いスクランブル: 2×2・3×3・4×4・ピラミンクス・スキューブ・スクエア1 は、でたらめな状態を選んでから、そこへ行く手順を出します。4×4 は WCA 公式の TNoodle で先に作った手順 (`four.txt`) を、向きと鏡映しで読みかえて使います
- 記録の仕分け: 同じ種目の記録を「練習用」などに分けて残せます。csTimer の書き出しファイルも読み込めます
- 計測: 15 秒のインスペクション、スクランブルの展開図と 3D 表示、+2 / DNF
- 段階ごとのタイム: クロス・F2L・OLL が終わるたびにタップすると、どこに時間がかかっているかを平均・割合・ムラで見られます (3×3 と片手、計測画面で切り替え)
- 記録とグラフ: ao5 / ao12、自己ベスト、毎日の回数
- 過去の自分と再戦: 昔のスクランブルがときどき黙って混ざり、解き終わってから結果を明かします (設定で切れます)
- 自己ベストのカード: 記録を画像にして共有・保存
- 目標タイム: 「20 秒を切る」までの歩みをグラフに表示
- 練習: クロス 100 問、F2L 41・OLL 57・PLL 21 の手順を 3D で再生、自分の手順への差し替え、ランダム出題、PLL 判別クイズ
- 12 月はホリデー仕様: 雪、電飾、サンタのそり (設定でいつも・なしも選べます。Android ではスマホを振ると吹雪に)
- 日本語と英語。記録は端末のブラウザの中だけに保存され、どこにも送られません
- 一度開けばオフラインでも動きます

A speedcubing timer and trainer that runs in the browser: inspection, 3D scrambles, stats, and a practice tab for cross, F2L, OLL and PLL with animated algorithms you can replace with your own. Everything stays on your device.

フレームワークもビルドもありません。`index.html` を静的に配信するだけで動きます。公開は Cloudflare Workers の静的アセット(`wrangler.jsonc`、`npx wrangler@4 deploy`)。

MIT License
