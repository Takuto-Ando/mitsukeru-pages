import { ZooCardSummary } from "../components/ZooCardSummary";
import { photoReviewSummary } from "../content/photoReviewSummaries";
import {
  zooAnimalIdByName,
  zooAnimalSummary,
} from "../content/zooAnimalSummaries";
import type { Stroke, StrokeStyle } from "../types";
import { Furi, HighlightedFuri } from "../furigana/Furigana";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { ChevronLeft, ChevronRight, LockKeyhole, Settings, Share } from "lucide-react";
import { inSavanna, useSavannaStudy } from "./savannaStudy";
import { assetPath } from "../content/artwork";
import { adoptedAnimalById } from "../content/adoptedAnimals";
import { taskById } from "../content/tasks";
import { challengeTitle } from "../content/challengeTitle";
import { groups } from "../content/groups";
import {
  penColorsFor,
  sketchPresentationFor,
} from "../content/sketchPresentation";
import { applyStyles } from "../drawing/styles";
import {
  figmaSketchCard,
  figmaSketchCardStyle,
} from "../content/figmaSketchCards";
import {
  albumSketchViewport,
  designCardViewport,
  type SceneViewport,
} from "../drawing/viewport";
import type { Difficulty } from "../content/taskDifficulty";
import { DifficultyPill } from "../components/DifficultyPill";
import { SketchComparison } from "../components/SketchComparison";
import { PitsunePraise } from "../components/ChallengeIntro";
import { SketchLines } from "../Illustrations";
import {
  ObservationCardTitle,
  SketchResultCardFooter,
} from "../components/SketchResultCardFooter";
import { useUiLanguage } from "../i18n/UiLanguage";
import { galleryPhotoLocation } from "./storage";
import {
  albumAnimalId,
  albumRecordName,
  albumTiles,
  hasAlbumMedia,
} from "./albumRecords";
import {
  albumSilhouetteForAnimal,
  allAreaAnimalIds,
  areaForAnimal,
  distinctAnimals,
  zooAreas,
} from "../content/zooAreas";
import { AlbumConfetti } from "./AlbumConfetti";
import { downloadBlob } from "../notebook/download";
import "../styles/design3-gallery.css";
import "./replica-gallery.css";

export interface ReplicaRecord {
  id: string;
  createdAt: string;
  registeredAt?: number;
  photo?: string;
  photoBlob?: Blob;
  sketch?: string;
  sketchViewport?: SceneViewport;
  difficulty?: Difficulty;
  strokes?: Stroke[];
  strokeStyles?: (StrokeStyle | null)[];
  groupId?: string;
  taskId?: string;
  animalName?: string;
  description?: string;
  photoDescription?: string;
  photoLocation?: string;
  samplePhoto?: boolean;
}

type GalleryTab = "sketch" | "photo";

function AlbumPhoto({
  entry,
  ...imageProps
}: ComponentProps<"img"> & { entry: ReplicaRecord }) {
  const blob = entry.photoBlob;
  const [source, setSource] = useState<string>();
  useLayoutEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setSource(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return <img {...imageProps} src={blob ? source : entry.photo} />;
}

const tabs = { sketch: "スケッチ", photo: "写真" } as const;
const allLabel = "すべての動物";
const seenAlbumCardsKey = "zooketch-album-seen-v1";

function loadSeenAlbumCards(): Set<string> {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(seenAlbumCardsKey) ?? "[]",
    );
    if (Array.isArray(saved))
      return new Set(saved.filter((item) => typeof item === "string"));
  } catch {
    // The session still tracks seen cards if storage is blocked.
  }
  return new Set();
}

