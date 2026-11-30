"""Edit the recorded campaign, source media and signed manifest into the review cut."""

import argparse
import bisect
import io
import json
import subprocess
from functools import lru_cache
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--work", type=Path, required=True)
parser.add_argument("--delivery", type=Path, required=True)
parser.add_argument(
    "--proofs", action="store_true", help="Render a frame from every narration beat"
)
args = parser.parse_args()
work = args.work
capture = work / "capture"
timeline = json.loads((work / "timeline.json").read_text())
manifest = json.loads((capture / "signed-manifest.json").read_text())
if manifest["version"] != 5 or any(
    c["status"] != "satisfied" for c in manifest["checks"]
):
    raise ValueError("The recording did not end in a signed, satisfied version five")

INK = "#17171b"
PAPER = "#f6f5f2"
MUTED = "#b7b7c1"
VIOLET = "#bcb5ff"
ACCENT = "#494095"
WHITE = "#ffffff"
SIZE = (1920, 1080)
fonts = work / "fonts"
fonts.mkdir(exist_ok=True)
for family, weight in [("geist", 440), ("geist", 640), ("bricolage-grotesque", 650)]:
    dest = fonts / f"{family}-{weight}.ttf"
    if not dest.exists():
        src = (
            ROOT
            / f"node_modules/@fontsource-variable/{family}/files/{family}-latin-wght-normal.woff2"
        )
        font = instantiateVariableFont(TTFont(src), {"wght": weight}, inplace=True)
        font.flavor = None
        font.save(dest)


@lru_cache(maxsize=70)
def face(size, style="body"):
    name = {
        "title": "bricolage-grotesque-650",
        "bold": "geist-640",
        "body": "geist-440",
    }[style]
    return ImageFont.truetype(str(fonts / (name + ".ttf")), size=size)


def label(im, xy, text, size=28, fill=INK, style="body", anchor="lt", spacing=8):
    draw = ImageDraw.Draw(im)
    draw.multiline_text(
        xy,
        text,
        font=face(size, style),
        fill=fill,
        spacing=spacing,
        anchor=anchor if "\n" not in text else None,
    )


def rect(im, box, color):
    ImageDraw.Draw(im).rectangle(box, fill=color)


def rule(im, x1, y1, x2, y2, color, width=2):
    ImageDraw.Draw(im).line((x1, y1, x2, y2), fill=color, width=width)


def brand(im, text, dark=True):
    fg, line = (WHITE, "#424248") if dark else (INK, "#cccbd0")
    for x, y, dx, dy in [
        (78, 50, 1, 1),
        (109, 50, -1, 1),
        (78, 81, 1, -1),
        (109, 81, -1, -1),
    ]:
        rule(im, x, y, x + dx * 9, y, fg, 3)
        rule(im, x, y, x, y + dy * 9, fg, 3)
    label(im, (126, 45), "Clearframe", 38, fg, "title")
    label(im, (1840, 54), text, 23, MUTED if dark else "#57565d", "bold", "rt")
    rule(im, 78, 111, 1842, 111, line)


def canvas(section, dark=True):
    im = Image.new("RGB", SIZE, INK if dark else PAPER)
    brand(im, section, dark)
    return im


@lru_cache(maxsize=42)
def source(path):
    with Image.open(path) as im:
        return im.convert("RGB")


def place(im, src, target, crop=None, cover=False, centering=(0.5, 0.5)):
    if crop:
        src = src.crop(crop)
    x, y, xx, yy = target
    size = (xx - x, yy - y)
    if cover:
        pic = ImageOps.fit(
            src, size, method=Image.Resampling.LANCZOS, centering=centering
        )
    else:
        pic = ImageOps.contain(src, size, method=Image.Resampling.LANCZOS)
        x += (size[0] - pic.width) // 2
        y += (size[1] - pic.height) // 2
    im.paste(pic, (x, y))


