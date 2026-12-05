import {
  claimReplicaShare,
  finishReplicaShare,
  isSubmissionPhoto,
  loadPendingReplicaShares,
  migrateReplicaShareQueue,
} from "../replica/storage";
import type { ObservationRecord } from "../notebook/types";
import { recordPlayHit } from "../replica/playCounter";
import type { prepareShare } from "./sharePayload";

// The study server supplies its own relay. Its pending sketches are kept apart
// from sketches submitted from users' ordinary sharing settings.
const CONFIG_KEY = "zooketch-share-v1";
const CONSENT_VERSION = 2;
export const researchShareLabel = "スケッチ・写真を研究用に送信";
export const automaticStudyShare =
  import.meta.env.DEV && import.meta.env.VITE_LOCAL_SHARE_CONSENT === "1";
export const managedProductionShare =
  import.meta.env.PROD &&
  import.meta.env.VITE_LEGACY_EDITIONS !== "1" &&
  typeof location !== "undefined" &&
  /^https?:$/.test(location.protocol);
const productionRelay = "__zooketch-share";
const QUEUE_KEY = automaticStudyShare
  ? "zooketch-study-share-queue-v1"
  : "zooketch-share-queue-v1";

function defaultConfig(): ShareConfig {
  return {
    consent: automaticStudyShare,
    endpoint: automaticStudyShare
      ? import.meta.env.BASE_URL + "__zooketch-test-share"
      : managedProductionShare
        ? (location.origin === "https://takuto-ando.github.io"
            ? "https://zooketch.pages.dev/"
            : import.meta.env.BASE_URL) + productionRelay
        : "",
    token: "",
  };
}

export type ShareConfig = {
  consent: boolean;
  endpoint: string;
  token: string;
};

export function loadShareConfig(): ShareConfig {
  if (automaticStudyShare) return defaultConfig();
  try {
    const raw = JSON.parse(
      localStorage.getItem(CONFIG_KEY) ?? "null",
    ) as (Partial<ShareConfig> & {
      consentVersion?: number;
      photoConsent?: boolean;
    }) | null;
    const defaults = defaultConfig();
    // A sketch-only choice (including the old default) cannot cover photos.
    const consent = managedProductionShare
      ? raw?.consent === true &&
        (raw.consentVersion === CONSENT_VERSION || raw.photoConsent === true)
      : typeof raw?.consent === "boolean" ? raw.consent : defaults.consent;
    return {
      consent,
      endpoint:
        !managedProductionShare && typeof raw?.endpoint === "string"
          ? raw.endpoint
          : defaults.endpoint,
      token:
        !managedProductionShare && typeof raw?.token === "string"
          ? raw.token
          : defaults.token,
    };
  } catch {
    return defaultConfig();
  }
}

/** The initial checkbox is a choice that is saved only on confirmation. */
export function initialResearchShareConsent(): boolean {
  try {
    return localStorage.getItem(CONFIG_KEY) === null || loadShareConfig().consent;
  } catch {
    return false;
  }
}

export function saveShareConfig(config: ShareConfig) {
  try {
    localStorage.setItem(
      CONFIG_KEY,
      JSON.stringify(
        managedProductionShare
          ? {
              consent: config.consent,
              consentVersion: CONSENT_VERSION,
            }
          : config,
      ),
    );
  } catch {
    // 保存できなくてもアプリは動き続ける
  }
}

type Queue = { sent: string[]; pending: string[] };

function isQueueId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function loadQueue(): Queue {
  try {
    const raw = JSON.parse(
      localStorage.getItem(QUEUE_KEY) ?? "null",
    ) as Partial<Queue> | null;
    return {
      sent: Array.isArray(raw?.sent)
        ? raw.sent.slice(-500).filter(isQueueId)
        : [],
      pending: Array.isArray(raw?.pending) ? raw.pending.filter(isQueueId) : [],
    };
  } catch {
    return { sent: [], pending: [] };
  }
}

function saveQueue(queue: Queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    return true;
  } catch {
    // 容量不足時は送信済み履歴だけ捨てる
    try {
      localStorage.setItem(
        QUEUE_KEY,
        JSON.stringify({ sent: [], pending: queue.pending }),
      );
      return true;
    } catch {
      // それでも無理なら諦める（絵本体は端末に残る）
      return false;
    }
  }
}

export function pendingShareCount(): number {
  return loadQueue().pending.length;
}

export async function countPendingShares(): Promise<number> {
  const oldQueue = loadQueue();
  const sketches = await loadPendingReplicaShares(QUEUE_KEY).catch(() => []);
  return new Set([
    ...oldQueue.pending,
    ...sketches.map(({ id }) => id),
  ]).size;
}

function sharingEnabled(config: ShareConfig) {
  return config.consent && !!config.endpoint;
}

/** Pass this into the sketch save so sending can resume after a reload. */
export function replicaShareDestination(): string | undefined {
  return sharingEnabled(loadShareConfig()) ? QUEUE_KEY : undefined;
}

// The legacy notebook still uses its original separate pending list.
export function enqueueShare({
  id,
  photoBlob,
}: Pick<ObservationRecord, "id" | "photoBlob">): void {
  const config = loadShareConfig();
  if (!sharingEnabled(config) || !isSubmissionPhoto(photoBlob)) return;
  const queue = loadQueue();
  if (queue.sent.includes(id) || queue.pending.includes(id)) return;
  queue.pending.push(id);
  saveQueue(queue);
  void flushShareQueue();
}

