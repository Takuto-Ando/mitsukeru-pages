import { describe, expect, it } from "vitest";
import { difficultyForTask } from "../../src/content/taskDifficulty";
import {
  observationChallengeForRegistration,
  observationTaskFor,
  preferencesForAge,
  type ObservationPreferences,
} from "../../src/replica/preferences";

describe("観察設定", () => {
  const initial: ObservationPreferences = {
    furigana: true,
    deviceSaveEnabled: false,
  };

  it.each([
    [10, true, 1],
    [11, false, 2],
    [17, false, 2],
    [18, false, 3],
  ])("%i歳のふりがなと難易度を設定する", (age, furigana, difficulty) => {
    expect(preferencesForAge(initial, age)).toEqual({
      age,
      furigana,
      difficulty,
      deviceSaveEnabled: false,
    });
  });

  it("既存の観察課題から難易度を選ぶ", () => {
    expect(observationTaskFor("giraffe")?.id).toBe("giraffe");
    expect(observationTaskFor("giraffe", 1)?.id).toBe("giraffe-hoof");
    expect(observationTaskFor("giraffe", 2)?.id).toBe("giraffe");
    const hard = observationTaskFor("giraffe", 3);
    expect(hard?.id).toBe("giraffe-horns");
    expect(difficultyForTask(hard?.id, hard?.scene.regions.length ?? 0)).toBe(
      3,
    );
  });

  it("前回の登録から難易度と課題を循環させる", () => {
    const first = { taskId: "giraffe-hoof" };
    const next = (previous?: typeof first & { difficulty?: 1 | 2 | 3 }) =>
      observationChallengeForRegistration("giraffe", first, previous);
    expect(next()).toEqual({ taskId: "giraffe-hoof", difficulty: 1 });
    expect(next(first)).toEqual({ taskId: "giraffe", difficulty: 2 });
    expect(next({ taskId: "giraffe", difficulty: 2 })).toEqual({
      taskId: "giraffe-horns",
      difficulty: 3,
    });
    expect(next({ taskId: "giraffe-horns", difficulty: 3 })).toEqual(next());
  });

  it("課題が足りない動物でも保存する難易度は循環する", () => {
    const first = { taskId: "fennec-ears" };
    const hard = observationChallengeForRegistration("fennec", first, {
      taskId: "fennec-tail",
      difficulty: 2,
    });
    expect(hard).toEqual({ taskId: "fennec-tail", difficulty: 3 });
    expect(observationChallengeForRegistration("fennec", first, hard)).toEqual({
      taskId: "fennec-ears",
      difficulty: 1,
    });
  });

  it("指定済みの種を維持し、同じ難易度がなければ最も近い課題を選ぶ", () => {
    for (const difficulty of [1, 2, 3] as const) {
      expect(observationTaskFor("goat", difficulty, "sheep")?.id).toBe("goat");
    }
    expect(observationTaskFor("gibbon", 3)?.id).toBe("gibbon");
    expect(observationTaskFor("gibbon", 1)?.id).toBe("gibbon-face");
    expect(observationTaskFor("giraffe", 3, "sheep")?.id).toBe("giraffe-horns");
    for (const difficulty of [1, 2, 3] as const) {
      expect(observationTaskFor("kyoto-p-chilensis", difficulty)?.id).toBe(
        "kyoto-p-chilensis",
      );
      expect(observationTaskFor("kyoto-n-meleagris", difficulty)?.id).toBe(
        "kyoto-n-meleagris",
      );
    }
  });
});
