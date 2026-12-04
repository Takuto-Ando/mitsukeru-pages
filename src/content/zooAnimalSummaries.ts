import summaries from "./zoo-animal-summaries.json";
import { kyotoCatalog, kyotoSpeciesById, zooSource } from "./kyotoCatalog";
import { adoptedAnimalById, adoptedAnimals } from "./adoptedAnimals";
import { materialTasks } from "./materialTasks";
import { taskById } from "./tasks";
import { savannaSketches } from "./savannaSketches";

const linesBySpecies: Record<string, readonly string[]> = summaries;
const zebraSource =
  "https://zoo.city.kyoto.lg.jp/zoo/enjoy/blog/crew-blog/20250516-80561.html";
const giraffeTongue = {
  text: "長い舌は枝から葉だけを食べるのに役立ちます。\n紫色は日差しから舌を守るための色です。",
  source: "https://zoo.city.kyoto.lg.jp/zoo/uploads/image/anone758.pdf",
};

const giraffeHorns = materialTasks.find(({ id }) => id === "giraffe-horns")!;

function summarySpeciesId(id?: string, taskId?: string) {
  return id === "goat" && taskId === "sheep" ? "sheep" : id;
}

export function zooAnimalSummary(id?: string, taskId?: string) {
  const sketch = taskId && savannaSketches[taskId];
  if (sketch && sketch.group === id) return sketch.explanation.join("\n");
  if (id === "giraffe" && taskId === "giraffe") return giraffeTongue.text;
  if (id === "giraffe" && taskId === giraffeHorns.id) {
    const { form, ecology } = giraffeHorns.explanation;
    return [form, ecology].join("\n");
  }
  if (
    taskId === "giraffe-hoof" ||
    taskId === "kyoto-g-eremita" ||
    taskId === "kyoto-p-chilensis" ||
    taskId === "kyoto-n-meleagris"
  ) {
    const task = taskById[taskId];
    if (task.groupId === id)
      return [task.explanation.form, task.explanation.ecology].join("\n");
  }
  const speciesId = summarySpeciesId(id, taskId);
  const adopted = speciesId ? adoptedAnimalById.get(speciesId) : undefined;
  if (adopted) return adopted.description;
  if (!speciesId || !Object.hasOwn(linesBySpecies, speciesId)) return undefined;
  return linesBySpecies[speciesId].join("\n");
}

export function zooAnimalSummarySource(id: string, taskId?: string) {
  if (id === "giraffe" && taskId === "giraffe") return giraffeTongue.source;
  if (id === "giraffe" && taskId === giraffeHorns.id)
    return giraffeHorns.source;
  if (id === "zebra") return zebraSource;
  const speciesId = summarySpeciesId(id, taskId);
  const entry = speciesId && kyotoSpeciesById.get(speciesId);
  return entry ? zooSource(entry.slug) : undefined;
}

const previousNames: Record<string, string> = {
  ツキノワグマ: "bear",
  ニホンジカ: "deer",
  "ヤギ・ヒツジ": "goat",
  シマウマ: "zebra",
};

export function zooAnimalIdByName(name?: string) {
  if (!name) return undefined;
  return (
    adoptedAnimals.find((entry) => entry.name === name)?.id ??
    kyotoCatalog.find((entry) => entry.name === name)?.id ??
    (Object.hasOwn(previousNames, name) ? previousNames[name] : undefined)
  );
}
