import { expect, test } from "vitest";
import { normalizeAnimalSearch } from "../../src/content/animalNameSearch";
import { adoptedGroups } from "../../src/content/groups";
import { kyotoSpeciesById } from "../../src/content/kyotoCatalog";
import { matchPhotoCandidates } from "../../src/replica/photoReviewCandidates";

test("no candidates yet maps to an empty list", () => {
  expect(matchPhotoCandidates(undefined, adoptedGroups, true, "")).toEqual([]);
  expect(matchPhotoCandidates([], adoptedGroups, true, "")).toEqual([]);
});

test("figma flow resolves candidate names from the choices", () => {
  expect(
    matchPhotoCandidates(
      [{ groupId: "giraffe" }, { groupId: "kyoto-g-eremita" }],
      adoptedGroups,
      true,
      "",
    ),
  ).toEqual([
    { groupId: "giraffe", speciesId: undefined, name: "キリン" },
    { groupId: "kyoto-g-eremita", speciesId: undefined, name: "ホオアカトキ" },
  ]);
});

test("candidates outside the choices are dropped", () => {
  expect(
    matchPhotoCandidates(
      [{ groupId: "not-a-choice" }],
      adoptedGroups,
      true,
      "",
    ),
  ).toEqual([]);
});

test("the picker search filter also applies to the mapped candidates", () => {
  const candidates = [{ groupId: "giraffe" }, { groupId: "kyoto-g-eremita" }];
  expect(
    matchPhotoCandidates(
      candidates,
      adoptedGroups,
      true,
      normalizeAnimalSearch("きりん"),
    ).map(({ groupId }) => groupId),
  ).toEqual(["giraffe"]);
  expect(
    matchPhotoCandidates(
      candidates,
      adoptedGroups,
      true,
      normalizeAnimalSearch("ぞう"),
    ),
  ).toEqual([]);
});

test("a reference-only suggestion maps to its single choice", () => {
  expect(
    matchPhotoCandidates(
      [{ groupId: "kyoto-g-eremita" }],
      adoptedGroups,
      true,
      "",
    ),
  ).toEqual([
    { groupId: "kyoto-g-eremita", speciesId: undefined, name: "ホオアカトキ" },
  ]);
});

test("outside the figma flow the catalog species name wins", () => {
  const catalogName = kyotoSpeciesById.get("kyoto-g-eremita")?.name;
  expect(catalogName).toBeTruthy();
  expect(
    matchPhotoCandidates(
      [{ groupId: "kyoto-g-eremita", speciesId: "kyoto-g-eremita" }],
      adoptedGroups,
      false,
      "",
    ),
  ).toEqual([
    {
      groupId: "kyoto-g-eremita",
      speciesId: "kyoto-g-eremita",
      name: catalogName,
    },
  ]);
});
