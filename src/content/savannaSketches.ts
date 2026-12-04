import type { Difficulty } from "./taskDifficulty";

type SavannaSketch = {
  group: string;
  difficulty: Difficulty;
  asset: string;
  animal: string;
  part: string;
  prompt: string;
  explanation: readonly [string, string];
  pens: readonly [string, string];
  shadow?: readonly [number, number?];
  inkLayer: "behind" | "above";
  region: readonly [number, number, number, number];
  layers: readonly string[];
};

// The illustrations, targets, and pens come from the drawing and result
// frames of the eight 912-series prototype flows.
export const savannaSketches: Record<string, SavannaSketch> = {
  meerkat: {
    group: "meerkat",
    difficulty: 1,
    asset: "meerkat-eyes",
    animal: "ミーアキャット",
    part: "目周り",
    prompt: "顔をよく観察してみて！",
    explanation: [
      "目の周りの黒い毛は、サングラスと同じように",
      "日差しを吸収し、目に入る光を和らげています。",
    ],
    pens: ["#64482b", "#89633f"],
    inkLayer: "above",
    region: [89, 310, 224, 115],
    layers: ["sky", "face", "eyes", "sun", "glasses", "lenses"],
  },
  "meerkat-claws": {
    group: "meerkat",
    difficulty: 2,
    asset: "meerkat-claws",
    animal: "ミーアキャット",
    part: "前足の爪",
    prompt: "爪をよく観察してみて！",
    explanation: [
      "前足の爪は、後ろ足の爪より長くなっています。",
      "巣を作ったり、掘ったりするのに役立ちます。",
    ],
    pens: ["#684d42", "#aea29e"],
    inkLayer: "above",
    region: [112, 371, 240, 212],
    layers: ["soil", "left", "right"],
  },
  "meerkat-tail": {
    group: "meerkat",
    difficulty: 3,
    asset: "meerkat-tail",
    animal: "ミーアキャット",
    part: "尻尾",
    prompt: "尻尾をよく観察してみて！",
    explanation: [
      "敵が近づいていないか周りを見渡すときに、",
      "後ろに立てて体を支えるバランス棒になります。",
    ],
    pens: ["#caab8c", "#60492f"],
    inkLayer: "behind",
    region: [118, 374, 231, 208],
    layers: ["sky", "body"],
  },
  "fennec-ears": {
    group: "fennec",
    difficulty: 1,
    asset: "fennec-ears",
    animal: "フェネック",
    part: "耳",
    prompt: "耳をよく観察してみて！",
    explanation: [
      "大きな耳で、わずかな音を聞き取って敵の気配を",
      "察知したり、熱を逃がして体温を調節しています。",
    ],
    pens: ["#efd8bb", "#efd1d6"],
    shadow: [0.19, 0.19],
    inkLayer: "behind",
    region: [36, 226, 336, 213],
    layers: ["body", "sun", "sky", "ground", "sand"],
  },
  "fennec-tail": {
    group: "fennec",
    difficulty: 2,
    asset: "fennec-tail",
    animal: "フェネック",
    part: "尻尾",
    prompt: "尻尾をよく観察してみて！",
    explanation: [
      "尻尾の先が黒いのは、砂漠でも目立つからです。",
      "これは仲間の居場所を知るのに役立ちます。",
    ],
    pens: ["#efd8bb", "#5f4429"],
    shadow: [0.19],
    inkLayer: "above",
    region: [100, 318, 226, 258],
    layers: ["body", "sky", "sand", "feet-left", "feet-right"],
  },
  "hippo-tail": {
    group: "hippo",
    difficulty: 1,
    asset: "hippo-tail",
    animal: "カバ",
    part: "尻尾",
    prompt: "尻尾をよく観察してみて！",
    explanation: [
      "尻尾が平たい三角なのは、糞を周りに撒き散らす",
      "「まきふん」をより広範囲にするためです。",
    ],
    pens: ["#776d6d", "#584c4c"],
    inkLayer: "above",
    region: [164, 276, 78, 147],
    layers: ["body", "sky", "ground"],
  },
  "hippo-teeth": {
    group: "hippo",
    difficulty: 2,
    asset: "hippo-mouth",
    animal: "カバ",
    part: "歯",
    prompt: "舌をよく観察してみて！",
    explanation: [
      "大きな歯で天敵と戦い、縄張りを守っています。",
      "口を大きく開けて、強さをアピールすることもあります。",
    ],
    pens: ["#fffdeb", "#c7945c"],
    shadow: [0.19],
    inkLayer: "above",
    region: [68, 286, 219, 239],
    layers: ["body", "sky", "water"],
  },
  "kyoto-h-cristata": {
    group: "kyoto-h-cristata",
    difficulty: 3,
    asset: "porcupine-quills",
    animal: "ヤマアラシ",
    part: "針",
    prompt: "針をよく観察してみて！",
    explanation: [
      "白黒のしま模様は、針を目立たせる警告色で、",
      "夜間でも敵を威嚇し遠ざけることができます。",
    ],
    pens: ["#55443c", "#7c6f69"],
    inkLayer: "above",
    region: [13.09, 230, 375.96, 348],
    layers: ["body", "ground", "sky"],
  },
};

const savannaTasksByGroup: Record<string, readonly [string, string, string]> = {
  meerkat: ["meerkat", "meerkat-claws", "meerkat-tail"],
  fennec: ["fennec-ears", "fennec-tail", "fennec-tail"],
  hippo: ["hippo-tail", "hippo-teeth", "hippo-teeth"],
  "kyoto-h-cristata": ["kyoto-h-cristata", "kyoto-h-cristata", "kyoto-h-cristata"],
};

export function savannaTaskFor(group: string, difficulty: Difficulty = 2) {
  return savannaTasksByGroup[group]?.[difficulty - 1];
}
