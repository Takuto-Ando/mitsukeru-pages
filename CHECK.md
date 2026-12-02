# 既存アニメーションの調査

変更前の通常版（Figma v2）と旧版をコードから確認した。

- **通常版の画面切り替え**
  `ReplicaApp` は画面ごとのキーで `.replica-screen` を再生成する。CSS の `replica-screen-enter` は登場時に300 msでフェードする。ギャラリーの一覧・詳細には、4 pxの縦移動を伴う180 msのフェードが別にある。いずれも動きの軽減設定が無効な場合に走る。 [画面コンテナ](src/replica/ReplicaApp.tsx#L636)、[画面のCSS](src/replica/replica.css#L7)、[ギャラリーのCSS](src/replica/replica-gallery.css#L61)
- **設定と年齢選択**
  設定（通常版では「マイページ」）と初回の年齢選択はネイティブの `<dialog>` を使用し、`showModal()` で表示する。どちらにも登場用のアニメーションはなかった。設定ダイアログは閉じた後に起点のボタンへフォーカスを戻す。 [設定](src/components/SettingsDialog.tsx#L47)、[年齢選択](src/components/ObservationPreferences.tsx#L135)
- **Now Loading**
  チュートリアルではネイティブのモーダル、カメラでは画面内のパネルとして表示する。パネル自体の登場アニメーションはなかった。進捗バーの幅とピツネの位置を200 msで更新し、動きの軽減設定時は即時更新する。 [表示](src/replica/TutorialModelDownload.tsx)、[進捗バーのCSS](src/replica/tutorial-model-download.css#L64)
- **通常版のお祝い**
  撮影・スケッチ完了時に、ピツネや星を個別のCSSキーフレームで表示する。動きの軽減設定時は静止する。 [コンポーネント](src/components/ChallengeIntro.tsx)、[CSS](src/styles/design3.css#L878)
- **旧版の紙吹雪**
  ドパガキ版は Canvas に粒を生成して `requestAnimationFrame` で描画する。動きの軽減設定時は生成せず、タブを隠すと実行中の描画を停止する。結果バナーにはCSSで散らす別の実装もある。 [Canvas](src/dopagaki/effects.tsx#L15)、[結果バナー](src/components/DopaEffects.tsx#L59)、[CSS](src/styles/dopa.css#L413)
- **旧版の画面切り替え**
  `App` の課題フローは `motion/react` で撮影後のステップへ200 msのフェードを掛ける。動きの軽減設定時は登場アニメーションを省く。 [課題フロー](src/App.tsx#L740)
