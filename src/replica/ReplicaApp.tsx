import { afterUiFontReady } from "../typography";
import { useModelPreload } from "../recognition/useModelPreload";
import { FuriganaProvider } from "../furigana/Furigana";
import {
  automaticStudyShare,
  flushShareQueue,
  loadShareConfig,
  managedProductionShare,
  replicaShareDestination,
  saveShareConfig,
} from "../future/share";
import {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type SetStateAction,
} from "react";
import { HomeScreen } from "../components/HomeScreen";
import { sceneExitMs } from "../components/useExitMotion";
import { adoptedGroups, groups } from "../content/groups";
import { kyotoSpeciesById } from "../content/kyotoCatalog";
import { taskById } from "../content/tasks";
import { zooAnimalSummary } from "../content/zooAnimalSummaries";
import { drawingHistory, emptyDrawing } from "../drawing/history";
import { sketchPresentationFor } from "../content/sketchPresentation";
import { stylesFor } from "../drawing/styles";
import { tutorialSurveyUrl } from "../research/tutorialSurvey";
import type { Evaluation, Stroke } from "../types";
import type { CameraCapture } from "./ReplicaCamera";
import type { ReplicaRecord } from "./ReplicaGallery";
import {
  discardReplicaPhoto,
  galleryPhotoLocation,
  hasReplicaHistory,
  hasTwoCompletedObservations,
  identifyReplicaPhoto,
  imageDataURL,
  loadClearedTaskIds,
  loadPhotographedGroupIds,
  loadReplicaRecord,
  loadReplicaRecords,
  saveReplicaRecord,
} from "./storage";
import "../styles/tokens.css";
import "../styles/cards.css";
import "../styles/design3.css";
import "../styles/card-motion.css";
import "../styles/furigana.css";
import "./replica.css";
import { ScreenErrorBoundary } from "../recovery/ScreenErrorBoundary";
import {
  loadObservationPreferences,
  nextObservationTask,
  observationProgression,
  observationTaskFor,
  saveObservationPreferences,
  type ObservationPreferences,
} from "./preferences";

const AlbumSavedToast = lazy(() =>
  import("./AlbumSavedToast").then(({ AlbumSavedToast }) => ({
    default: AlbumSavedToast,
  })),
);
const loadReplicaIntro = () => import("./ReplicaScreens");
const ReplicaIntro = lazy(() =>
  loadReplicaIntro().then(({ ReplicaIntro }) => ({ default: ReplicaIntro })),
);
const loadIntroFlow = () => import("../components/IntroFlow");
const IntroLoadingScreen = lazy(() =>
  loadIntroFlow().then(({ IntroLoadingScreen }) => ({ default: IntroLoadingScreen })),
);
const SplashScreen = lazy(() =>
  loadIntroFlow().then(({ SplashScreen }) => ({ default: SplashScreen })),
);
const TutorialEndScreen = lazy(() =>
  loadIntroFlow().then(({ TutorialEndScreen }) => ({ default: TutorialEndScreen })),
);
const SurveyRequestDialog = lazy(() => import("./SurveyRequestDialog"));
const ReplicaCamera = lazy(() =>
  Promise.all([import("./ReplicaCamera"), loadIntroFlow()]).then(
    ([{ ReplicaCamera }]) => ({ default: ReplicaCamera }),
  ),
);
const ReplicaPhotoReview = lazy(() =>
  import("./ReplicaCamera").then(({ ReplicaPhotoReview }) => ({
    default: ReplicaPhotoReview,
  })),
);
const ReplicaGallery = lazy(() =>
  import("./ReplicaGallery").then(({ ReplicaGallery }) => ({
    default: ReplicaGallery,
  })),
);
const ReplicaDraw = lazy(() =>
  import("./ReplicaDrawingScreens").then(({ ReplicaDraw }) => ({
    default: ReplicaDraw,
  })),
);
const ReplicaResult = lazy(() =>
  import("./ReplicaDrawingScreens").then(({ ReplicaResult }) => ({
    default: ReplicaResult,
  })),
);
const FreeDrawScreen = lazy(() =>
  import("../screens/DrawScreen").then(({ FreeDrawScreen }) => ({
    default: FreeDrawScreen,
  })),
);
const SettingsDialog = lazy(() =>
  import("../components/SettingsDialog").then(({ SettingsDialog }) => ({
    default: SettingsDialog,
  })),
);

const StartPreferencesDialog = lazy(() =>
  import("../components/ObservationPreferences").then(
    ({ StartPreferencesDialog }) => ({ default: StartPreferencesDialog }),
  ),
);
const TutorialModelDownload = lazy(() =>
  import("./TutorialModelDownload").then(({ TutorialModelDownload }) => ({
    default: TutorialModelDownload,
  })),
);
const ChallengeIntro = lazy(() =>
  import("../components/ChallengeIntro").then(({ ChallengeIntro }) => ({
    default: ChallengeIntro,
  })),
);
const PhotoCelebration = lazy(() =>
  import("../components/ChallengeIntro").then(({ PhotoCelebration }) => ({
    default: PhotoCelebration,
  })),
);
const SketchCelebration = lazy(() =>
  import("../components/ChallengeIntro").then(({ SketchCelebration }) => ({
    default: SketchCelebration,
  })),
);

type Screen =
  | "splash"
  | "title"
  | "intro"
  | "tutorial-models"
  | "camera"
  | "review"
  | "cheer"
  | "easel"
  | "loading"
  | "challenge"
  | "draw"
  | "result"
  | "tutorial"
  | "gallery"
  | "free";