def still(name):
    return source(capture / "stills" / (name + ".png"))


def asset(name):
    return source(ROOT / "public/samples" / (name + ".jpg"))


movie = work / "campaign-footage"
movie.mkdir(exist_ok=True)
if not (movie / "00180.jpg").exists():
    subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(ROOT / "public/samples/motion.mp4"),
            "-vf",
            "fps=12",
            "-q:v",
            "3",
            str(movie / "%05d.jpg"),
        ],
        check=True,
    )


@lru_cache(maxsize=12)
def take(name):
    return json.loads((capture / name / "frames.json").read_text())


def footage(name, t, start, stop):
    sequence = take(name)
    index = round((len(sequence) - 1) * (start + (stop - start) * min(1, max(0, t))))
    return source(capture / name / sequence[index]["file"])


def screen(kicker, title, picture, crop=None):
    im = canvas(kicker)
    label(im, (78, 134), title, 55, WHITE, "title")
    rect(im, (78, 223, 1842, 932), "#dfdfe3")
    rect(im, (84, 229, 1836, 926), WHITE)
    place(im, picture, (100, 239, 1820, 916), crop)
    return im


def split(section, tag, title, detail, picture, crop=None, dark=False):
    im = canvas(section, dark)
    fg = WHITE if dark else INK
    label(im, (82, 245), tag, 25, VIOLET if dark else ACCENT, "bold")
    label(im, (78, 311), title, 83, fg, "title", spacing=0)
    rule(im, 82, 657, 545, 657, "#484850" if dark else "#c3c2c5")
    label(im, (82, 700), detail, 31, MUTED if dark else "#55535e", spacing=10)
    rect(im, (626, 169, 1840, 914), WHITE)
    place(im, picture, (642, 182, 1826, 900), crop)
    return im


def opening(i, t):
    im = Image.new("RGB", SIZE, INK)
    photo = asset("portrait")
    w, h = photo.size
    z = 1.0 + min(0.075, t * 0.009)
    sw, sh = w / z, h / z
    place(
        im,
        photo,
        (795, 0, 1920, 958),
        ((w - sw) * 0.6, (h - sh) * 0.55, w - (w - sw) * 0.4, h - (h - sh) * 0.45),
        True,
    )
    # The heavy black panel preserves the changing brief against the original campaign image.
    rect(im, (0, 0, 790, 958), INK)
    label(im, (79, 58), "Clearframe", 48, WHITE, "title")
    label(im, (78, 226), "AUREN   /   FICTIONAL CAMPAIGN", 23, VIOLET, "bold")
    title = [
        "The film\nis approved.",
        "Paid ads\nin France?",
        "Same cut.\nNew rollout.",
    ][i]
    label(im, (69, 283), title, 108, WHITE, "title", spacing=-2)
    rule(im, 80, 710, 700, 710, "#51515b")
    label(
        im,
        (80, 749),
        ["India  /  Organic  /  30 days", "Client change request", "Motion 2027"][i],
        31,
        WHITE,
    )
    return im


