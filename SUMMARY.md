# アンケート集計ツール

## 作ったもの

[集計ページ](tools/survey-tally/index.html)はブラウザで直接開ける単一 HTML です。複数の回答 JSON を読み込み、質問票 ID とバージョンごとに集計します。質問別の回答数と未回答数、選択肢の件数と割合、段階評価の平均と分布、自由記述の一覧を表示します。外部ライブラリを読み込まず、回答データはブラウザ内で処理します。使い方は [README](tools/survey-tally/README.md) に記載しました。

## 対応する回答形式

- リポジトリで確認した [既存エクスポーター](src/future/postUseSurvey.ts) の形式は、`format: "zooketch-post-use-survey"`、`version: 1`、`questions`、`responses` を持ちます。`responses[].answers` は質問 ID をキーとし、既存の4問は `1`〜`3` の整数で回答します。
- `zooketch-survey.json` の端末書き出し実装は、このブランチでは確認できませんでした。`questionnaire` に `id` と `version` を持ち、`questions` に `choice`、`scale`、`text` の定義、`responses[].answers` に質問 ID 別の値を持つ形式を想定しています。

## 確認方法と結果

1. [集計ページ](tools/survey-tally/index.html)をブラウザで開き、[架空の回答 JSON](tools/survey-tally/sample-responses.json) を選びます。
2. 回答記録が4件、選択式の最多が2件（66.7%）、段階評価の平均が2.33、自由記述が2件と表示されることを確認します。

Node.js 24.22.3 で、HTML 内のスクリプトを DOM モック上で実行し、架空データの数値、既存エクスポーターの出力、複数ファイル・版別集計、重複と不正データの処理を確認しました。Chromium は実行環境の制限で起動できず、WebKit も実行環境の依存関係により起動できなかったため、ブラウザ上の表示は未確認です。

同じ Node.js で `npm test`（503件）と `npm run build` が通過しました。依存導入は、この環境でインストール時の子プロセス処理が制限されるため、`npm ci --ignore-scripts --offline` で実施しました。集計ツールはアプリ本体のビルド出力に含まれていません。