const chromeColors: Partial<Record<Screen, string>> = {
  intro: "#fffaf0",
  "tutorial-models": "#676663",
  easel: "#fffaf0",
  challenge: "#f9a846",
  tutorial: "#fffaf0",
  gallery: "#f9a846",
};

const playedKey = "zooketch-replica-played-v1";
const surveyRequestKey = "zooketch-survey-request-v1";
const albumInvitationKey = "zooketch-album-invitation-v1";

type AlbumInvitation = "pending" | "opened";

function loadAlbumInvitation(): AlbumInvitation | undefined {
  try {
    const stored = localStorage.getItem(albumInvitationKey);
    if (stored === "pending" || stored === "opened") return stored;
  } catch {
    // The invitation can still be used during the current session.
  }
}

function hasDismissedSurveyRequest() {
  try {
    return localStorage.getItem(surveyRequestKey) === "1";
  } catch {
    return false;
  }
}

function hasPlayedBefore() {
  try {
    return [playedKey, "zooketch-replica-tutorial-v2", "zooketch-replica-tutorial-v1"]
      .some((key) => localStorage.getItem(key) === "1");
  } catch {
    return false;
  }
}

const introSteps = [
  { pose: "wave", node: "29-683" },
  { pose: "book", node: "36-778" },
  { pose: "camera", node: "276-3310" },
] as const;
const minimumDrawingActions = 3;
const choiceIds = ["giraffe", "hippo", "meerkat", "fennec", "elephant"];
const choices = choiceIds.map((id) => groups.find((group) => group.id === id)!);

function recordId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

export function ReplicaApp({ legacy = false }: { legacy?: boolean }) {
  return (
    <ScreenErrorBoundary>
      <ReplicaAppContent legacy={legacy} />
    </ScreenErrorBoundary>
  );
}

