# チュートリアル確認・実装結果

通常ビルド（Figma v2）で、初回の進行方向、ローディング時のセリフ表示、チュートリアル中のセリフ配置を修正した。実装前の確認根拠は [CHECK.md](CHECK.md) に記録した。

## 項目ごとの確認結果と実装

1. **最初に進む方向。** ボタンの右向き記号を、最初の「こんにちは！」の真上からボタンを指す下向きの目印に変更した。手を振る既存のピツネを使用し、指さし素材の差し替え先を `firstTutorialArtwork` に用意した。[ReplicaScreens.tsx](src/replica/ReplicaScreens.tsx#L17)
2. **撮影前にモデル取得を完了。** 実装済み。撮影案内からチュートリアル専用のローダーに進み、ライブ検出・写真識別の両モデルの保存を待つ。撮影案内には Figma の現行文言を使用した。[TutorialModelDownload.tsx](src/replica/TutorialModelDownload.tsx#L60)
3. **ローディング画面のセリフ。** 既存の「まずは､ 動物の写真 を撮って／ぼくに見せてね！」をダイアログ内に移した。画面遷移時の追加コード読み込みとセリフのフェード待ちを外し、進捗表示と同じ描画でセリフを表示する。[ReplicaApp.tsx](src/replica/ReplicaApp.tsx#L673) [TutorialModelDownload.tsx](src/replica/TutorialModelDownload.tsx#L90)
4. **ピツネの下に吹き出しなしのセリフ。** 導入・スケッチ案内・終了ではイラストの下、ローディングでは進捗バーのピツネの下に配置した。チュートリアル中の撮影・描画・結果はピツネの下に地の文を表示する。[design3-tutorial.css](src/styles/design3-tutorial.css)
5. **年齢の初期値10歳。** 実装済み。未設定のときは10歳、設定済みのときは保存値が表示される。[ObservationPreferences.tsx](src/components/ObservationPreferences.tsx#L119)

## 検証

- Node.js v24.22.3で `npm test` が503件成功。型チェックを含む `npm run build` と旧版構成のビルドも成功した。
- 静的レンダリングで、初回の下向き記号とボタン、ローディングの進捗とセリフ、終了時のイラストとセリフの順を確認した。
- Playwrightの既存フローテストに目印の位置、吹き出しなしのセリフ配置、ローディングのセリフにアニメーションがかからないことの確認を追加した。テスト一覧は146件。全件の実行は、変更前後とも開発サーバーの `listen EPERM` で開始できなかった。[figma-v2-flow.spec.ts](tests/e2e/figma-v2-flow.spec.ts)

## 残作業

- 指さすピツネの正式素材が届いたら、`firstTutorialArtwork` を差し替える。表示位置は最初の案内の、セリフとボタンの上。[ReplicaScreens.tsx](src/replica/ReplicaScreens.tsx#L17)
- ローカルサーバーとブラウザを起動できる環境で `npm run test:e2e` を実行し、セリフの初回表示とスマートフォン幅での配置を確認する。
