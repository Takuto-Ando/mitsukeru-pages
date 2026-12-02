# 画像認識モデルの再開と再取得

調査対象は `prep/20261202-model-recovery` の作業開始時点 `9a5ae9b` にある通常ビルド（Figma v2）。以下の行番号は同コミットのもの。

タブを閉じて開き直した後も、撮影画面の **Now Loading…** から、消失したモデルを取得し直す経路は既にあった。保存したファイルをワーカーが開けず、キャッシュにそのファイルが残る場合は、ボタンを押しても同じファイルの読み込みを繰り返す経路があった。

## モデルの取得と保存

| 対象 | 作業前の挙動 | 根拠 |
| --- | --- | --- |
| BioCLIPの取得 | 固定リビジョンのHugging Face URLから、INT8画像エンコーダー（87,384,964バイト）を取得する。通信エラーやHTML応答は失敗とする。Web Locksが使える環境ではタブ間の取得を直列化する。 | `src/recognition/bioclip-model.json:1–6`、`src/recognition/photoModel.ts:47–96` |
| BioCLIPの保存 | Cache Storageの `zooketch-bioclip-v1` に、同一オリジンの合成URLをキーとして保存する。旧版のHugging Face URLキーも読み取る。ページ側の `photoModelCached()` はエントリの有無を調べ、実際のバイト数はワーカーによる本体読み出し時に確認する。 | `src/recognition/photoModel.ts:11–21,39–45,78–87,145–188` |
| YOLOXの保存 | 白枠用の同梱YOLOXは別のCache Storageに保存する。保存確認でも本体を読み、サイズ違い・読み出し失敗をキャッシュミスとして扱う。 | `src/recognition/liveModel.ts:3–39,56–98` |
| IndexedDB | Figma v2のIndexedDBは撮影・ギャラリーと共有待ちデータに使う。モデルの保存先は上記のCache Storage。 | `src/replica/storage.ts:3–6,29–40,78–90` |

## 起動、障害検出、操作

| 場面 | 作業前の挙動 | 根拠 |
| --- | --- | --- |
| アプリの起動 | `ReplicaApp` がYOLOXとBioCLIPの事前準備を有効にする。約350ms後、オンライン復帰時、表示状態の変更時に呼ばれる。BioCLIPのキャッシュ存在確認はYOLOXの取得・準備待ちの後に行う。 | `src/replica/ReplicaApp.tsx:199–205`、`src/recognition/useModelPreload.ts:23–85` |
| 初回チュートリアル | 紹介の最終ページから **Now Loading…** のダイアログを開く。2モデルの取得・保存を待ち、失敗時は **もう一度試す** を表示する。 | `src/replica/ReplicaApp.tsx:676–699`、`src/replica/TutorialModelDownload.tsx:35–98,174–183` |
| 撮影画面 | **つづきから** で撮影へ進むと、種識別の準備がキャッシュを確認する。未保存で自動取得を控える接続では `deferred`、取得・準備・推論の障害が自動再試行後も続けば `failed` になる。撮影ストリームの準備後に **Now Loading…** 内の **ダウンロード** または **もう一度試す** が出る。 | `src/replica/ReplicaApp.tsx:371–389,648–653`、`src/recognition/photoModel.ts:23–36`、`src/recognition/useLiveSpecies.ts:217–220,282–357,377–389`、`src/replica/ReplicaCamera.tsx:154–159,483–487,749–764`、`src/replica/TutorialModelDownload.tsx:102–132,174–183` |
| ワーカーと読み出し | WASMセッションはワーカーで作る。ページが隠れた際や `pagehide` でワーカーを終了する。再起動時は保存バイトからセッションを作り直す。サイズ違いのエントリは削除し、読み出し例外では旧キーも試す。オンラインなら再取得を試す。WASMの初期化・推論失敗、ワーカー異常、タイムアウトは `unavailable` になる。 | `src/recognition/species.worker.ts:15–17,49–51,193–237`、`src/recognition/species.ts:41–60,145–188`、`src/recognition/photoModel.ts:145–188` |
| 写真確認 | 自動取得を見送る場合は手動選択に進める。取得・準備・推論処理が失敗した場合は失敗表示と手動選択が残る。撮影時の再取得操作へは **撮りなおす** から戻れる。 | `src/recognition/usePhotoIdentification.ts:54–116`、`src/replica/ReplicaPhotoReview.tsx:161–176,281–295`、`src/replica/ReplicaApp.tsx:391–394` |

## 修正対象とした経路

- **保存済みファイルを再取得できない場合**。バイト数が正しくてもWASMセッション作成に失敗すると、モデルは保存されたままになる。作業前の撮影画面の再試行は、キャッシュがある限り同じファイルを渡していた。ストレージ消失やサイズ違いからの復旧とは別のケースになる。`src/recognition/useLiveSpecies.ts:304–347,384–389`、`src/recognition/photoModel.ts:59–60,155–168`、`src/recognition/species.worker.ts:49–51,219–237`
- **保存済みでも起動時の準備が遅れる場合**。作業前はYOLOXの取得とワーカーの待機がBioCLIPのキャッシュ確認より先にあった。撮影画面へ進むと独立した確認があるが、タイトルでの事前準備はYOLOXの失敗や待ち時間の影響を受けた。`src/recognition/useModelPreload.ts:49–77`、`src/recognition/useLiveSpecies.ts:304–336`
- **保存済みでもオフラインでワーカーを起動できない場合**。通常ビルドでは識別ワーカーを事前キャッシュから外し、Service Worker制御下での初回要求時に保存していた。Service Workerは初回のタブを `clients.claim()` しないため、初回タブでONNXを保存できても、識別ワーカーがオフライン用キャッシュに入らない場合があった。`src/replica-main.tsx:15–34`、`scripts/offline-plugin.ts:171–181`、`scripts/offline-worker.ts:18–22,37–43,67–77`

既存のPlaywrightテストは、タブ再開後の手動再取得と、保存済みモデルを使うワーカーの一時的な障害からの復旧をモックで扱う。実ブラウザの保存領域や実モデルの復旧は、このテストの確認範囲外。`tests/e2e/figma-v2-recognition.spec.ts:490–652`
