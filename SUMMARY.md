# 図鑑・フラミンゴの確認結果

作業ブランチは `prep/20261202-zukan-extras`。実装前の3項目はいずれも未実装だった。コードの根拠は [CHECK.md](CHECK.md) に記録した。

| 項目 | 実装したもの | 残作業 |
| --- | --- | --- |
| 未取得動物の鳴き声 | マイギャラリーから図鑑を開き、未取得カードのシルエットをタップできる。録音がある場合は1タップで3回再生し、別のカードのタップや図鑑を閉じたときに停止する。録音がない場合は「準備中」と表示する。 [FieldGuide.tsx](src/replica/FieldGuide.tsx#L56)・[animalCall.ts](src/replica/animalCall.ts#L3) | 録音は未同梱。利用できる短い実録音を `src/assets/animal-calls/<採用動物ID>.mp3` に配置し、実機で再生を確認する。外部素材の取得は環境のDNS制限により実施できなかった。 |
| フラミンゴのアニメーション | 完成結果でエビを嘴より背面に描画し、最後は頭と描いた嘴を初期位置より72 SVG単位上げる。600単位の表示枠で頭部の最上端の制御点は上端から71単位に収まる。 [SketchComparison.tsx](src/components/SketchComparison.tsx#L150)・[FlamingoShrimpBite.tsx](src/components/FlamingoShrimpBite.tsx#L33) | ブラウザーでの動きと見切れの目視確認。 |
| コンプリート称号 | 採用30グループの保存済みスケッチをエリア別・全体で集計する。旧記録の別IDと重複は同一の採用グループにまとめる。各メーターが満了したとき、同じ集計結果から「称号：［文言未定］」を表示する。通常版にエリア別の紙吹雪は存在せず、既存の紙吹雪への変更はない。 [fieldGuide.ts](src/content/fieldGuide.ts#L56)・[FieldGuide.tsx](src/replica/FieldGuide.tsx#L15) | エリア別・全体の称号文言を確定後、TODOの箇所を差し替える。 |

エリアの区分は京都市動物園の案内を参考にし、対象はアプリの採用動物に統一した。 [夜間展示エリア](https://zoo.city.kyoto.lg.jp/zoo/event/20260828-85343.html)・[ゾーン別の動物](https://zoo.city.kyoto.lg.jp/zoo/foodsupporter/)・[京都の森](https://zoo.city.kyoto.lg.jp/zoo/institution/area/kyotonomori/)・[ナマケモノの展示場所](https://zoo.city.kyoto.lg.jp/zoo/event/20240225-74747.html)

## 検証結果

- Node.js 24.22.3で `npm test` は47ファイル・509件すべて成功。`npm run build`、変更したソースとテストのPrettier検査も成功。
- 一時的な無音MP3で、命名規則に合う録音がビルドへ取り込まれることを確認した。テスト用素材は成果物から除いた。
- ギャラリーのPlaywrightテストは開発サーバーが `listen EPERM` で起動できず未確認。ブラウザーでの見た目・実音も未確認。
