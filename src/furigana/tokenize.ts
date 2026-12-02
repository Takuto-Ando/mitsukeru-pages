import { FURIGANA_READINGS } from "./dictionary";
import generated from "./generated-readings.json";

const readings: Record<string, string> = { ...generated, ...FURIGANA_READINGS };

export type FuriganaSegment = { text: string; reading?: string };

const KANJI_RUN = /([\p{Script=Han}々]+)/u;

// 辞書の読みを保ったまま、仮名の部分をルビの範囲から外す。
function splitReading(word: string, reading: string): FuriganaSegment[] {
  const parts = word.split(KANJI_RUN);
  if (parts[1] === word) return [{ text: word, reading }];

  const pattern = parts
    .map((part, index) => {
      if (index % 2) return "(.+?)";
      return part
        .replace(/[ァ-ヶ]/g, (kana) =>
          String.fromCharCode(kana.charCodeAt(0) - 0x60),
        )
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
  const match = new RegExp(`^${pattern}$`, "u").exec(reading);
  if (!match) return [{ text: word, reading }];

  return parts.flatMap((text, index) =>
    text
      ? [{ text, reading: index % 2 ? match[(index + 1) / 2] : undefined }]
      : [],
  );
}

// 同じ漢字でも、前後の文脈で読みが決まるもの。
const CONTEXT_READINGS = new Map([
  [
    "中",
    {
      before:
        /(?:進行|記録|準備|観察|保存|確認|表示|撮影|ダウンロード|聞き取り)$/,
      reading: "ちゅう",
    },
  ],
  ["方", { before: /上の$/, reading: "ほう" }],
  ["日", { before: /(?:^|\D)1$/, after: /^に\d/, reading: "にち" }],
  ["本", { before: /3$/, reading: "ぼん" }],
  ["種", { after: /^を食べ/, reading: "たね" }],
  [
    "開",
    {
      before: /(?:を|撮影画面から|もう一度)$/,
      after: /^(?:く|き|いて)/,
      reading: "ひら",
    },
  ],
]);

// 辞書キーを長い順に並べた照合用リスト（最長一致）。
const KEYS = Object.keys(readings).sort((a, b) => b.length - a.length);
const BY_FIRST_CHAR = new Map<
  string,
  { word: string; segments: FuriganaSegment[] }[]
>();
for (const key of KEYS) {
  const entry = { word: key, segments: splitReading(key, readings[key]) };
  const list = BY_FIRST_CHAR.get(key[0]);
  if (list) list.push(entry);
  else BY_FIRST_CHAR.set(key[0], [entry]);
}

/** テキストを「素の文字列」と「ふりがな対象」に分割する（純粋関数）。 */
export function furiganaSegments(text: string): FuriganaSegment[] {
  const segments: FuriganaSegment[] = [];
  let buffer = "";
  let index = 0;
  const flush = () => {
    if (buffer) {
      segments.push({ text: buffer });
      buffer = "";
    }
  };
  while (index < text.length) {
    const matched = BY_FIRST_CHAR.get(text[index])?.find(({ word }) =>
      text.startsWith(word, index),
    );
    if (!matched) {
      buffer += text[index];
      index += 1;
      continue;
    }

    const end = index + matched.word.length;
    const context = CONTEXT_READINGS.get(matched.word);
    const wordSegments =
      context &&
      (!context.before || context.before.test(text.slice(0, index))) &&
      (!context.after || context.after.test(text.slice(end)))
        ? [{ text: matched.word, reading: context.reading }]
        : matched.segments;
    for (const segment of wordSegments) {
      if (segment.reading) {
        flush();
        segments.push({ ...segment });
      } else {
        buffer += segment.text;
      }
    }
    index = end;
  }
  flush();
  return segments;
}
