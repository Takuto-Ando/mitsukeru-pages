import { adoptedAnimalById, adoptedAnimals } from "../content/adoptedAnimals";
import { taskById } from "../content/tasks";
import type { ReplicaRecord } from "./ReplicaGallery";

// In-app collection areas, based on Kyoto City Zoo's exhibit groupings.
const areas = [
  {
    name: "アフリカの草原",
    groupIds: [
      "meerkat",
      "giraffe",
      "kyoto-h-cristata",
      "kyoto-g-eremita",
      "kyoto-n-meleagris",
      "kyoto-p-chilensis",
      "fennec",
      "hippo",
    ],
  },
  { name: "ゾウの森", groupIds: ["elephant", "tapir", "hyrax"] },
  {
    name: "サルワールド",
    groupIds: ["mandrill", "gibbon", "lemur", "gorilla", "capuchin", "macaque"],
  },
  { name: "京都の森", groupIds: ["badger", "bear", "deer"] },
  { name: "おとぎの国", groupIds: ["donkey", "goat", "kyoto-a-fulgens"] },
  {
    name: "熱帯動物館",
    groupIds: [
      "kyoto-g-senegalensis",
      "kyoto-c-didactylus",
      "kyoto-p-giganteus",
    ],
  },
  {
    name: "ネコのこみち",
    groupIds: ["kyoto-l-lynx", "kyoto-p-bengalensis", "kyoto-serval"],
  },
  { name: "ヤブイヌ舎", groupIds: ["bush-dog"] },
];

export type AreaCompletion = { areaName: string; allAreas: boolean };

export function sketchedAnimal(record: ReplicaRecord): string | undefined {
  if (!record.sketch) return;
  const groupId =
    record.groupId ?? (record.taskId && taskById[record.taskId]?.groupId);
  return groupId ? adoptedAnimalById.get(groupId)?.id : undefined;
}

// Called only when the newly saved animal had no sketch before this write.
export function completionForNewAnimal(
  groupId: string,
  otherAnimals: ReadonlySet<string>,
): AreaCompletion | undefined {
  const area = areas.find(({ groupIds }) => groupIds.includes(groupId));
  const complete = (id: string) => id === groupId || otherAnimals.has(id);
  if (!area?.groupIds.every(complete)) return;
  return {
    areaName: area.name,
    allAreas: adoptedAnimals.every(({ id }) => complete(id)),
  };
}
