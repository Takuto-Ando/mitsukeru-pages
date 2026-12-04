import { savannaSketches } from "./savannaSketches";

export type Difficulty = 1 | 2 | 3;

// A single drawing region can contain multiple distinct features that must
// be observed separately. Keep these catalog levels consistent with the badges.
const taskLevels: Partial<Record<string, Difficulty>> = {
  "giraffe-hoof": 1,
  "giraffe-lashes": 2,
  "giraffe-horns": 3,
  "zebra-lashes": 2,
  "lemur-tail": 3,
  "kyoto-p-chilensis": 2,
  "kyoto-g-eremita": 2,
};

export function difficultyForTask(
  taskId: string | undefined,
  regionCount: number,
) {
  return (taskId ? savannaSketches[taskId]?.difficulty ?? taskLevels[taskId] : undefined) ??
    Math.min(3, regionCount);
}
