import ReactDOM from "react-dom/client";
import { ReplicaApp } from "./replica/ReplicaApp";
import { loadLanguage } from "./i18n/language";
import {
  applyUiLanguage,
  japaneseLocale,
  prepareUiLocale,
  UiLanguageProvider,
  type UiLocale,
} from "./i18n/UiLanguage";
import { pauseHiddenAnimations } from "./replica/visibility";
import { recordPlayHit } from "./replica/playCounter";
import { flushShareQueue, replicaShareDestination } from "./future/share";
import { showStartupError } from "./recovery/startup";
import {
  isSubmissionPhoto,
  loadReplicaRecord,
  loadReplicaRecords,
  loadReplicaSubmissionState,
  saveReplicaRecord,
} from "./replica/storage";
import "./styles/tokens.css";
import "./replica/visibility.css";

pauseHiddenAnimations();

const legacy = import.meta.env.VITE_LEGACY_EDITIONS === "1";
const language = legacy ? "ja" : loadLanguage();

function mount(locale: UiLocale) {
  applyUiLanguage(locale.language);
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <UiLanguageProvider initial={locale}>
      <ReplicaApp legacy={legacy} />
    </UiLanguageProvider>,
  );
}

if (!legacy && new URLSearchParams(location.search).get("recover-submission") === "1") {
  void import("./submission-recovery")
    .then(({ showRecovery }) => showRecovery({
      isSubmissionPhoto,
      loadReplicaRecord,
      loadReplicaRecords,
      loadReplicaSubmissionState,
      saveReplicaRecord,
      flushShareQueue,
      replicaShareDestination,
    }))
    .catch(showStartupError);
} else {
  if (!legacy) recordPlayHit("start");
  if (language === "ja") mount(japaneseLocale);
  else
    void prepareUiLocale(language)
      .catch(() => japaneseLocale)
      .then(mount);
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  function registerWhenVisible() {
    if (document.hidden) {
      document.addEventListener("visibilitychange", registerWhenVisible, {
        once: true,
      });
      return;
    }
    void navigator.serviceWorker
      .register(import.meta.env.BASE_URL + "sw.js", {
        scope: import.meta.env.BASE_URL,
        updateViaCache: "none",
      })
      .catch(() => {
        // A failed install does not prevent online use or local gallery access.
      });
  }
  const afterLoad = () => window.setTimeout(registerWhenVisible, 1200);
  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });
}
