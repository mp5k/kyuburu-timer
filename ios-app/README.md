# ios-app（キュブルの iPhone アプリ）

本番サイト https://kyuburu.amanolab.jp を WKWebView で開き、Safari にない Bluetooth の入口（`navigator.bluetooth`）を足すアプリ。
スマートキューブを iPhone で使うためのもの。画面や機能はサイトの側にあり、サイトを直せばアプリにもそのまま反映される。

- 識別名: `jp.amanolab.kyuburu`、iOS 17 以上、iPhone の縦向きだけ
- `project.yml` … XcodeGen の設定。Xcode のプロジェクトと Info.plist は、ビルドのたびにここから作る（git に入れない）
- `Kyuburu/WebViewController.swift` … サイトを開く画面
- `Kyuburu/BluetoothBridge.swift` ほか … Bluetooth の受け渡し。[bsTimer](https://github.com/gnuyen/bstimer-ios)（MIT）をもとにした。許諾文は `LICENSE-bsTimer`
- `Kyuburu/Resources/bluetooth-shim.js` … ページに入れるスクリプト。サイトの JS は Android の Chrome と同じ書き方で済む
- サイトの側からは、UA の `KyuburuiOS/<ビルド番号>` で見分ける。回した手が届いたら `window.dispatchEvent(new Event('kyuburu:turn'))` を送ると、画面が消えない
- 保存場所は Safari やホーム画面版と別。記録は引き継ぎコードで移す（パスキーは Associated Domains の登録をするまで使えない）

## 確かめ方と出し方

- 手元: `node --test ios-app/test/*.test.js`（スクリプトだけ。Swift は Mac がないとビルドできない）
- Codemagic の `ios-build-check` … 署名なしでビルドが通るか
- Codemagic の `ios-testflight` … TestFlight へ送る
