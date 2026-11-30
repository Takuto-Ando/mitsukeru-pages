import { useLayoutEffect, useMemo, useRef } from "react";
import { assetPath } from "../content/artwork";
import { getStrokeStyle } from "../drawing/styles";
import type { Point, Stroke } from "../types";

// Coordinates within the Figma branch group, mapped to the drawing's scene.
const branch = { x: 440, y: 8, width: 126 * 1.36, height: 205 * 1.26 };
const branchPivot = { x: 602, y: 26 };
const mouth = { x: 326, y: 305 };
const firstBiteAt = 1650;
const biteDuration = 2250;
const tucked = 0.12;
const contact = 990;
const carry = 1327.5;
const retract = 1935;
const swallowed = 2115;
const leaves = [
  { asset: "giraffe-result-leaf.svg", x: 49.6, y: 184.1, lift: -15 },
  { asset: "giraffe-result-leaf-2.svg", x: 69.1, y: 170.5, lift: -20 },
  { asset: "giraffe-result-leaf-3.svg", x: 45.2, y: 138.8, lift: -29 },
  { asset: "giraffe-result-leaf-4.svg", x: 74.2, y: 140.8, lift: -26 },
] as const;

const feedingDuration = biteDuration * leaves.length;
const settleDuration = 900;
const ease = "0.42 0 0.58 1";

type TongueStroke = { root: Point; tip: Point };

export function giraffeTongueStroke(
  strokes: Stroke[],
): TongueStroke | undefined {
  const points = strokes.flat();
  if (points.length < 2) return;
  const distanceToMouth = ({ x, y }: Point) =>
    (x - mouth.x) ** 2 + (y - mouth.y) ** 2;
  const root = points.reduce((nearest, point) =>
    distanceToMouth(point) < distanceToMouth(nearest) ? point : nearest,
  );
  // Find an anchor at the mouth and favour points extending away from it.
  // The estimate positions the motion; every original stroke moves intact.
  const reach = (point: Point) =>
    point.x - root.x - Math.abs(point.y - root.y) * 0.42;
  const tip = points.reduce((best, point) =>
    reach(point) > reach(best) ? point : best,
  );
  if (Math.hypot(tip.x - root.x, tip.y - root.y) >= 12) return { root, tip };
}

type Frame = readonly [time: number, value: string];

function timeline(frames: Frame[], duration: number) {
  return {
    dur: `${duration}ms`,
    values: frames.map(([, value]) => value).join(";"),
    keyTimes: frames.map(([time]) => time / duration).join(";"),
    calcMode: "spline" as const,
    keySplines: frames
      .slice(1)
      .map(() => ease)
      .join(";"),
    fill: "freeze" as const,
  };
}

function biteFor(root: Point, leaf: (typeof leaves)[number], index: number) {
  const center = { x: branch.x + leaf.x * 1.36, y: branch.y + leaf.y * 1.26 };
  const reach = { x: center.x - root.x, y: center.y - root.y - leaf.lift };
  const wobble = [
    { at: contact, angle: 0, bendAt: 0.36, curl: 0.32, width: 0.9 },
    { at: contact + 105, angle: 4.5, bendAt: 0.52, curl: 0.34, width: 0.78 },
    { at: contact + 215, angle: -1.9, bendAt: 0.74, curl: 0.36, width: 0.69 },
    { at: carry, angle: 0, bendAt: 0.72, curl: 0.3, width: 0.78 },
  ];
  return {
    ...leaf,
    reach,
    wobble: wobble.map(({ angle, ...pose }) => {
      const radians = (angle * Math.PI) / 180;
      const x = center.x - branchPivot.x;
      const y = center.y - branchPivot.y;
      return {
        ...pose,
        angle,
        tip: {
          x:
            branchPivot.x +
            x * Math.cos(radians) -
            y * Math.sin(radians) -
            root.x,
          y:
            branchPivot.y +
            x * Math.sin(radians) +
            y * Math.cos(radians) -
            root.y -
            leaf.lift,
        },
      };
    }),
    shorten: { x: reach.x * tucked, y: reach.y * tucked },
    swallowedAt: { x: mouth.x - root.x, y: mouth.y - root.y },
    start: index * biteDuration,
  };
}

