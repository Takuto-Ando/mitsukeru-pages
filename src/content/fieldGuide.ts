import { adoptedAnimalById, adoptedAnimals } from "./adoptedAnimals";
import { artwork } from "./artwork";
import { taskById, tasksForGroup } from "./tasks";
import { zooAnimalIdByName } from "./zooAnimalSummaries";

// The guide covers the adopted roster, grouped using the zoo's facility guide.
const fieldGuideAreas = [
  {
    name: "アフリカの草原",
    ids: [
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
  { name: "ゾウの森", ids: ["elephant", "tapir", "hyrax"] },
  {
    name: "サルワールド",
    ids: ["mandrill", "gibbon", "lemur", "gorilla", "capuchin", "macaque"],
  },
  { name: "京都の森", ids: ["badger", "bear", "deer"] },
  { name: "おとぎの国", ids: ["donkey", "goat", "kyoto-a-fulgens"] },
  {
    name: "ひかり・みず・みどりの熱帯動物館",
    ids: ["kyoto-g-senegalensis", "kyoto-c-didactylus", "kyoto-p-giganteus"],
  },
  {
    name: "ネコのこみち",
    ids: ["kyoto-l-lynx", "kyoto-p-bengalensis", "kyoto-serval"],
  },
  { name: "その他", ids: ["bush-dog"] },
].map(({ name, ids }) => ({
  name,
  animals: ids.map((id) => {
    const animal = adoptedAnimalById.get(id)!;
    const task = tasksForGroup(id)[0];
    return {
      ...animal,
      illustration: artwork[id]?.reference ?? artwork[task?.id]?.reference,
    };
  }),
}));

type SavedSketch = {
  sketch?: string;
  groupId?: string;
  taskId?: string;
  animalName?: string;
};

export function fieldGuideProgress(records: readonly SavedSketch[]) {
  const collected = new Set<string>();
  for (const record of records) {
    if (!record.sketch) continue;
    const id =
      record.groupId ??
      (record.taskId && taskById[record.taskId]?.groupId) ??
      zooAnimalIdByName(record.animalName);
    const animal = id ? adoptedAnimalById.get(id) : undefined;
    if (animal) collected.add(animal.id);
  }
  return {
    collected,
    total: adoptedAnimals.length,
    areas: fieldGuideAreas.map((area) => ({
      ...area,
      count: area.animals.filter(({ id }) => collected.has(id)).length,
    })),
  };
}
