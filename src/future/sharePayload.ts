import { drawingScene } from "../collection/drawingScene";
import { taskById } from "../content/tasks";
import { loadObservation, updateObservationImages } from "../notebook/storage";
import type { ObservationRecord } from "../notebook/types";
import {
  loadReplicaRecord,
  shareableReplicaPhoto,
  type ReplicaShare,
} from "../replica/storage";

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

async function photoAttachment(blob: Blob | undefined) {
  if (!blob?.size || !["image/jpeg", "image/png"].includes(blob.type)) return {};
  return { photoBase64: await blobToBase64(blob) };
}

export async function buildSharePayload(
  record: ObservationRecord,
  token: string,
) {
  let ownPng = record.ownPng;
  if (!ownPng) {
    const { composeObservationImages } = await import("../notebook/images");
    const scene = record.sceneSnapshot || drawingScene(record);
    const composed = await composeObservationImages(scene, record.strokes);
    ownPng = composed.ownPng;
    await updateObservationImages(record.id, composed).catch(() => undefined);
  }
  const strokesJson = JSON.stringify(record.strokes);
  return {
    token: token || undefined,
    id: record.id,
    createdAt: record.createdAt,
    animalName: record.animalName,
    taskName: record.taskName,
    groupId: record.groupId,
    profileId: record.profileId ?? "",
    discovery: record.discovery ?? "",
    pngBase64: await blobToBase64(ownPng),
    ...(await photoAttachment(record.photoBlob)),
    // 線データは復元用。大きすぎる場合は絵だけ送る
    strokes: strokesJson.length < 6_000_000 ? record.strokes : undefined,
  };
}

export async function prepareShare(id: string, token: string, includeNotebook: boolean) {
  if (includeNotebook) {
    const observation = await loadObservation(id).catch(() => undefined);
    if (observation) return buildSharePayload(observation, token);
  }
  return prepareReplicaShare(id, token);
}

export async function prepareReplicaShare(id: string, token: string) {
  const record = await loadReplicaRecord(id);
  if (
    !record?.sketch ||
    !record.taskId ||
    !record.groupId ||
    !record.animalName
  )
    return;
  const match = /^data:image\/png;base64,([a-z0-9+/=]+)$/i.exec(record.sketch);
  if (!match) throw new Error("Invalid sketch PNG");
  return {
    token: token || undefined,
    id,
    createdAt: record.createdAt,
    animalName: record.animalName,
    taskName: taskById[record.taskId]?.part ?? record.taskId,
    groupId: record.groupId,
    pngBase64: match[1],
    ...(await photoAttachment(record.samplePhoto ? undefined : record.photoBlob)),
    strokes:
      JSON.stringify(record.strokes ?? []).length < 6_000_000
        ? record.strokes
        : undefined,
  };
}

export async function prepareReplicaPhotoShare(photo: ReplicaShare["photo"]) {
  if (!photo) return;
  const record = await loadReplicaRecord(photo.recordId);
  const source = shareableReplicaPhoto(record);
  if (!source || !record?.animalName || !record.groupId) return;
  const { encodePhotoSubmission } = await import("../notebook/images");
  return {
    id: photo.submissionId,
    kind: "photo" as const,
    createdAt: record.createdAt,
    animalName: record.animalName,
    groupId: record.groupId,
    taskName: "撮影写真",
    pngBase64: await blobToBase64(await encodePhotoSubmission(source)),
  };
}
