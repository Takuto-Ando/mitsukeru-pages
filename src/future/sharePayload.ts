import { drawingScene } from "../collection/drawingScene";
import type { Scene } from "../content/scenes";
import { taskById } from "../content/tasks";
import {
  albumSketchViewport,
  resultCardViewport,
  type SceneViewport,
} from "../drawing/viewport";
import { loadObservation, updateObservationImages } from "../notebook/storage";
import type { ObservationRecord } from "../notebook/types";
import type { ReplicaRecord } from "../replica/ReplicaGallery";
import {
  hasPendingLegacyPhoto,
  isSubmissionPhoto,
  loadReplicaRecord,
} from "../replica/storage";

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

async function replicaPhotoBase64(
  record: ReplicaRecord,
  includePendingLegacyPhoto: boolean,
) {
  if (record.samplePhoto) return;
  if (isSubmissionPhoto(record.photoBlob)) return blobToBase64(record.photoBlob);
  if (!includePendingLegacyPhoto || !record.photo) return;
  // f0400bd stored the already resized camera JPEG as a data URL.
  const photo = /^data:image\/(?:jpeg|png);base64,([a-z0-9+/]+={0,2})$/i.exec(record.photo);
  if (photo && await hasPendingLegacyPhoto(record.id)) return photo[1];
}

async function framedSketch(
  image: Blob | string,
  scene: Scene,
  saved?: SceneViewport,
) {
  const view = albumSketchViewport(scene, saved ?? resultCardViewport(scene));
  if (!view) return;
  // Preserve scene coordinates for drawing and motion. Apply the finished
  // card's framing only to the image that is being submitted.
  const { cropSketchPng } = await import("../notebook/images");
  return cropSketchPng(image, view, scene.frameHeight || 400);
}

export async function buildSharePayload(
  record: ObservationRecord,
  token: string,
) {
  if (!isSubmissionPhoto(record.photoBlob)) return;
  const scene = record.sceneSnapshot || drawingScene(record);
  let ownPng = record.ownPng;
  if (!ownPng) {
    const { composeObservationImages } = await import("../notebook/images");
    const composed = await composeObservationImages(scene, record.strokes);
    ownPng = composed.ownPng;
    await updateObservationImages(record.id, composed).catch(() => undefined);
  }
  const png = (await framedSketch(ownPng, scene)) ?? ownPng;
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
    pngBase64: await blobToBase64(png),
    photoBase64: await blobToBase64(record.photoBlob),
    // 線データは復元用。大きすぎる場合は画像のペアだけ送る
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
  const photoBase64 = await replicaPhotoBase64(record, includePendingLegacyPhoto);
  if (!photoBase64) return;
  const match = /^data:image\/png;base64,([a-z0-9+/=]+)$/i.exec(record.sketch);
  if (!match) throw new Error("Invalid sketch PNG");
  const task = taskById[record.taskId];
  const png = task && (await framedSketch(record.sketch, task.scene, record.sketchViewport));
  return {
    token: token || undefined,
    id,
    createdAt: record.createdAt,
    animalName: record.animalName,
    taskName: task?.part ?? record.taskId,
    groupId: record.groupId,
    pngBase64: png ? await blobToBase64(png) : match[1],
    photoBase64,
    strokes:
      JSON.stringify(record.strokes ?? []).length < 6_000_000
        ? record.strokes
        : undefined,
  };
}
