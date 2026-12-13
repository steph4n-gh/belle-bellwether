"""Make the printable case, cast chart, stickers and pocket manual from game and site art."""

from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

from reportlab import rl_config
from reportlab.lib.colors import HexColor as ink
from reportlab.lib.pagesizes import A4, landscape, letter
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

rl_config.useA85 = 0
OUT = Path("output/pdf")
OUT.mkdir(exist_ok=True, parents=True)
for name, path in [("Pixel", "Chime"), ("Text", "Rubik-Regular"), ("Bold", "Rubik-Bold")]:
    fonts.registerFont(TTFont(name, "site/" + path + ".ttf"))

navy, dark, indigo, inkblue = "#101039", "#080827", "#28265D", "#22234A"
cream, white, gray, lilac = "#FFFBED", "#FFFFFF", "#474E72", "#CFD3FF"
yellow, coral, teal, sky = "#FFDF38", "#FF5B58", "#53F2E2", "#3C6AF6"
red, blue, plum = "#BD2441", "#2F48AA", "#6231A2"
belles = [
    "Belle",
    "Bluebell",
    "Rosie",
    "Jingle",
    "Ember",
    "Pearl",
    "Riff",
    "Zest",
    "Stella",
    "Tempo",
    "Pip",
    "Honey",
    "Vesper",
    "Fern",
    "Marina",
    "Tinker",
    "Pepper",
    "Sable",
    "Prism",
    "Pogo",
    "Clara",
    "Roxy",
    "Mochi",
    "Bongo",
    "Coda",
    "Maple",
    "Nimbus",
    "Dottie",
    "Nova",
    "Mira",
]
accents = [
    "#FFCF29",
    "#45D6FF",
    "#FF83C7",
    "#47E793",
    "#FF8842",
    "#89EBFF",
    "#C593FF",
    "#C3EC3D",
    "#F797FF",
    "#4DEFCE",
    "#FFA4EC",
    "#FFCF46",
    "#C7A8FF",
    "#83F483",
    "#62F9FF",
    "#FFB976",
    "#FF8B6B",
    "#FF96AF",
    "#FFB2FC",
    "#FFBE4F",
    "#fff4ae",
    "#ff729e",
    "#72ffd5",
    "#ffad45",
    "#94b2ff",
    "#ff9866",
    "#85e5ff",
    "#afff56",
    "#cf9bff",
    "#ffaeff",
]

bells = [
    "Desk bell",
    "Cowbell",
    "Bicycle bell",
    "School bell",
    "Singing bowl",
    "Temple bell",
    "Wind bell",
    "Sleigh bell",
    "Boxing bell",
    "Train bell",
    "Fire alarm",
    "Telephone",
    "Crystal bell",
    "Cathedral bell",
    "Tubular bells",
    "Wedding bells",
    "Alarm clock",
    "Doorbell",
    "Ship’s bell",
    "Liberty Bell",
    "Daybreak",
    "Moondrop",
    "Fireheart",
    "Eclipse",
    "Bee bell",
    "Lily bell",
    "Tram bell",
    "Comet bell",
    "Alpine bell",
    "Frog bell",
    "Storm bell",
    "Airship bell",
    "Carillon",
    "Moth bell",
    "Lava bell",
    "Rose bell",
    "Buoy bell",
    "Ferris bell",
    "Signal bell",
    "Snow bell",
    "Lift bell",
    "Bloom bell",
    "Ferry bell",
    "Frost bell",
    "Apple bell",
    "Acorn bell",
    "Piston bell",
    "Crescent bell",
    "Mill bell",
    "Dew bell",
    "Dynamo bell",
    "Zephyr bell",
    "Hourglass bell",
    "Spider bell",
    "Magma bell",
    "Crown bell",
    "Chirp",
    "Jelly",
    "Click",
    "Wisp",
]
doors = [
    ("Cider Cellar", 29, "Lift   /   Bloom   /   Ferry"),
    ("Windmill Loft", 33, "Ferry   /   Bloom   /   Lift   /   Ferry"),
    ("Clock Vault", 22, "Frost   /   Lift   /   Ferry   /   Lift"),
    ("Acorn Hall", 34, "Bloom   /   Bloom   /   Lift"),
    ("Dewdrop Grotto", 30, "Frost   /   Ferry   /   Bloom   /   Frost"),
    ("Silk Library", 29, "Bloom   /   Lift   /   Ferry   /   Frost   /   Bloom"),
    ("Piston Pit", 31, "Lift   /   Frost   /   Lift   /   Frost"),
    ("Dynamo Lab", 28, "Ferry   /   Frost   /   Lift   /   Bloom"),
    ("Lava Locks", 31, "Frost   /   Lift   /   Bloom   /   Frost   /   Ferry"),
    ("Moon Well", 30, "Ferry   /   Lift   /   Bloom   /   Ferry"),
    ("Cloud Harbor", 31, "Bloom   /   Ferry   /   Lift   /   Ferry   /   Frost"),
    ("Crown Treasury", 25, "Lift   /   Bloom   /   Frost   /   Ferry   /   Lift"),
]
bell_colors = ["#7BFF98", "#FFAE54", "#5FFFEE", "#FF97DE"]
actions = ["Bounce", "Blast", "Dash", "Call"]
pet_actions = [
    "Chirp fires twin petals.",
    "Jelly catches orbs in bubbles.",
    "Click sends gears through a line of foes.",
    "Wisp fires seeking stars.",
]
markers = [
    [3, 12, 22, 44],
    [9, 26, 52, 78],
    [2, 13, 47, 70],
    [3, 19, 46, 60],
    [2, 9, 24, 45],
    [1, 24, 45, 75],
    [3, 17, 33, 56],
    [2, 8, 31, 44],
    [3, 13, 35, 54],
    [4, 16, 32, 53],
    [1, 9, 33, 48],
    [4, 20, 36, 65],
]


def book(name, title, pagesize, folder=OUT):
    path = folder / ("Belle-Bellwether-" + name + ".pdf")
    c = canvas.Canvas(str(path), pagesize=pagesize, pageCompression=1, invariant=1)
    c.setTitle("Belle Bellwether | " + title)
    c.setAuthor("steph4n (steph4n-gh)")
    c.setSubject("Belle Bellwether | CC BY 4.0 | https://github.com/steph4n-gh/belle-bellwether")
    c.setCreator("Belle Bellwether")
    return c


# Each page or panel has its origin at the top left. Text positions use the baseline.
def rect(x, y, w, h, color, radius=0):
    c.setFillColor(ink(color))
    if radius:
        c.roundRect(x, -y - h, w, h, radius, stroke=0, fill=1)
    else:
        c.rect(x, -y - h, w, h, stroke=0, fill=1)


def line(x, y, x2, y2, color, thick=0.5):
    c.setStrokeColor(ink(color))
    c.setLineWidth(thick)
    c.line(x, -y, x2, -y2)


def label(copy, x, y, size=10, color=navy, font="Text", align="left", limit=None):
    if font == "Pixel":
        copy = copy.upper()
    if limit and fonts.stringWidth(copy, font, size) > limit + 0.1:
        raise ValueError(f"Overfull by {fonts.stringWidth(copy, font, size) - limit:.1f} pt: {copy}")
    c.setFillColor(ink(color))
    c.setFont(font, size)
    getattr(c, {"left": "drawString", "center": "drawCentredString", "right": "drawRightString"}[align])(
        x, -y, copy
    )


def pixel(copy, x, y, size, color=navy, align="left", limit=None, shadow=None):
    if shadow:
        label(copy, x, y + size * 0.105, size, shadow, "Pixel", align)
    label(copy, x, y, size, color, "Pixel", align, limit)


def para(copy, x, y, w, size=11, color=inkblue, leading=0, bold=False, limit=0):
    font = "Bold" if bold else "Text"
    line_height = leading or size * 1.36
    start = y
    words = []
    for word in copy.split():
        if words and fonts.stringWidth(" ".join(words + [word]), font, size) > w:
            label(" ".join(words), x, y, size, color, font, limit=w)
            words = []
            y += line_height
        words.append(word)
    label(" ".join(words), x, y, size, color, font, limit=w)
    if limit and y > start + (limit - 1) * line_height + 0.01:
        raise ValueError(f"Paragraph too long at {y}. {copy}")
    return y


def picture(path, x, y, w, h):
    # JPEG streams keep the many full-color screenshots compact in print.
    if "stills/" in path or Path(path).stem in {
        "Belle-Bellwether-Front",
        "valley",
        "pocket",
        "Preview",
        "cover",
        "finale",
    }:
        target = Path(work) / (Path(path).stem + ".jpg")
        if not target.exists():
            run(
                [
                    "ffmpeg",
                    "-loglevel",
                    "error",
                    "-i",
                    path,
                    "-frames:v",
                    "1",
                    "-q:v",
                    "2",
                    "-pix_fmt",
                    "yuvj444p",
                    str(target),
                ],
                check=True,
            )
        # Key the image by its content, independent of the temporary folder name.
        path = ImageReader(str(target))
    # Keep the smaller transparent sheets near 300 dpi. Reuse one image
    # per sheet in each PDF, including when several tiles appear together.
    elif w <= 204 and (path.startswith("site/cast-") or path.endswith(("bells.webp", "bellpets.webp"))):
        pixels = 480 if w <= 112 else 864
        target = Path(work) / (Path(path).stem + f"-{pixels}.webp")
        if not target.exists():
            run(
                [
                    "cwebp",
                    "-quiet",
                    "-lossless",
                    "-m",
                    "3",
                    "-resize",
                    str(pixels),
                    "0",
                    path,
                    "-o",
                    str(target),
                ],
                check=True,
            )
        path = ImageReader(str(target))
    c.drawImage(path, x, -y - h, w, h, mask="auto")


def clip(x, y, w, h):
    p = c.beginPath()
    p.rect(x, -y - h, w, h)
    c.clipPath(p, stroke=0)