// Subdivide long hand-drawn segments so straight strokes bend smoothly too.
function localInk(stroke: Stroke, root: Point): Point[] {
  return stroke.flatMap((point, index) => {
    const previous = stroke[index - 1];
    if (!previous) return [{ x: point.x - root.x, y: point.y - root.y }];
    const dx = point.x - previous.x;
    const dy = point.y - previous.y;
    const pieces = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 16));
    return Array.from({ length: pieces }, (_, i) => ({
      x: previous.x - root.x + (dx * (i + 1)) / pieces,
      y: previous.y - root.y + (dy * (i + 1)) / pieces,
    }));
  });
}

function inkPath(points: Point[]) {
  const vertices = points.length === 1 ? [points[0], points[0]] : points;
  return vertices
    .map(
      ({ x, y }, index) =>
        `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`,
    )
    .join(" ");
}

function bendInk(
  points: Point[],
  chord: Point,
  goal: Point,
  bend: number,
  bendAt: number,
  width: number,
) {
  const originalLength = Math.hypot(chord.x, chord.y);
  const length = Math.hypot(goal.x, goal.y);
  const axis = length
    ? { x: goal.x / length, y: goal.y / length }
    : { x: 1, y: 0 };
  return inkPath(
    points.map(({ x, y }) => {
      const along = (x * chord.x + y * chord.y) / originalLength ** 2;
      const across = (y * chord.x - x * chord.y) / originalLength;
      // Move the strongest bend along the ink while leaving its endpoints in place.
      const t = Math.max(0, Math.min(1, along));
      const phase =
        t < bendAt
          ? (0.5 * t) / bendAt
          : 0.5 + (0.5 * (t - bendAt)) / (1 - bendAt);
      const bow = Math.sin(Math.PI * phase) ** 2 * bend;
      return {
        x: along * goal.x - axis.y * (across * width + bow),
        y: along * goal.y + axis.x * (across * width + bow),
      };
    }),
  );
}

function bendStrokes(
  strokes: Stroke[],
  { root, tip }: TongueStroke,
  bites: ReturnType<typeof biteFor>[],
) {
  const chord = { x: tip.x - root.x, y: tip.y - root.y };
  return strokes.map((stroke) => {
    const style = getStrokeStyle(stroke);
    const points = localInk(stroke, root);
    if (!points.length || style?.fill) return { style };
    const rest = inkPath(points);
    const frames: Frame[] = [[0, rest]];
    for (const { start, reach, shorten, swallowedAt, wobble } of bites) {
      frames.push(
        [start + 450, rest],
        [
          start + 720,
          bendInk(
            points,
            chord,
            { x: reach.x * 0.65, y: reach.y * 0.55 },
            Math.hypot(reach.x, reach.y) * 0.19,
            0.28,
            0.95,
          ),
        ],
        ...wobble.map(({ at, tip, bendAt, curl, width }): Frame => [
          start + at,
          bendInk(
            points,
            chord,
            tip,
            Math.hypot(tip.x, tip.y) * curl,
            bendAt,
            width,
          ),
        ]),
        [start + retract, bendInk(points, chord, shorten, 12, 0.79, 0.28)],
        [start + swallowed, bendInk(points, chord, swallowedAt, 0, 0.5, 0.12)],
        [start + biteDuration, rest],
      );
    }
    return { style, rest, animation: timeline(frames, feedingDuration) };
  });
}

