import { taskById } from "../content/tasks";
import { zooAnimalIdByName } from "../content/zooAnimalSummaries";
import { albumSilhouetteForAnimal, animalIdInAlbum } from "../content/zooAreas";
import type { ReplicaRecord } from "./ReplicaGallery";

export function albumAnimalId(
  entry: Pick<ReplicaRecord, "groupId" | "taskId" | "animalName" | "samplePhoto">,
) {
  const task = entry.taskId ? taskById[entry.taskId] : undefined;
  const id =
    entry.groupId ??
    task?.groupId ??
    zooAnimalIdByName(entry.animalName) ??
    (entry.samplePhoto ? "giraffe" : undefined);
  return id === undefined ? undefined : animalIdInAlbum(id);
}

type AlbumTile = { animalId?: string; entry?: ReplicaRecord };

export function hasAlbumMedia(entry: ReplicaRecord, tab: "sketch" | "photo") {
  return !!(entry[tab] || (tab === "photo" && entry.photoBlob));
}

/** Keep each pair on one row and leave at most one unpaired last tile. */
export function albumTiles(
  records: readonly ReplicaRecord[],
  animalIds: readonly string[],
  tab: "sketch" | "photo",
  includeUnidentified: boolean,
): AlbumTile[] {
  const byAnimal = new Map(animalIds.map((id) => [id, [] as ReplicaRecord[]]));
  const unidentified: ReplicaRecord[] = [];
  const available = records
    .filter((entry) => entry.sketch && hasAlbumMedia(entry, tab))
    .sort(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
    );

  for (const entry of available) {
    const animalId = albumAnimalId(entry);
    if (animalId) byAnimal.get(animalId)?.push(entry);
    else if (includeUnidentified) unidentified.push(entry);
  }

  const tiles: AlbumTile[] = [];
  let single: AlbumTile | undefined;
  const addSingle = (tile: AlbumTile) => {
    if (single) {
      tiles.push(single, tile);
      single = undefined;
    } else {
      single = tile;
    }
  };

  for (const [animalId, entries] of byAnimal) {
    if (!entries.length && albumSilhouetteForAnimal(animalId))
      addSingle({ animalId });
    const pairsEnd = entries.length - (entries.length % 2);
    for (let i = 0; i < pairsEnd; i += 1)
      tiles.push({ animalId, entry: entries[i] });
    if (entries.length > pairsEnd)
      addSingle({ animalId, entry: entries[pairsEnd] });
  }

  for (const entry of unidentified) addSingle({ entry });
  if (single) tiles.push(single);
  return tiles;
}

/** Records from older versions can still have the combined display name. */
export function albumRecordName(entry: ReplicaRecord) {
  return entry.animalName === "ヤギ・ヒツジ" || entry.animalName === "ヒツジ"
    ? "ヤギ"
    : entry.animalName;
}
