import { adoptedGroups } from "../content/groups";
import { adoptedAnimalById } from "../content/adoptedAnimals";
import type { ObservationRecord } from "../notebook/types";

// 思い出マップ：観察した動物が園内マップ（模式図）にピン留めされていく。
const columns = 5;
const rows = Math.ceil(adoptedGroups.at(-1)!.number / columns);

export function ZooMap({ drawings }: { drawings: ObservationRecord[] }) {
  const observed = new Set(
    drawings.flatMap(({ groupId }) => adoptedAnimalById.get(groupId)?.id ?? []),
  );
  return (
    <section aria-label="思い出マップ">
      <h3 className="extras-heading">
        思い出マップ（{observed.size} / {adoptedGroups.length} 種）
      </h3>
      <div className="zoo-map" style={{ minHeight: rows * 64 }}>
        <div className="zoo-map-path" aria-hidden="true" />
        {adoptedGroups.map((g) => {
          const index = g.number - 1;
          const col = index % columns;
          const row = Math.floor(index / columns);
          const hit = observed.has(g.id);
          return (
            <span
              key={g.id}
              className={hit ? "zoo-pin is-hit" : "zoo-pin"}
              style={{
                left: `${((col + 0.5) / columns) * 100}%`,
                top: `${((row + 0.5) / rows) * 100}%`,
              }}
              title={g.name}
            >
              {g.number}
              <small>{g.name}</small>
            </span>
          );
        })}
      </div>
      <p className="challenge-targets">
        園内の配置を単純化した模式図です。観察した動物のピンは色が変わります。
      </p>
    </section>
  );
}