export function GiraffeLeafBite({
  stroke,
  strokes,
  height,
  waitingForArt,
}: {
  stroke: TongueStroke;
  strokes: Stroke[];
  height: number;
  waitingForArt: boolean;
}) {
  const { root } = stroke;
  const layer = useRef<SVGGElement>(null);
  const bites = useMemo(
    () => leaves.map((leaf, index) => biteFor(root, leaf, index)),
    [root],
  );
  const drawings = useMemo(
    () => bendStrokes(strokes, stroke, bites),
    [strokes, stroke, bites],
  );
  const branchRotation = (angle: number) =>
    `${angle} ${branchPivot.x} ${branchPivot.y}`;
  const branchMotion = timeline(
    [
      [0, branchRotation(0)],
      ...bites.flatMap(({ start, wobble }) =>
        wobble.map(({ at, angle }): Frame => [
          start + at,
          branchRotation(angle),
        ]),
      ),
      [feedingDuration, branchRotation(0)],
    ],
    feedingDuration,
  );
  const bodyMotion = timeline(
    [
      [0, "0 0"],
      ...bites.flatMap(({ start, lift }): Frame[] => [
        [start + 870, `0 ${lift}`],
        [start + swallowed, `0 ${lift}`],
      ]),
      [feedingDuration + settleDuration, "0 0"],
    ],
    feedingDuration + settleDuration,
  );
  const rise = (
    <animateTransform
      attributeName="transform"
      type="translate"
      begin={`${firstBiteAt}ms`}
      {...bodyMotion}
    />
  );

  useLayoutEffect(() => {
    const svg = layer.current?.ownerSVGElement;
    if (!svg) return;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const setPlayback = () => {
      svg.pauseAnimations();
      svg.setCurrentTime(0);
      if (!waitingForArt && motion.matches) svg.unpauseAnimations();
    };
    setPlayback();
    motion.addEventListener("change", setPlayback);
    return () => motion.removeEventListener("change", setPlayback);
  }, [waitingForArt]);

  return (
    <g data-testid="giraffe-leaf-bite" ref={layer}>
      <g>
        {rise}
        <g
          transform={`translate(${root.x} ${root.y})`}
          data-testid="giraffe-tongue-root"
        >
          <g className="giraffe-result-tongue" data-testid="user-lines">
            {drawings.map(({ rest, animation, style }, index) =>
              animation ? (
                <path
                  key={index}
                  d={rest}
                  fill="none"
                  stroke={style?.color ?? "#277e78"}
                  strokeWidth={style?.width ?? 7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    begin={`${firstBiteAt}ms`}
                    {...animation}
                  />
                </path>
              ) : style?.fill ? (
                <image
                  key={index}
                  href={style.fill}
                  x={-root.x}
                  y={-root.y}
                  width={600}
                  height={height}
                  preserveAspectRatio="none"
                />
              ) : null,
            )}
          </g>
        </g>
      </g>
      <g className="giraffe-result-branch" aria-hidden="true">
        <animateTransform
          attributeName="transform"
          type="translate"
          begin="1ms"
          dur="1200ms"
          values="0 -280;0 0"
          keyTimes="0;1"
          keySplines="0 0 0.58 1"
          calcMode="spline"
          fill="freeze"
        />
        <g className="giraffe-branch-sway">
          <animateTransform
            attributeName="transform"
            type="rotate"
            begin={`${firstBiteAt}ms`}
            {...branchMotion}
          />
          <image
            href={assetPath(
              "illustrations/pdf-design/giraffe-result-branch.svg",
            )}
            {...branch}
            preserveAspectRatio="none"
          />
          {bites.map((bite, index) => {
            const begin = `${firstBiteAt + bite.start}ms`;
            return (
              <image
                key={bite.asset}
                className="giraffe-result-leaf"
                data-bite={index + 1}
                href={assetPath(`illustrations/pdf-design/${bite.asset}`)}
                {...branch}
                preserveAspectRatio="none"
              >
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  begin={begin}
                  {...timeline(
                    [
                      [0, "0 0"],
                      [carry, "0 0"],
                      [
                        retract,
                        `${bite.shorten.x - bite.reach.x} ${bite.shorten.y - bite.reach.y}`,
                      ],
                      [
                        swallowed,
                        `${bite.swallowedAt.x - bite.reach.x} ${bite.swallowedAt.y - bite.reach.y}`,
                      ],
                      [
                        biteDuration,
                        `${bite.swallowedAt.x - bite.reach.x} ${bite.swallowedAt.y - bite.reach.y}`,
                      ],
                    ],
                    biteDuration,
                  )}
                />
                <animate
                  attributeName="opacity"
                  begin={begin}
                  {...timeline(
                    [
                      [0, "1"],
                      [retract, "1"],
                      [swallowed, "0"],
                      [biteDuration, "0"],
                    ],
                    biteDuration,
                  )}
                />
              </image>
            );
          })}
        </g>
      </g>
      <g data-testid="giraffe-bite-body">
        {rise}
        <image
          href={assetPath("illustrations/pdf-design/giraffe-body-motion.svg")}
          width={600}
          height={600}
        />
      </g>
    </g>
  );
}
