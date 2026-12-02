# どうぶつを1種追加する

## 登録チェックリスト

- [ ] 種と観察グループの ID を決める。登録済みなら既存 ID を使う。新規の種は公式図鑑の slug、和名、分類、観察グループ ID をカタログに登録し、対応する観察グループを用意する。フラミンゴのように統合表示する種は `adoptedAnimals` の `aliases` でまとめる。 [種カタログ](src/content/kyoto-catalog.json)・[観察グループ](src/content/groups.ts)・[採用リスト](src/content/adoptedAnimals.ts)
- [ ] 写真で選択できる動物は採用リストに1行登録する。和名を `name`、ひらがなの読みを `reading` に入れる。写真確認の手動候補と認識候補は、この読みでも検索できる。説明文などに漢字を使うときは、既存のふりがな辞書で読めるかも確認する。認識対象そのものを増やす場合はラベルと参照データも別途更新する。 [採用リスト](src/content/adoptedAnimals.ts)・[名前の検索](src/content/animalNameSearch.ts)・[ふりがな辞書](src/furigana/dictionary.ts)・[認識の資料](docs/BIOCLIP.md)
- [ ] `area` にアプリ内のエリア名を入れる。エリアごとの表示順は採用リストを `area` で絞ったときの配列順で、左上から右下へ並ぶ順に挿入する。このブランチのマップ部品は、旧グループ順を5列に並べ、観察済みのピンを切り替える模式図。全体マップの画面接続と種ごとのピン座標は、マップを追加するときにこのエリア情報を使って設定する。 [採用リスト](src/content/adoptedAnimals.ts)・[既存の思い出マップ](src/components/ZooMap.tsx)・[現行版の画面範囲](docs/FIGMA_V2_SCOPE.md)
- [ ] 支給済みのシルエットは `silhouette` に `public/` からの相対パスを入れる。素材待ちの段階では省略できる。写真確認に写真もシルエットもない場合は、素材待ちの動物に共通の肉球シルエットが表示される。撮影済みなら元の写真を表示する。 [採用リスト](src/content/adoptedAnimals.ts)・[写真確認](src/replica/ReplicaPhotoReview.tsx)
- [ ] 素材待ちの場合は `pendingSketch: awaitingSketch(name)` を設定する。課題名・問い・ヒント・次の問い・解説は既存課題と同じ項目を空欄にし、素材は `status: "awaiting"` とする。この間、現行版の写真確認では「スケッチ準備中」が不透明度50%で無効になり、新規写真に課題 ID を付けない。動物名を選んで写真を保存する処理は利用できる。 [採用リスト](src/content/adoptedAnimals.ts)・[画面遷移と保存](src/replica/ReplicaApp.tsx)・[無効ボタンのスタイル](src/replica/photo-review.css)
- [ ] 支給素材と承認済みの文案がそろったら、課題 ID とグループ ID を対応させ、課題名、問い、段階ヒント、解説、出典、判定方式を登録する。既存の個別課題は `tasks.ts` と `materialTasks.ts`、段階ヒントは `hints.ts`、ホオアカトキ・ホロホロチョウなどの仮課題は種カタログの `draft` と `kyotoDrafts.ts` から生成する。本番素材にはキリンと同様に `sketchPresentation.ts` で画像、描画枠、マスク、お手本などを指定できる。 [課題](src/content/tasks.ts)・[個別課題](src/content/materialTasks.ts)・[ヒント](src/content/hints.ts)・[仮課題](src/content/kyotoDrafts.ts)・[イラスト追加手順](docs/DEVELOPMENT.md#スケッチイラストの追加差し替え)
- [ ] 種全体の説明と、課題の観察点を説明する文案をそれぞれ確認する。写真確認と写真の詳細は `photoReviewSummaries.ts`、スケッチの詳細などは `zooAnimalSummaries.ts`、課題自体の形態・生態の解説は `ObservationTask.explanation` が参照元。スケッチの説明には種全体の説明を使う場合と、キリンの舌のような課題別の説明を使う場合がある。 [写真の短文](src/content/photoReviewSummaries.ts)・[種・課題の説明](src/content/zooAnimalSummaries.ts)・[出典の記録](docs/CONTENT_SOURCES.md)
- [ ] 過去に使った種・グループ・課題 ID は保存データから引けるようにする。現行のマイギャラリーは IndexedDB の観察記録を新しい順に並べ、スケッチ済み記録の写真とスケッチを同じ位置に表示する。旧版のスケッチ図鑑も記録から表示し、新しい順と動物名順を切り替えられる。どちらも動物ごとのカード登録は不要。 [現行ギャラリー](src/replica/ReplicaGallery.tsx)・[保存](src/replica/storage.ts)・[旧版のスケッチ図鑑](src/components/DrawingCollection.tsx)
- [ ] 承認済みの課題とイラストを登録したら、ローカルで `pendingSketch` を外し、描画・比較・結果表示・保存まで確認する。難易度ごとの課題選択も確認し、Node.js 24系で `npm test` と `npm run build` を実行する。ブラウザテスト用の環境では `npm run test:e2e` も実行する。 [課題の選択](src/replica/preferences.ts)・[開発手順](docs/DEVELOPMENT.md)

## 今回の素材待ち登録

| エリア | 左上から右下への登録順 |
| --- | --- |
| アフリカの草原 | キリン → **タテガミヤマアラシ** → ホオアカトキ → ホロホロチョウ → フラミンゴ → **カバ** |
| ゾウの森 | **ミーアキャット** → **フェネック** → アジアゾウ → アメリカバク |

ミーアキャットとフェネックは依頼指定のアプリ内エリア「ゾウの森」に登録した。園の展示エリアを確認する場合は公式施設案内を参照する。 [アフリカの草原](https://zoo.city.kyoto.lg.jp/zoo/institution/area/africa/)
