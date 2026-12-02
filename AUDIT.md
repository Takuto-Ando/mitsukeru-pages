# ズーケッチ UI 監査

対象は `prep/20261202-invariants` の開始時点 `9a5ae9b`。公開用 Figma v2 の通常フローと旧 URL の同一本体を中心に、共通の辞書とカード書き出しも確認した。旧版ビルドと未接続機能で見つけた個別の差は要判断に記載する。

Node.js 24.22.3 で変更前の `npm test` 503件と `npm run build` が通過した。ローカルポートの待受は EPERM、Chromium は起動時に `shutdown` が EPERM、WebKit は OS 依存ライブラリ不足だった。表示に関する候補は CSS、アセット、既存 E2E のアサーションから判定した。実機での表示は未確認。

## 候補の抽出

```sh
rg -ni 'font-family|\.font =|ui-font|ADOBE_FONTS' src index.html
rg -n -g '*.css' 'ruby|--ruby-(size|aspect)' src
rg -n -g '*.ts' -g '*.tsx' '読[み込]+中|準備中|ダウンロード中|保存中|確認中|記録中|観察中|表示中|取得中' src
rg -n 'ZooCardSummary|SketchResultCardFooter|design3-photo-(meta|fact)|replica-gallery-photo-fact' src
rg -n 'theme-color|body:has|safe-area|data-screen|--entry-meadow' src index.html
rg -n 'BubbleLine|pitsune-bubble|gallery-card-(controls|switch)|design3-actions|result-actions' src
rg -n 'viewBox|filterUnits|feOffset|feGaussianBlur' public/figma/entry/{camera-bubble,sketch-bubble}.svg
```

| 項目 | 修正前の候補 | 判定 |
| --- | --- | --- |
| 1 書体 | DOM は Adobe Fonts の B が有効なとき共通の family とウェイト600。ギャラリーのスケッチ PNG と比較画像は `src/notebook/images.ts` で Zen Maru Gothic を固定。未接続の `src/future/photoCard.ts` にも同じ固定指定。 | カード描画の固定指定を修正対象とする。Adobe Fonts の配信設定と画像化済みのロゴは要判断。 |
| 2 ふりがな | `src/replica/replica.css` の撮影後見出しと「修正」にサイズ・間隔・位置の個別指定、`src/replica/photo-review.css` の「候補」に濃さの個別指定。単字辞書の「中」は「なか」で、「ダウンロード中」等にも適用される。 | 公開版は共通のルビ表示へ揃える。進行中を表す語に読みを登録し、「水の中」などの読みを維持する。 |
| 3 カードの解説 | 撮影直後はメタ情報の下11px、ギャラリー写真は12px、完成スケッチと保存済みスケッチは10px。ギャラリー写真とスケッチは解説を画像の左端から追加で4px・5px内側に配置。スケッチだけ解説のサイズと行の収め方も別指定。 | 撮影後の写真カードに合わせ、メタ情報直下の間隔、内容の左端、解説の行処理を共通化する。カード外枠からの絶対座標は画像比率やカードの目的に関わるため要判断。 |
| 4 画面外の色 | `index.html` の `theme-color` はクリーム固定。ギャラリーは画面の上がオレンジで下がクリーム、ピツネの案内とチュートリアル終了は下が緑。課題の背景もオレンジ。 | ページとブラウザに上端色を渡し、下端側は各画面の背景色を延長する。iOS のブラウザ UI の描画は要実機確認。 |
| 5 ピツネの吹き出し | 撮影とスケッチの SVG は影を内包し、フィルター領域はそれぞれの viewBox と一致。発話本体は一行固定。 | 影の資産と重なり順は既存のまま、発話が吹き出し内で折り返せるようにする。影の濃さと実機での見え方は要判断。 |
| 6 ボタンとセリフ | 320 × 568では撮影枠の高さだけで約392pxあり、吹き出しと操作列の高さを加えるとシャッターが下端を越える。写真確認は操作ラベルが一行固定で、アルバム詳細は切替と閉じる・保存領域が固定幅。認識結果とヒントのセリフは文字数に応じて下限なく縮小。 | 撮影枠を空き高に収め、写真確認・アルバム詳細の操作は利用可能な幅に合わせる。セリフは文字サイズに下限を設けて折り返す。 |

## 要判断

- 管理者の Adobe Fonts キットに B が登録され、対象ドメインで実フォントが読み込まれるか。仕様どおり、キット未設定・取得失敗時は同梱書体が使われる。輪郭化したロゴや未接続のタイムラプス SVG の文字を変更するかは要判断。
- 撮影後のカードと保存カードで、画像比率やヘッダーを越えて解説の絶対座標まで同じにするか。旧版ビルドのカード組版とルビ寸法も公開版に揃えるか。
- iOS Safari、ホーム画面追加、Capacitor の上下端とピツネの吹き出し・影を端末で確認する。現在の影の濃さや形を変更する場合はデザイン判断。
