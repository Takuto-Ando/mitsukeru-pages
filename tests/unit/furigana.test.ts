import { test, expect } from "vitest";
import { furiganaSegments } from "../../src/furigana/tokenize";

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

test("前後や途中の仮名を除き、文脈に合う漢字の読みを残す", () => {
  expect(furiganaSegments("もう一度、まつ毛を水の上で見る")).toEqual([
    { text: "もう" },
    { text: "一度", reading: "いちど" },
    { text: "、まつ" },
    { text: "毛", reading: "げ" },
    { text: "を" },
    { text: "水", reading: "みず" },
    { text: "の" },
    { text: "上", reading: "うえ" },
    { text: "で" },
    { text: "見", reading: "み" },
    { text: "る" },
  ]);
});

test("進行中の中と場所を示す中を読み分ける", () => {
  expect(
    furiganaSegments("進行中。水の中。聞き取り中。").filter(
      (segment) => segment.text === "中",
    ),
  ).toEqual([
    { text: "中", reading: "ちゅう" },
    { text: "中", reading: "なか" },
    { text: "中", reading: "ちゅう" },
  ]);
});

test("送り仮名で閉じる、出す、出る、消す、消えるを読み分ける", () => {
  expect(
    furiganaSegments("閉じる。出してね。出てくる。消してね。消える。").filter(
      (segment) => segment.reading,
    ),
  ).toEqual([
    { text: "閉", reading: "と" },
    { text: "出", reading: "だ" },
    { text: "出", reading: "で" },
    { text: "消", reading: "け" },
    { text: "消", reading: "き" },
  ]);
});

test("「を開く」と「が開く」の読みを区別する", () => {
  expect(
    furiganaSegments("アンケートを開く。ドアが開く。").filter(
      (segment) => segment.text === "開",
    ),
  ).toEqual([
    { text: "開", reading: "ひら" },
    { text: "開", reading: "あ" },
  ]);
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
