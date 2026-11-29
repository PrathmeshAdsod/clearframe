"""Retime actual browser capture to English narration, then export a review master."""

import json
import os
import shutil
import subprocess
from pathlib import Path

work = Path(".work/demo")
delivery = Path("delivery")
delivery.mkdir(exist_ok=True)
lines = json.loads(Path("scripts/demo/narration.json").read_text())


def duration(file):
    return float(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "csv=p=0",
                str(file),
            ],
            text=True,
        ).strip()
    )


def run(args):
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True
    )


def timing(seconds):
    total = round(1000 * seconds)
    return f"{total // 3600000:02}:{total // 60000 % 60:02}:{total // 1000 % 60:02},{total % 1000:03}"


captions = []
cursor = 0
for name, words in lines:
    scene = work / name
    frames = sorted(
        json.loads((scene / "frames.json").read_text()), key=lambda row: row["time"]
    )
    if len(frames) < 2:
        raise ValueError("No browser footage for " + name)
    target = duration(work / (name + ".wav")) + 0.7
    gaps = [
        max(0.04, min(2, b["time"] - a["time"])) for a, b in zip(frames, frames[1:])
    ] + [1.5]
    ratio = target / sum(gaps)
    playlist = []
    for row, gap in zip(frames, gaps):
        playlist.extend(["file '" + row["file"] + "'", f"duration {gap * ratio:.5f}"])
    playlist.append("file '" + frames[-1]["file"] + "'")
    (scene / "source.txt").write_text("\n".join(playlist))
    filters = "fps=24,scale=1440:900:force_original_aspect_ratio=decrease,pad=1440:900:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p"
    if name == "access":
        font = (
            os.environ.get("CLEARFRAME_DEMO_FONT")
            or Path(os.environ["WINDIR"]) / "Fonts/arial.ttf"
        )
        shutil.copyfile(font, work / "caption.ttf")
        filters += ",drawtext=fontfile=.work/demo/caption.ttf:text='clearframe-motion-2026.web.app':fontcolor=white:fontsize=27:box=1:boxcolor=0x263529:boxborderw=12:x=48:y=h-70"
    run(
        [
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(scene / "source.txt"),
            "-i",
            str(work / (name + ".wav")),
            "-t",
            str(target),
            "-vf",
            filters,
            "-af",
            "highpass=f=75,loudnorm=I=-16:TP=-1.5:LRA=10,apad",
            "-ar",
            "48000",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-crf",
            "19",
            str(work / (name + ".mp4")),
        ]
    )
    sentences = [s.strip() + "." for s in words.rstrip(".").split(". ") if s.strip()]
    voice_time = duration(work / (name + ".wav"))
    t = cursor
    for sentence in sentences:
        end = t + voice_time * len(sentence.split()) / sum(
            len(s.split()) for s in sentences
        )
        captions.append(
            f"{len(captions) + 1}\n{timing(t)} --> {timing(end)}\n{sentence}\n"
        )
        t = end
    cursor += duration(work / (name + ".mp4"))
(work / "playlist.txt").write_text("\n".join("file '" + n + ".mp4'" for n, _ in lines))
srt = delivery / "clearframe-demo.en.srt"
srt.write_text("\n".join(captions), encoding="utf-8")
out = delivery / "clearframe-demo.mp4"
run(
    [
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(work / "playlist.txt"),
        "-i",
        str(srt),
        "-map",
        "0:v",
        "-map",
        "0:a",
        "-map",
        "1:s",
        "-c:v",
        "copy",
        "-c:a",
        "copy",
        "-c:s",
        "mov_text",
        "-metadata:s:s:0",
        "language=eng",
        "-movflags",
        "+faststart",
        str(out),
    ]
)
if duration(out) > 180:
    raise ValueError("Demo exceeds the competition duration")
print(out, round(duration(out), 2), "seconds")
