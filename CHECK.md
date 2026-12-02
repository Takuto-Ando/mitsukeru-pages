# 実装前の確認

確認対象は `prep/20261202-area-celebration` の着手時点のコード。

| 対象 | 確認結果 |
| --- | --- |
| 通常版（Figma v2） | `src/replica/ReplicaApp.tsx` は撮影時に写真を保存し、スケッチの完了時に同じ記録へ `sketch` を保存する。 `src/replica/ReplicaGallery.tsx` の通常版はスケッチ付きの記録を一覧に載せる。保存済み動物のエリア別・全体の進捗集計と達成判定は見当たらなかった。 |
| 旧版と将来機能 | `src/components/DrawingCollection.tsx` の進捗は保存枚数。 `ZooMap.tsx` は観察した動物の種類数を表示する模式図。 `src/future/courses.ts` と `extras.ts` にコースや月間目標などの判定がある。これらはいずれも展示エリアの達成判定には使われていない。 |
| 紙吹雪 | `src/dopagaki/effects.tsx` の `fireConfetti` は旧版 Dopa の保存やレベルアップなどで使う Canvas 演出。表示中の操作を妨げず、約2秒で自動終了する。動きを減らす設定とバックグラウンド時の停止に対応する。既存の呼び出し元に全エリア制覇の判定は見当たらなかった。 |
| 通常版の既存演出 | `src/components/ChallengeIntro.tsx` の `SketchCelebration` は個々のスケッチ完了を祝う。エリアの達成状況に関係なく結果画面の前に表示される。 |
| 対象動物 | `src/content/adoptedAnimals.ts` が通常版で新規観察に選べる30枠を定める。フラミンゴとヤギ・ヒツジには同じ枠に数える別IDがある。 |
