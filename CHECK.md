# ズーケッチの操作感・アニメーション監査

修正前の基準は `9a5ae9b`。主対象は通常ビルドの Figma v2（`product`）。写真一覧は `ReplicaGallery` を共有する旧版の経路も確認した。以下のファイルと行番号は修正前の基準を指す。

## 1. 画面幅に合わせるペンの太さ

実装済み。描画に使う論理座標は横600単位で、Canvasの描画変換は表示上のCanvas幅を基準にする。リサイズ後は再描画され、太さ見本の直径も同じ横方向の倍率で求める。通常版の太さは全課題で `8 / 12 / 17 / 23` の共通4段階で、初期値は `8`。

- 太さの定義と初期値。 `src/SketchCanvas.tsx:41–42`、`src/SketchCanvas.tsx:115–138`
- Canvasの倍率、線幅の適用、リサイズ、太さ見本。 `src/SketchCanvas.tsx:281–292`、`src/SketchCanvas.tsx:323–330`、`src/SketchCanvas.tsx:368–377`、`src/SketchCanvas.tsx:1133–1145`
- 課題別のデザイン設定には表示範囲・動き・文言がある。ペン幅の課題別指定は要判断。 `src/content/sketchPresentation.ts:10–24`、`src/content/sketchPresentation.ts:27–55`

## 2. Figmaの色を1色ずつ選ぶ

部分実装。動物グループ別の2色を初期値として渡し、描画に使う色は選択中のペンの1色。通常版のツールバーにも2本のペンが並び、色のパレットは共通色だけを表示する。動物別の初期色が共通色に含まれない場合、パレットからその色に戻せない。

- 動物グループの初期色と既定値。 `src/content/sketchPresentation.ts:58–90`、`src/replica/ReplicaDrawingScreens.tsx:48–55`
- ペンの選択状態、2本のボタンと共通パレット。 `src/SketchCanvas.tsx:139–146`、`src/SketchCanvas.tsx:632–639`、`src/SketchCanvas.tsx:1041–1063`、`src/SketchCanvas.tsx:1151–1177`
- 課題ごとの正式な色・順序はFigma実値との照合が必要。リポジトリの照合記録では最新フレームの画像取得に制約があった。 `docs/FIGMA_V2_SCOPE.md:3–5`

## 3. 「上手に描けたね！」の星を左右同時に出す

実装済み。完成カードの前に成功演出が描画画面に重なり、左右の星が共通の300msアニメーションを100ms遅延で開始する。左右の移動方向はそれぞれ外向き。既存E2Eにも両方の遅延値を確認するアサーションがある。

- 演出を出す経路と左右の画像。 `src/replica/ReplicaApp.tsx:823–837`、`src/components/ChallengeIntro.tsx:18–24`、`src/components/ChallengeIntro.tsx:44–59`
- 同じ遅延と継続時間、左右の移動方向。 `src/styles/design3.css:864–875`、`src/styles/design3.css:892–894`、`src/styles/design3.css:913–916`
- 既存の遅延値チェック。 `tests/e2e/figma-v2-flow.spec.ts:316–325`

## 4. 写真一覧の全写真を光らせる

部分実装。通常版は写真カードの20%が一覧内に入ると、動物名にかかわらず1回光る。遅延読み込み中にも開始できるため、写真が現れる前に演出を消費し得る。旧版は動物名が「キリン」の写真カードだけが対象だった。

- 一覧内の交差判定。 `src/replica/ReplicaGallery.tsx:420–444`
- 旧版のキリン条件と画像の遅延読み込み。 `src/replica/ReplicaGallery.tsx:606–639`
- 光の帯のアニメーションとカード内の切り抜き。 `src/styles/card-motion.css:120–129`、`src/styles/card-motion.css:262–274`、`src/replica/replica-gallery.css:94–98`

## 5. 白い円の読み込み画面からピツネが飛び出す

撮影後の「スケッチの準備中」を対象とした。通常版では背景がクリーム色と緑の2色で、イーゼル姿のピツネを表示する。1.8秒経過またはタップで課題画面に切り替わり、白い円と完了時の飛び出しは未実装だった。モデル取得用の「Now Loading…」は別の画面として確認した。

- デザイン参照の撮影後の読み込み画面と通常版のノード。 `docs/design-reference/README.md:13–15`、`src/replica/ReplicaApp.tsx:586–592`
- 通常版の準備画面、イーゼルの画像と背景。 `src/replica/ReplicaApp.tsx:754–765`、`src/components/IntroFlow.tsx:102–113`、`src/components/IntroFlow.tsx:199–219`、`src/styles/design3-entry.css:372–391`
- 従来の時間経過とタップでの遷移。 `src/replica/ReplicaApp.tsx:317–336`、`src/replica/ReplicaApp.tsx:762–764`
- チュートリアルと撮影画面のモデル取得UI。 `src/replica/TutorialModelDownload.tsx:47–99`、`src/replica/TutorialModelDownload.tsx:102–134`、`src/replica/tutorial-model-download.css:1–15`
