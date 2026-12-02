# 実装前の確認

対象は `prep/20261202-zukan-extras` の開始時点 `9a5ae9b`。以下の行番号はこの時点のもの。通常版は [src/main.tsx:4](src/main.tsx#L4) からReplica版を読み込む。

| 項目 | 判定 | コード上の根拠 |
| --- | --- | --- |
| 未取得シルエットをタップして鳴き声を繰り返す | 未実装 | [ReplicaApp.tsx:879](src/replica/ReplicaApp.tsx#L879) が開くマイギャラリーには、保存記録と空き枠だけがある。[ReplicaGallery.tsx:606](src/replica/ReplicaGallery.tsx#L606) のタップ処理は保存記録の詳細を開く。[media.ts:1](src/content/media.ts#L1) は写真・画像用で、追跡対象の音声ファイルは0件。 |
| フラミンゴのエビを嘴の後ろに置き、最後に頭を上げる | 未実装 | [kyotoDrafts.ts:60](src/content/kyotoDrafts.ts#L60) で共通の静止画課題として生成される。[kyoto-p-chilensis-complete.svg:4](public/illustrations/kyoto/kyoto-p-chilensis-complete.svg#L4) は胴・首・頭が一体のパスで、エビはない。[SketchComparison.tsx:131](src/components/SketchComparison.tsx#L131) はフラミンゴに既定の線アニメーションを割り当てる。 |
| エリア別・全体のコンプリート称号 | 未実装 | [ReplicaGallery.tsx:401](src/replica/ReplicaGallery.tsx#L401) は保存画像の絞り込みと並び替えを行う。[adoptedAnimals.ts:1](src/content/adoptedAnimals.ts#L1) にエリアや称号の定義はない。旧版の進捗表示も [DrawingCollection.tsx:389](src/components/DrawingCollection.tsx#L389) のカード枚数のみ。[effects.tsx:17](src/dopagaki/effects.tsx#L17) の紙吹雪はDopa版の演出で、図鑑のエリア達成には未接続。 |
