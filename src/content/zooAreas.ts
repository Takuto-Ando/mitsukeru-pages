import { adoptedAnimalById } from "./adoptedAnimals";

export type ZooArea = {
  id: string;
  number: string;
  name: string;
  animalIds: readonly string[];
};

export const zooAreas: readonly ZooArea[] = [
  {
    id: "savanna",
    number: "01",
    name: "アフリカの草原",
    animalIds: [
      "giraffe",
      "hippo",
      "meerkat",
      "kyoto-p-chilensis",
      "fennec",
      "kyoto-h-cristata",
      "kyoto-g-eremita",
      "kyoto-n-meleagris",
    ],
  },
  {
    id: "cats",
    number: "02",
    name: "ネコのこみち",
    animalIds: ["kyoto-serval", "kyoto-l-lynx", "kyoto-p-bengalensis"],
  },
  {
    id: "kyoto-forest",
    number: "03",
    name: "京都の森",
    animalIds: ["bear", "deer", "badger"],
  },
  {
    id: "elephant-forest",
    number: "04",
    name: "ゾウの森",
    animalIds: ["elephant", "tapir", "hyrax"],
  },
  {
    id: "tropical-house",
    number: "05",
    name: "熱帯動物館",
    animalIds: [
      "kyoto-c-didactylus",
      "kyoto-p-giganteus",
      "kyoto-g-senegalensis",
    ],
  },
  {
    id: "monkey-world",
    number: "06",
    name: "サルワールド",
    animalIds: [
      "gorilla",
      "mandrill",
      "lemur",
      "gibbon",
      "capuchin",
      "macaque",
    ],
  },
  {
    id: "storybook",
    number: "07",
    name: "おとぎの国",
    animalIds: ["kyoto-a-fulgens", "bush-dog", "donkey", "goat"],
  },
];

export const allAreaAnimalIds = zooAreas.flatMap(({ animalIds }) => animalIds);

// The source "マイアルバム_すべて" (733:3472) currently has twelve
// complete rows of artwork. The remaining six slots still use their IDs.
const silhouetteIds = new Set(allAreaAnimalIds.slice(0, 24));

const areaByAnimalId = new Map(
  zooAreas.flatMap((area) => area.animalIds.map((id) => [id, area] as const)),
);

export function animalIdInAlbum(groupId?: string | null) {
  return groupId ? adoptedAnimalById.get(groupId)?.id : undefined;
}

export function areaForAnimal(groupId?: string | null) {
  const id = animalIdInAlbum(groupId);
  return id ? areaByAnimalId.get(id) : undefined;
}

export function albumSilhouetteForAnimal(groupId?: string | null) {
  const id = animalIdInAlbum(groupId);
  return id && silhouetteIds.has(id)
    ? `illustrations/album/${id}.svg`
    : undefined;
}

export function distinctAnimals(
  groupIds: Iterable<string | null | undefined>,
  area?: ZooArea,
): ReadonlySet<string> {
  const found = new Set<string>();
  for (const groupId of groupIds) {
    const id = animalIdInAlbum(groupId);
    if (id && (!area || areaByAnimalId.get(id)?.id === area.id)) found.add(id);
  }
  return found;
}
