import { useEffect, useId, useRef, useState } from "react";
import { assetPath } from "../content/artwork";
import { fieldGuideProgress } from "../content/fieldGuide";
import { playAnimalCall } from "./animalCall";
import type { ReplicaRecord } from "./ReplicaGallery";
import "./field-guide.css";

// TODO: Add cleared, short animal recordings as src/assets/animal-calls/<id>.mp3.
const calls = import.meta.glob<string>("../assets/animal-calls/*.mp3", {
  eager: true,
  import: "default",
  query: "?url",
});

function Progress({
  name,
  count,
  total,
}: {
  name: string;
  count: number;
  total: number;
}) {
  return (
    <div className="field-guide-progress">
      <progress aria-label={name + "の進捗"} value={count} max={total} />
      <span>
        {count} / {total}
      </span>
      {/* TODO: Replace this placeholder with the approved title for each area and the full guide. */}
      {count === total && <p>称号：［文言未定］</p>}
    </div>
  );
}

export function FieldGuide({ records }: { records: ReplicaRecord[] }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const stopCall = useRef<() => void>(undefined);
  const [open, setOpen] = useState(false);
  const [soundStatus, setSoundStatus] = useState("");
  const { collected, total, areas } = fieldGuideProgress(records);

  useEffect(() => {
    function onVisibilityChange() {
      if (document.hidden) stopCall.current?.();
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopCall.current?.();
    };
  }, []);

  function playCall(animalId: string, name: string) {
    stopCall.current?.();
    const source = calls[`../assets/animal-calls/${animalId}.mp3`];
    if (!source) {
      setSoundStatus(`${name}の鳴き声は準備中です。`);
      return;
    }

    setSoundStatus("");
    stopCall.current = playAnimalCall(source, () => {
      setSoundStatus("鳴き声を再生できませんでした。");
    });
  }

  return (
    <>
      <button
        type="button"
        className="field-guide-open"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        図鑑を見る
      </button>
      <dialog
        className="field-guide"
        ref={dialog}
        aria-labelledby={id}
        onClose={() => {
          stopCall.current?.();
          setSoundStatus("");
          setOpen(false);
        }}
      >
        <header>
          <h2 id={id}>どうぶつ図鑑</h2>
          <form method="dialog">
            <button type="submit">閉じる</button>
          </form>
        </header>
        {open && (
          <div className="field-guide-content">
            <h3>全体</h3>
            <Progress name="全体" count={collected.size} total={total} />
            <p className="field-guide-sound-status" role="status">
              {soundStatus}
            </p>
            <svg
              className="field-guide-filter"
              aria-hidden="true"
              width="0"
              height="0"
            >
              <filter id={`${id}-silhouette`} colorInterpolationFilters="sRGB">
                <feColorMatrix
                  type="matrix"
                  values="0 0 0 0 .24  0 0 0 0 .19  0 0 0 0 .17  -5.3 -17.9 -1.8 24 0"
                />
              </filter>
            </svg>
            {areas.map((area) => (
              <section key={area.name}>
                <h3>{area.name}</h3>
                <Progress
                  name={area.name}
                  count={area.count}
                  total={area.animals.length}
                />
                <ul>
                  {area.animals.map((animal) => {
                    const found = collected.has(animal.id);
                    const picture = animal.illustration && (
                      <img
                        alt=""
                        src={assetPath(animal.illustration)}
                        loading="lazy"
                        style={
                          found
                            ? undefined
                            : { filter: `url("#${id}-silhouette")` }
                        }
                      />
                    );
                    return (
                      <li key={animal.id}>
                        {found ? (
                          <div className="field-guide-animal">
                            {picture}
                            <span>{animal.name}</span>
                            <span className="sr-only">取得済み</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="field-guide-animal"
                            aria-label={animal.name + "の鳴き声を聞く"}
                            onClick={() => playCall(animal.id, animal.name)}
                          >
                            {picture}
                            <span>{animal.name}</span>
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </dialog>
    </>
  );
}
