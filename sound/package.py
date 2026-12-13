"""Export the game's music to the site and build the album with its playable bell kit."""

from base64 import b64decode
from io import BytesIO
import json
from pathlib import Path
from subprocess import check_output
from tempfile import TemporaryDirectory
import wave
from zipfile import ZipFile


def bank(name):
    return json.loads(Path("assets", name + ".js").read_text().split(" = ", 1)[1].strip()[:-1])


def ffmpeg(*args):
    return check_output(["ffmpeg", "-loglevel", "error", "-y", *args])


def digest(path):
    return ffmpeg("-i", path, "-map", "0:a", "-f", "md5", "-")


def kit(archive):
    samples = bank("sounds")
    bells = json.loads(
        check_output(
            ["node", "-e", Path("bells.js").read_text() + "\nconsole.log(JSON.stringify(instruments))"]
        )
    )
    for i, bell in enumerate(bells, 1):
        buf = BytesIO()
        with wave.open(buf, "wb") as clip:
            clip.setparams((1, 2, 32000, 0, "NONE", "not compressed"))
            clip.writeframes(b64decode(samples[bell["sound"]]))
        archive.writestr(f"Bell Kit/{i:02} {bell['name']}.wav", buf.getvalue())
    return len(bells)


def build():
    album = bank("soundtrack")
    playlist = ["#EXTM3U"]
    target = Path("extras/Belle-Bellwether-Soundtrack.zip")
    with TemporaryDirectory() as work, ZipFile(target, "w") as archive:
        archive.write("CREDITS.md")
        archive.write("LICENSE-ASSETS.txt")
        cover = Path(work, "Cover.jpg")
        ffmpeg("-i", "assets/cover.webp", "-frames:v", "1", "-q:v", "3", cover)
        archive.write(cover, cover.name)
        for number, song in enumerate(album, 1):
            master = Path("site/music", str(number) + ".mp3")
            master.write_bytes(b64decode(song["mp3"]))
            tagged = Path(work, f"{number:02} {song['title']}.mp3")
            ffmpeg(
                "-i",
                master,
                "-i",
                cover,
                "-map",
                "0:a",
                "-map",
                "1:v",
                "-map_metadata",
                "0",
                "-c",
                "copy",
                "-metadata",
                f"track={number}/{len(album)}",
                "-metadata",
                "genre=Soundtrack",
                "-metadata",
                "album_artist=steph4n",
                "-metadata",
                "artist=steph4n",
                "-metadata",
                "copyright=CC BY 4.0 | https://github.com/steph4n-gh/belle-bellwether",
                "-metadata",
                f"TBPM={song['bpm']}",
                "-metadata:s:v",
                "title=Album cover",
                "-metadata:s:v",
                "comment=Cover (front)",
                "-id3v2_version",
                "3",
                tagged,
            )
            if digest(master) != digest(tagged):
                raise ValueError(f"Audio changed while tagging {tagged.name}")
            archive.write(tagged, tagged.name)
            duration = round(song["bars"] * 240 / song["bpm"])
            playlist.extend([f"#EXTINF:{duration},Belle Bellwether - {song['title']}", tagged.name])
        archive.writestr("Belle Bellwether.m3u8", "\n".join(playlist) + "\n")
        count = kit(archive)
    print(target, len(album), "tracks and", count, "bell samples")


if __name__ == "__main__":
    build()
