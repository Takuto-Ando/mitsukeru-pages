import { test, expect } from "vitest";
import { photoReviewSummary } from "../../src/content/photoReviewSummaries";
import { savannaSketches } from "../../src/content/savannaSketches";
import { furiganaSegments } from "../../src/furigana/tokenize";

test("もう一度では一度だけにふりがなを付ける", () => {
  expect(furiganaSegments("もう一度")).toEqual([
    { text: "もう" },
    { text: "一度", reading: "いちど" },
  ]);
});

test("熟語は最長一致でまとめて読みが付く", () => {
  const segments = furiganaSegments("目に入る光の量を調節する黒い部分");
  const withReading = segments.filter((s) => s.reading);
  expect(withReading).toContainEqual({ text: "目", reading: "め" });
  expect(withReading).toContainEqual({ text: "光", reading: "ひかり" });
  expect(withReading).toContainEqual({ text: "量", reading: "りょう" });
  expect(withReading).toContainEqual({ text: "調節", reading: "ちょうせつ" });
  expect(withReading).toContainEqual({ text: "黒", reading: "くろ" });
  expect(withReading).toContainEqual({ text: "部分", reading: "ぶぶん" });
});

test("動物園は単漢字に分解されず熟語で読む", () => {
  const segments = furiganaSegments("京都市動物園で観察しよう");
  expect(segments).toContainEqual({ text: "京都市", reading: "きょうとし" });
  expect(segments).toContainEqual({ text: "動物園", reading: "どうぶつえん" });
  expect(segments).toContainEqual({ text: "観察", reading: "かんさつ" });
});

test("瞳孔は どうこう と読む", () => {
  const segments = furiganaSegments("横長の瞳孔");
  expect(segments).toContainEqual({ text: "横長", reading: "よこなが" });
  expect(segments).toContainEqual({ text: "瞳孔", reading: "どうこう" });
});

test("かなだけの文はそのまま返る", () => {
  expect(furiganaSegments("ピツネと いっしょに かこう")).toEqual([
    { text: "ピツネと いっしょに かこう" },
  ]);
});

test("分割しても元の文字列と一致する", () => {
  const source =
    "アカゲザルは木の上と地面の両方で生活し、果実や若葉、昆虫などを食べます。";
  const joined = furiganaSegments(source)
    .map((s) => s.text)
    .join("");
  expect(joined).toBe(source);
});

test("読み込みやダウンロード、準備の「中」はちゅうと読む", () => {
  for (const phrase of ["読み込み中", "ダウンロード中…", "準備中"]) {
    expect(furiganaSegments(phrase)).toContainEqual({
      text: "中",
      reading: "ちゅう",
    });
  }
  expect(furiganaSegments("箱の中")).toContainEqual({
    text: "中",
    reading: "なか",
  });
});

test("トップの「動きだせ」では送り仮名に重ねず、動に「うご」と振る", () => {
  expect(furiganaSegments("描きたせ、動きだせ！")).toContainEqual({
    text: "動",
    reading: "うご",
  });
});

test("草原の新しい8課題と撮影カードでは漢字を文脈に合う読みで振る", () => {
  const expected = {
    meerkat: {
      目周り: "めまわり",
      日差: "ひざ",
      吸収: "きゅうしゅう",
      和: "やわ",
    },
    "meerkat-claws": {
      前足: "まえあし",
      後ろ足: "うしろあし",
      爪: "つめ",
      巣: "す",
    },
    "meerkat-tail": { 尻尾: "しっぽ", 敵: "てき", 棒: "ぼう" },
    "fennec-ears": {
      耳: "みみ",
      気配: "けはい",
      察知: "さっち",
      体温: "たいおん",
    },
    "fennec-tail": { 尻尾: "しっぽ", 砂漠: "さばく", 居場所: "いばしょ" },
    "hippo-tail": {
      平たい: "ひらたい",
      三角: "さんかく",
      糞: "ふん",
      撒: "ま",
      散: "ち",
    },
    "hippo-teeth": {
      歯: "は",
      天敵: "てんてき",
      戦: "たたか",
      縄張り: "なわばり",
    },
    "kyoto-h-cristata": {
      針: "はり",
      警告色: "けいこくしょく",
      夜間: "やかん",
      威嚇: "いかく",
    },
  };
  for (const [id, words] of Object.entries(expected)) {
    const { group, animal, part, prompt, explanation } = savannaSketches[id];
    const segments = [
      `${animal}の${part}`,
      prompt,
      ...explanation,
      photoReviewSummary(group)!,
    ].flatMap(furiganaSegments);
    for (const [text, reading] of Object.entries(words))
      expect(segments, id).toContainEqual({ text, reading });
    expect(
      segments.filter(({ text, reading }) =>
        !reading && /[\p{Script=Han}々]/u.test(text),
      ),
      id,
    ).toEqual([]);
  }
  expect(furiganaSegments(photoReviewSummary("hippo")!)).toContainEqual({
    text: "上がって",
    reading: "あがって",
  });
});
