export function challengeTitle(taskId: string, animal: string, part: string) {
  if (taskId === "kyoto-n-meleagris") return part;
  return taskId === "giraffe" ? "キリンの舌" : `${animal}の${part}`;
}
