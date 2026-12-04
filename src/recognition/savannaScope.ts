import { zooAreas } from "../content/zooAreas";

export const savannaRecognitionGroupIds = new Set(
  zooAreas.find(({ id }) => id === "savanna")?.animalIds,
);

export function isSavannaRecognitionGroup(groupId?: string) {
  return !!groupId && savannaRecognitionGroupIds.has(groupId);
}

export function savannaRecognitionDeadline() {
  return new Date(2026, 11, 6).getTime();
}

export function savannaRecognitionActive(now = Date.now()) {
  return now < savannaRecognitionDeadline();
}
