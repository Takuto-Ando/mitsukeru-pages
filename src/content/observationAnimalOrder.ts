import { adoptedAnimalNumber, compareAnimalNumbers } from "./adoptedAnimals";
import { taskById } from "./tasks";
import { zooAnimalIdByName } from "./zooAnimalSummaries";

type ObservationAnimal = {
  groupId?: string;
  taskId?: string;
  animalName?: string;
  samplePhoto?: boolean;
};

export function observationAnimalId(entry: ObservationAnimal) {
  return (
    entry.groupId ??
    (entry.taskId ? taskById[entry.taskId]?.groupId : undefined) ??
    zooAnimalIdByName(entry.animalName) ??
    (entry.samplePhoto ? "giraffe" : undefined)
  );
}

export function compareObservationAnimals(
  a: ObservationAnimal & { createdAt: string },
  b: ObservationAnimal & { createdAt: string },
) {
  return (
    compareAnimalNumbers(
      adoptedAnimalNumber(observationAnimalId(a)),
      adoptedAnimalNumber(observationAnimalId(b)),
    ) || b.createdAt.localeCompare(a.createdAt)
  );
}
