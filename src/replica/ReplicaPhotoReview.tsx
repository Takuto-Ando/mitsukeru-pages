import { ZooCardSummary } from "../components/ZooCardSummary";
import { figmaSketchCard } from "../content/figmaSketchCards";
import { tasksForGroup } from "../content/tasks";
import { AlbumConfetti } from "./AlbumConfetti";
import { photoReviewSummary } from "../content/photoReviewSummaries";
import {
  animalIdInAlbum,
  areaForAnimal,
  distinctAnimals,
  zooAreas,
} from "../content/zooAreas";
import { zooAnimalSummary } from "../content/zooAnimalSummaries";
import { CornerDownLeft, Pencil, Search } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { PhotoRecognitionGuide } from "../components/ChallengeIntro";
import { assetPath } from "../content/artwork";
import type { ObservationGroup } from "../content/groups";
import { normalizeAnimalSearch } from "../content/animalNameSearch";
import { HighlightedFuri } from "../furigana/Furigana";
import { useUiLanguage } from "../i18n/UiLanguage";
import { usePhotoIdentification } from "../recognition/usePhotoIdentification";
import { matchPhotoCandidates } from "./photoReviewCandidates";
import { isSavannaRecognitionGroup } from "../recognition/savannaScope";
import { useSavannaRecognition } from "../recognition/useSavannaRecognition";
import type { CameraCapture } from "./ReplicaCamera";
import "../components/photo-review-shared.css";
import "./photo-review.css";

function canChooseAnimal(groupId: string) {
  return tasksForGroup(groupId).some(({ id }) => figmaSketchCard(id));
}

