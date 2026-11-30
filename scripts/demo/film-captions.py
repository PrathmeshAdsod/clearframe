"""Align the exact film script to the recording and export closed captions."""

import argparse
import json
import re
from difflib import SequenceMatcher
from pathlib import Path

from faster_whisper import WhisperModel

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--work", type=Path, required=True)
parser.add_argument("--delivery", type=Path, required=True)
args = parser.parse_args()
args.delivery.mkdir(exist_ok=True, parents=True)
scenes = json.loads((args.work / "timeline.json").read_text())
model = WhisperModel("base", device="cpu", compute_type="int8", cpu_threads=4)
segments, _ = model.transcribe(
    str(args.work / "audio/narration.wav"),
    language="en",
    word_timestamps=True,
    beam_size=3,
    condition_on_previous_text=False,
)
words = [w for s in segments for w in s.words]
normalize = lambda s: re.sub("[^a-z0-9]", "", s.lower())


def cues(line):
    tokens = line["text"].split()
    start, end = line["start"], line["end"]
    if len(line["text"]) <= 76:
        return [(start, end, line["text"])]

    # Prefer sentence and clause boundaries, keeping both cues readable.
    def cost(i):
        punctuation = tokens[i - 1][-1] in ".,?!"
        conjunction = tokens[i].lower() in {
            "and",
            "including",
            "against",
            "then",
            "with",
            "before",
            "in",
            "to",
        }
        weak_end = normalize(tokens[i - 1]) in {
            "for",
            "a",
            "an",
            "and",
            "the",
            "with",
            "to",
            "its",
            "of",
        }
        return (
            abs(i - len(tokens) / 2) - 5 * punctuation - 2 * conjunction + 6 * weak_end
        )

    cut = min(range(4, len(tokens) - 3), key=cost)
    heard = [w for w in words if start - 0.1 <= (w.start + w.end) / 2 <= end + 0.1]
    matches = SequenceMatcher(
        None,
        [normalize(t) for t in tokens],
        [normalize(w.word) for w in heard],
        autojunk=False,
    )
    anchor = {
        a + i: heard[b + i].start
        for a, b, n in matches.get_matching_blocks()
        for i in range(n)
    }
    split = min(
        end - 0.9,
        max(start + 0.9, anchor.get(cut, start + (end - start) * cut / len(tokens))),
    )
    return [
        (start, split, " ".join(tokens[:cut])),
        (split, end, " ".join(tokens[cut:])),
    ]


def stamp(t):
    ms = round(t * 1000)
    return (
        f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"
    )


result = []
for scene in scenes:
    for line in scene["lines"]:
        for start, end, text in cues(line):
            rows = [text]
            if len(text) > 42:
                words_in_cue = text.split()
                pairs = [
                    (" ".join(words_in_cue[:k]), " ".join(words_in_cue[k:]))
                    for k in range(1, len(words_in_cue))
                ]
                fits = [(a, b) for a, b in pairs if max(len(a), len(b)) <= 42]
                if not fits:
                    raise ValueError(f"Caption too long: {text}")

                def balance(pair):
                    a, b = pair
                    dangling = a.split()[-1].lower() in {
                        "for",
                        "and",
                        "the",
                        "a",
                        "of",
                        "to",
                        "with",
                        "its",
                    }
                    return abs(len(a) - len(b)) + 8 * dangling - 12 * (a[-1] in ".,!?")

                rows = min(fits, key=balance)
            result.append(
                f"{len(result) + 1}\n{stamp(start)} --> {stamp(end)}\n"
                + "\n".join(rows)
            )
(args.delivery / "Clearframe-Review.en.srt").write_text(
    "\n\n".join(result) + "\n", encoding="utf-8"
)
print(f"{len(result)} caption cues; {len(words)} transcribed words")
