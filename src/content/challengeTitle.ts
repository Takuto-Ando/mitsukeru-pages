import { savannaSketches } from "./savannaSketches";

export function challengeTitle(taskId: string, animal: string, part: string) {
  const sketch = savannaSketches[taskId];
  if (sketch) return `${sketch.animal}の${sketch.part}`;
  if (taskId === "kyoto-n-meleagris") return part;
  return taskId === "giraffe" ? "キリンの舌" : `${animal}の${part}`;
}