function AlbumOverview({
  observed,
  recordsLoading,
  study,
  openArea,
  listRef,
}: {
  observed: ReadonlySet<string>;
  recordsLoading: boolean;
  study: boolean;
  openArea: (id: string) => void;
  listRef: Ref<HTMLUListElement>;
}) {
  const descriptionId = useId();
  const sections = [
    { id: "all", number: "00", name: allLabel, animalIds: allAreaAnimalIds },
    ...zooAreas,
  ];
  return (
    <ul className="album-overview" ref={listRef} aria-busy={recordsLoading || undefined}>
      {sections.map(({ id, number, name, animalIds }, index) => {
        const count = animalIds.filter((animalId) =>
          observed.has(animalId),
        ).length;
        const remaining = animalIds.length - count;
        const locked = study && id !== "all" && id !== "savanna";
        return (
          <li
            key={id}
            style={{ "--album-delay": `${index * 65}ms` } as CSSProperties}
          >
            <button
              type="button"
              className="album-area-button"
              data-album-area={id}
              data-study-locked={locked || undefined}
              disabled={locked}
              aria-label={name}
              aria-describedby={recordsLoading ? undefined : `${descriptionId}-${id}`}
              onClick={() => openArea(id)}
            >
              <strong>
                <span>{String(number).padStart(2, "0")}</span>{" "}
                <Furi text={name} />
              </strong>
              <span
                className="album-overview-meter"
                data-thumbnail-loading={recordsLoading || undefined}
                aria-hidden="true"
              >
                {!recordsLoading && (
                  <span
                    style={
                      { "--album-meter-value": count / animalIds.length } as CSSProperties
                    }
                  />
                )}
              </span>
              {recordsLoading ? (
                <span className="album-overview-loading-line" data-thumbnail-loading aria-hidden="true" />
              ) : (
                <span className="album-overview-meta" id={`${descriptionId}-${id}`}>
                  <HighlightedFuri
                    text={`描いた数：${count}/${animalIds.length}`}
                    highlights={[`${count}/${animalIds.length}`]}
                  />
                  <HighlightedFuri
                    text={remaining ? `コンプリートまで${remaining}種類！` : "コンプリート！"}
                    highlights={remaining ? [`${remaining}種類！`] : ["コンプリート！"]}
                  />
                </span>
              )}
              <ChevronRight aria-hidden="true" size={26} strokeWidth={2.8} />
              {locked && <AlbumLock />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function AlbumLock() {
  return <LockKeyhole className="album-study-lock" aria-label="ロック中" size={36} strokeWidth={2.4} />;
}

function AlbumSilhouette({
  animalId,
  recordsLoading,
  locked,
}: {
  animalId: string;
  recordsLoading: boolean;
  locked: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const name = adoptedAnimalById.get(animalId)?.name;
  const silhouette = albumSilhouetteForAnimal(animalId);
  if (!silhouette || (failed && !recordsLoading && !locked)) return null;
  return (
    <div
      className="gallery-slot album-silhouette"
      data-animal-id={animalId}
      data-study-locked={locked || undefined}
      data-thumbnail-loading={(recordsLoading || !loaded) || undefined}
    >
      <span className="sr-only">
        {name ? `${name}はまだありません` : "未獲得"}
      </span>
      <img
        src={assetPath(silhouette)}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
      {locked && <AlbumLock />}
    </div>
  );
}

function AlbumCardMotion({
  children,
  enabled,
}: {
  children: ReactNode;
  enabled: boolean;
}) {
  const touching = useRef<{ id: number; bounds: DOMRect } | undefined>(
    undefined,
  );
  if (!enabled) return children;

  function tilt(event: PointerEvent<HTMLDivElement>, bounds: DOMRect) {
    if (!bounds.width || !bounds.height) return;
    const offset = (position: number) => Math.max(-1, Math.min(1, position));
    const x = offset((2 * (event.clientX - bounds.left)) / bounds.width - 1);
    const y = offset((2 * (event.clientY - bounds.top)) / bounds.height - 1);
    event.currentTarget.style.setProperty("--album-card-x", `${-y * 8}deg`);
    event.currentTarget.style.setProperty("--album-card-y", `${x * 8}deg`);
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    if (touching.current?.id !== event.pointerId) return;
    touching.current = undefined;
    event.currentTarget.style.removeProperty("--album-card-x");
    event.currentTarget.style.removeProperty("--album-card-y");
  }

  return (
    <div className="album-card-origin">
      <div className="album-card-turn">
        <div
          className="album-card-tilt"
          onPointerDown={(event) => {
            if (
              event.button !== 0 ||
              !event.isPrimary ||
              !window.matchMedia("(prefers-reduced-motion: no-preference)")
                .matches
            )
              return;
            const bounds = event.currentTarget.getBoundingClientRect();
            touching.current = { id: event.pointerId, bounds };
            tilt(event, bounds);
          }}
          onPointerMove={(event) => {
            if (touching.current?.id === event.pointerId)
              tilt(event, touching.current.bounds);
          }}
          onPointerUp={reset}
          onPointerCancel={reset}
          onPointerLeave={reset}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

type PreparedShare = {
  entry: ReplicaRecord;
  tab: GalleryTab;
  file?: File;
};

async function prepareGalleryShare(
  entry: ReplicaRecord,
  tab: GalleryTab,
  signal: AbortSignal,
) {
  let image = tab === "photo" ? entry.photoBlob : undefined;
  if (!image) {
    const src = entry[tab];
    if (!src) throw Error("Missing gallery image");
    const response = await fetch(src, { signal });
    if (!response.ok) throw Error("Unable to read gallery image");
    image = await response.blob();
  }
  const name = albumRecordName(entry) ?? "動物";
  if (tab === "sketch") {
    const scene = entry.taskId ? taskById[entry.taskId]?.scene : undefined;
    const crop = scene && albumSketchViewport(scene, entry.sketchViewport);
    let png = image;
    if (crop) {
      const { cropSketchPng } = await import("../notebook/images");
      png = await cropSketchPng(image, crop, scene.frameHeight || 400);
    }
    return new File([png], `ズーケッチ-${name}-スケッチ.png`, {
      type: "image/png",
    });
  }
  if (tab === "photo" && !entry.samplePhoto) {
    const extension = image.type === "image/png" ? "png" : "jpg";
    return new File(
      [image],
      `zooketch-photo-${entry.createdAt.slice(0, 10)}.${extension}`,
      { type: image.type },
    );
  }
  const { composeCardPng } = await import("../notebook/images");
  const card = await composeCardPng(image, {
    animalName: name,
    taskName: tabs[tab],
    createdAt: entry.createdAt,
    explanation: { form: entrySummary(entry, tab) ?? "" },
  });
  return new File([card], `ズーケッチ-${name}-${tabs[tab]}.png`, {
    type: "image/png",
  });
}

function Mark({ name }: { name: string }) {
  const maskImage = `url("${assetPath(`figma/entry/gallery-${name}.svg`)}")`;
  return (
    <span
      aria-hidden="true"
      className={`gallery-mark gallery-mark--${name}`}
      style={{ maskImage, WebkitMaskImage: maskImage }}
    />
  );
}

const legacyPaperColors = [
  [250, 247, 236],
  [255, 254, 248],
];
const paperChannels = ["feFuncR", "feFuncG", "feFuncB"] as const;
const paperTables = legacyPaperColors.map((color) =>
  color.map((channel) =>
    Array.from({ length: 256 }, (_, value) => (value === channel ? 1 : 0)).join(
      " ",
    ),
  ),
);

function SketchPaperFilter({ id }: { id: string }) {
  return (
    <svg
      className="replica-sketch-paper-filter"
      width="0"
      height="0"
      aria-hidden="true"
    >
      <filter id={id} colorInterpolationFilters="sRGB">
        {paperTables.map((channels, index) => (
          <Fragment key={index}>
            <feComponentTransfer in="SourceGraphic" result={`match-${index}`}>
              {paperChannels.map((Channel, channel) => (
                <Channel
                  key={Channel}
                  type="discrete"
                  tableValues={channels[channel]}
                />
              ))}
            </feComponentTransfer>
            {/* Paint opaque white only where all three channels match. */}
            <feColorMatrix
              in={`match-${index}`}
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1 1 1 0 -2"
              result={`paper-${index}`}
            />
          </Fragment>
        ))}
        <feMerge>
          <feMergeNode in="SourceGraphic" />
          {paperTables.map((_, index) => (
            <feMergeNode key={index} in={`paper-${index}`} />
          ))}
        </feMerge>
      </filter>
    </svg>
  );
}

function restoreSketchStrokes(entry: ReplicaRecord) {
  const task = entry.taskId ? taskById[entry.taskId] : undefined;
  if (!entry.strokes || !task) return;
  const strokes = entry.strokes.map((stroke) => [...stroke]);
  const color = penColorsFor(task.groupId, task.id)[0];
  applyStyles(
    strokes,
    entry.strokeStyles ?? strokes.map(() => ({ color, width: 7 })),
  );
  return strokes;
}

function Sketch({
  entry,
  paperFilterId,
  onReady,
  thumbnail = false,
}: {
  entry: ReplicaRecord;
  paperFilterId?: string;
  onReady?: () => void;
  thumbnail?: boolean;
}) {
  const scene = entry.taskId ? taskById[entry.taskId]?.scene : undefined;
  const art = scene?.artworkOverride;
  const hasDifferentResultArt = !!art?.completedBase && art.completedBase !== art.incomplete;
  // Newer records retain the drawing strokes even when the saved PNG uses the result artwork.
  const drawingArt = thumbnail && hasDifferentResultArt &&
    entry.sketchViewport && entry.strokes?.length ? art.incomplete : undefined;
  const drawingStrokes = useMemo(
    () => drawingArt ? restoreSketchStrokes(entry) : undefined,
    [drawingArt, entry],
  );
  const drawingView = thumbnail && (!hasDifferentResultArt || !!drawingArt);
  const viewport = scene && (
    (drawingView ? designCardViewport(scene) : undefined) ??
    albumSketchViewport(scene, entry.sketchViewport)
  );
  const paperFilter = paperFilterId ? `url("#${paperFilterId}")` : undefined;
  if (!scene || (!viewport && !paperFilter)) {
    return (
      <img
        className="replica-sketch-image"
        src={entry.sketch}
        alt=""
        decoding="async"
        onLoad={onReady}
        onError={onReady}
        style={{ filter: paperFilter }}
      />
    );
  }
  const sceneHeight = scene.frameHeight || 400;
  const { x, y, width, height } = viewport ?? {
    x: 0,
    y: 0,
    width: 600,
    height: sceneHeight,
  };
  return (
    <svg
      className="replica-sketch-image"
      viewBox={`${x} ${y} ${width} ${height}`}
      preserveAspectRatio={viewport ? "none" : "xMidYMid slice"}
      aria-hidden="true"
    >
      <image
        href={drawingArt ? assetPath(drawingArt) : entry.sketch}
        width={600}
        height={sceneHeight}
        preserveAspectRatio={thumbnail ? "none" : undefined}
        filter={drawingArt ? undefined : paperFilter}
        onLoad={onReady}
        onError={onReady}
      />
      {drawingStrokes && <SketchLines strokes={drawingStrokes} />}
    </svg>
  );
}

function AlbumThumbnail({
  entry,
  tab,
  paperFilterId,
}: {
  entry: ReplicaRecord;
  tab: GalleryTab;
  paperFilterId?: string;
}) {
  const [loading, setLoading] = useState(true);
  const ready = () => setLoading(false);
  return (
    <div className="album-thumbnail" data-thumbnail-loading={loading || undefined}>
      {tab === "sketch" ? (
        <Sketch entry={entry} paperFilterId={paperFilterId} onReady={ready} thumbnail />
      ) : (
        <AlbumPhoto
          entry={entry}
          className="replica-photo-tile"
          data-sample={entry.samplePhoto || undefined}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={ready}
          onError={ready}
        />
      )}
    </div>
  );
}

function entrySummary(entry: ReplicaRecord, tab: GalleryTab, legacy = false) {
  const task = entry.taskId ? taskById[entry.taskId] : undefined;
  const groupId =
    entry.groupId ??
    task?.groupId ??
    zooAnimalIdByName(entry.animalName) ??
    (entry.samplePhoto ? "giraffe" : undefined);
  if (tab === "photo" && !legacy)
    return photoReviewSummary(albumAnimalId(entry));
  return zooAnimalSummary(groupId, tab === "sketch" ? task?.id : undefined);
}

function SketchReplay({
  entry,
  summary,
  legacy,
}: {
  entry: ReplicaRecord;
  summary?: string;
  legacy: boolean;
}) {
  const task = entry.taskId ? taskById[entry.taskId] : undefined;
  const group = groups.find(({ id }) => id === task?.groupId);
  const strokes = useMemo(() => restoreSketchStrokes(entry), [entry]);
  const animal = albumRecordName(entry) ?? group?.name ?? "動物";
  const footer = legacy ? (
    summary && (
      <div className="gallery-detail-fact">
        <ZooCardSummary text={summary} />
      </div>
    )
  ) : (
    <SketchResultCardFooter
      title={
        task
          ? challengeTitle(task.id, animal, task.part)
          : `${animal}のスケッチ`
      }
      taskId={task?.id}
      regionCount={task?.scene.regions.length ?? 1}
      summary={summary}
      difficulty={entry.difficulty}
    />
  );
  // Existing sketches stay on their saved illustration when the replacement
  // uses a different set of drawing coordinates.
  if (
    !task ||
    !group ||
    !strokes?.length ||
    (!entry.sketchViewport &&
      (task.id === "giraffe-horns" ||
        sketchPresentationFor(task.scene)?.resultMotion))
  ) {
    const cardDesign = legacy ? undefined : figmaSketchCard(task?.id);
    return (
      <article
        className={`sketch-comparison-card${legacy ? "" : " sketch-result-card"}`}
        data-figma-card={cardDesign?.asset}
        style={figmaSketchCardStyle(cardDesign)}
      >
        {legacy ? (
          <Sketch entry={entry} />
        ) : (
          <div className="comparison-stage">
            <Sketch entry={entry} />
          </div>
        )}
        {footer}
      </article>
    );
  }
  const viewport = entry.sketchViewport ?? designCardViewport(task.scene);
  return (
    <SketchComparison
      strokes={strokes}
      scene={task.scene}
      answer={group.answer}
      completed
      initialMode="drawing"
      animateDrawingFor={task.id}
      showReplay={false}
      showModes={false}
      unrestrictedDrawing
      compactCard={!legacy}
      viewport={viewport}
      cardFooter={footer}
      replayOnStage
    />
  );
}

function EntryCard({
  entry,
  tab,
  legacy,
  turn,
}: {
  entry: ReplicaRecord;
  tab: GalleryTab;
  legacy: boolean;
  turn?: GalleryTab;
}) {
  const { language } = useUiLanguage();
  const summary =
    entrySummary(entry, tab, legacy) ??
    (tab === "sketch" ? entry.description : entry.photoDescription);
  const animalId = albumAnimalId(entry);
  const location = legacy
    ? entry.photoLocation || galleryPhotoLocation
    : animalId && areaForAnimal(animalId)?.name;
  if (tab === "sketch") {
    const regionCount = entry.taskId
      ? (taskById[entry.taskId]?.scene.regions.length ?? 1)
      : 1;
    return (
      <>
        {legacy && (
          <div className="gallery-detail-actions">
            <DifficultyPill regionCount={regionCount} />
          </div>
        )}
        <div
          className="gallery-detail-scroll"
          data-card-turn={turn}
          tabIndex={-1}
        >
          <AlbumCardMotion enabled={!legacy}>
            <SketchReplay
              key={entry.id}
              entry={entry}
              summary={summary}
              legacy={legacy}
            />
          </AlbumCardMotion>
        </div>
      </>
    );
  }

  return (
    <div
      className="gallery-detail-scroll replica-gallery-photo-scroll"
      data-card-turn={turn}
      tabIndex={-1}
    >
      <AlbumCardMotion enabled={!legacy}>
        <article className="replica-gallery-photo-card">
          <AlbumPhoto
            entry={entry}
            className="replica-gallery-photo-preview"
            alt={entry.samplePhoto ? "見本写真" : "撮影した写真"}
          />
          <div className="replica-gallery-photo-metadata">
            <ObservationCardTitle title={albumRecordName(entry) ?? "動物"} />
            <div>
              <p>
                <img
                  src={assetPath(
                    "illustrations/pdf-design/camera-review-date.svg",
                  )}
                  alt=""
                />
                <time dateTime={entry.createdAt}>
                  {new Date(entry.createdAt).toLocaleDateString(language === "ja" ? "ja-JP" : language)}
                </time>
              </p>
              {location && (
                <p>
                  <img
                    src={assetPath(
                      "illustrations/pdf-design/camera-review-location.svg",
                    )}
                    alt=""
                  />
                  <Furi text={location} />
                </p>
              )}
            </div>
          </div>
          {summary && (
            <ZooCardSummary
              className="replica-gallery-photo-fact observation-card-description"
              text={summary}
              fitLines={!legacy}
            />
          )}
        </article>
      </AlbumCardMotion>
    </div>
  );
}

export function ReplicaGallery({
  records,
  recordsLoading = false,
  legacy = false,
  deviceSaveEnabled = true,
  onBack,
  onCamera,
  onSettings,
}: {
  records: ReplicaRecord[];
  recordsLoading?: boolean;
  legacy?: boolean;
  deviceSaveEnabled?: boolean;
  onBack: () => void;
  onCamera: () => void;
  onSettings?: (trigger: HTMLButtonElement) => void;
}) {
  const id = useId();
  const study = useSavannaStudy(!legacy);
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const sketchTab = useRef<HTMLButtonElement>(null);
  const photoTab = useRef<HTMLButtonElement>(null);
  const albumHeader = useRef<HTMLHeadingElement>(null);
  const overviewList = useRef<HTMLUListElement>(null);
  const overviewScroll = useRef(0);
  const [tab, setTab] = useState<GalleryTab>("sketch");
  const [seenCards] = useState(loadSeenAlbumCards);
  const [detailTab, setDetailTab] = useState<GalleryTab>("sketch");
  const [areaId, setAreaId] = useState<string>();
  const [completionPhase, setCompletionPhase] = useState<
    "ready" | "leaving" | "dismissed"
  >("ready");
  const [turn, setTurn] = useState<"grid" | "detail">();
  const [selected, setSelected] = useState<string>();
  const [sharing, setSharing] = useState(false);
  const [preparedShare, setPreparedShare] = useState<PreparedShare>();
  const [shareAttempt, setShareAttempt] = useState(0);
  const [shareError, setShareError] = useState(false);
  const sharingCard = useRef(false);
  const incomingCard = useRef<Animation | undefined>(undefined);
  const pressedBackdrop = useRef(false);
  const selectedButton = useRef<HTMLButtonElement | null>(null);
  const openingBounds = useRef<DOMRect | undefined>(undefined);
  const swipeStart = useRef<{ id: number; x: number; y: number } | undefined>(
    undefined,
  );
  const suppressSwipeClick = useRef(false);
  const lastArea = useRef<string | undefined>(undefined);
  const changingArea = useRef(false);
  const openingCamera = useRef(false);
  const showAlbumOverview = !legacy && areaId === undefined;
  const area = zooAreas.find(({ id }) => id === areaId);
  const animalIds = area?.animalIds ?? allAreaAnimalIds;
  const observed = useMemo(
    () =>
      distinctAnimals(
        records.filter((entry) => entry.sketch).map(albumAnimalId),
      ),
    [records],
  );
  const areaCount = area
    ? animalIds.filter((animalId) => observed.has(animalId)).length
    : observed.size;
  const showCompletion =
    !legacy &&
    !recordsLoading &&
    areaId !== undefined &&
    areaCount === animalIds.length &&
    completionPhase !== "dismissed";
  const tiles = useMemo(
    () =>
      areaId === undefined
        ? []
        : albumTiles(records, animalIds, tab, areaId === "all"),
    [animalIds, areaId, records, tab],
  );
  const filterKey = legacy ? tab : "sketch";
  const entries = useMemo(
    () =>
      records
        .filter((entry) => hasAlbumMedia(entry, filterKey))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [filterKey, records],
  );
  const activeEntry = (legacy ? entries : records).find(
    (entry) =>
      entry.id === selected &&
      (legacy || entry.sketch) &&
      hasAlbumMedia(entry, detailTab),
  );
  const oppositeTab = detailTab === "sketch" ? "photo" : "sketch";
  const paperFilterId = !legacy && tab === "sketch" ? `${id}-paper` : undefined;
  const switchLabel = `${tabs[oppositeTab]}を見る`;
  const share =
    preparedShare?.entry === activeEntry && preparedShare?.tab === detailTab
      ? preparedShare
      : undefined;

  useEffect(() => {
    const list = panel.current;
    if (legacy || !list) return;
    const observer = new IntersectionObserver(
      (items) => {
        let newlySeen = false;
        for (const item of items) {
          if (item.intersectionRatio < 0.2) continue;
          observer.unobserve(item.target);
          const recordId = (item.target as HTMLElement).dataset.recordId;
          if (!recordId) continue;
          const seenKey = `${tab}:${recordId}`;
          if (seenCards.has(seenKey)) continue;
          seenCards.add(seenKey);
          newlySeen = true;
          item.target.setAttribute("data-photo-sparkle", "true");
        }
        if (newlySeen) {
          try {
            const allSeen = new Set([...loadSeenAlbumCards(), ...seenCards]);
            localStorage.setItem(seenAlbumCardsKey, JSON.stringify([...allSeen]));
          } catch {
            // Preserve same-session behavior with unavailable localStorage.
          }
        }
      },
      { root: list, threshold: 0.2 },
    );
    list.querySelectorAll(".collection-card:not([data-study-locked])").forEach((card) => {
      const recordId = (card as HTMLElement).dataset.recordId;
      if (recordId && !seenCards.has(`${tab}:${recordId}`))
        observer.observe(card);
    });
    return () => observer.disconnect();
  }, [areaId, legacy, records, seenCards, study, tab]);

  useLayoutEffect(() => {
    if (!changingArea.current) return;
    changingArea.current = false;
    if (areaId === undefined) {
      const overview = overviewList.current;
      if (overview) overview.scrollTop = overviewScroll.current;
      const buttons =
        overview?.querySelectorAll<HTMLButtonElement>("[data-album-area]");
      Array.from(buttons ?? [])
        .find((button) => button.dataset.albumArea === lastArea.current)
        ?.focus({ preventScroll: true });
    } else albumHeader.current?.focus({ preventScroll: true });
  }, [areaId]);

  useLayoutEffect(() => {
    if (completionPhase === "dismissed")
      albumHeader.current?.focus({ preventScroll: true });
  }, [completionPhase]);

  useLayoutEffect(() => {
    const modal = dialog.current;
    if (activeEntry && modal && !modal.open) {
      modal.showModal();
      modal.querySelector<HTMLElement>(".gallery-detail-scroll")?.focus({
        preventScroll: true,
      });
      const origin = openingBounds.current;
      const card = modal.querySelector<HTMLElement>(".album-card-origin");
      if (
        origin &&
        card?.animate &&
        window.matchMedia("(prefers-reduced-motion: no-preference)").matches
      ) {
        const arriving = card.getBoundingClientRect();
        if (arriving.width > 0 && arriving.height > 0) {
          const dx =
            origin.left +
            origin.width / 2 -
            (arriving.left + arriving.width / 2);
          const dy =
            origin.top +
            origin.height / 2 -
            (arriving.top + arriving.height / 2);
          const scale = Math.min(
            origin.width / arriving.width,
            origin.height / arriving.height,
          );
          modal.setAttribute("data-album-entering", "");
          const animation = card.animate(
            [
              {
                opacity: 0.8,
                transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
              },
              { opacity: 1, transform: "none" },
            ],
            { duration: 310, easing: "cubic-bezier(0.22, 0.75, 0.32, 1)" },
          );
          incomingCard.current = animation;
          void animation.finished
            .catch(() => {})
            .then(() => {
              if (incomingCard.current !== animation) return;
              incomingCard.current = undefined;
              modal.removeAttribute("data-album-entering");
            });
        }
      }
    }
  }, [activeEntry]);

  useEffect(
    () => () => {
      incomingCard.current?.cancel();
    },
    [],
  );

  useEffect(() => {
    if (!deviceSaveEnabled || legacy || !activeEntry) {
      setPreparedShare(undefined);
      return;
    }
    setPreparedShare(undefined);
    const controller = new AbortController();
    // Prepare the card in the background so sharing starts in the tap handler.
    void prepareGalleryShare(activeEntry, detailTab, controller.signal).then(
      (file) => {
        if (!controller.signal.aborted)
          setPreparedShare({ entry: activeEntry, tab: detailTab, file });
      },
      () => {
        if (!controller.signal.aborted) {
          setPreparedShare({ entry: activeEntry, tab: detailTab });
          setShareError(true);
        }
      },
    );
    return () => controller.abort();
  }, [activeEntry, detailTab, deviceSaveEnabled, legacy, shareAttempt]);

  function switchTab(next: GalleryTab) {
    if (next === tab) return;
    setTurn("grid");
    setTab(next);
  }

  function closeDetail() {
    pressedBackdrop.current = false;
    incomingCard.current?.cancel();
    incomingCard.current = undefined;
    openingBounds.current = undefined;
    dialog.current?.removeAttribute("data-album-entering");
    dialog.current?.close();
    setSelected(undefined);
    if (turn === "detail") setTurn(undefined);
    setShareError(false);
    const trigger = selectedButton.current;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    else
      (tab === "sketch" ? sketchTab : photoTab).current?.focus({
        preventScroll: true,
      });
  }

  function isBackdrop(target: EventTarget) {
    return (
      target instanceof Element &&
      !target.closest(
        ".sketch-comparison-card, .replica-gallery-photo-card, button, [role=alert]",
      )
    );
  }

  function openArea(next: string) {
    overviewScroll.current = overviewList.current?.scrollTop ?? 0;
    lastArea.current = next;
    changingArea.current = true;
    setTab("sketch");
    setTurn(undefined);
    setCompletionPhase("ready");
    setAreaId(next);
  }

  function goBack() {
    if (!legacy && areaId !== undefined) {
      changingArea.current = true;
      setAreaId(undefined);
      setTurn(undefined);
      return;
    }
    onBack();
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = undefined;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) <= 1.35 * Math.abs(dy)) return;
    suppressSwipeClick.current = true;
    switchTab(dx < 0 ? "photo" : "sketch");
  }

  async function shareCard() {
    if (!share || sharingCard.current) return;
    setShareError(false);
    if (!share.file) {
      setShareAttempt((attempt) => attempt + 1);
      return;
    }
    const { file } = share;
    const sourceDialog = dialog.current;
    sharingCard.current = true;
    setSharing(true);
    try {
      const data = { files: [file] };
      if (navigator.share && navigator.canShare?.(data)) {
        try {
          await navigator.share(data);
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError")
            return;
        }
      }
      downloadBlob(file, file.name);
    } catch {
      if (dialog.current === sourceDialog) setShareError(true);
    } finally {
      sharingCard.current = false;
      setSharing(false);
    }
  }

  function recordTile(entry: ReplicaRecord, animalId?: string) {
    const locked = study && areaId === "all" && !inSavanna(animalId ?? albumAnimalId(entry));
    return (
      <article
        className="collection-card"
        data-photo-sparkle={
          legacy && tab === "photo" && entry.animalName === "キリン"
            ? true
            : undefined
        }
        key={entry.id}
        data-record-id={entry.id}
        data-animal-id={animalId}
        data-study-locked={locked || undefined}
      >
        <button
          className="collection-open"
          type="button"
          disabled={locked}
          onClick={(event) => {
            selectedButton.current = event.currentTarget;
            openingBounds.current = event.currentTarget.getBoundingClientRect();
            setShareError(false);
            setDetailTab(tab);
            setSelected(entry.id);
          }}
          aria-label={`${albumRecordName(entry) ?? "動物"}の${tabs[tab]}を見る`}
        >
          {!legacy ? (
            <AlbumThumbnail entry={entry} tab={tab} paperFilterId={paperFilterId} />
          ) : tab === "sketch" ? (
            <Sketch entry={entry} paperFilterId={paperFilterId} />
          ) : (
            <AlbumPhoto
              entry={entry}
              className="replica-photo-tile"
              data-sample={entry.samplePhoto || undefined}
              alt=""
              loading="lazy"
              decoding="async"
            />
          )}
        </button>
        {locked && <AlbumLock />}
      </article>
    );
  }

  async function openCameraFromAlbum(button: HTMLButtonElement) {
    if (openingCamera.current) return;
    openingCamera.current = true;
    try {
      const icon = button.querySelector(".gallery-mark--camera");
      if (
        icon?.animate &&
        window.matchMedia("(prefers-reduced-motion: no-preference)").matches
      ) {
        const pulse = icon.animate(
          [{ scale: 1 }, { scale: 1.12 }, { scale: 1 }],
          { duration: 180, easing: "ease-in-out" },
        );
        await pulse.finished.catch(() => {});
      }
      if (button.isConnected) onCamera();
    } finally {
      openingCamera.current = false;
    }
  }

  return (
    <section
      className="drawing-collection gallery-screen replica-gallery"
      data-tab={tab}
      data-album-view={
        legacy ? undefined : showAlbumOverview ? "overview" : "collection"
      }
      data-album-area-id={areaId}
      data-figma-node={
        legacy
          ? tab === "photo"
            ? "66-10991"
            : "63-6390"
          : showAlbumOverview
            ? "732-2997"
            : areaId === "all"
              ? "733-3472"
              : tab === "photo"
                ? "733-3677"
                : "63-6390"
      }
      aria-labelledby={id}
    >
      {paperFilterId && <SketchPaperFilter id={paperFilterId} />}
      <header className="gallery-header" inert={showCompletion}>
        <button
          className="replica-gallery-back"
          type="button"
          onClick={goBack}
          aria-label={
            areaId === undefined ? "体験に戻る" : "マイアルバムに戻る"
          }
        >
          <ChevronLeft aria-hidden="true" size={legacy ? 29 : 39} />
        </button>
        <h1 ref={albumHeader} tabIndex={-1} id={id}>
          {legacy ? (
            "マイギャラリー"
          ) : (
            <Furi
              text={
                showAlbumOverview ? "マイアルバム" : (area?.name ?? allLabel)
              }
            />
          )}
        </h1>
        {!legacy && !showAlbumOverview && (
          <span
            className="album-count"
            aria-label={`描いた動物の種類 ${areaCount}/${animalIds.length}`}
          >
            {areaCount}/{animalIds.length}
          </span>
        )}
        {onSettings && (legacy || showAlbumOverview) && (
          <button
            type="button"
            className="replica-gallery-settings"
            aria-label={legacy ? "マイページ" : "せってい"}
            onClick={(event) => onSettings(event.currentTarget)}
          >
            <Settings aria-hidden="true" size={30} />
          </button>
        )}
      </header>
      {showAlbumOverview ? (
        <AlbumOverview
          observed={observed}
          recordsLoading={recordsLoading}
          study={study}
          openArea={openArea}
          listRef={overviewList}
        />
      ) : (
        <div className="gallery-sheet" key={areaId} inert={showCompletion}>
          <div
            className="gallery-tabs"
            role="tablist"
            aria-label={legacy ? "ギャラリーの表示" : "アルバムの表示"}
            data-active-tab={tab}
            onKeyDown={(event) => {
              const other = tab === "sketch" ? "photo" : "sketch";
              const choices = {
                Home: "sketch",
                End: "photo",
                ArrowLeft: other,
                ArrowRight: other,
              } as const;
              const next = choices[event.key as keyof typeof choices];
              if (!next) return;
              event.preventDefault();
              switchTab(next);
              (next === "sketch" ? sketchTab : photoTab).current?.focus();
            }}
          >
            {(["sketch", "photo"] as const).map((item) => (
              <button
                key={item}
                type="button"
                ref={item === "sketch" ? sketchTab : photoTab}
                id={`${id}-${item}-tab`}
                role="tab"
                aria-controls={`${id}-${item}-panel`}
                aria-selected={tab === item}
                aria-label={tabs[item]}
                tabIndex={tab === item ? 0 : -1}
                onClick={() => switchTab(item)}
              >
                <Mark name={item} />
                <span
                  className={`replica-gallery-tab-label replica-gallery-tab-label--${item}`}
                >
                  <Furi text={tabs[item]} label={false} />
                </span>
              </button>
            ))}
          </div>
          <div
            className="replica-gallery-panel"
            ref={panel}
            id={`${id}-${tab}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-${tab}-tab`}
            aria-busy={(!legacy && recordsLoading) || undefined}
            onPointerDown={(event) => {
              suppressSwipeClick.current = false;
              if (!legacy && event.isPrimary && event.pointerType === "touch")
                swipeStart.current = {
                  id: event.pointerId,
                  x: event.clientX,
                  y: event.clientY,
                };
            }}
            onPointerUp={legacy ? undefined : finishSwipe}
            onPointerCancel={() => {
              swipeStart.current = undefined;
            }}
            onClickCapture={(event) => {
              if (event.detail === 0 || !suppressSwipeClick.current) return;
              suppressSwipeClick.current = false;
              event.stopPropagation();
              event.preventDefault();
            }}
          >
            <div
              className="collection-grid"
              key={tab}
              data-card-turn={turn === "grid" && !legacy ? tab : undefined}
            >
              {legacy
                ? entries.map((entry) => recordTile(entry))
                : tiles.map(({ animalId, entry }) =>
                    entry
                      ? recordTile(entry, animalId)
                      : animalId && (
                          <AlbumSilhouette
                            key={animalId}
                            animalId={animalId}
                            recordsLoading={recordsLoading}
                            locked={study && areaId === "all" && !inSavanna(animalId)}
                          />
                        ),
                  )}
              {legacy &&
                Array.from(
                  { length: Math.max(0, 6 - entries.length) },
                  (_, i) => (
                    <div className="gallery-slot" aria-hidden="true" key={i} />
                  ),
                )}
            </div>
            {(legacy ? !entries.length : !tiles.some(({ entry }) => entry)) && (
              <p className="sr-only">{`${tabs[tab]}はまだありません。`}</p>
            )}
          </div>
        </div>
      )}
      <button
        type="button"
        className="gallery-camera"
        inert={showCompletion}
        onClick={(event) => {
          if (legacy) onCamera();
          else void openCameraFromAlbum(event.currentTarget);
        }}
        aria-label="写真を撮る"
      >
        <Mark name="camera" />
        <span className="replica-gallery-camera-label">写真を撮る</span>
      </button>
      {showCompletion && (
        <PitsunePraise
          key={areaId}
          albumName={area?.name ?? allLabel}
          message="コンプリートおめでとう！"
          leaving={completionPhase === "leaving"}
          onContinue={() => setCompletionPhase("leaving")}
          onExit={() => setCompletionPhase("dismissed")}
        >
          <AlbumConfetti pieceScale={1.5} />
        </PitsunePraise>
      )}
      {activeEntry && (
        <dialog
          ref={dialog}
          className={`gallery-detail replica-gallery-detail replica-gallery-detail--${detailTab}`}
          data-figma-node={
            legacy ? undefined : detailTab === "photo" ? "695-2285" : "75-13756"
          }
          aria-label={`${albumRecordName(activeEntry) ?? "動物"}の${tabs[detailTab]}`}
          onCancel={(event) => {
            event.preventDefault();
            closeDetail();
          }}
          onPointerDown={(event) => {
            pressedBackdrop.current =
              event.button === 0 && isBackdrop(event.target);
          }}
          onClick={(event) => {
            const dismiss = pressedBackdrop.current && isBackdrop(event.target);
            pressedBackdrop.current = false;
            if (dismiss) closeDetail();
          }}
        >
          <button
            className="replica-gallery-close"
            type="button"
            onClick={closeDetail}
            aria-label="一覧に戻る"
          >
            <Mark name="close" />
          </button>
          {!legacy && (
            <div className="gallery-card-controls">
              {deviceSaveEnabled && (
                <button
                  className="gallery-card-save"
                  type="button"
                  disabled={sharing || !share}
                  aria-label="保存"
                  onClick={() => void shareCard()}
                >
                  <Share aria-hidden="true" size={24} />
                </button>
              )}
              <button
                className="gallery-card-switch"
                type="button"
                aria-label={switchLabel}
                disabled={sharing || !hasAlbumMedia(activeEntry, oppositeTab)}
                onClick={() => {
                  setShareError(false);
                  setTurn("detail");
                  setDetailTab(oppositeTab);
                }}
              >
                <span className="gallery-card-switch-label">
                  <Mark name={oppositeTab} />
                  <Furi label={false} text={switchLabel} />
                </span>
              </button>
              {shareError && <p role="alert">カードを保存できませんでした。</p>}
            </div>
          )}
          <EntryCard
            key={detailTab}
            entry={activeEntry}
            tab={detailTab}
            legacy={legacy}
            turn={turn === "detail" ? detailTab : undefined}
          />
        </dialog>
      )}
    </section>
  );
}
