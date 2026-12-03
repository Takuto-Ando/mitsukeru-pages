import { drawingScene } from "../collection/drawingScene";
import { taskById } from "../content/tasks";
import { albumSketchViewport, resultCardViewport } from "../drawing/viewport";
import { loadObservation, updateObservationImages } from "../notebook/storage";
import type { ObservationRecord } from "../notebook/types";
import type { ReplicaRecord } from "../replica/ReplicaGallery";
import { hasPendingLegacyPhoto, loadReplicaRecord } from "../replica/storage";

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

async function replicaPhotoAttachment(
  record: ReplicaRecord,
  includePendingLegacyPhoto: boolean,
) {
  if (record.samplePhoto) return {};
  if (record.photoBlob) return photoAttachment(record.photoBlob);
  if (!includePendingLegacyPhoto || !record.photo) return {};
  // f0400bd stored the already resized camera JPEG as a data URL.
  const photo = /^data:image\/(?:jpeg|png);base64,([a-z0-9+/]+={0,2})$/i.exec(record.photo);
  return photo && await hasPendingLegacyPhoto(record.id)
    ? { photoBase64: photo[1] }
    : {};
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

export async function prepareReplicaShare(
  id: string,
  token: string,
  includePendingLegacyPhoto = false,
) {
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
  const task = taskById[record.taskId];
  const crop = task && (
    albumSketchViewport(task.scene, record.sketchViewport) ??
    // Earlier observations did not always record the finished viewport.
    (task.id === "giraffe-horns" ? resultCardViewport(task.scene) : undefined)
  );
  let pngBase64 = match[1];
  if (crop) {
    // Gallery storage preserves scene coordinates. Drive receives the same
    // finished framing as a sketch saved from the album.
    const { cropSketchPng } = await import("../notebook/images");
    pngBase64 = await blobToBase64(
      await cropSketchPng(record.sketch, crop, task.scene.frameHeight || 400),
    );
  }
  return {
    token: token || undefined,
    id,
    createdAt: record.createdAt,
    animalName: record.animalName,
    taskName: task?.part ?? record.taskId,
    groupId: record.groupId,
    pngBase64,
    ...(await replicaPhotoAttachment(record, includePendingLegacyPhoto)),
    strokes:
      JSON.stringify(record.strokes ?? []).length < 6_000_000
        ? record.strokes
        : undefined,
  };
}
