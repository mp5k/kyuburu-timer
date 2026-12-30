# キュブルタイマー (Kyuburu Timer)

3D で手順が動く、キューブのタイマーと練習帳です。ブラウザで動き、ホーム画面に追加するとアプリのように使えます。

**開く: https://kyuburu.amanolab.jp/**

- 種目: 2×2〜7×7、片手、目隠し、最少手数、メガミンクス、ピラミンクス、スキューブ、スクエア1、クロック (tribox Contest と同じ 14 種目) と FTO。種目ごとにスクランブルと図が出ます
- 大会に近いスクランブル: 2×2・3×3・4×4・ピラミンクス・スキューブ・スクエア1 は、でたらめな状態を選んでから、そこへ行く手順を出します。4×4 は WCA 公式の TNoodle で先に作った手順 (`four.txt`) を、向きと鏡映しで読みかえて使います
- 記録の仕分け: 同じ種目の記録を「練習用」などに分けて残せます。csTimer の書き出しファイルと、LastCube X・Twisty Timer のバックアップ (CSV) も読み込めます
- 記録の控え: すべての記録を 1 つのファイルに残し (スマホでは共有メニューから Google ドライブなどへ)、別の端末で「足す」か「置き換える」かを選んで読み込めます
- 計測: 15 秒のインスペクション、スクランブルの展開図と 3D 表示、+2 / DNF
- 段階ごとのタイム: クロス・F2L・OLL が終わるたびにタップすると、どこに時間がかかっているかを平均・割合・ムラで見られます (3×3 と片手、計測画面で切り替え)
- 記録とグラフ: ao5 / ao12、自己ベスト、毎日の回数
- 過去の自分と再戦: 昔のスクランブルがときどき黙って混ざり、解き終わってから結果を明かします (設定で切れます)
- 自己ベストのカード: 記録を画像にして共有・保存
- 目標タイム: 「20 秒を切る」までの歩みをグラフに表示
- 練習: クロス 100 問、F2L 41・OLL 57・PLL 21 の手順を 3D で再生、自分の手順への差し替え、ランダム出題、PLL 判別クイズ
- 12 月はホリデー仕様: 雪、電飾、サンタのそり (設定でいつも・なしも選べます。Android ではスマホを振ると吹雪に)
- 今日の 1 問: 14 種目それぞれで、全員が同じ問題を 1 日 1 回だけ解いて順位を競います。結果は画像と文で共有できます
- 日本語と英語。記録は端末のブラウザの中だけに保存されます。「今日の 1 問」に参加したときだけ、名前・その 1 本のタイム・端末を見分ける番号をサーバーに送ります (参加をやめると消せます)。引き継ぎコードで、別の端末でも同じ人として続けられます
- 一度開けばオフラインでも動きます

A speedcubing timer and trainer that runs in the browser: inspection, 3D scrambles, stats, and a practice tab for cross, F2L, OLL and PLL with animated algorithms you can replace with your own. Your times stay on your device; only if you join the daily challenge are your name, that one time and a device number sent.

画面にはフレームワークもビルドもなく、`index.html` を静的に配信するだけで動きます。「今日の 1 問」の受け口だけ `server/` (Cloudflare Workers と D1) です。公開は Cloudflare Workers の静的アセット(`wrangler.jsonc`、`npx wrangler@4 deploy`)。

MIT License
