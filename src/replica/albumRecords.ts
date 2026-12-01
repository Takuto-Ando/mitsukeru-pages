import { taskById } from "../content/tasks";
import { zooAnimalIdByName } from "../content/zooAnimalSummaries";
import { animalIdInAlbum } from "../content/zooAreas";
import type { ReplicaRecord } from "./ReplicaGallery";

export function albumAnimalId(entry: ReplicaRecord) {
  const task = entry.taskId ? taskById[entry.taskId] : undefined;
  const id =
    entry.groupId ??
    task?.groupId ??
    zooAnimalIdByName(entry.animalName) ??
    (entry.samplePhoto ? "giraffe" : undefined);
  return id === undefined ? undefined : animalIdInAlbum(id);
}

type AlbumTile = { animalId?: string; entry?: ReplicaRecord };

/** One stable slot per species and one extra tile per subsequent record. */
export function albumTiles(
  records: readonly ReplicaRecord[],
  animalIds: readonly string[],
  tab: "sketch" | "photo",
  includeUnidentified: boolean,
): AlbumTile[] {
  const firstByAnimal = new Map<string, ReplicaRecord>();
  const overflow: AlbumTile[] = [];
  const inArea = new Set(animalIds);
  const available = records
    .filter((entry) => !!entry[tab])
    .sort(
      (a, b) =>
        a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );

  for (const entry of available) {
    const animalId = albumAnimalId(entry);
    if (animalId === undefined) {
      if (includeUnidentified) overflow.push({ entry });
    } else if (inArea.has(animalId)) {
      if (firstByAnimal.has(animalId)) overflow.push({ animalId, entry });
      else firstByAnimal.set(animalId, entry);
    }
  }

  return [
    ...animalIds.map((animalId) => ({
      animalId,
      entry: firstByAnimal.get(animalId),
    })),
    ...overflow.reverse(),
  ];
}
