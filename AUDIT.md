# 年齢設定と難易度の監査

通常ビルドの Figma v2 を対象に、入口から設定の保存先、画面の描画、課題選択と難易度表示までコードを確認した。ブラウザでの実行確認の状況は [SUMMARY.md](SUMMARY.md) に記載した。

## 年齢設定と文字サイズ

「はじめから」は `StartPreferencesDialog` の下書きを「決定！」で保存し、マイページは変更を即時保存する。年齢を選び直すと `preferencesForAge` が年齢と併せて次の初期値を設定する。ふりがなと難易度はその後に手動で変更できる。

| 年齢 | ふりがな | 難易度 |
| --- | --- | --- |
| 0〜10歳 | ON | かんたん |
| 11〜17歳 | OFF | ふつう |
| 18〜120歳 | OFF | むずかしい |

年齢と難易度は `zooketch-observation-preferences-v1`、ふりがなは `zooketch-furigana-v1` に保存される。画面全体には `FuriganaProvider` がふりがなの表示状態を渡し、課題選択には難易度が渡る。年齢の値を文字サイズへ変換する処理、画面へ渡す年齢別のサイズ属性や CSS 変数、年齢別サイズの定義は見つからなかった。

既存の文字サイズは固定値、相対単位、画面幅やカード幅に応じた CSS で決まる。課題名やカードの見出しには文字数や利用可能幅に応じた調整がある。`data-ui-font` は Adobe Fonts の読み込み状態を扱い、ルビの追加は本文の文字サイズと独立している。
[設定の保存と初期値](src/replica/preferences.ts) · [画面への受け渡し](src/replica/ReplicaApp.tsx) · [書体](src/typography.ts) · [文字サイズトークン](src/styles/tokens.css) · [見出しの幅調整](src/components/fitTextLine.ts)

### 年齢による文字サイズ変更が未適用の画面

| 画面・コンポーネント | 確認した文字要素と実装 |
| --- | --- |
| タイトル・「はじめから」 | `HomeScreen` の案内文と操作ラベル、`StartPreferencesDialog` の見出し・注記・操作ラベル。入口とダイアログの CSS でサイズを指定する。ロゴは SVG 画像。 |
| チュートリアル・モデル準備・スケッチ準備・チュートリアル終了 | `ReplicaIntro`、`TutorialModelDownload`、`IntroLoadingScreen`、`TutorialEndScreen` の案内文とボタン。案内文の一部は `CardLettering` を使用する。 |
| 撮影 | `ReplicaCamera` の案内、認識結果、カメラ権限エラー、各種操作ラベル。 |
| 写真確認 | `ReplicaPhotoReview` の動物名、日付・場所、解説、修正ダイアログの候補名と説明。 |
| 課題タイトル・描画・演出 | `ChallengeIntro`、`ReplicaDraw`、`SketchCelebration` のタイトル、難易度ラベル、ヒントと操作ラベル。 |
| スケッチ完成 | `ReplicaResult` と `SketchResultCardFooter` の見出し、難易度ラベル、解説、次の操作。 |
| マイギャラリー | `ReplicaGallery` の一覧、タブ、空状態、写真・スケッチの詳細と切り替え操作。スケッチ詳細は完成画面と同じフッターを使用する。 |
| マイページ・エラー | `SettingsDialog` と共通の `ObservationPreferenceControls` の設定値・操作ラベル、保存エラーと起動・画面復旧のメッセージ。 |

以上は共通の年齢別サイズ定義と適用範囲が要判断。年齢未設定時のサイズ、長い見出しの縮小とルビの扱いも併せて決める必要がある。旧版の起動・自由描画などの独自画面、OS のカメラ許可・共有ダイアログ、書き出し PNG の文字は今回の画面監査の対象外とした。

## 難易度

| 箇所 | 監査時の状態 | 対応 |
| --- | --- | --- |
| 「はじめから」・マイページの難易度設定 | 共通ボタンがタップのたびに値を循環させていた。 | 1回のタップで「かんたん・ふつう・むずかしい」の3択を開き、項目を選ぶと確定する形に変更した。 |
| 課題タイトル | `DifficultyPill` が課題の難易度をピツネ3個の点灯数で表示する。幅は最大342px、高さの下限は画面幅に応じて54〜74px。 | 課題情報として表示する。 |
| スケッチ完成・マイギャラリーのスケッチ詳細 | 同じ `SketchResultCardFooter` を使用する。幅は最大153.06px、狭いカードでは見出し行の53%。高さは最小32.93px、ラベルは11.25px、アイコンの幅は最大19.61px。既存のブラウザテストが通常幅の外寸を指定している。 | 現行寸法を採用した。サイズ変更は希望寸法と、狭い画面で隣の課題名に割り当てる幅が要判断。 |
| マイギャラリーの一覧・写真詳細 | 難易度バッジの表示先はスケッチ詳細。 | 既存の表示先を採用した。 |

課題の表示値は `difficultyForTask` で課題 ID の個別設定を優先し、その他は描画領域数から求める。完成画面とギャラリーのスケッチ詳細は課題 ID を渡している。課題 ID を参照できない保存済みスケッチの詳細は既存の難易度1を使う。
[設定 UI](src/components/ObservationPreferences.tsx) · [課題別の判定](src/content/taskDifficulty.ts) · [完成・詳細の共通 CSS](src/components/sketch-result-card.css) · [完成画面の寸法テスト](tests/e2e/figma-v2-giraffe-result.spec.ts) · [ギャラリーの寸法テスト](tests/e2e/figma-v2-gallery-round3.spec.ts)
