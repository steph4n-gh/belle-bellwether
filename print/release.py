"""Assemble the player downloads and the ready-to-host website from this folder."""

import base64
import re
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

prefix = "Belle-Bellwether"
extras = Path("extras")
out = Path("output/pdf")
game = Path(prefix + ".html")
artwork = extras / (prefix + "-Art.zip")
album = extras / (prefix + "-Soundtrack.zip")
letter = extras / (prefix + "-US-Letter.zip")
edition = extras / (prefix + "-Complete.zip")
notices = ("CREDITS.md", "LICENSE-ASSETS.txt", "LICENSE")


def video(name):
    """The download can use a higher bitrate than the web player."""
    master = Path("masters") / name
    return master if master.is_file() else Path("site") / name


def blob(path):
    data = base64.b64encode(Path(path).read_bytes()).decode("ascii")
    kind = "font/ttf" if str(path).endswith("ttf") else "image/webp"
    return f"data:{kind};base64,{data}"


def field_guide():
    """Reuse the exact spoiler panels, readable offline as one file."""
    manual = Path("manual.html").read_text()
    start = manual.index('<section class="chapter" id="atlas">')
    chapter = manual[start : manual.index("</section>", start) + 10].replace(
        "<span>07</span>", "<span>36</span>"
    )
    chapter = re.sub(r'src="(site/stills/gold-\d+.webp)"', lambda m: 'src="' + blob(m[1]) + '"', chapter)
    assert chapter.count("data:image/webp") == 36
    css = Path("site/style.css").read_text()
    for name in ("Chime", "Rubik-Regular", "Rubik-Bold"):
        css = css.replace("url(" + name + ".ttf)", "url(" + blob("site/" + name + ".ttf") + ")")
    return (
        """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Belle Bellwether | Gold bell guide</title>
<style>"""
        + css
        + """
.reader{display:block;max-width:800px}.spread>span{display:none}
.spread:focus-visible,.spread:hover{border-color:#6659c9}
.close{font-weight:bold}dialog img{display:block;max-height:81vh}
</style></head><body class="guide-paper"><main class="wrap reader"><article>"""
        + chapter
        + """
</article></main><dialog id="viewer" aria-label="Bell location">
<div class="dialog-bar"><strong></strong><button class="close" type="button" aria-label="Close">×</button></div>
<img alt=""></dialog><script>
const panel=document.querySelector("dialog")
document.querySelectorAll("[data-photo]").forEach(b=>b.onclick=()=>{
 const shot=b.querySelector("img")
 panel.querySelector("strong").textContent=shot.alt
 panel.querySelector("img").src=shot.src
 panel.showModal()
})
panel.onclick=()=>panel.close()
</script></body></html>"""
    )


def art_files(z, root):
    for png in sorted(Path("print/art").glob("*.png")):
        z.write(png, root + "Artwork/" + png.name)
    for name in ("archways", "decks", "cellars", "hollows", "motors", "heavens"):
        z.write("assets/" + name + ".webp", root + "Artwork/Secret Rooms/" + name.title() + ".webp")
    for i in range(12):
        z.write(f"site/stills/vault-{i+1}.webp", root + f"Artwork/Secret Rooms/Stage {1+i//3}-{1+i%3}.webp")
    z.write(extras / (prefix + "-Front.png"), root + "Artwork/Front Cover.png")
    z.write("site/back.webp", root + "Artwork/Back Cover.webp")
    z.write("site/trailer.webp", root + "Artwork/One Little Bell.webp")
    z.write("assets/logo.webp", root + "Artwork/Logo.webp")
    for kit in ("Case", "Stickers", "Mini-Box", "Duets"):
        z.write(out / f"{prefix}-{kit}.pdf", root + "Print/A4/" + kit + ".pdf")


def downloads():
    with ZipFile(artwork, "w", ZIP_DEFLATED, compresslevel=3) as z:
        for notice in notices[:2]:
            z.write(notice, "Belle Bellwether Art/" + notice)
        art_files(z, "Belle Bellwether Art/")
    with ZipFile(edition, "w", ZIP_DEFLATED, compresslevel=3) as z:
        root = "Belle Bellwether/"
        for notice in notices:
            z.write(notice, root + notice)
        z.write("print/start.txt", root + "Start Here.txt")
        z.write(game, root + game.name)
        z.write(out / (prefix + "-Manual.pdf"), root + "Player Manual.pdf")
        z.write(out / (prefix + "-Booklet.pdf"), root + "Print/A4/Booklet.pdf")
        with ZipFile(letter) as sheets:
            for sheet in sheets.namelist():
                z.writestr(root + "Print/" + sheet, sheets.read(sheet))
        z.writestr(root + "Gold Bell Guide.html", field_guide())
        z.write("site/Rubik-LICENSE.txt", root + "Rubik License.txt")
        art_files(z, root)
        with ZipFile(album) as music:
            for song in music.namelist():
                z.writestr(root + "Soundtrack/" + song, music.read(song))
        trailer = "One Little Bell - Official Trailer"
        captions = Path("index.html").read_text().split('<script id="trailer-captions" type="text/vtt">', 1)[1].split("</script>", 1)[0]
        z.writestr(root + "Videos/" + trailer + ".vtt", captions)
        for src, title in [
            ("vaults", "Inside Cider Cellar"),
            ("bell-run", "Bell Run"),
            ("keys", "Keyboard Walkthrough"),
            ("trailer", trailer),
            ("grand-tour", "Grand Tour"),
            ("homecoming", "Homecoming"),
        ]:
            z.write(video(src + ".mp4"), root + "Videos/" + title + ".mp4")
    for item in (game, edition, album, artwork, letter):
        print(item, round(item.stat().st_size / 1e6, 2), "MB")


def website(directory):
    directory.mkdir(exist_ok=True, parents=True)
    archive = directory / (prefix + "-Website.zip")
    files = [
        Path(s)
        for s in [
            "index.html",
            "manual.html",
            "Preview.webp",
            *notices,
            "bells.js",
            "art.js",
            "audio.js",
            "levels.js",
            "game.js",
            "living.js",
            "vaults.js",
            "world.js",
            "tower.js",
            "ui.js",
        ]
    ]
    files += [game, edition, artwork, album, letter, extras / (prefix + "-Front.png")]
    files += [out / f"{prefix}-{p}.pdf" for p in ("Manual", "Booklet", "Case", "Mini-Box", "Stickers", "Duets")]
    for folder in ("site", "assets"):
        files.extend(p for p in sorted(Path(folder).rglob("*")) if p.is_file() and not p.name.startswith("."))
    local = {p.name: str(p) for p in files if p.suffix in (".zip", ".pdf", ".html")}
    local["Belle-Bellwether-Trailer.mp4"] = "site/trailer.mp4"
    with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=2) as z:
        for p in files:
            if p.name in ("index.html", "manual.html"):
                # Use the copies inside this archive, even when the computer is offline.
                page = re.sub(
                    r'https://github\.com/steph4n-gh/belle-bellwether/releases/download/[^/]+/([^"]+)',
                    lambda match: local[match[1]], p.read_text()
                )
                z.writestr(str(p), page)
            elif p.suffix == ".mp4":
                z.write(video(p.name), str(p))
            else:
                z.write(p)
    print(archive, len(files), "files,", round(archive.stat().st_size / 1e6, 2), "MB")


if __name__ == "__main__":
    downloads()
    if len(sys.argv) > 1:
        website(Path(sys.argv[1]))
