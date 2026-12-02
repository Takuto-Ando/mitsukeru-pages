import { adoptedAnimalById } from "./adoptedAnimals";

export function normalizeAnimalSearch(text: string) {
  return text
    .normalize("NFKC")
    .replace(/[ァ-ヶ]/g, (character) =>
      String.fromCharCode(character.charCodeAt(0) - 0x60),
    )
    .trim();
}

export function matchesAnimalSearch(id: string, name: string, query: string) {
  const reading = adoptedAnimalById.get(id)?.reading;
  return (
    normalizeAnimalSearch(name).includes(query) ||
    (reading !== undefined && normalizeAnimalSearch(reading).includes(query))
  );
}
