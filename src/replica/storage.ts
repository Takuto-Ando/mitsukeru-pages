import type { ReplicaRecord } from "./ReplicaGallery";
import { observationChallengeForRegistration } from "./preferences";

const DATABASE_NAME = "zooketch-figma-replica";
const STORE_NAME = "gallery";
const SHARE_STORE = "shareOutbox";
const SHARE_STATE_INDEX = "queueState";

type StoredReplicaRecord = Omit<ReplicaRecord, "photoBlob"> & {
  photoBlob?: Blob | { bytes: Uint8Array<ArrayBuffer>; type: string };
};

function restoreReplicaRecord(record: StoredReplicaRecord): ReplicaRecord {
  const photo = record.photoBlob;
  return {
    ...record,
    photoBlob:
      photo && !(photo instanceof Blob)
        ? new Blob([photo.bytes], { type: photo.type })
        : photo,
  };
}

export type ReplicaShare = {
  id: string;
  queue: string;
  state: "pending" | "sent";
  retryAt: number;
  attempts: number;
  leaseUntil?: number;
  photo?: { recordId: string; submissionId: string };
};

export function isSubmissionPhoto(photo?: Blob): photo is Blob {
  return (
    !!photo?.size && (photo.type === "image/jpeg" || photo.type === "image/png")
  );
}

const shareLeaseMs = 40_000;
const pendingShare = (id: string, queue: string): ReplicaShare => ({
  id,
  queue,
  state: "pending",
  retryAt: 0,
  attempts: 0,
});

// The app is designed for Kyoto City Zoo. This is a display label, not location data.
export const galleryPhotoLocation = "京都市動物園";

function openGallery(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let blocked = false;
    const request = indexedDB.open(DATABASE_NAME, 2);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME))
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      if (!database.objectStoreNames.contains(SHARE_STORE))
        database
          .createObjectStore(SHARE_STORE, { keyPath: "id" })
          .createIndex(SHARE_STATE_INDEX, ["queue", "state"]);
    };
    request.onsuccess = () => {
      const database = request.result;
      if (blocked) {
        database.close();
        return;
      }
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error("ギャラリーを開けませんでした。"));
    };
  });
}

