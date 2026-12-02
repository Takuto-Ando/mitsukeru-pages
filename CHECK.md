# コンプリート判定の事前監査

`prep/20261202-completion-logic` の監査起点は `9a5ae9b`。この版には、動物の収集を数える図鑑・エリアのコンプリート判定、進捗メーター、「あと〇〇種類！」の表示がない。動物集合の分母・分子はいずれも未定義。以下は、現行の表示が参照する集合と、将来の集計に使えるデータの監査結果。

## 現行画面が数えるもの

| 表示・経路 | 対象集合 | 分母・分子または残数 |
| --- | --- | --- |
| 通常版「マイギャラリー」 | `ReplicaApp` が IndexedDB の `gallery` から読む観察記録。`ReplicaGallery` は `sketch` がある記録を日付順に並べ、同じ記録の `photo` を写真タブに表示する | 種類の分母・分子なし。空枠は `max(0, 6 - entries.length)`。6は最低表示枠数で、7件以上も並ぶ。 [入口](src/main.tsx#L4)・[記録の読込](src/replica/ReplicaApp.tsx#L289)・[表示フィルター](src/replica/ReplicaGallery.tsx#L401)・[空枠](src/replica/ReplicaGallery.tsx#L652) |
| 旧版の「図鑑 (N)」と観察カード枚数 | `collectionCount` は IndexedDB の `observations.count()`、ノート表示中は読込結果の `data.length`。旧 Replica ギャラリーも写真・スケッチ別に観察記録を表示する | 1記録を1枚として計数。種類の分母なし。「もっと見る」の残りは `drawings.length - visibleCount` 枚で、初期表示は12枚。 [旧版の枚数](src/App.tsx#L258)・[ストアの件数](src/notebook/storage.ts#L90)・[図鑑ボタン](src/App.tsx#L1046)・[残りの枚数](src/components/DrawingCollection.tsx#L381) |
| モデル準備画面の進捗メーター | 認識モデルのダウンロード進捗 | 表示は0〜100%。動物集合を参照しない。 [メーター](src/replica/TutorialModelDownload.tsx#L138) |
| エリア別の収集進捗 | 該当画面・集計元なし | 分母・分子・残数なし。カタログの `category` は哺乳類などの分類。 [カタログ](src/content/kyoto-catalog.json) |

## 監査結果

### (a) 素材待ち

通常版では、写真確認で手動選択できる動物を `adoptedGroups` に絞り、`observationTaskFor` がグループIDと難易度から課題を選ぶ。採用30枠すべてで、難易度未指定・1・2・3のいずれでも該当グループの課題が選ばれ、描画用と完成見本の素材が存在した。素材の `draft` は仮素材が使える状態を含む。`groups.answer.kind` の `pending` は仮課題にも付くため、素材待ちの判定に流用できない。「スケッチの準備中」は描画へ進む途中の画面。 [候補](src/replica/ReplicaApp.tsx#L724)・[課題の選択](src/replica/preferences.ts#L71)・[仮課題](src/content/kyotoDrafts.ts#L60)・[グループ定義](src/content/groups.ts#L220)・[準備画面](src/components/IntroFlow.tsx#L199)

公式図鑑の98種と仮課題78件は旧記録からも参照できる。ここには `exhibitPaused` が付いた `kyoto-p-unifilis` など、通常版の新規観察30枠に含まれない種もある。98種全件や `groups` 全件をそのまま分母に使うと、通常版の写真確認から選べない枠まで要求する。 [カタログ抽出](src/content/kyotoCatalog.ts)・[採用枠](src/content/adoptedAnimals.ts#L8)・[カタログのテスト](tests/unit/kyotoCatalog.test.ts)

### (b) 写真撮影で解放できない枠

「おとぎの国」やファンタジー枠の定義、解放条件、専用の収集状態は監査対象版に見当たらなかった。通常版は写真を撮影時に保存し、動物が判明すると `groupId`・`taskId` を同じ記録に保存する。見本写真ではキリンが設定される。スケッチ保存は同じ記録IDを再利用する。写真の識別、実際の撮影、スケッチの保存は、それぞれ別の達成条件になり得る。 [撮影と見本写真](src/replica/ReplicaApp.tsx#L421)・[写真の識別](src/replica/ReplicaApp.tsx#L461)・[スケッチ保存](src/replica/ReplicaApp.tsx#L542)

### (c) 旧ID・重複ID

- `ReplicaRecord.id` は観察記録ID。IndexedDB の `keyPath: "id"` と `put`、読込時の `Map`、表示中の更新で同じ記録をまとめる。同じ動物を別の記録IDで保存すれば別カードになる。旧ノートも移行時に同じ記録IDをスキップし、同じ動物の別カードを保存できる。 [ストア](src/replica/storage.ts#L29)・[保存](src/replica/storage.ts#L118)・[読込時の統合](src/replica/ReplicaApp.tsx#L289)・[旧ノート移行](src/notebook/storage.ts#L60)・[保存テスト](tests/unit/collection.test.ts#L39)
- `adoptedAnimalById` は正規IDと別名IDを同じ採用枠に結び付ける。`sheep` は `goat`、`kyoto-p-ruber` と `kyoto-p-roseus` は `kyoto-p-chilensis` に解決する。採用枠は30、別名込みのキーは33。種類を数える場合はキー数、`taskId` 数、カード枚数のどれでも重複が起き得る。 [ID対応表](src/content/adoptedAnimals.ts#L195)
- ギャラリーの `entrySummary` は `groupId` → 課題の `groupId` → 動物名 → 見本キリンの順で説明を引く。これは説明用のフォールバックで、旧記録のIDを書き換えたり、収集枠を数えたりする処理はない。 [説明の参照](src/replica/ReplicaGallery.tsx#L194)・[旧名の対応](src/content/zooAnimalSummaries.ts#L34)

### (d) エリア別と全体

エリア割当と収集集計が未実装のため、現行コードでの定義のずれは判定対象外。将来実装する場合は、採用対象・素材の公開状態・解放経路を適用した同じ正規ID集合から、各エリアと全体を算出すると整合する。全体の対象をエリアの和集合とする場合、複数エリアに属する同じIDは1回だけ数える。

## 実装前に決める仕様

| 判断項目 | 選択肢と影響 |
| --- | --- |
| 素材待ちの枠 | 仮素材でプレイできる枠まで含めると、現行の採用枠を活かせる。審査済み素材に限定すると、対象が絞られる。素材待ちの予告カードは表示できるが、達成可能になる前に分母へ加えると残数が消えない。 |
| ファンタジー枠 | 撮影で達成できる枠だけで全体を数えると、撮影だけで達成できる。全体にファンタジー枠を含めるなら、撮影以外の解放経路が使える時点で計上する。独立した達成目標にすると、両方の進捗を別々に確認できる。 |
| 獲得条件と旧記録 | 識別済み写真を数えるとスケッチ前に進み、スケッチ保存を条件にすると描画後に進む。見本キリン・旧記録・後から削除した観察を達成に反映するかで既存利用者の初期進捗や削除後の進捗が変わる。同じ採用枠の別名は正規IDへ寄せて重複を防げる。 |
| エリアと対象追加 | 複数エリア所属を許す場合、全体を正規IDの和集合で数えると各エリアの合計とは一致しないことがある。対象0件のエリアを準備中にするか達成扱いにするか、対象追加時に既存の達成を再判定するかを決める。 |

現行ユーザー向けの集計に修正が必要な不整合は確認できなかった。採用枠のID衝突と、各難易度で選ばれる課題の素材欠落を検出する単体テストを追加した。 [追加テスト](tests/unit/kyotoCatalog.test.ts)
