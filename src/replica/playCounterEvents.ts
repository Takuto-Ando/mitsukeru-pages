export const playCounterEvents = [
  "start",
  "photo",
  "identified",
  "sketch",
  "complete",
  "submitted",
  "survey",
  "recog_fail",
] as const;

export type PlayCounterEvent = (typeof playCounterEvents)[number];
