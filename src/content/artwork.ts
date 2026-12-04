import { kyotoDraftTasks } from "./kyotoDrafts";
import { materialTasks } from "./materialTasks";
export interface Artwork {
  blankFill?: string;
  maskInApp?: boolean;
  reference?: string;
  status: "awaiting" | "draft" | "reviewed";
  incomplete?: string; // scene frame, feature removed; never the unmasked answer
  foreground?: string; // details above the user's ink (for example, the eyes)
  completedBase?: string; // same frame, no target feature: user lines complete it
  answer?: string; // legacy answer image; reference holds the complete animal
  explanation?: string;
  alt: string;
  credit?: string;
  reviewedBy?: string;
}
// Accept supplied artwork here after anatomy and alignment review.
// No generated wireframe is silently promoted to reviewed educational artwork.
export const artwork: Record<string, Artwork> = Object.fromEntries(
  [
    ["mandrill", "マンドリルの顔の模様"],
    ["gibbon", "シロテテナガザルの腕"],
    ["lemur", "ワオキツネザルの目の周囲"],
    ["goat", "ヤギの目と瞳孔"],
    ["elephant", "アジアゾウの頭と鼻"],
    ["capuchin", "フサオマキザルの尾"],
    ["macaque", "アカゲザルのお尻"],
    ["badger", "ニホンアナグマの顔"],
    ["zebra", "シマウマのひづめ"],
    ["giraffe", "キリンの舌"],
    ["hippo", "カバの顔"],
    ["fennec", "フェネックの足"],
    ["gorilla", "ニシゴリラの頭"],
    ["donkey", "ロバの背中"],
    ["meerkat", "ミーアキャットの顔"],
    ["deer", "ニホンジカの背中"],
  ].map(([id, alt]) => [id, { status: "awaiting", alt }]),
);
// Full-animal illustrations, except the owner's close-up for the giraffe tongue:
// the answer is a complete coloured illustration, not a line layer.
for (const id of [
  ...Object.keys(artwork),
  "sheep",
  "giraffe-hoof",
  "hippo-body",
  "fennec-tail",
]) {
  const base = `illustrations/whole/${id}`;
  artwork[id] = {
    status: "draft",
    alt: artwork[id]?.alt || id,
    incomplete: base + ".svg",
    completedBase: base + ".svg",
    reference: base + "-complete.svg",
    answer: base + "-complete.svg",
    explanation: base + "-complete.svg",
    maskInApp: true,
    blankFill: "transparent",
    credit: "本制作の編集可能な全身イラスト",
  };
}
artwork.giraffe.credit = "本制作の編集可能な頭部寄りイラスト";
// Put future photo / professionally reviewed replacements here by task ID.
// Paths stay relative to public/. The generated fallback registry above stays intact.
const suppliedArtwork: Record<string, Artwork> = {};
export function assetPath(path: string) {
  return import.meta.env.BASE_URL + path.replace(/^\//, "");
}

for (const m of materialTasks) {
  const base = `illustrations/whole/${m.id}`;
  artwork[m.id] = {
    status: "draft",
    alt: m.part,
    incomplete: base + ".svg",
    completedBase: base + ".svg",
    reference: base + "-complete.svg",
    answer: base + "-complete.svg",
    explanation: base + "-complete.svg",
    maskInApp: true,
    blankFill: "transparent",
    credit: "本制作の編集可能な観察イラスト",
  };
}

for (const task of kyotoDraftTasks) {
  artwork[task.id] = task.scene.artworkOverride!;
}
Object.assign(artwork, suppliedArtwork);