function ReplicaAppContent({ legacy }: { legacy: boolean }) {
  // The revised tutorial should also appear once for devices using the old flow.
  const tutorialKey = legacy
    ? "zooketch-replica-tutorial-v1"
    : "zooketch-replica-tutorial-v2";
  const [screen, updateScreen] = useState<Screen>(legacy ? "splash" : "title");
  const [resumeEntry, setResumeEntry] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(() => !legacy && hasPlayedBefore());
  const [tutorial, setTutorial] = useState(false);
  const [challengeLeaving, setChallengeLeaving] = useState(false);
  const [cameraModelLoading, setCameraModelLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [surveyRequested, setSurveyRequested] = useState(false);
  const canRequestSurvey =
    !legacy && screen === "camera" && !tutorial && !settingsOpen;
  const showSurveyDialog = canRequestSurvey && surveyRequested;
  useEffect(() => {
    if (legacy || hasPlayed) return;
    let active = true;
    const sync = () => {
      if (hasPlayedBefore()) setHasPlayed(true);
    };
    window.addEventListener("storage", sync);
    void hasReplicaHistory().then((found) => {
      if (active && found) setHasPlayed(true);
    }, () => {});
    return () => {
      active = false;
      window.removeEventListener("storage", sync);
    };
  }, [legacy, hasPlayed]);
  useLayoutEffect(() => {
    if (legacy) return;
    const style = document.documentElement.style;
    style.setProperty("--scene-exit", `${sceneExitMs}ms`);
    return () => {
      style.removeProperty("--scene-exit");
    };
  }, [legacy]);
  useLayoutEffect(() => {
    if (legacy) return;
    const challenge = screen === "challenge" || (screen === "draw" && challengeLeaving);
    const chromeColor = challenge
      ? tutorial ? chromeColors.challenge : undefined
      : screen === "camera" && (cameraModelLoading || showSurveyDialog)
        ? chromeColors["tutorial-models"]
        : chromeColors[screen];
    const sketch = challenge || screen === "draw" || screen === "result";
    if (!chromeColor && !sketch) return;
    const theme = document.querySelector('meta[name="theme-color"]');
    if (!theme) return;
    const previous = theme.getAttribute("content");
    if (chromeColor) theme.setAttribute("content", chromeColor);
    else theme.removeAttribute("content");
    return () => {
      if (previous === null) theme.removeAttribute("content");
      else theme.setAttribute("content", previous);
    };
  }, [
    cameraModelLoading,
    challengeLeaving,
    legacy,
    screen,
    showSurveyDialog,
    tutorial,
  ]);
  useEffect(() => {
    if (legacy) return;
    const root = document.documentElement;
    const pointer = () => root.setAttribute("data-pointer-focus", "");
    const keyboard = () => root.removeAttribute("data-pointer-focus");
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", keyboard, true);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", keyboard, true);
      keyboard();
    };
  }, [legacy]);
  // Keep the current view painted while a newly opened screen downloads.
  const setScreen = useCallback((next: SetStateAction<Screen>) => {
    startTransition(() => updateScreen(next));
  }, []);
  const openTutorialCamera = useCallback(
    () =>
      setScreen((active) => (active === "tutorial-models" ? "camera" : active)),
    [setScreen],
  );
  const [albumInvitation, setAlbumInvitation] = useState(loadAlbumInvitation);
  useEffect(() => {
    if (legacy) return;
    const sync = (event: StorageEvent) => {
      if (event.key === albumInvitationKey)
        setAlbumInvitation(loadAlbumInvitation());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [legacy]);

  function updateAlbumInvitation(next: AlbumInvitation) {
    setAlbumInvitation(next);
    try {
      localStorage.setItem(albumInvitationKey, next);
    } catch {
      // Keep the current user's choice active for the rest of this session.
    }
  }
  const surveyDismissed = useRef(false);
  const settingsTrigger = useRef<HTMLElement | null>(null);
  const [preferences, setPreferences] = useState(loadObservationPreferences);
  const [startPreferencesOpen, setStartPreferencesOpen] = useState(false);
  const startTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!canRequestSurvey) return;
    if (surveyDismissed.current || hasDismissedSurveyRequest()) {
      setSurveyRequested(false);
      return;
    }
    let active = true;
    const closeFromOtherTab = (event: StorageEvent) => {
      if (event.key === surveyRequestKey && event.newValue === "1") {
        surveyDismissed.current = true;
        setSurveyRequested(false);
      }
    };
    window.addEventListener("storage", closeFromOtherTab);
    void hasTwoCompletedObservations().then((eligible) => {
      if (active && eligible && !surveyDismissed.current && !hasDismissedSurveyRequest()) {
        setSurveyRequested(true);
      }
    }, () => {});
    return () => {
      active = false;
      window.removeEventListener("storage", closeFromOtherTab);
    };
  }, [canRequestSurvey]);

  function dismissSurveyRequest() {
    surveyDismissed.current = true;
    setSurveyRequested(false);
    try {
      localStorage.setItem(surveyRequestKey, "1");
    } catch {
      // The request stays dismissed until the end of this session.
    }
  }

  function updatePreferences(next: ObservationPreferences) {
    setPreferences(next);
    saveObservationPreferences(next);
  }

  function cancelStartPreferences() {
    setStartPreferencesOpen(false);
    startTrigger.current?.focus({ preventScroll: true });
  }
  const [feedback, setFeedback] = useState<Evaluation>();
  const [sketchCelebration, setSketchCelebration] = useState<string>();
  const [surveyUrl] = useState(() =>
    tutorialSurveyUrl(
      window.location.search,
      import.meta.env.VITE_STUDY_FORM_URL,
    ),
  );
  const attemptedSurvey = useRef(false);
  useEffect(() => {
    if (
      !legacy ||
      screen !== "tutorial" ||
      !surveyUrl ||
      attemptedSurvey.current ||
      !navigator.onLine
    )
      return;
    attemptedSurvey.current = true;
    window.location.assign(surveyUrl);
  }, [legacy, screen, surveyUrl]);
  const [introPage, setIntroPage] = useState(0);
  useModelPreload({
    enabled: !legacy,
    warmPhoto: true,
    warmLive: true,
  });
  // D4: warm the two chunks on the path from the title screen while it
  // is idle. Without this, the tap on start pays their fetch and module
  // evaluation inside the tap-to-camera / tap-to-dialog wait. The delay
  // keeps the fetch out of the initial transfer (it starts well after
  // the title has painted) and only changes when code arrives, never
  // what is shown.
  useEffect(() => {
    let disposed = false;
    let idleId: number | undefined;
    const warm = () => {
      if (disposed || document.hidden) return;
      void import("./ReplicaCamera").catch(() => {});
      void loadIntroFlow().catch(() => {});
      void import("../components/ObservationPreferences").catch(() => {});
    };
    const cancelWarmup = afterUiFontReady(() => {
      if (disposed) return;
      if (typeof window.requestIdleCallback === "function")
        idleId = window.requestIdleCallback(warm, { timeout: 1500 });
      else warm();
    }, 800);
    return () => {
      disposed = true;
      cancelWarmup();
      if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
    };
  }, []);
  const [framedExample, setFramedExample] = useState(false);
  const [groupId, setGroupId] = useState("");
  const [record, setRecord] = useState<ReplicaRecord>();
  const recognitionInput = useRef<CameraCapture["recognitionInput"]>(undefined);
  const [records, setRecords] = useState<ReplicaRecord[]>([]);
  const [photoHistory, setPhotoHistory] = useState<{
    captureId: string;
    groupIds: readonly string[] | null;
  }>();
  const [photoSaved, setPhotoSaved] = useState(false);
  const [toastCaptureId, setToastCaptureId] = useState<string>();
  const [retakingPhoto, setRetakingPhoto] = useState(false);
  const retaking = useRef(false);
  const [galleryLoadAttempt, setGalleryLoadAttempt] = useState(0);
  const [galleryStatus, setGalleryStatus] = useState<"loading" | "ready" | "error">("loading");
  const keepGalleryRecords = legacy || screen === "gallery";
  const galleryOpen = useRef(keepGalleryRecords);
  galleryOpen.current = keepGalleryRecords;
  const [drawing, dispatchDrawing] = useReducer(
    drawingHistory,
    undefined,
    emptyDrawing,
  );
  const [drawingActions, setDrawingActions] = useState(0);
  const canFinishDrawing =
    drawing.present.length > 0 &&
    (legacy || drawingActions >= minimumDrawingActions);
  const [showHint, setShowHint] = useState(false);
  const [error, setError] = useState("");
  const [photoWriteFailed, setPhotoWriteFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const mounted = useRef(true);
  const savingRef = useRef(false);
  const savedDrawing = useRef<Stroke[] | undefined>(undefined);
  const writingPhoto = useRef<Promise<void>>(Promise.resolve());
  const activeCapture = useRef<string | undefined>(undefined);
  const storedPhoto = useRef<string | undefined>(undefined);
  const confirmedPhoto = useRef<string | undefined>(undefined);
  const shareableCapture = useRef<string | undefined>(undefined);
  const nextChallenge =
    useRef<ReturnType<typeof prepareNextChallenge>>(undefined);
  const confirmingChallenge = useRef<typeof nextChallenge.current>(undefined);
  const selectedGroup = groups.find((choice) => choice.id === groupId);
  const chosen =
    selectedGroup && record?.groupId === selectedGroup.id && record.animalName
      ? { ...selectedGroup, name: record.animalName }
      : selectedGroup;
  const group = chosen ?? choices[0];
  const task =
    (record?.taskId && taskById[record.taskId]) ||
    observationTaskFor(group.id, legacy ? undefined : preferences.difficulty) ||
    taskById.giraffe;
  const sketchDifficulty =
    record?.difficulty ??
    (!legacy &&
    !tutorial &&
    task.id === "giraffe" &&
    preferences.difficulty === 2
      ? 2
      : undefined);

  useEffect(() => {
    if (legacy) return;
    const send = () => {
      void flushShareQueue();
    };
    const sendWhenVisible = () => {
      if (document.visibilityState === "visible") send();
    };
    send();
    window.addEventListener("online", send);
    window.addEventListener("pageshow", send);
    document.addEventListener("visibilitychange", sendWhenVisible);
    return () => {
      window.removeEventListener("online", send);
      window.removeEventListener("pageshow", send);
      document.removeEventListener("visibilitychange", sendWhenVisible);
    };
  }, [legacy]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    const captureId = record?.id;
    if (legacy || screen !== "review" || !captureId) return;
    let active = true;
    void loadPhotographedGroupIds(captureId).then(
      (groups) => {
        if (active) setPhotoHistory({ captureId, groupIds: [...groups] });
      },
      () => {
        if (active) setPhotoHistory({ captureId, groupIds: null });
      },
    );
    return () => {
      active = false;
    };
  }, [legacy, screen, record?.id]);

  useEffect(() => {
    if (!keepGalleryRecords) {
      setRecords((current) => (current.length ? [] : current));
      setGalleryStatus("loading");
      return;
    }
    let active = true;
    setGalleryStatus("loading");
    loadReplicaRecords().then(
      (saved) => {
        if (!active) return;
        setGalleryStatus("ready");
        setRecords((current) =>
          Array.from(
            new Map(
              [...saved, ...current].map((item) => [item.id, item]),
            ).values(),
          ),
        );
      },
      () => {
        if (active) setGalleryStatus("error");
      },
    );
    return () => {
      active = false;
    };
  }, [galleryLoadAttempt, keepGalleryRecords]);

  const advanceScreen = useCallback(
    (current: Screen, next: Screen) => {
      setScreen((active) => (active === current ? next : active));
    },
    [setScreen],
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    const next =
      screen === "cheer"
        ? "easel"
        : screen === "loading" || (screen === "easel" && (legacy || !tutorial))
          ? "challenge"
          : undefined;
    if (!next) return;
    const delay = legacy ? (screen === "cheer" ? 1200 : 950) : 1800;
    const timer = window.setTimeout(() => advanceScreen(screen, next), delay);
    return () => window.clearTimeout(timer);
  }, [advanceScreen, legacy, screen, tutorial]);

  const showResult = useCallback(() => {
    setScreen("result");
  }, [setScreen]);

  function renderGalleryRecord(entry: ReplicaRecord) {
    if (!mounted.current) return;
    if ((entry.photo || entry.photoBlob) && entry.id === activeCapture.current) {
      storedPhoto.current = entry.id;
      setPhotoSaved(true);
    }
    if (galleryOpen.current)
      setRecords((current) => [
        entry,
        ...current.filter((item) => item.id !== entry.id),
      ]);
  }

  function resetCapture() {
    setResumeEntry(false);
    activeCapture.current = undefined;
    storedPhoto.current = undefined;
    confirmedPhoto.current = undefined;
    shareableCapture.current = undefined;
    nextChallenge.current = undefined;
    confirmingChallenge.current = undefined;
    savedDrawing.current = undefined;
    recognitionInput.current = undefined;
    setFramedExample(false);
    setRecord(undefined);
    setPhotoSaved(false);
    setPhotoWriteFailed(false);
    setGroupId("");
    setError("");
  }

  function restartCamera({
    fromTitle = false,
    showExample = false,
  }: { fromTitle?: boolean; showExample?: boolean } = {}) {
    startTransition(() => {
      resetCapture();
      setResumeEntry(fromTitle && !legacy);
      setFramedExample(showExample);
      updateScreen("camera");
    });
  }

  async function beginTutorial() {
    try {
      await loadReplicaIntro();
    } catch {
      setError("チュートリアルを開けませんでした。もう一度試してね。");
      return;
    }
    markPlayed();
    resetCapture();
    setSettingsOpen(false);
    setStartPreferencesOpen(false);
    setIntroPage(0);
    setTutorial(true);
    setScreen("intro");
  }

  function continueToCamera() {
    markPlayed();
    setStartPreferencesOpen(false);
    setTutorial(false);
    restartCamera({ fromTitle: true });
  }

  function markPlayed() {
    if (legacy || hasPlayed) return;
    setHasPlayed(true);
    try {
      localStorage.setItem(playedKey, "1");
    } catch {
      // The current session can continue when storage is unavailable.
    }
  }

  async function retakePhoto() {
    if (retaking.current || !record || confirmedPhoto.current === record.id) return;
    retaking.current = true;
    setRetakingPhoto(true);
    try {
      if (!legacy && record.photo) {
        await writingPhoto.current;
        if (storedPhoto.current === record.id)
          await discardReplicaPhoto(record.id);
      }
      if (!mounted.current || activeCapture.current !== record.id) return;
      restartCamera({ showExample: !!record.samplePhoto });
    } catch {
      if (mounted.current && activeCapture.current === record.id)
        setError("写真を取り消せませんでした。もう一度試してね。");
    } finally {
      retaking.current = false;
      if (mounted.current) setRetakingPhoto(false);
    }
  }

  async function capturePhotoBlob(entry: ReplicaRecord | undefined) {
    if (
      !entry?.photo?.startsWith("data:image/jpeg;base64,") ||
      entry.id !== shareableCapture.current ||
      !replicaShareDestination()
    )
      return;
    // This is the encoded shutter frame. Reading its data URL never takes
    // another camera frame or applies any of the recognition crops.
    return (await fetch(entry.photo)).blob();
  }

  function persistCapturedPhoto(next: ReplicaRecord) {
    const photo = next.photo;
    if (!photo) return;
    setPhotoWriteFailed(false);
    setError("");
    writingPhoto.current = writingPhoto.current
      .then(async () => {
        let source = photo;
        if (next.samplePhoto && !photo.startsWith("data:")) {
          const response = await fetch(photo);
          if (!response.ok) throw new Error("見本写真を読み込めませんでした。");
          source = await imageDataURL(await response.blob());
        }
        const saved = {
          ...next,
          photo: source,
          photoBlob: await capturePhotoBlob(next),
        };
        await saveReplicaRecord(saved);
        renderGalleryRecord(saved);
      })
      .catch(() => {
        if (mounted.current && activeCapture.current === next.id) {
          setPhotoWriteFailed(true);
          setError("写真を保存できませんでした。続けて描くことはできます。");
        }
      });
  }

  function takePhoto({
    photo,
    sample,
    animal,
    recognitionInput: input,
  }: CameraCapture) {
    recognitionInput.current = input;
    const captured = sample
      ? { groupId: "giraffe", name: "キリン", taskId: "giraffe" }
      : animal;
    const next: ReplicaRecord = {
      id: recordId(),
      createdAt: new Date().toISOString(),
      photo,
      photoLocation: photo ? galleryPhotoLocation : undefined,
      groupId: captured?.groupId,
      taskId: captured
        ? observationTaskFor(
            captured.groupId,
            legacy ? undefined : preferences.difficulty,
            captured.taskId,
          )?.id
        : undefined,
      samplePhoto: sample,
      animalName: captured?.name,
      photoDescription: captured
        ? zooAnimalSummary(captured.groupId)
        : undefined,
    };
    activeCapture.current = next.id;
    shareableCapture.current =
      !legacy &&
      !sample &&
      photo &&
      (managedProductionShare || automaticStudyShare) &&
      replicaShareDestination()
        ? next.id
        : undefined;
    nextChallenge.current = prepareNextChallenge(captured?.groupId);
    setPhotoSaved(false);
    setPhotoWriteFailed(false);
    setRecord(next);
    setGroupId(captured?.groupId ?? "");
    setError("");
    setScreen("review");
    writingPhoto.current = Promise.resolve();
    persistCapturedPhoto(next);
  }

  function selectCapturedAnimal(id: string, speciesId?: string) {
    const selected = (legacy ? groups : adoptedGroups).find(
      (item) => item.id === id,
    );
    if (!selected) return;
    setGroupId(id);
    if (!record) return;
    nextChallenge.current = prepareNextChallenge(id);
    const details = {
      groupId: id,
      taskId:
        legacy && speciesId === "sheep"
          ? speciesId
          : observationTaskFor(id, legacy ? undefined : preferences.difficulty)?.id,
      animalName: legacy
        ? (kyotoSpeciesById.get(speciesId ?? "")?.name ?? selected.name)
        : selected.name,
      photoDescription: zooAnimalSummary(id),
    };
    updateCapturedAnimal(record, details);
  }

  function prepareNextChallenge(id: string | undefined) {
    if (!id || legacy || tutorial) return;
    const progression = observationProgression(id);
    if (progression.length < 2) return;
    return loadClearedTaskIds(id).then(
      (ids) => nextObservationTask(id, progression, ids),
      () => undefined,
    );
  }

  function updateCapturedAnimal(
    currentRecord: ReplicaRecord,
    details: Parameters<typeof identifyReplicaPhoto>[1],
    difficulty?: ReplicaRecord["difficulty"],
  ) {
    const captureId = currentRecord.id;
    setRecord((current) =>
      current?.id === captureId
        ? { ...current, ...details, difficulty }
        : current,
    );
    if (!currentRecord.photo) return;
    // Queue rapid corrections behind the capture and any previous selection.
    writingPhoto.current = writingPhoto.current
      .then(async () => {
        const saved = await identifyReplicaPhoto(captureId, details);
        if (saved) renderGalleryRecord(saved);
      })
      .catch(() => {
        if (mounted.current && activeCapture.current === captureId)
          setError("写真の動物名を保存できませんでした。");
      });
  }

  async function confirmPhotoReview() {
    if (!record || retaking.current || confirmedPhoto.current === record.id)
      return;
    const pending = nextChallenge.current;
    if (pending) {
      if (confirmingChallenge.current === pending) return;
      confirmingChallenge.current = pending;
      const next = await pending;
      if (
        !mounted.current ||
        retaking.current ||
        activeCapture.current !== record.id ||
        nextChallenge.current !== pending
      ) {
        if (confirmingChallenge.current === pending)
          confirmingChallenge.current = undefined;
        return;
      }
      if (next) {
        updateCapturedAnimal(
          record,
          {
            groupId: record.groupId,
            taskId: next.id,
            animalName: record.animalName,
            photoDescription: record.photoDescription,
          },
          next.id === "giraffe" ? 2 : undefined,
        );
      }
    }
    confirmedPhoto.current = record.id;
    if (!legacy && record.photo) {
      const captureId = record.id;
      if (storedPhoto.current === captureId) setToastCaptureId(captureId);
      else {
        void writingPhoto.current.then(() => {
          if (mounted.current && storedPhoto.current === captureId)
            setToastCaptureId(captureId);
        });
      }
    }
    recognitionInput.current = undefined;
    setScreen(legacy ? (tutorial ? "cheer" : "loading") : "easel");
  }

  function startDrawing() {
    startTransition(() => {
      dispatchDrawing({ type: "reset" });
      setDrawingActions(0);
      setFeedback(undefined);
      setSketchCelebration(undefined);
      setChallengeLeaving(!legacy && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setShowHint(false);
      updateScreen("draw");
    });
  }

  function nextAfterResult() {
    if (tutorial) {
      try {
        localStorage.setItem(tutorialKey, "1");
      } catch {
        // The current tutorial can finish without persistent storage.
      }
      setScreen("tutorial");
      setError("");
    } else {
      restartCamera();
    }
  }

  async function finishDrawing(advance = true) {
    if (savingRef.current || !drawing.present.length) return;
    if (savedDrawing.current === drawing.present) {
      if (advance) nextAfterResult();
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      await writingPhoto.current;
      const { composeOwnObservationImage } = await import("../notebook/images");
      // Only the observer's own drawing is saved here. Composing the
      // answer and comparison sheets as well (the notebook export path)
      // added their canvas work and PNG encodes to the wait behind the
      // result screen, and both images were discarded.
      const ownPng = await composeOwnObservationImage(
        task.scene,
        drawing.present,
        { unrestrictedDrawing: !legacy },
      );
      const sketch = await imageDataURL(ownPng);
      const saved = record ? await loadReplicaRecord(record.id) : undefined;
      const savedPhoto = saved?.photo;
      let photo = savedPhoto || record?.photo;
      if (!savedPhoto && photo && record?.samplePhoto) {
        const response = await fetch(photo);
        if (!response.ok) throw new Error("見本写真を読み込めませんでした。");
        photo = await imageDataURL(await response.blob());
      }
      const photoBlob =
        saved?.photoBlob ??
        (record && record.id === confirmedPhoto.current && !saved?.sketch
          ? await capturePhotoBlob(record)
          : undefined);
      const next: ReplicaRecord = {
        ...record,
        id: record?.id ?? recordId(),
        createdAt: record?.createdAt ?? new Date().toISOString(),
        photo: photoBlob ? undefined : photo,
        photoBlob,
        sketch,
        sketchViewport: legacy
          ? undefined
          : sketchPresentationFor(task.scene)?.resultViewport,
        difficulty: sketchDifficulty,
        strokes: legacy ? undefined : drawing.present,
        strokeStyles: legacy ? undefined : stylesFor(drawing.present),
        groupId: group.id,
        taskId: task.id,
        animalName: group.name,
        description: zooAnimalSummary(group.id),
        photoDescription: zooAnimalSummary(group.id),
      };
      await saveReplicaRecord(
        next,
        legacy ? undefined : replicaShareDestination(),
      );
      if (!legacy) void flushShareQueue();
      if (!mounted.current) return;
      savedDrawing.current = drawing.present;
      renderGalleryRecord(next);
      if (advance) nextAfterResult();
    } catch {
      if (mounted.current)
        setError(
          "スケッチを保存できませんでした。空き容量を確認して、もう一度試してね。",
        );
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  const camera = screen === "camera";
  const review = screen === "review" || screen === "cheer";
  const showEasel = screen === "easel" || (!legacy && screen === "challenge");
  const sketchStage =
    !legacy && (showEasel || screen === "draw" || screen === "result");
  const showChallenge = screen === "challenge" || (screen === "draw" && challengeLeaving);
  const showPraise = (screen === "draw" || screen === "result") && sketchCelebration;
  const figmaNodes: Partial<Record<Screen, string>> = {
    title: "28-100",
    intro: introSteps[introPage].node,
    "tutorial-models": "276-3421",
    cheer: "52-5335",
    easel: tutorial ? "276-3499" : "43-1903",
    challenge: tutorial ? "52-5984" : "66-8272",
    draw: tutorial
      ? showHint
        ? "66-7254"
        : "43-1966"
      : showHint
        ? "66-8070"
        : "66-7869",
    result: feedback?.passed ? (tutorial ? "66-8363" : "66-10524") : undefined,
    tutorial: "43-1269",
  };
  return (
    <FuriganaProvider enabled={preferences.furigana}>
      <div
        className="figma-shell design3-shell replica-app"
        data-screen={screen}
        data-figma-node={legacy ? undefined : figmaNodes[screen]}
        data-variant={legacy ? "replica" : "product"}
      >
        {!legacy && (
          <>
            <div className="replica-viewport-edge" data-edge="top" aria-hidden="true" />
            <div className="replica-viewport-edge" data-edge="bottom" aria-hidden="true" />
          </>
        )}
        <main>
          {error && (
            <div className="design3-alert replica-storage-error">
              <p role="alert">{error}</p>
              {screen === "review" && photoWriteFailed && record?.photo && (
                <button
                  type="button"
                  onClick={() => persistCapturedPhoto(record)}
                >
                  もう一度試す
                </button>
              )}
            </div>
          )}
          {screen === "gallery" && galleryStatus === "error" && (
            <div className="design3-alert replica-storage-error">
              <p role="alert">ギャラリーを開けませんでした。</p>
              <button
                type="button"
                onClick={() => setGalleryLoadAttempt((attempt) => attempt + 1)}
              >
                もう一度試す
              </button>
            </div>
          )}
          <Suspense fallback={null}>
            <div
              key={
                sketchStage
                  ? "sketch-stage"
                  : screen === "intro" || screen === "tutorial-models"
                    ? legacy ? `intro-${introPage}` : "tutorial-intro"
                    : screen
              }
              className="replica-screen"
              data-sketch-stage={sketchStage ? (tutorial ? "tutorial" : "observation") : undefined}
              data-first-intro={
                (screen === "intro" && introPage === 0) || undefined
              }
              data-resume-entry={(camera && resumeEntry) || undefined}
            >
              {screen === "splash" && (
                <SplashScreen onDone={() => setScreen("title")} />
              )}
              {screen === "title" && (
                <HomeScreen
                  savedCount={records.length}
                  studyTutorial={legacy && !!surveyUrl}
                  onContinue={legacy ? undefined : continueToCamera}
                  continueDisabled={!legacy && !hasPlayed}
                  onStart={(trigger) => {
                    if (!legacy) {
                      startTrigger.current = trigger;
                      setStartPreferencesOpen(true);
                      return;
                    }
                    try {
                      if (
                        !surveyUrl &&
                        localStorage.getItem(tutorialKey) === "1"
                      ) {
                        continueToCamera();
                        return;
                      }
                    } catch {
                      // The tutorial is available even with storage disabled.
                    }
                    beginTutorial();
                  }}
                  onCollection={() => setScreen("gallery")}
                  onSettings={() => setScreen("free")}
                />
              )}
              {(screen === "intro" || screen === "tutorial-models") && (
                <ReplicaIntro
                  pose={introSteps[introPage].pose}
                  modelDownload={screen === "tutorial-models"}
                  progress={legacy ? undefined : introPage + 1}
                  onSkip={
                    legacy
                      ? () => {
                          setTutorial(false);
                          restartCamera();
                        }
                      : undefined
                  }
                  onNext={() =>
                    introPage < introSteps.length - 1
                      ? setIntroPage(introPage + 1)
                      : legacy
                        ? restartCamera()
                        : setScreen("tutorial-models")
                  }
                />
              )}
              {screen === "tutorial-models" && (
                <TutorialModelDownload onReady={openTutorialCamera} />
              )}
              {camera && (
                <ReplicaCamera
                  legacy={legacy}
                  tutorial={tutorial}
                  framedExample={framedExample}
                  onCapture={takePhoto}
                  onModelDownloadVisibility={setCameraModelLoading}
                  onFreeDraw={() => setScreen("free")}
                  onHome={() => setScreen("title")}
                  onGallery={() => {
                    if (!legacy) updateAlbumInvitation("opened");
                    setScreen("gallery");
                  }}
                  albumPrompt={albumInvitation === "pending"}
                  suspended={settingsOpen}
                  onSettings={
                    legacy
                      ? undefined
                      : (trigger) => {
                          settingsTrigger.current = trigger;
                          setSettingsOpen(true);
                        }
                  }
                />
              )}
              {review && (
                <>
                  <div inert={screen === "cheer" ? true : undefined}>
                    <ReplicaPhotoReview
                      key={record?.id}
                      photo={record?.photo}
                      recognitionInput={recognitionInput.current}
                      sample={!!record?.samplePhoto}
                      createdAt={record?.photo ? record.createdAt : undefined}
                      photoLocation={record?.photoLocation}
                      observedPhotoGroups={
                        photoHistory?.captureId === record?.id
                          ? photoHistory?.groupIds
                          : undefined
                      }
                      saved={photoSaved}
                      group={chosen}
                      choices={legacy ? choices : adoptedGroups}
                      figmaFlow={
                        !legacy && screen === "review"
                          ? tutorial
                            ? "tutorial"
                            : "regular"
                          : undefined
                      }
                      onSelect={selectCapturedAnimal}
                      onRetake={() => void retakePhoto()}
                      retaking={retakingPhoto}
                      onConfirm={() => void confirmPhotoReview()}
                    />
                  </div>
                  {screen === "cheer" && <PhotoCelebration />}
                </>
              )}
              {showEasel && (
                <div inert={screen !== "easel"}>
                  {tutorial || legacy ? (
                    <ReplicaIntro
                      pose="easel"
                      progress={legacy ? undefined : 4}
                      onNext={() => setScreen("challenge")}
                    />
                  ) : (
                    <IntroLoadingScreen
                      onContinue={() => advanceScreen("easel", "challenge")}
                    />
                  )}
                </div>
              )}
              {screen === "loading" && <IntroLoadingScreen />}
              {showChallenge && (
                <ChallengeIntro
                  taskId={task.id}
                  animal={group.name}
                  part={task.part}
                  regionCount={task.scene.regions.length}
                  difficulty={sketchDifficulty}
                  onStart={startDrawing}
                  tapAnywhere
                  tapLabel={legacy ? undefined : "課題を確認してつぎへ"}
                  autoAdvance={!legacy || (tutorial && task.id === "giraffe")}
                  sceneMotion={!legacy}
                  leaving={screen === "draw"}
                  onExit={() => setChallengeLeaving(false)}
                />
              )}
              {screen === "draw" && (
                <>
                  <div inert={!!sketchCelebration}>
                    <ReplicaDraw
                      task={task}
                      observationTools={!legacy}
                      unrestrictedDrawing={!legacy}
                      strokes={drawing.present}
                      canUndo={drawing.past.length > 0}
                      canRedo={drawing.future.length > 0}
                      canComplete={canFinishDrawing}
                      onUndo={() => dispatchDrawing({ type: "undo" })}
                      onRedo={() => dispatchDrawing({ type: "redo" })}
                      onChange={(strokes, action) => {
                        dispatchDrawing({ type: "commit", strokes });
                        if (legacy) return;
                        if (action === "draw")
                          setDrawingActions((count) =>
                            Math.min(minimumDrawingActions, count + 1),
                          );
                        else if (action === "clear") setDrawingActions(0);
                      }}
                      showHint={showHint}
                      onHint={() => setShowHint(true)}
                      onDone={(drawingMs, evaluation) => {
                        if (!canFinishDrawing) return;
                        if (!legacy && task.automatic && !evaluation.passed) {
                          setShowHint(true);
                          return;
                        }
                        setFeedback(
                          !legacy && !evaluation.passed
                            ? {
                                ...evaluation,
                                passed: true,
                                method: "completed",
                                message: "スケッチができたね！",
                              }
                            : evaluation,
                        );
                        if (legacy) {
                          showResult();
                        } else {
                          setSketchCelebration(
                            (evaluation.passed && evaluation.method === "automatic") ||
                              task.id === "kyoto-g-eremita"
                              ? "上手に描けたね！"
                              : drawingMs >= 25_000
                                ? "よく観察できたね！"
                                : "すばやく描けたね！",
                          );
                          void finishDrawing(false);
                        }
                      }}
                    />
                  </div>
                </>
              )}
              {screen === "result" && feedback && (
                <>
                  <ReplicaResult
                    task={task}
                    group={group}
                    strokes={drawing.present}
                    feedback={feedback}
                    tutorial={tutorial}
                    saving={saving}
                    onRedraw={() => {
                      startTransition(() => {
                        setSketchCelebration(undefined);
                        updateScreen("draw");
                      });
                    }}
                    unrestrictedDrawing={!legacy}
                    showComparisonModes={legacy}
                    difficulty={sketchDifficulty}
                    onConfirm={() =>
                      setFeedback({
                        passed: true,
                        status: "correct",
                        method: "self-confirmed",
                        message: "見くらべて、確かめたね。",
                      })
                    }
                    onDone={() => void finishDrawing()}
                  />
                  {error && (
                    <button
                      className="text-button replica-skip-save"
                      onClick={nextAfterResult}
                    >
                      保存せずに進む
                    </button>
                  )}
                </>
              )}
              {showPraise && (
                <Suspense fallback={null}>
                  <SketchCelebration
                    message={showPraise}
                    leaving={screen === "result"}
                    onContinue={showResult}
                    onExit={() => setSketchCelebration(undefined)}
                  />
                </Suspense>
              )}
              {screen === "tutorial" && (
                <TutorialEndScreen
                  surveyUrl={surveyUrl}
                  showProgress={!legacy}
                  onDone={() => {
                    if (
                      !legacy &&
                      albumInvitation !== "opened" &&
                      loadAlbumInvitation() !== "opened"
                    )
                      updateAlbumInvitation("pending");
                    setTutorial(false);
                    restartCamera();
                  }}
                />
              )}
              {screen === "gallery" && (
                <ReplicaGallery
                  records={records}
                  recordsLoading={galleryStatus === "loading"}
                  legacy={legacy}
                  deviceSaveEnabled={preferences.deviceSaveEnabled}
                  onBack={() => restartCamera()}
                  onCamera={() => restartCamera()}
                  onSettings={
                    legacy
                      ? undefined
                      : (trigger) => {
                          settingsTrigger.current = trigger;
                          setSettingsOpen(true);
                        }
                  }
                />
              )}
              {screen === "free" && (
                <FreeDrawScreen fixedPortrait onDone={() => restartCamera()} />
              )}
            </div>
          </Suspense>
        </main>
        {toastCaptureId && (
          <Suspense fallback={null}>
            <AlbumSavedToast key={toastCaptureId} />
          </Suspense>
        )}
        {showSurveyDialog && (
          <Suspense fallback={null}>
            <SurveyRequestDialog onDismiss={dismissSurveyRequest} />
          </Suspense>
        )}
        {!legacy && startPreferencesOpen && (
          <Suspense fallback={null}>
            <StartPreferencesDialog
              preferences={preferences}
              onCancel={cancelStartPreferences}
              onStart={(next, researchConsent) => {
                saveShareConfig({ ...loadShareConfig(), consent: researchConsent });
                if (researchConsent) void flushShareQueue();
                updatePreferences(next);
                beginTutorial();
              }}
            />
          </Suspense>
        )}
        {!legacy && settingsTrigger.current && (
          <Suspense fallback={null}>
            <SettingsDialog
              product
              open={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              preferences={preferences}
              onPreferencesChange={updatePreferences}
              onTutorial={beginTutorial}
              returnFocus={settingsTrigger}
            />
          </Suspense>
        )}
      </div>
    </FuriganaProvider>
  );
}
