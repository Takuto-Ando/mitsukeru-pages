# 画像認識モデル再取得の作業結果

作業対象は `prep/20261202-model-recovery`。タブ再開後の撮影画面には **Now Loading…** の再試行が既にあった。保存済みBioCLIPの読み込みに失敗し続ける場合の再取得と、起動時のキャッシュ再利用を修正した。作業前の根拠は [CHECK.md](CHECK.md) に記載した。

## 実装したもの

- 撮影画面の **もう一度試す** では保存済みBioCLIPでワーカーを再起動し、セッションの準備に再び失敗した場合は、オンラインならモデルを取り直して読み込む。同じ **Now Loading…** に取得進捗が出る。一時的なワーカー障害が解消した場合は保存済みモデルを使う。`src/recognition/useLiveSpecies.ts:304–356`、`src/recognition/photoModel.ts:47–99,126–154`
- 起動時は保存済みBioCLIPを確認し、YOLOXの取得・準備と並行して読み込む。未保存のBioCLIPを自動取得するときは引き続きYOLOXを優先する。`src/recognition/useModelPreload.ts:23–70`
- 通常ビルドのService Workerは識別ワーカーを事前キャッシュする。ONNXは引き続きモデル取得時に保存する。`scripts/offline-plugin.ts:165–181`

## 検証結果

- Node.js `v24.22.3`。`npm ci --offline --ignore-scripts` でロックファイルの依存を導入した。通常の導入ではネットワーク制限があり、ローカルキャッシュでの導入時もesbuildのインストールスクリプトが `spawnSync EPERM` になった。
- `npm test` は45ファイル・509件すべて通過。再取得と同時要求の共有、再取得時のHTTP障害で保存済みモデルを保持すること、YOLOX待ちと保存済みモデルの読み込み、識別ワーカーの事前キャッシュを確認した。`npm run build` と変更したTypeScriptファイルのPrettierチェックも通過した。
- 生成した `dist/sw.js` の事前キャッシュに識別・検出ワーカーと共有WASMの両資材が含まれることを確認した。
- Playwrightは開発サーバーの `127.0.0.1:5175` への `listen EPERM` で開始できず、ブラウザ上の結果は未確認。
- Gitの管理ディレクトリが読み取り専用で、`git add` の `index.lock` 作成に失敗した。変更はこのworktreeにあり、コミットは保留。

## 実機で確認すること

- iPhone SafariとAndroid Chromeで、HTTPSの同じURLから初回取得を完了する。Service Workerの準備後に関連タブとブラウザを閉じ、オフラインで開き直して **つづきから** へ進む。実際の撮影でピツネが動物名を表示することを確かめる。
- 端末がモデルのCache Storageを失った状態で、**Now Loading…** が手動のダウンロードを案内するか、通信障害の後に再試行を案内する場合を確認する。ボタンを押し、シャッターが使えることと、取得後に実モデルで認識できることを確かめる。
- 端末のストレージ不足やSafariの保存制限で再取得できない場合は、失敗表示から再試行でき、撮影後に手動で動物を選べることを確かめる。Capacitor版を配布する場合は、そのアプリ固有の保存領域でも再起動を確認する。
