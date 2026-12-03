import { database, getAll, requestValue, transactionDone } from "./database";
import { readCollection } from "../collection/storage";
import { drawingScene } from "../collection/drawingScene";
import { taskById } from "../content/tasks";
import { groups } from "../content/groups";
import type { DrawingRecord } from "../collection/storage";
import type { ObservationRecord } from "./types";

const imageTypes = {
  ownPng: "image/png",
  answerPng: "image/png",
  comparisonPng: "image/png",
  photoBlob: "image/jpeg",
} as const;
const imageKeys = Object.keys(imageTypes) as (keyof typeof imageTypes)[];

async function toStorable<T extends Partial<ObservationRecord>>(record: T) {
  const copy: Record<string, unknown> = { ...record };
  for (const key of imageKeys) {
    const val = record[key];
    if (val instanceof Blob) {
      copy[key] = new Uint8Array(await val.arrayBuffer());
    }
  }
  return copy;
}

function fromStorable(raw: ObservationRecord): ObservationRecord {
  const copy = { ...raw };
  for (const key of imageKeys) {
    const val = copy[key] as unknown;
    if (val instanceof Uint8Array || val instanceof ArrayBuffer) {
      copy[key] = new Blob([val as BlobPart], { type: imageTypes[key] });
    }
  }
  return copy;
}

export function observationMetadata(record: DrawingRecord): ObservationRecord {
  const task = taskById[record.taskId || record.groupId];
  return {
    ...record,
    taskId: task.id,
    animalName: groups.find((g) => g.id === record.groupId)!.name,
    taskName: task.part,
    explanation: structuredClone(task.explanation),
    question: task.next,
    sceneSnapshot: structuredClone(drawingScene(record)),
  };
}

// One atomic migration, tracked in IndexedDB. The original localStorage is a backup;
// deleting a migrated note never resurrects it on the next reload.
export async function prepareNotebook(): Promise<void> {
  const db = await database();
  const check = db.transaction("settings", "readonly");
  const checkDone = transactionDone(check);
  const migrated = await requestValue(
    check.objectStore("settings").get("legacy-migrated"),
  );
  await checkDone;
  if (!migrated) {
    let old: DrawingRecord[] = [];
    // Do not overwrite corrupt/unsupported source data. Let the user retry after repair.
    old = readCollection(localStorage).drawings;
    const tx = db.transaction(["observations", "settings"], "readwrite"),
      done = transactionDone(tx);
    const marker = tx.objectStore("settings").get("legacy-migrated");
    marker.onsuccess = () => {
      if (marker.result) return;
      for (const record of old) {
        const req = tx.objectStore("observations").get(record.id);
        req.onsuccess = () => {
          if (!req.result)
            tx.objectStore("observations").put({
              ...observationMetadata(record),
              migrated: true,
            });
        };
      }
      tx.objectStore("settings").put({
        id: "legacy-migrated",
        at: new Date().toISOString(),
      });
    };
    await done;
  }
}

// Keep the original API for callers that explicitly need the complete notebook.
export async function initializeNotebook(): Promise<ObservationRecord[]> {
  await prepareNotebook();
  return loadObservations();
}

export async function countObservations(): Promise<number> {
  const db = await database(),
    tx = db.transaction("observations", "readonly");
  const done = transactionDone(tx);
  const [count] = await Promise.all([
    requestValue(tx.objectStore("observations").count()),
    done,
  ]);
  return count;
}

export async function loadObservations() {
  return (await getAll<ObservationRecord>("observations"))
    .map(fromStorable)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function loadObservation(
  id: string,
): Promise<ObservationRecord | undefined> {
  const db = await database();
  const tx = db.transaction("observations", "readonly");
  const done = transactionDone(tx);
  const [record] = await Promise.all([
    requestValue<ObservationRecord | undefined>(
      tx.objectStore("observations").get(id),
    ),
    done,
  ]);
  return record && fromStorable(record);
}

export async function addObservation(record: ObservationRecord) {
  const storable = await toStorable(record);
  const db = await database(),
    tx = db.transaction("observations", "readwrite"),
    done = transactionDone(tx);
  tx.objectStore("observations").add(storable);
  await done;
}

export async function deleteObservation(id: string) {
  const db = await database(),
    tx = db.transaction("observations", "readwrite"),
    done = transactionDone(tx);
  tx.objectStore("observations").delete(id);
  await done;
}

export async function updateObservationImages(
  id: string,
  images: Pick<ObservationRecord, "ownPng" | "answerPng" | "comparisonPng">,
) {
  const storable = await toStorable(images);
  const db = await database(),
    tx = db.transaction("observations", "readwrite"),
    done = transactionDone(tx);
  const request = tx.objectStore("observations").get(id);
  request.onsuccess = () => {
    if (request.result)
      tx.objectStore("observations").put({ ...request.result, ...storable });
  };
  await done;
}

// Add only absent IDs. Concurrent tabs and re-imports never overwrite existing notes.
export async function restoreObservations(records: ObservationRecord[]) {
  const converted = await Promise.all(records.map(toStorable));
  const db = await database(),
    tx = db.transaction("observations", "readwrite"),
    done = transactionDone(tx);
  let added = 0,
    skipped = 0;
  for (const record of converted) {
    const store = tx.objectStore("observations"),
      request = store.get(record.id as IDBValidKey);
    request.onsuccess = () => {
      try {
        if (request.result) skipped++;
        else {
          store.add(record);
          added++;
        }
      } catch {
        tx.abort();
      }
    };
  }
  await done;
  return { added, skipped };
}

// Attach or replace the child's spoken note (audio Blob) on one record.
export async function updateObservationVoice(id: string, voice: Blob) {
  const db = await database();
  const tx = db.transaction("observations", "readwrite");
  const done = transactionDone(tx);
  const request = tx.objectStore("observations").get(id);
  request.onsuccess = () => {
    if (!request.result) {
      tx.abort();
      return;
    }
    tx.objectStore("observations").put({ ...request.result, voiceNote: voice });
  };
  await done;
}

// Update only reflection fields; preserve images, strokes and existing IDs atomically.
export async function updateObservationReflection(
  id: string,
  reflection: { discovery: string; revisited: boolean },
) {
  const db = await database();
  const tx = db.transaction("observations", "readwrite");
  const done = transactionDone(tx);
  const request = tx.objectStore("observations").get(id);
  request.onsuccess = () => {
    if (!request.result) {
      tx.abort();
      return;
    }
    tx.objectStore("observations").put({
      ...request.result,
      discovery: reflection.discovery.trim().slice(0, 200),
      revisited: reflection.revisited,
    });
  };
  await done;
}