def gradient(x, y, w, h, light, deep):
    c.saveState()
    clip(x, y, w, h)
    c.linearGradient(x, -y, x, -y - h, [ink(light), ink(deep)])
    c.restoreState()


def star(x, y, r=5, color=yellow):
    for fraction, sz in [(0.2, 1), (0.46, 0.46), (1, 0.2)]:
        rect(x - r * fraction, y - r * sz, 2 * r * fraction, 2 * r * sz, color)


def portrait(i, x, y, s):
    sheet = "abcdefghi"[(i // 10) * 3 + (i % 10) // 4]
    i %= 10
    c.saveState()
    clip(x, y, s, s)
    picture(f"site/cast-{sheet}.webp", x - s * (i % 2), y - s * ((i % 4) // 2), 2 * s, (1 if i >= 8 else 2) * s)
    c.restoreState()


def instrument(i, x, y, s):
    sheet = ("sunbells", "moonbells", "forgebells", "starbells", "waybells", "greatbells",
             "wild1", "wild2", "wild3", "wild4", "switchbells", "keybells1", "keybells2", "keybells3", "bellpets")[i // 4]
    c.saveState()
    # The tall Rose bell starts slightly above the horizontal midpoint.
    if i == 33:
        clip(x, y, s, s * .945)
    else:
        clip(x, y, s, s)
    picture(f"assets/{sheet}.webp", x - s * (i % 2), y - s * ((i % 4) // 2), 2 * s, 2 * s)
    c.restoreState()


def screen(shot, x, y, w, border=navy):
    h = w * 9 / 16
    rect(x - 2, y - 2, w + 4, h + 4, border, 3)
    picture("site/stills/" + shot + ".webp", x, y, w, h)
    return h


# Full-size wrap for a 14 mm spine DVD case.
side, spine, height = 129.5 * mm, 14 * mm, 183 * mm


def back():
    gradient(0, 0, side, height, "#332C88", navy)
    rect(0, 0, side, 5, yellow)
    for a, b, r in [(225, 35, 4), (301, 19, 5), (198, 75, 3), (337, 122, 5), (200, 120, 4), (344, 34, 2)]:
        star(a, b, r, teal if a % 2 else yellow)
    pixel("Make some", 20, 42, 24, white, shadow="#171155")
    pixel("Noise!", 20, 78, 35, yellow, shadow="#A5394F")
    para(
        "The Hush King stole the valley’s song. Belle has a trumpet, a pair of fast sneakers and a very loud idea.",
        20,
        102,
        178,
        10.8,
        white,
        13.7,
        limit=4,
    )
    portrait(27, 205, 7, 148)
    rect(0, 159, side, 4, "#8680FF")
    rect(0, 163, side, 289, "#131345")
    panels = [
        (
            "rail",
            "Ride the rhythm",
            "Grind a music staff, then dash into a chain of winged bells. Keep firing all the way across.",
            yellow,
        ),
        (
            "apple-door",
            "Secret rooms",
            "Ring a key bell and step through the arch. Grow a staircase, sail over gaps and build a gold rail.",
            teal,
        ),
        (
            "boss-4",
            "Go for the crown",
            "Break four guardians’ shields and bring the music home. Then take them all on in Boss Rush.",
            "#FF99D1",
        ),
    ]
    for i, (shot, title, body, color) in enumerate(panels):
        y = 177 + i * 92
        x = 20 if i == 1 else 180
        screen(shot, 209 if i == 1 else 20, y, 138, color)
        pixel(title, x, y + 16, 13.2, color, limit=170)
        para(body, x, y + 35, 168, 10.55, white, 13, limit=4)
    rect(0, 452, side, 33, yellow)
    for i, s in enumerate(["12 STAGES", "30 BELLES", "56 BELLS"]):
        pixel(s, (i + 0.5) * side / 3, 474, 11.7, dark, "center")
        if i:
            star(i * side / 3, 468, 4, "#DB5E2E")
    rect(0, 485, side, height - 485, dark)
    label(
        "1 PLAYER    /    WEB BROWSER    /    KEYBOARD, GAMEPAD OR TOUCH",
        side / 2,
        506,
        8.65,
        white,
        "Bold",
        "center",
        side - 22,
    )


def back_and_spine():
    back()
    rect(side, 0, spine, height, dark)
    rect(side + 2, 0, spine - 4, height, "#1C1859")
    picture("assets/belle.webp", side + 3, 15, spine - 6, spine - 6)
    c.saveState()
    c.translate(side + 11, -height / 2)
    c.rotate(-90)
    pixel("BELLE BELLWETHER", 0, 0, 21.2, yellow, "center", height - 114, "#AB344C")
    c.restoreState()
    star(side + spine / 2, height - 34, 9, teal)


def trim_marks(width, folds):
    # Marks are outside the finished art. Shorter marks indicate the two folds.
    for x, d in [(0, -1), (width, 1)]:
        for y, k in [(0, -1), (height, 1)]:
            line(x + d * 2, y, x + d * 12, y, navy)
            line(x, y + k * 2, x, y + k * 12, navy)
    for x in folds:
        for y, k in [(0, -1), (height, 1)]:
            line(x, y + k * 2, x, y + k * 8, gray)


def case():
    global c
    # Render the same back-panel artwork for the interactive 3D box.
    with TemporaryDirectory() as tmp:
        src = Path(tmp) / "back.pdf"
        c = canvas.Canvas(str(src), pagesize=(side, height), invariant=1)
        c.translate(0, height)
        back()
        c.save()
        run(
            ["pdftoppm", "-scale-to", "1560", "-png", "-singlefile", str(src), str(src.with_suffix(""))],
            check=True,
        )
        run(["cwebp", "-quiet", "-q", "94", str(src.with_suffix(".png")), "-o", "site/back.webp"], check=True)
    w, h = landscape(A4)
    c = book("Case", "Printable case insert", (w, h))
    width = side * 2 + spine
    l, t = (w - width) / 2, (h - height) / 2
    c.translate(l, h - t)
    back_and_spine()
    picture("extras/Belle-Bellwether-Front.png", side + spine, 0, side, height)
    trim_marks(width, (side, side + spine))
    label("BELLE BELLWETHER    /    CASE INSERT", 0, -17, 8.7, navy, "Bold")
    label("273 × 183 mm   /   14 mm spine", width, -17, 8.7, navy, "Bold", "right")
    label(
        "Print on A4 landscape at 100%. Trim to the outer marks. Fold at the two short marks.",
        width / 2,
        height + 21,
        9.4,
        gray,
        "Text",
        "center",
    )
    c.save()


wild_spots = [7, 6, 9, 9, 11, 11, 8, 9, 11, 9, 7, 9, 10, 10, 10, 6]
wild_sights = [
    "Bees trace a rainbow above the train.",
    "Sheep race past the turning sails.",
    "Five bells swing over the town.",
    "Lilies rise with the lanterns.",
    "Frogs sing from floating lily pads.",
    "Moths trace a figure eight.",
    "Watch a second tramline light up.",
    "Lightning dances over the tracks.",
    "Gold fountains rise from the forge.",
    "Comets streak past the spires.",
    "Golden ships join the fleet.",
    "Petals pour from the rose window.",
    "Dolphins dive between the boats.",
    "Fireworks fill the harbor.",
    "Green lights call in the express.",
    "Giant snowflakes spin over the pass.",
]

def world_bells(region):
    # Four stage bells, checkpoint, Great Bell, three Wild Bells and a race.
    return list(range(region * 4, region * 4 + 4)) + [region + 4 * i for i in range(4, 10)]


def stickers(paper=A4, folder=OUT):
    global c
    w, h = paper
    paper_name = "A4" if paper == A4 else "US Letter"
    c = book("Stickers", "Sticker sheets", paper, folder)
    for row in range(9):
        c.translate(0, h)
        pixel("Belle Bellwether", 31, 39, 20, navy)
        pixel(f"Sticker sheet {row + 1}", w - 31, 39, 14, blue, "right")
        line(31, 53, w - 31, 53, navy, 2)
        for i in range(8 if row >= 7 else 10 if row >= 3 else 12):
            col, line_no = i % 3, i // 3
            if row >= 7:
                line_no, col = i // 2, (i % 2) + 0.5
            elif row >= 3:
                # Each world gets one sheet in staggered rows of 3, 2, 3, 2.
                line_no = 2 * (i // 5) + (i % 5 >= 3)
                col = i % 5 if i % 5 < 3 else i % 5 - 2.5
            x = 115 + col * (w - 230) / 2
            y = 153 + line_no * 181 if paper == A4 else 144 + line_no * 170
            idx = row * 10 + i - 1
            if row >= 7:
                idx = 40 + 8*(row-7) + i
                accent = bell_colors[idx%4]
            elif row >= 3:
                idx = world_bells(row - 3)[i]
                accent = bell_colors[idx % 4] if idx < 16 else teal if idx < 20 else yellow if idx < 24 else bell_colors[(idx - 24) // 4]
            elif row and i in (0, 11):
                idx = 56 + 2 * (row - 1) + (i == 11)
                accent = bell_colors[idx % 4]
            else:
                accent = accents[idx] if 0 < i < 11 else yellow
            c.setDash(1.4, 2.2)
            c.setLineWidth(0.6)
            c.setStrokeColor(ink("#868EA7"))
            c.circle(x, -y, 81, stroke=1, fill=0)
            c.setDash()
            for radius, color in [(75, navy), (72.5, accent), (69.5, indigo)]:
                c.setFillColor(ink(color))
                c.circle(x, -y, radius, stroke=0, fill=1)
            for a, b, k in [
                (49, -34, 4),
                (-38, 35, 3),
                (-52, -23, 3),
                (20, -56, 2),
                (51, 25, 3),
                (-23, -52, 4),
            ]:
                star(x + a, y + b, k, accent)
            if row >= 3 or (row and i in (0, 11)):
                instrument(idx, x - 47, y - 60, 94)
                name = bells[idx]
                label_w = fonts.stringWidth(name, "Bold", 12.2) + 14
                rect(x - label_w / 2, y + 32, label_w, 21, navy, 5)
                label(name, x, y + 47, 12.2, accent, "Bold", "center", 116)
            elif i == 0:
                picture("assets/logo.webp", x - 66, y - 34, 132, 66)
                star(x, y + 45, 7, yellow)
                star(x, y - 47, 5, teal)
            elif i == 11:
                pixel("S", x, y + 20, 66, yellow, "center", 110, "#C64441")
                pixel("RANK", x, y + 47, 15, white, "center")
                star(x - 34, y - 28, 6, white)
                star(x + 37, y + 10, 5, teal)
            else:
                portrait(idx, x - 51, y - 62, 102)
                name = belles[idx].upper()
                label_w = fonts.stringWidth(name, "Pixel", 12) + 15
                rect(x - label_w / 2, y + 37, label_w, 21, navy, 5)
                pixel(name, x, y + 53, 12, accent, "center")
        line(31, h - 48, w - 31, h - 48, navy, 1.4)
        label(
            f"Print at 100% on {paper_name} adhesive paper. Cut along each dotted circle.",
            w / 2,
            h - 26,
            10,
            gray,
            "Text",
            "center",
        )
        c.showPage()
    c.save()


# Pocket booklet. Each group of four pages makes one folded sheet.
W, H = 120 * mm, 174 * mm
m = 22
width = W - 2 * m
booklet_pages = 56


def cover():
    c.translate(0, H)
    picture("site/pocket.webp", 0, 0, W, H)
    picture("assets/logo.webp", 22, 11, W - 44, (W - 44) / 2)
    rect(63, 160, W - 126, 26, dark, 5)
    pixel("Instruction booklet", W / 2, 178, 12, yellow, "center", W - 140)
    c.showPage()


def page(n, series, title, night=False):
    c.bookmarkPage("p" + str(n))
    c.addOutlineEntry(f"{n:02}   {title}", "p" + str(n))
    c.translate(0, H)
    rect(0, 0, W, H, navy if night else cream)
    rect(0, 0, W, 29, dark if night else navy)
    rect(0, 29, W, 3, yellow)
    star(m + 3, 14, 4, yellow)
    pixel(series, m + 14, 18, 9.5, white, limit=180)
    pixel("Belle Bellwether", W - m, 18, 8.4, teal, "right")
    size = min(24, width / fonts.stringWidth(title.upper(), "Pixel", 1))
    pixel(
        title, m, 68, size, yellow if night else navy, limit=width, shadow=("#A73552" if night else "#DDD8CA")
    )
    line(m, H - 28, W - m, H - 28, indigo if night else "#C2BAD8", 0.9)
    label("PLAYER’S MANUAL", m, H - 13, 7.9, lilac if night else gray, "Bold")
    pixel(f"{n:02}", W - m, H - 11, 11, yellow if night else blue, "right")


def section(title, copy, y, rows=3, night=False):
    label(title, m, y, 12.3, teal if night else blue, "Bold", limit=width)
    return para(copy, m, y + 16, width, 10.75, white if night else inkblue, 14.1, limit=rows)


def banner(text, y, color=navy):
    rect(m, y, width, 31, color, 4)
    star(m + 14, y + 15, 4, yellow)
    label(text, m + 26, y + 19.5, 10.1, white, "Bold", limit=width - 35)


def table(rows, top, row_height, xsplit, size=10.4):
    for i, (a, b) in enumerate(rows):
        y = top + i * row_height
        if i % 2 == 0:
            rect(m, y, width, row_height, "#EFEAD9")
        label(a, m + 7, y + row_height / 2 + 3.45, size, navy, "Bold", limit=xsplit - 10)
        label(b, m + xsplit + 4, y + row_height / 2 + 3.45, size, inkblue, "Text", limit=width - xsplit - 9)
    return top + len(rows) * row_height


def introduction():
    page(2, "Welcome", "In this booklet", True)
    para(
        "A long time ago, the bells of Chime Valley played from sunrise to sunset. Then one morning Belle woke up halfway through a song. The next note never came.",
        m,
        98,
        width,
        11.5,
        white,
        15.75,
        limit=4,
    )
    para(
        "The Hush King has taken the music to Starfall Spire. Give him a wake-up call.",
        m,
        161,
        width,
        11.5,
        yellow,
        15.75,
        True,
        limit=3,
    )
    for i, (n, title) in enumerate(
        [
            (3, "First run"),
            (4, "Controls"),
            (6, "Speed tricks"),
            (8, "Build a choir"),
            (10, "Stage bells"),
            (14, "Piano bridges"),
            (15, "Bell Tower"),
            (16, "Bell Run"),
            (17, "Pick a trio"),
            (18, "Row one"),
            (23, "Row two"),
            (28, "Row three"),
            (33, "Pair tactics"),
            (35, "Guardians"),
            (36, "World guide"),
            (44, "Race records"),
            (45, "Ranks & scores"),
            (46, "The jukebox"),
            (47, "Saving & help"),
            (48, "Wild bells"),
            (52, "Secret rooms"),
        ]
    ):
        y = 202 + 12.7 * i
        pixel(f"{n:02}", m, y, 10, teal)
        label(title, m + 27, y, 11, white, "Bold")
        c.linkRect("Go to " + title, "p" + str(n), (m, -y - 3, m + 120, -y + 10), relative=1, thickness=0)
    star(229, 235, 7, yellow)
    star(185, 370, 5, teal)
    star(288, 401, 4, yellow)
    star(299, 231, 3, teal)
    portrait(0, 148, 249, 174)
    label("A game by @steph4n", 234, 444, 11.5, yellow, "Bold", "center")
    label("github.com/steph4n-gh", 234, 460, 9.5, white, "Text", "center")
    c.linkURL("https://github.com/steph4n-gh/belle-bellwether", (173, -464, 295, -431), relative=1)
    c.showPage()

    page(3, "Start here", "First run")
    screen("stage-1", m, 87, width)
    section(
        "1   Pick a Belle",
        "Choose a portrait and select Start Game. Head right until you reach the great bell. Every third stage ends with a guardian.",
        279,
    )
    section(
        "2   Keep shooting as you turn",
        "Hold D and J. Switch to A without lifting J to back away and keep firing at your target. Press Q for Auto Fire.",
        345,
    )
    section(
        "3   Find your first bell",
        "In Morning Glory, hold Space at the end of the first short row of notes. Land on the ledge above the path. You have a second jump to fix the landing.",
        405,
    )
    c.showPage()

    page(4, "Controls", "Keys & mouse")
    table(
        [
            ("Run", "A / D or Left / Right"),
            ("Jump twice", "Space, W, Up or Z"),
            ("Fall faster", "Hold S or Down"),
            ("Drop through", "Down + jump on a floating ledge"),
            ("Fire", "J or X   •   Hold to track"),
            ("Auto Fire", "Q"),
            ("Dash", "K, Shift or C"),
            ("Ring", "L, E or V"),
            ("Swap / rotate", "R / T"),
            ("Pick in your row", "Number row 1 through 0"),
            ("Pause / resume", "Esc or P"),
            ("Menus", "Arrows and Enter"),
            ("Mute / fullscreen", "M / F"),
        ],
        85,
        19.6,
        108,
    )
    section("Aim with the mouse", "Hold the left button and point to aim. Right-click to dash.", 363, 2)
    section(
        "Make the keys yours",
        "In Settings, choose Keyboard. Select an action and tap the new key. If it belongs to another action, the two primary keys swap.",
        409,
        3,
    )
    c.showPage()

    page(5, "Controls", "Pad & touch")
    table(
        [
            ("Move", "Left stick or D-pad"),
            ("Jump twice", "A"),
            ("Fall / drop through", "Hold down / down + A"),
            ("Fire", "X, right bumper or right trigger"),
            ("Auto Fire", "Select / View"),
            ("Dash", "B, left bumper or left trigger"),
            ("Ring", "Y"),
            ("Swap / rotate", "Click left stick / D-pad up"),
            ("Next Belle", "Click the right stick"),
            ("Pause / resume", "Start"),
            ("Menus", "D-pad and A"),
        ],
        85,
        18.8,
        114,
    )
    section(
        "Touchscreen",
        "Play sideways. Slide to steer. Tap Auto or hold Fire. Use the up arrow to jump, the double chevron to dash and the bell to ring. Tap Swap to trade places or Next to rotate your trio.",
        314,
        4,
    )
    section(
        "Extra Hearts",
        "Turn this on in Settings for eight hearts and longer protection after a hit. You can also switch off Shake + Flash.",
        399,
        3,
    )
    c.showPage()

    page(6, "Speed tricks", "Take flight")
    section(
        "Pick the height",
        "Tap jump to hop. Hold to climb. Jump again in the air for extra height, or save the second jump to correct a landing.",
        102,
    )
    section(
        "Long jump",
        "Run while pressing jump and dash together. Either can come first. Try Space + K while holding D to sail across a wide gap.",
        168,
    )
    section(
        "Skip",
        "Jump again as you land while holding your direction. The extra burst of speed carries into the next jump.",
        234,
    )
    rect(m, 293, width, 159, indigo, 6)
    portrait(7, m + 2, 305, 136)
    pixel("Zest's drill", m + 142, 322, 13.5, yellow, limit=147)
    para(
        "Press 8 to pick Zest. Run with D and fire with J. Long jump, then skip at the next landing. Watch her slices speed up as she accelerates.",
        m + 142,
        344,
        140,
        10.6,
        white,
        14,
        limit=8,
    )
    c.showPage()

    page(7, "Speed tricks", "Rail to sky")
    screen("rail", m, 87, width)
    section(
        "Grind the staff",
        "Land on a curved music staff. Ride it to the end for a launch, or jump early to choose your exit. Grinding restores your dash.",
        279,
    )
    section(
        "Ride the sky",
        "Dash toward a blue winged bell to ride the chain. Keep shooting as you fly. Jump to leave early or steer back to cancel.",
        345,
    )
    section(
        "Control the descent",
        "Hold down to fall faster. To dash straight across in midair, let go of jump before dashing.",
        411,
    )
    c.showPage()


# Pages 8–35
skills = [
    "Rapid fire",
    "Chain spark",
    "Petal spread",
    "Bass pierce",
    "Fire splash",
    "Freeze & shatter",
    "Vinyl return",
    "Speed slice",
    "Twin comets",
    "Dash double",
    "Bubble guard",
    "Bee chase",
    "Moonfall",
    "Sunflower",
    "Third wave",
    "Windup gears",
    "Hot trio",
    "Cat pounce",
    "Refraction",
    "Super bounce",
    "Halo guard",
    "Power chord",
    "Sticky mochi",
    "Drum stomp",
    "Crescendo",
    "Leaf dance",
    "Thunder jump",
    "More cowbell",
    "Gravity well",
    "Mirror ball",
]
tips = [
    "Try her first. Hold fire as you run away from a charging enemy. She’ll keep shooting behind her.",
    "Use your first hit to reach the next enemy around it. A tight swarm is your best target.",
    "Stand back to cover several lanes. Move close to a guardian to land all three petals.",
    "Stay low and let the ground enemies line up before firing through the whole row.",
    "Hit the middle of a cluster. The burst catches enemies above and below your line of fire.",
    "Freeze a foe, then hit it again to shatter it. Touching a frozen enemy also breaks the ice.",
    "Step aside after you throw. The disc follows you home and can block an incoming orb on its return.",
    "Keep running. At speed, your slices fire faster and cut straight through enemies.",
    "Her second comet can find a second target. Try her when threats arrive from both sides.",
    "Dash past a group to leave a firing double behind. Turn back and catch the group between you.",
    "Each bubble catches one incoming orb. Aim at the orb to turn the bubble into a bigger, stronger shot.",
    "Two bees curve in from different angles. When one drops a foe, the other can chase the next.",
    "A direct hit calls down a second crescent from above. Aim high to catch a foe underneath.",
    "Hits grow sunflowers. Each one fires up to two seeds at passing foes, even after you swap.",
    "Two drops, then a wave. The third shot rolls through enemies and clears orbs in its path.",
    "Hold fire. The gears speed up with each shot. The sixth gear and all that follow can pierce.",
    "Tap once for three quick chilies. The last one deals double damage. Hold fire to repeat.",
    "Claws hit harder up close. Dash into the pack to send three more claws ahead of you.",
    "On impact, the crystal splits into three shards. The middle one aims for a different enemy.",
    "Striped balls skip off ledges. Jump or double jump to drop another ball onto the path below.",
    "Fire through incoming red orbs to grow the halo. Each catch adds one damage, up to six.",
    "Hold fire for four beats. The last is a wide piercing chord that hits for four.",
    "Rice cakes cling for a fifth of a second, then burst and splash jam over nearby foes.",
    "Land hard to send two beats racing along the ground. A Bell Drop makes both stronger.",
    "Keep firing. The fifth beat splits into a five-note fan that curls back toward a tracked foe.",
    "A pair of leaves weave past each other. Both can pass through a whole line of foes.",
    "A double jump strikes a nearby target from above for three extra damage.",
    "Spinning cowbells hit for three damage each. Every hit adds four extra points to your Ring meter.",
    "A gravity well hangs where your shot hit. It swallows red orbs, charges Ring and collapses.",
    "A mirror ball can bounce from one foe to two more. Aim for a group to get the most out of each shot.",
]


def festival():
    for world, (title, levels) in enumerate(routes):
        page(10 + world, f"Stage bells   /   0{world + 1}", title, True)
        label("Run into a bell, shoot it or use Ring nearby.", m, 91, 11, white, "Bold")
        for j, tip in enumerate(
            (
                "Land on top. Hold jump to spring higher.",
                "Hit nearby foes and turn red orbs into notes.",
                "Refresh dash and air jump. Touch to speed up.",
                pet_actions[world],
            )
        ):
            y = 102 + j * 47
            i = world * 4 + j
            rect(m, y, width, 43, indigo, 5)
            instrument(i, m + 5, y + 1, 41)
            label(bells[i], m + 54, y + 17, 12.4, white, "Bold", limit=143)
            if j == 3:
                instrument(56 + world, W - m - 41, y + 2, 38)
            pixel(actions[j], W - m - (47 if j == 3 else 8), y + 17, 9.7, bell_colors[j], "right")
            label(tip, m + 54, y + 33, 10.15, lilac, limit=width - 60)
        pixel("Route", m, 311, 11, yellow)
        for j, name in enumerate(actions):
            label(name, m + 125 + j * 48, 311, 10, bell_colors[j], "Bold", "center", 45)
        for n, (stage, _) in enumerate(levels):
            y = 330 + n * 17
            line(m, y - 12, W - m, y - 12, "#454578")
            label(stage, m, y, 10.5, white, "Bold", limit=101)
            for j, value in enumerate(markers[world * 3 + n]):
                label(f"{value}%", m + 125 + j * 48, y, 10.3, white, "Text", "center")
        clue = (
            "Pause for a map. Finish each stage to save your finds.",
            "Jump at the start of Silk and Shadow for the bowl.",
            "In Copper Express, boost and jump at the fourth note.",
            "Pause for a map. Finish each stage to save your finds.",
        )[world]
        label(clue, m, 382, 10, lilac, limit=width)
        rect(m, 394, width, 58, dark, 6)
        instrument(16 + world, m + 4, 397, 52)
        instrument(20 + world, W - m - 55, 398, 50)
        label(
            bells[16 + world] + "   /   " + bells[20 + world],
            W / 2,
            411,
            11.2,
            yellow,
            "Bold",
            "center",
            width - 110,
        )
        label("Checkpoints restore one heart.", W / 2, 428, 10, white, "Text", "center", width - 110)
        label("Find all 12 to play the Great Bell.", W / 2, 441, 10, white, "Text", "center", width - 110)
        c.showPage()

    page(14, "Stage bells", "Piano bridges")
    screen("piano", m, 85, width)
    section(
        "Play the path into place",
        "Four little handbells hang over each of the last two gaps in every stage. Ring any one to lay a piano across the gap. Keep running as the keys light up.",
        277,
    )
    section(
        "Listen for the melody",
        "Each bridge earns 400 points and 16 Ring charge. The two bridges play the two halves of a tune. You’ll hear it again in the Bell Tower.",
        343,
    )
    section(
        "Start a Bell Parade",
        "Each new stage instrument pays 250 points. Get all four in one visit for 2,000 extra points, a heart and eight seconds with Chirp, Jelly, Click and Wisp.",
        409,
    )
    c.showPage()

    page(15, "Stage bells", "Bell Tower", True)
    screen("tower", m, 85, width, teal)
    section(
        "Play all four",
        "Tap a bell or use A S D F or 1 2 3 4. On a pad, use the left bumper, left trigger, right trigger and right bumper. Change sets with Q and E.",
        277,
        3,
        True,
    )
    section(
        "Build a loop",
        "Press Space to loop your last eight strikes. Play along. Stop with Space. Press C to save the tune for checkpoints or again to restore the original bells.",
        343,
        3,
        True,
    )
    section(
        "Echo Game",
        "Press R. Copy the lit bells in two groups of four, then play all eight from memory. Space repeats a phrase. Each of the twelve songs earns a star.",
        409,
        3,
        True,
    )
    c.showPage()

    page(16, "Stage bells", "Bell Run")
    screen("bell-run", m, 85, width)
    section(
        "Four worlds, one sprint",
        "Choose Bell Run on the title screen. Ring 16 instruments on the way to the finish. Look for eight piano bridges, six sky bells and three gold bells.",
        277,
    )
    section(
        "Try a running start",
        "Move or fire to start the clock. Hop onto the desk bell. Hold jump as you land to cross the road, then dash toward the blue sky bells.",
        343,
    )
    section(
        "Beat your record",
        "More instruments win. Time breaks a tie. Your campaign collection stays separate. Watch the 16-bell route on the website, then try to beat 29.37 seconds.",
        409,
    )
    c.showPage()


def choir():
    page(8, "The choir", "Ring out")
    picture("Preview.webp", m, 85, width, width * 9 / 16)
    section(
        "Fill the turquoise meter",
        "Pick up gold notes or hit enemies to charge your Ring. When it’s full, press L to clear nearby shots and hurt enemies. Shoot a hanging chime for a smaller blast.",
        277,
        3,
    )
    section(
        "Collect three gold bells",
        "The first two bring in your partners. Each refreshes your dash and air jump and draws in more notes. The third adds a shield for one hit.",
        343,
        3,
    )
    section(
        "Full Choir",
        "Ring with all three bells. For four seconds, the unlocked Belles circle you, block shots and halve your dash cooldown.",
        409,
        3,
    )
    c.showPage()

    page(9, "The choir", "In a fight")
    section(
        "Parry",
        "Dash through an incoming shot to send it back. Dash through a small enemy to refresh your dash and air jump. Jump on one to bounce.",
        100,
    )
    section(
        "Bell Drop",
        "Hold down and dash in the air. The landing blasts nearby enemies and shots. Hold jump through impact to rebound with a fresh air jump.",
        167,
    )
    section(
        "Rescue",
        "A fall costs a heart, even with a shield. Keep steering to bounce back with a winged Belle, or let go to return to solid ground.",
        234,
    )
    rect(m, 295, width, 157, navy, 6)
    pixel("Power-ups", m + 14, 321, 14, yellow)
    label(
        "Eleven seconds each. Switch Belles to experiment.", m + 14, 339, 10.6, white, "Text", limit=width - 24
    )
    for i, (color, name, desc) in enumerate(
        [
            ("#FF94CF", "Triple Chord", "Adds two side shots."),
            (teal, "Seeking Echo", "Steers shots toward a foe."),
            ("#FFAE65", "Piercing Bolt", "Hits harder and pierces foes."),
        ]
    ):
        y = 366 + 32 * i
        star(m + 17, y - 4, 6, color)
        label(name, m + 31, y, 10.65, color, "Bold")
        label(desc, m + 124, y, 10.4, white, "Text", limit=width - 129)
    c.showPage()

    festival()
    page(17, "The roster", "Pick a trio")
    screen("lineup", m, 85, width)
    section(
        "One from each row",
        "Your last pick leads. Gold bells bring in your turquoise partner first and your pink partner second. Pause to change picks or see the stage bells on the left.",
        277,
    )
    section(
        "Switch while running",
        "Hold D and J. Tap R to swap or T to bring your third Belle up front. Keep your speed, aim and power-ups. Keys 1 through 0 switch Belles within the active row.",
        343,
    )
    section(
        "Try Soundcheck",
        "Both partners fire beside you from the start. Try swapping from a defensive shot to a big attack. Your hearts are safe and Ring recharges on its own.",
        409,
    )
    c.showPage()

    for pair in range(15):
        page(
            18 + pair,
            "The roster   /   Row " + ("one", "two", "three")[pair // 5],
            [
                "First voices",
                "Crowd control",
                "Fire & ice",
                "In motion",
                "Secret stars",
                "In the air",
                "Moon garden",
                "Surf & steel",
                "Hot pursuit",
                "Light & spring",
                "Halo & chord",
                "Sticky beats",
                "Autumn song",
                "Storm bells",
                "Cosmic dance",
            ][pair],
            True,
        )
        for row in range(2):
            i = pair * 2 + row
            y = 89 + row * 182
            color = accents[i]
            x = m if row else m + 143
            if row == 1:
                line(m, y - 13, W - m, y - 13, "#454578", 1)
            artx = W - m - 137 if row else m - 4
            star(artx + 119, y + 19, 5, color)
            star(artx + 15, y + 127, 4, teal)
            portrait(i, artx, y + 5, 143)
            rect(x, y + 3, 43, 17, color, 3)
            pixel("KEY " + str((i + 1) % 10), x + 21.5, y + 15, 8, navy, "center")
            pixel(belles[i], x, y + 47, 19, color, limit=151)
            label(skills[i], x, y + 66, 11.7, white, "Bold")
            para(tips[i], x, y + 85, 151, 10.7, lilac, 14, limit=5)
        notes = [
            "Switch on the title screen or from Pause.",
            "Tap a number to switch while running.",
            "Keep your hearts, powers and companions.",
            "Start a race with any unlocked Belle.",
            "Stella needs 36 bells. Tempo needs 4 race wins.",
            "Press T to bring your third Belle to the front.",
            "Try a moon and a sunflower in the same fight.",
            "Hold fire to build up a wave or wind up a gear.",
            "Dash down in the air to aim Sable’s claws below.",
            "Click the left stick or tap Swap by your hearts.",
            "Try Roxy’s chord behind Clara’s halo.",
            "Jump above sticky foes and drop with Bongo.",
            "Try these two together over a piano bridge.",
            "Ring a cowbell with a cowbell.",
            "See both attacks at once in Soundcheck.",
        ]
        banner(notes[pair], 424, "#302C71")
        c.showPage()

    pairs = [
        [
            6,
            13,
            "Riff + Fern",
            "Hit with Fern. Swap to Riff and throw a record. The flower keeps firing while the disc flies back to you.",
        ],
        [
            5,
            17,
            "Pearl + Sable",
            "Freeze the front of the pack. Switch to Sable and dash through the ice to launch claws at the foes behind it.",
        ],
        [
            7,
            19,
            "Zest + Pogo",
            "Use Zest on the ground. Swap as you take off to drop a ball on each jump. Go back to Zest on the rail.",
        ],
        [
            1,
            10,
            "Bluebell + Pip",
            "Use Pip to catch a red orb. Swap to Bluebell. The charged bubble keeps going as sparks jump through the pack.",
        ],
        [
            2,
            14,
            "Rosie + Marina",
            "Sweep the bridge with Marina’s third shot. Move close with Rosie and land all three petals on one target.",
        ],
        [
            9,
            15,
            "Tempo + Tinker",
            "Dash with Tempo, then switch to Tinker. Let the double cover you as you wind up a stream of piercing gears.",
        ],
    ]
    for side in range(2):
        page(33 + side, "Duets", ["On the move", "In a crowd"][side])
        for j in range(3):
            a, b, title, tip = pairs[3 * side + j]
            y = 89 + j * 121
            rect(m, y, width, 110, navy, 6)
            star(m + 23, y + 78, 5, teal)
            star(m + 87, y + 19, 5, yellow)
            portrait(a, m + 7, y + 8, 61)
            portrait(b, m + 43, y + 43, 61)
            label(title, m + 115, y + 24, 13.5, yellow, "Bold", limit=width - 123)
            para(tip, m + 115, y + 43, width - 126, 10.4, white, 13.5, limit=5)
        c.showPage()

    page(35, "Showdowns", "Break the shield")
    screen("guard", m, 87, width)
    section(
        "Read the beat",
        "Guardians wind up for two beats before attacking. When one reaches half health, a shield goes up. Stop firing for a moment and look for the marked bells.",
        279,
        3,
    )
    section(
        "Touch every marked bell",
        "Each one restores your dash and air jump. The last one breaks the shield and clears incoming shots. These bells don’t count toward Stella.",
        345,
        3,
    )
    section(
        "Boss Rush",
        "Finish Midnight Toll to unlock all four fights on one life bar. You start with a full Ring meter and regain up to two hearts between rounds.",
        411,
        3,
    )
    c.showPage()


# One route card and one guardian profile per world.
routes = [
    [
        "Chime Valley",
        [
            ["Morning Glory", ["4%  First notes", "58%  Spring", "84%  High shelf"]],
            ["Windmill Run", ["21%  Bridge", "61%  Twin chimes", "87%  Updraft"]],
            ["Alarm Above", ["5%  Two ledges", "36%  Spring", "74%  Orchard"]],
        ],
    ],
    [
        "Moonlit Grove",
        [
            ["Firefly Hollow", ["12%  Fading pair", "55%  Tall lift", "78%  Spike bed"]],
            ["Vanishing Trail", ["11%  Bat swarm", "47%  Star rain", "86%  Spring"]],
            ["Silk and Shadow", ["5%  Three chimes", "46%  Swarm", "79%  Bounce"]],
        ],
    ],
    [
        "Brassworks",
        [
            ["Copper Express", ["11%  Fire jets", "43%  Third lift", "74%  Saws"]],
            ["Overtime", ["17%  Twin saws", "57%  Laser lift", "81%  Third lift"]],
            ["Furnace Beat", ["14%  Fire jet", "56%  Laser lift", "80%  Spike bed"]],
        ],
    ],
    [
        "Starfall Spire",
        [
            ["Cloud Cathedral", ["17%  Star wind", "54%  High shelf", "81%  Three chimes"]],
            ["The Last Ascent", ["15%  Star wind", "49%  Bounce", "87%  Laser lift"]],
            ["Midnight Toll", ["11%  Star wind", "37%  Star rain", "81%  Laser lift"]],
        ],
    ],
]
guardians = [
    [
        "Baron Tick",
        "The clock spits twelve cogs. The four on the main axes travel faster, so aim for a diagonal gap. When he lines up a charge, wait for him to commit before jumping.",
        "Touch the single low bell on the far side. His next attack is a rush.",
    ],
    [
        "Madame Luna",
        "Her petals curl in opposite directions. Step between the arcs and watch the vertical lines that mark falling stars.",
        "Tag the high bell on your side first. Use the refreshed dash to reach the low one across the room.",
    ],
    [
        "Major Brass",
        "He targets where you stand as he rises. Move clear, then jump as he hits the floor to dodge the rolling cogs. His second set travels higher.",
        "Both bells hang high. Use the air jump the first bell gives you to cross to the other.",
    ],
    [
        "The Hush King",
        "Find the opening in his wall of notes before it starts moving. The gap rises in the second half of the fight. Keep your second jump for the correction.",
        "Hit the low middle bell between the two high ones. Each bell restores your dash.",
    ],
]
soloists = [
    (
        "Buzzbell",
        "Watch for the red pulse before the dive. Jump over the flight path and keep firing behind you.",
    ),
    ("Jinx", "The nine-shot circle rotates between bursts. Slip through a gap and move before the next one."),
    (
        "Rivet",
        "A three-shot fan hides a fast downward shot. Keep your distance and avoid standing directly below.",
    ),
    (
        "Sir Sleet",
        "The falling stars target the path ahead. Watch the red lines, then slow down or dash past them.",
    ),
]
boss_frames = [(8, 53, 591, 479), (607, 7, 646, 547), (0, 586, 576, 647), (586, 559, 668, 690)]
solo_frames = [(19, 21, 597, 586), (622, 21, 607, 587), (47, 632, 509, 610), (604, 641, 623, 602)]


def opponent(i, x, y, size, boss):
    sx, sy, sw, sh = (boss_frames if boss else solo_frames)[i]
    ratio = size / max(sw, sh)
    l, t = x + (size - sw * ratio) / 2, y + (size - sh * ratio) / 2
    c.saveState()
    clip(l, t, sw * ratio, sh * ratio)
    picture(
        "assets/" + ("bosses" if boss else "soloists") + ".webp",
        l - sx * ratio,
        t - sy * ratio,
        1254 * ratio,
        1254 * ratio,
    )
    c.restoreState()


def worlds():
    for i, (name, stages) in enumerate(routes):
        page(36 + i * 2, "World 0" + str(i + 1), name)
        screen("stage-" + str(i * 3 + 1), m, 86, width)
        pixel("Gold bell log", m, 282, 14, blue)
        para(
            "Match each hint to the progress bar. Finish a stage to save new bells, then tick them off here.",
            m,
            301,
            width,
            10.5,
            gray,
            13.5,
            limit=2,
        )
        for j, (stage, clues) in enumerate(stages):
            y = 338 + 50 * j
            pixel(f"{i + 1}-{j + 1}", m, y, 11, red)
            label(stage, m + 35, y, 12, navy, "Bold")
            for k, hint in enumerate(clues):
                x = m + k * 101
                rect(x, y + 10, 9, 9, gray)
                rect(x + 1.35, y + 11.35, 6.3, 6.3, white)
                label(hint, x + 13, y + 18.2, 9.2, inkblue, "Text", limit=84)
            if j != 2:
                line(m, y + 28, W - m, y + 28, "#D8D0BA")
        c.showPage()

        title, avoid, shield = guardians[i]
        page(37 + i * 2, "Guardian 0" + str(i + 1), title, True)
        opponent(i, m, 85, 120, True)
        pixel("Watch out", m + 136, 103, 12.5, teal)
        para(avoid, m + 136, 123, width - 136, 10.7, white, 14, limit=8)
        rect(m, 223, width, 86, "#2B2865", 6)
        pixel("Shield break", m + 14, 246, 12, yellow)
        para(shield, m + 14, 264, width - 28, 10.9, white, 14, limit=3)
        solo, tip = soloists[i]
        pixel("Soloist", m, 337, 10.5, teal)
        label(solo, m, 358, 16, white, "Bold")
        para(tip, m, 377, 194, 10.7, lilac, 14, limit=4)
        opponent(i, W - m - 90, 326, 90, False)
        label(
            "Outrun the soloist to escape. Win the duel for a shield.", m, 450, 10, yellow, "Bold", limit=width
        )
        c.showPage()


races = [
    ["Citrus Coast", "Zest", "00:21.96"],
    ["Neon Narrows", "Riff", "00:23.03"],
    ["Boiler Bend", "Ember", "00:22.00"],
    ["Aurora Pass", "Pearl", "00:25.43"],
]
tracks = [
    ["Sunbeam Strut", 146],
    ["Lantern Flight", 169],
    ["Hot Rivets", 158],
    ["Cathedral Sky", 142],
    ["Tick Tock Swing", 168],
    ["Wings After Dark", 176],
    ["Scrap Metal", 171],
    ["King of Quiet", 158],
    ["Citrus Sprint", 159],
    ["Neon Nocturne", 149],
    ["Redline", 166],
    ["Glacier Glide", 174],
    ["Belle Bellwether", 138],
    ["The Valley Rings", 112],
    ["Bell Street Shuffle", 156],
    ["Applejack Stomp", 132], ["Dew on Velvet", 112], ["Switchyard Slide", 154], ["Gilded Wings", 144],
]


def encore():
    page(44, "Time trials", "Race records")
    screen("race-1", m, 86, width)
    para(
        "Choose Races on the title screen. Beat the recorded run on each course to earn Tempo. The clock keeps running through falls and checkpoint restarts.",
        m,
        273,
        width,
        10.75,
        inkblue,
        14.1,
        limit=3,
    )
    for x, name in [(m, "Course"), (m + 104, "Rival"), (m + 166, "Target"), (m + 236, "Best")]:
        label(name, x, 329, 10, blue, "Bold")
    for i, (course, rival, target) in enumerate(races):
        y = 351 + 21 * i
        label(course, m, y, 10.6, navy, "Bold")
        label(rival, m + 104, y, 10.6)
        label(target, m + 166, y, 10.4)
        line(m + 236, y + 2, W - m, y + 2, gray, 0.8)
    para(
        "Gold bells give you speed. Checkpoints show the gap. You need a faster time to win, even if the clocks look tied.",
        m,
        437,
        width,
        10.35,
        gray,
        13.4,
        limit=2,
    )
    c.showPage()

    page(45, "Score attack", "Chase an S")
    para(
        "Your best rank, score and time can come from different runs. Each rank depends on a single finish.",
        m,
        99,
        width,
        11,
        inkblue,
        14.6,
        limit=3,
    )
    ranks = [
        "Collect all three bells and lose no hearts along the way.",
        "Get all three bells, or collect two without running out of hearts.",
        "Get at least one bell, or finish without running out of hearts.",
        "Finish after a respawn without collecting any bells.",
    ]
    for i, desc in enumerate(ranks):
        y = 142 + 46 * i
        rect(m, y, 35, 35, navy if i == 0 else indigo, 5)
        pixel("SABC"[i], m + 17.5, y + 25, 19, yellow if i == 0 else white, "center")
        para(desc, m + 49, y + 13, width - 49, 10.9, inkblue, 14.5, limit=2)
    section(
        "Build the combo",
        "Defeat enemies within 2.4 seconds of each other to raise your multiplier, up to five. Losing a heart breaks the chain.",
        350,
        3,
    )
    section(
        "Finish bonuses",
        "Each bell adds 1,500 points. A run without a hit adds 2,500. A quick finish can add up to 10,000 more.",
        417,
        3,
    )
    c.showPage()

    page(46, "Soundtrack", "The jukebox", True)
    picture("assets/cover.webp", m, 88, 112, 112)
    label("Pick a track", m + 128, 105, 13.2, yellow, "Bold")
    para(
        "Open Jukebox on the title screen. Use left and right to change tracks. Loop One repeats a song. Loop All plays the whole album.",
        m + 128,
        125,
        width - 128,
        10.6,
        white,
        13.8,
        limit=6,
    )
    for i, (title, tempo) in enumerate(tracks):
        y = 219 + i * 13
        pixel(f"{i + 1:02}", m, y, 9.4, teal)
        label(title, m + 30, y, 10.4, white, "Bold")
        group = (
            "World"
            if i < 4
            else "Guardian"
            if i < 8
            else "Race"
            if i < 12
            else "Title"
            if i == 12
            else "Finale"
            if i == 13
            else "Bell Run" if i==14 else "Vault"
        )
        label(group, m + 173, y, 9.5, lilac)
        label(f"{tempo} BPM", W - m, y, 9.4, yellow, "Bold", "right")
    c.showPage()

    page(47, "Reference", "Saving & help")
    section(
        "Where does the game save?",
        "The browser stores progress, records, unlocks, settings and your trio. Use the same browser profile and file or website address. Private tabs or blocked storage can prevent saving.",
        100,
        4,
    )
    section(
        "How do I resume?",
        "Choose Continue for the next unlocked stage. Level Select shows earlier stages, best times and collected bells. Checkpoints last for this attempt only.",
        184,
        3,
    )
    section(
        "Can I play offline?",
        "Unzip the Complete Edition and open Belle-Bellwether.html in your browser. Everything you need to play is in that file. It may have a separate save from the website.",
        250,
        4,
    )
    section(
        "No sound?",
        "Press a key or tap the game. M toggles mute. In Settings or Jukebox, adjust music and sound effects separately with the left and right arrows.",
        334,
        3,
    )
    section(
        "Can I play with one hand?",
        "Turn on Auto Fire. Use A and D to run, W to jump, S to drop, Shift to dash and E to ring.",
        407,
        3,
    )
    c.showPage()

    # The four field pages keep the same map order as the game.
    for world, (name, stages) in enumerate(routes):
        page(48 + world, "Wild bells   /   " + str(world + 1), name, True)
        shot = ("wild-0", "night", "wild-7", "snow")[world]
        screen(shot, m, 83, width, teal)
        hint = [
            "Shoot, touch or Ring the winged bell. Run right and catch eight little bells in seven seconds. Missed one? Circle back and try again.",
            "Catch eight for 2,500 points and a Wild Star. The bells fly home. Ring one at the Lookout to hear your quartet answer.",
            "Pause for directions. Bell Run has four more flocks at 4%, 28%, 52% and 77%. Each can earn the star for a world’s first stage.",
            "Press O on the title screen for Lookout. Use the arrows to travel, Space to ring and T to tour all 16 scenes.",
        ][world]
        para(hint, m, 268, width, 10.45, white, 12.2, limit=3)
        for j in range(4):
            y = 302 + 39.8 * j
            scene = world * 3 + j if j < 3 else 12 + world
            where = stages[j][0] if j < 3 else races[world][0]
            i = 24 + j * 4 + world
            rect(m, y, width, 37, indigo, 4)
            instrument(i, m + 3, y + 1, 34)
            label(bells[i], m + 42, y + 14, 10.8, bell_colors[j], "Bold", limit=83)
            label(f"{where}   /   {wild_spots[scene]}%", W - m - 7, y + 14, 9.7, yellow, "Bold", "right", 153)
            label(wild_sights[scene], m + 42, y + 28, 9.9, white, limit=width - 48)
        c.showPage()

    # A route in each world, with its three first-checkpoint doors below.
    for world, (name, stages) in enumerate(routes):
        page(52+world, "Secret rooms   /   "+str(world+1), name, True)
        screen(("apple-door","vault-4","vault-8","sky-rail")[world], m, 83, width, teal)
        instrument(40+world,m,258,45)
        title,body=[
            ("Open the door", "Hit the key at the first checkpoint. Press S or Down in the arch. Fire at a switch and land on its platform. The Lift waits for you."),
            ("Light every platform", "Bloom grows three flower steps. A landing on any one earns a star. If you miss a crossing, turn back. Falls cost no hearts in here."),
            ("All aboard", "Hold right on the Ferry or Lift to ride to the next bank. Jump to leave early. To go outside, pause and choose Return to stage."),
            ("Take the crown", "Frost turns traps into ice. Light every star and take the crown. Jump right onto your gold rail. Play all eight bells for a free Ring."),
        ][world]
        label(title,m+53,266,11.6,yellow,"Bold")
        para(body,m+53,281,width-53,10.1,white,11.9,limit=4)
        for j in range(3):
            n = world*3+j
            key = 44+j*4+world
            room, spot, order = doors[n]
            y = 331+42*j
            rect(m,y,width,39,indigo,4)
            instrument(key,m+3,y+1,36)
            label(bells[key],m+42,y+15,10.3,teal,"Bold",limit=89)
            label(f"{world+1}-{j+1}   /   {spot}%   /   {room}",W-m-6,y+15,9.7,yellow,"Bold","right",154)
            label(order,m+42,y+29,9.7,white,limit=width-47)
        c.showPage()

    c.translate(0, H)
    gradient(0, 0, W, H, "#302779", navy)
    for x, y, r in [(25, 55, 6), (310, 64, 4), (305, 123, 7), (40, 335, 4), (19, 217, 3), (313, 461, 5)]:
        star(x, y, r, teal if x % 2 else yellow)
    picture("assets/logo.webp", 53, 16, W - 106, (W - 106) / 2)
    portrait(10, 12, 129, 115)
    portrait(28, 213, 132, 115)
    portrait(0, 93, 136, 159)
    pixel("Quick keys", W / 2, 324, 19, yellow, "center", width, "#B44252")
    for i, (keys, action) in enumerate(
        [
            ("A / D", "Run"),
            ("Space", "Jump twice"),
            ("J", "Hold fire"),
            ("K", "Dash"),
            ("L", "Ring"),
            ("Q", "Auto Fire"),
        ]
    ):
        x = m + 47 + (i % 3) * 101
        y = 345 + 58 * (i // 3)
        rect(x - 36, y, 72, 25, "#6559BA", 5)
        rect(x - 36, y - 3, 72, 25, cream, 5)
        pixel(keys, x, y + 15, 12, navy, "center")
        label(action, x, y + 41, 10.8, white, "Bold", "center")
    label(
        "R    SWAP     /     T    ROTATE     /     1 TO 0    PICK IN YOUR ROW",
        W / 2,
        477,
        9,
        teal,
        "Bold",
        "center",
    )
    c.showPage()


def manual():
    global c
    c = book("Manual", "Player’s manual", (W, H))
    cover()
    introduction()
    choir()
    worlds()
    encore()
    assert c.getPageNumber() == booklet_pages + 1
    c.save()


def impose(paper=A4, folder=OUT):
    """Put the ready-to-read PDF in saddle-stitch order at its original size."""
    from pypdf import PdfReader, PdfWriter, Transformation

    global c
    source = PdfReader(OUT / "Belle-Bellwether-Manual.pdf")
    assert len(source.pages) == booklet_pages
    w, h = landscape(paper)
    paper_name = "A4" if paper == A4 else "US Letter"
    x, y = (w - 2 * W) / 2, (h - H) / 2
    order = []
    with TemporaryDirectory() as tmp:
        marks = Path(tmp) / "trim.pdf"
        c = canvas.Canvas(str(marks), pagesize=(w, h), invariant=1)
        for i in range(booklet_pages // 2):
            a, b = i + 1, booklet_pages - i
            order.append([a, b] if i % 2 else [b, a])
            c.translate(x, h - y)
            for edge, k in [(0, -1), (H, 1)]:
                for pos, d in [(0, -1), (2 * W, 1)]:
                    line(pos, edge + k * 2, pos, edge + k * 13, navy)
                    line(pos + d * 2, edge, pos + d * 13, edge, navy)
                line(W, edge + k * 2, W, edge + k * 11, gray)
            label("BELLE BELLWETHER    /    MANUAL", 0, -25, 8.8, navy, "Bold")
            label(
                f"Sheet {i // 2 + 1} of {booklet_pages // 4}    /    " + ("Inside" if i % 2 else "Outside"),
                2 * W,
                -25,
                8.8,
                navy,
                "Bold",
                "right",
            )
            label(
                f"{paper_name} landscape   /   100% scale   /   Double-sided   /   Flip on short edge",
                W,
                H + 23,
                9,
                navy,
                "Bold",
                "center",
            )
            label(
                f"Trim at the outer marks. Stack sheet 1 face down, then 2 through {booklet_pages // 4}. Fold together down the center.",
                W,
                H + 36,
                8.6,
                gray,
                "Text",
                "center",
            )
            c.showPage()
        c.save()
        result = PdfWriter()
        result.append(str(marks))
        # Copy each page only once. Link annotations belong to the digital edition.
        for i, pair in enumerate(order):
            sheet = result.pages[i]
            for j, n in enumerate(pair):
                leaf = source.pages[n - 1]
                leaf.pop("/Annots", None)
                sheet.merge_transformed_page(leaf, Transformation().translate(x + j * W, y))
        result.add_metadata({"/Title": "Belle Bellwether | Folded booklet", "/Author": "steph4n (steph4n-gh)",
                             "/Subject": "CC BY 4.0 | https://github.com/steph4n-gh/belle-bellwether"})
        result.write(folder / "Belle-Bellwether-Booklet.pdf")
    assert sorted(n for pair in order for n in pair) == list(range(1, booklet_pages + 1))


def carton(paper=A4, folder=OUT):
    """A one-sheet tuck box, 94 x 133 x 20 mm, with a glue tab on the right."""
    global c
    w, h = landscape(paper)
    paper_name = "A4" if paper == A4 else "US Letter"
    c = book("Mini-Box", "Cut-and-fold mini box", (w, h), folder)
    fw, fh, d, tuck, glue = 94 * mm, 133 * mm, 20 * mm, 9 * mm, 12 * mm
    full = 2 * (fw + d)
    c.translate((w - full - glue) / 2, (h + fh) / 2)

    def tab(points, color):
        p = c.beginPath()
        p.moveTo(points[0][0], -points[0][1])
        for x, y in points[1:]:
            p.lineTo(x, -y)
        c.setFillColor(ink(color))
        c.setStrokeColor(ink(navy))
        c.setLineWidth(0.55)
        c.drawPath(p, fill=1, stroke=1)

    def score(x, y, a, b):
        line(x, y, a, b, navy, 0.8)
        c.setDash(3, 2)
        line(x, y, a, b, "#B6C4FF", 0.65)
        c.setDash()

    c.saveState()
    c.scale(fw / side, fh / height)
    back()
    c.restoreState()
    picture("extras/Belle-Bellwether-Front.png", fw + d, 0, fw, fh)
    line(0, 0, 0, fh, navy)
    line(0, fh, fw, fh, navy)
    line(fw + d, 0, 2 * fw + d, 0, navy)
    for x, k, i in [(fw, -1, 1), (full - d, 1, 2)]:
        gradient(x, 0, d, fh, "#37338A", navy)
        c.saveState()
        c.translate(x + d / 2, -fh / 2)
        c.rotate(k * 90)
        pixel("Belle Bellwether", 0, 8, 18.8, yellow, "center", fh - 125, "#B73145")
        star(-124, 0, 4, teal)
        star(124, 0, 4, teal)
        c.restoreState()
        portrait(i, x + 5, 8, d - 10)
        portrait(10 + i, x + 5, fh - d + 2, d - 10)
        for edge, sgn in [(0, -1), (fh, 1)]:
            end = edge + sgn * (d + 2 * mm)
            tab([(x, edge), (x + 6, end), (x + d - 6, end), (x + d, edge)], indigo)
            star(x + d / 2, edge + sgn * d * 0.52, 7, teal if i == 1 else yellow)
            score(x, edge, x + d, edge)

    for x, edge, sgn, name in [(0, 0, -1, "Belle Bellwether"), (fw + d, fh, 1, "The complete edition")]:
        fold = edge + sgn * d
        end = fold + sgn * tuck
        tab(
            [
                (x, edge),
                (x, fold),
                (x + 3, fold),
                (x + 3, end - sgn * 6),
                (x + 9, end),
                (x + fw - 9, end),
                (x + fw - 3, end - sgn * 6),
                (x + fw - 3, fold),
                (x + fw, fold),
                (x + fw, edge),
            ],
            navy,
        )
        rect(x + 0.4, min(fold, edge), fw - 0.8, d, sky if sgn < 0 else indigo)
        c.saveState()
        c.translate(x + fw / 2, -edge - sgn * d / 2)
        if sgn < 0:
            c.rotate(180)
        pixel(name, 0, 5.5, 13, yellow, "center", fw - 35, "#9D3246")
        star(-fw / 2 + 16, 0, 4, white)
        star(fw / 2 - 16, 0, 4, white)
        c.restoreState()
        score(x, edge, x + fw, edge)
        score(x + 3, fold, x + fw - 3, fold)
    tab([(full, 0), (full + glue, 10), (full + glue, fh - 10), (full, fh)], "#DFDEFB")
    c.saveState()
    c.translate(full + glue * 0.5, -fh / 2)
    c.rotate(90)
    pixel("Glue under back panel", 0, 4, 10, navy, "center")
    c.restoreState()
    for x in [fw, fw + d, 2 * fw + d, full]:
        score(x, 0, x, fh)

    x = fw + d + 10
    pixel("Mini game box", x, -72, 15, navy)
    label(f"94 × 133 × 20 mm   /   {paper_name} landscape at 100%", x, -55, 9.8, navy, "Bold")
    line(x, -38, x + 30, -38, navy, 1)
    label("Cut", x + 37, -35, 9, inkblue, "Bold")
    c.setDash(3, 2)
    line(x + 86, -38, x + 116, -38, navy, 1)
    c.setDash()
    label("Fold", x + 123, -35, 9, inkblue, "Bold")
    label("Use light card and keep all tabs attached.", x, -18, 9.8, gray)
    pixel("Putting it together", 0, fh + 24, 10.4, navy)
    for i, s in enumerate(
        [
            "Cut around the outline, then crease the fold lines.",
            "Wrap into a tube with the artwork facing out.",
            "Glue the pale strip inside the back. Let it dry.",
            "Fold in the small side flaps and tuck in the lids.",
        ]
    ):
        label(str(i + 1), 0, fh + 40 + 14 * i, 9, blue, "Bold")
        label(s, 13, fh + 40 + 14 * i, 9.5, inkblue, limit=fw - 13)
    c.save()


def letter_case(folder):
    """Keep the wrap full size without requiring a borderless printer."""
    global c
    w, h = letter
    tab = 10 * mm
    c = book("Case", "Two-piece case insert", letter, folder)
    for front in [False, True]:
        width = side if front else side + spine + tab
        c.translate((w - width) / 2, (h + height) / 2)
        if front:
            picture("extras/Belle-Bellwether-Front.png", 0, 0, side, height)
            trim_marks(width, ())
        else:
            back_and_spine()
            rect(side + spine, 0, tab, height, "#E6E5F8")
            c.saveState()
            c.translate(side + spine + tab * 0.5, -height / 2)
            c.rotate(90)
            pixel("Attach front here", 0, 3, 9, blue, "center")
            c.restoreState()
            trim_marks(width, (side, side + spine))
        pixel("Case insert", 0, -68, 19, navy)
        label("2 / 2" if front else "1 / 2", width, -68, 13, blue, "Bold", "right")
        label("Front cover" if front else "Back cover, spine and 10 mm joining strip", 0, -45, 12, blue, "Bold")
        label("Print on US Letter at 100% in portrait, single-sided.", 0, -27, 10.6, inkblue)
        pixel("Assembly", 0, height + 35, 12, navy)
        instructions = (
            "Trim the front to the outer marks. Place its left edge against the right edge of the spine, covering the pale strip. Align both panels at the top, secure the join and fold at the two short marks."
            if front
            else "Trim to the outer marks, keeping the pale strip attached. Crease the spine at both short marks. Apply double-sided tape to the printed side of the strip and attach the front from sheet 2."
        )
        para(instructions, 0, height + 55, width, 10.6, inkblue, 14, limit=4)
        c.showPage()
    c.save()


def duets(paper=A4, folder=OUT):
    """Cast on the front, playable instruments and their calls on the reverse."""
    global c
    w, h = paper
    c = book("Duets", "Cast & bell chart", paper, folder)
    c.translate(0, h)
    margin = 24
    wide = w - margin * 2
    gradient(margin, margin, wide, 90, indigo, navy)
    rect(margin, margin + 88, wide, 3, yellow)
    for x, y, color in [(35, 38, teal), (183, 60, yellow), (w - 39, 45, yellow), (w - 52, 82, teal)]:
        star(x, y, 4, color)
    picture("assets/logo.webp", margin + 10, margin + 5, 155, 77.5)
    pixel("Pick a trio", 205, 63, 26, yellow, limit=wide - 218, shadow="#bc3b53")
    label("Pick one Belle in each row. Your last pick leads.", 206, 84, 11.6, white, "Bold", limit=wide - 216)
    label(
        "Gold bells bring in your turquoise partner, then your pink one.",
        206,
        99,
        10.5,
        lilac,
        limit=wide - 213,
    )
    row_height = (h - 209) / 3
    step = (wide - 6) / 5
    for row in range(3):
        base = 126 + row * row_height
        band = [yellow, teal, "#FF97DE"][row]
        label_color = blue if not row else plum
        rect(margin, base, wide, 24, navy, 3)
        rect(margin, base, 106, 24, band, 3)
        pixel(["Row one", "Row two", "Row three"][row], margin + 53, base + 16, 10, navy, "center")
        cap = [
            "Unlock Stella with 36 gold bells and Tempo with four race wins.",
            "Try Soundcheck to hear all three Belles together from the start.",
            "Use T on the run to bring the third Belle up front.",
        ][row]
        label(cap, w - margin - 12, base + 16, 10.4, white, "Bold", "right", wide - 134)
        height = (row_height - 35) * 0.5
        for j in range(10):
            i = row * 10 + j
            y = base + 27 + (j // 5) * height
            x = margin + 3 + (j % 5 + 0.5) * step
            size = min(step - 6, height - 37)
            if j % 5:
                line(x - step * 0.5, y + 10, x - step * 0.5, y + height - 8, "#dbdaed", 0.7)
            if j == 5:
                line(margin, y, w - margin, y, "#cccbea", 0.8)
            portrait(i, x - size / 2, y + 4, size)
            rect(x - step / 2 + 4, y + size - 11, 20, 19, navy, 5)
            rect(x - step / 2 + 5.5, y + size - 10, 17, 15, band, 4)
            pixel(str((j + 1) % 10), x - step / 2 + 14, y + size + 2, 10, navy, "center")
            pixel(belles[i], x, y + height - 18, 11.7, navy, "center", step - 6)
            label(skills[i], x, y + height - 5, 9.7, label_color, "Bold", "center", step - 7)
    rect(margin, h - 78, wide, 54, navy, 4)
    for col, (name, description) in enumerate(
        [
            ("1 to 0", "Choose in your row"),
            ("R / T", "Swap / rotate"),
            ("Pad", "Click L stick / D-pad up"),
            ("Touch", "Tap Swap / Next"),
        ]
    ):
        x = margin + wide * (col + 0.5) / 4
        if col:
            line(x - wide / 8, h - 66, x - wide / 8, h - 35, "#474686")
        pixel(name, x, h - 54, 11, teal if col % 2 else yellow, "center", wide / 4 - 9)
        label(description, x, h - 37, 9.65, white, "Bold", "center", wide / 4 - 9)
    c.showPage()
    c.translate(0, h)
    gradient(margin, margin, wide, 90, indigo, navy)
    rect(margin, margin + 88, wide, 3, yellow)
    pixel("The bell tower", margin + 16, 62, 24, yellow, limit=wide - 155, shadow="#bc3b53")
    label(
        "Play A S D F, then Q or E to change sets. Space loops the last eight.",
        margin + 16,
        85,
        11.4,
        white,
        "Bold",
        limit=wide - 123,
    )
    label(
        "Press C to set your checkpoint tune. Press again to restore the original bells.",
        margin + 16,
        100,
        10.8,
        lilac,
        limit=wide - 122,
    )
    instrument(23, w - margin - 99, 27, 82)
    row_height = (h - 209) / 4
    step = (wide - 10) / 5
    for row, (region, _) in enumerate(routes):
        base = 126 + row * row_height
        rect(margin, base, wide, row_height - 7, navy, 5)
        rect(margin, base, wide, 27, indigo, 5)
        pixel(region, margin + 10, base + 18, 12.4, yellow)
        instrument(56 + row, w - margin - 36, base - 2, 32)
        label(pet_actions[row], w - margin - 41, base + 18, 10.5, white, "Bold", "right", wide - 246)
        names = world_bells(row) + [44+row,48+row,52+row]
        tall = (row_height - 39) / 3
        for j, i in enumerate(names):
            x = margin + 5 + (j % 5) * step
            y = base + 29 + (j // 5) * tall
            if j % 5:
                line(x, y + 4, x, y + tall - 4, "#59568F", 0.65)
            if j < 10:
                line(x + 3, y + tall, x + step - 3, y + tall, "#453F78", 0.55)
            size = min(31,tall-2)
            instrument(i, x+2, y+tall/2-size/2, size)
            key = ("ASDF"[j] + " / " + actions[j]) if j < 4 else ["Check", "Great", "Wild 1", "Wild 2", "Wild 3", "Race", "Key 1", "Key 2", "Key 3"][j-4]
            txt = min(9.4,(step-38)/fonts.stringWidth(bells[i],"Bold",1))
            label(bells[i],x+35,y+tall/2-1,txt,white,"Bold",limit=step-37)
            label(key,x+35,y+tall/2+10,8.7,bell_colors[j] if j<4 else yellow if j<6 or j>=10 else teal,"Bold",limit=step-37)
        x=margin+step*3+15
        label("First checkpoint   /   S or Down",x,y+tall/2-2,10,yellow,"Bold",limit=2*step-17)
        locations = "    ".join(f"{j+1} at {doors[3*row+j][1]}%" for j in range(3))
        label(locations,x,y+tall/2+10,9.4,white,limit=2*step-17)
    rect(margin,h-78,wide,54,navy,4)
    for i,tag in enumerate(["Ride up","Grow steps","Sail across","Freeze traps"]):
        x=margin+7+i*wide/4
        instrument(40+i,x,h-72,42)
        label(bells[40+i],x+47,h-54,11,yellow,"Bold")
        label(tag,x+47,h-40,10,white)
    c.save()


def letter_kit():
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        letter_case(folder)
        impose(letter, folder)
        stickers(letter, folder)
        duets(letter, folder)
        carton(letter, folder)
        with ZipFile("extras/Belle-Bellwether-US-Letter.zip", "w", ZIP_DEFLATED, compresslevel=3) as z:
            for notice in ("CREDITS.md", "LICENSE-ASSETS.txt"):
                z.write(notice, "US Letter/" + notice)
            for pdf in sorted(folder.glob("*.pdf")):
                z.write(pdf, "US Letter/" + pdf.name.removeprefix("Belle-Bellwether-"))


if __name__ == "__main__":
    with TemporaryDirectory() as work:
        case()
        stickers()
        duets()
        carton()
        manual()
        impose()
        letter_kit()
        (Path("site") / "print").mkdir(exist_ok=True)
        for kind in ("Booklet", "Case", "Mini-Box", "Stickers", "Duets", "Bell-Chart"):
            leaf = 2 if kind == "Bell-Chart" else 7 if kind == "Stickers" else 1
            src = "Duets" if kind == "Bell-Chart" else kind
            run(
                [
                    "pdftoppm",
                    "-singlefile",
                    "-f",
                    str(leaf),
                    "-scale-to",
                    "940",
                    "-jpeg",
                    "-jpegopt",
                    "quality=91",
                    str(OUT / f"Belle-Bellwether-{src}.pdf"),
                    "site/print/" + kind,
                ],
                check=True,
            )