def people(i, t):
    im = canvas("CREATIVE AGENCIES   /   IN-HOUSE BRAND STUDIOS", False)
    label(im, (78, 146), "Who can clear the cut?", 77, INK, "title")
    cards = [
        (78, "Marketing lead", "Distribution plan"),
        (683, "Editor", "The actual cut"),
        (1288, "Producer", "Private agreement"),
    ]
    for j, (x, role, desc) in enumerate(cards):
        rect(im, (x, 285, x + 551, 737), [ACCENT, "#272426", "#e4ded4"][j])
        if j == 0:
            label(im, (x + 34, 330), "CLIENT REQUEST", 22, "#dfdcff", "bold")
            label(
                im,
                (x + 33, 406),
                "India\nFrance\nGermany",
                59,
                WHITE,
                "title",
                spacing=0,
            )
            label(im, (x + 34, 661), "JAN — JUN 2027", 24, "#dfdcff", "bold")
        elif j == 1:
            frame = source(movie / f"{min(180, 1 + int(t * 12)):05}.jpg")
            place(im, frame, (x, 285, x + 551, 737), cover=True, centering=(0.55, 0.46))
        else:
            label(im, (x + 32, 330), "MUSIC–02", 23, "#484346", "bold")
            label(
                im,
                (x + 32, 400),
                "Silt / paid media\namendment",
                47,
                INK,
                "title",
                spacing=3,
            )
            rule(im, x + 33, 568, x + 507, 568, "#aaa198")
            label(
                im,
                (x + 32, 607),
                "§ 2   Media rights\n§ 3   Private settlement",
                27,
                INK,
                spacing=10,
            )
        label(im, (x, 773), role, 44, INK, "title")
        label(im, (x, 835), desc, 28, ACCENT if j == i else "#55535e")
        if j == i:
            rule(im, x, 904, x + int(551 * min(1, 0.25 + t / 1.5)), 904, ACCENT, 5)
    return im


def gaps(i, p):
    if i == 0:
        return screen(
            "VERSION 2   /   RELEASE CHECK",
            "Three permissions need review.",
            still("expanded"),
            (41, 621, 1375, 890),
        )
    pick = 0 if i == 1 and p < 0.49 else (1 if i == 1 else 2)
    image, title, ref, detail = [
        (
            "portrait",
            "Talent\nlikeness",
            "TALENT–01",
            "90 days licensed\n181 days requested",
        ),
        (
            "textile",
            "Music\nsynchronization",
            "MUSIC–01",
            "Organic marketing licensed\nPaid advertising requested",
        ),
        (
            "courtyard",
            "Courtyard\nimage",
            "LOCATION–01",
            "India licensed\nFrance and Germany requested",
        ),
    ][pick]
    im = canvas("VERSION 2   /   RELEASE CHECK", False)
    place(im, asset(image), (80, 166, 916, 920), cover=True)
    if pick == 1:
        # Show the original score's waveform over the campaign textile.
        rect(im, (80, 650, 916, 920), INK)
        waveform(im, 103, 680, 894, 874)
    label(im, (990, 240), ref, 26, ACCENT, "bold")
    label(im, (983, 305), title, 86, INK, "title", spacing=0)
    rule(im, 990, 639, 1820, 639, "#c1bec4")
    label(im, (990, 692), detail, 35, INK, spacing=12)
    return im


@lru_cache(maxsize=1)
def peaks():
    import array
    import wave

    with wave.open(str(ROOT / "public/samples/silt.wav"), "rb") as wav:
        values = array.array("h", wav.readframes(wav.getnframes()))
    stride = len(values) // 115
    return [
        max(abs(v) for v in values[j * stride : (j + 1) * stride]) / 32768
        for j in range(115)
    ]


def waveform(im, x, y, xx, yy):
    mid = (y + yy) // 2
    data = peaks()
    for n, v in enumerate(data):
        pos = x + round((xx - x) * n / len(data))
        height = max(2, round((yy - y) * 0.48 * v / max(data)))
        rule(im, pos, mid - height, pos, mid + height, VIOLET, 3)


def route(p):
    im = canvas("FIREBASE AI LOGIC   /   SHARED REVIEW")
    label(im, (77, 164), "Two places for inference.", 80, WHITE, "title")
    for x, tag, title, body in [
        (
            80,
            "ON_DEVICE",
            "Private reading",
            "Original agreement\nCandidate rights clause",
        ),
        (
            700,
            "HUMAN REVIEW",
            "Disclosure",
            "Check the quote\nChoose the terms to share",
        ),
        (
            1320,
            "IN_CLOUD",
            "Reconciliation",
            "Compare shared evidence\nReturn an advisory finding",
        ),
    ]:
        rule(im, x, 380, x + 505, 380, VIOLET, 3)
        label(im, (x, 429), tag, 25, VIOLET, "bold")
        label(im, (x, 501), title, 49, WHITE, "title")
        label(im, (x, 603), body, 30, MUTED, spacing=13)
    for x in (618, 1236):
        ImageDraw.Draw(im).polygon([(x, 555), (x + 22, 568), (x, 581)], fill=VIOLET)
    return im


