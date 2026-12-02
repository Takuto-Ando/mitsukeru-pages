# チュートリアルの実装前確認

確認対象は `9a5ae9b` の通常ビルド（Figma v2）。変更されたファイルの実装前の内容は `git show 9a5ae9b:<パス>` で確認できる。通常ビルドと旧版は入口から分かれている。[src/main.tsx](src/main.tsx#L4)

## 1. 最初に進む方向 — 一部実装済み

最初の「こんにちは！」はピツネの下にある。ボタン内の右向き記号は、ピツネからボタンへ視線を移す下方向を示していない。最初のイラストは手を振るポーズ。[ReplicaScreens.tsx](src/replica/ReplicaScreens.tsx) [design3-entry.css](src/styles/design3-entry.css#L419) [wave.svg](public/figma/entry/wave.svg)

## 2. 撮影案内の次にモデル取得を完了 — 実装済み

「撮ってみる！」の次にチュートリアル専用の `Now Loading…` を開く。 `Promise.all` でライブ検出と写真識別の両モデルの保存を待って撮影へ進み、失敗時は同じ画面で再試行できる。通常撮影には独立した事前取得と撮影中の取得表示がある。[ReplicaApp.tsx](src/replica/ReplicaApp.tsx) [TutorialModelDownload.tsx](src/replica/TutorialModelDownload.tsx) [liveModel.ts](src/recognition/liveModel.ts#L56) [photoModel.ts](src/recognition/photoModel.ts#L51)

受信量に応じた進捗・両方のキャッシュ保存・再試行の既存テストがある。撮影案内の現行文言は「まずは 動物の写真 を撮ってきて！／ぼくが､途中まで描いてあげる！」で、`650223d` で更新されている。「ぼくに見せてね！」を含む文言はローディング時に使われる。[figma-v2-tutorial-models.spec.ts](tests/e2e/figma-v2-tutorial-models.spec.ts) [CardLettering.tsx](src/components/CardLettering.tsx#L43)

## 3. ローディング画面のセリフの表示タイミング — 未実装

ローダーを遅延読み込みし、「まずは､ 動物の写真 を撮って／ぼくに見せてね！」をダイアログの背後の案内に描画する。通常モーション設定ではセリフの行にフェードがかかり、2行目に175 msの遅延がある。[ReplicaApp.tsx](src/replica/ReplicaApp.tsx) [ReplicaScreens.tsx](src/replica/ReplicaScreens.tsx) [card-motion.css](src/styles/card-motion.css#L144)

## 4. 吹き出しを使わずピツネの下にセリフ — 一部実装済み

導入・スケッチ案内・終了のセリフは地の文で、イラストより上にある。撮影・描画・結果ではピツネの横に吹き出しを表示する。[ReplicaScreens.tsx](src/replica/ReplicaScreens.tsx) [IntroFlow.tsx](src/components/IntroFlow.tsx) [design3-entry.css](src/styles/design3-entry.css#L169) [ReplicaCamera.tsx](src/replica/ReplicaCamera.tsx#L576) [SketchCanvas.tsx](src/SketchCanvas.tsx#L749) [ReplicaDrawingScreens.tsx](src/replica/ReplicaDrawingScreens.tsx#L150)

## 5. 年齢の初期値10歳 — 実装済み

`StartPreferencesDialog` は年齢が未保存なら10歳から始まり、保存済みならその値を使う。[ObservationPreferences.tsx](src/components/ObservationPreferences.tsx#L119) [preferences.ts](src/replica/preferences.ts#L26)
