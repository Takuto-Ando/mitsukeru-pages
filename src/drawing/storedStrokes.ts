import type { Stroke, StrokeStyle } from "../types";

export function isStoredStrokeList(value: unknown): value is Stroke[] {
  if (!Array.isArray(value)) return false;
  for (const stroke of value) {
    if (!Array.isArray(stroke) || !stroke.length) return false;
    for (const point of stroke) {
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y))
        return false;
    }
  }
  return true;
}

export function isStoredStyleList(
  value: unknown,
): value is (StrokeStyle | null)[] {
  return (
    Array.isArray(value) &&
    value.every(
      (style) =>
        style === null ||
        (style &&
          typeof style.color === "string" &&
          Number.isFinite(style.width) &&
          (style.fill === undefined || typeof style.fill === "string") &&
          (style.stamp === undefined || typeof style.stamp === "string")),
    )
  );
}
