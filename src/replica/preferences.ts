import { loadFurigana, saveFurigana } from "../furigana/Furigana";
import { taskById, tasksForGroup } from "../content/tasks";
import { difficultyForTask, type Difficulty } from "../content/taskDifficulty";
import { savannaSketches, savannaTaskFor } from "../content/savannaSketches";
import type { ReplicaRecord } from "./ReplicaGallery";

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

function observationLevel(taskId: string | undefined): Difficulty | undefined {
  const task = taskId ? taskById[taskId] : undefined;
  if (!task) return;
  const level = difficultyForTask(task.id, task.scene.regions.length);
  return level === 2 || level === 3 ? level : 1;
}

type ObservationDifficulty = Pick<ReplicaRecord, "difficulty" | "taskId">;

export const nextDifficulty: Record<Difficulty, Difficulty> = {
  1: 2,
  2: 3,
  3: 1,
};

export function observationChallengeForRegistration(
  groupId: string,
  first: ObservationDifficulty & { taskId: string },
  previous?: ObservationDifficulty,
) {
  const last = previous?.difficulty ?? observationLevel(previous?.taskId);
  if (last === undefined) {
    return {
      taskId: first.taskId,
      difficulty: first.difficulty ?? observationLevel(first.taskId),
    };
  }
  const difficulty = nextDifficulty[last];
  return {
    taskId: observationTaskFor(groupId, difficulty)?.id ?? first.taskId,
    difficulty,
  };
}