def manifest_frame():
    im = canvas("RELEASE MANIFEST   /   EXPORTED FROM THE RECORDED CAMPAIGN")
    label(im, (80, 169), "The signed decision", 74, WHITE, "title")
    place(im, still("signed"), (76, 301, 1105, 892), (38, 298, 1379, 860))
    x = 1175
    label(im, (x, 333), manifest["format"], 30, VIOLET, "bold")
    rows = [
        ("Campaign", manifest["campaign"]),
        ("Version", str(manifest["version"])),
        ("Signed by", manifest["approvedBy"]["role"].capitalize()),
        (
            "Permissions satisfied",
            f"{len(manifest['checks'])} / {len(manifest['checks'])}",
        ),
        ("Territories", ", ".join(manifest["scope"]["territories"])),
    ]
    for j, (key, value) in enumerate(rows):
        y = 418 + 86 * j
        rule(im, x, y - 13, 1836, y - 13, "#4b4a54")
        label(im, (x, y), key, 22, MUTED)
        label(im, (x, y + 28), value, 32, WHITE, "bold")
    return im


def make_picture(s, i, p, t):
    if s == "brief":
        return opening(i, t)
    if s == "studio":
        return people(i, t)
    if s == "scope":
        if i == 0:
            return screen(
                "MARKETING LEAD   /   CAMPAIGN OVERVIEW",
                "Start with the signed version.",
                still("original"),
                (30, 87, 1407, 805),
            )
        if i == 1:
            return split(
                "MOTION 2027   /   ORIGINAL BRIEF",
                "SIGNED · VERSION 1",
                "India.\n30 days.",
                "Organic marketing\nWebsite and social media",
                footage("original", p, 0.15, 0.80),
                (415, 166, 1023, 550),
                True,
            )
        if p < 0.52:
            return screen(
                "MARKETING LEAD   /   EDIT USAGE",
                "Change the release plan.",
                footage("scope", p / 0.52, 0.12, 0.34),
                (365, 171, 1076, 735),
            )
        return screen(
            "MARKETING LEAD   /   SCOPE COMPARISON",
            "The change creates version two.",
            still("expanded"),
            (38, 223, 1380, 621),
        )
    if s == "gaps":
        return gaps(i, p)
    if s == "device":
        if i == 0:
            return screen(
                "PRODUCER   /   PRIVATE VAULT",
                "Open the soundtrack amendment.",
                footage("private", p, 0.14, 0.58),
                (40, 275, 1397, 841),
            )
        if i == 1 and p < 0.5:
            return screen(
                "PRODUCER   /   PRIVATE VAULT",
                "Extract the clause on this device.",
                footage("private", p * 2, 0.61, 0.97),
                (395, 300, 1397, 889),
            )
        if i == 1:
            return split(
                "FIREBASE AI LOGIC   /   LOCAL INFERENCE",
                "SDK INFERENCE SOURCE",
                "On this\ndevice.",
                "Chrome reads the agreement.\nA person reviews the draft.",
                still("device-private"),
                (401, 374, 950, 601),
            )
        return screen(
            "MUSIC–02   /   FICTIONAL PRIVATE SOURCE",
            "The settlement stays in the vault.",
            still("device-private"),
            (396, 130, 1374, 478),
        )
    if s == "review":
        if i == 0:
            return screen(
                "PRODUCER   /   CHECK THE SOURCE",
                "Verify the interpretation and quotation.",
                footage("disclose", p, 0, 0.33),
                (385, 308, 1396, 892),
            )
        if i == 1:
            return split(
                "MUSIC–02   /   VERIFIED EXCERPT",
                "SECTION 2 · MEDIA RIGHTS",
                "Paid use,\nworldwide.",
                "The clause also names the\nchannels and the 2027 period.",
                still("preview-disclose"),
            )
        return screen(
            "PRODUCER   /   DISCLOSURE PREVIEW",
            "Choose exactly what leaves the device.",
            footage("disclose", p, 0.44, 0.82),
            (370, 137, 1064, 759),
        )
    if s == "cloud":
        if i == 0:
            return route(p)
        if i == 1:
            return split(
                "FIREBASE AI LOGIC   /   CLOUD RECONCILIATION",
                "INPUT TO GEMINI",
                "Shared\nevidence.",
                "Campaign scope, reviewed\nclauses and amendments.",
                still("cloud-input"),
                dark=True,
            )
        if p < 0.43:
            return screen(
                "PRODUCER   /   APPROVED CLOUD INPUT",
                "Inspect the packet before sending.",
                footage("reconcile", p / 0.43, 0.3, 0.48),
                (373, 118, 1076, 780),
            )
        return split(
            "EVIDENCE REGISTER   /   CLOUD RESPONSE",
            "SDK INFERENCE SOURCE",
            "An advisory\nfinding.",
            "The team decides which\nevidence to act on.",
            still("advisory"),
            (0, 0, 790, 295),
            True,
        )
    if s == "replace":
        if i == 0 and p < 0.55:
            return screen(
                "EDITOR   /   ASSET LIBRARY",
                "Replace the restricted photograph.",
                footage("replace", p / 0.55, 0.14, 0.80),
                (20, 271, 1404, 889),
            )
        if i == 0:
            im = canvas("EDITOR   /   NEW ASSET VERSION", False)
            label(im, (80, 142), "The image in the campaign changes.", 63, INK, "title")
            for x, name, desc in [
                (80, "courtyard", "The courtyard  /  India only"),
                (994, "dunes", "Open dunes  /  Replacement"),
            ]:
                place(im, asset(name), (x, 265, x + 846, 791), cover=True)
                label(im, (x, 828), desc, 36, INK, "title")
            return im
        return split(
            "RIGHTS REVIEWER   /   VERIFIED AMENDMENT",
            "TALENT–02",
            "200 days\nlicensed.",
            "The new plan requests\n181 consecutive days.",
            still("preview-extend"),
        )
    if s == "sign":
        if i == 0:
            return screen(
                "RIGHTS REVIEWER   /   RELEASE CENTER",
                "Check every asset permission.",
                footage("release", p, 0.13, 0.24),
                (38, 280, 1382, 886),
            )
        if i == 1 and p < 0.57:
            return screen(
                "RIGHTS REVIEWER   /   SIGN-OFF",
                "Sign the exact version.",
                footage("release", p / 0.57, 0.28, 0.57),
                (330, 262, 1102, 650),
            )
        if i == 1:
            return manifest_frame()
        return screen(
            "VERSION HISTORY   /   ORIGINAL RELEASE",
            "Reopen the original India decision.",
            footage("release", 1, 0.96, 1),
            (34, 68, 1390, 713),
        )
    if s == "team":
        if i == 0:
            return split(
                "ACCOUNT WORKSPACE   /   NORTHLINE STUDIO",
                "STUDIO OWNER",
                "A fresh\ncampaign.",
                "A named workspace with\nits own members and assets.",
                still("team-campaign"),
            )
        if p < 0.48:
            return split(
                "ACCOUNT WORKSPACE   /   SECOND BROWSER",
                "INVITED EDITOR",
                "Join the\nworkspace.",
                "The invitation grants the\nrole selected by the owner.",
                still("team-invite"),
                dark=True,
            )
        return split(
            "ACCOUNT WORKSPACE   /   ASSET LIBRARY",
            "SHARED WITH THE OWNER",
            "One shared\nlibrary.",
            "The editor added this\nphotograph from another browser.",
            still("team-upload"),
        )
    if s == "access":
        if i == 0:
            return screen(
                "CLEARFRAME   /   BROWSER WORKSPACE",
                "Open the release studio.",
                still("entry"),
                (22, 103, 1390, 671),
            )
        im = canvas("WEB   /   CHROME")
        label(im, (77, 209), "Clearframe", 126, WHITE, "title")
        label(im, (81, 413), "Can we release this cut?", 69, WHITE, "title")
        rule(im, 82, 602, 1817, 602, "#4c4b54")
        label(im, (82, 658), "clearframe-motion-2026.web.app", 61, VIOLET, "bold")
        label(
            im,
            (84, 782),
            "Create a workspace   /   Explore a sample campaign",
            32,
            MUTED,
        )
        return im
    raise ValueError(s)