async function inStore<T>(
  name: string,
  mode: IDBTransactionMode,
  access: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openGallery();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(name, mode);
      const request = access(transaction.objectStore(name));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function loadReplicaRecords(): Promise<ReplicaRecord[]> {
  const records = await inStore<StoredReplicaRecord[]>(
    STORE_NAME, "readonly", (gallery) => gallery.getAll(),
  );
  return records.map(restoreReplicaRecord);
}

export async function hasReplicaHistory(): Promise<boolean> {
  return (await inStore(STORE_NAME, "readonly", (gallery) => gallery.count())) > 0;
}

async function collectGalleryIds(
  selectId: (record: StoredReplicaRecord) => string | undefined,
  limit = Infinity,
): Promise<Set<string>> {
  const database = await openGallery();
  try {
    return await new Promise((resolve, reject) => {
      const ids = new Set<string>();
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const id = selectId(cursor.value);
        if (id) ids.add(id);
        if (ids.size < limit) cursor.continue();
      };
      transaction.oncomplete = () => resolve(ids);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function hasTwoCompletedObservations(): Promise<boolean> {
  const completed = await collectGalleryIds(
    (record) => record.sketch ? record.id : undefined,
    2,
  );
  return completed.size === 2;
}

export async function loadPhotographedGroupIds(
  excludeId: string,
): Promise<Set<string>> {
  const { albumAnimalId } = await import("./albumRecords");
  return collectGalleryIds((record) =>
    record.id !== excludeId && (record.photo || record.photoBlob)
      ? albumAnimalId(record)
      : undefined,
  );
}

export async function loadReplicaRecord(
  id: string,
): Promise<ReplicaRecord | undefined> {
  const record = await inStore<StoredReplicaRecord | undefined>(
    STORE_NAME, "readonly", (gallery) => gallery.get(id),
  );
  return record && restoreReplicaRecord(record);
}

/** A retake only removes the uncompleted capture, never a saved sketch. */
export async function discardReplicaPhoto(id: string): Promise<void> {
  const database = await openGallery();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const gallery = transaction.objectStore(STORE_NAME);
      const request = gallery.get(id);
      request.onsuccess = () => {
        const record = request.result as StoredReplicaRecord | undefined;
        if (record && (record.photo || record.photoBlob) && !record.sketch)
          gallery.delete(id);
      };
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

type AnimalDetails = Pick<
  ReplicaRecord,
  "groupId" | "taskId" | "animalName" | "photoDescription"
>;

/** Update metadata without recreating a failed capture or overwriting its photo. */
export async function identifyReplicaPhoto(id: string, details: AnimalDetails) {
  const database = await openGallery();
  try {
    return await new Promise<ReplicaRecord | undefined>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const gallery = transaction.objectStore(STORE_NAME);
      const request = gallery.get(id);
      let updated: StoredReplicaRecord | undefined;
      request.onsuccess = () => {
        const record = request.result as StoredReplicaRecord | undefined;
        if (!record || (!record.photo && !record.photoBlob)) return;
        updated = { ...record, ...details };
        gallery.put(updated);
      };
      transaction.oncomplete = () =>
        resolve(updated && restoreReplicaRecord(updated));
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** Assign the difficulty and confirm the photo in the same gallery transaction. */
export async function registerReplicaPhoto(
  id: string,
  details: AnimalDetails & {
    groupId: string;
    taskId: string;
    difficulty?: ReplicaRecord["difficulty"];
  },
) {
  const { albumAnimalId } = await import("./albumRecords");
  const database = await openGallery();
  try {
    return await new Promise<
      Pick<ReplicaRecord, "taskId" | "difficulty" | "registeredAt"> | undefined
    >((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const gallery = transaction.objectStore(STORE_NAME);
      const request = gallery.get(id);
      let registered: StoredReplicaRecord | undefined;
      request.onsuccess = () => {
        const current = request.result as StoredReplicaRecord | undefined;
        if (!current || (!current.photo && !current.photoBlob)) return;
        if (current.registeredAt !== undefined) {
          registered = current;
          return;
        }

        let latestAt = -Infinity;
        let previous: Pick<ReplicaRecord, "difficulty" | "taskId"> | undefined;
        const history = gallery.openCursor();
        history.onsuccess = () => {
          const cursor = history.result;
          if (cursor) {
            const entry = cursor.value as StoredReplicaRecord;
            const time = entry.registeredAt ?? Date.parse(entry.createdAt);
            if (
              entry.id !== id &&
              (entry.registeredAt !== undefined || entry.sketch) &&
              (entry.difficulty || entry.taskId) &&
              time >= latestAt &&
              albumAnimalId(entry) === details.groupId
            ) {
              latestAt = time;
              previous = { difficulty: entry.difficulty, taskId: entry.taskId };
            }
            cursor.continue();
            return;
          }
          const challenge = observationChallengeForRegistration(
            details.groupId,
            details,
            previous,
          );
          registered = {
            ...current,
            ...details,
            ...challenge,
            registeredAt: Math.max(Date.now(), latestAt + 1),
          };
          gallery.put(registered);
        };
      };
      transaction.oncomplete = () => {
        if (!registered) return resolve(undefined);
        const { taskId, difficulty, registeredAt } = registered;
        resolve({ taskId, difficulty, registeredAt });
      };
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function saveReplicaRecord(
  record: ReplicaRecord,
  shareQueue?: string,
  { resend = false }: { resend?: boolean } = {},
) {
  // WebKit can fail to store a Blob directly. Keep one copy of its bytes
  // and restore the Blob when an album or submission needs it.
  const photo = record.photoBlob;
  const stored: StoredReplicaRecord = photo
    ? {
        ...record,
        photo: undefined,
        photoBlob: {
          bytes: new Uint8Array(await photo.arrayBuffer()),
          type: photo.type,
        },
      }
    : record;
  if (
    !shareQueue || !record.sketch || record.samplePhoto || !isSubmissionPhoto(photo)
  )
    return inStore(STORE_NAME, "readwrite", (gallery) => gallery.put(stored));

  const database = await openGallery();
  try {
    return await new Promise<IDBValidKey>((resolve, reject) => {
      const transaction = database.transaction(
        [STORE_NAME, SHARE_STORE],
        "readwrite",
      );
      const request = transaction.objectStore(STORE_NAME).put(stored);
      const outbox = transaction.objectStore(SHARE_STORE);
      // The two images and their shared send marker commit together.
      const lookup = outbox.get(record.id);
      lookup.onsuccess = () => {
        const existing: ReplicaShare | undefined = lookup.result;
        if (existing && (!resend || (existing.leaseUntil ?? 0) > Date.now()))
          return;
        try {
          outbox.put(pendingShare(record.id, shareQueue));
        } catch (error) {
          transaction.abort();
          reject(error);
        }
      };
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** Adopt old product queue entries without loading their full images. */
export async function migrateReplicaShareQueue(
  queue: string,
  ids: string[],
): Promise<string[]> {
  if (!ids.length) return [];
  const database = await openGallery();
  try {
    return await new Promise<string[]>((resolve, reject) => {
      const transaction = database.transaction(
        [STORE_NAME, SHARE_STORE],
        "readwrite",
      );
      const gallery = transaction.objectStore(STORE_NAME);
      const outbox = transaction.objectStore(SHARE_STORE);
      const adopted: string[] = [];
      for (const id of new Set(ids)) {
        const capture = gallery.getKey(id);
        capture.onsuccess = () => {
          if (!capture.result) return;
          const existing = outbox.getKey(id);
          existing.onsuccess = () => {
            try {
              if (!existing.result) outbox.put(pendingShare(id, queue));
              adopted.push(id);
            } catch (error) {
              transaction.abort();
              reject(error);
            }
          };
        };
      }
      transaction.oncomplete = () => resolve(adopted);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export function loadPendingReplicaShares(queue: string) {
  return inStore<ReplicaShare[]>(SHARE_STORE, "readonly", (outbox) =>
    outbox.index(SHARE_STATE_INDEX).getAll([queue, "pending"]),
  );
}

export async function loadReplicaSubmissionState(id: string) {
  const share = await inStore<ReplicaShare | undefined>(
    SHARE_STORE, "readonly", (outbox) => outbox.get(id),
  );
  return share?.state;
}

/** An old photo marker records consent for this capture at shutter time. */
export async function hasPendingLegacyPhoto(id: string) {
  const share = await inStore<ReplicaShare | undefined>(
    SHARE_STORE, "readonly", (outbox) => outbox.get(`photo:${id}`),
  );
  return (
    share?.queue === "zooketch-photo-share-queue-v1" &&
    share.state === "pending" &&
    share.photo?.recordId === id
  );
}

function updateReplicaShare(
  id: string,
  update: (share: ReplicaShare) => ReplicaShare | undefined,
): Promise<ReplicaShare | undefined> {
  return openGallery().then(async (database) => {
    try {
      return await new Promise<ReplicaShare | undefined>((resolve, reject) => {
        const transaction = database.transaction(SHARE_STORE, "readwrite");
        const outbox = transaction.objectStore(SHARE_STORE);
        const request = outbox.get(id);
        let next: ReplicaShare | undefined;
        request.onsuccess = () => {
          try {
            if (request.result) next = update(request.result as ReplicaShare);
            if (next) outbox.put(next);
          } catch (error) {
            transaction.abort();
            reject(error);
          }
        };
        transaction.oncomplete = () => resolve(next);
        transaction.onabort = () => reject(transaction.error);
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  });
}

/** Serialize overlapping attempts across tabs, recovering if a tab is closed. */
export function claimReplicaShare(id: string, now: number) {
  return updateReplicaShare(id, (share) =>
    share.state === "pending" &&
    Math.max(share.retryAt, share.leaseUntil ?? 0) <= now
      ? { ...share, leaseUntil: now + shareLeaseMs }
      : undefined,
  );
}

export function finishReplicaShare(
  claim: ReplicaShare,
  sent: boolean | "incomplete",
  now: number,
) {
  return updateReplicaShare(claim.id, (share) => {
    if (share.leaseUntil !== claim.leaseUntil || share.state !== "pending")
      return;
    if (sent === "incomplete")
      return { ...share, leaseUntil: undefined, retryAt: 0 };
    const attempts = share.attempts + 1;
    const delay = Math.min(60_000, 2_000 * 2 ** Math.min(attempts - 1, 5));
    return {
      ...share,
      state: sent ? "sent" : "pending",
      retryAt: sent ? 0 : now + delay,
      attempts,
      leaseUntil: undefined,
    };
  });
}

export function imageDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const file = new FileReader();
    file.onload = () => resolve(String(file.result));
    file.onerror = () => reject(file.error);
    file.readAsDataURL(blob);
  });
}
