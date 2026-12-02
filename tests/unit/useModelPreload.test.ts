import { afterEach, expect, test, vi } from "vitest";
import { useEffect } from "react";
import { prepareLiveDetector } from "../../src/recognition/liveDetector";
import { downloadLiveModel } from "../../src/recognition/liveModel";
import {
  canAutoDownloadPhotoModel,
  downloadPhotoModel,
  photoModelCached,
} from "../../src/recognition/photoModel";
import { speciesRecognizer } from "../../src/recognition/species";
import { useModelPreload } from "../../src/recognition/useModelPreload";

vi.mock("react", () => ({ useEffect: vi.fn() }));
vi.mock("../../src/recognition/liveDetector");
vi.mock("../../src/recognition/liveModel");
vi.mock("../../src/recognition/photoModel");
vi.mock("../../src/recognition/species");

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function startPreload(online = true) {
  vi.useFakeTimers();
  vi.stubGlobal(
    "window",
    Object.assign(new EventTarget(), { setTimeout, clearTimeout }),
  );
  vi.stubGlobal(
    "document",
    Object.assign(new EventTarget(), { hidden: false }),
  );
  vi.stubGlobal("navigator", { onLine: online });
  useModelPreload({ warmPhoto: true, warmLive: true });
  const [runEffect] = vi.mocked(useEffect).mock.calls[0];
  return runEffect();
}

test.each([true, false])(
  "保存済みのBioCLIPをYOLOXの準備や接続状況によらず読み込む（オンライン %s）",
  async (online) => {
    vi.mocked(photoModelCached).mockResolvedValue(true);
    vi.mocked(downloadLiveModel).mockImplementation(
      () => new Promise(() => {}),
    );
    vi.mocked(prepareLiveDetector).mockImplementation(
      () => new Promise(() => {}),
    );
    vi.mocked(speciesRecognizer.prepare).mockResolvedValue({ status: "ready" });
    const cleanup = startPreload(online);

    await vi.advanceTimersByTimeAsync(350);

    expect(speciesRecognizer.prepare).toHaveBeenCalledOnce();
    expect(downloadPhotoModel).not.toHaveBeenCalled();
    cleanup?.();
  },
);

test("未保存のBioCLIPのダウンロードは引き続きYOLOXの準備を待つ", async () => {
  vi.mocked(photoModelCached).mockResolvedValue(false);
  vi.mocked(canAutoDownloadPhotoModel).mockReturnValue(true);
  vi.mocked(downloadLiveModel).mockResolvedValue(undefined);
  let detectorReady!: (worker: Worker) => void;
  vi.mocked(prepareLiveDetector).mockReturnValue(
    new Promise((resolve) => {
      detectorReady = resolve;
    }),
  );
  vi.mocked(downloadPhotoModel).mockResolvedValue(undefined);
  vi.mocked(speciesRecognizer.prepare).mockResolvedValue({ status: "ready" });
  const cleanup = startPreload();

  await vi.advanceTimersByTimeAsync(350);
  expect(downloadPhotoModel).not.toHaveBeenCalled();
  detectorReady({} as Worker);
  await vi.advanceTimersByTimeAsync(0);
  expect(downloadPhotoModel).toHaveBeenCalledOnce();
  expect(speciesRecognizer.prepare).toHaveBeenCalledOnce();
  cleanup?.();
});
