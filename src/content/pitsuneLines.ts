export const pitsuneLines = {
  tutorial: {
    wave: ["やあ､ぼくは ピツネ。", "しっぽを使って絵を描くんだ！"],
    book: ["ねえ､一緒に スケッチ しない？", "描いた部分が動きだすよ！"],
    camera: [
      "まずは 動物の写真 を撮ってきて！",
      "ぼくが､途中まで描いてあげる！",
    ],
    cameraLoading: ["まずは､ 動物の写真 を撮って", "ぼくに見せてね！"],
    easel: ["動物を よーく観察 して、", "ぼくのスケッチを完成させてみて！"],
    loading: ["写真を見ながら", "スケッチを描いています。"],
    finish: [
      "チュートリアルはこれでおしまい！",
      "さあ､動物たちを描きにいこう！",
    ],
  },
  home: {
    recommendation: {
      beforeAnimal: "ピツネの今日のおすすめは ",
      afterAnimal: " だよ！",
    },
  },
  camera: {
    search: "動物を探しにいこう！",
    takePhoto: "動物の写真を撮ろう！",
    sampleFound: "キリンがいるよ！",
    animalFound: (name: string) => `${name}がいるよ！`,
    candidate: (name: string) => `${name}かも！`,
    checkWithPhoto: "写真を撮って確かめよう！",
    identifying: "動物の名前を調べているよ！",
    photoCelebration: "ステキな写真だね！",
  },
  drawing: {
    challengeSuffix: "を描いてみよう！",
    observePart: (part: string) => `${part}をよく観察してみて！`,
    observeTongue: "舌をよく観察してみて！",
    observeAgain: "もうすこし観察してみて！",
    freeDraw: "よ〜く観察してみて！",
    firstStrokeCheer: "いい線だね！",
    cheers: [
      "いいかんじ！",
      "よく見てるね！",
      "その調子！",
      "すてきな線だね！",
      "じっくり観察できてる！",
    ],
  },
  result: {
    formQuestion: "なんでこんな形なのかな？",
    success: "上手に描けたね！",
    completed: "スケッチができたね！",
    selfConfirmed: "見くらべて、確かめたね。",
    checkShape: "見えた形を確かめよう",
    checkObserved: "いま見えた姿を確かめよう。",
    compareObserved: "見えた形を見くらべよう。",
    foundFeature: "特徴を見つけたね！",
    sameAsAnimal: "実物でも、こんな形に見えた？",
    observeAnimalAgain: "実物の形を、もう一度見てみよう。",
    selfCheckQuestion: "実物とお手本を見くらべて、気づいたところはあった？",
    orientation: {
      noDrawing: {
        message: "まだ描かれていないよ。",
        suggestion: "見えた形を指で描いてみよう。",
      },
      small: {
        message: "小さな形が描けたね。横長に見えた？",
        suggestion: "見えた特徴を教えてね。",
      },
      vertical: {
        message: "縦と横、どちらに長いかな？",
        suggestion: "ヤギの目の黒いところを、もう一度見てみよう。",
      },
      horizontal: "横長の特徴を見つけたね！",
      uncertain: {
        message: "横長に見えた？",
        suggestion: "線の形だけでは分からないので、見えた特徴を教えてね。",
      },
    },
  },
  gallery: {
    emptyTabSuffix: "はまだありません。",
    emptySketch: "スケッチをマイギャラリーに保存すると、ここで見返せるよ。",
    photoHeading: "写真は撮影画面のマイギャラリーへ",
    photoGuide:
      "撮影した写真は、撮影画面から開くマイギャラリーで確認できます。",
  },
  dopa: {
    compare: "見くらべよう！",
    discovered: "大発見！",
    noticed: "気づけたね！",
    compareDrawing: "描いた形をお手本と比べよう。",
    compareAnimal: "実物とお手本を見て、気づいたところを確かめよう。",
    praises: [
      "神ってる！",
      "天才あらわる！",
      "激アツ！目が離せない！",
      "レジェンド級の観察力！",
      "ピツネもびっくり！",
      "その線、輝いてる！",
      "動物園のスターだね！",
      "もうプロの絵描きさん！",
    ],
    jackpot: "大当たり！",
    levelUp: (level: number) => `レベルアップ！ Lv.${level} 到達！`,
  },
} as const;

export const tutorialHighlights = {
  wave: ["ピツネ"],
  book: ["スケッチ"],
  camera: ["動物の写真"],
  easel: ["よーく観察"],
};
