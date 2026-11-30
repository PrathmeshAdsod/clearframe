"""Mix English narration with the campaign score, measure loudness, and mux the review master."""

import argparse
import json
import re
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--work", type=Path, required=True)
parser.add_argument("--delivery", type=Path, required=True)
parser.add_argument("--mix-only", action="store_true")
args = parser.parse_args()
args.delivery.mkdir(parents=True, exist_ok=True)
w = args.work
audio = w / "audio"
duration = json.loads((w / "timeline.json").read_text())[-1]["end"] / 30
if duration > 180:
    raise ValueError("The film exceeds the maximum competition running time")


def ff(args, loglevel="error"):
    return subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-loglevel",
            loglevel,
            "-y",
            *map(str, args),
        ],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


voice = audio / "narration.wav"
bed = Path(__file__).resolve().parents[2] / "public/samples/silt.wav"
filters = (
    "[0:a]aresample=48000,highpass=f=65,acompressor=threshold=0.16:ratio=2:attack=12:release=130,"
    "asplit=2[voice][side];"
    f"[1:a]aresample=48000,atrim=duration={duration:.6f},volume=0.17,afade=t=in:d=0.35,"
    f"afade=t=out:st={duration - 2.1:.3f}:d=2.1[bed];"
    "[bed][side]sidechaincompress=threshold=0.045:ratio=2.5:attack=22:release=290[ducked];"
    "[voice][ducked]amix=inputs=2:duration=first:normalize=0,pan=stereo|c0=c0|c1=c0[out]"
)
premix = audio / "premix.wav"
ff(
    [
        "-i",
        voice,
        "-stream_loop",
        "-1",
        "-i",
        bed,
        "-filter_complex",
        filters,
        "-map",
        "[out]",
        "-c:a",
        "pcm_s24le",
        premix,
    ]
)
target = "loudnorm=I=-14:TP=-1.5:LRA=8"
measurement = ff(
    ["-i", premix, "-af", target + ":print_format=json", "-f", "null", "-"], "info"
).stderr
reading = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', measurement)[-1])
settings = ":".join(
    f"{name}={reading[key]}"
    for name, key in [
        ("measured_I", "input_i"),
        ("measured_TP", "input_tp"),
        ("measured_LRA", "input_lra"),
        ("measured_thresh", "input_thresh"),
        ("offset", "target_offset"),
    ]
)
mix = audio / "master.wav"
ff(
    [
        "-i",
        premix,
        "-af",
        target + ":" + settings + ":linear=true",
        "-ar",
        "48000",
        "-c:a",
        "pcm_s24le",
        mix,
    ]
)
if not args.mix_only:
    dest = args.delivery / "Clearframe-Review.mp4"
    ff(
        [
            "-i",
            w / "picture.mp4",
            "-i",
            mix,
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "256k",
            "-ar",
            "48000",
            "-metadata",
            "title=Clearframe | Can we release this cut?",
            "-metadata:s:a:0",
            "language=eng",
            "-movflags",
            "+faststart",
            dest,
        ]
    )
    print(dest)
