import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

test("カバの歯の点線は通常の原画に含まれず、ヒント素材にだけ揃っている", () => {
  const artwork = (name: string) =>
    readFileSync(`public/illustrations/figma-sketch/savanna/hippo-mouth-${name}.svg`, "utf8");
  const dashedHint = /stroke="#D6D6D6"/g;

  expect(artwork("draw")).not.toMatch(dashedHint);
  expect(artwork("guide").match(dashedHint)).toHaveLength(6);
  expect(artwork("example").match(dashedHint)).toHaveLength(6);
});
