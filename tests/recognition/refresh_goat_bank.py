"""Refresh the goat row and its calibration in an existing BioCLIP roster bank."""

import argparse
from base64 import b64decode, b64encode
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

from embed_roster_photos import MODEL_SHA256, tensor, views
from export_roster_bank import encode, quantize, unit


def training_features(session, records, directory):
    features, classes = [], []
    for row in records:
        if row["split"] != "training":
            continue
        path = directory / (row["id"] + ".jpg")
        if sha256(path.read_bytes()).hexdigest() != row["sha256"]:
            raise ValueError(f"Unexpected image checksum: {path}")
        with Image.open(path) as image:
            rgb = image.convert("RGB")
            left, top, right, bottom = row["box"]
            box = tuple(round(v) for v in (left * rgb.width, top * rgb.height,
                                            right * rgb.width, bottom * rgb.height))
            for region in (rgb, rgb.crop(box)):
                for fit, raster in views(region):
                    if fit not in ("crop", "contain"):
                        continue
                    feature = session.run(["embedding"], {"pixels": tensor(raster)})[0]
                    features.append(unit(feature.reshape(-1)))
                    classes.append(1 if row["label"] == "goat" else -1)
    return np.array(features, dtype=np.float64), np.array(classes)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("text_encoder", "tokenizer", "image_encoder", "photos", "base_bank", "output"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    if sha256(args.image_encoder.read_bytes()).hexdigest() != MODEL_SHA256:
        raise ValueError("Unexpected BioCLIP image encoder")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(str(args.image_encoder), sess_options=options,
                                   providers=["CPUExecutionProvider"])
    records = json.loads(Path(__file__).with_name("goat-calibration-images.json").read_text())
    features, classes = training_features(session, records, args.photos)
    midpoint = (features[classes == 1].mean(axis=0) + features[classes == -1].mean(axis=0)) / 2
    centered = features - midpoint
    # Ridge with unit regularization. Store a single quantized projection, not the photos.
    coefficients = np.linalg.solve(centered @ centered.T + np.eye(len(classes)), classes)
    direction = quantize(unit(centered.T @ coefficients))
    center = float(midpoint @ unit(direction.astype(np.float32))) - 0.04
    bank = json.loads(args.base_bank.read_text())
    prompt = "a photo of a goat"
    goat = encode(args.text_encoder, args.tokenizer, [prompt])[prompt]
    vectors = np.frombuffer(b64decode(bank["vectors"]), dtype=np.int8).reshape(-1, 512).copy()
    vectors[bank["labels"].index("goat")] = quantize(goat)
    bank["vectors"] = b64encode(vectors.tobytes()).decode("ascii")
    bank["goatCalibration"] = {
        "vector": b64encode(direction.tobytes()).decode("ascii"),
        "center": round(center, 6),
        "maxBoost": 0.015,
    }
    args.output.write_text(json.dumps(bank, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
