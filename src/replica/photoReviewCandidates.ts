import { normalizeAnimalSearch } from "../content/animalNameSearch";
import type { ObservationGroup } from "../content/groups";
import { kyotoSpeciesById } from "../content/kyotoCatalog";
import type { Candidate } from "../recognition/labels";

export type PhotoCandidateChoice = {
  groupId: string;
  speciesId?: string;
  name: string;
};

/**
 * Map recognition candidates to selectable choices, applying the picker's
 * name resolution and the (already normalized) name search filter. Used both
 * by the edit picker and by the candidates shown directly in the photo
 * card's summary frame, so both lists always agree.
 */
export function matchPhotoCandidates(
  candidates: readonly Pick<Candidate, "groupId" | "speciesId">[] | undefined,
  choices: readonly ObservationGroup[],
  figmaFlow: boolean,
  search: string,
  translate: (name: string) => string = (name) => name,
): PhotoCandidateChoice[] {
  return (candidates ?? []).flatMap(({ groupId, speciesId }) => {
    const choice = choices.find(({ id }) => id === groupId);
    const name = figmaFlow
      ? choice?.name
      : (kyotoSpeciesById.get(speciesId ?? groupId)?.name ?? choice?.name);
    return choice && name && (
      normalizeAnimalSearch(name).includes(search) ||
      normalizeAnimalSearch(translate(name)).includes(search)
    )
      ? [{ groupId, speciesId, name }]
      : [];
  });
}
