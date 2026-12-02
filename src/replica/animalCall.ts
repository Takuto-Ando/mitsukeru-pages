const callCount = 3;

export function playAnimalCall(source: string, onError: () => void) {
  const audio = new Audio(source);
  let remaining = callCount;
  let active = true;

  function stop() {
    if (!active) return;
    active = false;
    audio.removeEventListener("ended", repeat);
    audio.removeEventListener("error", unavailable);
    audio.pause();
  }

  function unavailable() {
    if (!active) return;
    stop();
    onError();
  }

  function repeat() {
    remaining--;
    if (!remaining) {
      stop();
      return;
    }

    audio.currentTime = 0;
    void audio.play().catch(unavailable);
  }

  audio.addEventListener("ended", repeat);
  audio.addEventListener("error", unavailable);
  void audio.play().catch(unavailable);

  return stop;
}
