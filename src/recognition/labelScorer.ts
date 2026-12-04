type LabelBank = {
  labels: readonly string[];
  vectors: string;
  goatCalibration?: { vector: string; center: number; maxBoost: number };
};

const dimensions = 512;

function decode(encoded: string) {
  return Int8Array.from(atob(encoded), (character) => character.charCodeAt(0));
}

function projection(vector: Int8Array) {
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  if (vector.length !== dimensions || !norm)
    throw new Error("Invalid BioCLIP label vector");
  // The image encoder already returns a unit vector.
  return (features: Float32Array) => {
    let dot = 0;
    for (let i = 0; i < dimensions; i++) dot += features[i] * vector[i];
    return dot / norm;
  };
}

export function createLabelScorer({
  labels,
  vectors,
  goatCalibration,
}: LabelBank) {
  const packed = decode(vectors);
  if (packed.length !== labels.length * dimensions)
    throw new Error("Invalid BioCLIP label bank");
  const goatEvidence =
    goatCalibration && projection(decode(goatCalibration.vector));
  const goatIndex = labels.indexOf("goat");
  const rows = labels.map((label, i) => ({
    label,
    score: projection(packed.subarray(i * dimensions, (i + 1) * dimensions)),
  }));
  return (features: Float32Array, allowedLabels?: ReadonlySet<string>) => {
    const selected = allowedLabels
      ? rows.filter(({ label }) => allowedLabels.has(label))
      : rows;
    const scores = selected.map(({ label, score }) => ({
      label,
      cosine: score(features),
    }));
    if (goatIndex < 0 || !goatEvidence || !goatCalibration) return scores;
    const goat = allowedLabels
      ? scores.find(({ label }) => label === "goat")
      : scores[goatIndex];
    if (!goat) return scores;
    const raw = goat.cosine;
    goat.cosine += Math.min(
      goatCalibration.maxBoost,
      goatEvidence(features) - goatCalibration.center,
    );
    if (goat.cosine < raw) {
      const runnerUp = scores.reduce(
        (best, entry) => (entry === goat ? best : Math.max(best, entry.cosine)),
        -Infinity,
      );
      // Evidence against a goat is not positive evidence for the runner-up.
      if (raw >= runnerUp && goat.cosine < runnerUp) return [];
    }
    return scores;
  };
}
