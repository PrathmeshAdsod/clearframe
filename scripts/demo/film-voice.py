"""Render the editorial cut's English narration and a frame-accurate edit list."""

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Kokoro

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--models", type=Path, required=True)
parser.add_argument("--work", type=Path, required=True)
args = parser.parse_args()
audio = args.work / "audio"
audio.mkdir(parents=True, exist_ok=True)
story = json.loads(Path(__file__).with_name("film-story.json").read_text())
options = ort.SessionOptions()
options.intra_op_num_threads = 4
options.inter_op_num_threads = 1
session = ort.InferenceSession(
    str(args.models / "kokoro-v1.0.onnx"), options, providers=["CPUExecutionProvider"]
)
engine = Kokoro.from_session(session, str(args.models / "voices-v1.0.bin"))
rate = 24000
samples_per_frame = rate // 30
master, timeline = [], []
cursor = 0


def append(samples):
    global cursor
    master.append(samples)
    cursor += len(samples)


for scene in story:
    item = {"id": scene["id"], "start": cursor // samples_per_frame, "lines": []}
    append(np.zeros(round(rate * (0.36 if not timeline else 0.18)), dtype="float32"))
    for i, line in enumerate(scene["lines"]):
        version = hashlib.sha256(("af_heart/1.00/" + line).encode()).hexdigest()[:10]
        dest = audio / f"{scene['id']}-{i}-{version}.wav"
        if dest.exists():
            samples, actual_rate = sf.read(dest, dtype="float32")
        else:
            spoken = line.replace("Clearframe", "Clear Frame").replace(
                "Firebase", "Fire base"
            )
            samples, actual_rate = engine.create(
                spoken, voice="af_heart", speed=1.0, lang="en-us"
            )
            sf.write(dest, samples, actual_rate)
        if actual_rate != rate:
            raise ValueError(f"Unexpected speech sample rate {actual_rate}")
        start = cursor / rate
        append(samples)
        item["lines"].append({"text": line, "start": start, "end": cursor / rate})
        append(np.zeros(round(rate * 0.22), dtype="float32"))
    tail = 0.85 if scene["id"] == "access" else 0.28
    pad = round(tail * rate)
    append(np.zeros(pad + (-(cursor + pad)) % samples_per_frame, dtype="float32"))
    item["end"] = cursor // samples_per_frame
    timeline.append(item)
    print(scene["id"], round(item["end"] / 30, 2), flush=True)

sf.write(audio / "narration.wav", np.concatenate(master), rate, subtype="PCM_24")
(args.work / "timeline.json").write_text(
    json.dumps(timeline, indent=2), encoding="utf-8"
)
