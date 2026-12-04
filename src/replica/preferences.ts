import { loadFurigana, saveFurigana } from "../furigana/Furigana";
import {
  taskById,
  tasksForGroup,
  type ObservationTask,
} from "../content/tasks";
import { difficultyForTask, type Difficulty } from "../content/taskDifficulty";
import { savannaSketches, savannaTaskFor } from "../content/savannaSketches";

export type { Difficulty } from "../content/taskDifficulty";

export type ObservationPreferences = {
  age?: number;
  furigana: boolean;
  difficulty?: Difficulty;
  deviceSaveEnabled: boolean;
};

export const maximumAge = 120;
const preferencesKey = "zooketch-observation-preferences-v1";

function isAge(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= maximumAge
  );
}

export function loadObservationPreferences(): ObservationPreferences {
  const furigana = loadFurigana();
  try {
    const stored = JSON.parse(
      localStorage.getItem(preferencesKey) ?? "{}",
    ) as Partial<ObservationPreferences> | null;
    const difficulty = stored?.difficulty;
    return {
      age: isAge(stored?.age) ? stored.age : undefined,
      furigana,
      difficulty:
        difficulty === 1 || difficulty === 2 || difficulty === 3
          ? difficulty
          : undefined,
      deviceSaveEnabled: stored?.deviceSaveEnabled !== false,
    };
  } catch {
    return { furigana, deviceSaveEnabled: true };
  }
}

export function saveObservationPreferences(
  preferences: ObservationPreferences,
) {
  const { furigana, ...stored } = preferences;
  saveFurigana(furigana);
  try {
    localStorage.setItem(preferencesKey, JSON.stringify(stored));
  } catch {
    // The selected settings still apply to the open app.
  }
}

export function preferencesForAge(
  preferences: ObservationPreferences,
  age: number,
): ObservationPreferences {
  return {
    ...preferences,
    age,
    furigana: age <= 10,
    difficulty: age <= 10 ? 1 : age < 18 ? 2 : 3,
  };
}

function availableTasks(groupId: string) {
  const savanna = !!savannaTaskFor(groupId);
  return tasksForGroup(groupId).filter((task) =>
    savanna ? !!savannaSketches[task.id] : task.id !== "sheep",
  );
}

export function observationTaskFor(
  groupId: string,
  difficulty?: Difficulty,
  identifiedTaskId?: string,
) {
  const savanna = savannaTaskFor(groupId, difficulty);
  if (savanna) return taskById[savanna];
  const choices = availableTasks(groupId);
  const identified = choices.find((task) => task.id === identifiedTaskId);
  if (identified) return identified;

  if (groupId === "giraffe") {
    if (difficulty === 1) return taskById["giraffe-hoof"];
    if (difficulty === 2) return taskById.giraffe;
  }
  if (
    groupId === "kyoto-p-chilensis" ||
    groupId === "kyoto-n-meleagris" ||
    groupId === "kyoto-g-eremita"
  )
    return taskById[groupId];

  if (!difficulty) return choices[0];
  const distance = (task: (typeof choices)[number]) =>
    Math.abs(
      difficultyForTask(task.id, task.scene.regions.length) - difficulty,
    );
  return choices.reduce<(typeof choices)[number] | undefined>(
    (best, task) => (!best || distance(task) < distance(best) ? task : best),
    undefined,
  );
}

function progressionLevel(task: ObservationTask) {
  // The product's normal giraffe challenge is the tongue. Legacy and
  // tutorial cards can still use their original difficulty badge.
  return task.id === "giraffe"
    ? 2
    : difficultyForTask(task.id, task.scene.regions.length);
}

export function observationProgression(groupId: string) {
  const choices = new Map<number, ObservationTask>();
  for (const task of availableTasks(groupId)) {
    const level = progressionLevel(task);
    if (!choices.has(level)) choices.set(level, task);
  }
  return [...choices.entries()].sort(([a], [b]) => a - b);
}

export function nextObservationTask(
  groupId: string,
  progression: ReturnType<typeof observationProgression>,
  clearedIds: ReadonlySet<string>,
) {
  let clearedLevel = 0;
  for (const id of clearedIds) {
    const task = taskById[id];
    if (task?.groupId === groupId)
      clearedLevel = Math.max(clearedLevel, progressionLevel(task));
  }
  if (!clearedLevel || progression.length < 2) return;
  return (progression.find(([level]) => level > clearedLevel) ??
    progression.at(-1))?.[1];
}
