import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SketchComparison } from "../../src/components/SketchComparison";
import { groups } from "../../src/content/groups";
import { taskById } from "../../src/content/tasks";

const id = "kyoto-p-chilensis";
const scene = taskById[id].scene;
const answer = groups.find((group) => group.id === id)!.answer;

function result(completed: boolean) {
  return renderToStaticMarkup(
    createElement(SketchComparison, {
      strokes: [
        [
          { x: 460, y: 214 },
          { x: 512, y: 246 },
        ],
      ],
      scene,
      answer,
      completed,
      animateDrawingFor: id,
      initialMode: "drawing",
      unrestrictedDrawing: true,
    }),
  );
}

test("フラミンゴの完成結果では描いた嘴の後ろにエビを配置する", () => {
  const html = result(true);
  const shrimp = html.indexOf('data-testid="flamingo-shrimp"');
  const head = html.indexOf('data-testid="flamingo-head"');
  const beak = html.indexOf('data-testid="user-lines"');

  expect(shrimp).toBeGreaterThan(-1);
  expect(head).toBeGreaterThan(shrimp);
  expect(beak).toBeGreaterThan(head);
  expect(html).toContain('viewBox="0 0 600 600"');
  expect(result(false)).not.toContain('data-testid="flamingo-shrimp"');
});