def seconds(s):
    h, m, rest = s.split(":")
    return int(h) * 3600 + int(m) * 60 + float(rest.replace(",", "."))


captions = []
for block in (
    (args.delivery / "Clearframe-Review.en.srt")
    .read_text(encoding="utf-8")
    .strip()
    .split("\n\n")
):
    _, span, *lines = block.splitlines()
    a, b = map(seconds, span.split(" --> "))
    captions.append((a, b, lines))
caption_starts = [c[0] for c in captions]


def with_caption(im, time):
    rect(im, (0, 953, 1920, 1080), INK)
    rule(im, 78, 955, 1842, 955, "#48474d", 1)
    idx = bisect.bisect_right(caption_starts, time) - 1
    if idx >= 0 and time < captions[idx][1]:
        lines = captions[idx][2]
        y = 982 if len(lines) == 2 else 1003
        for n, line in enumerate(lines):
            label(im, (960, y + 41 * n), line, 36, WHITE, "body", "mt")
    return im


def beat(scene, frame):
    time = (frame + 0.5) / 30
    starts = [l["start"] for l in scene["lines"]]
    i = max(0, bisect.bisect_right(starts, time) - 1)
    a = starts[i] if i else scene["start"] / 30
    b = starts[i + 1] if i + 1 < len(starts) else scene["end"] / 30
    return i, min(1, max(0, (time - a) / (b - a))), time - scene["start"] / 30


