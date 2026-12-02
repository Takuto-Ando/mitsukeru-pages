# ズーケッチのふりがな監査

2026-12-02。比較元は `9a5ae9b`。通常ビルド（Figma v2）と `VITE_LEGACY_EDITIONS=1` の旧版・ドパガキ版で、ふりがなを有効にしたときの同梱文言を確認した。

**表示単位 1,313 件、修正前の ruby 4,768 個、修正後 4,860 個。** 267 件の表示単位で付け方または読みが変わった。同一文言は出典をまとめ、同じ文言内で繰り返し現れる ruby は出現ごとに数えた。ruby の文字と読みの組は修正前 594 種、修正後 591 種。

[JSX ラッパー](src/furigana/runtime/children.ts)と [Furi](src/furigana/Furigana.tsx) の入力を起点に、画面の固定文言と写真確認・課題・図鑑・ギャラリーに渡る同梱データを [tokenize.ts](src/furigana/tokenize.ts) で分割した。表示単位はルビ処理に渡る文字列や同梱データの一行。画面で分割される文言は、該当する部分の文字列を記録した。 `□` は件数などの実行時の値を表す。保存された任意の入力やブラウザが返すエラー文は実行時に変わる。

表の `【文字】〈よみ〉` は一つの ruby。表記中のそれ以外の箇所は本文。修正前欄の「ルビなし」は修正で注釈経路が追加された箇所を表す。

## 監査結果

| 観点 | 記録 |
| --- | --- |
| かな・助詞を巻き込む範囲 | `【もう一度】〈もういちど〉` → `もう【一度】〈いちど〉`（`一度` のみ）。`【水の上】〈みずのうえ〉` → `【水】〈みず〉の【上】〈うえ〉`。`【まつ毛】〈まつげ〉` → `まつ【毛】〈げ〉`（`毛` のみ）。`使い方` や `読み込み` も、送り仮名を本文に残す。 |
| 進行と場所の読み | `確認中`・`保存中`・`ダウンロード中`・`聞き取り中` の `中` は `ちゅう`。`水の中`・`穴の中` の `中` は `なか`。 |
| 語の読み | `閉じる` の `閉` を `と`、`出して` の `出` を `だ`、`空き容量` の `空` を `あ`、`土の中` の `土` を `つち`、`種を食べる` の `種` を `たね` にした。 |
| 熟語と文脈 | `最大`、`時間`、`同梱`、`現生`、`樹上`、`小魚`、`観察力` などの読みを熟語で指定した。指などの間を示す `間` は `あいだ`。`すき間` の `間` は `ま`。[国立国語研究所の「間」形態情報](https://www2.ninjal.ac.jp/dictionaries/IPALBN/BN_adat.html) |
| 動物の部位と被毛 | 鳥の尾の羽を示す `尾羽` は `おばね`。シカの `夏毛` と `冬毛` は `なつげ` と `ふゆげ`。[学研キッズネット「尾羽」](https://kids.gakken.co.jp/jiten/dictionary01500496/) · [多摩動物公園「シフゾウのからだ」解説](https://www.tokyo-zoo.net/zoo/tama/watching_sheet/pdf/PD_deer_K.pdf#page=3) |
| 開く | `アンケートを開く` など操作対象を伴う五段活用の `開く` の語幹を `ひら` にした。[国立国語研究所「基本動詞ハンドブック」](https://www2.ninjal.ac.jp/verbhandbook/headwords/%E9%96%8B%E3%81%8F.html) |
| 画面間の付け方 | 撮影画面の権限案内・`シャッターで動物を選べます。` と旧版写真確認の `カメラに戻る` に、他画面と同じ `Furi` を適用した。`その間` と `指の間` では `間` に `あいだ` を付ける。 |
| 位置・大きさ・濃さ | [既存の CSS](src/styles/furigana.css) と [ruby 描画の指定](src/furigana/Furigana.tsx#L49) を使用する。ブラウザでの表示位置と字幅は未確認。 |

## 要判断

| 表示文字列 | 現在の付け方と読み | 確認すること |
| --- | --- | --- |
| チュートリアルのあと、Googleフォームが開きます。 | 【開】〈あ〉きます | 画面が自動で開く文で「あく」「ひらく」のどちらを採用するか。 |
| 顔の上側にある二つの穴を探そう。 | 【上側】〈うわがわ〉 | 子ども向けの表記として「うえがわ」に寄せるか。 |
| 皮を広げて木の間をすべるよ。 | 【木】〈こ〉の【間】〈ま〉 | 現在の「このま」と、空間を明示する「きのあいだ」のどちらを採用するか。 |
| 冬はオスの頭が緑色になるよ。／子どものときは緑色ではないよ。 | 【緑色】〈りょくしょく〉 | 「みどりいろ」に統一するか。[小学館の辞書「緑色」](https://kotobank.jp/word/%E7%B7%91%E8%89%B2-659681) |
| 旧版の写真確認の「修正」「撮りなおす」「ピツネに見せる」 | 旧版はアイコンと文字を含む SVG。Replica の同じ文言はそれぞれ 【修正】〈しゅうせい〉、【撮】〈と〉りなおす、ピツネに【見】〈み〉せる。 | SVG 内の見た目を考慮して、旧版でも本文の文字として表示するか。[旧版](src/components/PhotoReview.tsx#L100) · [Replica](src/replica/ReplicaPhotoReview.tsx#L164) |
| 年齢の「歳」、開始設定の「決定！」、検索欄の「動物の名前で探す」 | ルビなし。検索欄は HTML の placeholder。 | 辞書の収録範囲と、入力欄外に読み付きの案内を置くか。 |
| 起動失敗時の「もう一度試す」 | React のエラー画面では【一度】〈いちど〉。起動前に描画される復旧画面はルビなし。 | 起動前の復旧画面にもルビを持たせるか。[起動時の復旧](src/recovery/startup.ts#L34) |

## 画面文言（388 件）

| 表示文字列 | 付け方と読み | 修正前（差分がある場合） | 出典 |
| --- | --- | --- | --- |
| 観察ノートを開けませんでした。元の保存データは消していません。保存容量やブラウザの設定を確認してください。 | 【観察】〈かんさつ〉ノートを【開】〈あ〉けませんでした。【元】〈もと〉の【保存】〈ほぞん〉データは【消】〈け〉していません。【保存】〈ほぞん〉【容量】〈ようりょう〉やブラウザの【設定】〈せってい〉を【確認】〈かくにん〉してください。 | 【観察】〈かんさつ〉ノートを【開】〈あ〉けませんでした。【元】〈もと〉の【保存】〈ほぞん〉データは【消】〈き〉していません。【保存】〈ほぞん〉【容量】〈ようりょう〉やブラウザの【設定】〈せってい〉を【確認】〈かくにん〉してください。 | [App.tsx:267](src/App.tsx#L267) |
| 観察ノートを読み込めませんでした。閉じてもう一度開いてください。 | 【観察】〈かんさつ〉ノートを【読】〈よ〉み【込】〈こ〉めませんでした。【閉】〈と〉じてもう【一度】〈いちど〉【開】〈ひら〉いてください。 | 【観察】〈かんさつ〉ノートを【読み込】〈よみこ〉めませんでした。【閉じ】〈しじ〉て【もう一度】〈もういちど〉【開】〈あ〉いてください。 | [App.tsx:292](src/App.tsx#L292) |
| 観察を保存できませんでした。空き容量やブラウザの設定を確認し、もう一度試してください。 | 【観察】〈かんさつ〉を【保存】〈ほぞん〉できませんでした。【空】〈あ〉き【容量】〈ようりょう〉やブラウザの【設定】〈せってい〉を【確認】〈かくにん〉し、もう【一度】〈いちど〉【試】〈ため〉してください。 | 【観察】〈かんさつ〉を【保存】〈ほぞん〉できませんでした。【空】〈そら〉き【容量】〈ようりょう〉やブラウザの【設定】〈せってい〉を【確認】〈かくにん〉し、【もう一度】〈もういちど〉【試】〈ため〉してください。 | [App.tsx:374](src/App.tsx#L374) |
| Lv.□ 到達！ | Lv.□ 【到達】〈とうたつ〉！ |  | [App.tsx:399](src/App.tsx#L399) |
| PNG画像を準備できませんでした。もう一度試してください。 | PNG【画像】〈がぞう〉を【準備】〈じゅんび〉できませんでした。もう【一度】〈いちど〉【試】〈ため〉してください。 | PNG【画像】〈がぞう〉を【準備】〈じゅんび〉できませんでした。【もう一度】〈もういちど〉【試】〈ため〉してください。 | [App.tsx:464](src/App.tsx#L464) |
| 1回目の記録を保存できませんでした。もう一度試してください。 | 1【回】〈かい〉【目】〈め〉の【記録】〈きろく〉を【保存】〈ほぞん〉できませんでした。もう【一度】〈いちど〉【試】〈ため〉してください。 | 1【回】〈かい〉【目】〈め〉の【記録】〈きろく〉を【保存】〈ほぞん〉できませんでした。【もう一度】〈もういちど〉【試】〈ため〉してください。 | [App.tsx:587](src/App.tsx#L587) |
| 大当たり！ | 【大当】〈おおあ〉たり！ |  | [App.tsx:602](src/App.tsx#L602), [ResultScreen.tsx:104](src/screens/ResultScreen.tsx#L104) |
| レベルアップ！ Lv.□ 到達！ | レベルアップ！ Lv.□ 【到達】〈とうたつ〉！ |  | [App.tsx:603](src/App.tsx#L603) |
| 見くらべて、確かめたね。 | 【見】〈み〉くらべて、【確】〈たし〉かめたね。 |  | [App.tsx:614](src/App.tsx#L614), [ReplicaApp.tsx:854](src/replica/ReplicaApp.tsx#L854) |
| 観察ノートを読み込んでいます… | 【観察】〈かんさつ〉ノートを【読】〈よ〉み【込】〈こ〉んでいます… | 【観察】〈かんさつ〉ノートを【読み込】〈よみこ〉んでいます… | [App.tsx:641](src/App.tsx#L641) |
| 観察を削除できませんでした。もう一度試してください。 | 【観察】〈かんさつ〉を【削除】〈さくじょ〉できませんでした。もう【一度】〈いちど〉【試】〈ため〉してください。 | 【観察】〈かんさつ〉を【削除】〈さくじょ〉できませんでした。【もう一度】〈もういちど〉【試】〈ため〉してください。 | [App.tsx:691](src/App.tsx#L691), [DrawingCollection.tsx:259](src/components/DrawingCollection.tsx#L259) |
| 1回目 | 1【回】〈かい〉【目】〈め〉 |  | [App.tsx:778](src/App.tsx#L778), [StudyPairView.tsx:53](src/components/StudyPairView.tsx#L53) |
| 2回目 | 2【回】〈かい〉【目】〈め〉 |  | [App.tsx:778](src/App.tsx#L778), [StudyPairView.tsx:58](src/components/StudyPairView.tsx#L58) |
| 前に描いた下書きがあるよ | 【前】〈まえ〉に【描】〈か〉いた【下書】〈したが〉きがあるよ |  | [App.tsx:783](src/App.tsx#L783) |
| つづきを描く | つづきを【描】〈か〉く |  | [App.tsx:785](src/App.tsx#L785) |
| 下書きを消す | 【下書】〈したが〉きを【消】〈け〉す | 【下書】〈したが〉きを【消】〈き〉す | [App.tsx:788](src/App.tsx#L788) |
| いま見えた姿を確かめよう。 | いま【見】〈み〉えた【姿】〈すがた〉を【確】〈たし〉かめよう。 |  | [App.tsx:812](src/App.tsx#L812) |
| 結果に戻る | 【結果】〈けっか〉に【戻】〈もど〉る |  | [App.tsx:888](src/App.tsx#L888) |
| よく見ると… | よく【見】〈み〉ると… |  | [App.tsx:918](src/App.tsx#L918) |
| 京都市動物園の図鑑を見る | 【京都市】〈きょうとし〉【動物園】〈どうぶつえん〉の【図鑑】〈ずかん〉を【見】〈み〉る |  | [App.tsx:928](src/App.tsx#L928) |
| 保存したよ！ | 【保存】〈ほぞん〉したよ！ |  | [App.tsx:953](src/App.tsx#L953) |
| 観察を保存中… | 【観察】〈かんさつ〉を【保存】〈ほぞん〉【中】〈ちゅう〉… | 【観察】〈かんさつ〉を【保存】〈ほぞん〉【中】〈なか〉… | [App.tsx:955](src/App.tsx#L955), [ResultScreen.tsx:148](src/screens/ResultScreen.tsx#L148) |
| 気づきを更新する | 【気】〈き〉づきを【更新】〈こうしん〉する | 【気づ】〈きづ〉きを【更新】〈こうしん〉する | [App.tsx:957](src/App.tsx#L957), [ResultScreen.tsx:195](src/screens/ResultScreen.tsx#L195) |
| マイギャラリーに保存 | マイギャラリーに【保存】〈ほぞん〉 |  | [App.tsx:958](src/App.tsx#L958), [ResultScreen.tsx:195](src/screens/ResultScreen.tsx#L195) |
| 自分の絵をPNGで保存 | 【自分】〈じぶん〉の【絵】〈え〉をPNGで【保存】〈ほぞん〉 |  | [App.tsx:967](src/App.tsx#L967), [DrawingCollection.tsx:547](src/components/DrawingCollection.tsx#L547), [DrawScreen.tsx:419](src/screens/DrawScreen.tsx#L419), [ResultScreen.tsx:205](src/screens/ResultScreen.tsx#L205) |
| 比較画像をPNGで保存 | 【比較】〈ひかく〉【画像】〈がぞう〉をPNGで【保存】〈ほぞん〉 |  | [App.tsx:974](src/App.tsx#L974), [DrawingCollection.tsx:554](src/components/DrawingCollection.tsx#L554), [ResultScreen.tsx:212](src/screens/ResultScreen.tsx#L212) |
| 同じ特徴をもう一度描く | 【同】〈おな〉じ【特徴】〈とくちょう〉をもう【一度】〈いちど〉【描】〈か〉く | 【同】〈おな〉じ【特徴】〈とくちょう〉を【もう一度】〈もういちど〉【描】〈か〉く | [App.tsx:985](src/App.tsx#L985) |
| もう一度、本物を見てみよう ↗ | もう【一度】〈いちど〉、【本物】〈ほんもの〉を【見】〈み〉てみよう ↗ | 【もう一度】〈もういちど〉、【本物】〈ほんもの〉を【見】〈み〉てみよう ↗ | [App.tsx:1001](src/App.tsx#L1001) |
| 次の動物を撮る | 【次】〈つぎ〉の【動物】〈どうぶつ〉を【撮】〈と〉る |  | [App.tsx:1005](src/App.tsx#L1005) |
| 部位を選ぶ | 【部位】〈ぶい〉を【選】〈えら〉ぶ |  | [App.tsx:1024](src/App.tsx#L1024) |
| 図鑑 ( | 【図鑑】〈ずかん〉 ( |  | [App.tsx:1046](src/App.tsx#L1046) |
| ライブ検出モデルをダウンロードしています… | ライブ【検出】〈けんしゅつ〉モデルをダウンロードしています… |  | [CameraView.tsx:112](src/CameraView.tsx#L112), [RecognitionPreparation.tsx:38](src/components/RecognitionPreparation.tsx#L38) |
| ライブ検出を準備できませんでした。通信と空き容量を確認してください。 | ライブ【検出】〈けんしゅつ〉を【準備】〈じゅんび〉できませんでした。【通信】〈つうしん〉と【空】〈あ〉き【容量】〈ようりょう〉を【確認】〈かくにん〉してください。 | ライブ【検出】〈けんしゅつ〉を【準備】〈じゅんび〉できませんでした。【通信】〈つうしん〉と【空】〈そら〉き【容量】〈ようりょう〉を【確認】〈かくにん〉してください。 | [CameraView.tsx:119](src/CameraView.tsx#L119) |
| カメラが止まりました。再開するか、下から動物を選べます。 | カメラが【止】〈と〉まりました。【再開】〈さいかい〉するか、【下】〈した〉から【動物】〈どうぶつ〉を【選】〈えら〉べます。 |  | [CameraView.tsx:167](src/CameraView.tsx#L167) |
| カメラを使えなくても大丈夫。下から動物を選んで、同じ体験を始められます。 | カメラを【使】〈つか〉えなくても【大丈夫】〈だいじょうぶ〉。【下】〈した〉から【動物】〈どうぶつ〉を【選】〈えら〉んで、【同】〈おな〉じ【体験】〈たいけん〉を【始】〈はじ〉められます。 |  | [CameraView.tsx:183](src/CameraView.tsx#L183) |
| カメラを休止しています。戻ったら再開できます。 | カメラを【休止】〈きゅうし〉しています。【戻】〈もど〉ったら【再開】〈さいかい〉できます。 |  | [CameraView.tsx:198](src/CameraView.tsx#L198) |
| 撮影できませんでした。カメラをもう一度試してください。 | 【撮影】〈さつえい〉できませんでした。カメラをもう【一度】〈いちど〉【試】〈ため〉してください。 | 【撮影】〈さつえい〉できませんでした。カメラを【もう一度】〈もういちど〉【試】〈ため〉してください。 | [CameraView.tsx:274](src/CameraView.tsx#L274) |
| 動物の候補を探しています… | 【動物】〈どうぶつ〉の【候補】〈こうほ〉を【探】〈さが〉しています… |  | [CameraView.tsx:281](src/CameraView.tsx#L281) |
| AIの候補です。実物と写真を見て確定してください。 | AIの【候補】〈こうほ〉です。【実物】〈じつぶつ〉と【写真】〈しゃしん〉を【見】〈み〉て【確定】〈かくてい〉してください。 |  | [CameraView.tsx:304](src/CameraView.tsx#L304) |
| モデルを準備しています… | モデルを【準備】〈じゅんび〉しています… |  | [CameraView.tsx:316](src/CameraView.tsx#L316) |
| 準備できました。撮影するとAIが推定します。違うときは選び直せます。 | 【準備】〈じゅんび〉できました。【撮影】〈さつえい〉するとAIが【推定】〈すいてい〉します。【違】〈ちが〉うときは【選】〈えら〉び【直】〈なお〉せます。 |  | [CameraView.tsx:324](src/CameraView.tsx#L324) |
| 準備を確認してください。 | 【準備】〈じゅんび〉を【確認】〈かくにん〉してください。 |  | [CameraView.tsx:327](src/CameraView.tsx#L327) |
| 動物を撮影しよう | 【動物】〈どうぶつ〉を【撮影】〈さつえい〉しよう |  | [CameraView.tsx:343](src/CameraView.tsx#L343), [ReplicaCamera.tsx:575](src/replica/ReplicaCamera.tsx#L575) |
| 動物の写真を撮ろう！ | 【動物】〈どうぶつ〉の【写真】〈しゃしん〉を【撮】〈と〉ろう！ |  | [CameraView.tsx:354](src/CameraView.tsx#L354), [ReplicaCamera.tsx:620](src/replica/ReplicaCamera.tsx#L620) |
| カメラを再開できます | カメラを【再開】〈さいかい〉できます |  | [CameraView.tsx:383](src/CameraView.tsx#L383) |
| カメラを準備しています | カメラを【準備】〈じゅんび〉しています |  | [CameraView.tsx:385](src/CameraView.tsx#L385) |
| 手動で始められるよ | 【手動】〈しゅどう〉で【始】〈はじ〉められるよ |  | [CameraView.tsx:386](src/CameraView.tsx#L386) |
| カメラで観察中 | カメラで【観察】〈かんさつ〉【中】〈ちゅう〉 | カメラで【観察】〈かんさつ〉【中】〈なか〉 | [CameraView.tsx:392](src/CameraView.tsx#L392) |
| カメラを再開する | カメラを【再開】〈さいかい〉する |  | [CameraView.tsx:446](src/CameraView.tsx#L446) |
| カメラをもう一度試す | カメラをもう【一度】〈いちど〉【試】〈ため〉す | カメラを【もう一度】〈もういちど〉【試】〈ため〉す | [CameraView.tsx:447](src/CameraView.tsx#L447) |
| ライブ検出を再準備 | ライブ【検出】〈けんしゅつ〉を【再】〈さい〉【準備】〈じゅんび〉 |  | [CameraView.tsx:462](src/CameraView.tsx#L462), [ReplicaCamera.tsx:739](src/replica/ReplicaCamera.tsx#L739) |
| ライブ検出 □ | ライブ【検出】〈けんしゅつ〉 □ |  | [CameraView.tsx:464](src/CameraView.tsx#L464), [ReplicaCamera.tsx:743](src/replica/ReplicaCamera.tsx#L743) |
| ライブ検出を準備（約3.7 MB） | ライブ【検出】〈けんしゅつ〉を【準備】〈じゅんび〉（【約】〈やく〉3.7 MB） |  | [CameraView.tsx:465](src/CameraView.tsx#L465), [CameraView.tsx:530](src/CameraView.tsx#L530) |
| ライブ検出を開けませんでした。モデルを再準備できます。 | ライブ【検出】〈けんしゅつ〉を【開】〈あ〉けませんでした。モデルを【再】〈さい〉【準備】〈じゅんび〉できます。 |  | [CameraView.tsx:470](src/CameraView.tsx#L470) |
| 写真なしで始める | 【写真】〈しゃしん〉なしで【始】〈はじ〉める |  | [CameraView.tsx:477](src/CameraView.tsx#L477) |
| 自由に描く | 【自由】〈じゆう〉に【描】〈か〉く |  | [CameraView.tsx:480](src/CameraView.tsx#L480) |
| 撮影の設定 | 【撮影】〈さつえい〉の【設定】〈せってい〉 |  | [CameraView.tsx:512](src/CameraView.tsx#L512) |
| 識別モデル準備済み | 【識別】〈しきべつ〉モデル【準備】〈じゅんび〉【済】〈ず〉み |  | [CameraView.tsx:521](src/CameraView.tsx#L521) |
| 識別モデルを先にダウンロード | 【識別】〈しきべつ〉モデルを【先】〈さき〉にダウンロード |  | [CameraView.tsx:522](src/CameraView.tsx#L522) |
| 初回は約87 MB。Wi-Fiで先に準備できます。 | 【初回】〈しょかい〉は【約】〈やく〉87 MB。Wi-Fiで【先】〈さき〉に【準備】〈じゅんび〉できます。 |  | [CameraView.tsx:534](src/CameraView.tsx#L534) |
| AIで候補を探す | AIで【候補】〈こうほ〉を【探】〈さが〉す |  | [CameraView.tsx:544](src/CameraView.tsx#L544) |
| 候補を探しています… | 【候補】〈こうほ〉を【探】〈さが〉しています… |  | [CameraView.tsx:544](src/CameraView.tsx#L544) |
| 候補の検索を中止しました。手動でも選べます。 | 【候補】〈こうほ〉の【検索】〈けんさく〉を【中止】〈ちゅうし〉しました。【手動】〈しゅどう〉でも【選】〈えら〉べます。 |  | [CameraView.tsx:556](src/CameraView.tsx#L556), [species.ts:59](src/recognition/species.ts#L59), [species.ts:142](src/recognition/species.ts#L142) |
| 検索をやめる | 【検索】〈けんさく〉をやめる |  | [CameraView.tsx:559](src/CameraView.tsx#L559) |
| 準備をやめる | 【準備】〈じゅんび〉をやめる |  | [CameraView.tsx:559](src/CameraView.tsx#L559) |
| よく見てるね！ | よく【見】〈み〉てるね！ |  | [SketchCanvas.tsx:233](src/SketchCanvas.tsx#L233) |
| その調子！ | その【調子】〈ちょうし〉！ |  | [SketchCanvas.tsx:234](src/SketchCanvas.tsx#L234) |
| すてきな線だね！ | すてきな【線】〈せん〉だね！ |  | [SketchCanvas.tsx:235](src/SketchCanvas.tsx#L235) |
| じっくり観察できてる！ | じっくり【観察】〈かんさつ〉できてる！ |  | [SketchCanvas.tsx:236](src/SketchCanvas.tsx#L236) |
| いい線だね！ | いい【線】〈せん〉だね！ |  | [SketchCanvas.tsx:252](src/SketchCanvas.tsx#L252) |
| 写真 | 【写真】〈しゃしん〉 |  | [SketchCanvas.tsx:687](src/SketchCanvas.tsx#L687), [DrawingCollection.tsx:328](src/components/DrawingCollection.tsx#L328), [ReplicaGallery.tsx:43](src/replica/ReplicaGallery.tsx#L43) |
| お手本 | お【手本】〈てほん〉 | 【お手本】〈おてほん〉 | [SketchCanvas.tsx:699](src/SketchCanvas.tsx#L699), [SketchComparison.tsx:398](src/components/SketchComparison.tsx#L398) |
| 描き直す | 【描】〈か〉き【直】〈なお〉す |  | [SketchCanvas.tsx:713](src/SketchCanvas.tsx#L713) |
| 2本目のペン | 2【本目】〈ほんめ〉のペン |  | [SketchCanvas.tsx:1045](src/SketchCanvas.tsx#L1045) |
| 2本目のペンと色 | 2【本目】〈ほんめ〉のペンと【色】〈いろ〉 |  | [SketchCanvas.tsx:1049](src/SketchCanvas.tsx#L1049) |
| ペンと色 | ペンと【色】〈いろ〉 |  | [SketchCanvas.tsx:1049](src/SketchCanvas.tsx#L1049) |
| ペンの太さ | ペンの【太】〈ふと〉さ |  | [SketchCanvas.tsx:1106](src/SketchCanvas.tsx#L1106) |
| なぞった部分だけ消えるよ。ふとさで消しゴムの大きさも変わるよ。 | なぞった【部分】〈ぶぶん〉だけ【消】〈き〉えるよ。ふとさで【消】〈け〉しゴムの【大】〈おお〉きさも【変】〈か〉わるよ。 | なぞった【部分】〈ぶぶん〉だけ【消】〈き〉えるよ。ふとさで【消しゴム】〈けしごむ〉の【大】〈おお〉きさも【変】〈か〉わるよ。 | [SketchCanvas.tsx:1184](src/SketchCanvas.tsx#L1184) |
| 線で囲んだ中をタップすると、選んだ色でぬれるよ。 | 【線】〈せん〉で【囲】〈かこ〉んだ【中】〈なか〉をタップすると、【選】〈えら〉んだ【色】〈いろ〉でぬれるよ。 |  | [SketchCanvas.tsx:1189](src/SketchCanvas.tsx#L1189) |
| （季節限定） | （【季節】〈きせつ〉【限定】〈げんてい〉） |  | [SketchCanvas.tsx:1206](src/SketchCanvas.tsx#L1206) |
| 画用紙をタップすると置けるよ | 【画用紙】〈がようし〉をタップすると【置】〈お〉けるよ |  | [SketchCanvas.tsx:1209](src/SketchCanvas.tsx#L1209) |
| 倍 | 【倍】〈ばい〉 |  | [SketchCanvas.tsx:1228](src/SketchCanvas.tsx#L1228) |
| 端末の「設定」から「ズーケッチ」を開き、「カメラ」をオンにしてね。 | 【端末】〈たんまつ〉の「【設定】〈せってい〉」から「ズーケッチ」を【開】〈ひら〉き、「カメラ」をオンにしてね。 | ルビなし | [permission.ts:15](src/camera/permission.ts#L15) |
| Safariのアドレス欄にあるページメニューから「Webサイトの設定」を開き、「カメラ」を「許可」にしてね。 | Safariのアドレス【欄】〈らん〉にあるページメニューから「Webサイトの【設定】〈せってい〉」を【開】〈ひら〉き、「カメラ」を「【許可】〈きょか〉」にしてね。 | ルビなし | [permission.ts:30](src/camera/permission.ts#L30) |
| Safariでこのページを開いて、ページメニューから「Webサイトの設定」→「カメラ」を「許可」にしてね。 | Safariでこのページを【開】〈ひら〉いて、ページメニューから「Webサイトの【設定】〈せってい〉」→「カメラ」を「【許可】〈きょか〉」にしてね。 | ルビなし | [permission.ts:31](src/camera/permission.ts#L31) |
| アドレス欄のサイト情報から「権限」→「カメラ」を許可してね。端末でオフの場合は、設定の「アプリ」からブラウザのカメラ権限も確認してね。 | アドレス【欄】〈らん〉のサイト【情報】〈じょうほう〉から「【権限】〈けんげん〉」→「カメラ」を【許可】〈きょか〉してね。【端末】〈たんまつ〉でオフの【場合】〈ばあい〉は、【設定】〈せってい〉の「アプリ」からブラウザのカメラ【権限】〈けんげん〉も【確認】〈かくにん〉してね。 | ルビなし | [permission.ts:38](src/camera/permission.ts#L38) |
| アドレス欄のサイト情報またはブラウザの設定から、このサイトのカメラを許可してね。 | アドレス【欄】〈らん〉のサイト【情報】〈じょうほう〉またはブラウザの【設定】〈せってい〉から、このサイトのカメラを【許可】〈きょか〉してね。 | ルビなし | [permission.ts:44](src/camera/permission.ts#L44) |
| 観察素材の配置確認 | 【観察】〈かんさつ〉【素材】〈そざい〉の【配置】〈はいち〉【確認】〈かくにん〉 |  | [AssetPreview.tsx:54](src/components/AssetPreview.tsx#L54) |
| 開発用プレビュー。全身版は600×600、マスクは0〜1の正規化座標です。 | 【開発】〈かいはつ〉【用】〈よう〉プレビュー。【全身】〈ぜんしん〉【版】〈ばん〉は600×600、マスクは0〜1の【正規】〈せいき〉【化】〈か〉【座標】〈ざひょう〉です。 |  | [AssetPreview.tsx:55](src/components/AssetPreview.tsx#L55) |
| 動物 | 【動物】〈どうぶつ〉 |  | [AssetPreview.tsx:57](src/components/AssetPreview.tsx#L57), [ReplicaCamera.tsx:624](src/replica/ReplicaCamera.tsx#L624), [ReplicaGallery.tsx:61](src/replica/ReplicaGallery.tsx#L61), [ReplicaGallery.tsx:227](src/replica/ReplicaGallery.tsx#L227), [ReplicaGallery.tsx:337](src/replica/ReplicaGallery.tsx#L337) |
| 完成側の背景 | 【完成】〈かんせい〉【側】〈がわ〉の【背景】〈はいけい〉 |  | [AssetPreview.tsx:72](src/components/AssetPreview.tsx#L72) |
| マスク境界 | マスク【境界】〈きょうかい〉 |  | [AssetPreview.tsx:80](src/components/AssetPreview.tsx#L80) |
| 素材状態： | 【素材】〈そざい〉【状態】〈じょうたい〉： |  | [AssetPreview.tsx:82](src/components/AssetPreview.tsx#L82) |
| しっぽを使って絵を描くんだ！ | しっぽを【使】〈つか〉って【絵】〈え〉を【描】〈か〉くんだ！ |  | [CardLettering.tsx:44](src/components/CardLettering.tsx#L44) |
| ねえ､一緒に スケッチ しない？ | ねえ､【一緒】〈いっしょ〉に スケッチ しない？ |  | [CardLettering.tsx:45](src/components/CardLettering.tsx#L45) |
| 描いた部分が動きだすよ！ | 【描】〈か〉いた【部分】〈ぶぶん〉が【動】〈うご〉きだすよ！ | 【描】〈か〉いた【部分】〈ぶぶん〉が【動き】〈うごき〉だすよ！ | [CardLettering.tsx:45](src/components/CardLettering.tsx#L45) |
| ぼくが､途中まで描いてあげる！ | ぼくが､【途中】〈とちゅう〉まで【描】〈か〉いてあげる！ |  | [CardLettering.tsx:46](src/components/CardLettering.tsx#L46) |
| まずは 動物の写真 を撮ってきて！ | まずは 【動物】〈どうぶつ〉の【写真】〈しゃしん〉 を【撮】〈と〉ってきて！ |  | [CardLettering.tsx:46](src/components/CardLettering.tsx#L46) |
| ぼくに見せてね！ | ぼくに【見】〈み〉せてね！ |  | [CardLettering.tsx:47](src/components/CardLettering.tsx#L47) |
| まずは､ 動物の写真 を撮って | まずは､ 【動物】〈どうぶつ〉の【写真】〈しゃしん〉 を【撮】〈と〉って |  | [CardLettering.tsx:47](src/components/CardLettering.tsx#L47) |
| ぼくのスケッチを完成させてみて！ | ぼくのスケッチを【完成】〈かんせい〉させてみて！ |  | [CardLettering.tsx:48](src/components/CardLettering.tsx#L48) |
| 動物を よーく観察 して、 | 【動物】〈どうぶつ〉を よーく【観察】〈かんさつ〉 して、 |  | [CardLettering.tsx:48](src/components/CardLettering.tsx#L48) |
| スケッチを描いています。 | スケッチを【描】〈か〉いています。 |  | [CardLettering.tsx:49](src/components/CardLettering.tsx#L49) |
| 写真を見ながら | 【写真】〈しゃしん〉を【見】〈み〉ながら |  | [CardLettering.tsx:49](src/components/CardLettering.tsx#L49) |
| さあ､動物たちを描きにいこう！ | さあ､【動物】〈どうぶつ〉たちを【描】〈か〉きにいこう！ |  | [CardLettering.tsx:50](src/components/CardLettering.tsx#L50) |
| ステキな写真だね！ | ステキな【写真】〈しゃしん〉だね！ |  | [ChallengeIntro.tsx:15](src/components/ChallengeIntro.tsx#L15) |
| スケッチの結果を見る | スケッチの【結果】〈けっか〉を【見】〈み〉る |  | [ChallengeIntro.tsx:65](src/components/ChallengeIntro.tsx#L65) |
| □を描いてみよう！ | □を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| を描いてみよう！ | を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:150](src/components/ChallengeIntro.tsx#L150) |
| 描きはじめる | 【描】〈か〉きはじめる |  | [ChallengeIntro.tsx:98](src/components/ChallengeIntro.tsx#L98), [ChallengeIntro.tsx:169](src/components/ChallengeIntro.tsx#L169) |
| 難易度 | 【難易度】〈なんいど〉 |  | [DifficultyPill.tsx:21](src/components/DifficultyPill.tsx#L21), [ObservationPreferences.tsx:103](src/components/ObservationPreferences.tsx#L103) |
| 描画 | 【描画】〈びょうが〉 |  | [DopaEffects.tsx:5](src/components/DopaEffects.tsx#L5) |
| 撮影 | 【撮影】〈さつえい〉 |  | [DopaEffects.tsx:5](src/components/DopaEffects.tsx#L5) |
| 答え合わせ | 【答】〈こた〉え【合】〈あ〉わせ | 【答え】〈こたえ〉【合】〈あ〉わせ | [DopaEffects.tsx:5](src/components/DopaEffects.tsx#L5) |
| 解説 | 【解説】〈かいせつ〉 |  | [DopaEffects.tsx:5](src/components/DopaEffects.tsx#L5) |
| 描いた形をお手本と比べよう。 | 【描】〈か〉いた【形】〈かたち〉をお【手本】〈てほん〉と【比】〈くら〉べよう。 | 【描】〈か〉いた【形】〈かたち〉を【お手本】〈おてほん〉と【比】〈くら〉べよう。 | [DopaEffects.tsx:101](src/components/DopaEffects.tsx#L101) |
| 実物とお手本を見て、気づいたところを確かめよう。 | 【実物】〈じつぶつ〉とお【手本】〈てほん〉を【見】〈み〉て、【気】〈き〉づいたところを【確】〈たし〉かめよう。 | 【実物】〈じつぶつ〉と【お手本】〈おてほん〉を【見】〈み〉て、【気づ】〈きづ〉いたところを【確】〈たし〉かめよう。 | [DopaEffects.tsx:102](src/components/DopaEffects.tsx#L102) |
| PNG画像を書き出せませんでした。もう一度試してください。 | PNG【画像】〈がぞう〉を【書】〈か〉き【出】〈だ〉せませんでした。もう【一度】〈いちど〉【試】〈ため〉してください。 | PNG【画像】〈がぞう〉を【書き出】〈かきだ〉せませんでした。【もう一度】〈もういちど〉【試】〈ため〉してください。 | [DrawingCollection.tsx:204](src/components/DrawingCollection.tsx#L204) |
| シェアできませんでした。PNG保存をお試しください。 | シェアできませんでした。PNG【保存】〈ほぞん〉をお【試】〈ため〉しください。 |  | [DrawingCollection.tsx:240](src/components/DrawingCollection.tsx#L240) |
| スケッチをマイギャラリーに保存すると、ここで見返せるよ。 | スケッチをマイギャラリーに【保存】〈ほぞん〉すると、ここで【見返】〈みかえ〉せるよ。 |  | [DrawingCollection.tsx:378](src/components/DrawingCollection.tsx#L378) |
| もっと見る（残り | もっと【見】〈み〉る（【残】〈のこ〉り |  | [DrawingCollection.tsx:386](src/components/DrawingCollection.tsx#L386) |
| 枚） | 【枚】〈まい〉） |  | [DrawingCollection.tsx:386](src/components/DrawingCollection.tsx#L386) |
| 枚の観察カードを保存しています。 | 【枚】〈まい〉の【観察】〈かんさつ〉カードを【保存】〈ほぞん〉しています。 |  | [DrawingCollection.tsx:390](src/components/DrawingCollection.tsx#L390) |
| 新しい順 | 【新】〈あたら〉しい【順】〈じゅん〉 |  | [DrawingCollection.tsx:398](src/components/DrawingCollection.tsx#L398) |
| 動物の名前順 | 【動物】〈どうぶつ〉の【名前】〈なまえ〉【順】〈じゅん〉 |  | [DrawingCollection.tsx:404](src/components/DrawingCollection.tsx#L404) |
| スケッチはこのブラウザ・アプリの中に保存します。SafariとiPhoneアプリの保存は別々です。 | スケッチはこのブラウザ・アプリの【中】〈なか〉に【保存】〈ほぞん〉します。SafariとiPhoneアプリの【保存】〈ほぞん〉は【別々】〈べつべつ〉です。 |  | [DrawingCollection.tsx:410](src/components/DrawingCollection.tsx#L410) |
| 写真は撮影画面のマイギャラリーへ | 【写真】〈しゃしん〉は【撮影】〈さつえい〉【画面】〈がめん〉のマイギャラリーへ |  | [DrawingCollection.tsx:436](src/components/DrawingCollection.tsx#L436) |
| 撮影した写真は、撮影画面から開くマイギャラリーで確認できます。 | 【撮影】〈さつえい〉した【写真】〈しゃしん〉は、【撮影】〈さつえい〉【画面】〈がめん〉から【開】〈ひら〉くマイギャラリーで【確認】〈かくにん〉できます。 | 【撮影】〈さつえい〉した【写真】〈しゃしん〉は、【撮影】〈さつえい〉【画面】〈がめん〉から【開】〈あ〉くマイギャラリーで【確認】〈かくにん〉できます。 | [DrawingCollection.tsx:438](src/components/DrawingCollection.tsx#L438) |
| 写真を撮る | 【写真】〈しゃしん〉を【撮】〈と〉る |  | [DrawingCollection.tsx:453](src/components/DrawingCollection.tsx#L453), [ReplicaDrawingScreens.tsx:223](src/replica/ReplicaDrawingScreens.tsx#L223), [ReplicaGallery.tsx:668](src/replica/ReplicaGallery.tsx#L668), [DrawScreen.tsx:406](src/screens/DrawScreen.tsx#L406) |
| 観察日 | 【観察】〈かんさつ〉【日】〈ひ〉 |  | [DrawingCollection.tsx:532](src/components/DrawingCollection.tsx#L532) |
| わたしの気づき | わたしの【気】〈き〉づき | わたしの【気づ】〈きづ〉き | [DrawingCollection.tsx:571](src/components/DrawingCollection.tsx#L571) |
| 実物をもう一度見て確かめた（自分の記録） | 【実物】〈じつぶつ〉をもう【一度】〈いちど〉【見】〈み〉て【確】〈たし〉かめた（【自分】〈じぶん〉の【記録】〈きろく〉） | 【実物】〈じつぶつ〉を【もう一度】〈もういちど〉【見】〈み〉て【確】〈たし〉かめた（【自分】〈じぶん〉の【記録】〈きろく〉） | [DrawingCollection.tsx:577](src/components/DrawingCollection.tsx#L577) |
| この絵を削除する？ | この【絵】〈え〉を【削除】〈さくじょ〉する？ |  | [DrawingCollection.tsx:585](src/components/DrawingCollection.tsx#L585) |
| 削除する | 【削除】〈さくじょ〉する |  | [DrawingCollection.tsx:591](src/components/DrawingCollection.tsx#L591) |
| 残す | 【残】〈のこ〉す |  | [DrawingCollection.tsx:598](src/components/DrawingCollection.tsx#L598) |
| 削除 | 【削除】〈さくじょ〉 |  | [DrawingCollection.tsx:607](src/components/DrawingCollection.tsx#L607) |
| もう一度見る | もう【一度】〈いちど〉【見】〈み〉る | 【もう一度】〈もういちど〉【見】〈み〉る | [FeatureCelebration.tsx:83](src/components/FeatureCelebration.tsx#L83), [TongueCelebration.tsx:172](src/components/TongueCelebration.tsx#L172) |
| その指先が夢中をつくる。 | その【指先】〈ゆびさき〉が【夢中】〈むちゅう〉をつくる。 |  | [HomeScreen.tsx:78](src/components/HomeScreen.tsx#L78) |
| 描くってこんなに面白い！ | 【描】〈か〉くってこんなに【面白】〈おもしろ〉い！ |  | [HomeScreen.tsx:78](src/components/HomeScreen.tsx#L78) |
| チュートリアルのあと、Googleフォームが開きます。 | チュートリアルのあと、Googleフォームが【開】〈あ〉きます。 |  | [HomeScreen.tsx:142](src/components/HomeScreen.tsx#L142) |
| ピツネの今日のおすすめは | ピツネの【今日】〈きょう〉のおすすめは |  | [HomeScreen.tsx:146](src/components/HomeScreen.tsx#L146) |
| 図鑑を見る | 【図鑑】〈ずかん〉を【見】〈み〉る |  | [HomeScreen.tsx:151](src/components/HomeScreen.tsx#L151) |
| □枚の観察カード | □【枚】〈まい〉の【観察】〈かんさつ〉カード |  | [HomeScreen.tsx:153](src/components/HomeScreen.tsx#L153) |
| 設定 | 【設定】〈せってい〉 |  | [HomeScreen.tsx:160](src/components/HomeScreen.tsx#L160), [SettingsDialog.tsx:70](src/components/SettingsDialog.tsx#L70) |
| QRで課題を開く | QRで【課題】〈かだい〉を【開】〈ひら〉く | QRで【課題】〈かだい〉を【開】〈あ〉く | [HomeScreen.tsx:162](src/components/HomeScreen.tsx#L162) |
| デモが完了しました。 | デモが【完了】〈かんりょう〉しました。 |  | [HomeScreen.tsx:180](src/components/HomeScreen.tsx#L180) |
| サンプルで、ズーケッチへのログインを体験できます。 | サンプルで、ズーケッチへのログインを【体験】〈たいけん〉できます。 |  | [HomeScreen.tsx:182](src/components/HomeScreen.tsx#L182) |
| タイトルに戻る | タイトルに【戻】〈もど〉る |  | [HomeScreen.tsx:195](src/components/HomeScreen.tsx#L195), [ReplicaCamera.tsx:880](src/replica/ReplicaCamera.tsx#L880) |
| 閉じる | 【閉】〈と〉じる | 【閉じ】〈しじ〉る | [HomeScreen.tsx:195](src/components/HomeScreen.tsx#L195), [ReplicaCamera.tsx:883](src/replica/ReplicaCamera.tsx#L883) |
| Figma再現版を開く | Figma【再現】〈さいげん〉【版】〈ばん〉を【開】〈ひら〉く | Figma【再現】〈さいげん〉【版】〈ばん〉を【開】〈あ〉く | [HomeScreen.tsx:202](src/components/HomeScreen.tsx#L202) |
| ドパガキ版を開く | ドパガキ【版】〈ばん〉を【開】〈ひら〉く | ドパガキ【版】〈ばん〉を【開】〈あ〉く | [HomeScreen.tsx:204](src/components/HomeScreen.tsx#L204) |
| 機能拡張版を開く | 【機能】〈きのう〉【拡張】〈かくちょう〉【版】〈ばん〉を【開】〈ひら〉く | 【機能】〈きのう〉【拡張】〈かくちょう〉【版】〈ばん〉を【開】〈あ〉く | [HomeScreen.tsx:204](src/components/HomeScreen.tsx#L204) |
| 撮ってみる！ | 【撮】〈と〉ってみる！ |  | [IntroFlow.tsx:24](src/components/IntroFlow.tsx#L24), [ReplicaScreens.tsx:13](src/replica/ReplicaScreens.tsx#L13) |
| 描いてみる！ | 【描】〈か〉いてみる！ |  | [IntroFlow.tsx:29](src/components/IntroFlow.tsx#L29), [ReplicaScreens.tsx:14](src/replica/ReplicaScreens.tsx#L14) |
| 写真を見ながらスケッチを描いています。 | 【写真】〈しゃしん〉を【見】〈み〉ながらスケッチを【描】〈か〉いています。 |  | [IntroFlow.tsx:205](src/components/IntroFlow.tsx#L205) |
| アンケートを開く | アンケートを【開】〈ひら〉く | アンケートを【開】〈あ〉く | [IntroFlow.tsx:244](src/components/IntroFlow.tsx#L244) |
| ホームに戻る | ホームに【戻】〈もど〉る |  | [IntroFlow.tsx:248](src/components/IntroFlow.tsx#L248) |
| の候補 | の【候補】〈こうほ〉 |  | [LiveAnimalOverlay.tsx:23](src/components/LiveAnimalOverlay.tsx#L23) |
| このブラウザでは容量の情報を確認できません。 | このブラウザでは【容量】〈ようりょう〉の【情報】〈じょうほう〉を【確認】〈かくにん〉できません。 |  | [NotebookTools.tsx:27](src/components/NotebookTools.tsx#L27) |
| 容量の情報を取得できませんでした。 | 【容量】〈ようりょう〉の【情報】〈じょうほう〉を【取得】〈しゅとく〉できませんでした。 |  | [NotebookTools.tsx:35](src/components/NotebookTools.tsx#L35) |
| このサイト全体の使用量：約□MB ／ 保存上限の目安：約□MB | このサイト【全体】〈ぜんたい〉の【使用】〈しよう〉【量】〈りょう〉：【約】〈やく〉□MB ／ 【保存】〈ほぞん〉【上限】〈じょうげん〉の【目安】〈めやす〉：【約】〈やく〉□MB |  | [NotebookTools.tsx:43](src/components/NotebookTools.tsx#L43) |
| 容量の情報を取得できませんでした。ノートは引き続き利用できます。 | 【容量】〈ようりょう〉の【情報】〈じょうほう〉を【取得】〈しゅとく〉できませんでした。ノートは【引】〈ひ〉き【続】〈つづ〉き【利用】〈りよう〉できます。 | 【容量】〈ようりょう〉の【情報】〈じょうほう〉を【取得】〈しゅとく〉できませんでした。ノートは【引き続】〈ひきつづ〉き【利用】〈りよう〉できます。 | [NotebookTools.tsx:47](src/components/NotebookTools.tsx#L47) |
| 操作を完了できませんでした。もう一度試してください。 | 【操作】〈そうさ〉を【完了】〈かんりょう〉できませんでした。もう【一度】〈いちど〉【試】〈ため〉してください。 | 【操作】〈そうさ〉を【完了】〈かんりょう〉できませんでした。【もう一度】〈もういちど〉【試】〈ため〉してください。 | [NotebookTools.tsx:61](src/components/NotebookTools.tsx#L61) |
| ノートのバックアップ・保存容量 | ノートのバックアップ・【保存】〈ほぞん〉【容量】〈ようりょう〉 |  | [NotebookTools.tsx:85](src/components/NotebookTools.tsx#L85) |
| 絵と解説をまとめてファイルに残せます。写真と研究記録は含みません。 | 【絵】〈え〉と【解説】〈かいせつ〉をまとめてファイルに【残】〈のこ〉せます。【写真】〈しゃしん〉と【研究】〈けんきゅう〉【記録】〈きろく〉は【含】〈ふく〉みません。 |  | [NotebookTools.tsx:86](src/components/NotebookTools.tsx#L86) |
| バックアップの保存操作を開始しました。保存したファイルを確認してください。 | バックアップの【保存】〈ほぞん〉【操作】〈そうさ〉を【開始】〈かいし〉しました。【保存】〈ほぞん〉したファイルを【確認】〈かくにん〉してください。 |  | [NotebookTools.tsx:99](src/components/NotebookTools.tsx#L99) |
| 保存を取りやめました。 | 【保存】〈ほぞん〉を【取】〈と〉りやめました。 |  | [NotebookTools.tsx:100](src/components/NotebookTools.tsx#L100) |
| バックアップから復元 | バックアップから【復元】〈ふくげん〉 |  | [NotebookTools.tsx:112](src/components/NotebookTools.tsx#L112) |
| 件を確認しました。追加予定 | 【件】〈けん〉を【確認】〈かくにん〉しました。【追加】〈ついか〉【予定】〈よてい〉 |  | [NotebookTools.tsx:129](src/components/NotebookTools.tsx#L129) |
| 件。 | 【件】〈けん〉。 |  | [NotebookTools.tsx:130](src/components/NotebookTools.tsx#L130), [SettingsDialog.tsx:177](src/components/SettingsDialog.tsx#L177) |
| 件・既存と同じ記録 | 【件】〈けん〉・【既存】〈きそん〉と【同】〈おな〉じ【記録】〈きろく〉 |  | [NotebookTools.tsx:130](src/components/NotebookTools.tsx#L130) |
| 今ある記録は削除・上書きしません。 | 【今】〈いま〉ある【記録】〈きろく〉は【削除】〈さくじょ〉・【上書】〈うわが〉きしません。 |  | [NotebookTools.tsx:132](src/components/NotebookTools.tsx#L132) |
| □件は復元済みです。一覧を読み込めなかったため、画面を開き直してください。 | □【件】〈けん〉は【復元】〈ふくげん〉【済】〈ず〉みです。【一覧】〈いちらん〉を【読】〈よ〉み【込】〈こ〉めなかったため、【画面】〈がめん〉を【開】〈ひら〉き【直】〈なお〉してください。 | □【件】〈けん〉は【復元】〈ふくげん〉【済】〈ず〉みです。【一覧】〈いちらん〉を【読み込】〈よみこ〉めなかったため、【画面】〈がめん〉を【開】〈あ〉き【直】〈なお〉してください。 | [NotebookTools.tsx:150](src/components/NotebookTools.tsx#L150) |
| □件を復元しました。既存の□件はそのまま残しました。 | □【件】〈けん〉を【復元】〈ふくげん〉しました。【既存】〈きそん〉の□【件】〈けん〉はそのまま【残】〈のこ〉しました。 |  | [NotebookTools.tsx:155](src/components/NotebookTools.tsx#L155) |
| 確認して追加する | 【確認】〈かくにん〉して【追加】〈ついか〉する |  | [NotebookTools.tsx:161](src/components/NotebookTools.tsx#L161) |
| ノートを処理しています… | ノートを【処理】〈しょり〉しています… |  | [NotebookTools.tsx:168](src/components/NotebookTools.tsx#L168) |
| バックアップには自分の絵が含まれます。保存先は自分で選び、共有する場合は内容を確認してください。 | バックアップには【自分】〈じぶん〉の【絵】〈え〉が【含】〈ふく〉まれます。【保存】〈ほぞん〉【先】〈さき〉は【自分】〈じぶん〉で【選】〈えら〉び、【共有】〈きょうゆう〉する【場合】〈ばあい〉は【内容】〈ないよう〉を【確認】〈かくにん〉してください。 |  | [NotebookTools.tsx:172](src/components/NotebookTools.tsx#L172) |
| 保存容量を確認 | 【保存】〈ほぞん〉【容量】〈ようりょう〉を【確認】〈かくにん〉 |  | [NotebookTools.tsx:176](src/components/NotebookTools.tsx#L176) |
| 容量はAIモデルなども含む目安です。ブラウザのデータ削除ではノートも消えるため、残したい絵はバックアップしてください。 | 【容量】〈ようりょう〉はAIモデルなども【含】〈ふく〉む【目安】〈めやす〉です。ブラウザのデータ【削除】〈さくじょ〉ではノートも【消】〈き〉えるため、【残】〈のこ〉したい【絵】〈え〉はバックアップしてください。 |  | [NotebookTools.tsx:179](src/components/NotebookTools.tsx#L179) |
| 年齢を選ぶ | 【年齢】〈ねんれい〉を【選】〈えら〉ぶ |  | [ObservationPreferences.tsx:36](src/components/ObservationPreferences.tsx#L36) |
| 年齢 | 【年齢】〈ねんれい〉 |  | [ObservationPreferences.tsx:48](src/components/ObservationPreferences.tsx#L48) |
| 難易度 □ | 【難易度】〈なんいど〉 □ |  | [ObservationPreferences.tsx:107](src/components/ObservationPreferences.tsx#L107) |
| あなたの年齢を教えてください。 | あなたの【年齢】〈ねんれい〉を【教】〈おし〉えてください。 |  | [ObservationPreferences.tsx:170](src/components/ObservationPreferences.tsx#L170) |
| ※難易度がカスタマイズされます。 | ※【難易度】〈なんいど〉がカスタマイズされます。 |  | [ObservationPreferences.tsx:172](src/components/ObservationPreferences.tsx#L172) |
| 撮影した写真を確認する | 【撮影】〈さつえい〉した【写真】〈しゃしん〉を【確認】〈かくにん〉する |  | [PhotoReview.tsx:67](src/components/PhotoReview.tsx#L67) |
| 観察する動物を選ぶ | 【観察】〈かんさつ〉する【動物】〈どうぶつ〉を【選】〈えら〉ぶ |  | [PhotoReview.tsx:67](src/components/PhotoReview.tsx#L67) |
| 名前が見つかりません。 | 【名前】〈なまえ〉が【見】〈み〉つかりません。 |  | [PhotoReview.tsx:151](src/components/PhotoReview.tsx#L151), [ReplicaPhotoReview.tsx:230](src/replica/ReplicaPhotoReview.tsx#L230) |
| 京都市動物園 | 【京都市】〈きょうとし〉【動物園】〈どうぶつえん〉 |  | [PhotoReview.tsx:175](src/components/PhotoReview.tsx#L175), [storage.ts:27](src/replica/storage.ts#L27) |
| カメラに戻る | カメラに【戻】〈もど〉る | ルビなし | [PhotoReview.tsx:215](src/components/PhotoReview.tsx#L215) |
| 写真はアプリの端末内ギャラリーで管理します。研究用に外部へ送信しません。 | 【写真】〈しゃしん〉はアプリの【端末】〈たんまつ〉【内】〈ない〉ギャラリーで【管理】〈かんり〉します。【研究】〈けんきゅう〉【用】〈よう〉に【外部】〈がいぶ〉へ【送信】〈そうしん〉しません。 |  | [PhotoReview.tsx:236](src/components/PhotoReview.tsx#L236) |
| ライブ検出をこのブラウザに保存しました。 | ライブ【検出】〈けんしゅつ〉をこのブラウザに【保存】〈ほぞん〉しました。 |  | [RecognitionPreparation.tsx:41](src/components/RecognitionPreparation.tsx#L41) |
| 保存できませんでした。通信と空き容量を確認してください。 | 【保存】〈ほぞん〉できませんでした。【通信】〈つうしん〉と【空】〈あ〉き【容量】〈ようりょう〉を【確認】〈かくにん〉してください。 | 【保存】〈ほぞん〉できませんでした。【通信】〈つうしん〉と【空】〈そら〉き【容量】〈ようりょう〉を【確認】〈かくにん〉してください。 | [RecognitionPreparation.tsx:43](src/components/RecognitionPreparation.tsx#L43), [RecognitionPreparation.tsx:57](src/components/RecognitionPreparation.tsx#L57) |
| 写真の種識別モデルを準備しています… | 【写真】〈しゃしん〉の【種】〈しゅ〉【識別】〈しきべつ〉モデルを【準備】〈じゅんび〉しています… |  | [RecognitionPreparation.tsx:51](src/components/RecognitionPreparation.tsx#L51) |
| 写真の種識別モデルをこのブラウザに保存しました。 | 【写真】〈しゃしん〉の【種】〈しゅ〉【識別】〈しきべつ〉モデルをこのブラウザに【保存】〈ほぞん〉しました。 |  | [RecognitionPreparation.tsx:55](src/components/RecognitionPreparation.tsx#L55) |
| 動物認識の事前ダウンロード | 【動物】〈どうぶつ〉【認識】〈にんしき〉の【事前】〈じぜん〉ダウンロード |  | [RecognitionPreparation.tsx:65](src/components/RecognitionPreparation.tsx#L65) |
| ライブ検出モデル保存済み | ライブ【検出】〈けんしゅつ〉モデル【保存】〈ほぞん〉【済】〈ず〉み |  | [RecognitionPreparation.tsx:73](src/components/RecognitionPreparation.tsx#L73) |
| ライブ検出モデルを保存（約3.7 MB） | ライブ【検出】〈けんしゅつ〉モデルを【保存】〈ほぞん〉（【約】〈やく〉3.7 MB） |  | [RecognitionPreparation.tsx:74](src/components/RecognitionPreparation.tsx#L74) |
| 写真の種識別モデル保存済み | 【写真】〈しゃしん〉の【種】〈しゅ〉【識別】〈しきべつ〉モデル【保存】〈ほぞん〉【済】〈ず〉み |  | [RecognitionPreparation.tsx:82](src/components/RecognitionPreparation.tsx#L82) |
| 写真の種識別モデルを保存（約87 MB） | 【写真】〈しゃしん〉の【種】〈しゅ〉【識別】〈しきべつ〉モデルを【保存】〈ほぞん〉（【約】〈やく〉87 MB） |  | [RecognitionPreparation.tsx:83](src/components/RecognitionPreparation.tsx#L83) |
| 園に行く前に、当日使う端末・ブラウザでWi-Fiにつないで準備してください。 | 【園】〈えん〉に【行】〈い〉く【前】〈まえ〉に、【当日】〈とうじつ〉【使】〈つか〉う【端末】〈たんまつ〉・ブラウザでWi-Fiにつないで【準備】〈じゅんび〉してください。 |  | [RecognitionPreparation.tsx:88](src/components/RecognitionPreparation.tsx#L88) |
| どんなことに気づいた？（書かなくても大丈夫） | どんなことに【気】〈き〉づいた？（【書】〈か〉かなくても【大丈夫】〈だいじょうぶ〉） | どんなことに【気づ】〈きづ〉いた？（【書】〈か〉かなくても【大丈夫】〈だいじょうぶ〉） | [ReflectionNote.tsx:44](src/components/ReflectionNote.tsx#L44) |
| もう一度、本物を見てみよう | もう【一度】〈いちど〉、【本物】〈ほんもの〉を【見】〈み〉てみよう | 【もう一度】〈もういちど〉、【本物】〈ほんもの〉を【見】〈み〉てみよう | [ReflectionNote.tsx:77](src/components/ReflectionNote.tsx#L77) |
| 実物を見て確かめた | 【実物】〈じつぶつ〉を【見】〈み〉て【確】〈たし〉かめた |  | [ReflectionNote.tsx:85](src/components/ReflectionNote.tsx#L85) |
| 聞き取り中…（タップで停止） | 【聞】〈き〉き【取】〈と〉り【中】〈ちゅう〉…（タップで【停止】〈ていし〉） | 【聞き取】〈ききと〉り【中】〈なか〉…（タップで【停止】〈ていし〉） | [ReflectionNote.tsx:103](src/components/ReflectionNote.tsx#L103) |
| 🎙 声で入力する | 🎙 【声】〈こえ〉で【入力】〈にゅうりょく〉する |  | [ReflectionNote.tsx:103](src/components/ReflectionNote.tsx#L103) |
| 端末に保存 | 【端末】〈たんまつ〉に【保存】〈ほぞん〉 |  | [SettingsDialog.tsx:94](src/components/SettingsDialog.tsx#L94) |
| チュートリアルを見る | チュートリアルを【見】〈み〉る |  | [SettingsDialog.tsx:102](src/components/SettingsDialog.tsx#L102) |
| 絵の自動送信（研究用） | 【絵】〈え〉の【自動】〈じどう〉【送信】〈そうしん〉（【研究】〈けんきゅう〉【用】〈よう〉） |  | [SettingsDialog.tsx:122](src/components/SettingsDialog.tsx#L122) |
| 保存した絵を研究用に自動で送る | 【保存】〈ほぞん〉した【絵】〈え〉を【研究】〈けんきゅう〉【用】〈よう〉に【自動】〈じどう〉で【送】〈おく〉る |  | [SettingsDialog.tsx:137](src/components/SettingsDialog.tsx#L137) |
| 保存した絵と気づきのメモを研究のために送ることに同意します（おうちの人と確認してからONにしてください） | 【保存】〈ほぞん〉した【絵】〈え〉と【気】〈き〉づきのメモを【研究】〈けんきゅう〉のために【送】〈おく〉ることに【同意】〈どうい〉します（おうちの【人】〈ひと〉と【確認】〈かくにん〉してからONにしてください） | 【保存】〈ほぞん〉した【絵】〈え〉と【気づ】〈きづ〉きのメモを【研究】〈けんきゅう〉のために【送】〈おく〉ることに【同意】〈どうい〉します（お【うちの人】〈うちのひと〉と【確認】〈かくにん〉してからONにしてください） | [SettingsDialog.tsx:138](src/components/SettingsDialog.tsx#L138) |
| 送信先URL（Apps Script） | 【送信】〈そうしん〉【先】〈さき〉URL（Apps Script） |  | [SettingsDialog.tsx:143](src/components/SettingsDialog.tsx#L143) |
| 未送信 | 【未】〈み〉【送信】〈そうしん〉 |  | [SettingsDialog.tsx:177](src/components/SettingsDialog.tsx#L177) |
| 完成した絵（PNG）、線のデータ、動物と課題の名前、日時、端末内の記録IDを送ります。 | 【完成】〈かんせい〉した【絵】〈え〉（PNG）、【線】〈せん〉のデータ、【動物】〈どうぶつ〉と【課題】〈かだい〉の【名前】〈なまえ〉、【日時】〈にちじ〉、【端末】〈たんまつ〉【内】〈ない〉の【記録】〈きろく〉IDを【送】〈おく〉ります。 |  | [SettingsDialog.tsx:179](src/components/SettingsDialog.tsx#L179) |
| 完成した絵（PNG）、線のデータ、動物と課題の名前、日時、気づきのメモ、端末内の記録IDを送ります。 | 【完成】〈かんせい〉した【絵】〈え〉（PNG）、【線】〈せん〉のデータ、【動物】〈どうぶつ〉と【課題】〈かだい〉の【名前】〈なまえ〉、【日時】〈にちじ〉、【気】〈き〉づきのメモ、【端末】〈たんまつ〉【内】〈ない〉の【記録】〈きろく〉IDを【送】〈おく〉ります。 | 【完成】〈かんせい〉した【絵】〈え〉（PNG）、【線】〈せん〉のデータ、【動物】〈どうぶつ〉と【課題】〈かだい〉の【名前】〈なまえ〉、【日時】〈にちじ〉、【気づ】〈きづ〉きのメモ、【端末】〈たんまつ〉【内】〈ない〉の【記録】〈きろく〉IDを【送】〈おく〉ります。 | [SettingsDialog.tsx:180](src/components/SettingsDialog.tsx#L180) |
| 写真や声は送られません。 | 【写真】〈しゃしん〉や【声】〈こえ〉は【送】〈おく〉られません。 |  | [SettingsDialog.tsx:181](src/components/SettingsDialog.tsx#L181) |
| □件を送信しました。受け取りはDriveで確認できます。 | □【件】〈けん〉を【送信】〈そうしん〉しました。【受】〈う〉け【取】〈と〉りはDriveで【確認】〈かくにん〉できます。 | □【件】〈けん〉を【送信】〈そうしん〉しました。【受け取】〈うけと〉りはDriveで【確認】〈かくにん〉できます。 | [SettingsDialog.tsx:192](src/components/SettingsDialog.tsx#L192) |
| 送れる絵はありませんでした（未送信が無いか、通信できませんでした）。 | 【送】〈おく〉れる【絵】〈え〉はありませんでした（【未】〈み〉【送信】〈そうしん〉が【無】〈な〉いか、【通信】〈つうしん〉できませんでした）。 |  | [SettingsDialog.tsx:193](src/components/SettingsDialog.tsx#L193) |
| いま送信を試す | いま【送信】〈そうしん〉を【試】〈ため〉す |  | [SettingsDialog.tsx:198](src/components/SettingsDialog.tsx#L198) |
| 体験に戻る | 【体験】〈たいけん〉に【戻】〈もど〉る |  | [SettingsDialog.tsx:215](src/components/SettingsDialog.tsx#L215) |
| 左右で比べる | 【左右】〈さゆう〉で【比】〈くら〉べる |  | [SketchComparison.tsx:395](src/components/SketchComparison.tsx#L395) |
| 自分の絵 | 【自分】〈じぶん〉の【絵】〈え〉 |  | [SketchComparison.tsx:396](src/components/SketchComparison.tsx#L396) |
| 重ね合わせ | 【重】〈かさ〉ね【合】〈あ〉わせ | 【重ね合】〈かさねあ〉わせ | [SketchComparison.tsx:397](src/components/SketchComparison.tsx#L397) |
| 左：自分の絵 | 【左】〈ひだり〉：【自分】〈じぶん〉の【絵】〈え〉 |  | [SketchComparison.tsx:424](src/components/SketchComparison.tsx#L424) |
| 右：お手本 | 【右】〈みぎ〉：お【手本】〈てほん〉 | 【右】〈みぎ〉：【お手本】〈おてほん〉 | [SketchComparison.tsx:425](src/components/SketchComparison.tsx#L425) |
| 自分の絵：描いた線 | 【自分】〈じぶん〉の【絵】〈え〉：【描】〈か〉いた【線】〈せん〉 |  | [SketchComparison.tsx:429](src/components/SketchComparison.tsx#L429) |
| 完成した動物：お手本 | 【完成】〈かんせい〉した【動物】〈どうぶつ〉：お【手本】〈てほん〉 | 【完成】〈かんせい〉した【動物】〈どうぶつ〉：【お手本】〈おてほん〉 | [SketchComparison.tsx:430](src/components/SketchComparison.tsx#L430) |
| 自分の絵とお手本を、同じ場所で見くらべよう。 | 【自分】〈じぶん〉の【絵】〈え〉とお【手本】〈てほん〉を、【同】〈おな〉じ【場所】〈ばしょ〉で【見】〈み〉くらべよう。 | 【自分】〈じぶん〉の【絵】〈え〉と【お手本】〈おてほん〉を、【同】〈おな〉じ【場所】〈ばしょ〉で【見】〈み〉くらべよう。 | [SketchComparison.tsx:435](src/components/SketchComparison.tsx#L435) |
| 境目を動かして、見つけた形を比べてみよう。 | 【境目】〈さかいめ〉を【動】〈うご〉かして、【見】〈み〉つけた【形】〈かたち〉を【比】〈くら〉べてみよう。 |  | [SketchComparison.tsx:438](src/components/SketchComparison.tsx#L438) |
| そっくりでなくても大丈夫。見えた形を確かめよう。 | そっくりでなくても【大丈夫】〈だいじょうぶ〉。【見】〈み〉えた【形】〈かたち〉を【確】〈たし〉かめよう。 |  | [SketchComparison.tsx:439](src/components/SketchComparison.tsx#L439) |
| 研究記録の操作を完了できませんでした。保存容量やブラウザの設定を確認してください。 | 【研究】〈けんきゅう〉【記録】〈きろく〉の【操作】〈そうさ〉を【完了】〈かんりょう〉できませんでした。【保存】〈ほぞん〉【容量】〈ようりょう〉やブラウザの【設定】〈せってい〉を【確認】〈かくにん〉してください。 |  | [StudyControls.tsx:30](src/components/StudyControls.tsx#L30) |
| 研究への参加・記録 | 【研究】〈けんきゅう〉への【参加】〈さんか〉・【記録】〈きろく〉 |  | [StudyControls.tsx:39](src/components/StudyControls.tsx#L39) |
| 研究記録中・参加設定 | 【研究】〈けんきゅう〉【記録】〈きろく〉【中】〈ちゅう〉・【参加】〈さんか〉【設定】〈せってい〉 | 【研究】〈けんきゅう〉【記録】〈きろく〉【中】〈なか〉・【参加】〈さんか〉【設定】〈せってい〉 | [StudyControls.tsx:39](src/components/StudyControls.tsx#L39) |
| 研究への参加は任意です。同意しなくてもすべての観察を楽しめます。 | 【研究】〈けんきゅう〉への【参加】〈さんか〉は【任意】〈にんい〉です。【同意】〈どうい〉しなくてもすべての【観察】〈かんさつ〉を【楽】〈たの〉しめます。 |  | [StudyControls.tsx:41](src/components/StudyControls.tsx#L41) |
| 課題の操作時刻、描画の開始・終了、ヒント、判定、比較スライダー、解説の閲覧をこのブラウザに記録します。写真・描画画像・氏名・連絡先・位置情報は研究ログに含めず、外部へ自動送信しません。 | 【課題】〈かだい〉の【操作】〈そうさ〉【時刻】〈じこく〉、【描画】〈びょうが〉の【開始】〈かいし〉・【終了】〈しゅうりょう〉、ヒント、【判定】〈はんてい〉、【比較】〈ひかく〉スライダー、【解説】〈かいせつ〉の【閲覧】〈えつらん〉をこのブラウザに【記録】〈きろく〉します。【写真】〈しゃしん〉・【描画】〈びょうが〉【画像】〈がぞう〉・【氏名】〈しめい〉・【連絡】〈れんらく〉【先】〈さき〉・【位置】〈いち〉【情報】〈じょうほう〉は【研究】〈けんきゅう〉ログに【含】〈ふく〉めず、【外部】〈がいぶ〉へ【自動】〈じどう〉【送信】〈そうしん〉しません。 |  | [StudyControls.tsx:43](src/components/StudyControls.tsx#L43) |
| 記録はいつでも停止でき、同意を撤回すると研究ログをすべて削除します。観察ノートは残ります。書き出したファイルは別途削除が必要です。 | 【記録】〈きろく〉はいつでも【停止】〈ていし〉でき、【同意】〈どうい〉を【撤回】〈てっかい〉すると【研究】〈けんきゅう〉ログをすべて【削除】〈さくじょ〉します。【観察】〈かんさつ〉ノートは【残】〈のこ〉ります。【書】〈か〉き【出】〈だ〉したファイルは【別途】〈べっと〉【削除】〈さくじょ〉が【必要】〈ひつよう〉です。 | 【記録】〈きろく〉はいつでも【停止】〈ていし〉でき、【同意】〈どうい〉を【撤回】〈てっかい〉すると【研究】〈けんきゅう〉ログをすべて【削除】〈さくじょ〉します。【観察】〈かんさつ〉ノートは【残】〈のこ〉ります。【書き出】〈かきだ〉したファイルは【別途】〈べっと〉【削除】〈さくじょ〉が【必要】〈ひつよう〉です。 | [StudyControls.tsx:46](src/components/StudyControls.tsx#L46) |
| 匿名の参加者コード（任意・英数字のみ） | 【匿名】〈とくめい〉の【参加】〈さんか〉【者】〈しゃ〉コード（【任意】〈にんい〉・【英数字】〈えいすうじ〉のみ） |  | [StudyControls.tsx:51](src/components/StudyControls.tsx#L51) |
| 同じ課題を2回描く研究モードを使う | 【同】〈おな〉じ【課題】〈かだい〉を2【回】〈かい〉【描】〈か〉く【研究】〈けんきゅう〉モードを【使】〈つか〉う |  | [StudyControls.tsx:71](src/components/StudyControls.tsx#L71) |
| 2回描く研究モードでは、1回目・2回目の描画画像もこの端末に保存します。JSONへの書き出しには描画画像と各回の操作記録を含みます。撮影写真は端末のマイギャラリーに保存され、研究ログ・書き出し・絵の自動送信には含まれません。氏名などを参加者コードに入力しないでください。 | 2【回】〈かい〉【描】〈か〉く【研究】〈けんきゅう〉モードでは、1【回】〈かい〉【目】〈め〉・2【回】〈かい〉【目】〈め〉の【描画】〈びょうが〉【画像】〈がぞう〉もこの【端末】〈たんまつ〉に【保存】〈ほぞん〉します。JSONへの【書】〈か〉き【出】〈だ〉しには【描画】〈びょうが〉【画像】〈がぞう〉と【各回】〈かくかい〉の【操作】〈そうさ〉【記録】〈きろく〉を【含】〈ふく〉みます。【撮影】〈さつえい〉【写真】〈しゃしん〉は【端末】〈たんまつ〉のマイギャラリーに【保存】〈ほぞん〉され、【研究】〈けんきゅう〉ログ・【書】〈か〉き【出】〈だ〉し・【絵】〈え〉の【自動】〈じどう〉【送信】〈そうしん〉には【含】〈ふく〉まれません。【氏名】〈しめい〉などを【参加】〈さんか〉【者】〈しゃ〉コードに【入力】〈にゅうりょく〉しないでください。 | 2【回】〈かい〉【描】〈か〉く【研究】〈けんきゅう〉モードでは、1【回】〈かい〉【目】〈め〉・2【回】〈かい〉【目】〈め〉の【描画】〈びょうが〉【画像】〈がぞう〉もこの【端末】〈たんまつ〉に【保存】〈ほぞん〉します。JSONへの【書き出】〈かきだ〉しには【描画】〈びょうが〉【画像】〈がぞう〉と【各回】〈かくかい〉の【操作】〈そうさ〉【記録】〈きろく〉を【含】〈ふく〉みます。【撮影】〈さつえい〉【写真】〈しゃしん〉は【端末】〈たんまつ〉のマイギャラリーに【保存】〈ほぞん〉され、【研究】〈けんきゅう〉ログ・【書き出】〈かきだ〉し・【絵】〈え〉の【自動】〈じどう〉【送信】〈そうしん〉には【含】〈ふく〉まれません。【氏名】〈しめい〉などを【参加】〈さんか〉【者】〈しゃ〉コードに【入力】〈にゅうりょく〉しないでください。 | [StudyControls.tsx:74](src/components/StudyControls.tsx#L74) |
| 説明を読み、研究用の操作記録に同意します | 【説明】〈せつめい〉を【読】〈よ〉み、【研究】〈けんきゅう〉【用】〈よう〉の【操作】〈そうさ〉【記録】〈きろく〉に【同意】〈どうい〉します |  | [StudyControls.tsx:82](src/components/StudyControls.tsx#L82) |
| 記録を開始しました。同意前の操作は記録されません。撮影から始めてください。 | 【記録】〈きろく〉を【開始】〈かいし〉しました。【同意】〈どうい〉【前】〈まえ〉の【操作】〈そうさ〉は【記録】〈きろく〉されません。【撮影】〈さつえい〉から【始】〈はじ〉めてください。 |  | [StudyControls.tsx:90](src/components/StudyControls.tsx#L90) |
| 同意して記録を始める | 【同意】〈どうい〉して【記録】〈きろく〉を【始】〈はじ〉める |  | [StudyControls.tsx:94](src/components/StudyControls.tsx#L94) |
| 参加者コード: | 【参加】〈さんか〉【者】〈しゃ〉コード: |  | [StudyControls.tsx:102](src/components/StudyControls.tsx#L102) |
| 研究記録を停止しました。 | 【研究】〈けんきゅう〉【記録】〈きろく〉を【停止】〈ていし〉しました。 |  | [StudyControls.tsx:108](src/components/StudyControls.tsx#L108) |
| 研究記録を終了する | 【研究】〈けんきゅう〉【記録】〈きろく〉を【終了】〈しゅうりょう〉する |  | [StudyControls.tsx:110](src/components/StudyControls.tsx#L110) |
| JSONを書き出しました。 | JSONを【書】〈か〉き【出】〈だ〉しました。 | JSONを【書き出】〈かきだ〉しました。 | [StudyControls.tsx:120](src/components/StudyControls.tsx#L120) |
| 研究ログをJSONで保存 | 【研究】〈けんきゅう〉ログをJSONで【保存】〈ほぞん〉 |  | [StudyControls.tsx:123](src/components/StudyControls.tsx#L123) |
| CSVを書き出しました。 | CSVを【書】〈か〉き【出】〈だ〉しました。 | CSVを【書き出】〈かきだ〉しました。 | [StudyControls.tsx:128](src/components/StudyControls.tsx#L128) |
| 研究ログをCSVで保存 | 【研究】〈けんきゅう〉ログをCSVで【保存】〈ほぞん〉 |  | [StudyControls.tsx:131](src/components/StudyControls.tsx#L131) |
| 同意を撤回し、ブラウザ内の研究ログを削除しました。 | 【同意】〈どうい〉を【撤回】〈てっかい〉し、ブラウザ【内】〈ない〉の【研究】〈けんきゅう〉ログを【削除】〈さくじょ〉しました。 |  | [StudyControls.tsx:143](src/components/StudyControls.tsx#L143) |
| 同意を撤回して研究ログを削除 | 【同意】〈どうい〉を【撤回】〈てっかい〉して【研究】〈けんきゅう〉ログを【削除】〈さくじょ〉 |  | [StudyControls.tsx:146](src/components/StudyControls.tsx#L146) |
| 2回の描画を記録しています… | 2【回】〈かい〉の【描画】〈びょうが〉を【記録】〈きろく〉しています… |  | [StudyPairView.tsx:23](src/components/StudyPairView.tsx#L23) |
| 2回の描画をこの端末に記録しました。 | 2【回】〈かい〉の【描画】〈びょうが〉をこの【端末】〈たんまつ〉に【記録】〈きろく〉しました。 |  | [StudyPairView.tsx:33](src/components/StudyPairView.tsx#L33) |
| 2回の記録を保存できませんでした。空き容量と研究モードの状態を確認してください。 | 2【回】〈かい〉の【記録】〈きろく〉を【保存】〈ほぞん〉できませんでした。【空】〈あ〉き【容量】〈ようりょう〉と【研究】〈けんきゅう〉モードの【状態】〈じょうたい〉を【確認】〈かくにん〉してください。 | 2【回】〈かい〉の【記録】〈きろく〉を【保存】〈ほぞん〉できませんでした。【空】〈そら〉き【容量】〈ようりょう〉と【研究】〈けんきゅう〉モードの【状態】〈じょうたい〉を【確認】〈かくにん〉してください。 | [StudyPairView.tsx:39](src/components/StudyPairView.tsx#L39) |
| 2回の絵を見くらべよう | 2【回】〈かい〉の【絵】〈え〉を【見】〈み〉くらべよう |  | [StudyPairView.tsx:48](src/components/StudyPairView.tsx#L48) |
| 同じところ、変わったところはどこかな？ | 【同】〈おな〉じところ、【変】〈か〉わったところはどこかな？ |  | [StudyPairView.tsx:49](src/components/StudyPairView.tsx#L49) |
| 記録をもう一度試す | 【記録】〈きろく〉をもう【一度】〈いちど〉【試】〈ため〉す | 【記録】〈きろく〉を【もう一度】〈もういちど〉【試】〈ため〉す | [StudyPairView.tsx:65](src/components/StudyPairView.tsx#L65) |
| 描いた舌が、木の葉っぱを パクッ！ | 【描】〈か〉いた【舌】〈した〉が、【木】〈こ〉の【葉】〈は〉っぱを パクッ！ | 【描】〈か〉いた【舌】〈した〉が、【木の葉】〈このは〉っぱを パクッ！ | [TongueCelebration.tsx:169](src/components/TongueCelebration.tsx#L169) |
| キリンの舌 | キリンの【舌】〈した〉 |  | [sketchPresentation.ts:31](src/content/sketchPresentation.ts#L31) |
| 提供されたデザインPDFの28・30ページのイラスト | 【提供】〈ていきょう〉されたデザインPDFの28・30ページのイラスト |  | [sketchPresentation.ts:39](src/content/sketchPresentation.ts#L39) |
| 見えた形を見くらべよう。 | 【見】〈み〉えた【形】〈かたち〉を【見】〈み〉くらべよう。 |  | [domain.ts:34](src/domain.ts#L34), [profileEvaluator.ts:187](src/profileEvaluator.ts#L187) |
| 神ってる！ | 【神】〈かみ〉ってる！ |  | [dopa.ts:64](src/dopagaki/dopa.ts#L64) |
| 天才あらわる！ | 【天才】〈てんさい〉あらわる！ |  | [dopa.ts:65](src/dopagaki/dopa.ts#L65) |
| 激アツ！目が離せない！ | 【激】〈げき〉アツ！【目】〈め〉が【離】〈はな〉せない！ |  | [dopa.ts:66](src/dopagaki/dopa.ts#L66) |
| レジェンド級の観察力！ | レジェンド【級】〈きゅう〉の【観察力】〈かんさつりょく〉！ | レジェンド【級】〈きゅう〉の【観察】〈かんさつ〉【力】〈ちから〉！ | [dopa.ts:67](src/dopagaki/dopa.ts#L67) |
| その線、輝いてる！ | その【線】〈せん〉、【輝】〈かがや〉いてる！ |  | [dopa.ts:69](src/dopagaki/dopa.ts#L69) |
| 動物園のスターだね！ | 【動物園】〈どうぶつえん〉のスターだね！ |  | [dopa.ts:70](src/dopagaki/dopa.ts#L70) |
| もうプロの絵描きさん！ | もうプロの【絵描】〈えか〉きさん！ |  | [dopa.ts:71](src/dopagaki/dopa.ts#L71) |
| さくら（春） | さくら（【春】〈はる〉） |  | [stamps.ts:9](src/drawing/stamps.ts#L9) |
| たいよう（夏） | たいよう（【夏】〈なつ〉） |  | [stamps.ts:10](src/drawing/stamps.ts#L10) |
| もみじ（秋） | もみじ（【秋】〈あき〉） |  | [stamps.ts:11](src/drawing/stamps.ts#L11) |
| ゆき（冬） | ゆき（【冬】〈ふゆ〉） |  | [stamps.ts:12](src/drawing/stamps.ts#L12) |
| まだ描かれていないよ。 | まだ【描】〈か〉かれていないよ。 |  | [evaluator.ts:74](src/evaluator.ts#L74) |
| 見えた形を指で描いてみよう。 | 【見】〈み〉えた【形】〈かたち〉を【指】〈ゆび〉で【描】〈か〉いてみよう。 |  | [evaluator.ts:75](src/evaluator.ts#L75) |
| 小さな形が描けたね。横長に見えた？ | 【小】〈ちい〉さな【形】〈かたち〉が【描】〈か〉けたね。【横長】〈よこなが〉に【見】〈み〉えた？ |  | [evaluator.ts:90](src/evaluator.ts#L90) |
| 見えた特徴を教えてね。 | 【見】〈み〉えた【特徴】〈とくちょう〉を【教】〈おし〉えてね。 |  | [evaluator.ts:91](src/evaluator.ts#L91) |
| ヤギの目の黒いところを、もう一度見てみよう。 | ヤギの【目】〈め〉の【黒】〈くろ〉いところを、もう【一度】〈いちど〉【見】〈み〉てみよう。 | ヤギの【目】〈め〉の【黒】〈くろ〉いところを、【もう一度】〈もういちど〉【見】〈み〉てみよう。 | [evaluator.ts:98](src/evaluator.ts#L98) |
| 横長の特徴を見つけたね！ | 【横長】〈よこなが〉の【特徴】〈とくちょう〉を【見】〈み〉つけたね！ |  | [evaluator.ts:101](src/evaluator.ts#L101) |
| 横長に見えた？ | 【横長】〈よこなが〉に【見】〈み〉えた？ |  | [evaluator.ts:104](src/evaluator.ts#L104) |
| 線の形だけでは分からないので、見えた特徴を教えてね。 | 【線】〈せん〉の【形】〈かたち〉だけでは【分】〈わ〉からないので、【見】〈み〉えた【特徴】〈とくちょう〉を【教】〈おし〉えてね。 |  | [evaluator.ts:105](src/evaluator.ts#L105) |
| バックアップの内容を確認できませんでした。ズーケッチから書き出したファイルを選んでください。 | バックアップの【内容】〈ないよう〉を【確認】〈かくにん〉できませんでした。ズーケッチから【書】〈か〉き【出】〈だ〉したファイルを【選】〈えら〉んでください。 | バックアップの【内容】〈ないよう〉を【確認】〈かくにん〉できませんでした。ズーケッチから【書き出】〈かきだ〉したファイルを【選】〈えら〉んでください。 | [backup.ts:15](src/notebook/backup.ts#L15) |
| バックアップが大きすぎます。50MB以下のファイルを選んでください。 | バックアップが【大】〈おお〉きすぎます。50MB【以下】〈いか〉のファイルを【選】〈えら〉んでください。 |  | [backup.ts:180](src/notebook/backup.ts#L180) |
| 一度に書き出せるのは500件までです。PNGでも個別に残せます。 | 【一度】〈いちど〉に【書】〈か〉き【出】〈だ〉せるのは500【件】〈けん〉までです。PNGでも【個別】〈こべつ〉に【残】〈のこ〉せます。 | 【一】〈ひと〉【度】〈ど〉に【書き出】〈かきだ〉せるのは500【件】〈けん〉までです。PNGでも【個別】〈こべつ〉に【残】〈のこ〉せます。 | [backup.ts:296](src/notebook/backup.ts#L296) |
| バックアップが50MBを超えています。PNGで個別に保存してください。 | バックアップが50MBを【超】〈こ〉えています。PNGで【個別】〈こべつ〉に【保存】〈ほぞん〉してください。 |  | [backup.ts:333](src/notebook/backup.ts#L333) |
| オフライン準備を確認中… | オフライン【準備】〈じゅんび〉を【確認】〈かくにん〉【中】〈ちゅう〉… | オフライン【準備】〈じゅんび〉を【確認】〈かくにん〉【中】〈なか〉… | [OfflineStatus.tsx:3](src/offline/OfflineStatus.tsx#L3) |
| オフライン準備は公開版で利用できます。 | オフライン【準備】〈じゅんび〉は【公開】〈こうかい〉【版】〈ばん〉で【利用】〈りよう〉できます。 |  | [OfflineStatus.tsx:6](src/offline/OfflineStatus.tsx#L6) |
| アプリに観察素材を同梱しています。 | アプリに【観察】〈かんさつ〉【素材】〈そざい〉を【同梱】〈どうこん〉しています。 | アプリに【観察】〈かんさつ〉【素材】〈そざい〉を【同】〈おな〉【梱】〈こり〉しています。 | [OfflineStatus.tsx:10](src/offline/OfflineStatus.tsx#L10) |
| このブラウザではオフライン準備を利用できません。 | このブラウザではオフライン【準備】〈じゅんび〉を【利用】〈りよう〉できません。 |  | [OfflineStatus.tsx:14](src/offline/OfflineStatus.tsx#L14) |
| 準備状況を確認できませんでした。オンラインで開き直してください。 | 【準備】〈じゅんび〉【状況】〈じょうきょう〉を【確認】〈かくにん〉できませんでした。オンラインで【開】〈ひら〉き【直】〈なお〉してください。 | 【準備】〈じゅんび〉【状況】〈じょうきょう〉を【確認】〈かくにん〉できませんでした。オンラインで【開】〈あ〉き【直】〈なお〉してください。 | [OfflineStatus.tsx:36](src/offline/OfflineStatus.tsx#L36) |
| オフライン準備完了（観察・ノート） | オフライン【準備】〈じゅんび〉【完了】〈かんりょう〉（【観察】〈かんさつ〉・ノート） |  | [OfflineStatus.tsx:45](src/offline/OfflineStatus.tsx#L45) |
| 素材の準備が未完了です。オンラインで開き直してください。 | 【素材】〈そざい〉の【準備】〈じゅんび〉が【未】〈み〉【完了】〈かんりょう〉です。オンラインで【開】〈ひら〉き【直】〈なお〉してください。 | 【素材】〈そざい〉の【準備】〈じゅんび〉が【未】〈み〉【完了】〈かんりょう〉です。オンラインで【開】〈あ〉き【直】〈なお〉してください。 | [OfflineStatus.tsx:46](src/offline/OfflineStatus.tsx#L46) |
| オフライン準備を確認できませんでした。 | オフライン【準備】〈じゅんび〉を【確認】〈かくにん〉できませんでした。 |  | [OfflineStatus.tsx:53](src/offline/OfflineStatus.tsx#L53) |
| オフライン準備ができませんでした。通信と空き容量を確認してください。 | オフライン【準備】〈じゅんび〉ができませんでした。【通信】〈つうしん〉と【空】〈あ〉き【容量】〈ようりょう〉を【確認】〈かくにん〉してください。 | オフライン【準備】〈じゅんび〉ができませんでした。【通信】〈つうしん〉と【空】〈そら〉き【容量】〈ようりょう〉を【確認】〈かくにん〉してください。 | [OfflineStatus.tsx:70](src/offline/OfflineStatus.tsx#L70) |
| 通信・オフライン | 【通信】〈つうしん〉・オフライン |  | [OfflineStatus.tsx:82](src/offline/OfflineStatus.tsx#L82) |
| 初回はオンラインで準備してください。端末の空き容量やブラウザの操作で保存素材が消えることがあります。AIモデルと読み上げ音声は別の準備が必要です。 | 【初回】〈しょかい〉はオンラインで【準備】〈じゅんび〉してください。【端末】〈たんまつ〉の【空】〈あ〉き【容量】〈ようりょう〉やブラウザの【操作】〈そうさ〉で【保存】〈ほぞん〉【素材】〈そざい〉が【消】〈き〉えることがあります。AIモデルと【読】〈よ〉み【上】〈あ〉げ【音声】〈おんせい〉は【別】〈べつ〉の【準備】〈じゅんび〉が【必要】〈ひつよう〉です。 | 【初回】〈しょかい〉はオンラインで【準備】〈じゅんび〉してください。【端末】〈たんまつ〉の【空】〈そら〉き【容量】〈ようりょう〉やブラウザの【操作】〈そうさ〉で【保存】〈ほぞん〉【素材】〈そざい〉が【消】〈き〉えることがあります。AIモデルと【読み上】〈よみあ〉げ【音声】〈おんせい〉は【別】〈べつ〉の【準備】〈じゅんび〉が【必要】〈ひつよう〉です。 | [OfflineStatus.tsx:85](src/offline/OfflineStatus.tsx#L85) |
| 実物でも、こんな形に見えた？ | 【実物】〈じつぶつ〉でも、こんな【形】〈かたち〉に【見】〈み〉えた？ |  | [profileEvaluator.ts:216](src/profileEvaluator.ts#L216), [profileEvaluator.ts:270](src/profileEvaluator.ts#L270) |
| 特徴を見つけたね！ | 【特徴】〈とくちょう〉を【見】〈み〉つけたね！ |  | [profileEvaluator.ts:216](src/profileEvaluator.ts#L216), [profileEvaluator.ts:267](src/profileEvaluator.ts#L267) |
| 実物の形を、もう一度見てみよう。 | 【実物】〈じつぶつ〉の【形】〈かたち〉を、もう【一度】〈いちど〉【見】〈み〉てみよう。 | 【実物】〈じつぶつ〉の【形】〈かたち〉を、【もう一度】〈もういちど〉【見】〈み〉てみよう。 | [profileEvaluator.ts:269](src/profileEvaluator.ts#L269) |
| 鳥 | 【鳥】〈とり〉 |  | [liveBoxes.ts:3](src/recognition/liveBoxes.ts#L3) |
| ネコの仲間 | ネコの【仲間】〈なかま〉 |  | [liveBoxes.ts:4](src/recognition/liveBoxes.ts#L4) |
| イヌの仲間 | イヌの【仲間】〈なかま〉 |  | [liveBoxes.ts:5](src/recognition/liveBoxes.ts#L5) |
| ウマの仲間 | ウマの【仲間】〈なかま〉 |  | [liveBoxes.ts:6](src/recognition/liveBoxes.ts#L6) |
| ウシの仲間 | ウシの【仲間】〈なかま〉 |  | [liveBoxes.ts:8](src/recognition/liveBoxes.ts#L8) |
| 別の写真を確認中です。 | 【別】〈べつ〉の【写真】〈しゃしん〉を【確認】〈かくにん〉【中】〈ちゅう〉です。 | 【別】〈べつ〉の【写真】〈しゃしん〉を【確認】〈かくにん〉【中】〈なか〉です。 | [species.ts:108](src/recognition/species.ts#L108), [species.ts:138](src/recognition/species.ts#L138) |
| 撮影した写真がありません。 | 【撮影】〈さつえい〉した【写真】〈しゃしん〉がありません。 |  | [species.ts:131](src/recognition/species.ts#L131) |
| この環境では簡易AIを利用できません。 | この【環境】〈かんきょう〉では【簡易】〈かんい〉AIを【利用】〈りよう〉できません。 |  | [species.ts:135](src/recognition/species.ts#L135) |
| 動物の識別に時間がかかっています。 | 【動物】〈どうぶつ〉の【識別】〈しきべつ〉に【時間】〈じかん〉がかかっています。 | 【動物】〈どうぶつ〉の【識別】〈しきべつ〉に【時】〈とき〉【間】〈ま〉がかかっています。 | [species.ts:150](src/recognition/species.ts#L150) |
| 簡易AIが停止しました。手動で選んでください。 | 【簡易】〈かんい〉AIが【停止】〈ていし〉しました。【手動】〈しゅどう〉で【選】〈えら〉んでください。 |  | [species.ts:184](src/recognition/species.ts#L184) |
| 写真から候補を探しています… | 【写真】〈しゃしん〉から【候補】〈こうほ〉を【探】〈さが〉しています… |  | [species.worker.ts:202](src/recognition/species.worker.ts#L202) |
| 画像認識モデルをダウンロード中… | 【画像】〈がぞう〉【認識】〈にんしき〉モデルをダウンロード【中】〈ちゅう〉… | 【画像】〈がぞう〉【認識】〈にんしき〉モデルをダウンロード【中】〈なか〉… | [usePhotoIdentification.ts:68](src/recognition/usePhotoIdentification.ts#L68), [ReplicaCamera.tsx:748](src/replica/ReplicaCamera.tsx#L748) |
| 画像認識を利用できませんでした。 | 【画像】〈がぞう〉【認識】〈にんしき〉を【利用】〈りよう〉できませんでした。 |  | [usePhotoIdentification.ts:97](src/recognition/usePhotoIdentification.ts#L97), [usePhotoIdentification.ts:104](src/recognition/usePhotoIdentification.ts#L104) |
| 画面を開けませんでした。 | 【画面】〈がめん〉を【開】〈あ〉けませんでした。 |  | [startup.ts:1](src/recovery/startup.ts#L1) |
| もう一度試す | もう【一度】〈いちど〉【試】〈ため〉す | 【もう一度】〈もういちど〉【試】〈ため〉す | [startup.ts:2](src/recovery/startup.ts#L2), [ReplicaApp.tsx:620](src/replica/ReplicaApp.tsx#L620), [ReplicaApp.tsx:632](src/replica/ReplicaApp.tsx#L632), [TutorialModelDownload.tsx:182](src/replica/TutorialModelDownload.tsx#L182) |
| 写真を保存できませんでした。続けて描くことはできます。 | 【写真】〈しゃしん〉を【保存】〈ほぞん〉できませんでした。【続】〈つづ〉けて【描】〈か〉くことはできます。 |  | [ReplicaApp.tsx:416](src/replica/ReplicaApp.tsx#L416) |
| 写真の動物名を保存できませんでした。 | 【写真】〈しゃしん〉の【動物】〈どうぶつ〉【名】〈めい〉を【保存】〈ほぞん〉できませんでした。 |  | [ReplicaApp.tsx:493](src/replica/ReplicaApp.tsx#L493) |
| スケッチを保存できませんでした。空き容量を確認して、もう一度試してね。 | スケッチを【保存】〈ほぞん〉できませんでした。【空】〈あ〉き【容量】〈ようりょう〉を【確認】〈かくにん〉して、もう【一度】〈いちど〉【試】〈ため〉してね。 | スケッチを【保存】〈ほぞん〉できませんでした。【空】〈そら〉き【容量】〈ようりょう〉を【確認】〈かくにん〉して、【もう一度】〈もういちど〉【試】〈ため〉してね。 | [ReplicaApp.tsx:576](src/replica/ReplicaApp.tsx#L576) |
| ギャラリーを開けませんでした。 | ギャラリーを【開】〈あ〉けませんでした。 |  | [ReplicaApp.tsx:627](src/replica/ReplicaApp.tsx#L627) |
| 課題を確認してつぎへ | 【課題】〈かだい〉を【確認】〈かくにん〉してつぎへ |  | [ReplicaApp.tsx:775](src/replica/ReplicaApp.tsx#L775) |
| 保存せずに進む | 【保存】〈ほぞん〉せずに【進】〈すす〉む |  | [ReplicaApp.tsx:864](src/replica/ReplicaApp.tsx#L864) |
| 設定を開けませんでした。 | 【設定】〈せってい〉を【開】〈あ〉けませんでした。 |  | [ReplicaCamera.tsx:287](src/replica/ReplicaCamera.tsx#L287) |
| カメラを開けませんでした。 | カメラを【開】〈あ〉けませんでした。 |  | [ReplicaCamera.tsx:369](src/replica/ReplicaCamera.tsx#L369), [ReplicaCamera.tsx:416](src/replica/ReplicaCamera.tsx#L416) |
| この端末ではカメラを開けません。 | この【端末】〈たんまつ〉ではカメラを【開】〈あ〉けません。 |  | [ReplicaCamera.tsx:384](src/replica/ReplicaCamera.tsx#L384), [ReplicaCamera.tsx:415](src/replica/ReplicaCamera.tsx#L415) |
| 撮影できませんでした。もう一度試してね。 | 【撮影】〈さつえい〉できませんでした。もう【一度】〈いちど〉【試】〈ため〉してね。 | 【撮影】〈さつえい〉できませんでした。【もう一度】〈もういちど〉【試】〈ため〉してね。 | [ReplicaCamera.tsx:562](src/replica/ReplicaCamera.tsx#L562), [ReplicaCamera.tsx:565](src/replica/ReplicaCamera.tsx#L565) |
| 写真を撮って確かめよう！ | 【写真】〈しゃしん〉を【撮】〈と〉って【確】〈たし〉かめよう！ |  | [ReplicaCamera.tsx:612](src/replica/ReplicaCamera.tsx#L612) |
| 動物の名前を調べているよ！ | 【動物】〈どうぶつ〉の【名前】〈なまえ〉を【調】〈しら〉べているよ！ |  | [ReplicaCamera.tsx:613](src/replica/ReplicaCamera.tsx#L613) |
| 動物の写真 | 【動物】〈どうぶつ〉の【写真】〈しゃしん〉 |  | [ReplicaCamera.tsx:621](src/replica/ReplicaCamera.tsx#L621) |
| 動物を探しにいこう！ | 【動物】〈どうぶつ〉を【探】〈さが〉しにいこう！ |  | [ReplicaCamera.tsx:624](src/replica/ReplicaCamera.tsx#L624) |
| キリンの見本写真を拡大した背景 | キリンの【見本】〈みほん〉【写真】〈しゃしん〉を【拡大】〈かくだい〉した【背景】〈はいけい〉 |  | [ReplicaCamera.tsx:651](src/replica/ReplicaCamera.tsx#L651) |
| 見本写真 | 【見本】〈みほん〉【写真】〈しゃしん〉 |  | [ReplicaCamera.tsx:654](src/replica/ReplicaCamera.tsx#L654) |
| シャッターで動物を選べます。 | シャッターで【動物】〈どうぶつ〉を【選】〈えら〉べます。 | ルビなし | [ReplicaCamera.tsx:683](src/replica/ReplicaCamera.tsx#L683) |
| ライブ検出モデルをダウンロード中… | ライブ【検出】〈けんしゅつ〉モデルをダウンロード【中】〈ちゅう〉… | ライブ【検出】〈けんしゅつ〉モデルをダウンロード【中】〈なか〉… | [ReplicaCamera.tsx:741](src/replica/ReplicaCamera.tsx#L741) |
| ライブ検出を準備 | ライブ【検出】〈けんしゅつ〉を【準備】〈じゅんび〉 |  | [ReplicaCamera.tsx:744](src/replica/ReplicaCamera.tsx#L744) |
| 端末の設定を開く | 【端末】〈たんまつ〉の【設定】〈せってい〉を【開】〈ひら〉く | 【端末】〈たんまつ〉の【設定】〈せってい〉を【開】〈あ〉く | [ReplicaCamera.tsx:791](src/replica/ReplicaCamera.tsx#L791) |
| カメラをもう一度開く | カメラをもう【一度】〈いちど〉【開】〈ひら〉く | カメラを【もう一度】〈もういちど〉【開】〈あ〉く | [ReplicaCamera.tsx:792](src/replica/ReplicaCamera.tsx#L792), [ReplicaCamera.tsx:846](src/replica/ReplicaCamera.tsx#L846) |
| 見本写真で体験 | 【見本】〈みほん〉【写真】〈しゃしん〉で【体験】〈たいけん〉 |  | [ReplicaCamera.tsx:849](src/replica/ReplicaCamera.tsx#L849), [ReplicaCamera.tsx:873](src/replica/ReplicaCamera.tsx#L873) |
| 写真なしで動物を選ぶ | 【写真】〈しゃしん〉なしで【動物】〈どうぶつ〉を【選】〈えら〉ぶ |  | [ReplicaCamera.tsx:855](src/replica/ReplicaCamera.tsx#L855) |
| カメラを使う | カメラを【使】〈つか〉う |  | [ReplicaCamera.tsx:869](src/replica/ReplicaCamera.tsx#L869) |
| 自由にスケッチ | 【自由】〈じゆう〉にスケッチ |  | [ReplicaCamera.tsx:877](src/replica/ReplicaCamera.tsx#L877) |
| もうすこし観察してみて！ | もうすこし【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:63](src/replica/ReplicaDrawingScreens.tsx#L63), [DrawScreen.tsx:145](src/screens/DrawScreen.tsx#L145) |
| ヒントを見る | ヒントを【見】〈み〉る |  | [ReplicaDrawingScreens.tsx:88](src/replica/ReplicaDrawingScreens.tsx#L88), [DrawScreen.tsx:177](src/screens/DrawScreen.tsx#L177) |
| なんでこんな形なのかな？ | なんでこんな【形】〈かたち〉なのかな？ |  | [ReplicaDrawingScreens.tsx:158](src/replica/ReplicaDrawingScreens.tsx#L158) |
| 上手に描けたね！ | 【上手】〈じょうず〉に【描】〈か〉けたね！ |  | [ReplicaDrawingScreens.tsx:165](src/replica/ReplicaDrawingScreens.tsx#L165), [DrawScreen.tsx:390](src/screens/DrawScreen.tsx#L390), [ResultScreen.tsx:67](src/screens/ResultScreen.tsx#L67) |
| 描きなおす | 【描】〈か〉きなおす |  | [ReplicaDrawingScreens.tsx:204](src/replica/ReplicaDrawingScreens.tsx#L204), [DrawScreen.tsx:403](src/screens/DrawScreen.tsx#L403), [ResultScreen.tsx:139](src/screens/ResultScreen.tsx#L139) |
| 見くらべて、確かめた！ | 【見】〈み〉くらべて、【確】〈たし〉かめた！ |  | [ReplicaDrawingScreens.tsx:233](src/replica/ReplicaDrawingScreens.tsx#L233), [ResultScreen.tsx:157](src/screens/ResultScreen.tsx#L157) |
| □を見る | □を【見】〈み〉る |  | [ReplicaGallery.tsx:414](src/replica/ReplicaGallery.tsx#L414) |
| スケッチを見る | スケッチを【見】〈み〉る |  | [ReplicaGallery.tsx:414](src/replica/ReplicaGallery.tsx#L414) |
| 写真を見る | 【写真】〈しゃしん〉を【見】〈み〉る |  | [ReplicaGallery.tsx:414](src/replica/ReplicaGallery.tsx#L414) |
| カードを保存できませんでした。 | カードを【保存】〈ほぞん〉できませんでした。 |  | [ReplicaGallery.tsx:719](src/replica/ReplicaGallery.tsx#L719) |
| 写真をギャラリーに保存しました。 | 【写真】〈しゃしん〉をギャラリーに【保存】〈ほぞん〉しました。 |  | [ReplicaPhotoReview.tsx:98](src/replica/ReplicaPhotoReview.tsx#L98) |
| 写真をアルバムに保存しました。 | 【写真】〈しゃしん〉をアルバムに【保存】〈ほぞん〉しました。 |  | [ReplicaPhotoReview.tsx:99](src/replica/ReplicaPhotoReview.tsx#L99) |
| ピツネに見せる | ピツネに【見】〈み〉せる |  | [ReplicaPhotoReview.tsx:103](src/replica/ReplicaPhotoReview.tsx#L103) |
| 描いてもらう | 【描】〈か〉いてもらう |  | [ReplicaPhotoReview.tsx:103](src/replica/ReplicaPhotoReview.tsx#L103) |
| 修正 | 【修正】〈しゅうせい〉 |  | [ReplicaPhotoReview.tsx:175](src/replica/ReplicaPhotoReview.tsx#L175) |
| 候補 | 【候補】〈こうほ〉 |  | [ReplicaPhotoReview.tsx:209](src/replica/ReplicaPhotoReview.tsx#L209), [ReplicaPhotoReview.tsx:265](src/replica/ReplicaPhotoReview.tsx#L265) |
| 写真を見て、動物の名前を選んでください。 | 【写真】〈しゃしん〉を【見】〈み〉て、【動物】〈どうぶつ〉の【名前】〈なまえ〉を【選】〈えら〉んでください。 |  | [ReplicaPhotoReview.tsx:275](src/replica/ReplicaPhotoReview.tsx#L275) |
| 撮りなおす | 【撮】〈と〉りなおす |  | [ReplicaPhotoReview.tsx:294](src/replica/ReplicaPhotoReview.tsx#L294) |
| 画像識別モデルをダウンロード中… | 【画像】〈がぞう〉【識別】〈しきべつ〉モデルをダウンロード【中】〈ちゅう〉… | 【画像】〈がぞう〉【識別】〈しきべつ〉モデルをダウンロード【中】〈なか〉… | [TutorialModelDownload.tsx:150](src/replica/TutorialModelDownload.tsx#L150) |
| 画像認識モデルは約87 MBです。Wi-Fiをおすすめします。 | 【画像】〈がぞう〉【認識】〈にんしき〉モデルは【約】〈やく〉87 MBです。Wi-Fiをおすすめします。 |  | [TutorialModelDownload.tsx:177](src/replica/TutorialModelDownload.tsx#L177) |
| 通信を確認して、もう一度試してね。 | 【通信】〈つうしん〉を【確認】〈かくにん〉して、もう【一度】〈いちど〉【試】〈ため〉してね。 | 【通信】〈つうしん〉を【確認】〈かくにん〉して、【もう一度】〈もういちど〉【試】〈ため〉してね。 | [TutorialModelDownload.tsx:179](src/replica/TutorialModelDownload.tsx#L179) |
| 研究用の保存領域を開けませんでした。通常の観察は利用できます。 | 【研究】〈けんきゅう〉【用】〈よう〉の【保存】〈ほぞん〉【領域】〈りょういき〉を【開】〈あ〉けませんでした。【通常】〈つうじょう〉の【観察】〈かんさつ〉は【利用】〈りよう〉できます。 |  | [study.ts:141](src/research/study.ts#L141) |
| 研究ログを保存できなかったため、記録を停止しました。保存容量を確認してください。 | 【研究】〈けんきゅう〉ログを【保存】〈ほぞん〉できなかったため、【記録】〈きろく〉を【停止】〈ていし〉しました。【保存】〈ほぞん〉【容量】〈ようりょう〉を【確認】〈かくにん〉してください。 |  | [study.ts:179](src/research/study.ts#L179) |
| をよく観察してみて！ | をよく【観察】〈かんさつ〉してみて！ |  | [DrawScreen.tsx:55](src/screens/DrawScreen.tsx#L55) |
| 撮影した写真を確認 | 【撮影】〈さつえい〉した【写真】〈しゃしん〉を【確認】〈かくにん〉 |  | [DrawScreen.tsx:97](src/screens/DrawScreen.tsx#L97) |
| 動物を選び直す | 【動物】〈どうぶつ〉を【選】〈えら〉び【直】〈なお〉す |  | [DrawScreen.tsx:106](src/screens/DrawScreen.tsx#L106) |
| 次のヒントを見る | 【次】〈つぎ〉のヒントを【見】〈み〉る |  | [DrawScreen.tsx:168](src/screens/DrawScreen.tsx#L168) |
| ヒントを表示中 | ヒントを【表示】〈ひょうじ〉【中】〈ちゅう〉 | ヒントを【表示】〈ひょうじ〉【中】〈なか〉 | [DrawScreen.tsx:170](src/screens/DrawScreen.tsx#L170) |
| 見えた形をお手本と比べる | 【見】〈み〉えた【形】〈かたち〉をお【手本】〈てほん〉と【比】〈くら〉べる | 【見】〈み〉えた【形】〈かたち〉を【お手本】〈おてほん〉と【比】〈くら〉べる | [DrawScreen.tsx:231](src/screens/DrawScreen.tsx#L231) |
| お手本で確かめる | お【手本】〈てほん〉で【確】〈たし〉かめる | 【お手本】〈おてほん〉で【確】〈たし〉かめる | [DrawScreen.tsx:232](src/screens/DrawScreen.tsx#L232) |
| 判定デバッグ | 【判定】〈はんてい〉デバッグ |  | [DrawScreen.tsx:237](src/screens/DrawScreen.tsx#L237) |
| 模様が見えないので、見くらべる | 【模様】〈もよう〉が【見】〈み〉えないので、【見】〈み〉くらべる |  | [DrawScreen.tsx:245](src/screens/DrawScreen.tsx#L245) |
| 仮イラスト | 【仮】〈かり〉イラスト |  | [DrawScreen.tsx:250](src/screens/DrawScreen.tsx#L250) |
| よ〜く観察してみて！ | よ〜く【観察】〈かんさつ〉してみて！ |  | [DrawScreen.tsx:366](src/screens/DrawScreen.tsx#L366) |
| PNG画像を保存できませんでした。もう一度試してください。 | PNG【画像】〈がぞう〉を【保存】〈ほぞん〉できませんでした。もう【一度】〈いちど〉【試】〈ため〉してください。 | PNG【画像】〈がぞう〉を【保存】〈ほぞん〉できませんでした。【もう一度】〈もういちど〉【試】〈ため〉してください。 | [DrawScreen.tsx:414](src/screens/DrawScreen.tsx#L414) |
| 見えた形を確かめよう | 【見】〈み〉えた【形】〈かたち〉を【確】〈たし〉かめよう |  | [ResultScreen.tsx:67](src/screens/ResultScreen.tsx#L67) |
| 見くらべよう！ | 【見】〈み〉くらべよう！ |  | [ResultScreen.tsx:69](src/screens/ResultScreen.tsx#L69) |
| 大発見！ | 【大発見】〈だいはっけん〉！ |  | [ResultScreen.tsx:72](src/screens/ResultScreen.tsx#L72) |
| 気づけたね！ | 【気】〈き〉づけたね！ | 【気づ】〈きづ〉けたね！ | [ResultScreen.tsx:72](src/screens/ResultScreen.tsx#L72) |
| 実物とお手本を見くらべて、気づいたところはあった？ | 【実物】〈じつぶつ〉とお【手本】〈てほん〉を【見】〈み〉くらべて、【気】〈き〉づいたところはあった？ | 【実物】〈じつぶつ〉と【お手本】〈おてほん〉を【見】〈み〉くらべて、【気づ】〈きづ〉いたところはあった？ | [ResultScreen.tsx:155](src/screens/ResultScreen.tsx#L155) |
| 保存したよ！ マイギャラリーから、いつでも見返せるよ。 | 【保存】〈ほぞん〉したよ！ マイギャラリーから、いつでも【見返】〈みかえ〉せるよ。 |  | [ResultScreen.tsx:183](src/screens/ResultScreen.tsx#L183) |
| 自分の絵をこの端末に残せます。観察ノートに撮影写真は入りません。 | 【自分】〈じぶん〉の【絵】〈え〉をこの【端末】〈たんまつ〉に【残】〈のこ〉せます。【観察】〈かんさつ〉ノートに【撮影】〈さつえい〉【写真】〈しゃしん〉は【入】〈はい〉りません。 |  | [ResultScreen.tsx:184](src/screens/ResultScreen.tsx#L184) |
| 特徴について知ろう → | 【特徴】〈とくちょう〉について【知】〈し〉ろう → |  | [ResultScreen.tsx:224](src/screens/ResultScreen.tsx#L224) |
| 日本語の音声を利用できません。文章を見ながら観察できます。 | 【日本語】〈にほんご〉の【音声】〈おんせい〉を【利用】〈りよう〉できません。【文章】〈ぶんしょう〉を【見】〈み〉ながら【観察】〈かんさつ〉できます。 |  | [Speech.tsx:47](src/speech/Speech.tsx#L47) |
| 音声を再生できませんでした。文章でも確認できます。 | 【音声】〈おんせい〉を【再生】〈さいせい〉できませんでした。【文章】〈ぶんしょう〉でも【確認】〈かくにん〉できます。 |  | [Speech.tsx:63](src/speech/Speech.tsx#L63) |
| 読み上げる | 【読】〈よ〉み【上】〈あ〉げる | 【読み上】〈よみあ〉げる | [Speech.tsx:70](src/speech/Speech.tsx#L70) |
| 読み上げを止める | 【読】〈よ〉み【上】〈あ〉げを【止】〈と〉める | 【読み上】〈よみあ〉げを【止】〈と〉める | [Speech.tsx:70](src/speech/Speech.tsx#L70) |
| 読み上げの設定 | 【読】〈よ〉み【上】〈あ〉げの【設定】〈せってい〉 | 【読み上】〈よみあ〉げの【設定】〈せってい〉 | [Speech.tsx:84](src/speech/Speech.tsx#L84) |
| 読み上げボタンを使う | 【読】〈よ〉み【上】〈あ〉げボタンを【使】〈つか〉う | 【読み上】〈よみあ〉げボタンを【使】〈つか〉う | [Speech.tsx:94](src/speech/Speech.tsx#L94) |
| 読む速さ | 【読】〈よ〉む【速】〈はや〉さ |  | [Speech.tsx:97](src/speech/Speech.tsx#L97) |
| ボタンを押したときだけ読み上げます。日本語音声やオフラインでの再生は、端末の音声設定によって異なります。 | ボタンを【押】〈お〉したときだけ【読】〈よ〉み【上】〈あ〉げます。【日本語】〈にほんご〉【音声】〈おんせい〉やオフラインでの【再生】〈さいせい〉は、【端末】〈たんまつ〉の【音声】〈おんせい〉【設定】〈せってい〉によって【異】〈こと〉なります。 | ボタンを【押】〈お〉したときだけ【読み上】〈よみあ〉げます。【日本語】〈にほんご〉【音声】〈おんせい〉やオフラインでの【再生】〈さいせい〉は、【端末】〈たんまつ〉の【音声】〈おんせい〉【設定】〈せってい〉によって【異】〈こと〉なります。 | [Speech.tsx:112](src/speech/Speech.tsx#L112) |

## 課題・描画・結果（576 件）

| 表示文字列 | 付け方と読み | 修正前（差分がある場合） | 出典 |
| --- | --- | --- | --- |
| アオダイショウのからだの曲がりを描いてみよう！ | アオダイショウのからだの【曲】〈ま〉がりを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アオバトのくちばしを描いてみよう！ | アオバトのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アカアシガメの甲羅の模様を描いてみよう！ | アカアシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アカゲザルのお尻の毛の境目を描いてみよう！ | アカゲザルのお【尻】〈しり〉の【毛】〈け〉の【境目】〈さかいめ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アカゲザルの顔のふちの毛を描いてみよう！ | アカゲザルの【顔】〈かお〉のふちの【毛】〈け〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アカハライモリの尾を描いてみよう！ | アカハライモリの【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アジアゾウの頭の輪郭を描いてみよう！ | アジアゾウの【頭】〈あたま〉の【輪郭】〈りんかく〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アナホリフクロウの顔のふちを描いてみよう！ | アナホリフクロウの【顔】〈かお〉のふちを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アヒル（コールダック）のくちばしを描いてみよう！ | アヒル（コールダック）のくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| アメリカバクの背中のたてがみを描いてみよう！ | アメリカバクの【背中】〈せなか〉のたてがみを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| イソヒヨドリのくちばしを描いてみよう！ | イソヒヨドリのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| イチモンジタナゴの尾びれを描いてみよう！ | イチモンジタナゴの【尾】〈お〉びれを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| インドオオコウモリの翼を描いてみよう！ | インドオオコウモリの【翼】〈つばさ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| インドホシガメの甲羅の模様を描いてみよう！ | インドホシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ウズラの尾羽を描いてみよう！ | ウズラの【尾羽】〈おばね〉を【描】〈か〉いてみよう！ | ウズラの【尾羽】〈おは〉を【描】〈か〉いてみよう！ | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| エミューの首の輪郭を描いてみよう！ | エミューの【首】〈くび〉の【輪郭】〈りんかく〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| エロンガータリクガメの甲羅の模様を描いてみよう！ | エロンガータリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| オオサンショウウオの尾を描いてみよう！ | オオサンショウウオの【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| オオバタンのくちばしを描いてみよう！ | オオバタンのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| オオヤマネコの耳を描いてみよう！ | オオヤマネコの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| オカヨシガモのくちばしを描いてみよう！ | オカヨシガモのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| オシドリのくちばしを描いてみよう！ | オシドリのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| カイウサギの耳を描いてみよう！ | カイウサギの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| カバの丸い背中の輪郭を描いてみよう！ | カバの【丸】〈まる〉い【背中】〈せなか〉の【輪郭】〈りんかく〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| カバの水面に出る鼻の穴を描いてみよう！ | カバの【水面】〈すいめん〉に【出】〈で〉る【鼻】〈はな〉の【穴】〈あな〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| カバの皮膚の色を描いてみよう！ | カバの【皮膚】〈ひふ〉の【色】〈いろ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| カバの短い尻尾を描いてみよう！ | カバの【短】〈みじか〉い【尻尾】〈しっぽ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| カルガモのくちばしを描いてみよう！ | カルガモのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| キリンのまつ毛を描いてみよう！ | キリンのまつ【毛】〈げ〉を【描】〈か〉いてみよう！ | キリンの【まつ毛】〈まつげ〉を【描】〈か〉いてみよう！ | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| キリンの二つに分かれたひづめを描いてみよう！ | キリンの【二】〈ふた〉つに【分】〈わ〉かれたひづめを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| キリンの舌を描いてみよう！ | キリンの【舌】〈した〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| キリンの頭の角を描いてみよう！ | キリンの【頭】〈あたま〉の【角】〈つの〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| キンクロハジロのくちばしを描いてみよう！ | キンクロハジロのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| クサガメの甲羅の模様を描いてみよう！ | クサガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| クロコブチズガメの甲羅の模様を描いてみよう！ | クロコブチズガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ケヅメリクガメの甲羅の模様を描いてみよう！ | ケヅメリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ケープハイラックスのお尻の輪郭を描いてみよう！ | ケープハイラックスのお【尻】〈しり〉の【輪郭】〈りんかく〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| サーバルの耳を描いてみよう！ | サーバルの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| シマウマのひづめの外側を描いてみよう！ | シマウマのひづめの【外側】〈そとがわ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| シマウマのまつ毛を描いてみよう！ | シマウマのまつ【毛】〈げ〉を【描】〈か〉いてみよう！ | シマウマの【まつ毛】〈まつげ〉を【描】〈か〉いてみよう！ | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ショウガラゴの耳を描いてみよう！ | ショウガラゴの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| シロエリオオヅルのくちばしを描いてみよう！ | シロエリオオヅルのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| シロテテナガザルの枝に伸ばす長い腕を描いてみよう！ | シロテテナガザルの【枝】〈えだ〉に【伸】〈の〉ばす【長】〈なが〉い【腕】〈うで〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| シロテテナガザルの顔を囲む白い毛を描いてみよう！ | シロテテナガザルの【顔】〈かお〉を【囲】〈かこ〉む【白】〈しろ〉い【毛】〈け〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| シロハラのくちばしを描いてみよう！ | シロハラのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| シロフクロウの顔のふちを描いてみよう！ | シロフクロウの【顔】〈かお〉のふちを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ススガオメンフクロウの顔のふちを描いてみよう！ | ススガオメンフクロウの【顔】〈かお〉のふちを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| セマルハコガメの甲羅の模様を描いてみよう！ | セマルハコガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| タテガミヤマアラシの背中の針を描いてみよう！ | タテガミヤマアラシの【背中】〈せなか〉の【針】〈はり〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| タンチョウのくちばしを描いてみよう！ | タンチョウのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| チョウゲンボウのくちばしを描いてみよう！ | チョウゲンボウのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| チリーフラミンゴの曲がったくちばしを描いてみよう！ | チリーフラミンゴの【曲】〈ま〉がったくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| チンパンジーの耳を描いてみよう！ | チンパンジーの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ツキノワグマの胸の白い模様を描いてみよう！ | ツキノワグマの【胸】〈むね〉の【白】〈しろ〉い【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ツシマヤマネコの耳を描いてみよう！ | ツシマヤマネコの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| テンジクネズミの耳を描いてみよう！ | テンジクネズミの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニシアフリカコガタワニの口先を描いてみよう！ | ニシアフリカコガタワニの【口先】〈くちさき〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニシキヒルヤモリの尾を描いてみよう！ | ニシキヒルヤモリの【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニシキマゲクビガメの甲羅の模様を描いてみよう！ | ニシキマゲクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニシゴリラの背中の毛を描いてみよう！ | ニシゴリラの【背中】〈せなか〉の【毛】〈け〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニシゴリラの頭の上の輪郭を描いてみよう！ | ニシゴリラの【頭】〈あたま〉の【上】〈うえ〉の【輪郭】〈りんかく〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニシニシキガメの甲羅の模様を描いてみよう！ | ニシニシキガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニホンアナグマの顔の縦の模様を描いてみよう！ | ニホンアナグマの【顔】〈かお〉の【縦】〈たて〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニホンイシガメの甲羅の模様を描いてみよう！ | ニホンイシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニホンキジの尾羽を描いてみよう！ | ニホンキジの【尾羽】〈おばね〉を【描】〈か〉いてみよう！ | ニホンキジの【尾羽】〈おは〉を【描】〈か〉いてみよう！ | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニホンジカの背中の白い模様を描いてみよう！ | ニホンジカの【背中】〈せなか〉の【白】〈しろ〉い【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニホンヒキガエルの後ろ足の指を描いてみよう！ | ニホンヒキガエルの【後】〈うし〉ろ【足】〈あし〉の【指】〈ゆび〉を【描】〈か〉いてみよう！ | ニホンヒキガエルの【後ろ足】〈うしろあし〉の【指】〈ゆび〉を【描】〈か〉いてみよう！ | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ニホンリスの尾を描いてみよう！ | ニホンリスの【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ハクセキレイのくちばしを描いてみよう！ | ハクセキレイのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ハヤブサのくちばしを描いてみよう！ | ハヤブサのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| パンケーキリクガメの甲羅の模様を描いてみよう！ | パンケーキリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| パンサーカメレオンの巻いた尾を描いてみよう！ | パンサーカメレオンの【巻】〈ま〉いた【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヒドリガモのくちばしを描いてみよう！ | ヒドリガモのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヒョウモントカゲモドキの尾を描いてみよう！ | ヒョウモントカゲモドキの【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヒラセガメの甲羅の模様を描いてみよう！ | ヒラセガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヒワコンゴウインコのくちばしを描いてみよう！ | ヒワコンゴウインコのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| フェネックのふさふさした尾を描いてみよう！ | フェネックのふさふさした【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| フェネックの足先の輪郭を描いてみよう！ | フェネックの【足先】〈あしさき〉の【輪郭】〈りんかく〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| フサオマキザルの巻きつく尾を描いてみよう！ | フサオマキザルの【巻】〈ま〉きつく【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| フタユビナマケモノの前足を描いてみよう！ | フタユビナマケモノの【前足】〈まえあし〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| フンボルトペンギンの胸の模様を描いてみよう！ | フンボルトペンギンの【胸】〈むね〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ベニイロフラミンゴの曲がったくちばしを描いてみよう！ | ベニイロフラミンゴの【曲】〈ま〉がったくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ホウシャガメの甲羅の模様を描いてみよう！ | ホウシャガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ホオアカトキのくちばしを描いてみよう！ | ホオアカトキのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ホロホロチョウの尾羽を描いてみよう！ | ホロホロチョウの【尾羽】〈おばね〉を【描】〈か〉いてみよう！ | ホロホロチョウの【尾羽】〈おは〉を【描】〈か〉いてみよう！ | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ホンドギツネの耳を描いてみよう！ | ホンドギツネの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ホンドタヌキの耳を描いてみよう！ | ホンドタヌキの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ホンドフクロウの顔のふちを描いてみよう！ | ホンドフクロウの【顔】〈かお〉のふちを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ボールニシキヘビのからだの曲がりを描いてみよう！ | ボールニシキヘビのからだの【曲】〈ま〉がりを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| マガモのくちばしを描いてみよう！ | マガモのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| マッコードナガクビガメの甲羅の模様を描いてみよう！ | マッコードナガクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| マンドリルの鼻の両側の溝を描いてみよう！ | マンドリルの【鼻】〈はな〉の【両側】〈りょうがわ〉の【溝】〈みぞ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ミゾゴイのくちばしを描いてみよう！ | ミゾゴイのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ミドリニシキヘビのからだの曲がりを描いてみよう！ | ミドリニシキヘビのからだの【曲】〈ま〉がりを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ミーアキャットの前足の爪を描いてみよう！ | ミーアキャットの【前足】〈まえあし〉の【爪】〈つめ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ミーアキャットの目のまわりの暗い模様を描いてみよう！ | ミーアキャットの【目】〈め〉のまわりの【暗】〈くら〉い【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ムササビの尾を描いてみよう！ | ムササビの【尾】〈お〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| メガネフクロウの顔のふちを描いてみよう！ | メガネフクロウの【顔】〈かお〉のふちを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| メジロのくちばしを描いてみよう！ | メジロのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| モンキヨコクビガメの甲羅の模様を描いてみよう！ | モンキヨコクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヤギ・ヒツジのヒツジの瞳孔を描いてみよう！ | ヤギ・ヒツジのヒツジの【瞳孔】〈どうこう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヤギ・ヒツジの瞳孔を描いてみよう！ | ヤギ・ヒツジの【瞳孔】〈どうこう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヤブイヌの足の水かきを描いてみよう！ | ヤブイヌの【足】〈あし〉の【水】〈みず〉かきを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ユリカモメのくちばしを描いてみよう！ | ユリカモメのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヨシガモのくちばしを描いてみよう！ | ヨシガモのくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ヨーロッパフラミンゴの曲がったくちばしを描いてみよう！ | ヨーロッパフラミンゴの【曲】〈ま〉がったくちばしを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| レッサースローロリスの耳を描いてみよう！ | レッサースローロリスの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| レッサーパンダの耳を描いてみよう！ | レッサーパンダの【耳】〈みみ〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ロバの背中の線を描いてみよう！ | ロバの【背中】〈せなか〉の【線】〈せん〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ワオキツネザルの尻尾の輪模様を描いてみよう！ | ワオキツネザルの【尻尾】〈しっぽ〉の【輪模様】〈わもよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ワオキツネザルの目のまわりの模様を描いてみよう！ | ワオキツネザルの【目】〈め〉のまわりの【模様】〈もよう〉を【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| ワシミミズクの顔のふちを描いてみよう！ | ワシミミズクの【顔】〈かお〉のふちを【描】〈か〉いてみよう！ |  | [ChallengeIntro.tsx:134](src/components/ChallengeIntro.tsx#L134) |
| 描いた顔の模様が、ゆらゆら！ | 【描】〈か〉いた【顔】〈かお〉の【模様】〈もよう〉が、ゆらゆら！ |  | [celebrations.ts:16](src/content/celebrations.ts#L16), [celebrations.ts:24](src/content/celebrations.ts#L24), [celebrations.ts:36](src/content/celebrations.ts#L36), [celebrations.ts:45](src/content/celebrations.ts#L45) |
| 描いた腕が、ブランコみたいに ゆらゆら！ | 【描】〈か〉いた【腕】〈うで〉が、ブランコみたいに ゆらゆら！ |  | [celebrations.ts:17](src/content/celebrations.ts#L17) |
| 描いた目の模様が、パチパチ！ | 【描】〈か〉いた【目】〈め〉の【模様】〈もよう〉が、パチパチ！ |  | [celebrations.ts:18](src/content/celebrations.ts#L18) |
| 描いた瞳孔が、キョロキョロ！ | 【描】〈か〉いた【瞳孔】〈どうこう〉が、キョロキョロ！ |  | [celebrations.ts:19](src/content/celebrations.ts#L19), [celebrations.ts:20](src/content/celebrations.ts#L20) |
| 描いた頭のふくらみが、ポヨン！ | 【描】〈か〉いた【頭】〈あたま〉のふくらみが、ポヨン！ |  | [celebrations.ts:21](src/content/celebrations.ts#L21) |
| 描いた尾が、くるりん！ | 【描】〈か〉いた【尾】〈お〉が、くるりん！ |  | [celebrations.ts:22](src/content/celebrations.ts#L22) |
| 描いたお尻が、フリフリ！ | 【描】〈か〉いたお【尻】〈しり〉が、フリフリ！ |  | [celebrations.ts:23](src/content/celebrations.ts#L23) |
| 描いたひづめが、トントン！ | 【描】〈か〉いたひづめが、トントン！ |  | [celebrations.ts:25](src/content/celebrations.ts#L25) |
| 描いた鼻が、水面で ぷかぷか！ | 【描】〈か〉いた【鼻】〈はな〉が、【水面】〈すいめん〉で ぷかぷか！ |  | [celebrations.ts:26](src/content/celebrations.ts#L26) |
| 描いたところが、ピクピク！ | 【描】〈か〉いたところが、ピクピク！ |  | [celebrations.ts:27](src/content/celebrations.ts#L27), [celebrations.ts:41](src/content/celebrations.ts#L41) |
| 描いた斑点が、キラキラ！ | 【描】〈か〉いた【斑点】〈はんてん〉が、キラキラ！ |  | [celebrations.ts:28](src/content/celebrations.ts#L28) |
| 描いた耳が、ピクピク！ | 【描】〈か〉いた【耳】〈みみ〉が、ピクピク！ |  | [celebrations.ts:29](src/content/celebrations.ts#L29) |
| 描いた目のまわりが、ゆらゆら！ | 【描】〈か〉いた【目】〈め〉のまわりが、ゆらゆら！ |  | [celebrations.ts:30](src/content/celebrations.ts#L30) |
| 描いた背中が、ゆっさゆっさ！ | 【描】〈か〉いた【背中】〈せなか〉が、ゆっさゆっさ！ |  | [celebrations.ts:31](src/content/celebrations.ts#L31), [celebrations.ts:46](src/content/celebrations.ts#L46) |
| 描いたまつ毛が、パチパチ！ | 【描】〈か〉いたまつ【毛】〈げ〉が、パチパチ！ | 【描】〈か〉いた【まつ毛】〈まつげ〉が、パチパチ！ | [celebrations.ts:34](src/content/celebrations.ts#L34), [celebrations.ts:35](src/content/celebrations.ts#L35) |
| 描いた胸の月が、ゆらゆら！ | 【描】〈か〉いた【胸】〈むね〉の【月】〈つき〉が、ゆらゆら！ |  | [celebrations.ts:37](src/content/celebrations.ts#L37) |
| 描いた尾が、ゆらゆら！ | 【描】〈か〉いた【尾】〈お〉が、ゆらゆら！ |  | [celebrations.ts:38](src/content/celebrations.ts#L38) |
| 描いた爪が、ホリホリ！ | 【描】〈か〉いた【爪】〈つめ〉が、ホリホリ！ |  | [celebrations.ts:39](src/content/celebrations.ts#L39) |
| 描いた鼻が、ゆらゆら！ | 【描】〈か〉いた【鼻】〈はな〉が、ゆらゆら！ |  | [celebrations.ts:40](src/content/celebrations.ts#L40) |
| 描いた角が、ピクピク！ | 【描】〈か〉いた【角】〈つの〉が、ピクピク！ |  | [celebrations.ts:42](src/content/celebrations.ts#L42) |
| 描いた皮膚が、つやつや！ | 【描】〈か〉いた【皮膚】〈ひふ〉が、つやつや！ |  | [celebrations.ts:43](src/content/celebrations.ts#L43) |
| 描いたところが、ゆらゆら！ | 【描】〈か〉いたところが、ゆらゆら！ |  | [celebrations.ts:44](src/content/celebrations.ts#L44) |
| 描いた尾の模様が、ゆらゆら！ | 【描】〈か〉いた【尾】〈お〉の【模様】〈もよう〉が、ゆらゆら！ |  | [celebrations.ts:47](src/content/celebrations.ts#L47) |
| 描いたところが、うごいた！ | 【描】〈か〉いたところが、うごいた！ |  | [celebrations.ts:52](src/content/celebrations.ts#L52) |
| 胸の模様 | 【胸】〈むね〉の【模様】〈もよう〉 |  | [groups.ts:170](src/content/groups.ts#L170), [kyoto-layouts.json:20](src/content/kyoto-layouts.json#L20) |
| 足の水かき | 【足】〈あし〉の【水】〈みず〉かき |  | [groups.ts:197](src/content/groups.ts#L197), [materialTasks.ts:248](src/content/materialTasks.ts#L248) |
| 鼻の左右にある、色の違うところを見てみよう。 | 【鼻】〈はな〉の【左右】〈さゆう〉にある、【色】〈いろ〉の【違】〈ちが〉うところを【見】〈み〉てみよう。 |  | [hints.ts:3](src/content/hints.ts#L3) |
| 色のついた部分に、溝はどう並んでいるかな？ | 【色】〈いろ〉のついた【部分】〈ぶぶん〉に、【溝】〈みぞ〉はどう【並】〈なら〉んでいるかな？ |  | [hints.ts:4](src/content/hints.ts#L4) |
| 枝をつかむ手から、肩まで目でたどってみよう。 | 【枝】〈えだ〉をつかむ【手】〈て〉から、【肩】〈かた〉まで【目】〈め〉でたどってみよう。 |  | [hints.ts:7](src/content/hints.ts#L7) |
| 腕の長さを、胴体の長さと見くらべてみよう。 | 【腕】〈うで〉の【長】〈なが〉さを、【胴体】〈どうたい〉の【長】〈なが〉さと【見】〈み〉くらべてみよう。 |  | [hints.ts:8](src/content/hints.ts#L8) |
| 目のふちと、そのまわりの毛を分けて見てみよう。 | 【目】〈め〉のふちと、そのまわりの【毛】〈け〉を【分】〈わ〉けて【見】〈み〉てみよう。 |  | [hints.ts:11](src/content/hints.ts#L11) |
| 目を囲む色の境目は、どこまで続くかな？ | 【目】〈め〉を【囲】〈かこ〉む【色】〈いろ〉の【境目】〈さかいめ〉は、どこまで【続】〈つづ〉くかな？ |  | [hints.ts:12](src/content/hints.ts#L12) |
| 目の真ん中を見てみよう。 | 【目】〈め〉の【真】〈ま〉ん【中】〈なか〉を【見】〈み〉てみよう。 | 【目】〈め〉の【真ん中】〈まんなか〉を【見】〈み〉てみよう。 | [hints.ts:14](src/content/hints.ts#L14) |
| 縦と横、どちらに長いかな？ | 【縦】〈たて〉と【横】〈よこ〉、どちらに【長】〈なが〉いかな？ |  | [hints.ts:14](src/content/hints.ts#L14), [evaluator.ts:97](src/evaluator.ts#L97) |
| ヒツジが顔を上げたら、目の黒い部分を見てみよう。 | ヒツジが【顔】〈かお〉を【上】〈あ〉げたら、【目】〈め〉の【黒】〈くろ〉い【部分】〈ぶぶん〉を【見】〈み〉てみよう。 | ヒツジが【顔】〈かお〉を【上】〈うえ〉げたら、【目】〈め〉の【黒】〈くろ〉い【部分】〈ぶぶん〉を【見】〈み〉てみよう。 | [hints.ts:16](src/content/hints.ts#L16) |
| 目の黒い部分の、上と横のふちをたどってみよう。 | 【目】〈め〉の【黒】〈くろ〉い【部分】〈ぶぶん〉の、【上】〈うえ〉と【横】〈よこ〉のふちをたどってみよう。 |  | [hints.ts:17](src/content/hints.ts#L17) |
| 耳ではなく、額のいちばん上を見てみよう。 | 【耳】〈みみ〉ではなく、【額】〈ひたい〉のいちばん【上】〈うえ〉を【見】〈み〉てみよう。 |  | [hints.ts:20](src/content/hints.ts#L20) |
| 頭の左右の高さと、真ん中の高さを見くらべよう。 | 【頭】〈あたま〉の【左右】〈さゆう〉の【高】〈たか〉さと、【真】〈ま〉ん【中】〈なか〉の【高】〈たか〉さを【見】〈み〉くらべよう。 | 【頭】〈あたま〉の【左右】〈さゆう〉の【高】〈たか〉さと、【真ん中】〈まんなか〉の【高】〈たか〉さを【見】〈み〉くらべよう。 | [hints.ts:21](src/content/hints.ts#L21) |
| お尻から伸びる尾を、先まで追ってみよう。 | お【尻】〈しり〉から【伸】〈の〉びる【尾】〈お〉を、【先】〈さき〉まで【追】〈お〉ってみよう。 |  | [hints.ts:24](src/content/hints.ts#L24) |
| 尾の先は、どちらに曲がったり巻いたりしているかな？ | 【尾】〈お〉の【先】〈さき〉は、どちらに【曲】〈ま〉がったり【巻】〈ま〉いたりしているかな？ |  | [hints.ts:25](src/content/hints.ts#L25) |
| 後ろを向いたとき、毛が少ないところを探してみよう。 | 【後】〈うし〉ろを【向】〈む〉いたとき、【毛】〈け〉が【少】〈すく〉ないところを【探】〈さが〉してみよう。 |  | [hints.ts:28](src/content/hints.ts#L28) |
| 毛があるところとの境目は、どんな形かな？ | 【毛】〈け〉があるところとの【境目】〈さかいめ〉は、どんな【形】〈かたち〉かな？ |  | [hints.ts:29](src/content/hints.ts#L29) |
| 鼻先から目の近くまで、毛の色をたどってみよう。 | 【鼻先】〈はなさき〉から【目】〈め〉の【近】〈ちか〉くまで、【毛】〈け〉の【色】〈いろ〉をたどってみよう。 |  | [hints.ts:32](src/content/hints.ts#L32) |
| 暗い毛の帯は、顔のどちらへ伸びているかな？ | 【暗】〈くら〉い【毛】〈け〉の【帯】〈おび〉は、【顔】〈かお〉のどちらへ【伸】〈の〉びているかな？ |  | [hints.ts:33](src/content/hints.ts#L33) |
| 地面にふれている、足のいちばん下を見てみよう。 | 【地面】〈じめん〉にふれている、【足】〈あし〉のいちばん【下】〈した〉を【見】〈み〉てみよう。 |  | [hints.ts:36](src/content/hints.ts#L36) |
| ひづめの底と側面を、ひと続きにたどってみよう。 | ひづめの【底】〈そこ〉と【側面】〈そくめん〉を、ひと【続】〈つづ〉きにたどってみよう。 |  | [hints.ts:37](src/content/hints.ts#L37) |
| 食べる瞬間に、口から出てくる部分を見てみよう。 | 【食】〈た〉べる【瞬間】〈しゅんかん〉に、【口】〈くち〉から【出】〈で〉てくる【部分】〈ぶぶん〉を【見】〈み〉てみよう。 |  | [hints.ts:40](src/content/hints.ts#L40) |
| 口から先端まで、舌がどう曲がるか追ってみよう。 | 【口】〈くち〉から【先端】〈せんたん〉まで、【舌】〈した〉がどう【曲】〈ま〉がるか【追】〈お〉ってみよう。 |  | [hints.ts:41](src/content/hints.ts#L41) |
| キリンが足を止めたら、足先の真ん中を見てみよう。 | キリンが【足】〈あし〉を【止】〈と〉めたら、【足先】〈あしさき〉の【真】〈ま〉ん【中】〈なか〉を【見】〈み〉てみよう。 | キリンが【足】〈あし〉を【止】〈と〉めたら、【足先】〈あしさき〉の【真ん中】〈まんなか〉を【見】〈み〉てみよう。 | [hints.ts:44](src/content/hints.ts#L44) |
| 足先のふちは、真ん中でどう分かれているかな？ | 【足先】〈あしさき〉のふちは、【真】〈ま〉ん【中】〈なか〉でどう【分】〈わ〉かれているかな？ | 【足先】〈あしさき〉のふちは、【真ん中】〈まんなか〉でどう【分】〈わ〉かれているかな？ | [hints.ts:45](src/content/hints.ts#L45) |
| 顔が水面から出たら、鼻先の上を見てみよう。 | 【顔】〈かお〉が【水面】〈すいめん〉から【出】〈で〉たら、【鼻先】〈はなさき〉の【上】〈うえ〉を【見】〈み〉てみよう。 |  | [hints.ts:48](src/content/hints.ts#L48) |
| 息をするとき、鼻の穴はどこにいくつ見えるかな？ | 【息】〈いき〉をするとき、【鼻】〈はな〉の【穴】〈あな〉はどこにいくつ【見】〈み〉えるかな？ |  | [hints.ts:49](src/content/hints.ts#L49) |
| 水から出ているとき、背中のいちばん高いところを探そう。 | 【水】〈みず〉から【出】〈で〉ているとき、【背中】〈せなか〉のいちばん【高】〈たか〉いところを【探】〈さが〉そう。 |  | [hints.ts:52](src/content/hints.ts#L52) |
| 背中からお尻まで、丸みがどう変わるかな？ | 【背中】〈せなか〉からお【尻】〈しり〉まで、【丸】〈まる〉みがどう【変】〈か〉わるかな？ |  | [hints.ts:53](src/content/hints.ts#L53) |
| 体の下の、地面にふれている足先を見てみよう。 | 【体】〈からだ〉の【下】〈した〉の、【地面】〈じめん〉にふれている【足先】〈あしさき〉を【見】〈み〉てみよう。 |  | [hints.ts:56](src/content/hints.ts#L56) |
| 足先の毛のふちと、指の境目を探してみよう。 | 【足先】〈あしさき〉の【毛】〈け〉のふちと、【指】〈ゆび〉の【境目】〈さかいめ〉を【探】〈さが〉してみよう。 |  | [hints.ts:57](src/content/hints.ts#L57) |
| お尻から尾の先まで、毛の広がりを見てみよう。 | お【尻】〈しり〉から【尾】〈お〉の【先】〈さき〉まで、【毛】〈け〉の【広】〈ひろ〉がりを【見】〈み〉てみよう。 |  | [hints.ts:60](src/content/hints.ts#L60) |
| 尾は、付け根と先で太さがどう違うかな？ | 【尾】〈お〉は、【付】〈つ〉け【根】〈ね〉と【先】〈さき〉で【太】〈ふと〉さがどう【違】〈ちが〉うかな？ | 【尾】〈お〉は、【付け根】〈つけね〉と【先】〈さき〉で【太】〈ふと〉さがどう【違】〈ちが〉うかな？ | [hints.ts:61](src/content/hints.ts#L61) |
| 顔の上から頭のてっぺんへ、輪郭を追ってみよう。 | 【顔】〈かお〉の【上】〈うえ〉から【頭】〈あたま〉のてっぺんへ、【輪郭】〈りんかく〉を【追】〈お〉ってみよう。 |  | [hints.ts:64](src/content/hints.ts#L64) |
| 左右からてっぺんに向かう形を、見くらべてみよう。 | 【左右】〈さゆう〉からてっぺんに【向】〈む〉かう【形】〈かたち〉を、【見】〈み〉くらべてみよう。 |  | [hints.ts:65](src/content/hints.ts#L65) |
| 首の後ろから背中へ、毛の色を見てみよう。 | 【首】〈くび〉の【後】〈うし〉ろから【背中】〈せなか〉へ、【毛】〈け〉の【色】〈いろ〉を【見】〈み〉てみよう。 |  | [hints.ts:68](src/content/hints.ts#L68) |
| 背中と肩の暗い毛は、どちらへ続いているかな？ | 【背中】〈せなか〉と【肩】〈かた〉の【暗】〈くら〉い【毛】〈け〉は、どちらへ【続】〈つづ〉いているかな？ |  | [hints.ts:69](src/content/hints.ts#L69) |
| 立ち止まったら、目のすぐまわりを見てみよう。 | 【立】〈た〉ち【止】〈ど〉まったら、【目】〈め〉のすぐまわりを【見】〈み〉てみよう。 | 【立ち止】〈たちど〉まったら、【目】〈め〉のすぐまわりを【見】〈み〉てみよう。 | [hints.ts:72](src/content/hints.ts#L72) |
| 小さな目と、そのまわりの暗い毛の形は同じかな？ | 【小】〈ちい〉さな【目】〈め〉と、そのまわりの【暗】〈くら〉い【毛】〈け〉の【形】〈かたち〉は【同】〈おな〉じかな？ |  | [hints.ts:73](src/content/hints.ts#L73) |
| 今の季節の、背中の毛の色を見てみよう。 | 【今】〈いま〉の【季節】〈きせつ〉の、【背中】〈せなか〉の【毛】〈け〉の【色】〈いろ〉を【見】〈み〉てみよう。 |  | [hints.ts:76](src/content/hints.ts#L76) |
| 明るい模様が見えたら、その位置と間隔を見くらべよう。見えなくても大丈夫。 | 【明】〈あか〉るい【模様】〈もよう〉が【見】〈み〉えたら、その【位置】〈いち〉と【間隔】〈かんかく〉を【見】〈み〉くらべよう。【見】〈み〉えなくても【大丈夫】〈だいじょうぶ〉。 |  | [hints.ts:77](src/content/hints.ts#L77) |
| 耳 | 【耳】〈みみ〉 |  | [kyoto-layouts.json:2](src/content/kyoto-layouts.json#L2), [kyoto-layouts.json:3](src/content/kyoto-layouts.json#L3), [kyoto-layouts.json:4](src/content/kyoto-layouts.json#L4), [kyoto-layouts.json:5](src/content/kyoto-layouts.json#L5), [kyoto-layouts.json:8](src/content/kyoto-layouts.json#L8) |
| 背中の針 | 【背中】〈せなか〉の【針】〈はり〉 |  | [kyoto-layouts.json:7](src/content/kyoto-layouts.json#L7) |
| 前足 | 【前足】〈まえあし〉 |  | [kyoto-layouts.json:9](src/content/kyoto-layouts.json#L9) |
| 翼 | 【翼】〈つばさ〉 |  | [kyoto-layouts.json:10](src/content/kyoto-layouts.json#L10) |
| 尾羽 | 【尾羽】〈おばね〉 | 【尾羽】〈おは〉 | [kyoto-layouts.json:12](src/content/kyoto-layouts.json#L12) |
| 顔のふち | 【顔】〈かお〉のふち |  | [kyoto-layouts.json:14](src/content/kyoto-layouts.json#L14) |
| 首の輪郭 | 【首】〈くび〉の【輪郭】〈りんかく〉 |  | [kyoto-layouts.json:17](src/content/kyoto-layouts.json#L17) |
| 曲がったくちばし | 【曲】〈ま〉がったくちばし |  | [kyoto-layouts.json:19](src/content/kyoto-layouts.json#L19) |
| 甲羅の模様 | 【甲羅】〈こうら〉の【模様】〈もよう〉 |  | [kyoto-layouts.json:21](src/content/kyoto-layouts.json#L21), [kyoto-layouts.json:22](src/content/kyoto-layouts.json#L22) |
| からだの曲がり | からだの【曲】〈ま〉がり |  | [kyoto-layouts.json:23](src/content/kyoto-layouts.json#L23) |
| 尾 | 【尾】〈お〉 |  | [kyoto-layouts.json:6](src/content/kyoto-layouts.json#L6), [kyoto-layouts.json:24](src/content/kyoto-layouts.json#L24), [kyoto-layouts.json:26](src/content/kyoto-layouts.json#L26) |
| 口先 | 【口先】〈くちさき〉 |  | [kyoto-layouts.json:25](src/content/kyoto-layouts.json#L25) |
| 後ろ足の指 | 【後】〈うし〉ろ【足】〈あし〉の【指】〈ゆび〉 | 【後ろ足】〈うしろあし〉の【指】〈ゆび〉 | [kyoto-layouts.json:27](src/content/kyoto-layouts.json#L27) |
| 巻いた尾 | 【巻】〈ま〉いた【尾】〈お〉 |  | [kyoto-layouts.json:28](src/content/kyoto-layouts.json#L28) |
| 尾びれ | 【尾】〈お〉びれ |  | [kyoto-layouts.json:29](src/content/kyoto-layouts.json#L29) |
| 先はとがっている？ まるい？ | 【先】〈さき〉はとがっている？ まるい？ |  | [kyotoDrafts.ts:8](src/content/kyotoDrafts.ts#L8) |
| 頭のどこから出ている？ | 【頭】〈あたま〉のどこから【出】〈で〉ている？ |  | [kyotoDrafts.ts:8](src/content/kyotoDrafts.ts#L8) |
| からだから翼が伸びるところを探そう。 | からだから【翼】〈つばさ〉が【伸】〈の〉びるところを【探】〈さが〉そう。 |  | [kyotoDrafts.ts:10](src/content/kyotoDrafts.ts#L10) |
| 翼を広げたとき、ふちにどんな曲がりがある？ | 【翼】〈つばさ〉を【広】〈ひろ〉げたとき、ふちにどんな【曲】〈ま〉がりがある？ |  | [kyotoDrafts.ts:11](src/content/kyotoDrafts.ts#L11) |
| つけ根から先へ、どんな向きに伸びる？ | つけ【根】〈ね〉から【先】〈さき〉へ、どんな【向】〈む〉きに【伸】〈の〉びる？ | 【つけ根】〈つけね〉から【先】〈さき〉へ、どんな【向】〈む〉きに【伸】〈の〉びる？ | [kyotoDrafts.ts:13](src/content/kyotoDrafts.ts#L13) |
| 尾のつけ根を探そう。 | 【尾】〈お〉のつけ【根】〈ね〉を【探】〈さが〉そう。 | 【尾】〈お〉の【つけ根】〈つけね〉を【探】〈さが〉そう。 | [kyotoDrafts.ts:13](src/content/kyotoDrafts.ts#L13) |
| 背中を横から見てみよう。 | 【背中】〈せなか〉を【横】〈よこ〉から【見】〈み〉てみよう。 |  | [kyotoDrafts.ts:14](src/content/kyotoDrafts.ts#L14) |
| 針の先はどちらを向いている？ | 【針】〈はり〉の【先】〈さき〉はどちらを【向】〈む〉いている？ |  | [kyotoDrafts.ts:14](src/content/kyotoDrafts.ts#L14) |
| 枝からからだまで、前足を目でたどってみよう。 | 【枝】〈えだ〉からからだまで、【前足】〈まえあし〉を【目】〈め〉でたどってみよう。 |  | [kyotoDrafts.ts:16](src/content/kyotoDrafts.ts#L16) |
| 指先は枝をどうつかんでいる？ | 【指先】〈ゆびさき〉は【枝】〈えだ〉をどうつかんでいる？ |  | [kyotoDrafts.ts:17](src/content/kyotoDrafts.ts#L17) |
| 顔を横から見て、くちばしのつけ根を探そう。 | 【顔】〈かお〉を【横】〈よこ〉から【見】〈み〉て、くちばしのつけ【根】〈ね〉を【探】〈さが〉そう。 | 【顔】〈かお〉を【横】〈よこ〉から【見】〈み〉て、くちばしの【つけ根】〈つけね〉を【探】〈さが〉そう。 | [kyotoDrafts.ts:20](src/content/kyotoDrafts.ts#L20) |
| 先の形をよく見よう。まっすぐかな、曲がっているかな？ | 【先】〈さき〉の【形】〈かたち〉をよく【見】〈み〉よう。まっすぐかな、【曲】〈ま〉がっているかな？ |  | [kyotoDrafts.ts:21](src/content/kyotoDrafts.ts#L21) |
| どこで向きが変わっている？ | どこで【向】〈む〉きが【変】〈か〉わっている？ |  | [kyotoDrafts.ts:23](src/content/kyotoDrafts.ts#L23) |
| 顔を横から見てみよう。 | 【顔】〈かお〉を【横】〈よこ〉から【見】〈み〉てみよう。 |  | [kyotoDrafts.ts:23](src/content/kyotoDrafts.ts#L23) |
| 背中から尾羽にかけて見てみよう。 | 【背中】〈せなか〉から【尾羽】〈おばね〉にかけて【見】〈み〉てみよう。 | 【背中】〈せなか〉から【尾羽】〈おは〉にかけて【見】〈み〉てみよう。 | [kyotoDrafts.ts:25](src/content/kyotoDrafts.ts#L25) |
| 尾羽の先は、細い？ 広がっている？ | 【尾羽】〈おばね〉の【先】〈さき〉は、【細】〈ほそ〉い？ 【広】〈ひろ〉がっている？ | 【尾羽】〈おは〉の【先】〈さき〉は、【細】〈ほそ〉い？ 【広】〈ひろ〉がっている？ | [kyotoDrafts.ts:26](src/content/kyotoDrafts.ts#L26) |
| 左右の目を見つけよう。 | 【左右】〈さゆう〉の【目】〈め〉を【見】〈み〉つけよう。 |  | [kyotoDrafts.ts:28](src/content/kyotoDrafts.ts#L28) |
| 目を囲む色の境目はどこにつながる？ | 【目】〈め〉を【囲】〈かこ〉む【色】〈いろ〉の【境目】〈さかいめ〉はどこにつながる？ |  | [kyotoDrafts.ts:28](src/content/kyotoDrafts.ts#L28) |
| 頭とからだの間を見てみよう。 | 【頭】〈あたま〉とからだの【間】〈あいだ〉を【見】〈み〉てみよう。 | 【頭】〈あたま〉とからだの【間】〈ま〉を【見】〈み〉てみよう。 | [kyotoDrafts.ts:30](src/content/kyotoDrafts.ts#L30) |
| 首の太さは、頭の近くとからだの近くで変わる？ | 【首】〈くび〉の【太】〈ふと〉さは、【頭】〈あたま〉の【近】〈ちか〉くとからだの【近】〈ちか〉くで【変】〈か〉わる？ |  | [kyotoDrafts.ts:31](src/content/kyotoDrafts.ts#L31) |
| 白い羽と暗い羽の境目を探そう。 | 【白】〈しろ〉い【羽】〈はね〉と【暗】〈くら〉い【羽】〈はね〉の【境目】〈さかいめ〉を【探】〈さが〉そう。 |  | [kyotoDrafts.ts:34](src/content/kyotoDrafts.ts#L34) |
| 胸の模様はどちらに向かって曲がる？ | 【胸】〈むね〉の【模様】〈もよう〉はどちらに【向】〈む〉かって【曲】〈ま〉がる？ |  | [kyotoDrafts.ts:35](src/content/kyotoDrafts.ts#L35) |
| 背中の甲羅を見てみよう。 | 【背中】〈せなか〉の【甲羅】〈こうら〉を【見】〈み〉てみよう。 |  | [kyotoDrafts.ts:38](src/content/kyotoDrafts.ts#L38) |
| 甲羅の線は背中の真ん中と端でどう違う？ | 【甲羅】〈こうら〉の【線】〈せん〉は【背中】〈せなか〉の【真】〈ま〉ん【中】〈なか〉と【端】〈はじ〉でどう【違】〈ちが〉う？ | 【甲羅】〈こうら〉の【線】〈せん〉は【背中】〈せなか〉の【真ん中】〈まんなか〉と【端】〈はじ〉でどう【違】〈ちが〉う？ | [kyotoDrafts.ts:39](src/content/kyotoDrafts.ts#L39) |
| 頭から先の長いからだを目でたどろう。 | 【頭】〈あたま〉から【先】〈さき〉の【長】〈なが〉いからだを【目】〈め〉でたどろう。 |  | [kyotoDrafts.ts:42](src/content/kyotoDrafts.ts#L42) |
| 曲がりが大きいところを探してみよう。 | 【曲】〈ま〉がりが【大】〈おお〉きいところを【探】〈さが〉してみよう。 |  | [kyotoDrafts.ts:43](src/content/kyotoDrafts.ts#L43) |
| 目から口先までの輪郭を横から見よう。 | 【目】〈め〉から【口先】〈くちさき〉までの【輪郭】〈りんかく〉を【横】〈よこ〉から【見】〈み〉よう。 |  | [kyotoDrafts.ts:46](src/content/kyotoDrafts.ts#L46) |
| 口先へ近づくと、幅はどう変わる？ | 【口先】〈くちさき〉へ【近】〈ちか〉づくと、【幅】〈はば〉はどう【変】〈か〉わる？ |  | [kyotoDrafts.ts:47](src/content/kyotoDrafts.ts#L47) |
| 後ろ足の先を見つけよう。 | 【後】〈うし〉ろ【足】〈あし〉の【先】〈さき〉を【見】〈み〉つけよう。 | 【後ろ足】〈うしろあし〉の【先】〈さき〉を【見】〈み〉つけよう。 | [kyotoDrafts.ts:49](src/content/kyotoDrafts.ts#L49) |
| 指はどちらに広がっている？ | 【指】〈ゆび〉はどちらに【広】〈ひろ〉がっている？ |  | [kyotoDrafts.ts:49](src/content/kyotoDrafts.ts#L49) |
| 尾のつけ根から先まで見てみよう。 | 【尾】〈お〉のつけ【根】〈ね〉から【先】〈さき〉まで【見】〈み〉てみよう。 | 【尾】〈お〉の【つけ根】〈つけね〉から【先】〈さき〉まで【見】〈み〉てみよう。 | [kyotoDrafts.ts:51](src/content/kyotoDrafts.ts#L51) |
| 曲がりが小さくなるのはどのあたり？ | 【曲】〈ま〉がりが【小】〈ちい〉さくなるのはどのあたり？ |  | [kyotoDrafts.ts:52](src/content/kyotoDrafts.ts#L52) |
| からだの後ろで左右に動くところを探そう。 | からだの【後】〈うし〉ろで【左右】〈さゆう〉に【動】〈うご〉くところを【探】〈さが〉そう。 |  | [kyotoDrafts.ts:55](src/content/kyotoDrafts.ts#L55) |
| 尾びれの外側と真ん中では、先の形がどう違う？ | 【尾】〈お〉びれの【外側】〈そとがわ〉と【真】〈ま〉ん【中】〈なか〉では、【先】〈さき〉の【形】〈かたち〉がどう【違】〈ちが〉う？ | 【尾】〈お〉びれの【外側】〈そとがわ〉と【真ん中】〈まんなか〉では、【先】〈さき〉の【形】〈かたち〉がどう【違】〈ちが〉う？ | [kyotoDrafts.ts:56](src/content/kyotoDrafts.ts#L56) |
| 仮イラストです。実物で見えた形や模様も確かめよう。 | 【仮】〈かり〉イラストです。【実物】〈じつぶつ〉で【見】〈み〉えた【形】〈かたち〉や【模様】〈もよう〉も【確】〈たし〉かめよう。 |  | [kyotoDrafts.ts:89](src/content/kyotoDrafts.ts#L89) |
| まつ毛 | まつ【毛】〈げ〉 | 【まつ毛】〈まつげ〉 | [materialTasks.ts:27](src/content/materialTasks.ts#L27), [materialTasks.ts:49](src/content/materialTasks.ts#L49) |
| 目の上のまつ毛は、どんな向きに伸びる？ | 【目】〈め〉の【上】〈うえ〉のまつ【毛】〈げ〉は、どんな【向】〈む〉きに【伸】〈の〉びる？ | 【目】〈め〉の【上】〈うえ〉の【まつ毛】〈まつげ〉は、どんな【向】〈む〉きに【伸】〈の〉びる？ | [materialTasks.ts:29](src/content/materialTasks.ts#L29) |
| 角や耳ではなく、目のすぐ上を探そう。 | 【角】〈つの〉や【耳】〈みみ〉ではなく、【目】〈め〉のすぐ【上】〈うえ〉を【探】〈さが〉そう。 |  | [materialTasks.ts:31](src/content/materialTasks.ts#L31) |
| まぶたから伸びる細い毛の長さを、顔の毛と見くらべよう。 | まぶたから【伸】〈の〉びる【細】〈ほそ〉い【毛】〈け〉の【長】〈なが〉さを、【顔】〈かお〉の【毛】〈け〉と【見】〈み〉くらべよう。 |  | [materialTasks.ts:32](src/content/materialTasks.ts#L32) |
| シマウマのまつ毛と、似ているところはあるかな？ | シマウマのまつ【毛】〈げ〉と、【似】〈に〉ているところはあるかな？ | シマウマの【まつ毛】〈まつげ〉と、【似】〈に〉ているところはあるかな？ | [materialTasks.ts:34](src/content/materialTasks.ts#L34) |
| 目をふちどるまつ毛 | 【目】〈め〉をふちどるまつ【毛】〈げ〉 | 【目】〈め〉をふちどる【まつ毛】〈まつげ〉 | [materialTasks.ts:38](src/content/materialTasks.ts#L38) |
| キリンのまぶたにも、長いまつ毛が並んでいます。 | キリンのまぶたにも、【長】〈なが〉いまつ【毛】〈げ〉が【並】〈なら〉んでいます。 | キリンのまぶたにも、【長】〈なが〉い【まつ毛】〈まつげ〉が【並】〈なら〉んでいます。 | [materialTasks.ts:39](src/content/materialTasks.ts#L39) |
| 葉を食べる顔を見ながら、目のまわりの細い毛も観察しよう。 | 【葉】〈は〉を【食】〈た〉べる【顔】〈かお〉を【見】〈み〉ながら、【目】〈め〉のまわりの【細】〈ほそ〉い【毛】〈け〉も【観察】〈かんさつ〉しよう。 |  | [materialTasks.ts:40](src/content/materialTasks.ts#L40) |
| 目のふちから、まつ毛はどちらへ伸びている？ | 【目】〈め〉のふちから、まつ【毛】〈げ〉はどちらへ【伸】〈の〉びている？ | 【目】〈め〉のふちから、【まつ毛】〈まつげ〉はどちらへ【伸】〈の〉びている？ | [materialTasks.ts:51](src/content/materialTasks.ts#L51) |
| しま模様ではなく、目のすぐふちを見てみよう。 | しま【模様】〈もよう〉ではなく、【目】〈め〉のすぐふちを【見】〈み〉てみよう。 |  | [materialTasks.ts:53](src/content/materialTasks.ts#L53) |
| まぶたの上の細い毛を、先までたどろう。 | まぶたの【上】〈うえ〉の【細】〈ほそ〉い【毛】〈け〉を、【先】〈さき〉までたどろう。 |  | [materialTasks.ts:54](src/content/materialTasks.ts#L54) |
| キリンのまつ毛とも見くらべてみよう。 | キリンのまつ【毛】〈げ〉とも【見】〈み〉くらべてみよう。 | キリンの【まつ毛】〈まつげ〉とも【見】〈み〉くらべてみよう。 | [materialTasks.ts:56](src/content/materialTasks.ts#L56) |
| 目のふちのまつ毛 | 【目】〈め〉のふちのまつ【毛】〈げ〉 | 【目】〈め〉のふちの【まつ毛】〈まつげ〉 | [materialTasks.ts:60](src/content/materialTasks.ts#L60) |
| シマウマのまぶたには、長いまつ毛が並んでいます。 | シマウマのまぶたには、【長】〈なが〉いまつ【毛】〈げ〉が【並】〈なら〉んでいます。 | シマウマのまぶたには、【長】〈なが〉い【まつ毛】〈まつげ〉が【並】〈なら〉んでいます。 | [materialTasks.ts:61](src/content/materialTasks.ts#L61) |
| 目のまわりの毛と、顔のしま模様を分けて見てみよう。 | 【目】〈め〉のまわりの【毛】〈け〉と、【顔】〈かお〉のしま【模様】〈もよう〉を【分】〈わ〉けて【見】〈み〉てみよう。 |  | [materialTasks.ts:62](src/content/materialTasks.ts#L62) |
| 顔を囲む白い毛 | 【顔】〈かお〉を【囲】〈かこ〉む【白】〈しろ〉い【毛】〈け〉 |  | [materialTasks.ts:69](src/content/materialTasks.ts#L69) |
| 顔のまわりの明るい毛は、どんな形につながる？ | 【顔】〈かお〉のまわりの【明】〈あか〉るい【毛】〈け〉は、どんな【形】〈かたち〉につながる？ |  | [materialTasks.ts:71](src/content/materialTasks.ts#L71) |
| 目や口の外側にある、毛の色の境目を探そう。 | 【目】〈め〉や【口】〈くち〉の【外側】〈そとがわ〉にある、【毛】〈け〉の【色】〈いろ〉の【境目】〈さかいめ〉を【探】〈さが〉そう。 |  | [materialTasks.ts:73](src/content/materialTasks.ts#L73) |
| 手足の先にも、似た色の毛があるかな？ | 【手足】〈てあし〉の【先】〈さき〉にも、【似】〈に〉た【色】〈いろ〉の【毛】〈け〉があるかな？ |  | [materialTasks.ts:76](src/content/materialTasks.ts#L76) |
| 顔を囲む明るい毛 | 【顔】〈かお〉を【囲】〈かこ〉む【明】〈あか〉るい【毛】〈け〉 |  | [materialTasks.ts:81](src/content/materialTasks.ts#L81) |
| シロテテナガザルは、顔のまわりに明るい色の毛が見られます。 | シロテテナガザルは、【顔】〈かお〉のまわりに【明】〈あか〉るい【色】〈いろ〉の【毛】〈け〉が【見】〈み〉られます。 |  | [materialTasks.ts:82](src/content/materialTasks.ts#L82) |
| 長い腕で枝から枝へ移動します。顔だけでなく、手足の色も観察しよう。 | 【長】〈なが〉い【腕】〈うで〉で【枝】〈えだ〉から【枝】〈えだ〉へ【移動】〈いどう〉します。【顔】〈かお〉だけでなく、【手足】〈てあし〉の【色】〈いろ〉も【観察】〈かんさつ〉しよう。 |  | [materialTasks.ts:84](src/content/materialTasks.ts#L84) |
| 胸の白い模様 | 【胸】〈むね〉の【白】〈しろ〉い【模様】〈もよう〉 |  | [materialTasks.ts:92](src/content/materialTasks.ts#L92) |
| 胸の明るい模様は、どんな形？ | 【胸】〈むね〉の【明】〈あか〉るい【模様】〈もよう〉は、どんな【形】〈かたち〉？ |  | [materialTasks.ts:93](src/content/materialTasks.ts#L93) |
| 顔ではなく、首の下の胸を見てみよう。 | 【顔】〈かお〉ではなく、【首】〈くび〉の【下】〈した〉の【胸】〈むね〉を【見】〈み〉てみよう。 |  | [materialTasks.ts:95](src/content/materialTasks.ts#L95) |
| 明るい毛の左右の端と、真ん中の高さを見くらべよう。 | 【明】〈あか〉るい【毛】〈け〉の【左右】〈さゆう〉の【端】〈はじ〉と、【真】〈ま〉ん【中】〈なか〉の【高】〈たか〉さを【見】〈み〉くらべよう。 | 【明】〈あか〉るい【毛】〈け〉の【左右】〈さゆう〉の【端】〈はじ〉と、【真ん中】〈まんなか〉の【高】〈たか〉さを【見】〈み〉くらべよう。 | [materialTasks.ts:96](src/content/materialTasks.ts#L96) |
| 体の向きが変わると、模様はどう見える？ | 【体】〈からだ〉の【向】〈む〉きが【変】〈か〉わると、【模様】〈もよう〉はどう【見】〈み〉える？ |  | [materialTasks.ts:98](src/content/materialTasks.ts#L98) |
| 胸の月の輪模様 | 【胸】〈むね〉の【月】〈つき〉の【輪】〈わ〉【模様】〈もよう〉 | 【胸】〈むね〉の【月の輪】〈つきのわ〉【模様】〈もよう〉 | [materialTasks.ts:102](src/content/materialTasks.ts#L102) |
| ツキノワグマの胸には、白っぽい毛の模様が見られます。形や大きさには個体差があります。 | ツキノワグマの【胸】〈むね〉には、【白】〈しろ〉っぽい【毛】〈け〉の【模様】〈もよう〉が【見】〈み〉られます。【形】〈かたち〉や【大】〈おお〉きさには【個体差】〈こたいさ〉があります。 |  | [materialTasks.ts:103](src/content/materialTasks.ts#L103) |
| 木の実や果実、昆虫など、いろいろなものを食べます。 | 【木】〈こ〉の【実】〈み〉や【果実】〈かじつ〉、【昆虫】〈こんちゅう〉など、いろいろなものを【食】〈た〉べます。 | 【木の実】〈このみ〉や【果実】〈かじつ〉、【昆虫】〈こんちゅう〉など、いろいろなものを【食】〈た〉べます。 | [materialTasks.ts:104](src/content/materialTasks.ts#L104) |
| 短い尻尾 | 【短】〈みじか〉い【尻尾】〈しっぽ〉 |  | [materialTasks.ts:112](src/content/materialTasks.ts#L112), [materialTasks.ts:124](src/content/materialTasks.ts#L124) |
| 尻尾の付け根から先まで、どんな形？ | 【尻尾】〈しっぽ〉の【付】〈つ〉け【根】〈ね〉から【先】〈さき〉まで、どんな【形】〈かたち〉？ | 【尻尾】〈しっぽ〉の【付け根】〈つけね〉から【先】〈さき〉まで、どんな【形】〈かたち〉？ | [materialTasks.ts:114](src/content/materialTasks.ts#L114) |
| お尻の後ろにある、小さな尻尾を探そう。 | お【尻】〈しり〉の【後】〈うし〉ろにある、【小】〈ちい〉さな【尻尾】〈しっぽ〉を【探】〈さが〉そう。 |  | [materialTasks.ts:116](src/content/materialTasks.ts#L116) |
| 尾の先の広がりと、動く向きを見てみよう。 | 【尾】〈お〉の【先】〈さき〉の【広】〈ひろ〉がりと、【動】〈うご〉く【向】〈む〉きを【見】〈み〉てみよう。 |  | [materialTasks.ts:117](src/content/materialTasks.ts#L117) |
| お尻の近くで尻尾を動かすとき、何をしている？ | お【尻】〈しり〉の【近】〈ちか〉くで【尻尾】〈しっぽ〉を【動】〈うご〉かすとき、【何】〈なに〉をしている？ |  | [materialTasks.ts:119](src/content/materialTasks.ts#L119) |
| 大きな体に比べて、尻尾は短く、先には毛が見られます。 | 【大】〈おお〉きな【体】〈からだ〉に【比】〈くら〉べて、【尻尾】〈しっぽ〉は【短】〈みじか〉く、【先】〈さき〉には【毛】〈け〉が【見】〈み〉られます。 |  | [materialTasks.ts:125](src/content/materialTasks.ts#L125) |
| 水中や水辺で休むことが多い動物です。見えたときに尾の動きも確かめよう。 | 【水中】〈すいちゅう〉や【水辺】〈みずべ〉で【休】〈やす〉むことが【多】〈おお〉い【動物】〈どうぶつ〉です。【見】〈み〉えたときに【尾】〈お〉の【動】〈うご〉きも【確】〈たし〉かめよう。 | 【水中】〈すいちゅう〉や【水辺】〈みずべ〉で【休】〈やす〉むことが【多】〈おお〉い【動物】〈どうぶつ〉です。【見】〈み〉えたときに【尾】〈お〉の【動き】〈うごき〉も【確】〈たし〉かめよう。 | [materialTasks.ts:127](src/content/materialTasks.ts#L127) |
| 前足の爪 | 【前足】〈まえあし〉の【爪】〈つめ〉 |  | [materialTasks.ts:135](src/content/materialTasks.ts#L135) |
| 前足の先の爪は、どちらへ伸びる？ | 【前足】〈まえあし〉の【先】〈さき〉の【爪】〈つめ〉は、どちらへ【伸】〈の〉びる？ |  | [materialTasks.ts:137](src/content/materialTasks.ts#L137) |
| 立ったときに胸の前にある、前足を探そう。 | 【立】〈た〉ったときに【胸】〈むね〉の【前】〈まえ〉にある、【前足】〈まえあし〉を【探】〈さが〉そう。 |  | [materialTasks.ts:139](src/content/materialTasks.ts#L139) |
| 毛の先から出ている爪の長さと曲がり方を見よう。 | 【毛】〈け〉の【先】〈さき〉から【出】〈で〉ている【爪】〈つめ〉の【長】〈なが〉さと【曲】〈ま〉がり【方】〈かた〉を【見】〈み〉よう。 | 【毛】〈け〉の【先】〈さき〉から【出】〈で〉ている【爪】〈つめ〉の【長】〈なが〉さと【曲がり方】〈まがりかた〉を【見】〈み〉よう。 | [materialTasks.ts:140](src/content/materialTasks.ts#L140) |
| 穴を掘るとき、前足はどのように動く？ | 【穴】〈あな〉を【掘】〈ほ〉るとき、【前足】〈まえあし〉はどのように【動】〈うご〉く？ |  | [materialTasks.ts:142](src/content/materialTasks.ts#L142) |
| 前足の長い爪 | 【前足】〈まえあし〉の【長】〈なが〉い【爪】〈つめ〉 |  | [materialTasks.ts:150](src/content/materialTasks.ts#L150) |
| 前足の先には、細く伸びた爪があります。 | 【前足】〈まえあし〉の【先】〈さき〉には、【細】〈ほそ〉く【伸】〈の〉びた【爪】〈つめ〉があります。 |  | [materialTasks.ts:151](src/content/materialTasks.ts#L151) |
| ミーアキャットは地面に穴を掘り、家族で暮らします。掘るときの足の使い方を見てみよう。 | ミーアキャットは【地面】〈じめん〉に【穴】〈あな〉を【掘】〈ほ〉り、【家族】〈かぞく〉で【暮】〈く〉らします。【掘】〈ほ〉るときの【足】〈あし〉の【使】〈つか〉い【方】〈かた〉を【見】〈み〉てみよう。 | ミーアキャットは【地面】〈じめん〉に【穴】〈あな〉を【掘】〈ほ〉り、【家族】〈かぞく〉で【暮】〈く〉らします。【掘】〈ほ〉るときの【足】〈あし〉の【使い方】〈つかいかた〉を【見】〈み〉てみよう。 | [materialTasks.ts:153](src/content/materialTasks.ts#L153) |
| 背中のたてがみ | 【背中】〈せなか〉のたてがみ |  | [materialTasks.ts:161](src/content/materialTasks.ts#L161) |
| 頭の後ろから背中へ、毛はどのように続く？ | 【頭】〈あたま〉の【後】〈うし〉ろから【背中】〈せなか〉へ、【毛】〈け〉はどのように【続】〈つづ〉く？ |  | [materialTasks.ts:162](src/content/materialTasks.ts#L162) |
| 長い鼻の後ろ、首の上を見てみよう。 | 【長】〈なが〉い【鼻】〈はな〉の【後】〈うし〉ろ、【首】〈くび〉の【上】〈うえ〉を【見】〈み〉てみよう。 |  | [materialTasks.ts:164](src/content/materialTasks.ts#L164) |
| まわりより立っている毛のふちをたどろう。 | まわりより【立】〈た〉っている【毛】〈け〉のふちをたどろう。 |  | [materialTasks.ts:165](src/content/materialTasks.ts#L165) |
| 鼻を使って、食べ物をどう取っている？ | 【鼻】〈はな〉を【使】〈つか〉って、【食】〈た〉べ【物】〈もの〉をどう【取】〈と〉っている？ | 【鼻】〈はな〉を【使】〈つか〉って、【食べ物】〈たべもの〉をどう【取】〈と〉っている？ | [materialTasks.ts:167](src/content/materialTasks.ts#L167) |
| 首から背中のたてがみ | 【首】〈くび〉から【背中】〈せなか〉のたてがみ |  | [materialTasks.ts:172](src/content/materialTasks.ts#L172) |
| アメリカバクは、頭の後ろから背中にかけて短いたてがみが見られます。 | アメリカバクは、【頭】〈あたま〉の【後】〈うし〉ろから【背中】〈せなか〉にかけて【短】〈みじか〉いたてがみが【見】〈み〉られます。 |  | [materialTasks.ts:173](src/content/materialTasks.ts#L173) |
| 南米の森林や水辺に暮らし、木の葉や芽、果実などを食べます。 | 【南米】〈なんべい〉の【森林】〈しんりん〉や【水辺】〈みずべ〉に【暮】〈く〉らし、【木】〈こ〉の【葉】〈は〉や【芽】〈め〉、【果実】〈かじつ〉などを【食】〈た〉べます。 | 【南米】〈なんべい〉の【森林】〈しんりん〉や【水辺】〈みずべ〉に【暮】〈く〉らし、【木の葉】〈このは〉や【芽】〈め〉、【果実】〈かじつ〉などを【食】〈た〉べます。 | [materialTasks.ts:174](src/content/materialTasks.ts#L174) |
| お尻の輪郭 | お【尻】〈しり〉の【輪郭】〈りんかく〉 |  | [materialTasks.ts:182](src/content/materialTasks.ts#L182) |
| 背中からお尻へ、尻尾はどのように見える？ | 【背中】〈せなか〉からお【尻】〈しり〉へ、【尻尾】〈しっぽ〉はどのように【見】〈み〉える？ |  | [materialTasks.ts:183](src/content/materialTasks.ts#L183) |
| 顔の反対側、体のいちばん後ろを見てみよう。 | 【顔】〈かお〉の【反対】〈はんたい〉【側】〈がわ〉、【体】〈からだ〉のいちばん【後】〈うし〉ろを【見】〈み〉てみよう。 |  | [materialTasks.ts:185](src/content/materialTasks.ts#L185) |
| 長い尻尾があるか、丸い輪郭か、見えたままにたどろう。 | 【長】〈なが〉い【尻尾】〈しっぽ〉があるか、【丸】〈まる〉い【輪郭】〈りんかく〉か、【見】〈み〉えたままにたどろう。 |  | [materialTasks.ts:186](src/content/materialTasks.ts#L186) |
| 日なたと日かげで、どのように過ごしている？ | 【日】〈ひ〉なたと【日】〈ひ〉かげで、どのように【過】〈す〉ごしている？ | 【日なた】〈ひなた〉と【日かげ】〈ひかげ〉で、どのように【過】〈す〉ごしている？ | [materialTasks.ts:188](src/content/materialTasks.ts#L188) |
| 丸いお尻の輪郭 | 【丸】〈まる〉いお【尻】〈しり〉の【輪郭】〈りんかく〉 |  | [materialTasks.ts:192](src/content/materialTasks.ts#L192) |
| ケープハイラックスは、長い尻尾が目立たない、丸みのある姿です。 | ケープハイラックスは、【長】〈なが〉い【尻尾】〈しっぽ〉が【目立】〈めだ〉たない、【丸】〈まる〉みのある【姿】〈すがた〉です。 |  | [materialTasks.ts:193](src/content/materialTasks.ts#L193) |
| 岩のすき間などを利用して群れで暮らし、日なたや日かげで体の温度を調節します。 | 【岩】〈いわ〉のすき【間】〈ま〉などを【利用】〈りよう〉して【群】〈む〉れで【暮】〈く〉らし、【日】〈ひ〉なたや【日】〈ひ〉かげで【体】〈からだ〉の【温度】〈おんど〉を【調節】〈ちょうせつ〉します。 | 【岩】〈いわ〉の【すき間】〈すきま〉などを【利用】〈りよう〉して【群】〈む〉れで【暮】〈く〉らし、【日なた】〈ひなた〉や【日かげ】〈ひかげ〉で【体】〈からだ〉の【温度】〈おんど〉を【調節】〈ちょうせつ〉します。 | [materialTasks.ts:195](src/content/materialTasks.ts#L195) |
| 頭の角 | 【頭】〈あたま〉の【角】〈つの〉 |  | [materialTasks.ts:203](src/content/materialTasks.ts#L203) |
| 頭の上の角は、どこからどんなふうに伸びる？ | 【頭】〈あたま〉の【上】〈うえ〉の【角】〈つの〉は、どこからどんなふうに【伸】〈の〉びる？ |  | [materialTasks.ts:205](src/content/materialTasks.ts#L205) |
| 耳と角を分けて見てみよう。 | 【耳】〈みみ〉と【角】〈つの〉を【分】〈わ〉けて【見】〈み〉てみよう。 |  | [materialTasks.ts:207](src/content/materialTasks.ts#L207) |
| 角の先まで、毛の生え方と輪郭をたどろう。 | 【角】〈つの〉の【先】〈さき〉まで、【毛】〈け〉の【生】〈は〉え【方】〈かた〉と【輪郭】〈りんかく〉をたどろう。 | 【角】〈つの〉の【先】〈さき〉まで、【毛】〈け〉の【生え方】〈はえかた〉と【輪郭】〈りんかく〉をたどろう。 | [materialTasks.ts:208](src/content/materialTasks.ts#L208) |
| 別のキリンと、角の先の毛を見くらべよう。 | 【別】〈べつ〉のキリンと、【角】〈つの〉の【先】〈さき〉の【毛】〈け〉を【見】〈み〉くらべよう。 |  | [materialTasks.ts:210](src/content/materialTasks.ts#L210) |
| 毛におおわれた角 | 【毛】〈け〉におおわれた【角】〈つの〉 |  | [materialTasks.ts:215](src/content/materialTasks.ts#L215) |
| キリンの頭には、皮膚と毛におおわれた角があります。先の毛や見え方には個体差があります。 | キリンの【頭】〈あたま〉には、【皮膚】〈ひふ〉と【毛】〈け〉におおわれた【角】〈つの〉があります。【先】〈さき〉の【毛】〈け〉や【見】〈み〉え【方】〈かた〉には【個体差】〈こたいさ〉があります。 | キリンの【頭】〈あたま〉には、【皮膚】〈ひふ〉と【毛】〈け〉におおわれた【角】〈つの〉があります。【先】〈さき〉の【毛】〈け〉や【見え方】〈みえかた〉には【個体差】〈こたいさ〉があります。 | [materialTasks.ts:216](src/content/materialTasks.ts#L216) |
| 角だけでなく、長い耳やまつ毛も見くらべてみよう。 | 【角】〈つの〉だけでなく、【長】〈なが〉い【耳】〈みみ〉やまつ【毛】〈げ〉も【見】〈み〉くらべてみよう。 | 【角】〈つの〉だけでなく、【長】〈なが〉い【耳】〈みみ〉や【まつ毛】〈まつげ〉も【見】〈み〉くらべてみよう。 | [materialTasks.ts:217](src/content/materialTasks.ts#L217) |
| 皮膚の色 | 【皮膚】〈ひふ〉の【色】〈いろ〉 |  | [materialTasks.ts:225](src/content/materialTasks.ts#L225) |
| 背中の皮膚は、どんな色やつやに見える？ | 【背中】〈せなか〉の【皮膚】〈ひふ〉は、どんな【色】〈いろ〉やつやに【見】〈み〉える？ |  | [materialTasks.ts:227](src/content/materialTasks.ts#L227) |
| 水から出たとき、背中やわき腹を見てみよう。 | 【水】〈みず〉から【出】〈で〉たとき、【背中】〈せなか〉やわき【腹】〈ばら〉を【見】〈み〉てみよう。 | 【水】〈みず〉から【出】〈で〉たとき、【背中】〈せなか〉や【わき腹】〈わきばら〉を【見】〈み〉てみよう。 | [materialTasks.ts:229](src/content/materialTasks.ts#L229) |
| 乾いたところとぬれたところで、見え方は違うかな？ | 【乾】〈かわ〉いたところとぬれたところで、【見】〈み〉え【方】〈かた〉は【違】〈ちが〉うかな？ | 【乾】〈かわ〉いたところとぬれたところで、【見え方】〈みえかた〉は【違】〈ちが〉うかな？ | [materialTasks.ts:230](src/content/materialTasks.ts#L230) |
| 水に入る前と後で、皮膚の見え方を見くらべよう。 | 【水】〈みず〉に【入】〈はい〉る【前】〈まえ〉と【後】〈あと〉で、【皮膚】〈ひふ〉の【見】〈み〉え【方】〈かた〉を【見】〈み〉くらべよう。 | 【水】〈みず〉に【入】〈はい〉る【前】〈まえ〉と【後】〈うし〉で、【皮膚】〈ひふ〉の【見え方】〈みえかた〉を【見】〈み〉くらべよう。 | [materialTasks.ts:232](src/content/materialTasks.ts#L232) |
| 皮膚を守る分泌液 | 【皮膚】〈ひふ〉を【守】〈まも〉る【分泌液】〈ぶんぴつえき〉 |  | [materialTasks.ts:237](src/content/materialTasks.ts#L237) |
| カバの皮膚には、赤みのある分泌液が出ることがあります。いつも赤い点が見えるわけではありません。 | カバの【皮膚】〈ひふ〉には、【赤】〈あか〉みのある【分泌液】〈ぶんぴつえき〉が【出】〈で〉ることがあります。いつも【赤】〈あか〉い【点】〈てん〉が【見】〈み〉えるわけではありません。 |  | [materialTasks.ts:238](src/content/materialTasks.ts#L238) |
| 分泌液は皮膚を乾燥などから守るのに役立ちます。お手本の点は液の位置を示す模式図です。 | 【分泌液】〈ぶんぴつえき〉は【皮膚】〈ひふ〉を【乾燥】〈かんそう〉などから【守】〈まも〉るのに【役立】〈やくだ〉ちます。お【手本】〈てほん〉の【点】〈てん〉は【液】〈えき〉の【位置】〈いち〉を【示】〈しめ〉す【模式図】〈もしきず〉です。 | 【分泌液】〈ぶんぴつえき〉は【皮膚】〈ひふ〉を【乾燥】〈かんそう〉などから【守】〈まも〉るのに【役立】〈やくだ〉ちます。【お手本】〈おてほん〉の【点】〈てん〉は【液】〈えき〉の【位置】〈いち〉を【示】〈しめ〉す【模式図】〈もしきず〉です。 | [materialTasks.ts:240](src/content/materialTasks.ts#L240) |
| 足の指と指の間は、どのようにつながっている？ | 【足】〈あし〉の【指】〈ゆび〉と【指】〈ゆび〉の【間】〈あいだ〉は、どのようにつながっている？ | 【足】〈あし〉の【指】〈ゆび〉と【指】〈ゆび〉の【間】〈ま〉は、どのようにつながっている？ | [materialTasks.ts:249](src/content/materialTasks.ts#L249) |
| 地面にふれる前足の先を、見える向きから見よう。 | 【地面】〈じめん〉にふれる【前足】〈まえあし〉の【先】〈さき〉を、【見】〈み〉える【向】〈む〉きから【見】〈み〉よう。 |  | [materialTasks.ts:251](src/content/materialTasks.ts#L251) |
| 指の境目と、その間のつながりを見くらべよう。 | 【指】〈ゆび〉の【境目】〈さかいめ〉と、その【間】〈あいだ〉のつながりを【見】〈み〉くらべよう。 | 【指】〈ゆび〉の【境目】〈さかいめ〉と、【その間】〈そのかん〉のつながりを【見】〈み〉くらべよう。 | [materialTasks.ts:252](src/content/materialTasks.ts#L252) |
| 水に入ったとき、足をどう動かす？ | 【水】〈みず〉に【入】〈はい〉ったとき、【足】〈あし〉をどう【動】〈うご〉かす？ |  | [materialTasks.ts:254](src/content/materialTasks.ts#L254) |
| 指の間の水かき | 【指】〈ゆび〉の【間】〈あいだ〉の【水】〈みず〉かき | 【指】〈ゆび〉の【間】〈ま〉の【水】〈みず〉かき | [materialTasks.ts:259](src/content/materialTasks.ts#L259) |
| ヤブイヌの指の間には、水かきがあります。足先が見えるときに確かめてみよう。 | ヤブイヌの【指】〈ゆび〉の【間】〈あいだ〉には、【水】〈みず〉かきがあります。【足先】〈あしさき〉が【見】〈み〉えるときに【確】〈たし〉かめてみよう。 | ヤブイヌの【指】〈ゆび〉の【間】〈ま〉には、【水】〈みず〉かきがあります。【足先】〈あしさき〉が【見】〈み〉えるときに【確】〈たし〉かめてみよう。 | [materialTasks.ts:260](src/content/materialTasks.ts#L260) |
| 森林や沼地に暮らし、泳いだり水に潜ったりすることも得意です。 | 【森林】〈しんりん〉や【沼地】〈ぬまち〉に【暮】〈く〉らし、【泳】〈およ〉いだり【水】〈みず〉に【潜】〈もぐ〉ったりすることも【得意】〈とくい〉です。 |  | [materialTasks.ts:261](src/content/materialTasks.ts#L261) |
| 顔のふちの毛 | 【顔】〈かお〉のふちの【毛】〈け〉 |  | [materialTasks.ts:269](src/content/materialTasks.ts#L269) |
| 顔の外側の毛は、どんな向きに伸びている？ | 【顔】〈かお〉の【外側】〈そとがわ〉の【毛】〈け〉は、どんな【向】〈む〉きに【伸】〈の〉びている？ |  | [materialTasks.ts:270](src/content/materialTasks.ts#L270) |
| 目や鼻ではなく、ほっぺの外側を見てみよう。 | 【目】〈め〉や【鼻】〈はな〉ではなく、ほっぺの【外側】〈そとがわ〉を【見】〈み〉てみよう。 |  | [materialTasks.ts:272](src/content/materialTasks.ts#L272) |
| 顔の皮膚と毛の境目を、あごまでたどろう。 | 【顔】〈かお〉の【皮膚】〈ひふ〉と【毛】〈け〉の【境目】〈さかいめ〉を、あごまでたどろう。 |  | [materialTasks.ts:273](src/content/materialTasks.ts#L273) |
| 子どもと大人で、顔のまわりの毛は違うかな？ | 【子】〈こ〉どもと【大人】〈おとな〉で、【顔】〈かお〉のまわりの【毛】〈け〉は【違】〈ちが〉うかな？ | 【子ども】〈こども〉と【大人】〈おとな〉で、【顔】〈かお〉のまわりの【毛】〈け〉は【違】〈ちが〉うかな？ | [materialTasks.ts:275](src/content/materialTasks.ts#L275) |
| 顔を囲む毛 | 【顔】〈かお〉を【囲】〈かこ〉む【毛】〈け〉 |  | [materialTasks.ts:283](src/content/materialTasks.ts#L283) |
| アカゲザルの顔には、皮膚が見える部分と、その外側の毛があります。 | アカゲザルの【顔】〈かお〉には、【皮膚】〈ひふ〉が【見】〈み〉える【部分】〈ぶぶん〉と、その【外側】〈そとがわ〉の【毛】〈け〉があります。 |  | [materialTasks.ts:284](src/content/materialTasks.ts#L284) |
| 木の上と地面の両方で暮らします。顔を向けたとき、毛の向きも観察しよう。 | 【木】〈き〉の【上】〈うえ〉と【地面】〈じめん〉の【両方】〈りょうほう〉で【暮】〈く〉らします。【顔】〈かお〉を【向】〈む〉けたとき、【毛】〈け〉の【向】〈む〉きも【観察】〈かんさつ〉しよう。 |  | [materialTasks.ts:286](src/content/materialTasks.ts#L286) |
| 背中の毛 | 【背中】〈せなか〉の【毛】〈け〉 |  | [materialTasks.ts:294](src/content/materialTasks.ts#L294) |
| 背中の毛の色は、どこで変わっている？ | 【背中】〈せなか〉の【毛】〈け〉の【色】〈いろ〉は、どこで【変】〈か〉わっている？ |  | [materialTasks.ts:295](src/content/materialTasks.ts#L295) |
| 背中を向けたとき、肩から腰の間を見てみよう。 | 【背中】〈せなか〉を【向】〈む〉けたとき、【肩】〈かた〉から【腰】〈こし〉の【間】〈あいだ〉を【見】〈み〉てみよう。 | 【背中】〈せなか〉を【向】〈む〉けたとき、【肩】〈かた〉から【腰】〈こし〉の【間】〈ま〉を【見】〈み〉てみよう。 | [materialTasks.ts:297](src/content/materialTasks.ts#L297) |
| まわりより明るい毛があるか、色の境目を探そう。 | まわりより【明】〈あか〉るい【毛】〈け〉があるか、【色】〈いろ〉の【境目】〈さかいめ〉を【探】〈さが〉そう。 |  | [materialTasks.ts:298](src/content/materialTasks.ts#L298) |
| 群れのほかのゴリラの背中とも見くらべよう。 | 【群】〈む〉れのほかのゴリラの【背中】〈せなか〉とも【見】〈み〉くらべよう。 |  | [materialTasks.ts:300](src/content/materialTasks.ts#L300) |
| 大人のオスは背中の毛が銀白色になり、シルバーバックと呼ばれます。メスや子どもとは見え方が違います。 | 【大人】〈おとな〉のオスは【背中】〈せなか〉の【毛】〈け〉が【銀】〈ぎん〉【白色】〈はくしょく〉になり、シルバーバックと【呼】〈よ〉ばれます。メスや【子】〈こ〉どもとは【見】〈み〉え【方】〈かた〉が【違】〈ちが〉います。 | 【大人】〈おとな〉のオスは【背中】〈せなか〉の【毛】〈け〉が【銀】〈ぎん〉【白色】〈はくしょく〉になり、シルバーバックと【呼】〈よ〉ばれます。メスや【子ども】〈こども〉とは【見え方】〈みえかた〉が【違】〈ちが〉います。 | [materialTasks.ts:305](src/content/materialTasks.ts#L305) |
| ニシゴリラは森林に暮らします。いま見ている個体の毛の色を大切にしよう。 | ニシゴリラは【森林】〈しんりん〉に【暮】〈く〉らします。いま【見】〈み〉ている【個体】〈こたい〉の【毛】〈け〉の【色】〈いろ〉を【大切】〈たいせつ〉にしよう。 |  | [materialTasks.ts:307](src/content/materialTasks.ts#L307) |
| 尻尾の輪模様 | 【尻尾】〈しっぽ〉の【輪模様】〈わもよう〉 |  | [materialTasks.ts:315](src/content/materialTasks.ts#L315), [materialTasks.ts:330](src/content/materialTasks.ts#L330) |
| 長い尻尾には、どんな模様が続いている？ | 【長】〈なが〉い【尻尾】〈しっぽ〉には、どんな【模様】〈もよう〉が【続】〈つづ〉いている？ |  | [materialTasks.ts:317](src/content/materialTasks.ts#L317) |
| 体から離れて伸びる尻尾を、先まで探そう。 | 【体】〈からだ〉から【離】〈はな〉れて【伸】〈の〉びる【尻尾】〈しっぽ〉を、【先】〈さき〉まで【探】〈さが〉そう。 |  | [materialTasks.ts:319](src/content/materialTasks.ts#L319) |
| 明るい毛と暗い毛の間隔を見くらべよう。 | 【明】〈あか〉るい【毛】〈け〉と【暗】〈くら〉い【毛】〈け〉の【間隔】〈かんかく〉を【見】〈み〉くらべよう。 |  | [materialTasks.ts:320](src/content/materialTasks.ts#L320) |
| 歩くとき、尻尾をどんな向きに立てる？ | 【歩】〈ある〉くとき、【尻尾】〈しっぽ〉をどんな【向】〈む〉きに【立】〈た〉てる？ |  | [materialTasks.ts:322](src/content/materialTasks.ts#L322) |
| 長い尻尾には、明るい毛と暗い毛が交互に並ぶ輪模様があります。 | 【長】〈なが〉い【尻尾】〈しっぽ〉には、【明】〈あか〉るい【毛】〈け〉と【暗】〈くら〉い【毛】〈け〉が【交互】〈こうご〉に【並】〈なら〉ぶ【輪模様】〈わもよう〉があります。 |  | [materialTasks.ts:331](src/content/materialTasks.ts#L331) |
| 木の上でも地面でも活動します。尾を立てて歩く姿も見てみよう。 | 【木】〈き〉の【上】〈うえ〉でも【地面】〈じめん〉でも【活動】〈かつどう〉します。【尾】〈お〉を【立】〈た〉てて【歩】〈ある〉く【姿】〈すがた〉も【見】〈み〉てみよう。 |  | [materialTasks.ts:332](src/content/materialTasks.ts#L332) |
| 鼻の両側の溝 | 【鼻】〈はな〉の【両側】〈りょうがわ〉の【溝】〈みぞ〉 |  | [profiles.ts:16](src/content/profiles.ts#L16), [tasks.ts:40](src/content/tasks.ts#L40) |
| 鼻の両側に、どんな向きの溝が並ぶ？ | 【鼻】〈はな〉の【両側】〈りょうがわ〉に、どんな【向】〈む〉きの【溝】〈みぞ〉が【並】〈なら〉ぶ？ |  | [profiles.ts:17](src/content/profiles.ts#L17) |
| 大人と子どもで顔の色は違うかな？ | 【大人】〈おとな〉と【子】〈こ〉どもで【顔】〈かお〉の【色】〈いろ〉は【違】〈ちが〉うかな？ | 【大人】〈おとな〉と【子ども】〈こども〉で【顔】〈かお〉の【色】〈いろ〉は【違】〈ちが〉うかな？ | [profiles.ts:18](src/content/profiles.ts#L18) |
| 枝に伸ばす長い腕 | 【枝】〈えだ〉に【伸】〈の〉ばす【長】〈なが〉い【腕】〈うで〉 |  | [profiles.ts:26](src/content/profiles.ts#L26) |
| 枝に手を伸ばした腕の長さと曲がり方は？ | 【枝】〈えだ〉に【手】〈て〉を【伸】〈の〉ばした【腕】〈うで〉の【長】〈なが〉さと【曲】〈ま〉がり【方】〈かた〉は？ | 【枝】〈えだ〉に【手】〈て〉を【伸】〈の〉ばした【腕】〈うで〉の【長】〈なが〉さと【曲がり方】〈まがりかた〉は？ | [profiles.ts:27](src/content/profiles.ts#L27) |
| 枝から移動するとき、どちらの腕を先に出す？ | 【枝】〈えだ〉から【移動】〈いどう〉するとき、どちらの【腕】〈うで〉を【先】〈さき〉に【出】〈だ〉す？ | 【枝】〈えだ〉から【移動】〈いどう〉するとき、どちらの【腕】〈うで〉を【先】〈さき〉に【出す】〈だす〉？ | [profiles.ts:28](src/content/profiles.ts#L28) |
| 目のまわりの模様 | 【目】〈め〉のまわりの【模様】〈もよう〉 |  | [profiles.ts:36](src/content/profiles.ts#L36) |
| 目のまわりの色の境目はどんな形？ | 【目】〈め〉のまわりの【色】〈いろ〉の【境目】〈さかいめ〉はどんな【形】〈かたち〉？ |  | [profiles.ts:37](src/content/profiles.ts#L37) |
| 左右の目のまわりは同じ形に見える？ | 【左右】〈さゆう〉の【目】〈め〉のまわりは【同】〈おな〉じ【形】〈かたち〉に【見】〈み〉える？ |  | [profiles.ts:38](src/content/profiles.ts#L38) |
| 鼻の先で何をつかめるかな？ | 【鼻】〈はな〉の【先】〈さき〉で【何】〈なに〉をつかめるかな？ |  | [profiles.ts:49](src/content/profiles.ts#L49) |
| 巻きつく尾 | 【巻】〈ま〉きつく【尾】〈お〉 |  | [profiles.ts:58](src/content/profiles.ts#L58), [tasks.ts:65](src/content/tasks.ts#L65) |
| 尾の先は、どんなふうに巻いている？ | 【尾】〈お〉の【先】〈さき〉は、どんなふうに【巻】〈ま〉いている？ |  | [profiles.ts:59](src/content/profiles.ts#L59) |
| 尾を枝に巻くと、手は何をしている？ | 【尾】〈お〉を【枝】〈えだ〉に【巻】〈ま〉くと、【手】〈て〉は【何】〈なに〉をしている？ |  | [profiles.ts:60](src/content/profiles.ts#L60) |
| お尻の毛の境目 | お【尻】〈しり〉の【毛】〈け〉の【境目】〈さかいめ〉 |  | [profiles.ts:69](src/content/profiles.ts#L69), [tasks.ts:70](src/content/tasks.ts#L70) |
| お尻の毛のないところは、どんな輪郭？ | お【尻】〈しり〉の【毛】〈け〉のないところは、どんな【輪郭】〈りんかく〉？ |  | [profiles.ts:70](src/content/profiles.ts#L70) |
| 座ったとき、その部分はどこにくる？ | 【座】〈すわ〉ったとき、その【部分】〈ぶぶん〉はどこにくる？ |  | [profiles.ts:71](src/content/profiles.ts#L71) |
| 顔の縦の模様 | 【顔】〈かお〉の【縦】〈たて〉の【模様】〈もよう〉 |  | [profiles.ts:80](src/content/profiles.ts#L80) |
| 目を通る暗い模様は、どちらへ伸びる？ | 【目】〈め〉を【通】〈とお〉る【暗】〈くら〉い【模様】〈もよう〉は、どちらへ【伸】〈の〉びる？ |  | [profiles.ts:81](src/content/profiles.ts#L81) |
| 鼻先と耳の近くで模様はどう変わる？ | 【鼻先】〈はなさき〉と【耳】〈みみ〉の【近】〈ちか〉くで【模様】〈もよう〉はどう【変】〈か〉わる？ |  | [profiles.ts:82](src/content/profiles.ts#L82) |
| ひづめの外側 | ひづめの【外側】〈そとがわ〉 |  | [profiles.ts:90](src/content/profiles.ts#L90) |
| 足先を包むひづめのふちは、どんな形？ | 【足先】〈あしさき〉を【包】〈つつ〉むひづめのふちは、どんな【形】〈かたち〉？ |  | [profiles.ts:91](src/content/profiles.ts#L91) |
| 足を上げたとき、先の形も見えるかな？ | 【足】〈あし〉を【上】〈あ〉げたとき、【先】〈さき〉の【形】〈かたち〉も【見】〈み〉えるかな？ | 【足】〈あし〉を【上】〈うえ〉げたとき、【先】〈さき〉の【形】〈かたち〉も【見】〈み〉えるかな？ | [profiles.ts:92](src/content/profiles.ts#L92) |
| 食べるときの舌 | 【食】〈た〉べるときの【舌】〈した〉 |  | [profiles.ts:99](src/content/profiles.ts#L99) |
| 口から伸びる舌の長さと曲がり方は？ | 【口】〈くち〉から【伸】〈の〉びる【舌】〈した〉の【長】〈なが〉さと【曲】〈ま〉がり【方】〈かた〉は？ | 【口】〈くち〉から【伸】〈の〉びる【舌】〈した〉の【長】〈なが〉さと【曲がり方】〈まがりかた〉は？ | [profiles.ts:100](src/content/profiles.ts#L100) |
| 葉を取るとき、舌はどこへ動く？ | 【葉】〈は〉を【取】〈と〉るとき、【舌】〈した〉はどこへ【動】〈うご〉く？ |  | [profiles.ts:101](src/content/profiles.ts#L101) |
| 水面に出る鼻の穴 | 【水面】〈すいめん〉に【出】〈で〉る【鼻】〈はな〉の【穴】〈あな〉 |  | [profiles.ts:110](src/content/profiles.ts#L110) |
| 水面近くで鼻の穴はどこに見える？ | 【水面】〈すいめん〉【近】〈ちか〉くで【鼻】〈はな〉の【穴】〈あな〉はどこに【見】〈み〉える？ |  | [profiles.ts:111](src/content/profiles.ts#L111) |
| 目や耳も水の上に出ているかな？ | 【目】〈め〉や【耳】〈みみ〉も【水】〈みず〉の【上】〈うえ〉に【出】〈で〉ているかな？ | 【目】〈め〉や【耳】〈みみ〉も【水の上】〈みずのうえ〉に【出】〈で〉ているかな？ | [profiles.ts:112](src/content/profiles.ts#L112) |
| 足先の輪郭 | 【足先】〈あしさき〉の【輪郭】〈りんかく〉 |  | [profiles.ts:121](src/content/profiles.ts#L121) |
| 足先の丸みや指の境目はどう見える？ | 【足先】〈あしさき〉の【丸】〈まる〉みや【指】〈ゆび〉の【境目】〈さかいめ〉はどう【見】〈み〉える？ |  | [profiles.ts:122](src/content/profiles.ts#L122) |
| 歩いたとき、地面に触れるところはどこ？ | 【歩】〈ある〉いたとき、【地面】〈じめん〉に【触】〈ふ〉れるところはどこ？ |  | [profiles.ts:123](src/content/profiles.ts#L123) |
| 頭の上の輪郭 | 【頭】〈あたま〉の【上】〈うえ〉の【輪郭】〈りんかく〉 |  | [profiles.ts:131](src/content/profiles.ts#L131) |
| 頭のてっぺんから額へ、どんな線になる？ | 【頭】〈あたま〉のてっぺんから【額】〈ひたい〉へ、どんな【線】〈せん〉になる？ |  | [profiles.ts:132](src/content/profiles.ts#L132) |
| 見る向きを変えると頭の形はどう見える？ | 【見】〈み〉る【向】〈む〉きを【変】〈か〉えると【頭】〈あたま〉の【形】〈かたち〉はどう【見】〈み〉える？ |  | [profiles.ts:133](src/content/profiles.ts#L133) |
| 背中の線 | 【背中】〈せなか〉の【線】〈せん〉 |  | [profiles.ts:141](src/content/profiles.ts#L141) |
| 背中の中央と肩に、どんな線が見える？ | 【背中】〈せなか〉の【中央】〈ちゅうおう〉と【肩】〈かた〉に、どんな【線】〈せん〉が【見】〈み〉える？ |  | [profiles.ts:142](src/content/profiles.ts#L142) |
| 向きを変えると肩の線はつながって見える？ | 【向】〈む〉きを【変】〈か〉えると【肩】〈かた〉の【線】〈せん〉はつながって【見】〈み〉える？ |  | [profiles.ts:143](src/content/profiles.ts#L143) |
| 目のまわりの暗い模様 | 【目】〈め〉のまわりの【暗】〈くら〉い【模様】〈もよう〉 |  | [profiles.ts:151](src/content/profiles.ts#L151), [tasks.ts:110](src/content/tasks.ts#L110) |
| 目のまわりの模様は、どの方向に広がる？ | 【目】〈め〉のまわりの【模様】〈もよう〉は、どの【方向】〈ほうこう〉に【広】〈ひろ〉がる？ |  | [profiles.ts:152](src/content/profiles.ts#L152) |
| 顔を横に向けると模様はどう見える？ | 【顔】〈かお〉を【横】〈よこ〉に【向】〈む〉けると【模様】〈もよう〉はどう【見】〈み〉える？ |  | [profiles.ts:153](src/content/profiles.ts#L153) |
| 背中の白い模様 | 【背中】〈せなか〉の【白】〈しろ〉い【模様】〈もよう〉 |  | [profiles.ts:162](src/content/profiles.ts#L162) |
| 今の季節、背中にどんな模様が見える？ | 【今】〈いま〉の【季節】〈きせつ〉、【背中】〈せなか〉にどんな【模様】〈もよう〉が【見】〈み〉える？ |  | [profiles.ts:163](src/content/profiles.ts#L163) |
| 季節が変わると模様はどう変わるかな？ | 【季節】〈きせつ〉が【変】〈か〉わると【模様】〈もよう〉はどう【変】〈か〉わるかな？ |  | [profiles.ts:164](src/content/profiles.ts#L164) |
| 舌をよく観察してみて！ | 【舌】〈した〉をよく【観察】〈かんさつ〉してみて！ |  | [sketchPresentation.ts:52](src/content/sketchPresentation.ts#L52), [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 大人のマンドリルの鼻は赤く、左右の青い部分には溝が並びます。顔の色は年齢や性別でも違います。 | 【大人】〈おとな〉のマンドリルの【鼻】〈はな〉は【赤】〈あか〉く、【左右】〈さゆう〉の【青】〈あお〉い【部分】〈ぶぶん〉には【溝】〈みぞ〉が【並】〈なら〉びます。【顔】〈かお〉の【色】〈いろ〉は【年齢】〈ねんれい〉や【性別】〈せいべつ〉でも【違】〈ちが〉います。 |  | [tasks.ts:41](src/content/tasks.ts#L41) |
| 森林で暮らし、果実や葉、昆虫などを食べます。 | 【森林】〈しんりん〉で【暮】〈く〉らし、【果実】〈かじつ〉や【葉】〈は〉、【昆虫】〈こんちゅう〉などを【食】〈た〉べます。 |  | [tasks.ts:42](src/content/tasks.ts#L42) |
| 長い腕 | 【長】〈なが〉い【腕】〈うで〉 |  | [tasks.ts:45](src/content/tasks.ts#L45) |
| 顔のまわりと手足の先は白っぽい毛。長い腕で枝から枝へ移動します。 | 【顔】〈かお〉のまわりと【手足】〈てあし〉の【先】〈さき〉は【白】〈しろ〉っぽい【毛】〈け〉。【長】〈なが〉い【腕】〈うで〉で【枝】〈えだ〉から【枝】〈えだ〉へ【移動】〈いどう〉します。 |  | [tasks.ts:46](src/content/tasks.ts#L46) |
| 地面を歩くときは両腕を広げてバランスをとります。 | 【地面】〈じめん〉を【歩】〈ある〉くときは【両】〈りょう〉【腕】〈うで〉を【広】〈ひろ〉げてバランスをとります。 |  | [tasks.ts:47](src/content/tasks.ts#L47) |
| 目を囲む模様 | 【目】〈め〉を【囲】〈かこ〉む【模様】〈もよう〉 |  | [tasks.ts:50](src/content/tasks.ts#L50) |
| 目のまわりの暗い部分を、左右で見くらべよう。 | 【目】〈め〉のまわりの【暗】〈くら〉い【部分】〈ぶぶん〉を、【左右】〈さゆう〉で【見】〈み〉くらべよう。 |  | [tasks.ts:51](src/content/tasks.ts#L51) |
| ワオキツネザルは木の上だけでなく地面にも降ります。尾の輪の模様が名前の由来です。 | ワオキツネザルは【木】〈き〉の【上】〈うえ〉だけでなく【地面】〈じめん〉にも【降】〈お〉ります。【尾】〈お〉の【輪】〈わ〉の【模様】〈もよう〉が【名前】〈なまえ〉の【由来】〈ゆらい〉です。 |  | [tasks.ts:52](src/content/tasks.ts#L52) |
| 横長の瞳孔 | 【横長】〈よこなが〉の【瞳孔】〈どうこう〉 |  | [tasks.ts:55](src/content/tasks.ts#L55) |
| 瞳孔は、目に入る光の量を調節する黒い部分。ヤギでは横長です。 | 【瞳孔】〈どうこう〉は、【目】〈め〉に【入】〈はい〉る【光】〈ひかり〉の【量】〈りょう〉を【調節】〈ちょうせつ〉する【黒】〈くろ〉い【部分】〈ぶぶん〉。ヤギでは【横長】〈よこなが〉です。 |  | [tasks.ts:56](src/content/tasks.ts#L56) |
| 横に広い視野で、草を食べながら周囲の動きに気づきやすくなります。 | 【横】〈よこ〉に【広】〈ひろ〉い【視野】〈しや〉で、【草】〈くさ〉を【食】〈た〉べながら【周囲】〈しゅうい〉の【動】〈うご〉きに【気】〈き〉づきやすくなります。 | 【横】〈よこ〉に【広】〈ひろ〉い【視野】〈しや〉で、【草】〈くさ〉を【食】〈た〉べながら【周囲】〈しゅうい〉の【動き】〈うごき〉に【気づ】〈きづ〉きやすくなります。 | [tasks.ts:57](src/content/tasks.ts#L57) |
| 頭の二つのふくらみ | 【頭】〈あたま〉の【二】〈ふた〉つのふくらみ |  | [tasks.ts:60](src/content/tasks.ts#L60) |
| アジアゾウの額は、上からたどると左右にふくらんで見えます。 | アジアゾウの【額】〈ひたい〉は、【上】〈うえ〉からたどると【左右】〈さゆう〉にふくらんで【見】〈み〉えます。 |  | [tasks.ts:61](src/content/tasks.ts#L61) |
| 長い鼻を器用に使い、草や木の葉、果実などを食べます。頭の形も鼻の動きも見てみよう。 | 【長】〈なが〉い【鼻】〈はな〉を【器用】〈きよう〉に【使】〈つか〉い、【草】〈くさ〉や【木】〈こ〉の【葉】〈は〉、【果実】〈かじつ〉などを【食】〈た〉べます。【頭】〈あたま〉の【形】〈かたち〉も【鼻】〈はな〉の【動】〈うご〉きも【見】〈み〉てみよう。 | 【長】〈なが〉い【鼻】〈はな〉を【器用】〈きよう〉に【使】〈つか〉い、【草】〈くさ〉や【木の葉】〈このは〉、【果実】〈かじつ〉などを【食】〈た〉べます。【頭】〈あたま〉の【形】〈かたち〉も【鼻】〈はな〉の【動き】〈うごき〉も【見】〈み〉てみよう。 | [tasks.ts:62](src/content/tasks.ts#L62) |
| 長い尾は、先を曲げてものをつかめます。 | 【長】〈なが〉い【尾】〈お〉は、【先】〈さき〉を【曲】〈ま〉げてものをつかめます。 |  | [tasks.ts:66](src/content/tasks.ts#L66) |
| 尾で自分の体重を支えることもできます。枝をつかむ手と尾を見くらべてみよう。 | 【尾】〈お〉で【自分】〈じぶん〉の【体重】〈たいじゅう〉を【支】〈ささ〉えることもできます。【枝】〈えだ〉をつかむ【手】〈て〉と【尾】〈お〉を【見】〈み〉くらべてみよう。 |  | [tasks.ts:67](src/content/tasks.ts#L67) |
| 毛がある部分と少ない部分で、輪郭や色の見え方が変わります。 | 【毛】〈け〉がある【部分】〈ぶぶん〉と【少】〈すく〉ない【部分】〈ぶぶん〉で、【輪郭】〈りんかく〉や【色】〈いろ〉の【見】〈み〉え【方】〈かた〉が【変】〈か〉わります。 | 【毛】〈け〉がある【部分】〈ぶぶん〉と【少】〈すく〉ない【部分】〈ぶぶん〉で、【輪郭】〈りんかく〉や【色】〈いろ〉の【見え方】〈みえかた〉が【変】〈か〉わります。 | [tasks.ts:71](src/content/tasks.ts#L71) |
| アカゲザルは木の上と地面の両方で生活し、果実や若葉、昆虫などを食べます。 | アカゲザルは【木】〈き〉の【上】〈うえ〉と【地面】〈じめん〉の【両方】〈りょうほう〉で【生活】〈せいかつ〉し、【果実】〈かじつ〉や【若葉】〈わかば〉、【昆虫】〈こんちゅう〉などを【食】〈た〉べます。 |  | [tasks.ts:72](src/content/tasks.ts#L72) |
| 顔を通る暗い帯 | 【顔】〈かお〉を【通】〈とお〉る【暗】〈くら〉い【帯】〈おび〉 |  | [tasks.ts:75](src/content/tasks.ts#L75) |
| 鼻先と目の近くで、暗い毛の帯がどちらへ伸びるか見てみよう。 | 【鼻先】〈はなさき〉と【目】〈め〉の【近】〈ちか〉くで、【暗】〈くら〉い【毛】〈け〉の【帯】〈おび〉がどちらへ【伸】〈の〉びるか【見】〈み〉てみよう。 |  | [tasks.ts:76](src/content/tasks.ts#L76) |
| 前足の大きな爪で巣穴を掘ります。昼は穴で休み、日が沈むと活動します。 | 【前足】〈まえあし〉の【大】〈おお〉きな【爪】〈つめ〉で【巣穴】〈すあな〉を【掘】〈ほ〉ります。【昼】〈ひる〉は【穴】〈あな〉で【休】〈やす〉み、【日】〈ひ〉が【沈】〈しず〉むと【活動】〈かつどう〉します。 |  | [tasks.ts:77](src/content/tasks.ts#L77) |
| 一つにまとまったひづめ | 【一】〈ひと〉つにまとまったひづめ |  | [tasks.ts:80](src/content/tasks.ts#L80) |
| シマウマの足先は、一つの大きなひづめで地面に触れます。 | シマウマの【足先】〈あしさき〉は、【一】〈ひと〉つの【大】〈おお〉きなひづめで【地面】〈じめん〉に【触】〈ふ〉れます。 |  | [tasks.ts:81](src/content/tasks.ts#L81) |
| 硬いひづめが足先を包み、立ったり走ったりするときに体を支えます。 | 【硬】〈かた〉いひづめが【足先】〈あしさき〉を【包】〈つつ〉み、【立】〈た〉ったり【走】〈はし〉ったりするときに【体】〈からだ〉を【支】〈ささ〉えます。 |  | [tasks.ts:82](src/content/tasks.ts#L82) |
| 長い舌 | 【長】〈なが〉い【舌】〈した〉 |  | [tasks.ts:85](src/content/tasks.ts#L85) |
| 口から出る舌を、先までたどってみよう。食べるときに曲がり方が変わります。 | 【口】〈くち〉から【出】〈で〉る【舌】〈した〉を、【先】〈さき〉までたどってみよう。【食】〈た〉べるときに【曲】〈ま〉がり【方】〈かた〉が【変】〈か〉わります。 | 【口】〈くち〉から【出】〈で〉る【舌】〈した〉を、【先】〈さき〉までたどってみよう。【食】〈た〉べるときに【曲がり方】〈まがりかた〉が【変】〈か〉わります。 | [tasks.ts:86](src/content/tasks.ts#L86) |
| キリンは長い舌で葉をつかんで食べます。食べる瞬間に、舌の曲がり方を見てみよう。 | キリンは【長】〈なが〉い【舌】〈した〉で【葉】〈は〉をつかんで【食】〈た〉べます。【食】〈た〉べる【瞬間】〈しゅんかん〉に、【舌】〈した〉の【曲】〈ま〉がり【方】〈かた〉を【見】〈み〉てみよう。 | キリンは【長】〈なが〉い【舌】〈した〉で【葉】〈は〉をつかんで【食】〈た〉べます。【食】〈た〉べる【瞬間】〈しゅんかん〉に、【舌】〈した〉の【曲がり方】〈まがりかた〉を【見】〈み〉てみよう。 | [tasks.ts:87](src/content/tasks.ts#L87) |
| 顔の上の鼻の穴 | 【顔】〈かお〉の【上】〈うえ〉の【鼻】〈はな〉の【穴】〈あな〉 |  | [tasks.ts:90](src/content/tasks.ts#L90) |
| 目や耳、鼻の穴が顔の上の方に集まっています。水面との位置を見てみよう。 | 【目】〈め〉や【耳】〈みみ〉、【鼻】〈はな〉の【穴】〈あな〉が【顔】〈かお〉の【上】〈うえ〉の【方】〈ほう〉に【集】〈あつ〉まっています。【水面】〈すいめん〉との【位置】〈いち〉を【見】〈み〉てみよう。 | 【目】〈め〉や【耳】〈みみ〉、【鼻】〈はな〉の【穴】〈あな〉が【顔】〈かお〉の【上】〈うえ〉の【方】〈かた〉に【集】〈あつ〉まっています。【水面】〈すいめん〉との【位置】〈いち〉を【見】〈み〉てみよう。 | [tasks.ts:91](src/content/tasks.ts#L91) |
| カバは昼は水中や水辺で休み、夜に陸へ上がって草を食べます。 | カバは【昼】〈ひる〉は【水中】〈すいちゅう〉や【水辺】〈みずべ〉で【休】〈やす〉み、【夜】〈よる〉に【陸】〈りく〉へ【上】〈あ〉がって【草】〈くさ〉を【食】〈た〉べます。 | カバは【昼】〈ひる〉は【水中】〈すいちゅう〉や【水辺】〈みずべ〉で【休】〈やす〉み、【夜】〈よる〉に【陸】〈りく〉へ【上】〈うえ〉がって【草】〈くさ〉を【食】〈た〉べます。 | [tasks.ts:92](src/content/tasks.ts#L92) |
| 小さな足先 | 【小】〈ちい〉さな【足先】〈あしさき〉 |  | [tasks.ts:95](src/content/tasks.ts#L95) |
| 足先を囲む毛と、指の境目を見てみよう。 | 【足先】〈あしさき〉を【囲】〈かこ〉む【毛】〈け〉と、【指】〈ゆび〉の【境目】〈さかいめ〉を【見】〈み〉てみよう。 |  | [tasks.ts:96](src/content/tasks.ts#L96) |
| フェネックは砂漠に巣穴を掘り、昼の暑さや夜の冷気を避けます。 | フェネックは【砂漠】〈さばく〉に【巣穴】〈すあな〉を【掘】〈ほ〉り、【昼】〈ひる〉の【暑】〈あつ〉さや【夜】〈よる〉の【冷気】〈れいき〉を【避】〈さ〉けます。 |  | [tasks.ts:97](src/content/tasks.ts#L97) |
| 頭の輪郭 | 【頭】〈あたま〉の【輪郭】〈りんかく〉 |  | [tasks.ts:100](src/content/tasks.ts#L100), [tasks.ts:142](src/content/tasks.ts#L142), [tasks.ts:163](src/content/tasks.ts#L163) |
| 頭のてっぺんから額までを、ひとつながりの線でたどってみよう。見る向きでも形が変わります。 | 【頭】〈あたま〉のてっぺんから【額】〈ひたい〉までを、ひとつながりの【線】〈せん〉でたどってみよう。【見】〈み〉る【向】〈む〉きでも【形】〈かたち〉が【変】〈か〉わります。 |  | [tasks.ts:101](src/content/tasks.ts#L101) |
| ニシゴリラは熱帯雨林に暮らし、いろいろな植物や昆虫を食べます。 | ニシゴリラは【熱帯雨林】〈ねったいうりん〉に【暮】〈く〉らし、いろいろな【植物】〈しょくぶつ〉や【昆虫】〈こんちゅう〉を【食】〈た〉べます。 |  | [tasks.ts:102](src/content/tasks.ts#L102) |
| 背中と肩の線 | 【背中】〈せなか〉と【肩】〈かた〉の【線】〈せん〉 |  | [tasks.ts:105](src/content/tasks.ts#L105) |
| 背中を通る暗い線と、肩の線を見てみよう。濃さや見え方は個体で違います。 | 【背中】〈せなか〉を【通】〈とお〉る【暗】〈くら〉い【線】〈せん〉と、【肩】〈かた〉の【線】〈せん〉を【見】〈み〉てみよう。【濃】〈こ〉さや【見】〈み〉え【方】〈かた〉は【個体】〈こたい〉で【違】〈ちが〉います。 | 【背中】〈せなか〉を【通】〈とお〉る【暗】〈くら〉い【線】〈せん〉と、【肩】〈かた〉の【線】〈せん〉を【見】〈み〉てみよう。【濃】〈こ〉さや【見え方】〈みえかた〉は【個体】〈こたい〉で【違】〈ちが〉います。 | [tasks.ts:106](src/content/tasks.ts#L106) |
| ロバはアフリカノロバを家畜化して生まれたと考えられています。 | ロバはアフリカノロバを【家畜】〈かちく〉【化】〈か〉して【生】〈う〉まれたと【考】〈かんが〉えられています。 | ロバはアフリカノロバを【家畜】〈かちく〉【化】〈か〉して【生まれ】〈うまれ〉たと【考】〈かんが〉えられています。 | [tasks.ts:107](src/content/tasks.ts#L107) |
| 目そのものと、そのまわりの暗い毛を分けて見てみよう。 | 【目】〈め〉そのものと、そのまわりの【暗】〈くら〉い【毛】〈け〉を【分】〈わ〉けて【見】〈み〉てみよう。 |  | [tasks.ts:111](src/content/tasks.ts#L111) |
| 乾いた平原で穴を掘り、家族で暮らします。後ろ足で立って、まわりを見張ることもあります。 | 【乾】〈かわ〉いた【平原】〈へいげん〉で【穴】〈あな〉を【掘】〈ほ〉り、【家族】〈かぞく〉で【暮】〈く〉らします。【後】〈うし〉ろ【足】〈あし〉で【立】〈た〉って、まわりを【見張】〈みは〉ることもあります。 | 【乾】〈かわ〉いた【平原】〈へいげん〉で【穴】〈あな〉を【掘】〈ほ〉り、【家族】〈かぞく〉で【暮】〈く〉らします。【後ろ足】〈うしろあし〉で【立】〈た〉って、まわりを【見張】〈みは〉ることもあります。 | [tasks.ts:112](src/content/tasks.ts#L112) |
| 季節で変わる斑点 | 【季節】〈きせつ〉で【変】〈か〉わる【斑点】〈はんてん〉 |  | [tasks.ts:115](src/content/tasks.ts#L115) |
| 夏毛には白い斑点があり、冬毛では消えます。見えない季節も、見えたままに確かめよう。 | 【夏毛】〈なつげ〉には【白】〈しろ〉い【斑点】〈はんてん〉があり、【冬毛】〈ふゆげ〉では【消】〈き〉えます。【見】〈み〉えない【季節】〈きせつ〉も、【見】〈み〉えたままに【確】〈たし〉かめよう。 | 【夏】〈なつ〉【毛】〈け〉には【白】〈しろ〉い【斑点】〈はんてん〉があり、【冬】〈ふゆ〉【毛】〈け〉では【消】〈き〉えます。【見】〈み〉えない【季節】〈きせつ〉も、【見】〈み〉えたままに【確】〈たし〉かめよう。 | [tasks.ts:116](src/content/tasks.ts#L116) |
| 森林や草地に暮らし、木の芽や葉、草を食べます。 | 【森林】〈しんりん〉や【草地】〈くさち〉に【暮】〈く〉らし、【木】〈き〉の【芽】〈め〉や【葉】〈は〉、【草】〈くさ〉を【食】〈た〉べます。 | 【森林】〈しんりん〉や【草地】〈くさち〉に【暮】〈く〉らし、【木の芽】〈きのめ〉や【葉】〈は〉、【草】〈くさ〉を【食】〈た〉べます。 | [tasks.ts:117](src/content/tasks.ts#L117) |
| お手本は夏の模様。いま見えた姿と見くらべよう。 | お【手本】〈てほん〉は【夏】〈なつ〉の【模様】〈もよう〉。いま【見】〈み〉えた【姿】〈すがた〉と【見】〈み〉くらべよう。 | 【お手本】〈おてほん〉は【夏】〈なつ〉の【模様】〈もよう〉。いま【見】〈み〉えた【姿】〈すがた〉と【見】〈み〉くらべよう。 | [tasks.ts:161](src/content/tasks.ts#L161) |
| 瞳孔 | 【瞳孔】〈どうこう〉 |  | [tasks.ts:163](src/content/tasks.ts#L163) |
| 頭のてっぺんは、どんなふうにふくらんでいる？ | 【頭】〈あたま〉のてっぺんは、どんなふうにふくらんでいる？ |  | [tasks.ts:166](src/content/tasks.ts#L166) |
| 目の黒い部分は、たてとよこ、どちらに長い？ | 【目】〈め〉の【黒】〈くろ〉い【部分】〈ぶぶん〉は、たてとよこ、どちらに【長】〈なが〉い？ |  | [tasks.ts:167](src/content/tasks.ts#L167) |
| 草を食べるとき、瞳孔の向きはどうなる？ | 【草】〈くさ〉を【食】〈た〉べるとき、【瞳孔】〈どうこう〉の【向】〈む〉きはどうなる？ |  | [tasks.ts:172](src/content/tasks.ts#L172) |
| ヒツジの瞳孔 | ヒツジの【瞳孔】〈どうこう〉 |  | [tasks.ts:225](src/content/tasks.ts#L225) |
| ヒツジの目の黒い部分は、どんな向き？ | ヒツジの【目】〈め〉の【黒】〈くろ〉い【部分】〈ぶぶん〉は、どんな【向】〈む〉き？ |  | [tasks.ts:226](src/content/tasks.ts#L226) |
| ヤギの目と似ているところはどこ？ | ヤギの【目】〈め〉と【似】〈に〉ているところはどこ？ |  | [tasks.ts:228](src/content/tasks.ts#L228) |
| ヒツジも横長の瞳孔を持ちます。ヤギと見くらべてみよう。 | ヒツジも【横長】〈よこなが〉の【瞳孔】〈どうこう〉を【持】〈も〉ちます。ヤギと【見】〈み〉くらべてみよう。 |  | [tasks.ts:231](src/content/tasks.ts#L231) |
| 瞳孔は、目に入る光の量を調節します。 | 【瞳孔】〈どうこう〉は、【目】〈め〉に【入】〈はい〉る【光】〈ひかり〉の【量】〈りょう〉を【調節】〈ちょうせつ〉します。 |  | [tasks.ts:232](src/content/tasks.ts#L232) |
| 二つに分かれたひづめ | 【二】〈ふた〉つに【分】〈わ〉かれたひづめ |  | [tasks.ts:238](src/content/tasks.ts#L238) |
| 足先の真ん中は、どう分かれている？ | 【足先】〈あしさき〉の【真】〈ま〉ん【中】〈なか〉は、どう【分】〈わ〉かれている？ | 【足先】〈あしさき〉の【真ん中】〈まんなか〉は、どう【分】〈わ〉かれている？ | [tasks.ts:239](src/content/tasks.ts#L239) |
| シマウマの足先とはどう違う？ | シマウマの【足先】〈あしさき〉とはどう【違】〈ちが〉う？ |  | [tasks.ts:241](src/content/tasks.ts#L241) |
| キリンの足先には、二つに分かれたひづめがあります。 | キリンの【足先】〈あしさき〉には、【二】〈ふた〉つに【分】〈わ〉かれたひづめがあります。 |  | [tasks.ts:244](src/content/tasks.ts#L244) |
| 硬いひづめに包まれた足先で、体を支えます。 | 【硬】〈かた〉いひづめに【包】〈つつ〉まれた【足先】〈あしさき〉で、【体】〈からだ〉を【支】〈ささ〉えます。 |  | [tasks.ts:245](src/content/tasks.ts#L245) |
| 丸い背中の輪郭 | 【丸】〈まる〉い【背中】〈せなか〉の【輪郭】〈りんかく〉 |  | [tasks.ts:251](src/content/tasks.ts#L251) |
| 背中からお尻まで、どんなカーブ？ | 【背中】〈せなか〉からお【尻】〈しり〉まで、どんなカーブ？ |  | [tasks.ts:252](src/content/tasks.ts#L252) |
| 水に入ると、体のどこまで見える？ | 【水】〈みず〉に【入】〈はい〉ると、【体】〈からだ〉のどこまで【見】〈み〉える？ |  | [tasks.ts:254](src/content/tasks.ts#L254) |
| 大きな胴体と短い足をしています。水面に出る部分を見てみよう。 | 【大】〈おお〉きな【胴体】〈どうたい〉と【短】〈みじか〉い【足】〈あし〉をしています。【水面】〈すいめん〉に【出】〈で〉る【部分】〈ぶぶん〉を【見】〈み〉てみよう。 |  | [tasks.ts:257](src/content/tasks.ts#L257) |
| 昼は水中や水辺で休み、夜に陸で草を食べます。 | 【昼】〈ひる〉は【水中】〈すいちゅう〉や【水辺】〈みずべ〉で【休】〈やす〉み、【夜】〈よる〉に【陸】〈りく〉で【草】〈くさ〉を【食】〈た〉べます。 |  | [tasks.ts:258](src/content/tasks.ts#L258) |
| ふさふさした尾 | ふさふさした【尾】〈お〉 |  | [tasks.ts:264](src/content/tasks.ts#L264) |
| 尾はどのくらい長く、どう曲がっている？ | 【尾】〈お〉はどのくらい【長】〈なが〉く、どう【曲】〈ま〉がっている？ |  | [tasks.ts:265](src/content/tasks.ts#L265) |
| 歩くときと休むときで尾の向きは違う？ | 【歩】〈ある〉くときと【休】〈やす〉むときで【尾】〈お〉の【向】〈む〉きは【違】〈ちが〉う？ |  | [tasks.ts:267](src/content/tasks.ts#L267) |
| 細い脚と見くらべると、尾の毛の広がりが見えます。 | 【細】〈ほそ〉い【脚】〈あし〉と【見】〈み〉くらべると、【尾】〈お〉の【毛】〈け〉の【広】〈ひろ〉がりが【見】〈み〉えます。 |  | [tasks.ts:270](src/content/tasks.ts#L270) |
| フェネックは夜に活動し、小さな動物や昆虫などを食べます。 | フェネックは【夜】〈よる〉に【活動】〈かつどう〉し、【小】〈ちい〉さな【動物】〈どうぶつ〉や【昆虫】〈こんちゅう〉などを【食】〈た〉べます。 |  | [tasks.ts:271](src/content/tasks.ts#L271) |
| お手本は大人のオス。いま見ている個体の毛の色と見くらべよう。 | お【手本】〈てほん〉は【大人】〈おとな〉のオス。いま【見】〈み〉ている【個体】〈こたい〉の【毛】〈け〉の【色】〈いろ〉と【見】〈み〉くらべよう。 | 【お手本】〈おてほん〉は【大人】〈おとな〉のオス。いま【見】〈み〉ている【個体】〈こたい〉の【毛】〈け〉の【色】〈いろ〉と【見】〈み〉くらべよう。 | [tasks.ts:288](src/content/tasks.ts#L288) |
| お手本の点は分泌液を表す模式図。実物にいつも見える模様ではありません。 | お【手本】〈てほん〉の【点】〈てん〉は【分泌液】〈ぶんぴつえき〉を【表】〈あらわ〉す【模式図】〈もしきず〉。【実物】〈じつぶつ〉にいつも【見】〈み〉える【模様】〈もよう〉ではありません。 | 【お手本】〈おてほん〉の【点】〈てん〉は【分泌液】〈ぶんぴつえき〉を【表】〈あらわ〉す【模式図】〈もしきず〉。【実物】〈じつぶつ〉にいつも【見】〈み〉える【模様】〈もよう〉ではありません。 | [tasks.ts:290](src/content/tasks.ts#L290) |
| お尻の毛の境目をよく観察してみて！ | お【尻】〈しり〉の【毛】〈け〉の【境目】〈さかいめ〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| お尻の輪郭をよく観察してみて！ | お【尻】〈しり〉の【輪郭】〈りんかく〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| からだの曲がりをよく観察してみて！ | からだの【曲】〈ま〉がりをよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| くちばしをよく観察してみて！ | くちばしをよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| ひづめの外側をよく観察してみて！ | ひづめの【外側】〈そとがわ〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| ふさふさした尾をよく観察してみて！ | ふさふさした【尾】〈お〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| まつ毛をよく観察してみて！ | まつ【毛】〈げ〉をよく【観察】〈かんさつ〉してみて！ | 【まつ毛】〈まつげ〉をよく【観察】〈かんさつ〉してみて！ | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| ヒツジの瞳孔をよく観察してみて！ | ヒツジの【瞳孔】〈どうこう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 丸い背中の輪郭をよく観察してみて！ | 【丸】〈まる〉い【背中】〈せなか〉の【輪郭】〈りんかく〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 二つに分かれたひづめをよく観察してみて！ | 【二】〈ふた〉つに【分】〈わ〉かれたひづめをよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 前足の爪をよく観察してみて！ | 【前足】〈まえあし〉の【爪】〈つめ〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 前足をよく観察してみて！ | 【前足】〈まえあし〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 口先をよく観察してみて！ | 【口先】〈くちさき〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 尻尾の輪模様をよく観察してみて！ | 【尻尾】〈しっぽ〉の【輪模様】〈わもよう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 尾びれをよく観察してみて！ | 【尾】〈お〉びれをよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 尾をよく観察してみて！ | 【尾】〈お〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 尾羽をよく観察してみて！ | 【尾羽】〈おばね〉をよく【観察】〈かんさつ〉してみて！ | 【尾羽】〈おは〉をよく【観察】〈かんさつ〉してみて！ | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 巻いた尾をよく観察してみて！ | 【巻】〈ま〉いた【尾】〈お〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 巻きつく尾をよく観察してみて！ | 【巻】〈ま〉きつく【尾】〈お〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 後ろ足の指をよく観察してみて！ | 【後】〈うし〉ろ【足】〈あし〉の【指】〈ゆび〉をよく【観察】〈かんさつ〉してみて！ | 【後ろ足】〈うしろあし〉の【指】〈ゆび〉をよく【観察】〈かんさつ〉してみて！ | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 曲がったくちばしをよく観察してみて！ | 【曲】〈ま〉がったくちばしをよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 枝に伸ばす長い腕をよく観察してみて！ | 【枝】〈えだ〉に【伸】〈の〉ばす【長】〈なが〉い【腕】〈うで〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 水面に出る鼻の穴をよく観察してみて！ | 【水面】〈すいめん〉に【出】〈で〉る【鼻】〈はな〉の【穴】〈あな〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 甲羅の模様をよく観察してみて！ | 【甲羅】〈こうら〉の【模様】〈もよう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 皮膚の色をよく観察してみて！ | 【皮膚】〈ひふ〉の【色】〈いろ〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 目のまわりの暗い模様をよく観察してみて！ | 【目】〈め〉のまわりの【暗】〈くら〉い【模様】〈もよう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 目のまわりの模様をよく観察してみて！ | 【目】〈め〉のまわりの【模様】〈もよう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 瞳孔をよく観察してみて！ | 【瞳孔】〈どうこう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 短い尻尾をよく観察してみて！ | 【短】〈みじか〉い【尻尾】〈しっぽ〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 翼をよく観察してみて！ | 【翼】〈つばさ〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 耳をよく観察してみて！ | 【耳】〈みみ〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 背中のたてがみをよく観察してみて！ | 【背中】〈せなか〉のたてがみをよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 背中の毛をよく観察してみて！ | 【背中】〈せなか〉の【毛】〈け〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 背中の白い模様をよく観察してみて！ | 【背中】〈せなか〉の【白】〈しろ〉い【模様】〈もよう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 背中の線をよく観察してみて！ | 【背中】〈せなか〉の【線】〈せん〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 背中の針をよく観察してみて！ | 【背中】〈せなか〉の【針】〈はり〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 胸の模様をよく観察してみて！ | 【胸】〈むね〉の【模様】〈もよう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 胸の白い模様をよく観察してみて！ | 【胸】〈むね〉の【白】〈しろ〉い【模様】〈もよう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 足の水かきをよく観察してみて！ | 【足】〈あし〉の【水】〈みず〉かきをよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 足先の輪郭をよく観察してみて！ | 【足先】〈あしさき〉の【輪郭】〈りんかく〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 頭の上の輪郭をよく観察してみて！ | 【頭】〈あたま〉の【上】〈うえ〉の【輪郭】〈りんかく〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 頭の角をよく観察してみて！ | 【頭】〈あたま〉の【角】〈つの〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 頭の輪郭をよく観察してみて！ | 【頭】〈あたま〉の【輪郭】〈りんかく〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 顔のふちの毛をよく観察してみて！ | 【顔】〈かお〉のふちの【毛】〈け〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 顔のふちをよく観察してみて！ | 【顔】〈かお〉のふちをよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 顔の縦の模様をよく観察してみて！ | 【顔】〈かお〉の【縦】〈たて〉の【模様】〈もよう〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 顔を囲む白い毛をよく観察してみて！ | 【顔】〈かお〉を【囲】〈かこ〉む【白】〈しろ〉い【毛】〈け〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 首の輪郭をよく観察してみて！ | 【首】〈くび〉の【輪郭】〈りんかく〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| 鼻の両側の溝をよく観察してみて！ | 【鼻】〈はな〉の【両側】〈りょうがわ〉の【溝】〈みぞ〉をよく【観察】〈かんさつ〉してみて！ |  | [ReplicaDrawingScreens.tsx:64](src/replica/ReplicaDrawingScreens.tsx#L64) |
| アオダイショウのからだの曲がりを見て、足りないところを描こう。 | アオダイショウのからだの【曲】〈ま〉がりを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| アオバトのくちばしを見て、足りないところを描こう。 | アオバトのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| アカアシガメの甲羅の模様を見て、足りないところを描こう。 | アカアシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| アカハライモリの尾を見て、足りないところを描こう。 | アカハライモリの【尾】〈お〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| アナホリフクロウの顔のふちを見て、足りないところを描こう。 | アナホリフクロウの【顔】〈かお〉のふちを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| アヒル（コールダック）のくちばしを見て、足りないところを描こう。 | アヒル（コールダック）のくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| イソヒヨドリのくちばしを見て、足りないところを描こう。 | イソヒヨドリのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| イチモンジタナゴの尾びれを見て、足りないところを描こう。 | イチモンジタナゴの【尾】〈お〉びれを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| インドオオコウモリの翼を見て、足りないところを描こう。 | インドオオコウモリの【翼】〈つばさ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| インドホシガメの甲羅の模様を見て、足りないところを描こう。 | インドホシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ウズラの尾羽を見て、足りないところを描こう。 | ウズラの【尾羽】〈おばね〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 | ウズラの【尾羽】〈おは〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| エミューの首の輪郭を見て、足りないところを描こう。 | エミューの【首】〈くび〉の【輪郭】〈りんかく〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| エロンガータリクガメの甲羅の模様を見て、足りないところを描こう。 | エロンガータリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| オオサンショウウオの尾を見て、足りないところを描こう。 | オオサンショウウオの【尾】〈お〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| オオバタンのくちばしを見て、足りないところを描こう。 | オオバタンのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| オオヤマネコの耳を見て、足りないところを描こう。 | オオヤマネコの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| オカヨシガモのくちばしを見て、足りないところを描こう。 | オカヨシガモのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| オシドリのくちばしを見て、足りないところを描こう。 | オシドリのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| カイウサギの耳を見て、足りないところを描こう。 | カイウサギの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| カルガモのくちばしを見て、足りないところを描こう。 | カルガモのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| キンクロハジロのくちばしを見て、足りないところを描こう。 | キンクロハジロのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| クサガメの甲羅の模様を見て、足りないところを描こう。 | クサガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| クロコブチズガメの甲羅の模様を見て、足りないところを描こう。 | クロコブチズガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ケヅメリクガメの甲羅の模様を見て、足りないところを描こう。 | ケヅメリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| サーバルの耳を見て、足りないところを描こう。 | サーバルの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ショウガラゴの耳を見て、足りないところを描こう。 | ショウガラゴの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| シロエリオオヅルのくちばしを見て、足りないところを描こう。 | シロエリオオヅルのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| シロハラのくちばしを見て、足りないところを描こう。 | シロハラのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| シロフクロウの顔のふちを見て、足りないところを描こう。 | シロフクロウの【顔】〈かお〉のふちを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ススガオメンフクロウの顔のふちを見て、足りないところを描こう。 | ススガオメンフクロウの【顔】〈かお〉のふちを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| セマルハコガメの甲羅の模様を見て、足りないところを描こう。 | セマルハコガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| タテガミヤマアラシの背中の針を見て、足りないところを描こう。 | タテガミヤマアラシの【背中】〈せなか〉の【針】〈はり〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| タンチョウのくちばしを見て、足りないところを描こう。 | タンチョウのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| チョウゲンボウのくちばしを見て、足りないところを描こう。 | チョウゲンボウのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| チリーフラミンゴの曲がったくちばしを見て、足りないところを描こう。 | チリーフラミンゴの【曲】〈ま〉がったくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| チンパンジーの耳を見て、足りないところを描こう。 | チンパンジーの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ツシマヤマネコの耳を見て、足りないところを描こう。 | ツシマヤマネコの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| テンジクネズミの耳を見て、足りないところを描こう。 | テンジクネズミの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ニシアフリカコガタワニの口先を見て、足りないところを描こう。 | ニシアフリカコガタワニの【口先】〈くちさき〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ニシキヒルヤモリの尾を見て、足りないところを描こう。 | ニシキヒルヤモリの【尾】〈お〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ニシキマゲクビガメの甲羅の模様を見て、足りないところを描こう。 | ニシキマゲクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ニシニシキガメの甲羅の模様を見て、足りないところを描こう。 | ニシニシキガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ニホンイシガメの甲羅の模様を見て、足りないところを描こう。 | ニホンイシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ニホンキジの尾羽を見て、足りないところを描こう。 | ニホンキジの【尾羽】〈おばね〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 | ニホンキジの【尾羽】〈おは〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ニホンヒキガエルの後ろ足の指を見て、足りないところを描こう。 | ニホンヒキガエルの【後】〈うし〉ろ【足】〈あし〉の【指】〈ゆび〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 | ニホンヒキガエルの【後ろ足】〈うしろあし〉の【指】〈ゆび〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ニホンリスの尾を見て、足りないところを描こう。 | ニホンリスの【尾】〈お〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ハクセキレイのくちばしを見て、足りないところを描こう。 | ハクセキレイのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ハヤブサのくちばしを見て、足りないところを描こう。 | ハヤブサのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| パンケーキリクガメの甲羅の模様を見て、足りないところを描こう。 | パンケーキリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| パンサーカメレオンの巻いた尾を見て、足りないところを描こう。 | パンサーカメレオンの【巻】〈ま〉いた【尾】〈お〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ヒドリガモのくちばしを見て、足りないところを描こう。 | ヒドリガモのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ヒョウモントカゲモドキの尾を見て、足りないところを描こう。 | ヒョウモントカゲモドキの【尾】〈お〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ヒラセガメの甲羅の模様を見て、足りないところを描こう。 | ヒラセガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ヒワコンゴウインコのくちばしを見て、足りないところを描こう。 | ヒワコンゴウインコのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| フタユビナマケモノの前足を見て、足りないところを描こう。 | フタユビナマケモノの【前足】〈まえあし〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| フンボルトペンギンの胸の模様を見て、足りないところを描こう。 | フンボルトペンギンの【胸】〈むね〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ベニイロフラミンゴの曲がったくちばしを見て、足りないところを描こう。 | ベニイロフラミンゴの【曲】〈ま〉がったくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ホウシャガメの甲羅の模様を見て、足りないところを描こう。 | ホウシャガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ホオアカトキのくちばしを見て、足りないところを描こう。 | ホオアカトキのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ホロホロチョウの尾羽を見て、足りないところを描こう。 | ホロホロチョウの【尾羽】〈おばね〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 | ホロホロチョウの【尾羽】〈おは〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ホンドギツネの耳を見て、足りないところを描こう。 | ホンドギツネの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ホンドタヌキの耳を見て、足りないところを描こう。 | ホンドタヌキの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ホンドフクロウの顔のふちを見て、足りないところを描こう。 | ホンドフクロウの【顔】〈かお〉のふちを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ボールニシキヘビのからだの曲がりを見て、足りないところを描こう。 | ボールニシキヘビのからだの【曲】〈ま〉がりを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| マガモのくちばしを見て、足りないところを描こう。 | マガモのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| マッコードナガクビガメの甲羅の模様を見て、足りないところを描こう。 | マッコードナガクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ミゾゴイのくちばしを見て、足りないところを描こう。 | ミゾゴイのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ミドリニシキヘビのからだの曲がりを見て、足りないところを描こう。 | ミドリニシキヘビのからだの【曲】〈ま〉がりを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ムササビの尾を見て、足りないところを描こう。 | ムササビの【尾】〈お〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| メガネフクロウの顔のふちを見て、足りないところを描こう。 | メガネフクロウの【顔】〈かお〉のふちを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| メジロのくちばしを見て、足りないところを描こう。 | メジロのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| モンキヨコクビガメの甲羅の模様を見て、足りないところを描こう。 | モンキヨコクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ユリカモメのくちばしを見て、足りないところを描こう。 | ユリカモメのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ヨシガモのくちばしを見て、足りないところを描こう。 | ヨシガモのくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ヨーロッパフラミンゴの曲がったくちばしを見て、足りないところを描こう。 | ヨーロッパフラミンゴの【曲】〈ま〉がったくちばしを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| レッサースローロリスの耳を見て、足りないところを描こう。 | レッサースローロリスの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| レッサーパンダの耳を見て、足りないところを描こう。 | レッサーパンダの【耳】〈みみ〉を【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |
| ワシミミズクの顔のふちを見て、足りないところを描こう。 | ワシミミズクの【顔】〈かお〉のふちを【見】〈み〉て、【足】〈あし〉りないところを【描】〈か〉こう。 |  | [DrawScreen.tsx:249](src/screens/DrawScreen.tsx#L249) |

## 動物の説明（349 件）

| 表示文字列 | 付け方と読み | 修正前（差分がある場合） | 出典 |
| --- | --- | --- | --- |
| アオダイショウのからだの曲がりを、描いた絵と実物で見くらべてみよう。 | アオダイショウのからだの【曲】〈ま〉がりを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| アオバトのくちばしを、描いた絵と実物で見くらべてみよう。 | アオバトのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| アカアシガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | アカアシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| アカハライモリの尾を、描いた絵と実物で見くらべてみよう。 | アカハライモリの【尾】〈お〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| アナホリフクロウの顔のふちを、描いた絵と実物で見くらべてみよう。 | アナホリフクロウの【顔】〈かお〉のふちを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| アヒル（コールダック）のくちばしを、描いた絵と実物で見くらべてみよう。 | アヒル（コールダック）のくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| イソヒヨドリのくちばしを、描いた絵と実物で見くらべてみよう。 | イソヒヨドリのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| イチモンジタナゴの尾びれを、描いた絵と実物で見くらべてみよう。 | イチモンジタナゴの【尾】〈お〉びれを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| インドオオコウモリの翼を、描いた絵と実物で見くらべてみよう。 | インドオオコウモリの【翼】〈つばさ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| インドホシガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | インドホシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ウズラの尾羽を、描いた絵と実物で見くらべてみよう。 | ウズラの【尾羽】〈おばね〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 | ウズラの【尾羽】〈おは〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| エミューの首の輪郭を、描いた絵と実物で見くらべてみよう。 | エミューの【首】〈くび〉の【輪郭】〈りんかく〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| エロンガータリクガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | エロンガータリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| オオサンショウウオの尾を、描いた絵と実物で見くらべてみよう。 | オオサンショウウオの【尾】〈お〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| オオバタンのくちばしを、描いた絵と実物で見くらべてみよう。 | オオバタンのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| オオヤマネコの耳を、描いた絵と実物で見くらべてみよう。 | オオヤマネコの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| オカヨシガモのくちばしを、描いた絵と実物で見くらべてみよう。 | オカヨシガモのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| オシドリのくちばしを、描いた絵と実物で見くらべてみよう。 | オシドリのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| カイウサギの耳を、描いた絵と実物で見くらべてみよう。 | カイウサギの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| カルガモのくちばしを、描いた絵と実物で見くらべてみよう。 | カルガモのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| キンクロハジロのくちばしを、描いた絵と実物で見くらべてみよう。 | キンクロハジロのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| クサガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | クサガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| クロコブチズガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | クロコブチズガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ケヅメリクガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | ケヅメリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| サーバルの耳を、描いた絵と実物で見くらべてみよう。 | サーバルの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ショウガラゴの耳を、描いた絵と実物で見くらべてみよう。 | ショウガラゴの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| シロエリオオヅルのくちばしを、描いた絵と実物で見くらべてみよう。 | シロエリオオヅルのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| シロハラのくちばしを、描いた絵と実物で見くらべてみよう。 | シロハラのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| シロフクロウの顔のふちを、描いた絵と実物で見くらべてみよう。 | シロフクロウの【顔】〈かお〉のふちを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ススガオメンフクロウの顔のふちを、描いた絵と実物で見くらべてみよう。 | ススガオメンフクロウの【顔】〈かお〉のふちを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| セマルハコガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | セマルハコガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| タテガミヤマアラシの背中の針を、描いた絵と実物で見くらべてみよう。 | タテガミヤマアラシの【背中】〈せなか〉の【針】〈はり〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| タンチョウのくちばしを、描いた絵と実物で見くらべてみよう。 | タンチョウのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| チョウゲンボウのくちばしを、描いた絵と実物で見くらべてみよう。 | チョウゲンボウのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| チリーフラミンゴの曲がったくちばしを、描いた絵と実物で見くらべてみよう。 | チリーフラミンゴの【曲】〈ま〉がったくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| チンパンジーの耳を、描いた絵と実物で見くらべてみよう。 | チンパンジーの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ツシマヤマネコの耳を、描いた絵と実物で見くらべてみよう。 | ツシマヤマネコの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| テンジクネズミの耳を、描いた絵と実物で見くらべてみよう。 | テンジクネズミの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ニシアフリカコガタワニの口先を、描いた絵と実物で見くらべてみよう。 | ニシアフリカコガタワニの【口先】〈くちさき〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ニシキヒルヤモリの尾を、描いた絵と実物で見くらべてみよう。 | ニシキヒルヤモリの【尾】〈お〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ニシキマゲクビガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | ニシキマゲクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ニシニシキガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | ニシニシキガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ニホンイシガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | ニホンイシガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ニホンキジの尾羽を、描いた絵と実物で見くらべてみよう。 | ニホンキジの【尾羽】〈おばね〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 | ニホンキジの【尾羽】〈おは〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ニホンヒキガエルの後ろ足の指を、描いた絵と実物で見くらべてみよう。 | ニホンヒキガエルの【後】〈うし〉ろ【足】〈あし〉の【指】〈ゆび〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 | ニホンヒキガエルの【後ろ足】〈うしろあし〉の【指】〈ゆび〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ニホンリスの尾を、描いた絵と実物で見くらべてみよう。 | ニホンリスの【尾】〈お〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ハクセキレイのくちばしを、描いた絵と実物で見くらべてみよう。 | ハクセキレイのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ハヤブサのくちばしを、描いた絵と実物で見くらべてみよう。 | ハヤブサのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| パンケーキリクガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | パンケーキリクガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| パンサーカメレオンの巻いた尾を、描いた絵と実物で見くらべてみよう。 | パンサーカメレオンの【巻】〈ま〉いた【尾】〈お〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ヒドリガモのくちばしを、描いた絵と実物で見くらべてみよう。 | ヒドリガモのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ヒョウモントカゲモドキの尾を、描いた絵と実物で見くらべてみよう。 | ヒョウモントカゲモドキの【尾】〈お〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ヒラセガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | ヒラセガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ヒワコンゴウインコのくちばしを、描いた絵と実物で見くらべてみよう。 | ヒワコンゴウインコのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| フタユビナマケモノの前足を、描いた絵と実物で見くらべてみよう。 | フタユビナマケモノの【前足】〈まえあし〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| フンボルトペンギンの胸の模様を、描いた絵と実物で見くらべてみよう。 | フンボルトペンギンの【胸】〈むね〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ベニイロフラミンゴの曲がったくちばしを、描いた絵と実物で見くらべてみよう。 | ベニイロフラミンゴの【曲】〈ま〉がったくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ホウシャガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | ホウシャガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ホオアカトキのくちばしを、描いた絵と実物で見くらべてみよう。 | ホオアカトキのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ホロホロチョウの尾羽を、描いた絵と実物で見くらべてみよう。 | ホロホロチョウの【尾羽】〈おばね〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 | ホロホロチョウの【尾羽】〈おは〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ホンドギツネの耳を、描いた絵と実物で見くらべてみよう。 | ホンドギツネの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ホンドタヌキの耳を、描いた絵と実物で見くらべてみよう。 | ホンドタヌキの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ホンドフクロウの顔のふちを、描いた絵と実物で見くらべてみよう。 | ホンドフクロウの【顔】〈かお〉のふちを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ボールニシキヘビのからだの曲がりを、描いた絵と実物で見くらべてみよう。 | ボールニシキヘビのからだの【曲】〈ま〉がりを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| マガモのくちばしを、描いた絵と実物で見くらべてみよう。 | マガモのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| マッコードナガクビガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | マッコードナガクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ミゾゴイのくちばしを、描いた絵と実物で見くらべてみよう。 | ミゾゴイのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ミドリニシキヘビのからだの曲がりを、描いた絵と実物で見くらべてみよう。 | ミドリニシキヘビのからだの【曲】〈ま〉がりを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ムササビの尾を、描いた絵と実物で見くらべてみよう。 | ムササビの【尾】〈お〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| メガネフクロウの顔のふちを、描いた絵と実物で見くらべてみよう。 | メガネフクロウの【顔】〈かお〉のふちを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| メジロのくちばしを、描いた絵と実物で見くらべてみよう。 | メジロのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| モンキヨコクビガメの甲羅の模様を、描いた絵と実物で見くらべてみよう。 | モンキヨコクビガメの【甲羅】〈こうら〉の【模様】〈もよう〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ユリカモメのくちばしを、描いた絵と実物で見くらべてみよう。 | ユリカモメのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ヨシガモのくちばしを、描いた絵と実物で見くらべてみよう。 | ヨシガモのくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ヨーロッパフラミンゴの曲がったくちばしを、描いた絵と実物で見くらべてみよう。 | ヨーロッパフラミンゴの【曲】〈ま〉がったくちばしを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| レッサースローロリスの耳を、描いた絵と実物で見くらべてみよう。 | レッサースローロリスの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| レッサーパンダの耳を、描いた絵と実物で見くらべてみよう。 | レッサーパンダの【耳】〈みみ〉を、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| ワシミミズクの顔のふちを、描いた絵と実物で見くらべてみよう。 | ワシミミズクの【顔】〈かお〉のふちを、【描】〈か〉いた【絵】〈え〉と【実物】〈じつぶつ〉で【見】〈み〉くらべてみよう。 |  | [PhotoReview.tsx:181](src/components/PhotoReview.tsx#L181), [tasks.ts:350](src/content/tasks.ts#L350) |
| うしろ足で立って、まわりを見はるよ。 | うしろ【足】〈あし〉で【立】〈た〉って、まわりを【見】〈み〉はるよ。 |  | [adoptedAnimals.ts:15](src/content/adoptedAnimals.ts#L15) |
| 地面に穴をほって、家族でくらしているよ。 | 【地面】〈じめん〉に【穴】〈あな〉をほって、【家族】〈かぞく〉でくらしているよ。 |  | [adoptedAnimals.ts:15](src/content/adoptedAnimals.ts#L15) |
| 動物の中でいちばん背が高いよ。 | 【動物】〈どうぶつ〉の【中】〈なか〉でいちばん【背】〈せ〉が【高】〈たか〉いよ。 |  | [adoptedAnimals.ts:21](src/content/adoptedAnimals.ts#L21), [zoo-animal-summaries.json:19](src/content/zoo-animal-summaries.json#L19) |
| 長い首で、てきが近づいてくるのを見つけるよ。 | 【長】〈なが〉い【首】〈くび〉で、てきが【近】〈ちか〉づいてくるのを【見】〈み〉つけるよ。 |  | [adoptedAnimals.ts:21](src/content/adoptedAnimals.ts#L21) |
| てきが近づくと、トゲを立てて身を守るよ。 | てきが【近】〈ちか〉づくと、トゲを【立】〈た〉てて【身】〈み〉を【守】〈まも〉るよ。 |  | [adoptedAnimals.ts:27](src/content/adoptedAnimals.ts#L27) |
| 虫やカタツムリなどを食べる鳥だよ。 | 【虫】〈むし〉やカタツムリなどを【食】〈た〉べる【鳥】〈とり〉だよ。 |  | [adoptedAnimals.ts:33](src/content/adoptedAnimals.ts#L33) |
| 高いがけに、仲間といっしょにすを作るよ。 | 【高】〈たか〉いがけに、【仲間】〈なかま〉といっしょにすを【作】〈つく〉るよ。 |  | [adoptedAnimals.ts:33](src/content/adoptedAnimals.ts#L33) |
| お父さんもお母さんも、ひなのお世話をするよ。 | お【父】〈とう〉さんもお【母】〈かあ〉さんも、ひなのお【世話】〈せわ〉をするよ。 | 【お父】〈おとう〉さんも【お母】〈おかあ〉さんも、ひなのお【世話】〈せわ〉をするよ。 | [adoptedAnimals.ts:39](src/content/adoptedAnimals.ts#L39) |
| 何百羽もの大きなむれでくらすことがあるよ。 | 【何百羽】〈なんびゃくわ〉もの【大】〈おお〉きなむれでくらすことがあるよ。 |  | [adoptedAnimals.ts:39](src/content/adoptedAnimals.ts#L39) |
| 曲がったくちばしで、水の中の小さな生き物を食べるよ。 | 【曲】〈ま〉がったくちばしで、【水】〈みず〉の【中】〈なか〉の【小】〈ちい〉さな【生】〈い〉き【物】〈もの〉を【食】〈た〉べるよ。 | 【曲】〈ま〉がったくちばしで、【水】〈みず〉の【中】〈なか〉の【小】〈ちい〉さな【生】〈は〉き【物】〈もの〉を【食】〈た〉べるよ。 | [adoptedAnimals.ts:46](src/content/adoptedAnimals.ts#L46) |
| 湖などの水辺でくらす鳥だよ。 | 【湖】〈みずうみ〉などの【水辺】〈みずべ〉でくらす【鳥】〈とり〉だよ。 |  | [adoptedAnimals.ts:46](src/content/adoptedAnimals.ts#L46) |
| さばくに穴をほって、暑さや寒さをしのぐよ。 | さばくに【穴】〈あな〉をほって、【暑】〈あつ〉さや【寒】〈さむ〉さをしのぐよ。 |  | [adoptedAnimals.ts:52](src/content/adoptedAnimals.ts#L52) |
| 大きな耳から体の熱をにがすよ。 | 【大】〈おお〉きな【耳】〈みみ〉から【体】〈からだ〉の【熱】〈ねつ〉をにがすよ。 |  | [adoptedAnimals.ts:52](src/content/adoptedAnimals.ts#L52), [zoo-animal-summaries.json:59](src/content/zoo-animal-summaries.json#L59) |
| 夜になると、陸に上がって草を食べるよ。 | 【夜】〈よる〉になると、【陸】〈りく〉に【上】〈あ〉がって【草】〈くさ〉を【食】〈た〉べるよ。 | 【夜】〈よる〉になると、【陸】〈りく〉に【上】〈うえ〉がって【草】〈くさ〉を【食】〈た〉べるよ。 | [adoptedAnimals.ts:58](src/content/adoptedAnimals.ts#L58) |
| 昼は水の中や水辺でゆっくり休むよ。 | 【昼】〈ひる〉は【水】〈みず〉の【中】〈なか〉や【水辺】〈みずべ〉でゆっくり【休】〈やす〉むよ。 |  | [adoptedAnimals.ts:58](src/content/adoptedAnimals.ts#L58) |
| 1日に40〜50キログラムもの食べものを食べるよ。 | 1【日】〈にち〉に40〜50キログラムもの【食】〈た〉べものを【食】〈た〉べるよ。 | 1【日】〈ひ〉に40〜50キログラムもの【食】〈た〉べものを【食】〈た〉べるよ。 | [adoptedAnimals.ts:64](src/content/adoptedAnimals.ts#L64) |
| 長い鼻を上手に使って、草や木の葉を食べるよ。 | 【長】〈なが〉い【鼻】〈はな〉を【上手】〈じょうず〉に【使】〈つか〉って、【草】〈くさ〉や【木】〈こ〉の【葉】〈は〉を【食】〈た〉べるよ。 | 【長】〈なが〉い【鼻】〈はな〉を【上手】〈じょうず〉に【使】〈つか〉って、【草】〈くさ〉や【木の葉】〈このは〉を【食】〈た〉べるよ。 | [adoptedAnimals.ts:64](src/content/adoptedAnimals.ts#L64) |
| 木の葉やくだもの、水草などを食べるよ。 | 【木】〈こ〉の【葉】〈は〉やくだもの、【水草】〈みずくさ〉などを【食】〈た〉べるよ。 | 【木の葉】〈このは〉やくだもの、【水草】〈みずくさ〉などを【食】〈た〉べるよ。 | [adoptedAnimals.ts:70](src/content/adoptedAnimals.ts#L70) |
| 鼻を水の上に出して、上手に泳ぐことができるよ。 | 【鼻】〈はな〉を【水】〈みず〉の【上】〈うえ〉に【出】〈だ〉して、【上手】〈じょうず〉に【泳】〈およ〉ぐことができるよ。 | 【鼻】〈はな〉を【水の上】〈みずのうえ〉に【出】〈で〉して、【上手】〈じょうず〉に【泳】〈およ〉ぐことができるよ。 | [adoptedAnimals.ts:70](src/content/adoptedAnimals.ts#L70) |
| 岩のすきまや穴で、仲間とくらしているよ。 | 【岩】〈いわ〉のすきまや【穴】〈あな〉で、【仲間】〈なかま〉とくらしているよ。 |  | [adoptedAnimals.ts:76](src/content/adoptedAnimals.ts#L76) |
| 日なたぼっこをして、体をあたためるよ。 | 【日】〈ひ〉なたぼっこをして、【体】〈からだ〉をあたためるよ。 | 【日なた】〈ひなた〉ぼっこをして、【体】〈からだ〉をあたためるよ。 | [adoptedAnimals.ts:76](src/content/adoptedAnimals.ts#L76) |
| オスはおしりも赤や青、むらさき色になるよ。 | オスはおしりも【赤】〈あか〉や【青】〈あお〉、むらさき【色】〈いろ〉になるよ。 |  | [adoptedAnimals.ts:82](src/content/adoptedAnimals.ts#L82) |
| 大人になると、鼻が赤く、ほっぺたが青くなるよ。 | 【大人】〈おとな〉になると、【鼻】〈はな〉が【赤】〈あか〉く、ほっぺたが【青】〈あお〉くなるよ。 |  | [adoptedAnimals.ts:82](src/content/adoptedAnimals.ts#L82) |
| 手や足の先の毛が白っぽいサルだよ。 | 【手】〈て〉や【足】〈あし〉の【先】〈さき〉の【毛】〈け〉が【白】〈しろ〉っぽいサルだよ。 |  | [adoptedAnimals.ts:88](src/content/adoptedAnimals.ts#L88) |
| 長いうでを使って、木のえだからえだへわたるよ。 | 【長】〈なが〉いうでを【使】〈つか〉って、【木】〈き〉のえだからえだへわたるよ。 |  | [adoptedAnimals.ts:88](src/content/adoptedAnimals.ts#L88) |
| キツネににた顔と、しましまのしっぽが特徴だよ。 | キツネににた【顔】〈かお〉と、しましまのしっぽが【特徴】〈とくちょう〉だよ。 |  | [adoptedAnimals.ts:94](src/content/adoptedAnimals.ts#L94) |
| 両うでを広げて、日なたぼっこをするよ。 | 【両】〈りょう〉うでを【広】〈ひろ〉げて、【日】〈ひ〉なたぼっこをするよ。 | 【両】〈りょう〉うでを【広】〈ひろ〉げて、【日なた】〈ひなた〉ぼっこをするよ。 | [adoptedAnimals.ts:94](src/content/adoptedAnimals.ts#L94) |
| 体は大きいけれど、おだやかな動物だよ。 | 【体】〈からだ〉は【大】〈おお〉きいけれど、おだやかな【動物】〈どうぶつ〉だよ。 |  | [adoptedAnimals.ts:100](src/content/adoptedAnimals.ts#L100) |
| 大人のオスは、せなかの毛が銀色になるよ。 | 【大人】〈おとな〉のオスは、せなかの【毛】〈け〉が【銀】〈ぎん〉【色】〈いろ〉になるよ。 |  | [adoptedAnimals.ts:100](src/content/adoptedAnimals.ts#L100) |
| 手先がとても器用で、道具を使うこともあるよ。 | 【手】〈て〉【先】〈さき〉がとても【器用】〈きよう〉で、【道具】〈どうぐ〉を【使】〈つか〉うこともあるよ。 |  | [adoptedAnimals.ts:106](src/content/adoptedAnimals.ts#L106) |
| 長いしっぽで物をつかむことができるよ。 | 【長】〈なが〉いしっぽで【物】〈もの〉をつかむことができるよ。 |  | [adoptedAnimals.ts:106](src/content/adoptedAnimals.ts#L106) |
| ニホンザルににているけれど、しっぽが長いよ。 | ニホンザルににているけれど、しっぽが【長】〈なが〉いよ。 |  | [adoptedAnimals.ts:112](src/content/adoptedAnimals.ts#L112) |
| 木の上や地面で、くだものや虫を食べるよ。 | 【木】〈き〉の【上】〈うえ〉や【地面】〈じめん〉で、くだものや【虫】〈むし〉を【食】〈た〉べるよ。 |  | [adoptedAnimals.ts:112](src/content/adoptedAnimals.ts#L112) |
| 前足の大きなつめで、地面に穴をほるよ。 | 【前足】〈まえあし〉の【大】〈おお〉きなつめで、【地面】〈じめん〉に【穴】〈あな〉をほるよ。 |  | [adoptedAnimals.ts:118](src/content/adoptedAnimals.ts#L118) |
| 昼は穴の中で休み、夜になると活動するよ。 | 【昼】〈ひる〉は【穴】〈あな〉の【中】〈なか〉で【休】〈やす〉み、【夜】〈よる〉になると【活動】〈かつどう〉するよ。 |  | [adoptedAnimals.ts:118](src/content/adoptedAnimals.ts#L118) |
| 冬は岩の穴や木の穴でねむってすごすよ。 | 【冬】〈ふゆ〉は【岩】〈いわ〉の【穴】〈あな〉や【木】〈き〉の【穴】〈あな〉でねむってすごすよ。 |  | [adoptedAnimals.ts:124](src/content/adoptedAnimals.ts#L124) |
| 木の実やくだもの、虫や魚などを食べるよ。 | 【木】〈こ〉の【実】〈み〉やくだもの、【虫】〈むし〉や【魚】〈さかな〉などを【食】〈た〉べるよ。 | 【木の実】〈このみ〉やくだもの、【虫】〈むし〉や【魚】〈さかな〉などを【食】〈た〉べるよ。 | [adoptedAnimals.ts:124](src/content/adoptedAnimals.ts#L124) |
| オスの角は毎年春に落ち、新しい角が生えるよ。 | オスの【角】〈つの〉は【毎年】〈まいとし〉【春】〈はる〉に【落】〈お〉ち、【新】〈あたら〉しい【角】〈つの〉が【生】〈は〉えるよ。 |  | [adoptedAnimals.ts:130](src/content/adoptedAnimals.ts#L130) |
| 夏には体に白いもようがあり、冬には消えるよ。 | 【夏】〈なつ〉には【体】〈からだ〉に【白】〈しろ〉いもようがあり、【冬】〈ふゆ〉には【消】〈き〉えるよ。 |  | [adoptedAnimals.ts:130](src/content/adoptedAnimals.ts#L130) |
| 足が短く、草や木のしげみを通るのが得意だよ。 | 【足】〈あし〉が【短】〈みじか〉く、【草】〈くさ〉や【木】〈き〉のしげみを【通】〈とお〉るのが【得意】〈とくい〉だよ。 |  | [adoptedAnimals.ts:136](src/content/adoptedAnimals.ts#L136) |
| 足の指の間に水かきがあり、泳ぐのも上手だよ。 | 【足】〈あし〉の【指】〈ゆび〉の【間】〈あいだ〉に【水】〈みず〉かきがあり、【泳】〈およ〉ぐのも【上手】〈じょうず〉だよ。 | 【足】〈あし〉の【指】〈ゆび〉の【間】〈ま〉に【水】〈みず〉かきがあり、【泳】〈およ〉ぐのも【上手】〈じょうず〉だよ。 | [adoptedAnimals.ts:136](src/content/adoptedAnimals.ts#L136) |
| およそ6000年前から人にかわれてきたといわれているよ。 | およそ6000【年】〈ねん〉【前】〈まえ〉から【人】〈ひと〉にかわれてきたといわれているよ。 |  | [adoptedAnimals.ts:142](src/content/adoptedAnimals.ts#L142) |
| ウマよりもじょうぶで、きびしい場所でもくらせるよ。 | ウマよりもじょうぶで、きびしい【場所】〈ばしょ〉でもくらせるよ。 |  | [adoptedAnimals.ts:142](src/content/adoptedAnimals.ts#L142) |
| ヒツジは毛が自然に生えかわらないので、年に1回毛をかるよ。 | ヒツジは【毛】〈け〉が【自然】〈しぜん〉に【生】〈は〉えかわらないので、【年】〈ねん〉に1【回】〈かい〉【毛】〈け〉をかるよ。 |  | [adoptedAnimals.ts:149](src/content/adoptedAnimals.ts#L149) |
| ヤギは山でくらすのに向いている動物だよ。 | ヤギは【山】〈やま〉でくらすのに【向】〈む〉いている【動物】〈どうぶつ〉だよ。 |  | [adoptedAnimals.ts:149](src/content/adoptedAnimals.ts#L149) |
| 大きな目を持ち、夜に活動する小さなサルだよ。 | 【大】〈おお〉きな【目】〈め〉を【持】〈も〉ち、【夜】〈よる〉に【活動】〈かつどう〉する【小】〈ちい〉さなサルだよ。 |  | [adoptedAnimals.ts:155](src/content/adoptedAnimals.ts#L155) |
| 小さな体でも、2メートルほどジャンプできるよ。 | 【小】〈ちい〉さな【体】〈からだ〉でも、2メートルほどジャンプできるよ。 |  | [adoptedAnimals.ts:155](src/content/adoptedAnimals.ts#L155) |
| 動きはゆっくりだけど、泳ぐのは得意だよ。 | 【動】〈うご〉きはゆっくりだけど、【泳】〈およ〉ぐのは【得意】〈とくい〉だよ。 | 【動き】〈うごき〉はゆっくりだけど、【泳】〈およ〉ぐのは【得意】〈とくい〉だよ。 | [adoptedAnimals.ts:161](src/content/adoptedAnimals.ts#L161) |
| 長いつめで木のえだにぶら下がってくらすよ。 | 【長】〈なが〉いつめで【木】〈き〉のえだにぶら【下】〈さ〉がってくらすよ。 | 【長】〈なが〉いつめで【木】〈き〉のえだに【ぶら下】〈ぶらさ〉がってくらすよ。 | [adoptedAnimals.ts:161](src/content/adoptedAnimals.ts#L161) |
| 冬になると、足のうらにも長い毛が生えるよ。 | 【冬】〈ふゆ〉になると、【足】〈あし〉のうらにも【長】〈なが〉い【毛】〈け〉が【生】〈は〉えるよ。 |  | [adoptedAnimals.ts:167](src/content/adoptedAnimals.ts#L167) |
| 足が雪にしずみにくくなり、雪の上を歩けるよ。 | 【足】〈あし〉が【雪】〈ゆき〉にしずみにくくなり、【雪】〈ゆき〉の【上】〈うえ〉を【歩】〈ある〉けるよ。 |  | [adoptedAnimals.ts:167](src/content/adoptedAnimals.ts#L167) |
| すむ場所がへるなどして、数が少なくなっているよ。 | すむ【場所】〈ばしょ〉がへるなどして、【数】〈かず〉が【少】〈すく〉なくなっているよ。 |  | [adoptedAnimals.ts:173](src/content/adoptedAnimals.ts#L173) |
| 長崎県のつしまにだけすんでいる野生のネコだよ。 | 【長崎】〈ながさき〉【県】〈けん〉のつしまにだけすんでいる【野生】〈やせい〉のネコだよ。 |  | [adoptedAnimals.ts:173](src/content/adoptedAnimals.ts#L173) |
| 細くて長い足と、大きな耳が特徴のネコだよ。 | 【細】〈ほそ〉くて【長】〈なが〉い【足】〈あし〉と、【大】〈おお〉きな【耳】〈みみ〉が【特徴】〈とくちょう〉のネコだよ。 |  | [adoptedAnimals.ts:179](src/content/adoptedAnimals.ts#L179) |
| 走るのが速く、ジャンプや木のぼりも得意だよ。 | 【走】〈はし〉るのが【速】〈はや〉く、ジャンプや【木】〈き〉のぼりも【得意】〈とくい〉だよ。 |  | [adoptedAnimals.ts:179](src/content/adoptedAnimals.ts#L179) |
| つばさを広げると、最大で1.5メートルにもなるよ。 | つばさを【広】〈ひろ〉げると、【最大】〈さいだい〉で1.5メートルにもなるよ。 | つばさを【広】〈ひろ〉げると、【最】〈もっと〉【大】〈おお〉で1.5メートルにもなるよ。 | [adoptedAnimals.ts:185](src/content/adoptedAnimals.ts#L185) |
| 昼は木にぶら下がり、夜はくだものをさがすよ。 | 【昼】〈ひる〉は【木】〈き〉にぶら【下】〈さ〉がり、【夜】〈よる〉はくだものをさがすよ。 | 【昼】〈ひる〉は【木】〈き〉に【ぶら下】〈ぶらさ〉がり、【夜】〈よる〉はくだものをさがすよ。 | [adoptedAnimals.ts:185](src/content/adoptedAnimals.ts#L185) |
| 木のぼりが得意で、木の上でよく昼ねをするよ。 | 【木】〈き〉のぼりが【得意】〈とくい〉で、【木】〈き〉の【上】〈うえ〉でよく【昼】〈ひる〉ねをするよ。 |  | [adoptedAnimals.ts:191](src/content/adoptedAnimals.ts#L191) |
| 竹の葉やタケノコをよく食べるよ。 | 【竹】〈たけ〉の【葉】〈は〉やタケノコをよく【食】〈た〉べるよ。 |  | [adoptedAnimals.ts:191](src/content/adoptedAnimals.ts#L191) |
| 成長した個体では鼻の両側に盛り上がった溝が見られます。顔の色は年齢や性別でも異なります。 | 【成長】〈せいちょう〉した【個体】〈こたい〉では【鼻】〈はな〉の【両側】〈りょうがわ〉に【盛】〈も〉り【上】〈あ〉がった【溝】〈みぞ〉が【見】〈み〉られます。【顔】〈かお〉の【色】〈いろ〉は【年齢】〈ねんれい〉や【性別】〈せいべつ〉でも【異】〈こと〉なります。 | 【成長】〈せいちょう〉した【個体】〈こたい〉では【鼻】〈はな〉の【両側】〈りょうがわ〉に【盛り上】〈もりあ〉がった【溝】〈みぞ〉が【見】〈み〉られます。【顔】〈かお〉の【色】〈いろ〉は【年齢】〈ねんれい〉や【性別】〈せいべつ〉でも【異】〈こと〉なります。 | [groups.ts:28](src/content/groups.ts#L28) |
| 長い腕で枝から枝へ移動します。地上では両腕でバランスをとります。 | 【長】〈なが〉い【腕】〈うで〉で【枝】〈えだ〉から【枝】〈えだ〉へ【移動】〈いどう〉します。【地上】〈ちじょう〉では【両】〈りょう〉【腕】〈うで〉でバランスをとります。 |  | [groups.ts:37](src/content/groups.ts#L37) |
| 尾の輪模様が名前の由来です。目のまわりの模様の生態的な働きは、今回参照した公式図鑑では確認できていません。 | 【尾】〈お〉の【輪模様】〈わもよう〉が【名前】〈なまえ〉の【由来】〈ゆらい〉です。【目】〈め〉のまわりの【模様】〈もよう〉の【生態】〈せいたい〉【的】〈てき〉な【働】〈はたら〉きは、【今回】〈こんかい〉【参照】〈さんしょう〉した【公式】〈こうしき〉【図鑑】〈ずかん〉では【確認】〈かくにん〉できていません。 | 【尾】〈お〉の【輪模様】〈わもよう〉が【名前】〈なまえ〉の【由来】〈ゆらい〉です。【目】〈め〉のまわりの【模様】〈もよう〉の【生態】〈せいたい〉【的】〈てき〉な【働き】〈はたらき〉は、【今回】〈こんかい〉【参照】〈さんしょう〉した【公式】〈こうしき〉【図鑑】〈ずかん〉では【確認】〈かくにん〉できていません。 | [groups.ts:46](src/content/groups.ts#L46) |
| ヤギの横長の瞳孔の先行体験です。ヒツジについては個別のお手本と解説を確認中です。 | ヤギの【横長】〈よこなが〉の【瞳孔】〈どうこう〉の【先行】〈せんこう〉【体験】〈たいけん〉です。ヒツジについては【個別】〈こべつ〉のお【手本】〈てほん〉と【解説】〈かいせつ〉を【確認】〈かくにん〉【中】〈ちゅう〉です。 | ヤギの【横長】〈よこなが〉の【瞳孔】〈どうこう〉の【先行】〈せんこう〉【体験】〈たいけん〉です。ヒツジについては【個別】〈こべつ〉の【お手本】〈おてほん〉と【解説】〈かいせつ〉を【確認】〈かくにん〉【中】〈なか〉です。 | [groups.ts:55](src/content/groups.ts#L55) |
| 長い鼻は上唇と鼻が伸びたもので、食べ物を取るときに器用に使います。 | 【長】〈なが〉い【鼻】〈はな〉は【上唇】〈うわくちびる〉と【鼻】〈はな〉が【伸】〈の〉びたもので、【食】〈た〉べ【物】〈もの〉を【取】〈と〉るときに【器用】〈きよう〉に【使】〈つか〉います。 | 【長】〈なが〉い【鼻】〈はな〉は【上唇】〈うわくちびる〉と【鼻】〈はな〉が【伸】〈の〉びたもので、【食べ物】〈たべもの〉を【取】〈と〉るときに【器用】〈きよう〉に【使】〈つか〉います。 | [groups.ts:64](src/content/groups.ts#L64) |
| 尾でものをつかみ、自分の体重を支えることができます。 | 【尾】〈お〉でものをつかみ、【自分】〈じぶん〉の【体重】〈たいじゅう〉を【支】〈ささ〉えることができます。 |  | [groups.ts:73](src/content/groups.ts#L73) |
| 樹上と地上の両方で生活し、母系の群れを作ります。尻の特徴の生態的な働きは今回の公式図鑑では未確認です。 | 【樹上】〈じゅじょう〉と【地上】〈ちじょう〉の【両方】〈りょうほう〉で【生活】〈せいかつ〉し、【母系】〈ぼけい〉の【群】〈む〉れを【作】〈つく〉ります。【尻】〈しり〉の【特徴】〈とくちょう〉の【生態】〈せいたい〉【的】〈てき〉な【働】〈はたら〉きは【今回】〈こんかい〉の【公式】〈こうしき〉【図鑑】〈ずかん〉では【未確認】〈みかくにん〉です。 | 【樹】〈き〉【上】〈うえ〉と【地上】〈ちじょう〉の【両方】〈りょうほう〉で【生活】〈せいかつ〉し、【母系】〈ぼけい〉の【群】〈む〉れを【作】〈つく〉ります。【尻】〈しり〉の【特徴】〈とくちょう〉の【生態】〈せいたい〉【的】〈てき〉な【働き】〈はたらき〉は【今回】〈こんかい〉の【公式】〈こうしき〉【図鑑】〈ずかん〉では【未確認】〈みかくにん〉です。 | [groups.ts:82](src/content/groups.ts#L82) |
| 前足の発達した爪で巣穴を掘ります。顔の模様の働きについては確認中です。 | 【前足】〈まえあし〉の【発達】〈はったつ〉した【爪】〈つめ〉で【巣穴】〈すあな〉を【掘】〈ほ〉ります。【顔】〈かお〉の【模様】〈もよう〉の【働】〈はたら〉きについては【確認】〈かくにん〉【中】〈ちゅう〉です。 | 【前足】〈まえあし〉の【発達】〈はったつ〉した【爪】〈つめ〉で【巣穴】〈すあな〉を【掘】〈ほ〉ります。【顔】〈かお〉の【模様】〈もよう〉の【働き】〈はたらき〉については【確認】〈かくにん〉【中】〈なか〉です。 | [groups.ts:91](src/content/groups.ts#L91) |
| 対象となる種と京都市動物園の現在の掲載を確認中です。ひづめの形や働きのお手本・解説は未確認です。 | 【対象】〈たいしょう〉となる【種】〈しゅ〉と【京都市】〈きょうとし〉【動物園】〈どうぶつえん〉の【現在】〈げんざい〉の【掲載】〈けいさい〉を【確認】〈かくにん〉【中】〈ちゅう〉です。ひづめの【形】〈かたち〉や【働】〈はたら〉きのお【手本】〈てほん〉・【解説】〈かいせつ〉は【未確認】〈みかくにん〉です。 | 【対象】〈たいしょう〉となる【種】〈しゅ〉と【京都市】〈きょうとし〉【動物園】〈どうぶつえん〉の【現在】〈げんざい〉の【掲載】〈けいさい〉を【確認】〈かくにん〉【中】〈なか〉です。ひづめの【形】〈かたち〉や【働き】〈はたらき〉の【お手本】〈おてほん〉・【解説】〈かいせつ〉は【未確認】〈みかくにん〉です。 | [groups.ts:100](src/content/groups.ts#L100) |
| 現生の動物の中で最も背が高い動物です。指定部位の個別のお手本と解説は確認中です。 | 【現生】〈げんせい〉の【動物】〈どうぶつ〉の【中】〈なか〉で【最】〈もっと〉も【背】〈せ〉が【高】〈たか〉い【動物】〈どうぶつ〉です。【指定】〈してい〉【部位】〈ぶい〉の【個別】〈こべつ〉のお【手本】〈てほん〉と【解説】〈かいせつ〉は【確認】〈かくにん〉【中】〈ちゅう〉です。 | 【現】〈あらわ〉【生】〈は〉の【動物】〈どうぶつ〉の【中】〈なか〉で【最】〈もっと〉も【背】〈せ〉が【高】〈たか〉い【動物】〈どうぶつ〉です。【指定】〈してい〉【部位】〈ぶい〉の【個別】〈こべつ〉の【お手本】〈おてほん〉と【解説】〈かいせつ〉は【確認】〈かくにん〉【中】〈なか〉です。 | [groups.ts:109](src/content/groups.ts#L109) |
| 日中は水中や水辺で休みます。皮膚を乾燥から守るために、陸上で赤い液体を分泌します。 | 【日中】〈にっちゅう〉は【水中】〈すいちゅう〉や【水辺】〈みずべ〉で【休】〈やす〉みます。【皮膚】〈ひふ〉を【乾燥】〈かんそう〉から【守】〈まも〉るために、【陸上】〈りくじょう〉で【赤】〈あか〉い【液体】〈えきたい〉を【分泌】〈ぶんぴつ〉します。 |  | [groups.ts:118](src/content/groups.ts#L118) |
| 砂漠に巣穴を掘り、暑さや冷気を避けます。足と尾の特徴の働きは今回の公式図鑑では未確認です。 | 【砂漠】〈さばく〉に【巣穴】〈すあな〉を【掘】〈ほ〉り、【暑】〈あつ〉さや【冷気】〈れいき〉を【避】〈さ〉けます。【足】〈あし〉と【尾】〈お〉の【特徴】〈とくちょう〉の【働】〈はたら〉きは【今回】〈こんかい〉の【公式】〈こうしき〉【図鑑】〈ずかん〉では【未確認】〈みかくにん〉です。 | 【砂漠】〈さばく〉に【巣穴】〈すあな〉を【掘】〈ほ〉り、【暑】〈あつ〉さや【冷気】〈れいき〉を【避】〈さ〉けます。【足】〈あし〉と【尾】〈お〉の【特徴】〈とくちょう〉の【働き】〈はたらき〉は【今回】〈こんかい〉の【公式】〈こうしき〉【図鑑】〈ずかん〉では【未確認】〈みかくにん〉です。 | [groups.ts:127](src/content/groups.ts#L127) |
| 熱帯雨林に暮らし、多様な植物や昆虫を食べます。頭の形の個体差や働きは確認中です。 | 【熱帯雨林】〈ねったいうりん〉に【暮】〈く〉らし、【多様】〈たよう〉な【植物】〈しょくぶつ〉や【昆虫】〈こんちゅう〉を【食】〈た〉べます。【頭】〈あたま〉の【形】〈かたち〉の【個体差】〈こたいさ〉や【働】〈はたら〉きは【確認】〈かくにん〉【中】〈ちゅう〉です。 | 【熱帯雨林】〈ねったいうりん〉に【暮】〈く〉らし、【多様】〈たよう〉な【植物】〈しょくぶつ〉や【昆虫】〈こんちゅう〉を【食】〈た〉べます。【頭】〈あたま〉の【形】〈かたち〉の【個体差】〈こたいさ〉や【働き】〈はたらき〉は【確認】〈かくにん〉【中】〈なか〉です。 | [groups.ts:136](src/content/groups.ts#L136) |
| アフリカノロバを家畜化して成立したと考えられています。背中の模様の働きは今回の公式図鑑では未確認です。 | アフリカノロバを【家畜】〈かちく〉【化】〈か〉して【成立】〈せいりつ〉したと【考】〈かんが〉えられています。【背中】〈せなか〉の【模様】〈もよう〉の【働】〈はたら〉きは【今回】〈こんかい〉の【公式】〈こうしき〉【図鑑】〈ずかん〉では【未確認】〈みかくにん〉です。 | アフリカノロバを【家畜】〈かちく〉【化】〈か〉して【成立】〈せいりつ〉したと【考】〈かんが〉えられています。【背中】〈せなか〉の【模様】〈もよう〉の【働き】〈はたらき〉は【今回】〈こんかい〉の【公式】〈こうしき〉【図鑑】〈ずかん〉では【未確認】〈みかくにん〉です。 | [groups.ts:145](src/content/groups.ts#L145) |
| 地中にトンネルを掘り、家族で暮らします。目のまわりの模様の働きは今回の公式図鑑では未確認です。 | 【地中】〈ちちゅう〉にトンネルを【掘】〈ほ〉り、【家族】〈かぞく〉で【暮】〈く〉らします。【目】〈め〉のまわりの【模様】〈もよう〉の【働】〈はたら〉きは【今回】〈こんかい〉の【公式】〈こうしき〉【図鑑】〈ずかん〉では【未確認】〈みかくにん〉です。 | 【地中】〈ちちゅう〉にトンネルを【掘】〈ほ〉り、【家族】〈かぞく〉で【暮】〈く〉らします。【目】〈め〉のまわりの【模様】〈もよう〉の【働き】〈はたらき〉は【今回】〈こんかい〉の【公式】〈こうしき〉【図鑑】〈ずかん〉では【未確認】〈みかくにん〉です。 | [groups.ts:154](src/content/groups.ts#L154) |
| 園の掲載名はホンシュウジカです。夏毛には白い斑点がありますが、冬毛では斑点が消えます。模様の生態的な働きは確認中です。 | 【園】〈えん〉の【掲載】〈けいさい〉【名】〈めい〉はホンシュウジカです。【夏毛】〈なつげ〉には【白】〈しろ〉い【斑点】〈はんてん〉がありますが、【冬毛】〈ふゆげ〉では【斑点】〈はんてん〉が【消】〈き〉えます。【模様】〈もよう〉の【生態】〈せいたい〉【的】〈てき〉な【働】〈はたら〉きは【確認】〈かくにん〉【中】〈ちゅう〉です。 | 【園】〈えん〉の【掲載】〈けいさい〉【名】〈めい〉はホンシュウジカです。【夏】〈なつ〉【毛】〈け〉には【白】〈しろ〉い【斑点】〈はんてん〉がありますが、【冬】〈ふゆ〉【毛】〈け〉では【斑点】〈はんてん〉が【消】〈き〉えます。【模様】〈もよう〉の【生態】〈せいたい〉【的】〈てき〉な【働き】〈はたらき〉は【確認】〈かくにん〉【中】〈なか〉です。 | [groups.ts:163](src/content/groups.ts#L163) |
| 木の実や果実、昆虫などを食べます。 | 【木】〈こ〉の【実】〈み〉や【果実】〈かじつ〉、【昆虫】〈こんちゅう〉などを【食】〈た〉べます。 | 【木の実】〈このみ〉や【果実】〈かじつ〉、【昆虫】〈こんちゅう〉などを【食】〈た〉べます。 | [groups.ts:172](src/content/groups.ts#L172) |
| 南米の森林や水辺で、葉や果実などを食べます。 | 【南米】〈なんべい〉の【森林】〈しんりん〉や【水辺】〈みずべ〉で、【葉】〈は〉や【果実】〈かじつ〉などを【食】〈た〉べます。 |  | [groups.ts:181](src/content/groups.ts#L181) |
| 岩のすき間を利用し、群れで暮らします。 | 【岩】〈いわ〉のすき【間】〈ま〉を【利用】〈りよう〉し、【群】〈む〉れで【暮】〈く〉らします。 | 【岩】〈いわ〉の【すき間】〈すきま〉を【利用】〈りよう〉し、【群】〈む〉れで【暮】〈く〉らします。 | [groups.ts:190](src/content/groups.ts#L190) |
| 泳ぐことが得意で、指の間には水かきがあります。 | 【泳】〈およ〉ぐことが【得意】〈とくい〉で、【指】〈ゆび〉の【間】〈あいだ〉には【水】〈みず〉かきがあります。 | 【泳】〈およ〉ぐことが【得意】〈とくい〉で、【指】〈ゆび〉の【間】〈ま〉には【水】〈みず〉かきがあります。 | [groups.ts:199](src/content/groups.ts#L199) |
| うしろ足で立ち、まわりを見はります。 | うしろ【足】〈あし〉で【立】〈た〉ち、まわりを【見】〈み〉はります。 |  | [photoReviewSummaries.ts:5](src/content/photoReviewSummaries.ts#L5) |
| 地面に穴をほり、家族でくらします。 | 【地面】〈じめん〉に【穴】〈あな〉をほり、【家族】〈かぞく〉でくらします。 |  | [photoReviewSummaries.ts:6](src/content/photoReviewSummaries.ts#L6) |
| 動物の中でいちばん背が高いです。 | 【動物】〈どうぶつ〉の【中】〈なか〉でいちばん【背】〈せ〉が【高】〈たか〉いです。 |  | [photoReviewSummaries.ts:9](src/content/photoReviewSummaries.ts#L9) |
| 長い首で、てきが近づくのを見つけます。 | 【長】〈なが〉い【首】〈くび〉で、てきが【近】〈ちか〉づくのを【見】〈み〉つけます。 |  | [photoReviewSummaries.ts:10](src/content/photoReviewSummaries.ts#L10) |
| てきが近づくと、トゲを立てて身を守ります。 | てきが【近】〈ちか〉づくと、トゲを【立】〈た〉てて【身】〈み〉を【守】〈まも〉ります。 |  | [photoReviewSummaries.ts:14](src/content/photoReviewSummaries.ts#L14) |
| 虫やカタツムリを食べる鳥です。 | 【虫】〈むし〉やカタツムリを【食】〈た〉べる【鳥】〈とり〉です。 |  | [photoReviewSummaries.ts:17](src/content/photoReviewSummaries.ts#L17) |
| 高いがけに、仲間といっしょにすを作ります。 | 【高】〈たか〉いがけに、【仲間】〈なかま〉といっしょにすを【作】〈つく〉ります。 |  | [photoReviewSummaries.ts:18](src/content/photoReviewSummaries.ts#L18) |
| 何百羽ものむれでくらすことがあります。 | 【何百羽】〈なんびゃくわ〉ものむれでくらすことがあります。 |  | [photoReviewSummaries.ts:21](src/content/photoReviewSummaries.ts#L21) |
| お父さんもお母さんも、ひなのお世話をします。 | お【父】〈とう〉さんもお【母】〈かあ〉さんも、ひなのお【世話】〈せわ〉をします。 | 【お父】〈おとう〉さんも【お母】〈おかあ〉さんも、ひなのお【世話】〈せわ〉をします。 | [photoReviewSummaries.ts:22](src/content/photoReviewSummaries.ts#L22) |
| 湖などの水辺でくらす鳥です。 | 【湖】〈みずうみ〉などの【水辺】〈みずべ〉でくらす【鳥】〈とり〉です。 |  | [photoReviewSummaries.ts:25](src/content/photoReviewSummaries.ts#L25) |
| 曲がったくちばしで、水中の小さな生き物を食べます。 | 【曲】〈ま〉がったくちばしで、【水中】〈すいちゅう〉の【小】〈ちい〉さな【生】〈い〉き【物】〈もの〉を【食】〈た〉べます。 | 【曲】〈ま〉がったくちばしで、【水中】〈すいちゅう〉の【小】〈ちい〉さな【生】〈は〉き【物】〈もの〉を【食】〈た〉べます。 | [photoReviewSummaries.ts:26](src/content/photoReviewSummaries.ts#L26) |
| 大きな耳から体の熱をにがします。 | 【大】〈おお〉きな【耳】〈みみ〉から【体】〈からだ〉の【熱】〈ねつ〉をにがします。 |  | [photoReviewSummaries.ts:29](src/content/photoReviewSummaries.ts#L29) |
| さばくに穴をほり、暑さや寒さをしのぎます。 | さばくに【穴】〈あな〉をほり、【暑】〈あつ〉さや【寒】〈さむ〉さをしのぎます。 |  | [photoReviewSummaries.ts:30](src/content/photoReviewSummaries.ts#L30) |
| 昼は水の中や水辺でゆっくり休みます。 | 【昼】〈ひる〉は【水】〈みず〉の【中】〈なか〉や【水辺】〈みずべ〉でゆっくり【休】〈やす〉みます。 |  | [photoReviewSummaries.ts:33](src/content/photoReviewSummaries.ts#L33) |
| 夜になると、陸に上がって草を食べます。 | 【夜】〈よる〉になると、【陸】〈りく〉に【上】〈あ〉がって【草】〈くさ〉を【食】〈た〉べます。 | 【夜】〈よる〉になると、【陸】〈りく〉に【上】〈うえ〉がって【草】〈くさ〉を【食】〈た〉べます。 | [photoReviewSummaries.ts:34](src/content/photoReviewSummaries.ts#L34) |
| 長い鼻を上手に使って、草や木の葉を食べます。 | 【長】〈なが〉い【鼻】〈はな〉を【上手】〈じょうず〉に【使】〈つか〉って、【草】〈くさ〉や【木】〈こ〉の【葉】〈は〉を【食】〈た〉べます。 | 【長】〈なが〉い【鼻】〈はな〉を【上手】〈じょうず〉に【使】〈つか〉って、【草】〈くさ〉や【木の葉】〈このは〉を【食】〈た〉べます。 | [photoReviewSummaries.ts:37](src/content/photoReviewSummaries.ts#L37) |
| 1日に40〜50キログラムもの食べものを食べます。 | 1【日】〈にち〉に40〜50キログラムもの【食】〈た〉べものを【食】〈た〉べます。 | 1【日】〈ひ〉に40〜50キログラムもの【食】〈た〉べものを【食】〈た〉べます。 | [photoReviewSummaries.ts:38](src/content/photoReviewSummaries.ts#L38) |
| 木の葉やくだもの、水草などを食べます。 | 【木】〈こ〉の【葉】〈は〉やくだもの、【水草】〈みずくさ〉などを【食】〈た〉べます。 | 【木の葉】〈このは〉やくだもの、【水草】〈みずくさ〉などを【食】〈た〉べます。 | [photoReviewSummaries.ts:41](src/content/photoReviewSummaries.ts#L41) |
| 鼻を水の上に出して、上手に泳ぎます。 | 【鼻】〈はな〉を【水】〈みず〉の【上】〈うえ〉に【出】〈だ〉して、【上手】〈じょうず〉に【泳】〈およ〉ぎます。 | 【鼻】〈はな〉を【水の上】〈みずのうえ〉に【出】〈で〉して、【上手】〈じょうず〉に【泳】〈およ〉ぎます。 | [photoReviewSummaries.ts:42](src/content/photoReviewSummaries.ts#L42) |
| 岩のすきまや穴で、仲間とくらします。 | 【岩】〈いわ〉のすきまや【穴】〈あな〉で、【仲間】〈なかま〉とくらします。 |  | [photoReviewSummaries.ts:45](src/content/photoReviewSummaries.ts#L45) |
| 日なたぼっこをして、体をあたためます。 | 【日】〈ひ〉なたぼっこをして、【体】〈からだ〉をあたためます。 | 【日なた】〈ひなた〉ぼっこをして、【体】〈からだ〉をあたためます。 | [photoReviewSummaries.ts:46](src/content/photoReviewSummaries.ts#L46) |
| 大人になると、鼻が赤く、ほっぺたが青くなります。 | 【大人】〈おとな〉になると、【鼻】〈はな〉が【赤】〈あか〉く、ほっぺたが【青】〈あお〉くなります。 |  | [photoReviewSummaries.ts:49](src/content/photoReviewSummaries.ts#L49) |
| オスのおしりは赤や青、むらさき色になります。 | オスのおしりは【赤】〈あか〉や【青】〈あお〉、むらさき【色】〈いろ〉になります。 |  | [photoReviewSummaries.ts:50](src/content/photoReviewSummaries.ts#L50) |
| 手や足の先の毛が白っぽいサルです。 | 【手】〈て〉や【足】〈あし〉の【先】〈さき〉の【毛】〈け〉が【白】〈しろ〉っぽいサルです。 |  | [photoReviewSummaries.ts:53](src/content/photoReviewSummaries.ts#L53) |
| 長いうでで、木のえだからえだへわたります。 | 【長】〈なが〉いうでで、【木】〈き〉のえだからえだへわたります。 |  | [photoReviewSummaries.ts:54](src/content/photoReviewSummaries.ts#L54) |
| キツネににた顔と、しましまのしっぽが特徴です。 | キツネににた【顔】〈かお〉と、しましまのしっぽが【特徴】〈とくちょう〉です。 |  | [photoReviewSummaries.ts:57](src/content/photoReviewSummaries.ts#L57) |
| 両うでを広げて、日なたぼっこをします。 | 【両】〈りょう〉うでを【広】〈ひろ〉げて、【日】〈ひ〉なたぼっこをします。 | 【両】〈りょう〉うでを【広】〈ひろ〉げて、【日なた】〈ひなた〉ぼっこをします。 | [photoReviewSummaries.ts:58](src/content/photoReviewSummaries.ts#L58) |
| 体は大きいけれど、おだやかな動物です。 | 【体】〈からだ〉は【大】〈おお〉きいけれど、おだやかな【動物】〈どうぶつ〉です。 |  | [photoReviewSummaries.ts:61](src/content/photoReviewSummaries.ts#L61) |
| 大人のオスは、せなかの毛が銀色になります。 | 【大人】〈おとな〉のオスは、せなかの【毛】〈け〉が【銀】〈ぎん〉【色】〈いろ〉になります。 |  | [photoReviewSummaries.ts:62](src/content/photoReviewSummaries.ts#L62) |
| 長いしっぽで物をつかめます。 | 【長】〈なが〉いしっぽで【物】〈もの〉をつかめます。 |  | [photoReviewSummaries.ts:65](src/content/photoReviewSummaries.ts#L65) |
| 手先が器用で、道具を使うこともあります。 | 【手】〈て〉【先】〈さき〉が【器用】〈きよう〉で、【道具】〈どうぐ〉を【使】〈つか〉うこともあります。 |  | [photoReviewSummaries.ts:66](src/content/photoReviewSummaries.ts#L66) |
| ニホンザルににていますが、しっぽが長いです。 | ニホンザルににていますが、しっぽが【長】〈なが〉いです。 |  | [photoReviewSummaries.ts:69](src/content/photoReviewSummaries.ts#L69) |
| 木の上や地面で、くだものや虫を食べます。 | 【木】〈き〉の【上】〈うえ〉や【地面】〈じめん〉で、くだものや【虫】〈むし〉を【食】〈た〉べます。 |  | [photoReviewSummaries.ts:70](src/content/photoReviewSummaries.ts#L70) |
| 前足の大きなつめで、地面に穴をほります。 | 【前足】〈まえあし〉の【大】〈おお〉きなつめで、【地面】〈じめん〉に【穴】〈あな〉をほります。 |  | [photoReviewSummaries.ts:73](src/content/photoReviewSummaries.ts#L73) |
| 昼は穴の中で休み、夜になると活動します。 | 【昼】〈ひる〉は【穴】〈あな〉の【中】〈なか〉で【休】〈やす〉み、【夜】〈よる〉になると【活動】〈かつどう〉します。 |  | [photoReviewSummaries.ts:74](src/content/photoReviewSummaries.ts#L74) |
| 木の実やくだもの、虫や魚などを食べます。 | 【木】〈こ〉の【実】〈み〉やくだもの、【虫】〈むし〉や【魚】〈さかな〉などを【食】〈た〉べます。 | 【木の実】〈このみ〉やくだもの、【虫】〈むし〉や【魚】〈さかな〉などを【食】〈た〉べます。 | [photoReviewSummaries.ts:77](src/content/photoReviewSummaries.ts#L77) |
| 冬は岩や木の穴でねむってすごします。 | 【冬】〈ふゆ〉は【岩】〈いわ〉や【木】〈き〉の【穴】〈あな〉でねむってすごします。 |  | [photoReviewSummaries.ts:78](src/content/photoReviewSummaries.ts#L78) |
| 夏には体に白いもようがあり、冬には消えます。 | 【夏】〈なつ〉には【体】〈からだ〉に【白】〈しろ〉いもようがあり、【冬】〈ふゆ〉には【消】〈き〉えます。 |  | [photoReviewSummaries.ts:81](src/content/photoReviewSummaries.ts#L81) |
| オスの角は毎年春に落ち、新しい角が生えます。 | オスの【角】〈つの〉は【毎年】〈まいとし〉【春】〈はる〉に【落】〈お〉ち、【新】〈あたら〉しい【角】〈つの〉が【生】〈は〉えます。 |  | [photoReviewSummaries.ts:82](src/content/photoReviewSummaries.ts#L82) |
| 足が短く、草や木のしげみを通るのが得意です。 | 【足】〈あし〉が【短】〈みじか〉く、【草】〈くさ〉や【木】〈き〉のしげみを【通】〈とお〉るのが【得意】〈とくい〉です。 |  | [photoReviewSummaries.ts:85](src/content/photoReviewSummaries.ts#L85) |
| 足の指の間に水かきがあり、泳ぐのも上手です。 | 【足】〈あし〉の【指】〈ゆび〉の【間】〈あいだ〉に【水】〈みず〉かきがあり、【泳】〈およ〉ぐのも【上手】〈じょうず〉です。 | 【足】〈あし〉の【指】〈ゆび〉の【間】〈ま〉に【水】〈みず〉かきがあり、【泳】〈およ〉ぐのも【上手】〈じょうず〉です。 | [photoReviewSummaries.ts:86](src/content/photoReviewSummaries.ts#L86) |
| およそ6000年前から人にかわれてきたといわれます。 | およそ6000【年】〈ねん〉【前】〈まえ〉から【人】〈ひと〉にかわれてきたといわれます。 |  | [photoReviewSummaries.ts:89](src/content/photoReviewSummaries.ts#L89) |
| ウマよりじょうぶで、きびしい場所でもくらせます。 | ウマよりじょうぶで、きびしい【場所】〈ばしょ〉でもくらせます。 |  | [photoReviewSummaries.ts:90](src/content/photoReviewSummaries.ts#L90) |
| ヤギは山でくらすのに向いています。 | ヤギは【山】〈やま〉でくらすのに【向】〈む〉いています。 |  | [photoReviewSummaries.ts:93](src/content/photoReviewSummaries.ts#L93) |
| ヒツジは毛が自然に生えかわらず、年に1回毛をかります。 | ヒツジは【毛】〈け〉が【自然】〈しぜん〉に【生】〈は〉えかわらず、【年】〈ねん〉に1【回】〈かい〉【毛】〈け〉をかります。 |  | [photoReviewSummaries.ts:94](src/content/photoReviewSummaries.ts#L94) |
| 大きな目を持ち、夜に活動する小さなサルです。 | 【大】〈おお〉きな【目】〈め〉を【持】〈も〉ち、【夜】〈よる〉に【活動】〈かつどう〉する【小】〈ちい〉さなサルです。 |  | [photoReviewSummaries.ts:97](src/content/photoReviewSummaries.ts#L97) |
| 小さな体でも、2メートルほどジャンプできます。 | 【小】〈ちい〉さな【体】〈からだ〉でも、2メートルほどジャンプできます。 |  | [photoReviewSummaries.ts:98](src/content/photoReviewSummaries.ts#L98) |
| 長いつめで木のえだにぶら下がってくらします。 | 【長】〈なが〉いつめで【木】〈き〉のえだにぶら【下】〈さ〉がってくらします。 | 【長】〈なが〉いつめで【木】〈き〉のえだに【ぶら下】〈ぶらさ〉がってくらします。 | [photoReviewSummaries.ts:101](src/content/photoReviewSummaries.ts#L101) |
| 動きはゆっくりですが、泳ぐのは得意です。 | 【動】〈うご〉きはゆっくりですが、【泳】〈およ〉ぐのは【得意】〈とくい〉です。 | 【動き】〈うごき〉はゆっくりですが、【泳】〈およ〉ぐのは【得意】〈とくい〉です。 | [photoReviewSummaries.ts:102](src/content/photoReviewSummaries.ts#L102) |
| 冬になると、足のうらにも長い毛が生えます。 | 【冬】〈ふゆ〉になると、【足】〈あし〉のうらにも【長】〈なが〉い【毛】〈け〉が【生】〈は〉えます。 |  | [photoReviewSummaries.ts:105](src/content/photoReviewSummaries.ts#L105) |
| 足が雪にしずみにくく、雪の上を歩けます。 | 【足】〈あし〉が【雪】〈ゆき〉にしずみにくく、【雪】〈ゆき〉の【上】〈うえ〉を【歩】〈ある〉けます。 |  | [photoReviewSummaries.ts:106](src/content/photoReviewSummaries.ts#L106) |
| 長崎県のつしまにだけすんでいる野生のネコです。 | 【長崎】〈ながさき〉【県】〈けん〉のつしまにだけすんでいる【野生】〈やせい〉のネコです。 |  | [photoReviewSummaries.ts:109](src/content/photoReviewSummaries.ts#L109) |
| すむ場所がへるなどして、数が少なくなっています。 | すむ【場所】〈ばしょ〉がへるなどして、【数】〈かず〉が【少】〈すく〉なくなっています。 |  | [photoReviewSummaries.ts:110](src/content/photoReviewSummaries.ts#L110) |
| 細くて長い足と、大きな耳が特徴のネコです。 | 【細】〈ほそ〉くて【長】〈なが〉い【足】〈あし〉と、【大】〈おお〉きな【耳】〈みみ〉が【特徴】〈とくちょう〉のネコです。 |  | [photoReviewSummaries.ts:113](src/content/photoReviewSummaries.ts#L113) |
| 走るのが速く、ジャンプや木のぼりも得意です。 | 【走】〈はし〉るのが【速】〈はや〉く、ジャンプや【木】〈き〉のぼりも【得意】〈とくい〉です。 |  | [photoReviewSummaries.ts:114](src/content/photoReviewSummaries.ts#L114) |
| つばさを広げると、最大で1.5メートルにもなります。 | つばさを【広】〈ひろ〉げると、【最大】〈さいだい〉で1.5メートルにもなります。 | つばさを【広】〈ひろ〉げると、【最】〈もっと〉【大】〈おお〉で1.5メートルにもなります。 | [photoReviewSummaries.ts:117](src/content/photoReviewSummaries.ts#L117) |
| 昼は木にぶら下がり、夜はくだものをさがします。 | 【昼】〈ひる〉は【木】〈き〉にぶら【下】〈さ〉がり、【夜】〈よる〉はくだものをさがします。 | 【昼】〈ひる〉は【木】〈き〉に【ぶら下】〈ぶらさ〉がり、【夜】〈よる〉はくだものをさがします。 | [photoReviewSummaries.ts:118](src/content/photoReviewSummaries.ts#L118) |
| 竹の葉やタケノコをよく食べます。 | 【竹】〈たけ〉の【葉】〈は〉やタケノコをよく【食】〈た〉べます。 |  | [photoReviewSummaries.ts:121](src/content/photoReviewSummaries.ts#L121) |
| 木のぼりが得意で、木の上でよく昼ねをします。 | 【木】〈き〉のぼりが【得意】〈とくい〉で、【木】〈き〉の【上】〈うえ〉でよく【昼】〈ひる〉ねをします。 |  | [photoReviewSummaries.ts:122](src/content/photoReviewSummaries.ts#L122) |
| 足のうらにも毛が生えているよ。 | 【足】〈あし〉のうらにも【毛】〈け〉が【生】〈は〉えているよ。 |  | [zoo-animal-summaries.json:14](src/content/zoo-animal-summaries.json#L14) |
| 耳から体の熱をにがすよ。 | 【耳】〈みみ〉から【体】〈からだ〉の【熱】〈ねつ〉をにがすよ。 |  | [zoo-animal-summaries.json:15](src/content/zoo-animal-summaries.json#L15) |
| なかまと群れをつくるよ。 | なかまと【群】〈む〉れをつくるよ。 |  | [zoo-animal-summaries.json:37](src/content/zoo-animal-summaries.json#L37) |
| 石で木の実を割ることがあるよ。 | 【石】〈いし〉で【木】〈こ〉の【実】〈み〉を【割】〈わ〉ることがあるよ。 | 【石】〈いし〉で【木の実】〈このみ〉を【割】〈われ〉ることがあるよ。 | [zoo-animal-summaries.json:38](src/content/zoo-animal-summaries.json#L38) |
| モルモットとも呼ばれているよ。 | モルモットとも【呼】〈よ〉ばれているよ。 |  | [zoo-animal-summaries.json:45](src/content/zoo-animal-summaries.json#L45) |
| 生まれたときから毛があるよ。 | 【生】〈う〉まれたときから【毛】〈け〉があるよ。 | 【生まれ】〈うまれ〉たときから【毛】〈け〉があるよ。 | [zoo-animal-summaries.json:46](src/content/zoo-animal-summaries.json#L46) |
| 木の上で過ごすことが多いよ。 | 【木】〈き〉の【上】〈うえ〉で【過】〈す〉ごすことが【多】〈おお〉いよ。 |  | [zoo-animal-summaries.json:52](src/content/zoo-animal-summaries.json#L52) |
| 冬は耳の先に毛のふさができるよ。 | 【冬】〈ふゆ〉は【耳】〈みみ〉の【先】〈さき〉に【毛】〈け〉のふさができるよ。 |  | [zoo-animal-summaries.json:53](src/content/zoo-animal-summaries.json#L53) |
| 夕方や明け方によく動くよ。 | 【夕方】〈ゆうがた〉や【明】〈あ〉け【方】〈がた〉によく【動】〈うご〉くよ。 | 【夕方】〈ゆうがた〉や【明け方】〈あけがた〉によく【動】〈うご〉くよ。 | [zoo-animal-summaries.json:70](src/content/zoo-animal-summaries.json#L70) |
| 耳や鼻を使ってえものを見つけるよ。 | 【耳】〈みみ〉や【鼻】〈はな〉を【使】〈つか〉ってえものを【見】〈み〉つけるよ。 |  | [zoo-animal-summaries.json:71](src/content/zoo-animal-summaries.json#L71) |
| 夜に虫や木の実などを食べるよ。 | 【夜】〈よる〉に【虫】〈むし〉や【木】〈こ〉の【実】〈み〉などを【食】〈た〉べるよ。 | 【夜】〈よる〉に【虫】〈むし〉や【木の実】〈このみ〉などを【食】〈た〉べるよ。 | [zoo-animal-summaries.json:74](src/content/zoo-animal-summaries.json#L74) |
| イヌの仲間だけど木に登れるよ。 | イヌの【仲間】〈なかま〉だけど【木】〈き〉に【登】〈のぼ〉れるよ。 |  | [zoo-animal-summaries.json:75](src/content/zoo-animal-summaries.json#L75) |
| 皮を広げて木の間をすべるよ。 | 【皮】〈かわ〉を【広】〈ひろ〉げて【木】〈こ〉の【間】〈ま〉をすべるよ。 | 【皮】〈かわ〉を【広】〈ひろ〉げて【木の間】〈このま〉をすべるよ。 | [zoo-animal-summaries.json:86](src/content/zoo-animal-summaries.json#L86) |
| 夜に木の実や葉などを食べるよ。 | 【夜】〈よる〉に【木】〈こ〉の【実】〈み〉や【葉】〈は〉などを【食】〈た〉べるよ。 | 【夜】〈よる〉に【木の実】〈このみ〉や【葉】〈は〉などを【食】〈た〉べるよ。 | [zoo-animal-summaries.json:87](src/content/zoo-animal-summaries.json#L87) |
| 目が大きく、しっぽはほぼないよ。 | 【目】〈め〉が【大】〈おお〉きく、しっぽはほぼないよ。 |  | [zoo-animal-summaries.json:92](src/content/zoo-animal-summaries.json#L92) |
| 夜に木の上で食べ物をさがすよ。 | 【夜】〈よる〉に【木】〈き〉の【上】〈うえ〉で【食】〈た〉べ【物】〈もの〉をさがすよ。 | 【夜】〈よる〉に【木】〈き〉の【上】〈うえ〉で【食べ物】〈たべもの〉をさがすよ。 | [zoo-animal-summaries.json:93](src/content/zoo-animal-summaries.json#L93) |
| 山の森にすむハトだよ。 | 【山】〈やま〉の【森】〈もり〉にすむハトだよ。 |  | [zoo-animal-summaries.json:102](src/content/zoo-animal-summaries.json#L102) |
| 木の実やドングリを食べるよ。 | 【木】〈こ〉の【実】〈み〉やドングリを【食】〈た〉べるよ。 | 【木の実】〈このみ〉やドングリを【食】〈た〉べるよ。 | [zoo-animal-summaries.json:103](src/content/zoo-animal-summaries.json#L103) |
| 地面の穴に巣を作るよ。 | 【地面】〈じめん〉の【穴】〈あな〉に【巣】〈す〉を【作】〈つく〉るよ。 |  | [zoo-animal-summaries.json:106](src/content/zoo-animal-summaries.json#L106) |
| 走って虫をつかまえることもあるよ。 | 【走】〈はし〉って【虫】〈むし〉をつかまえることもあるよ。 |  | [zoo-animal-summaries.json:107](src/content/zoo-animal-summaries.json#L107) |
| ふつうのアヒルより小さいよ。 | ふつうのアヒルより【小】〈ちい〉さいよ。 |  | [zoo-animal-summaries.json:110](src/content/zoo-animal-summaries.json#L110) |
| 白い羽のほか、いろんな色があるよ。 | 【白】〈しろ〉い【羽】〈はね〉のほか、いろんな【色】〈いろ〉があるよ。 |  | [zoo-animal-summaries.json:111](src/content/zoo-animal-summaries.json#L111) |
| 海辺の岩場でも見られる鳥だよ。 | 【海辺】〈うみべ〉の【岩場】〈いわば〉でも【見】〈み〉られる【鳥】〈とり〉だよ。 |  | [zoo-animal-summaries.json:114](src/content/zoo-animal-summaries.json#L114) |
| 春にはきれいな声でなくよ。 | 【春】〈はる〉にはきれいな【声】〈こえ〉でなくよ。 |  | [zoo-animal-summaries.json:115](src/content/zoo-animal-summaries.json#L115) |
| 草のしげみや畑の近くにすむよ。 | 【草】〈くさ〉のしげみや【畑】〈はたけ〉の【近】〈ちか〉くにすむよ。 |  | [zoo-animal-summaries.json:118](src/content/zoo-animal-summaries.json#L118) |
| 虫や穀物を食べるよ。 | 【虫】〈むし〉や【穀物】〈こくもつ〉を【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:119](src/content/zoo-animal-summaries.json#L119) |
| 羽は根元でふたつに分かれるよ。 | 【羽】〈はね〉は【根元】〈ねもと〉でふたつに【分】〈わ〉かれるよ。 |  | [zoo-animal-summaries.json:122](src/content/zoo-animal-summaries.json#L122) |
| お父さんが卵をあたためるよ。 | お【父】〈とう〉さんが【卵】〈たまご〉をあたためるよ。 | 【お父】〈おとう〉さんが【卵】〈たまご〉をあたためるよ。 | [zoo-animal-summaries.json:123](src/content/zoo-animal-summaries.json#L123) |
| インドネシアの雨の多い森にすむよ。 | インドネシアの【雨】〈あめ〉の【多】〈おお〉い【森】〈もり〉にすむよ。 |  | [zoo-animal-summaries.json:126](src/content/zoo-animal-summaries.json#L126) |
| 果物や種を食べるよ。 | 【果物】〈くだもの〉や【種】〈たね〉を【食】〈た〉べるよ。 | 【果物】〈くだもの〉や【種】〈しゅ〉を【食】〈た〉べるよ。 | [zoo-animal-summaries.json:127](src/content/zoo-animal-summaries.json#L127) |
| 池や草の多い水辺でくらすよ。 | 【池】〈いけ〉や【草】〈くさ〉の【多】〈おお〉い【水辺】〈みずべ〉でくらすよ。 |  | [zoo-animal-summaries.json:130](src/content/zoo-animal-summaries.json#L130) |
| お母さんが卵をあたためるよ。 | お【母】〈かあ〉さんが【卵】〈たまご〉をあたためるよ。 | 【お母】〈おかあ〉さんが【卵】〈たまご〉をあたためるよ。 | [zoo-animal-summaries.json:131](src/content/zoo-animal-summaries.json#L131) |
| 木の多い水辺でくらすよ。 | 【木】〈き〉の【多】〈おお〉い【水辺】〈みずべ〉でくらすよ。 |  | [zoo-animal-summaries.json:133](src/content/zoo-animal-summaries.json#L133) |
| 木の穴に巣を作るよ。 | 【木】〈き〉の【穴】〈あな〉に【巣】〈す〉を【作】〈つく〉るよ。 |  | [zoo-animal-summaries.json:133](src/content/zoo-animal-summaries.json#L133) |
| 水の中では藻などを食べるよ。 | 【水】〈みず〉の【中】〈なか〉では【藻】〈も〉などを【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:135](src/content/zoo-animal-summaries.json#L135) |
| 陸では草の葉や種を食べるよ。 | 【陸】〈りく〉では【草】〈くさ〉の【葉】〈は〉や【種】〈たね〉を【食】〈た〉べるよ。 | 【陸】〈りく〉では【草】〈くさ〉の【葉】〈は〉や【種】〈しゅ〉を【食】〈た〉べるよ。 | [zoo-animal-summaries.json:136](src/content/zoo-animal-summaries.json#L136) |
| 金色の目が目印だよ。 | 【金色】〈きんいろ〉の【目】〈め〉が【目印】〈めじるし〉だよ。 |  | [zoo-animal-summaries.json:139](src/content/zoo-animal-summaries.json#L139) |
| 水にもぐってエビや貝をとるよ。 | 【水】〈みず〉にもぐってエビや【貝】〈かい〉をとるよ。 |  | [zoo-animal-summaries.json:140](src/content/zoo-animal-summaries.json#L140) |
| 水辺でくらす大きなツルだよ。 | 【水辺】〈みずべ〉でくらす【大】〈おお〉きなツルだよ。 |  | [zoo-animal-summaries.json:143](src/content/zoo-animal-summaries.json#L143) |
| 魚やカエル、虫などを食べるよ。 | 【魚】〈さかな〉やカエル、【虫】〈むし〉などを【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:144](src/content/zoo-animal-summaries.json#L144), [zoo-animal-summaries.json:265](src/content/zoo-animal-summaries.json#L265) |
| 日本では冬によく見られるよ。 | 【日本】〈にほん〉では【冬】〈ふゆ〉によく【見】〈み〉られるよ。 |  | [zoo-animal-summaries.json:147](src/content/zoo-animal-summaries.json#L147) |
| 虫やミミズ、木の実を食べるよ。 | 【虫】〈むし〉やミミズ、【木】〈こ〉の【実】〈み〉を【食】〈た〉べるよ。 | 【虫】〈むし〉やミミズ、【木の実】〈このみ〉を【食】〈た〉べるよ。 | [zoo-animal-summaries.json:148](src/content/zoo-animal-summaries.json#L148) |
| 北の寒い土地にすむよ。 | 【北】〈きた〉の【寒】〈さむ〉い【土地】〈とち〉にすむよ。 |  | [zoo-animal-summaries.json:151](src/content/zoo-animal-summaries.json#L151) |
| 昼も動いてネズミなどをとるよ。 | 【昼】〈ひる〉も【動】〈うご〉いてネズミなどをとるよ。 |  | [zoo-animal-summaries.json:152](src/content/zoo-animal-summaries.json#L152) |
| 灰色の顔を濃い羽が囲むよ。 | 【灰色】〈はいいろ〉の【顔】〈かお〉を【濃】〈こ〉い【羽】〈はね〉が【囲】〈かこ〉むよ。 |  | [zoo-animal-summaries.json:155](src/content/zoo-animal-summaries.json#L155) |
| ネズミなどをつかまえて食べるよ。 | ネズミなどをつかまえて【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:156](src/content/zoo-animal-summaries.json#L156) |
| 頭のてっぺんが赤いツルだよ。 | 【頭】〈あたま〉のてっぺんが【赤】〈あか〉いツルだよ。 |  | [zoo-animal-summaries.json:159](src/content/zoo-animal-summaries.json#L159) |
| 水辺のヨシを集めて巣を作るよ。 | 【水辺】〈みずべ〉のヨシを【集】〈あつ〉めて【巣】〈す〉を【作】〈つく〉るよ。 |  | [zoo-animal-summaries.json:160](src/content/zoo-animal-summaries.json#L160) |
| 空中で止まるように飛べるよ。 | 【空中】〈くうちゅう〉で【止】〈と〉まるように【飛】〈と〉べるよ。 |  | [zoo-animal-summaries.json:163](src/content/zoo-animal-summaries.json#L163) |
| えものを見つけると急に下りるよ。 | えものを【見】〈み〉つけると【急】〈きゅう〉に【下】〈お〉りるよ。 | えものを【見】〈み〉つけると【急】〈きゅう〉に【下】〈した〉りるよ。 | [zoo-animal-summaries.json:164](src/content/zoo-animal-summaries.json#L164) |
| 日本を代表する鳥だよ。 | 【日本】〈にほん〉を【代表】〈だいひょう〉する【鳥】〈とり〉だよ。 |  | [zoo-animal-summaries.json:168](src/content/zoo-animal-summaries.json#L168) |
| 春にオスは尾の羽を広げるよ。 | 【春】〈はる〉にオスは【尾】〈お〉の【羽】〈はね〉を【広】〈ひろ〉げるよ。 |  | [zoo-animal-summaries.json:169](src/content/zoo-animal-summaries.json#L169) |
| 目の横に黒い線があり、尾が長い。 | 【目】〈め〉の【横】〈よこ〉に【黒】〈くろ〉い【線】〈せん〉があり、【尾】〈お〉が【長】〈なが〉い。 |  | [zoo-animal-summaries.json:172](src/content/zoo-animal-summaries.json#L172) |
| 公園でも見られる鳥だよ。 | 【公園】〈こうえん〉でも【見】〈み〉られる【鳥】〈とり〉だよ。 |  | [zoo-animal-summaries.json:173](src/content/zoo-animal-summaries.json#L173) |
| 海辺や山の岩場で子育てするよ。 | 【海辺】〈うみべ〉や【山】〈やま〉の【岩場】〈いわば〉で【子育】〈こそだ〉てするよ。 |  | [zoo-animal-summaries.json:176](src/content/zoo-animal-summaries.json#L176) |
| ハトなどの鳥をつかまえるよ。 | ハトなどの【鳥】〈とり〉をつかまえるよ。 |  | [zoo-animal-summaries.json:177](src/content/zoo-animal-summaries.json#L177) |
| 水辺で草や海ののりを食べるよ。 | 【水辺】〈みずべ〉で【草】〈くさ〉や【海】〈うみ〉ののりを【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:180](src/content/zoo-animal-summaries.json#L180) |
| オスは口ぶえみたいな声でなくよ。 | オスは【口】〈くち〉ぶえみたいな【声】〈こえ〉でなくよ。 |  | [zoo-animal-summaries.json:181](src/content/zoo-animal-summaries.json#L181) |
| 黄緑色の大きなインコだよ。 | 【黄緑色】〈きみどりいろ〉の【大】〈おお〉きなインコだよ。 | 【黄】〈き〉【緑色】〈りょくしょく〉の【大】〈おお〉きなインコだよ。 | [zoo-animal-summaries.json:184](src/content/zoo-animal-summaries.json#L184) |
| 森で果物や木の実を食べるよ。 | 【森】〈もり〉で【果物】〈くだもの〉や【木】〈こ〉の【実】〈み〉を【食】〈た〉べるよ。 | 【森】〈もり〉で【果物】〈くだもの〉や【木の実】〈このみ〉を【食】〈た〉べるよ。 | [zoo-animal-summaries.json:185](src/content/zoo-animal-summaries.json#L185) |
| 南アメリカの海辺にくらすよ。 | 【南】〈みなみ〉アメリカの【海辺】〈うみべ〉にくらすよ。 |  | [zoo-animal-summaries.json:188](src/content/zoo-animal-summaries.json#L188) |
| 昼は海にもぐって小魚をとるよ。 | 【昼】〈ひる〉は【海】〈うみ〉にもぐって【小魚】〈こざかな〉をとるよ。 | 【昼】〈ひる〉は【海】〈うみ〉にもぐって【小】〈ちい〉【魚】〈さかな〉をとるよ。 | [zoo-animal-summaries.json:189](src/content/zoo-animal-summaries.json#L189) |
| 大きな木の穴などで子育てするよ。 | 【大】〈おお〉きな【木】〈き〉の【穴】〈あな〉などで【子育】〈こそだ〉てするよ。 |  | [zoo-animal-summaries.json:204](src/content/zoo-animal-summaries.json#L204) |
| ネズミや小鳥などを食べるよ。 | ネズミや【小鳥】〈ことり〉などを【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:205](src/content/zoo-animal-summaries.json#L205) |
| 冬はオスの頭が緑色になるよ。 | 【冬】〈ふゆ〉はオスの【頭】〈あたま〉が【緑色】〈りょくしょく〉になるよ。 |  | [zoo-animal-summaries.json:208](src/content/zoo-animal-summaries.json#L208) |
| アヒルのもとになった鳥だよ。 | アヒルのもとになった【鳥】〈とり〉だよ。 |  | [zoo-animal-summaries.json:209](src/content/zoo-animal-summaries.json#L209) |
| 春に日本へ子育てに来る鳥だよ。 | 【春】〈はる〉に【日本】〈にほん〉へ【子育】〈こそだ〉てに【来】〈く〉る【鳥】〈とり〉だよ。 |  | [zoo-animal-summaries.json:212](src/content/zoo-animal-summaries.json#L212) |
| ミミズや陸にすむ貝を食べるよ。 | ミミズや【陸】〈りく〉にすむ【貝】〈かい〉を【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:213](src/content/zoo-animal-summaries.json#L213) |
| 目のまわりの白い線が目印だよ。 | 【目】〈め〉のまわりの【白】〈しろ〉い【線】〈せん〉が【目印】〈めじるし〉だよ。 |  | [zoo-animal-summaries.json:216](src/content/zoo-animal-summaries.json#L216) |
| メガネをかけているように見えるよ。 | メガネをかけているように【見】〈み〉えるよ。 |  | [zoo-animal-summaries.json:217](src/content/zoo-animal-summaries.json#L217) |
| 目のふちが白い小鳥だよ。 | 【目】〈め〉のふちが【白】〈しろ〉い【小鳥】〈ことり〉だよ。 |  | [zoo-animal-summaries.json:220](src/content/zoo-animal-summaries.json#L220) |
| 花や実を求めて近くにも来るよ。 | 【花】〈はな〉や【実】〈み〉を【求】〈もと〉めて【近】〈ちか〉くにも【来】〈く〉るよ。 |  | [zoo-animal-summaries.json:221](src/content/zoo-animal-summaries.json#L221) |
| 冬の京都で見られるカモメだよ。 | 【冬】〈ふゆ〉の【京都】〈きょうと〉で【見】〈み〉られるカモメだよ。 |  | [zoo-animal-summaries.json:224](src/content/zoo-animal-summaries.json#L224) |
| 春になると頭が黒く見えるよ。 | 【春】〈はる〉になると【頭】〈あたま〉が【黒】〈くろ〉く【見】〈み〉えるよ。 |  | [zoo-animal-summaries.json:225](src/content/zoo-animal-summaries.json#L225) |
| 冬は沼や川、海辺で過ごすよ。 | 【冬】〈ふゆ〉は【沼】〈ぬま〉や【川】〈かわ〉、【海辺】〈うみべ〉で【過】〈す〉ごすよ。 |  | [zoo-animal-summaries.json:228](src/content/zoo-animal-summaries.json#L228) |
| 主に植物を食べるカモだよ。 | 【主】〈おも〉に【植物】〈しょくぶつ〉を【食】〈た〉べるカモだよ。 |  | [zoo-animal-summaries.json:229](src/content/zoo-animal-summaries.json#L229) |
| 夜に動く大きなフクロウだよ。 | 【夜】〈よる〉に【動】〈うご〉く【大】〈おお〉きなフクロウだよ。 |  | [zoo-animal-summaries.json:236](src/content/zoo-animal-summaries.json#L236) |
| 岩場や木の穴などで子育てするよ。 | 【岩場】〈いわば〉や【木】〈き〉の【穴】〈あな〉などで【子育】〈こそだ〉てするよ。 |  | [zoo-animal-summaries.json:237](src/content/zoo-animal-summaries.json#L237) |
| 日本にすむ身近なヘビだよ。 | 【日本】〈にほん〉にすむ【身近】〈みぢか〉なヘビだよ。 |  | [zoo-animal-summaries.json:240](src/content/zoo-animal-summaries.json#L240) |
| 子どもははしごもようだよ。 | 【子】〈こ〉どもははしごもようだよ。 | 【子ども】〈こども〉ははしごもようだよ。 | [zoo-animal-summaries.json:241](src/content/zoo-animal-summaries.json#L241) |
| 中南米の暖かい場所にすむよ。 | 【中南米】〈ちゅうなんべい〉の【暖】〈あたた〉かい【場所】〈ばしょ〉にすむよ。 |  | [zoo-animal-summaries.json:244](src/content/zoo-animal-summaries.json#L244) |
| 地面に穴をほって卵を産むよ。 | 【地面】〈じめん〉に【穴】〈あな〉をほって【卵】〈たまご〉を【産】〈う〉むよ。 |  | [zoo-animal-summaries.json:245](src/content/zoo-animal-summaries.json#L245) |
| おなかが赤いイモリだよ。 | おなかが【赤】〈あか〉いイモリだよ。 |  | [zoo-animal-summaries.json:248](src/content/zoo-animal-summaries.json#L248) |
| 水の流れが少ない場所ですごすよ。 | 【水】〈みず〉の【流】〈なが〉れが【少】〈すく〉ない【場所】〈ばしょ〉ですごすよ。 |  | [zoo-animal-summaries.json:249](src/content/zoo-animal-summaries.json#L249) |
| 丸くもり上がった甲らが目印。 | 【丸】〈まる〉くもり【上】〈あ〉がった【甲】〈こう〉らが【目印】〈めじるし〉。 | 【丸】〈まる〉くもり【上】〈うえ〉がった【甲】〈かぶと〉らが【目印】〈めじるし〉。 | [zoo-animal-summaries.json:252](src/content/zoo-animal-summaries.json#L252) |
| 星のように広がる線があるよ。 | 【星】〈ほし〉のように【広】〈ひろ〉がる【線】〈せん〉があるよ。 |  | [zoo-animal-summaries.json:253](src/content/zoo-animal-summaries.json#L253) |
| 上から見ると甲らが細長いよ。 | 【上】〈うえ〉から【見】〈み〉ると【甲】〈こう〉らが【細長】〈ほそなが〉いよ。 | 【上】〈うえ〉から【見】〈み〉ると【甲】〈かぶと〉らが【細長】〈ほそなが〉いよ。 | [zoo-animal-summaries.json:256](src/content/zoo-animal-summaries.json#L256) |
| 葉や花、果物などを食べるよ。 | 【葉】〈は〉や【花】〈はな〉、【果物】〈くだもの〉などを【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:257](src/content/zoo-animal-summaries.json#L257) |
| 川にすむ大きなサンショウウオだよ。 | 【川】〈かわ〉にすむ【大】〈おお〉きなサンショウウオだよ。 |  | [zoo-animal-summaries.json:260](src/content/zoo-animal-summaries.json#L260) |
| 夜に大きな口で魚やカニをとる。 | 【夜】〈よる〉に【大】〈おお〉きな【口】〈くち〉で【魚】〈さかな〉やカニをとる。 |  | [zoo-animal-summaries.json:261](src/content/zoo-animal-summaries.json#L261) |
| 池や田んぼなどにすむよ。 | 【池】〈いけ〉や【田】〈た〉んぼなどにすむよ。 |  | [zoo-animal-summaries.json:264](src/content/zoo-animal-summaries.json#L264) |
| 背中の甲らに出っぱりがあるよ。 | 【背中】〈せなか〉の【甲】〈こう〉らに【出】〈で〉っぱりがあるよ。 | 【背中】〈せなか〉の【甲】〈かぶと〉らに【出】〈で〉っぱりがあるよ。 | [zoo-animal-summaries.json:268](src/content/zoo-animal-summaries.json#L268) |
| 岩の上などで日なたぼっこするよ。 | 【岩】〈いわ〉の【上】〈うえ〉などで【日】〈ひ〉なたぼっこするよ。 | 【岩】〈いわ〉の【上】〈うえ〉などで【日なた】〈ひなた〉ぼっこするよ。 | [zoo-animal-summaries.json:269](src/content/zoo-animal-summaries.json#L269) |
| アフリカにすむ大きなカメだよ。 | アフリカにすむ【大】〈おお〉きなカメだよ。 |  | [zoo-animal-summaries.json:272](src/content/zoo-animal-summaries.json#L272) |
| 後ろ足としっぽの間に突起があるよ。 | 【後】〈うし〉ろ【足】〈あし〉としっぽの【間】〈あいだ〉に【突起】〈とっき〉があるよ。 | 【後ろ足】〈うしろあし〉としっぽの【間】〈ま〉に【突起】〈とっき〉があるよ。 | [zoo-animal-summaries.json:273](src/content/zoo-animal-summaries.json#L273) |
| おどろくと頭や足を引っこめるよ。 | おどろくと【頭】〈あたま〉や【足】〈あし〉を【引】〈ひ〉っこめるよ。 |  | [zoo-animal-summaries.json:276](src/content/zoo-animal-summaries.json#L276) |
| おなかの甲らですき間を閉じるよ。 | おなかの【甲】〈こう〉らですき【間】〈ま〉を【閉】〈と〉じるよ。 | おなかの【甲】〈かぶと〉らで【すき間】〈すきま〉を【閉じ】〈しじ〉るよ。 | [zoo-animal-summaries.json:277](src/content/zoo-animal-summaries.json#L277) |
| 口の先が短い小さなワニだよ。 | 【口】〈くち〉の【先】〈さき〉が【短】〈みじか〉い【小】〈ちい〉さなワニだよ。 |  | [zoo-animal-summaries.json:280](src/content/zoo-animal-summaries.json#L280) |
| 丸い奥歯で貝などをかみくだくよ。 | 【丸】〈まる〉い【奥歯】〈おくば〉で【貝】〈かい〉などをかみくだくよ。 |  | [zoo-animal-summaries.json:281](src/content/zoo-animal-summaries.json#L281) |
| 昼間に木の上などで動くヤモリだよ。 | 【昼間】〈ひるま〉に【木】〈き〉の【上】〈うえ〉などで【動】〈うご〉くヤモリだよ。 |  | [zoo-animal-summaries.json:284](src/content/zoo-animal-summaries.json#L284) |
| 虫のほか、花のみつも好きだよ。 | 【虫】〈むし〉のほか、【花】〈はな〉のみつも【好】〈す〉きだよ。 |  | [zoo-animal-summaries.json:285](src/content/zoo-animal-summaries.json#L285) |
| 子どものときはおなかのふちが桃色。 | 【子】〈こ〉どものときはおなかのふちが【桃色】〈ももいろ〉。 | 【子ども】〈こども〉のときはおなかのふちが【桃色】〈ももいろ〉。 | [zoo-animal-summaries.json:288](src/content/zoo-animal-summaries.json#L288) |
| 大きくなるとその色がうすくなるよ。 | 【大】〈おお〉きくなるとその【色】〈いろ〉がうすくなるよ。 |  | [zoo-animal-summaries.json:289](src/content/zoo-animal-summaries.json#L289) |
| 流れのゆるやかな水辺にすむよ。 | 【流】〈なが〉れのゆるやかな【水辺】〈みずべ〉にすむよ。 |  | [zoo-animal-summaries.json:292](src/content/zoo-animal-summaries.json#L292) |
| 日なたぼっこをしに陸へ出るよ。 | 【日】〈ひ〉なたぼっこをしに【陸】〈りく〉へ【出】〈で〉るよ。 | 【日なた】〈ひなた〉ぼっこをしに【陸】〈りく〉へ【出】〈で〉るよ。 | [zoo-animal-summaries.json:293](src/content/zoo-animal-summaries.json#L293) |
| 日本だけにすむカメだよ。 | 【日本】〈にほん〉だけにすむカメだよ。 |  | [zoo-animal-summaries.json:296](src/content/zoo-animal-summaries.json#L296) |
| 川や田で魚や水草を食べるよ。 | 【川】〈かわ〉や【田】〈た〉で【魚】〈さかな〉や【水草】〈みずくさ〉を【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:297](src/content/zoo-animal-summaries.json#L297) |
| 西日本にすむヒキガエルだよ。 | 【西日本】〈にしにほん〉にすむヒキガエルだよ。 |  | [zoo-animal-summaries.json:300](src/content/zoo-animal-summaries.json#L300) |
| はねるより歩いて進むよ。 | はねるより【歩】〈ある〉いて【進】〈すす〉むよ。 |  | [zoo-animal-summaries.json:301](src/content/zoo-animal-summaries.json#L301) |
| 甲らは平たくやわらかいよ。 | 【甲】〈こう〉らは【平】〈たい〉たくやわらかいよ。 | 【甲】〈かぶと〉らは【平】〈たい〉たくやわらかいよ。 | [zoo-animal-summaries.json:304](src/content/zoo-animal-summaries.json#L304) |
| 岩のすき間にかくれるよ。 | 【岩】〈いわ〉のすき【間】〈ま〉にかくれるよ。 | 【岩】〈いわ〉の【すき間】〈すきま〉にかくれるよ。 | [zoo-animal-summaries.json:305](src/content/zoo-animal-summaries.json#L305) |
| 林や森の木の上ですごすよ。 | 【林】〈はやし〉や【森】〈もり〉の【木】〈き〉の【上】〈うえ〉ですごすよ。 |  | [zoo-animal-summaries.json:308](src/content/zoo-animal-summaries.json#L308) |
| 長い舌を伸ばして虫をとるよ。 | 【長】〈なが〉い【舌】〈した〉を【伸】〈の〉ばして【虫】〈むし〉をとるよ。 |  | [zoo-animal-summaries.json:309](src/content/zoo-animal-summaries.json#L309) |
| 大きくなると黒い点模様になるよ。 | 【大】〈おお〉きくなると【黒】〈くろ〉い【点】〈てん〉【模様】〈もよう〉になるよ。 |  | [zoo-animal-summaries.json:312](src/content/zoo-animal-summaries.json#L312) |
| しっぽに栄養をためておけるよ。 | しっぽに【栄養】〈えいよう〉をためておけるよ。 |  | [zoo-animal-summaries.json:313](src/content/zoo-animal-summaries.json#L313) |
| 甲らの背中に3本のすじがあるよ。 | 【甲】〈こう〉らの【背中】〈せなか〉に3【本】〈ぼん〉のすじがあるよ。 | 【甲】〈かぶと〉らの【背中】〈せなか〉に3【本】〈ほん〉のすじがあるよ。 | [zoo-animal-summaries.json:316](src/content/zoo-animal-summaries.json#L316) |
| すじの間は平らになっているよ。 | すじの【間】〈あいだ〉は【平】〈たい〉らになっているよ。 | すじの【間】〈ま〉は【平】〈たい〉らになっているよ。 | [zoo-animal-summaries.json:317](src/content/zoo-animal-summaries.json#L317) |
| 甲らに広がる線のもようがあるよ。 | 【甲】〈こう〉らに【広】〈ひろ〉がる【線】〈せん〉のもようがあるよ。 | 【甲】〈かぶと〉らに【広】〈ひろ〉がる【線】〈せん〉のもようがあるよ。 | [zoo-animal-summaries.json:320](src/content/zoo-animal-summaries.json#L320) |
| 草などを食べるカメだよ。 | 【草】〈くさ〉などを【食】〈た〉べるカメだよ。 |  | [zoo-animal-summaries.json:321](src/content/zoo-animal-summaries.json#L321) |
| 草原などにすみ、夜に動くよ。 | 【草原】〈そうげん〉などにすみ、【夜】〈よる〉に【動】〈うご〉くよ。 |  | [zoo-animal-summaries.json:324](src/content/zoo-animal-summaries.json#L324) |
| ボールのように丸くなり身を守る。 | ボールのように【丸】〈まる〉くなり【身】〈み〉を【守】〈まも〉る。 |  | [zoo-animal-summaries.json:325](src/content/zoo-animal-summaries.json#L325) |
| 長い首を持つ水辺のカメだよ。 | 【長】〈なが〉い【首】〈くび〉を【持】〈も〉つ【水辺】〈みずべ〉のカメだよ。 |  | [zoo-animal-summaries.json:328](src/content/zoo-animal-summaries.json#L328) |
| おどろくと首を横に折りたたむよ。 | おどろくと【首】〈くび〉を【横】〈よこ〉に【折】〈お〉りたたむよ。 |  | [zoo-animal-summaries.json:329](src/content/zoo-animal-summaries.json#L329) |
| 昼は枝で丸くなって休むよ。 | 【昼】〈ひる〉は【枝】〈えだ〉で【丸】〈まる〉くなって【休】〈やす〉むよ。 |  | [zoo-animal-summaries.json:332](src/content/zoo-animal-summaries.json#L332) |
| 子どものときは緑色ではないよ。 | 【子】〈こ〉どものときは【緑色】〈りょくしょく〉ではないよ。 | 【子ども】〈こども〉のときは【緑色】〈りょくしょく〉ではないよ。 | [zoo-animal-summaries.json:333](src/content/zoo-animal-summaries.json#L333) |
| 川や湖の水の中ですごすよ。 | 【川】〈かわ〉や【湖】〈みずうみ〉の【水】〈みず〉の【中】〈なか〉ですごすよ。 |  | [zoo-animal-summaries.json:336](src/content/zoo-animal-summaries.json#L336) |
| 葉や果物、水草などを食べるよ。 | 【葉】〈は〉や【果物】〈くだもの〉、【水草】〈みずくさ〉などを【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:337](src/content/zoo-animal-summaries.json#L337) |
| 体に尾へ向かう青い線があるよ。 | 【体】〈からだ〉に【尾】〈お〉へ【向】〈む〉かう【青】〈あお〉い【線】〈せん〉があるよ。 |  | [zoo-animal-summaries.json:340](src/content/zoo-animal-summaries.json#L340) |
| 貝の中に卵を産む魚だよ。 | 【貝】〈かい〉の【中】〈なか〉に【卵】〈たまご〉を【産】〈う〉む【魚】〈さかな〉だよ。 |  | [zoo-animal-summaries.json:341](src/content/zoo-animal-summaries.json#L341) |
| 地面に生える草を食べるよ。 | 【地面】〈じめん〉に【生】〈は〉える【草】〈くさ〉を【食】〈た〉べるよ。 |  | [zoo-animal-summaries.json:343](src/content/zoo-animal-summaries.json#L343) |
| 奥歯で草をよくかみつぶすよ。 | 【奥歯】〈おくば〉で【草】〈くさ〉をよくかみつぶすよ。 |  | [zoo-animal-summaries.json:343](src/content/zoo-animal-summaries.json#L343) |
| 紫色は日差しから舌を守るための色です。 | 【紫色】〈むらさきいろ〉は【日差】〈ひざ〉しから【舌】〈した〉を【守】〈まも〉るための【色】〈いろ〉です。 | 【紫色】〈むらさきいろ〉は【日】〈ひ〉【差】〈さ〉しから【舌】〈した〉を【守】〈まも〉るための【色】〈いろ〉です。 | [zooAnimalSummaries.ts:9](src/content/zooAnimalSummaries.ts#L9) |
| 長い舌は枝から葉だけを食べるのに役立ちます。 | 【長】〈なが〉い【舌】〈した〉は【枝】〈えだ〉から【葉】〈は〉だけを【食】〈た〉べるのに【役立】〈やくだ〉ちます。 |  | [zooAnimalSummaries.ts:9](src/content/zooAnimalSummaries.ts#L9) |