export function ReplicaPhotoReview({
  photo,
  recognitionInput,
  sample,
  createdAt,
  photoLocation,
  saved,
  group,
  choices,
  figmaFlow,
  observedPhotoGroups,
  onSelect,
  onNoCandidates,
  onRetake,
  canRetake = true,
  retaking = false,
  onConfirm,
}: {
  photo?: string;
  recognitionInput?: CameraCapture["recognitionInput"];
  sample: boolean;
  createdAt?: string;
  photoLocation?: string;
  saved: boolean;
  group?: ObservationGroup;
  choices: ObservationGroup[];
  figmaFlow?: "tutorial" | "regular";
  observedPhotoGroups?: readonly string[] | null;
  onSelect: (id: string, speciesId?: string) => void;
  onNoCandidates: () => void;
  onRetake: () => void;
  canRetake?: boolean;
  retaking?: boolean;
  onConfirm: () => void;
}) {
  const { language, translate } = useUiLanguage();
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [progressRevision, refreshProgress] = useState(0);
  const savannaOnly = useSavannaRecognition(!!figmaFlow);
  const { candidates, message, referenceOnly } = usePhotoIdentification(
    figmaFlow && !sample && !confirmed
      ? (recognitionInput?.full ?? photo)
      : undefined,
    recognitionInput?.crop,
    recognitionInput?.tiles,
    savannaOnly,
  );
  const edit = useRef<HTMLButtonElement>(null);
  const optionsId = useId();
  const reviewNodes =
    figmaFlow === "tutorial"
      ? { success: "733-4043", unknown: "733-4161", edit: "63-6420" }
      : { success: "733-3887", unknown: "733-3972", edit: "66-7604" };
  const fact = figmaFlow
    ? photoReviewSummary(group?.id)
    : zooAnimalSummary(group?.id);
  const selectionPrompt = figmaFlow && photo && !group;
  const search = normalizeAnimalSearch(query);
  const recognitionCandidates = savannaOnly
    ? candidates?.filter(({ groupId }) => isSavannaRecognitionGroup(groupId))
    : candidates;
  const noCandidates = recognitionCandidates?.length === 0;
  useEffect(() => {
    if (noCandidates && !retaking) onNoCandidates();
  }, [noCandidates, onNoCandidates, retaking]);
  const automaticCandidate = referenceOnly
    ? undefined
    : recognitionCandidates?.[0];
  useEffect(() => {
    if (!figmaFlow || group || confirmed || retaking || !automaticCandidate)
      return;
    const { groupId, speciesId } = automaticCandidate;
    if (canChooseAnimal(groupId)) onSelect(groupId, speciesId);
  }, [automaticCandidate, confirmed, figmaFlow, group, onSelect, retaking]);
  const matchingCandidates = matchPhotoCandidates(
    recognitionCandidates,
    choices,
    !!figmaFlow,
    search,
    translate,
  );
  const matchesSearch = (text: string) =>
    normalizeAnimalSearch(text).includes(search) ||
    normalizeAnimalSearch(translate(text)).includes(search);
  const matchingAnimals = choices.filter(
    ({ id, name }) =>
      (matchesSearch(name) ||
        (figmaFlow && matchesSearch(areaForAnimal(id)?.name ?? ""))) &&
      !matchingCandidates.some(
        (candidate) => candidate.groupId === id && candidate.name === name,
      ),
  );
  function closePicker() {
    setEditing(false);
    setQuery("");
    edit.current?.focus();
  }
  function select(id: string, speciesId?: string) {
    if (retaking || (figmaFlow && !canChooseAnimal(id))) return;
    setConfirmed(true);
    onSelect(id, speciesId);
    refreshProgress((revision) => revision + 1);
    closePicker();
  }
  const animalName = group?.name ?? "？？？？？";
  const area = figmaFlow && group ? areaForAnimal(group.id) : undefined;
  const hasAreaMeter = !!(figmaFlow && photo);
  const areaTotal = area?.animalIds.length;
  const previousAnimals =
    area && observedPhotoGroups
      ? distinctAnimals(observedPhotoGroups, area)
      : undefined;
  const capturedAnimalId =
    area && saved ? animalIdInAlbum(group?.id) : undefined;
  const newAnimal = !!(
    previousAnimals &&
    capturedAnimalId &&
    !previousAnimals.has(capturedAnimalId)
  );
  const areaCount = previousAnimals && previousAnimals.size + Number(newAnimal);
  const remaining =
    areaTotal !== undefined && areaCount !== undefined
      ? String(areaTotal - areaCount)
      : "？";
  const areaComplete = areaTotal !== undefined && areaCount === areaTotal;
  const progressLabel = areaComplete
    ? "コンプリート達成！"
    : `このエリアはあと${remaining}種類${remaining === "？" ? "" : "！"}`;
  const photoHeading = photo
    ? saved
      ? "写真をアルバムに保存しました。"
      : "撮影した写真を確認する"
    : "観察する動物を選ぶ";
  const location = figmaFlow ? area?.name : photoLocation;
  const confirmLabel = figmaFlow ? "描いてもらう" : "ピツネに見せる";
  const file = (name: string) =>
    assetPath("illustrations/pdf-design/camera-review-" + name + ".svg");
  return (
    <section
      className="design3-photo-review"
      data-album-review={figmaFlow || undefined}
      data-figma-node={
        figmaFlow
          ? reviewNodes[editing ? "edit" : group ? "success" : "unknown"]
          : undefined
      }
      aria-labelledby="replica-photo-heading"
    >
      {hasAreaMeter ? (
        <header className="replica-area-progress" data-figma-node="733-3919">
          <h1 id="replica-photo-heading">
            <HighlightedFuri
              text={progressLabel}
              highlights={[areaComplete ? progressLabel : remaining]}
            />
          </h1>
          <div className="replica-area-progress-meter">
            <div
              className="replica-area-progress-track"
              role="progressbar"
              aria-label={
                area
                  ? `${area.name}で見つけた動物`
                  : "このエリアで見つけた種類"
              }
              aria-valuemin={0}
              aria-valuemax={areaTotal}
              aria-valuenow={areaCount}
            >
              <span
                key={`${area?.id ?? "all"}:${progressRevision}:${areaCount}`}
                style={
                  {
                    "--area-progress": areaTotal
                      ? (areaCount ?? 0) / areaTotal
                      : 0,
                  } as CSSProperties
                }
                data-grow={(newAnimal || progressRevision > 0) || undefined}
              />
            </div>
            <span className="replica-area-progress-count" aria-hidden="true">
              {areaCount ?? "？"}/{areaTotal ?? "？"}
            </span>
          </div>
        </header>
      ) : (
        <h1 id="replica-photo-heading">{photoHeading}</h1>
      )}
      {newAnimal && areaComplete && (
        <AlbumConfetti key={area?.id} />
      )}
      <article
        className="design3-photo-card"
        data-photo-arrival={photo ? true : undefined}
      >
        {photo && (
          <span className="photo-card-sparks" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
        {photo ? (
          <div className="photo-preview-wrap">
            <img
              className="captured-preview"
              src={photo}
              alt={sample ? "見本写真のキリン" : "撮影した動物の写真"}
            />
            {sample && group?.id === "giraffe" && <PhotoRecognitionGuide />}
          </div>
        ) : (
          <div className="design3-photo-placeholder">
            <img
              alt=""
              src={assetPath("illustrations/pdf-design/camera-placeholder.svg")}
            />
          </div>
        )}
        <div className="design3-photo-meta">
          <div className="design3-photo-animal">
            <h2
              style={
                {
                  "--photo-name-length": Array.from(translate(animalName)).length,
                } as CSSProperties
              }
            >
              {animalName}
            </h2>
            <button
              className="design3-photo-edit"
              data-recognition-prompt={(!!photo && !group) || undefined}
              type="button"
              ref={edit}
              aria-label="修正"
              aria-controls={editing ? optionsId : undefined}
              aria-expanded={editing}
              disabled={retaking}
              onClick={() => (editing ? closePicker() : setEditing(true))}
            >
              <Pencil
                aria-hidden="true"
                className="photo-review-edit-icon"
                size={8.5}
              />
              <span>修正</span>
            </button>
          </div>
          {editing && (
            <div
              id={optionsId}
              className="design3-photo-options photo-picker replica-photo-picker"
              onKeyDown={(event) => {
                if (event.key === "Escape") closePicker();
              }}
            >
              <div className="replica-photo-picker-search">
                <Search aria-hidden="true" size={17} />
                <input
                  type="search"
                  aria-label="動物の名前で探す"
                  placeholder="動物の名前で探す"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              {matchingCandidates.length > 0 && (
                <ul aria-label="写真から見つけた候補">
                  {matchingCandidates.map(({ groupId, speciesId, name }) => (
                    <li key={speciesId ?? groupId}>
                      <button
                        className="photo-picker-candidate"
                        disabled={!!figmaFlow && !canChooseAnimal(groupId)}
                        type="button"
                        aria-pressed={
                          group?.id === groupId && animalName === name
                        }
                        onClick={() => select(groupId, speciesId)}
                      >
                        <span>{name}</span>
                        <span className="photo-picker-candidate-tag">候補</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {figmaFlow ? (
                zooAreas.map((section) => {
                  const animals = section.animalIds.flatMap((id) => {
                    const match = matchingAnimals.find(
                      (animal) => animal.id === id,
                    );
                    return match ? [match] : [];
                  });
                  if (!animals.length) return null;
                  const nameId = optionsId + "-" + section.id;
                  return (
                    <div className="replica-photo-picker-area" key={section.id}>
                      <h3 id={nameId}>{section.name}</h3>
                      <ul aria-labelledby={nameId}>
                        {animals.map(({ id, name }) => (
                          <li key={id}>
                            <button
                              type="button"
                              aria-pressed={group?.id === id}
                              disabled={!canChooseAnimal(id)}
                              onClick={() => select(id)}
                            >
                              {name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })
              ) : (
                <ul aria-label="動物の一覧">
                  {matchingAnimals.map(({ id, name }) => (
                    <li key={id}>
                      <button
                        type="button"
                        aria-pressed={group?.id === id}
                        onClick={() => select(id)}
                      >
                        {name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {matchingAnimals.length === 0 &&
                matchingCandidates.length === 0 && (
                  <p role="status">名前が見つかりません。</p>
                )}
            </div>
          )}
          {createdAt && (
            <div className="design3-photo-date">
              <span>
                <img alt="" src={file("date")} />
                <time dateTime={createdAt}>
                  {new Date(createdAt).toLocaleDateString(language === "ja" ? "ja-JP" : language)}
                </time>
              </span>
              {location && (
                <span>
                  <img alt="" src={file("location")} />
                  {location}
                </span>
              )}
            </div>
          )}
        </div>
        {(fact || selectionPrompt) && (
          <ZooCardSummary
            className={`design3-photo-fact observation-card-description${selectionPrompt ? " replica-photo-selection-prompt" : ""}`}
            text={fact ?? "写真を見て、動物の名前を選んでください。"}
            fitLines={!!figmaFlow}
          />
        )}
      </article>
      {message && (
        <p className="replica-photo-recognition-note" role="status">
          {message}
        </p>
      )}
      <div className="design3-actions">
        <button
          className="design3-pill design3-pill--green"
          aria-label="撮りなおす"
          disabled={retaking || !canRetake}
          onClick={onRetake}
        >
          <CornerDownLeft aria-hidden="true" width={21} height={20} />
          <span>撮りなおす</span>
        </button>
        <button
          className="design3-pill replica-photo-confirm"
          aria-label={confirmLabel}
          disabled={retaking || !group}
          onClick={onConfirm}
        >
          <img
            alt=""
            className="pitsune-cta-icon"
            src={assetPath(
              figmaFlow
                ? "figma/entry/sketch-confirm.svg"
                : "figma/entry/confirm.svg",
            )}
            width={18.5146}
            height={17}
          />
          <span>{confirmLabel}</span>
        </button>
      </div>
    </section>
  );
}