if args.proofs:
    out = work / "proofs"
    out.mkdir(exist_ok=True)
    for s in timeline:
        for i, line in enumerate(s["lines"]):
            frame = round((line["start"] * 0.35 + line["end"] * 0.65) * 30)
            j, p, t = beat(s, frame)
            with_caption(make_picture(s["id"], j, p, t), frame / 30).resize(
                (960, 540)
            ).save(out / f"{s['id']}-{i}.jpg", quality=91)
else:
    out = work / "picture.mp4"
    command = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-framerate",
        "30",
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-threads",
        "4",
        "-preset",
        "fast",
        "-crf",
        "17",
        "-vf",
        "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
        "-color_range",
        "tv",
        "-pix_fmt",
        "yuv420p",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        str(out),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for s in timeline:
            last_key = encoded = None
            for f in range(s["start"], s["end"]):
                i, p, t = beat(s, f)
                time = (f + 0.5) / 30
                ci = bisect.bisect_right(caption_starts, time) - 1
                ci = ci if ci >= 0 and time < captions[ci][1] else -1
                # Sample moving camera and captured browser actions at 15 fps. Captions remain frame-accurate.
                key = (i, (f - s["start"]) // 2, ci)
                if key != last_key:
                    im = with_caption(make_picture(s["id"], i, p, t), time)
                    buf = io.BytesIO()
                    im.save(buf, format="JPEG", quality=94, subsampling=0)
                    encoded, last_key = buf.getvalue(), key
                encoder.stdin.write(encoded)
            print("Edited", s["id"], flush=True)
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("Picture encoder failed")