export async function buildSharePayload(
  record: ObservationRecord,
  token = loadShareConfig().token,
) {
  const { buildSharePayload } = await import("./sharePayload");
  return buildSharePayload(record, token);
}

let flushing = false;
let flushAgain = false;
let retryTimer: number | undefined;
let retryDeadline = Infinity;

function retryShareAt(time: number) {
  if (typeof window === "undefined" || time >= retryDeadline) return;
  clearTimeout(retryTimer);
  retryDeadline = time;
  retryTimer = window.setTimeout(
    () => {
      retryDeadline = Infinity;
      retryTimer = undefined;
      void flushShareQueue();
    },
    Math.max(100, time - Date.now()),
  );
}

async function deliverShare(
  payload: NonNullable<Awaited<ReturnType<typeof prepareShare>>>,
  active: ShareConfig,
): Promise<boolean> {
  const latest = loadShareConfig();
  if (
    !sharingEnabled(latest) ||
    latest.endpoint !== active.endpoint ||
    latest.token !== active.token ||
    !navigator.onLine
  )
    return false;

  // Managed relays acknowledge a confirmed Apps Script delivery with 204.
  const relay =
    (automaticStudyShare || managedProductionShare) &&
    active.endpoint === defaultConfig().endpoint;
  const abort = new AbortController();
  // Bound the request even when a captive portal or stalled relay never replies.
  const timeout = setTimeout(() => abort.abort(), 20_000);
  try {
    const response = await fetch(active.endpoint, {
      method: "POST",
      mode: relay
        ? new URL(active.endpoint, location.href).origin === location.origin
          ? "same-origin"
          : "cors"
        : "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: abort.signal,
    });
    return relay
      ? response.status === 204
      : response.type === "opaque" || response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function flushReplicaShares(): Promise<number> {
  const queued = await loadPendingReplicaShares(QUEUE_KEY).catch(() => []);
  let sentNow = 0;
  for (const item of queued) {
    const active = loadShareConfig();
    if (!sharingEnabled(active) || !navigator.onLine) break;
    const now = Date.now();
    const nextSend = Math.max(item.retryAt, item.leaseUntil ?? 0);
    if (nextSend > now) {
      retryShareAt(nextSend);
      continue;
    }
    const claim = await claimReplicaShare(item.id, now).catch(() => undefined);
    if (!claim) {
      retryShareAt(now + 2_000);
      continue;
    }
    const payload = await import("./sharePayload")
      .then(({ prepareReplicaShare }) =>
        prepareReplicaShare(claim.id, active.token, managedProductionShare),
      )
      .catch(() => null);
    let delivered: boolean | "incomplete" = false;
    // Old incomplete records can stay local without scheduling network retries.
    if (payload === undefined) delivered = "incomplete";
    else if (payload) delivered = await deliverShare(payload, active);
    if (delivered === true) sentNow++;
    const current = await finishReplicaShare(
      claim,
      delivered,
      Date.now(),
    ).catch(() => undefined);
    if (
      managedProductionShare &&
      current?.state === "sent" &&
      !current.previouslySent
    )
      recordPlayHit("submitted");
    if (delivered !== "incomplete" && current?.state !== "sent")
      retryShareAt(current?.retryAt ?? claim.leaseUntil!);
    if (payload && !delivered) {
      // Resume the rest of the queue after any active transport failure.
      break;
    }
  }
  return sentNow;
}

async function migratePreviousReplicaQueue() {
  const { pending } = loadQueue();
  const adopted = new Set(
    await migrateReplicaShareQueue(QUEUE_KEY, pending).catch(() => []),
  );
  if (adopted.size) {
    const queue = loadQueue();
    saveQueue({
      sent: queue.sent,
      pending: queue.pending.filter((id) => !adopted.has(id)),
    });
  }
  return adopted;
}

async function flushPreviousQueue(
  adopted: ReadonlySet<string>,
): Promise<number> {
  let sentNow = 0;
  for (const id of loadQueue().pending) {
    if (adopted.has(id)) continue;
    const active = loadShareConfig();
    if (!active.consent || !active.endpoint || !navigator.onLine) break;
    const payload = await import("./sharePayload")
      .then(({ prepareShare }) =>
        prepareShare(id, active.token, !managedProductionShare),
      )
      .catch(() => undefined);
    if (!payload) continue;
    if (!(await deliverShare(payload, active))) {
      retryShareAt(Date.now() + 5_000);
      break;
    }
    sentNow++;
    // Re-read after sending so a sketch saved during the request stays queued.
    const queue = loadQueue();
    const pending = queue.pending.filter((item) => item !== id);
    const sent = queue.sent.includes(id) ? queue.sent : [...queue.sent, id];
    if (!saveQueue({ pending, sent })) break;
  }
  return sentNow;
}

export async function flushShareQueue(): Promise<number> {
  if (!sharingEnabled(loadShareConfig())) return 0;
  if (typeof navigator === "undefined" || !navigator.onLine) return 0;
  if (flushing) {
    flushAgain = true;
    return 0;
  }
  flushing = true;
  clearTimeout(retryTimer);
  retryTimer = undefined;
  retryDeadline = Infinity;
  try {
    const adopted = await migratePreviousReplicaQueue();
    const sketches = await flushReplicaShares();
    return sketches + (await flushPreviousQueue(adopted));
  } finally {
    flushing = false;
    if (flushAgain) {
      flushAgain = false;
      queueMicrotask(() => void flushShareQueue());
    }
  }
}
