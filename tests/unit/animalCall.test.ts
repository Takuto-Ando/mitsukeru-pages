import { afterEach, expect, test, vi } from "vitest";
import { playAnimalCall } from "../../src/replica/animalCall";

class TestAudio extends EventTarget {
  currentTime = 1;
  play = vi.fn(async () => {});
  pause = vi.fn();
}

afterEach(() => vi.unstubAllGlobals());

test("再生が終わるたびに巻き戻し、3回で停止する", () => {
  const audio = new TestAudio();
  vi.stubGlobal(
    "Audio",
    vi.fn(function () {
      return audio;
    }),
  );
  const onError = vi.fn();

  playAnimalCall("call.mp3", onError);
  for (let i = 0; i < 4; i++) {
    audio.dispatchEvent(new Event("ended"));
  }

  expect(audio.play).toHaveBeenCalledTimes(3);
  expect(audio.currentTime).toBe(0);
  expect(audio.pause).toHaveBeenCalledOnce();
  expect(onError).not.toHaveBeenCalled();
});

test("再生を中断すると古い音声のイベントで再生やエラー表示が起きない", () => {
  const audio = new TestAudio();
  vi.stubGlobal(
    "Audio",
    vi.fn(function () {
      return audio;
    }),
  );
  const onError = vi.fn();

  const stop = playAnimalCall("call.mp3", onError);
  stop();
  audio.dispatchEvent(new Event("ended"));
  audio.dispatchEvent(new Event("error"));

  expect(audio.play).toHaveBeenCalledOnce();
  expect(audio.pause).toHaveBeenCalledOnce();
  expect(onError).not.toHaveBeenCalled();
});
