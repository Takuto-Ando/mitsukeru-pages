# 送信先を zooketch@gmail.com のドライブへ移行＋日付別フォルダ

- gas/Code.gs を日付別フォルダ版に更新した。「ズーケッチ提出」の中に
  描いた日（Asia/Tokyo）の yyyy-MM-dd サブフォルダを作って PNG/JSON を保存する。
  一覧シート「ズーケッチ提出一覧」は従来どおり1枚に追記する。
- 移行手順:
  1. zooketch@gmail.com で script.google.com にログインし、新規プロジェクトに
     この Code.gs を貼る。TOKEN は現在の Cloudflare シークレットと同じ文字列にする
     （違う文字列にする場合は Cloudflare 側の ZOOKETCH_SHARE_TOKEN も合わせる）。
  2. ウェブアプリとしてデプロイ（実行: 自分 / アクセス: 全員）。/exec URL を控える。
  3. Cloudflare Pages（zooketch）の ZOOKETCH_SHARE_ENDPOINT を新しい URL に
     差し替えて再デプロイする。
  4. テスト送信し、zooketch@gmail.com のドライブに
     「ズーケッチ提出/yyyy-MM-dd/」ができて絵が入ることを確認する。
- 既存の antaku7585 側のフォルダ・シートは移行後も消さない（過去分の保管）。
