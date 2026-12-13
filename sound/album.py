"""Belle Bellwether original score. The numbers before notes are sixteenth-note positions.
Run 'python3 sound/album.py' to print a track list and render the game music.
"""
import base64
import json
from pathlib import Path
import re
from tempfile import gettempdir

from studio import Song, mp3, RATE

OUT = Path(gettempdir()) / "Bellwether OST"
OUT.mkdir(exist_ok=True)
GAME = Path(__file__).resolve().parents[1] / "assets"
PITCHES = {"C": 0, "C#": 1, "Db": 1, "D": 2, "Eb": 3, "D#": 3, "E": 4, "F": 5, "F#": 6,
           "G": 7, "Ab": 8, "G#": 8, "A": 9, "Bb": 10, "A#": 10, "B": 11}
CHORDS = {
    "": (0, 4, 7), "m": (0, 3, 7), "5": (0, 7, 12), "sus": (0, 5, 7),
    "add": (0, 4, 7, 14), "madd": (0, 3, 7, 14),
    "6": (0, 4, 7, 9), "M": (0, 4, 7, 11), "m7": (0, 3, 7, 10),
    "m9": (0, 3, 7, 10, 14), "7": (0, 4, 7, 10),
    "9": (0, 4, 7, 10, 14), "13": (0, 4, 10, 14, 21), "M9": (0, 4, 7, 11, 14),
}


def chord(symbol):
    root, kind = re.fullmatch("([A-G][#b]?)(.*)", symbol).groups()
    n = 36 + PITCHES[root]
    if n >= 44:
        n -= 12
    return n, CHORDS[kind]


def line(s, bar, name, score, volume, pan=0., room=.18, delay=.09, transpose=0, gate=.91, tune=0):
    for token in score.split():
        when, key, octave, duration = re.fullmatch(r"(\d+)([A-G][#b]?)(\d)(?:/([0-9.]+))?", token).groups()
        pos = int(when)
        assert pos < 16, token
        note = 12 + PITCHES[key] + int(octave) * 12 + transpose
        length = float(duration or 1)
        s.play(bar*16 + pos, name, note, volume * (1 if length >= 1.5 else .92),
               length * gate, pan, room, delay, tune)


def chord_hit(s, when, name, symbol, volume, length, pan=0, room=.11, low=53, roll=.042, delay=0):
    root, intervals = chord(symbol)
    notes = sorted(low + ((root + k - low) % 12) for k in intervals)
    if len(notes) > 4:
        notes.remove(low + (root - low) % 12)
    for i, n in enumerate(notes):
        s.play(when + i * roll, name, n, volume, length, pan + (i-1.5) * .088, room, delay)


def drums(s, bar, style, fill=False, light=False):
    b = bar * 16
    funk = style == "funk"
    roll = style == "liquid"
    rock = style == "rock"
    march = style == "epic"
    kick = "subkick" if style in ("liquid", "dance") else "kick"
    snare = "break" if roll else "snare"
    kicks = {
        "funk": [(0, 6, 10, 14), (0, 3, 8, 10, 15), (0, 7, 10, 13), (0, 6, 8)],
        "liquid": [(0, 10), (0, 7, 10), (0, 10), (0, 3, 10, 13)],
        "rock": [(0, 2, 6, 8, 10, 14), (0, 3, 6, 8, 11), (0, 2, 7, 8, 10), (0, 3, 6, 8, 10, 15)],
        "epic": [(0, 6, 8, 14), (0, 6, 10), (0, 3, 6, 10, 14), (0, 7, 8, 10)],
        "dance": [(0, 4, 8, 12)] * 4,
    }[style][bar % 4]
    for k in kicks:
        if not light or k in (0, 8, 10):
            s.kit(b+k, kick, .94 if k % 4 == 0 else .78, room=.017)
    for k in (4, 12):
        if not (fill and k == 12):
            s.kit(b+k, "rim" if light else snare, .4 if light else .68, room=.37 if rock else .132, tune=-243 if rock else 0)
            if not light and (rock or march or k == 12):
                s.kit(b+k+.04, "clap", .19 if rock else .146, .18, .26)
    if light:
        for k in (2, 6, 10, 14):
            s.kit(b+k, "shaker", .13, .47)
        return
    for k in range(0, 16, 2):
        if fill and k > 9:
            break
        if (funk or roll) and k in (2, 8, 14):
            s.kit(b+k-1, "shaker", .078, .48)
            s.kit(b+k+1, "hat", .069, -.38)
        if style == "dance" and k % 4 == 2:
            s.kit(b+k, "open", .167, -.21)
        elif k == 14 and bar % 2 or funk and k == 6 and bar % 2 == 0:
            s.kit(b+k, "open", .181, -.18)
        elif rock or march or bar % 16 in (12, 13, 14):
            s.kit(b+k, "ride", (.36 if rock else .219) if k % 4 == 0 else (.224 if rock else .123), .35, .11)
        else:
            s.kit(b+k, "hat", .19 if k % 4 == 0 else .143, -.23)
    if (funk or roll) and not fill:
        for k in ([7, 9, 15] if roll else [3, 9]):
            s.kit(b+k, snare, .135 if k == 9 else .103, -.17, .08, -128)
        if roll:
            s.kit(b+2, "ride", .143, .43)
            s.kit(b+13, "shaker", .1, .52)
    if march:
        s.kit(b, "taiko", .45, -.32, .45)
        s.kit(b+10, "floor", .27, .31, .33)
    if fill:
        for j, name in enumerate(("snare", "tom", "floor", "snare", "floor", "tom")):
            if j == 1 and bar % 8 > 3:
                continue
            s.kit(b+10+j, name, [.42, .31, .71, .47, .61, .57][j], j*.19-.48, .213, (2-j)*81)
    if bar % 8 == 0:
        s.kit(b, "crash", .36, -.38, .25)


sunny = [
    "0C5/2 3A4 4C5/2 6D5/3 10C5/2 12A4/2 15F4",
    "0G4/3 4Bb4/2 6D5/3 10F5 11E5 12D5/3",
    "0C5/2 3A4 4C5/2 6E5/3 10G5/3 14E5 15F5",
    "0D5/6 8F4 9G4 10Bb4/2 12D5/2 15F5",
    "0G5/3 4F5/2 6D5/4 11Bb4 12A4/2 14G4/2",
    "0C5/3 4D5/2 6E5/2 9C5/2 12Bb4/2 14G4/2",
    "0A4 2C5 4F5/5 10C5/2 12D5/3",
    "2C5/2 4Bb4/2 6G4/2 10E4/2 12G4 14Bb4 15B4",
]
downtown = [
    "0F5/4 5E5 6D5/3 10A4/2 14C5 15D5",
    "0F5/3 4D5/2 6Bb4/4 11A4 12G4/2 14F4/2",
    "0A4/4 4C5/2 6D5 7E5 8F5/4 13G5 14A5/2",
    "0G5/6 7E5 8C5/4 14Bb4 15C5",
    "0D5/2 3A4 4D5 5E5 6F5/3 10A5/3 14G5 15F5",
    "0E5/2 3D5 4B4/2 6G4/4 11A4 12B4/2 14D5",
    "0Bb4/2 2G4/2 5Bb4 6D5/3 10F5/3 14G5/2",
    "0E5/2 3C5/3 7A4 8G4/2 10Bb4/2 12C5/2 14G4 15A4",
]
sun_bridge = [
    "0D5/5 6A4 7Bb4 8D5/3 12F5 14D5",
    "0C5/4 6A4/2 9C5 10A4/3 14G4",
    "0G4/3 4C5/2 6D5/3 10E5 12G5 14A5",
    "0F5/5 6C5/2 8A4/2 12C5/3",
    "0Bb4/3 4D5 6F5/2 8G5 10D5 12Bb4/3",
    "0G4/2 3A4 4B4/2 6D5/3 11E5 12D5 13B4 14A4 15G4",
    "0G5/3 4D5/2 6Bb4/6 13G4 14A4 15Bb4",
    "0C5/2 2D5/2 4E5/2 6G5/4 12C5/2 15A4",
]
valley_chords = ("F6 Gm9 Am7 BbM Gm9 C13 F6 C9 "
                 "Dm9 BbM F6 C9 Dm9 G9 Gm9 C13 "
                 "BbM F6 C9 F6 Gm9 G9 Gm9 C13 "
                 "F6 Gm9 Am7 BbM Gm9 C13 F6 C9").split()


def valley(bars=32):
    s = Song(bars, 146, .18)
    for i, symbol in enumerate(valley_chords[:bars]):
        b = i*16
        root, _ = chord(symbol)
        following = chord(valley_chords[(i+1) % 32])[0]
        bridge = 16 <= i < 24
        fill = i % 8 == 7
        drums(s, i, "funk", fill, 16 <= i < 18)
        bass = [
            [(0, 0, 2.8), (3, 12, .85), (6, 7, 1.7), (8, 12, 1), (10, 0, 2), (14, 7, 1)],
            [(0, 0, 3.3), (5, 7, .74), (6, 12, 1.6), (8, 0, 1.8), (11, 7, .94), (12, 12, 2.25)],
            [(0, 0, 1.9), (3, 7, 1.8), (6, 12, .9), (7, 0, 2.4), (10, 7, 1.7), (13, 12, 1.68)],
            [(0, 0, 2.5), (4, 12, 1.66), (6, 7, 1.45), (8, 0, 2.1), (11, 12, 1.8)]
        ][i % 4]
        for step, offset, length in bass:
            s.play(b+step, "bass", root+offset, .54 if offset == 0 else .39, length, -.02, .035)
        s.play(b+15, "bass", following-1, .32, .85, room=.03)
        if bridge:
            chord_hit(s, b, "rhodes", symbol, .129, 10.5, -.23, .21)
            chord_hit(s, b+11, "rhodes", symbol, .1, 2.1, .26, .17, 58)
            for step, v in [(3, .28), (6, .21), (12, .21), (14, .31)]:
                s.kit(b+step, "conga", v, .36, .14, 280 if step == 6 else -70)
        else:
            for step, length in ([(2, 1.5), (7, 2.4), (12, 2.55)] if i % 2 == 0 else [(0, 2.7), (6, 1.24), (10, 1.7), (14, 1.4)]):
                chord_hit(s, b+step, "rhodes", symbol, .115, length, -.33, .17)
            for step in ([0, 5, 9, 14] if i % 2 == 0 else [3, 7, 12]):
                chord_hit(s, b+step, "clav", symbol, .107, .82, .52, .075, 58, .022)
        if not bridge and (i % 2 == 1 or i >= 24):
            for k in ([2, 14] if i%4 == 3 else [10, 13]):
                chord_hit(s, b+k, "brass", symbol, .097, .97 if k<12 else 1.7, .28, .19, 55)
        if i < 8 or i >= 24:
            line(s, i, "brass", sunny[i%8], .316, -.045, .18, .067)
            line(s, i, "sax", sunny[i%8], .177 if i >= 24 else .133, .17, .166, .055, -12)
            if i >= 24:
                line(s, i, "celeste", sunny[i%8], .135, -.23, .21, .14, 12)
        elif bridge:
            line(s, i, "marimba", sun_bridge[i%8], .39, .071, .18, .16)
            line(s, i, "celeste", sun_bridge[i%8], .151, -.36, .28, .09, 12)
        else:
            line(s, i, "sax", downtown[i%8], .328, -.1, .178, .123)
            line(s, i, "lead", downtown[i%8], .12, .19, .14, .088, -12)
        if i % 8 in (0, 3, 6):
            for k, n in enumerate([0, 7, 12]):
                s.play(b + k * .79, "bells", root + 36 + n, .134 - k*.017, 4, -.37+.21*k, .24)
    return s

# Moonlit Grove. A half-time flute call over liquid breaks and an offbeat sub.
grove_a = [
    "0D5/5 6A4/2 8Bb4/3 12D5/2 14F5/2",
    "0G5/6 7F5 8D5/4 13C5 14Bb4/2",
    "0A4/4 6C5/3 10F5/4 14G5/2",
    "0A5/6 7G5 8E5/4 14C5/2",
    "0D5/5 6A4/2 8Bb4/3 12D5/2 14F5/2",
    "0G5/5 6A5/2 8Bb5/5 14A5 15G5",
    "0F5/4 5D5 6F5/4 11C5 12D5/2 14C5/2",
    "0A4/4 6G4/2 8F4/4 13A4 14C5/2",
]
grove_b = [
    "0Bb4/2 3D5/2 6G5/5 12D5/3",
    "0A4/2 3C5/2 6F5/5 12C5/3",
    "0G4/2 3Bb4/2 6D5/5 12A4/3",
    "0F4/2 3A4/2 6C5/3 10E5/4 14F5/2",
    "0G5/6 7F5 8D5/3 12C5/2 14Bb4/2",
    "0A4/3 4C5/2 6F5/5 12E5/2 14C5/2",
    "0D5/6 7A4 8Bb4/3 12A4/2 14G4/2",
    "0A4/4 4D5/2 6C#5/3 10A4/5",
]
grove_c = [
    "2F5/2 5E5 6D5/2 8A4/2 11C5 12D5/3",
    "2F5/2 5D5 6Bb4/2 8F4/2 11A4 12Bb4/3",
    "2D5/2 5Bb4 6G4/2 8D4/2 11F4 12G4/3",
    "2C5/2 5G4 6A4/2 8E4/2 11G4 12C5/3",
    "2Bb4/2 5D5 6F5/3 10G5 11A5 12Bb5/2 14G5/2",
    "2F5/3 6C5/2 9A4 10C5/4 14A4",
    "0D5/2 3F5/2 6Bb5/3 10A5/2 12F5/3",
    "0E5/4 4C#5/2 6A4/4 12C#5/3",
]

grove_chords = ("Gm9 BbM Fadd Cadd Gm9 EbM BbM F6 "
                "EbM F6 Gm9 Am7 EbM Fadd Gm9 A7 "
                "Dm9 BbM Gm9 Cadd EbM F6 BbM A7 "
                "Gm9 BbM Fadd Cadd Gm9 EbM BbM F6").split()


def arpeggio(s, bar, symbol, name, volume, pattern, steps, pan, octaves=2, room=.2, delay=.13):
    n, c = chord(symbol)
    for k, i in enumerate(steps):
        index = pattern[k % len(pattern)]
        note = n + 12*(octaves + index // len(c)) + c[index % len(c)]
        s.play(bar*16 + i, name, note, volume * (.77 if k%2 else 1),
               1.67, pan + (.16 if k%2 else -.16), room, delay)


def grove():
    s = Song(32, 169, .059)
    for i, symbol in enumerate(grove_chords):
        b = i * 16
        n, c = chord(symbol)
        n -= 12 if n > 40 else 0
        airy = 16 <= i < 20
        drums(s, i, "liquid", i%8 == 7, airy)
        chord_hit(s, b, "pad", symbol, .133, 14.9, -.05, .24, 51)
        chord_hit(s, b+2, "rhodes", symbol, .091, 7.7, -.4, .22, 54, .08, .12)
        if not airy:
            chord_hit(s, b+11, "rhodes", symbol, .091, 3.5, .23, .21, 58)
        seq = [(0, 0, 13)] if airy else (
            [(0, 0, 5.7), (7, 7, 1.9), (10, 0, 3.7), (14, 12, 1.39)] if i%2 == 0
            else [(0, 0, 9.5), (10, 12, 1.67), (13, 7, 2.61)])
        for at, x, length in seq:
            s.play(b+at, "sub", n+x, .395 if x==0 else .312, length, room=.015)
            if not airy:
                s.play(b+at, "pulse", n+x+12, .085, length*.77, room=.04)
        arpeggio(s, i, symbol, "pluck" if i<16 else "arp", .134 if i<24 else .11,
                 [0, 2, 1, 3, 4, 3, 1, 2], range(0, 16, 2), .4, 2, .24, .23)
        if i < 8 or i >= 24:
            line(s, i, "flute", grove_a[i%8], .27, -.08, .36, .232)
            line(s, i, "celeste", grove_a[i%8], .153, .21, .31, .22, 0 if i<8 else 12)
            if i >= 24:
                line(s, i, "strings", grove_a[i%8], .23, -.28, .29, .11, -12)
        elif i < 16:
            line(s, i, "lead", grove_b[i%8], .258, -.05, .33, .27)
            line(s, i, "flute", grove_b[i%8], .133, .22, .32, .2, 12)
        else:
            line(s, i, "piano", grove_c[i%8], .311, -.08, .36, .17)
            line(s, i, "bells", grove_c[i%8], .129, -.32, .35, .15, 12)
        if i%2 == 1:
            arpeggio(s, i, symbol, "marimba", .153, [2, 3, 2, 0], [3, 9, 12, 14], -.49)
        if i == 23:
            for at in (4, 6, 8, 10, 11, 12, 13, 14, 15):
                s.kit(b+at, "snare", .019*at, (at-8)*.088, .28, at*32)
        if i%4 == 2:
            s.kit(b+2, "tamb", .07, -.51, .23)
            s.kit(b+6, "tamb", .095, -.51, .23)
    return s

# Brassworks. Twin guitars, a picked bass line and a bluesy organ answer.
forge_a = [
    "0E4/2 2G4 3A4 4B4/3 8D5 10B4/2 12A4 14G4 15E4",
    "0G4/3 4E4/2 6G4 7A4 8B4/4 13G4 14D4/2",
    "0E4/2 2G4 3A4 4B4/3 8D5/2 10E5/4 14D5/2",
    "0A4/5 6D5/2 8A4/2 11F#4 12E4/2 14D4",
    "0E4/2 2G4 3A4 4B4/3 8D5 10B4/2 12A4 14G4 15E4",
    "0C5/2 3B4 4A4/2 6G4/2 8E4/3 12A4/2 14E4",
    "0G4/2 3E4 4G4 6A4 8C5/4 12B4/2 14G4/2",
    "0F#4/3 4A4 6B4/3 10D#5/4 14B4",
]
forge_b = [
    "0G4/4 4B4/2 6D5/3 10G5/5",
    "0E5/6 7D5 8C5/3 12G4/3",
    "0A4/4 4C5/2 6E5/3 10A5/4 14G5/2",
    "0F#5/6 7E5 8D5/3 12A4/3",
    "0B4/2 3G4 4B4/3 8E5/2 10G5/4 14E5/2",
    "0D5/3 4A4/2 6D5/3 10F#5/3 14D5/2",
    "0E5/3 4G4 6C5/4 10E5/2 12D5 14C5",
    "0B4/4 4F#4/2 6A4 8B4 10D#5/4 14B4",
]
forge_c = [
    "0E5/2 3B4 4D5 6E5/2 8G5 9F#5 10E5 11D5 12B4/2 14G4",
    "0A4/2 3C5 4E5/2 7D5 8C5 9B4 10A4/3 14E4/2",
    "0B4/4 4E5 6G5/2 8B5/3 12G5/2 14E5/2",
    "0F#5/2 3D5 4E5 5F#5 6A5/3 10F#5/2 12D5/2 14A4/2",
    "0G5/2 3E5 4C5/2 7E5 8G5 10B5 12G5/2 14E5/2",
    "0A5/4 5G5 6F#5 7E5 8D5/3 12F#5/2 14D5",
    "0E5/2 3B4 4G4/2 7B4 8E5/2 10G5/2 12B5/3",
    "0A5/2 3F#5 4D#5/4 8B4 10A4 12F#4/2 14D#4/2",
]
forge_chords = ("Em C Em D Em Am C B7 "
                "G C Am D Em D C B7 "
                "Em Am Em D C D Em B7 "
                "Em C Em D Em Am C B7").split()


def guitars(s, b, n, variation, heavy=True):
    low = n if n >= 36 else n+12
    seq = [
        [(0, 3, 0), (3, 1, 0), (4, 1, 0), (6, 1.65, 7), (8, 2, 0), (10, 1, 0), (11, 1, 0), (14, 2, 7)],
        [(0, 5, 0), (6, 1, 0), (8, 2, 7), (10, 1, 0), (12, 3.4, 0)],
        [(0, 2, 0), (2, 1, 0), (4, 1, 0), (6, 4, 0), (10, 1, 0), (11, 1, 0), (13, 2.75, 7)],
        [(0, 6, 0), (6, 1.8, 0), (8, 4, 0), (13, 1, 0), (14, 1, 0), (15, 1, 0)]
    ][variation % 4]
    if not heavy:
        seq = [(0, 6.8, 0), (7, 3, 7), (10, 5, 0)]
    for at, length, offset in seq:
        muted = length < 2
        for side in (-1, 1):
            s.play(b+at+(side+1)*.05, "muted" if muted else "drive",
                   low+offset, .291 if muted else .263, length*1.028, side*.69, .129, tune=side*5)
        s.play(b+at, "pick", n+offset, .258, length*.94, room=.012)


def brassworks():
    s = Song(32, 158, .02)
    for i, symbol in enumerate(forge_chords):
        b = i * 16
        n, _ = chord(symbol)
        drums(s, i, "rock", i % 8 == 7, i in (16,17))
        if i in (16,17):
            s.kit(b, "crush", .273, 0, .27)
            chord_hit(s, b, "organ", symbol, .125, 11, .23, .21, 48)
            arpeggio(s, i, symbol, "clav", .201, [0, 0, 1, 0, 2, 3, 2, 1], range(0,16,2), -.29, 1)
        else:
            guitars(s, b, n, i, i < 8 or i >= 24)
        # Bass guitar reinforcement and the clang of the works on the offbeat.
        for at in (0, 3, 6, 8, 10, 12, 14):
            s.play(b+at, "pick", n if n<40 else n-12, .239, 1.8, -.04, .035)
        if i%4 in (0, 2):
            s.kit(b, "crash", .35, .34, .21, -187)
            s.kit(b+6, "crush", .137, .4, .29)
            s.play(b+6, "bells", n+24, .104, 3, .42, .24)
        if i < 8 or i>=24:
            line(s, i, "organ", forge_a[i%8], .104, -.12, .15, .123)
            line(s, i, "solo", forge_a[i%8], .233, .083, .184, .085)
            if i>=24:
                line(s, i, "brass", forge_a[i%8], .165, .2, .19, .09, 12)
            if i % 2 == 1:
                for at in (0, 6, 12):
                    chord_hit(s, b+at, "brass", symbol, .093, 1.85, -.23, .17, 54)
        elif i < 16:
            line(s, i, "brass", forge_b[i%8], .33, -.07, .21, .11)
            line(s, i, "strings", forge_b[i%8], .173, .28, .23, .075, -12)
            chord_hit(s, b, "organ", symbol, .064, 12, -.33, .24)
        else:
            line(s, i, "solo", forge_c[i%8], .267, -.1, .16, .12)
            line(s, i, "lead", forge_c[i%8], .113, .27, .21, .135, -12)
    return s

# Starfall Spire. A bell chorale over triplet strings and festival drums.
spire_a = [
    "0G4/5 6C5/2 8Eb5/4 12G5/4",
    "0F5/3 3Eb5 4C5/4 8Ab4/6 14Bb4/2",
    "0G4/4 4Bb4/2 6Eb5/2 8G5/4 12Bb5/3",
    "0Ab5/3 3G5 4F5/4 8D5/5 14Bb4/2",
    "0C5/4 4Eb5/2 6F5/2 8Ab5/4 12G5/3",
    "0Eb5/3 3F5 4G5/4 8C5/5 14Eb5/2",
    "0F5/3 3Eb5 4C5/4 8Ab4/3 11Bb4 12C5/3",
    "0D5/4 4F5/2 6Eb5/2 8D5/3 11C5 12B4/4",
]
spire_b = [
    "0C5/3 3Eb5 4Ab5/5 10G5/2 12Eb5/3",
    "0D5/3 3F5 4Bb5/4 8Ab5/3 12F5/3",
    "0G5/4 4Eb5/4 8C5/4 12Bb4/3",
    "0G4/9 10Bb4/2 12C5/2 14Eb5/2",
    "0F5/3 3G5 4Ab5/4 8C6/4 12Ab5/3",
    "0G5/4 4Eb5/4 8G5/4 12C5/4",
    "0D5/2 3Eb5 4F5/4 8Bb5/3 11Ab5 12F5/3",
    "0G5/8 8D5/3 11C5 12B4/4",
]
spire_c = [
    "0C5/4 4G5/4 8Eb5/4 12C5/4",
    "0D5/4 4Bb5/4 8F5/4 12D5/4",
    "0Eb5/3 3G5 4Ab5/6 10G5/2 12Eb5/3",
    "0D5/4 4G5/4 8B4/8",
    "0C5/3 3Eb5 4G5/4 8C6/3 12G5/4",
    "0Ab5/4 4G5/4 8F5/3 11Eb5 12C5/4",
    "0Bb4/3 3C5 4D5/3 7Eb5 8F5/4 12Bb5/4",
    "0G5/6 6F5/2 8D5/4 12B4/4",
]
spire_chords = ("Cmadd AbM Ebadd Bb AbM Cm Fm7 G7 "
                "AbM Bb Cm7 Eb Fm7 Cm Bb G "
                "Cmadd Bb AbM G Cm Fm7 Bb G "
                "Cmadd AbM Ebadd Bb AbM Cm Fm7 G7").split()


def procession(s, bar, symbol, quiet=False):
    b = bar*16
    n, c = chord(symbol)
    chord_hit(s, b, "choir", symbol, .166, 14.8, .1, .31, 52, .1)
    chord_hit(s, b+.07, "strings", symbol, .12, 14, -.26, .19, 60)
    steps = [4*k/3 for k in range(12)]
    arpeggio(s, bar, symbol, "piano" if quiet else "stab", .19 if quiet else .244,
             [0, 2, 1, 3, 2, 1, 0, 2, 3, 4, 3, 2], steps, .41, 1, .2, .14)
    if bar % 4 == 0:
        s.play(b, "bells", n+12, .33, 14, -.34, .5)
        s.kit(b, "crash", .28, .26, .31, -220)
    s.play(b, "strings", n, .27, 14, -.19, .26)
    if quiet:
        s.kit(b, "taiko", .46, -.23, .43)
        return
    for k in (0, 4, 8, 12):
        s.kit(b+k, "subkick", .713 if k==0 else .491, room=.055)
        s.play(b+k, "pulse", n, .269, 3.3, -.01, .043)
        s.kit(b+k+8/3, "tamb", .135, .49, .21)
    for k in ([0, 3, 5, 6, 9, 11] if bar % 2 == 0 else [0, 2, 3, 6, 8, 9]):
        s.kit(b+k*4/3, "taiko" if k%3==0 else "tom", .38 if k%3==0 else .24,
              -.39 if k%2==0 else .37, .32, -100)
    for k in (4, 12):
        s.kit(b+k, "clap", .31, .27, .28)
        s.kit(b+k, "snare", .319, -.29, .32, -360)
    if bar%4==3:
        for k in range(6):
            s.kit(b+12+k*2/3, "floor" if k%3==0 else "tom", .23+k*.061, (k-2.5)*.22, .33, 242-k*86)


def spire():
    s = Song(32, 142)
    for i, symbol in enumerate(spire_chords):
        procession(s, i, symbol, i in (0, 1) or 16 <= i < 20)
        if i < 8 or i >= 24:
            line(s, i, "piano", spire_a[i%8], .377, -.1, .29, .17)
            line(s, i, "bells", spire_a[i%8], .233, .15, .32, .14)
            line(s, i, "strings", spire_a[i%8], .254, -.23, .31, .13, -12, .997)
            if i >= 24:
                line(s, i, "brass", spire_a[i%8], .198, .04, .29, .124, 0, .94)
        elif i < 16:
            line(s, i, "synth", spire_b[i%8], .265, -.11, .28, .184)
            line(s, i, "flute", spire_b[i%8], .188, .12, .27, .137)
            line(s, i, "strings", spire_b[i%8], .244, .29, .26, .14, -12)
        else:
            line(s, i, "choir", spire_c[i%8], .277, .18, .31, .18, -12, 1.1)
            line(s, i, "celeste", spire_c[i%8], .301, -.14, .32, .24)
            if i>=20:
                line(s, i, "lead", spire_c[i%8], .11, .11, .21, .14)
    return s

# Each guardian quotes the descending half-step from the Hush King's theme,
# then answers it on the instruments heard in their own world.
hush_a = [
    "0C5/2 3C5 4B4/2 6G4/2 8Ab4/2 10G4/2 13Eb4 14G4/2",
    "0C5/2 3C5 4B4/2 6G4/2 8Ab4/3 12B4/3",
    "0C5/2 3C5 4B4/2 6G4/2 8Ab4/3 12C5/2 14Eb5/2",
    "0D5/2 3B4 4G4/3 8Ab4/2 10B4/2 12D5/3",
    "0Eb5/6 7D5 8C5/2 11Ab4 12Eb4/2 14G4",
    "0Ab4/3 4C5/2 6F5/4 11Eb5 12C5/4",
    "0G5/3 4Eb5/2 6C5/2 8G4/2 10Ab4/2 12G4/3",
    "0D5/3 4B4/2 6G4/2 8D4/2 11G4 12B4/3",
]
hush_b = [
    "0Ab4/4 4C5/2 6Eb5/3 10Ab5/3 14G5/2",
    "0F5/4 4D5/2 6Bb4/3 10D5/3 14F5/2",
    "0G5/3 4Eb5/2 6G5/4 11Eb5 12C5/4",
    "0D5/2 3C5 4B4/3 8G4/2 10B4/2 12D5/3",
    "0C5/3 4Eb5/2 6F5/2 8Ab5/4 13G5 14F5",
    "0Eb5/2 3G5 4C5/4 8G4/2 11C5 12Eb5/4",
    "0F5/3 4D5/2 6B4/2 8G4/2 10Ab4/2 12B4/3",
    "0C5/3 4G4 6C5/2 8Eb5/2 10D5/2 12C5/2 14B4/2",
]
hush_chords = "Cm G7 AbM G7 AbM Fm Cm G7 AbM Bb Cm G Fm Cm G7 Cm".split()


def guardian(region):
    s = Song(16, [168, 176, 171, 158][region], [.24, .067, 0, 0][region])
    for i, symbol in enumerate(hush_chords):
        b = i*16
        n, c = chord(symbol)
        melody = (hush_a if i<8 else hush_b)[i%8]
        if region == 0:
            drums(s, i, "funk", i%4==3)
            for j in range(4):
                s.kit(b+j*4, "rim", .214, (-1)**j * .42, .13, -221 if j%2 else 285)
                s.play(b+j*4, "bass", n+[0, 7, 12, 7][j], .427, 2.94, room=.033)
                if j%2:
                    chord_hit(s, b+j*4+2, "brass", symbol, .151, 1.16, -.27, .18)
                else:
                    chord_hit(s, b+j*4+2, "rhodes", symbol, .146, 1.54, .33, .2)
            line(s, i, "sax" if i<8 else "brass", melody, .317, -.083)
            line(s, i, "celeste", melody, .17, .32, .21, .163, 12)
        if region == 1:
            drums(s, i, "liquid", i%4==3)
            chord_hit(s, b, "pad", symbol, .14, 14.3, .34, .21)
            for j in [0,3,6,7,10,13]:
                s.play(b+j, "pulse", n+(-12 if n>40 else 0), .343, 2.1 if j!=6 else .75, 0, .04)
            arpeggio(s, i, symbol, "marimba", .178, [0,2,1,0,3,2,1,0], range(0,16,2), -.49, 2, .31, .21)
            line(s, i, "flute" if i<8 else "synth", melody, .26, -.08, .28, .127)
            line(s, i, "choir", melody, .202, .14, .32, .11, -12)
            if i%2 == 1:
                line(s, i, "bells", melody, .131, .37, .32, .078, 12)
        if region == 2:
            drums(s, i, "rock", i%4==3)
            guitars(s, b, n, i)
            for k in (0,4,8,12):
                s.kit(b+k, "crush", .201, (-1)**(k//4)*.45, .21, 97*i % 342)
                s.play(b+k, "pick", n, .259, 3.2, room=.026)
            line(s, i, "solo" if i<8 else "brass", melody, .312, -.16)
            line(s, i, "organ", melody, .172, .19, .19, .091, 0 if i<8 else -12)
        if region == 3:
            procession(s, i, symbol)
            line(s, i, "brass", melody, .269, -.17, .32, .15)
            line(s, i, "strings", melody, .225, .15, .34, .12, -12)
            line(s, i, "bells", melody, .148, .27, .34, .117, 12)
            if i >= 8:
                chord_hit(s, b, "organ", symbol, .099, 12.8, -.11, .28, 47)
        if i%4 == 0:
            s.play(b, "bells", n+12, .42, 12, .22, .41)
            s.kit(b, "floor", .78, -.34, .34)
    return s

# Menu and homecoming reprise.
theme_hook = [
    "0C5/2 2D5/2 4F5/3 8A5/3 12G5/2 14F5/2",
    "0D5/4 5F5 6D5/2 8C5/4 13Bb4 14A4/2",
    "0G4/2 2Bb4/2 4D5/3 8F5/2 11D5 12Bb4/3",
    "0C5/4 4E5/2 6G5/5 12C5/2 14Bb4",
    "0A4/2 2C5/2 4F5/4 8A5/3 12C6/3",
    "0Bb5/3 4A5 6F5/4 10D5/2 12G5/4",
    "0F5/3 4D5/2 6C5/3 10Bb4/2 12G4/3",
    "0A4/4 4C5/3 8F5/6 14G4 15A4",
]
theme_answer = [
    "0Bb4/4 4D5/3 8F5/3 12Bb5/2 14A5/2",
    "0G5/4 4E5/3 8C5/4 14G4/2",
    "0A4/4 5C5 6F5/4 11E5 12C5/3",
    "0D5/6 6F5/2 8A5/4 13C6 14A5/2",
    "0Bb5/3 4F5/2 6G5/3 10F5/2 12D5/4",
    "0E5/4 4G5/2 6E5/3 10C5/2 12Bb4/2 14G4",
    "0A4/3 4C5/2 6F5/6 12A5/3",
    "0G5/3 4D5 6E5/4 10C5/2 12Bb4/2 14G4",
]
theme_chords = "F6 BbM Gm9 C9 F6 BbM C13 F6 BbM C13 Am7 Dm9 Gm9 C9 F6 C7".split()


def theme(finale=False):
    s = Song(16, 112 if finale else 138, .128)
    for i, symbol in enumerate(theme_chords):
        b = i*16
        melody = (theme_hook if i<8 else theme_answer)[i%8]
        n, c = chord(symbol)
        if finale:
            chord_hit(s, b, "choir", symbol, .1, 14.3, .17, .28, 57)
            chord_hit(s, b, "strings", symbol, .124, 14, -.26, .275)
            line(s, i, "piano", melody, .338, -.08, .28, .187)
            line(s, i, "strings", melody, .185, .23, .22, .12, -12)
            if i >= 8:
                line(s, i, "flute", melody, .179, -.07, .33, .14)
            arpeggio(s, i, symbol, "pluck", .174, [0,2,1,3,0,2,1,2], range(0,16,2), .39, 1)
            for j in [0, 8]:
                s.play(b+j, "bass", n if j==0 else n+7, .33, 7.5, room=.075)
            if i >= 4:
                drums(s, i, "funk", light=True)
        else:
            drums(s, i, "funk", i%8==7, i<2)
            for j in (0, 6, 10, 14):
                offset = {0:0, 6:7,10:0,14:12}[j]
                s.play(b+j, "bass", n+offset, .477, 2.8 if j!=14 else 1.77, room=.052)
            for at, length in [(0, 3.1), (6, 2.3), (11, 1.7), (14, 1.38)]:
                chord_hit(s, b+at, "rhodes", symbol, .136, length, -.34, .176)
            line(s, i, "lead" if i<8 else "brass", melody, .282, -.06, .183, .119)
            line(s, i, "sax", melody, .146, .21, .165, .12, -12)
            if i%2 != 0:
                for k in [4, 11]:
                    chord_hit(s, b+k, "brass", symbol, .089, 1.63, .31, .16, 55)
        line(s, i, "bells" if i < 2 or finale else "celeste", melody, .121 if finale else .19, .13, .26, .149, 0 if i < 2 else 12)
    return s

# Four sprint courses. Only the second halves quote the campaign melodies.
citrus = [
    "0A4/2 3C5 4D5 6F5/3 10A4/2 12C5/2 15D5",
    "0G5/3 4F5/2 6D5 7C5 8A4/2 10G4/3 14A4",
    "0Bb4/2 3D5 4F5 6G5/2 9F5 10D5 12Bb4/2 15D5",
    "0E5/2 3G5 4A5 6G5/3 10E5 12C5/2 14Bb4",
    "0A4/2 3C5 4D5 6F5/2 8G5/2 11A5 12C6/2 14A5",
    "0G5/3 4D5/2 6C5 7D5 8F5/3 12D5/2 14G4",
    "0Bb4/2 3D5 4F5 6G5/2 8Bb5/2 11G5 12F5/2 14D5",
    "0E5/2 3C5 4A4 6G4/2 9E4 10G4 12Bb4/2 14G4",
]
night = [
    "0G4/3 4Bb4 6D5/5 12A4 14Bb4",
    "0G4/3 4Bb4 6Eb5/5 12D5 14Bb4",
    "0A4/3 4C5 6F5/4 11G5 12A5/3",
    "0G5/2 3F5 4Eb5 6C5/4 12Bb4/3",
    "0G4/3 4Bb4 6D5/6 12G5/3",
    "0G4/3 4Bb4 6Eb5/5 12G5 14Bb5",
    "0A5/3 4G5/2 6F5/4 11D5 12C5/3",
    "0D5/2 3A4 4F#4 6A4/3 10C5/2 12D5/3",
]
redline = [
    "0E5/3 3D5 4E5 6G5/3 10E5/2 12B4/3",
    "0E5/3 3D5 4E5 6G5/3 10A5/2 12C6/3",
    "0B5/4 4G5/3 8D5/3 12B4/3",
    "0A4/3 4D5 6E5/2 8F#5/4 13E5 14D5/2",
    "0E5/3 3D5 4E5 6G5/3 10E5/2 12B4/3",
    "0C5/3 3B4 4C5 6E5/3 10A5/2 12G5/3",
    "0F#5/4 4A5/3 8D6/3 12A5/3",
    "0G5/3 4F#5 6D#5/2 8B4/4 13A4 14B4/2",
]
frost = [
    "0C5/4 6G4/2 8C5/2 10Eb5/2 12G5/4",
    "0Ab5/4 6G5/2 8Eb5/2 10C5/2 12Ab4/3",
    "0G4/2 3Bb4 4Eb5/3 8G5/2 10F5/2 12Eb5/4",
    "0D5/4 6F5/2 8Bb5/4 12Ab5/2 14F5/2",
    "0G5/4 6Eb5/2 8C5/2 10Eb5/2 12G5/4",
    "0Ab5/4 6G5/2 8Eb5/2 10C5/2 12Ab4/3",
    "0F4/2 3Ab4 4C5/3 8F5/2 10Ab5/2 12C6/4",
    "0B5/4 6G5/2 8D5/4 12B4/4",
]


def sprint(world):
    s = Song(16, [159, 149, 166, 174][world], .146 if world==0 else .014)
    harmony = [
        "F6 Dm7 Gm7 C9 F6 Dm7 Gm7 C9".split() + valley_chords[:8],
        "Gm EbM F6 Cm7 Gm EbM F6 D7".split() + grove_chords[:8],
        "Em C G D Em Am D B7".split() + forge_chords[8:16],
        "Cm AbM Eb Bb Cm AbM Fm G7".split() + spire_chords[:8],
    ][world]
    tune = [citrus + sunny, night + grove_a, redline + forge_b, frost + spire_a][world]
    for i, symbol in enumerate(harmony):
        b = i * 16
        n, c = chord(symbol)
        drums(s, i, "funk" if world==0 else "dance", i%8==7)
        if world == 0:
            for j in [0, 3, 6, 8, 11, 14]:
                s.play(b+j, "bass", n + (7 if j in (3,11) else 0), .44, 1.85, room=.045)
                s.kit(b+j, "conga", .23, .45, .14, 307 if j in (3,11) else -218)
            for j in (0, 3, 6, 10, 12):
                chord_hit(s, b+j, "pluck", symbol, .119, 1.2, -.43, .17, 56, .049)
                s.kit(b+j, "rim", .19, -.46, .106)
            line(s, i, "marimba", tune[i], .432, -.07, .23, .15)
            line(s, i, "flute" if i<8 else "sax", tune[i], .217, .07, .19, .114)
            if i%2 == 1:
                chord_hit(s, b+6, "brass", symbol, .112, 1.52, .38)
                chord_hit(s, b+10, "brass", symbol, .115, 1.88, .38)
            continue
        for j in range(0,16,2):
            s.play(b+j, "pulse", n + (12 if j%4==2 and world!=1 else 0),
                   .337 if j%4==2 else .186, 1.65, room=.031)
        if world == 1:
            chord_hit(s, b, "pad", symbol, .14, 14, -.33, .21)
            arpeggio(s, i, symbol, "arp", .135, [0,2,1,3,5,3,2,1], range(16), .47, 2, .18, .16)
            line(s, i, "lead", tune[i], .279, -.09, .23, .249)
            line(s, i, "synth", tune[i], .178, .13, .21, .17, -12)
            for j in (2, 6, 10, 14):
                chord_hit(s, b+j, "rhodes", symbol, .097, 1.35, -.38)
        if world == 2:
            for j in [2,6,10,14]:
                s.play(b+j, "drive", n if n>=36 else n+12, .196, 1.72, -.54, .137)
                chord_hit(s, b+j, "synth", symbol, .121, 1.57, .42, .17, 54)
            line(s, i, "synth", tune[i], .309, -.1, .217, .159)
            line(s, i, "brass", tune[i], .204, .136, .18, .121, -12)
            s.kit(b, "crash", .239, -.47, .24)
        if world == 3:
            chord_hit(s, b, "strings", symbol, .129, 15, .24, .298, 54)
            arpeggio(s, i, symbol, "piano", .154, [0,1,2,3,4,3,2,1], range(16), -.32, 2)
            line(s, i, "bells", tune[i], .206, .224, .27, .164, 12)
            line(s, i, "strings", tune[i], .291, .02, .31, .154)
            line(s, i, "lead", tune[i], .145, -.18, .255, .165)
    return s

def bell_run():
    """A 32-bar electro-swing chase. Each eight-bar band features one quartet."""
    import numpy as np
    from scipy.signal import resample_poly

    s = Song(32, 156, swing=.18, seed=607)
    samples = json.loads((GAME / "sounds.js").read_text().split(" = ", 1)[1].strip()[:-1])
    bells = {}

    def strike(at, name, transpose, volume, pan):
        # Reuse the exact struck metal, glass and telephone mechanisms from play.
        if name not in bells:
            pcm = np.frombuffer(base64.b64decode(samples[name]), dtype="<i2")
            bells[name] = resample_poly(pcm.astype(np.float32) / 32768, 441, 320)
        source = bells[name]
        pos = np.arange(0, len(source), 2 ** (transpose/12))
        body = np.interp(pos, np.arange(len(source)), source)
        wave = volume * body[:, None] * np.sqrt([1-pan, 1+pan])
        s.put(s.band, s.sample(at), wave)
        s.put(s.room, s.sample(at), .23 * wave)

    chords = ("C6 A7 Dm9 G13 C6 Em7 Dm7 G9 "
              "Am7 D9 G6 C9 FM9 Fm7 Dm9 G13 "
              "E7 E7 Am7 Am7 D9 D9 Dm7 G7 "
              "C6 A7 Dm9 G13 FM9 Fm7 C6 G13").split()
    hook = [
        "0G4/2 3C5 4E5/2 7D5 8C5/3 12G4/2 15A4",
        "0C#5/2 3E5 4G5/3 8E5/2 11C#5 12A4/3",
        "0F4/2 3A4 4C5/2 7A4 8E5/2 11D5 12C5/2 15A4",
        "0G4/3 4B4/2 7D5 8E5/2 11F5 12D5/2",
        "0G4/2 3C5 4E5/2 7G5 8A5/3 13G5 14E5/2",
        "0D5/3 4B4/2 7G4 8E4/3 12G4/2",
        "0F4/2 3A4 4C5/2 6D5 7E5 8F5/3 12E5 13D5 14C5/2",
        "0B4/3 4D5/2 7F5 8G5/2 11D5 12B4/3",
    ]
    middle = [
        "0E5/3 4C5/2 7B4 8A4/5 14C5/2",
        "0D5/3 4F#5/2 7E5 8D5/2 11C5 12A4/3",
        "0B4/2 3D5 4E5/3 8G5/4 14D5/2",
        "0E5/2 3D5 4C5/2 7Bb4 8G4/3 12E4/3",
        "0F4/5 7A4 8C5/3 12E5/2 15C5",
        "0Ab4/3 4C5/2 7Eb5 8F5/3 12Eb5/2",
        "0D5/3 4A4/2 7F4 8D4/2 11F4 12A4/3",
        "0B4/2 3D5 4F5/2 7A5 8G5/2 11F5 12D5/2 15B4",
    ]
    breakbeat = [
        "0E4/2 3G#4 4B4/2 6D5/2 8E5/3",
        "4B4/2 7D5 8E5/2 10G#5/2 12B5/3",
        "0A5/3 4E5/2 7C5 8B4/2 11C5 12A4/3",
        "4G4/2 7A4 8C5/2 11E5 12G5/2",
        "0F#5/2 3E5 4D5/2 7C5 8A4/3",
        "4D4/2 7F#4 8A4/2 11C5 12F#5/3",
        "0F5/2 3D5 4C5/2 7A4 8F4/2 11A4 12D5/2",
        "0B4/3 4G4/3 8F4/2 12D4/2 15G4",
    ]
    ending = hook[:4] + middle[4:6] + [
        "0E5/3 4C5/2 7G4 8A4/2 11C5 12E5/3",
        "0G5/2 3E5 4D5/2 7B4 8G4/2 11D4 12F4 13G4 14A4 15B4",
    ]
    tune = hook + middle + breakbeat + ending
    for i, symbol in enumerate(chords):
        b, j = i*16, i%8
        part = i//8
        n, intervals = chord(symbol)
        drums(s, i, ["funk","liquid","rock","dance"][part], j==7, 8<=i<=9)
        if j in (0,4):
            s.kit(b, "crash", .225, .46, .26)
        # Slapped walking bass with a pickup into the next root.
        root, _ = chord(chords[(i+1)%32])
        for k, delta, length in [(0,0,2.61), (3,12,.79), (4,intervals[1],2.72),
                                 (7,7,.75), (8,7,3.58), (12,12,1.63), (14,root-n-1,1.77)]:
            s.play(b+k, "bass", n+delta, .414 if k%4==0 else .31, length, room=.035)
        for k in (2,6,10,14):
            chord_hit(s, b+k+.17, "piano", symbol, .142, 1.1, -.29, .19, 53, .052)
        if part!=2:
            line(s, i, ["sax","flute","brass","brass"][part], tune[i], .365, -.047, .169, .091)
            line(s, i, "marimba" if part!=3 else "bells", tune[i], .241, .17, .22, .156)
            if j%2:
                for k in (0, 6, 10):
                    chord_hit(s, b+k, "brass", symbol, .127, 1.46, .26, .18, 53)
        else:
            line(s, i, "sax" if j%2 else "synth", tune[i], .37, .102, .18, .127)
            line(s, i, "brass", tune[i], .217, -.17, .23, .14, -12)
            for k in (0,3,6,10):
                s.play(b+k, "drive", n+12, .207, 1.73, -.54, .12)
        if part==3:
            chord_hit(s, b, "strings", symbol, .128, 14, .32, .286, 57)
        if part==0:
            for k in ((2, 7, 10, 14) if j%2==0 else (2,6,11)):
                strike(b+k, "cow", -5, .235, .21)
            if j in (0,4):
                strike(b, "desk", -5, .266, -.27)
                strike(b+6, "bike", 0, .21, .44)
            if j in (2,6):
                strike(b+8, "school", 2, .21, -.39)
        elif part==1:
            strike(b+2, "sleigh", 1, .119, -.54)
            strike(b+10, "sleigh", 0, .148, .45)
            if j in (0,4):
                strike(b, "bowl", n-36, .23, -.26)
                strike(b+8, "windbell", 0, .205, .52)
            if j==2:
                strike(b, "temple", -5, .37, .13)
        elif part==2:
            if j in (0,4):
                strike(b, "boxing", 4 if j==0 else 2, .267, -.38)
                strike(b+10, "alarm", 4 if j==0 else 2, .122, .42)
            if j in (2,6):
                strike(b, "train", n-36, .293, .28)
            if j==7:
                strike(b, "phone", -5, .222, -.37)
        else:
            if j in (0,6):
                strike(b, "cathedral", 0, .314, .12)
                strike(b+6, "wedding", 0, .166, -.41)
            if j==2:
                strike(b, "tubes", 2, .237, .37)
            strike(b+8, "crystal", n-36, .183, .45)
    return s


# Optional doors get a shorter A/B score. The first three notes of each
# entrance (root, fifth, third) come back on a different instrument in bar 9.
def vault(world):
    s = Song(16, [132, 112, 154, 144][world], [.29, .06, .092, 0][world])
    harmony = [
        "F6 D7 Gm7 C9 F6 Am7 Gm7 C7 BbM Bbm F6 D7 Gm7 C9 F6 C7",
        "Gm9 Cm9 FM9 BbM EbM9 Am7 Dsus D7 Gm9 BbM Cm9 F9 EbM9 Cm9 Dsus D7",
        "Em7 C9 Em7 B7 Am7 G D B7 CM Em7 Am7 B7 Em7 D Am7 B7",
        "Cadd G6 Am7 Fadd Dm7 Gsus Em7 G C6 E7 Am7 Fadd Dm7 Em7 Fadd G7"
    ][world].split()
    melody = [
      [
        "0F4/2 3C5 4A4/2 7C5 8D5/3 12C5/2 14A4", "0F#4/3 4A4/2 7C5 8D5/2 10F#5/2 14D5",
        "0Bb4/3 4G4/2 7A4 8Bb4/2 10D5 12F5/3", "1E5 2D5/2 5C5 7G4/3 12E4 14G4",
        "0F4/2 3C5 4A4/2 7C5 8F5/3 12D5/2 15C5", "0E5/3 4C5/2 7A4 8G4/3 13C5/2",
        "0Bb4 2A4 4G4/2 6D4/2 10F4 12G4/3", "0E4/2 4G4/2 7A4 8Bb4/3 14C5",
        "0Bb4/2 3F5 4D5/3 8F5/2 10G5 12F5/3", "1Db5/2 4C5 6Bb4/2 10G4/3 14F4",
        "0A4/2 3C5 4D5/2 8C5/3 12A4/2 14G4", "0F#4/2 4A4/3 7C5 8D5/3 12F#5",
        "0G5/3 4F5 6D5/2 10Bb4/2 12G4/3", "0E4/2 3C5 4Bb4/3 8G4/2 12E4/2 14G4",
        "0F4/2 3C5 4A4/4 10F5/3", "0G4/2 4Bb4/2 7G4 8E4/2 11C4 14E4"
      ],[
        "0G4/3 3D5/2 6Bb4/4 11A4/2 14G4/2", "0Eb4/3 4G4/2 6Bb4/2 9C5/3 12D5/3",
        "0A4/6 7C5 8E5/3 13C5/2", "0D5/5 6A4/2 9Bb4/3 13F4/2",
        "0G4/3 3Bb4/3 7D5/2 10F5/4 14D5", "0E5/4 6C5/2 9B4/2 12A4/3",
        "0D5/3 4A4/2 6C5/4 12G4/2", "0F#4/6 10A4 12C5/2 14A4",
        "0G4/3 3D5/2 6Bb4/5 12F5/3", "0D5/4 6F5/2 9A5/4 14F5/2",
        "0G5/5 6Eb5/2 8D5/3 13C5/2", "0A4/3 3C5/4 9Eb5/2 12G5/3",
        "0F5/3 4D5/2 6Bb4/5 13G4/2", "0Eb4/3 4G4/2 6Bb4/2 10D5/3 14C5",
        "0A4/5 6D5/3 10C5/3 13G4/2", "0F#4/7 9D4/2 12A4/2"
      ],[
        "0E4/2 3B4 4G4/2 7E4 10D5 12B4/2 15G4", "0E4/2 3G4 5Bb4/2 8C5/3 12D5/2 14C5",
        "0B4/3 4G4/2 7E4 8G4/3 12B4 14D5", "0D#5/2 3B4 6F#4 8A4/3 14D#4",
        "0E4/2 3C5 4A4/2 7E4 10G5 12E5/2 15C5", "0B4/2 3G4 5D5/3 10B4/2 13A4/2",
        "0F#4/3 4D4 6F#4/2 9A4/2 12D5/3", "0D#5/3 4F#5/3 8B4/3 13F#4 15D#4",
        "0C5/2 3G5 4E5/2 7C5 10B4/3 14G4", "0B4/2 3E5 6D5/2 8B4/2 12G4/3",
        "0A4/2 3G4 4E4/2 7C5 8A4/3 12E5/2", "0D#5/3 4B4 8A4/2 11F#4 14D#4",
        "0E4/2 3B4 4G4/2 7E4 10D5 12E5/3", "0F#5/3 6D5 8A4/2 11F#4/2 14D4",
        "0E4 2G4 4A4/2 7C5 8E5/2 12C5/2", "0B4/3 5A4 6F#4 8D#4/3 13B3/2"
      ],[
        "0C5/3 3G5/2 6E5/5 12D5/2 14C5/2", "0B4/5 6D5/2 8G5/4 14E5",
        "0A5/4 6G5/2 8E5/3 12C5/3", "0A4/3 3C5/3 6G4/3 12F4/3",
        "0D4/3 3A4/2 6F4/4 12C5/3", "0D5/4 4C5/2 6G4/3 10B4/5",
        "0E5/3 4D5/2 6B4/3 12G4/2", "0A4/4 6B4/2 8D5/3 12G5/4",
        "0C5/3 3G5/2 6E5/5 12G5/3", "0B5/4 6G#5/2 8E5/4 13B4/3",
        "0C5/3 3E5/2 6A5/4 11G5/2 14E5/2", "0F5/5 6C5/3 10A4/5",
        "0D5/3 3A5/2 6F5/5 12D5/3", "0B4/3 3D5/2 6G5/3 10E5/5",
        "0C5/4 6A4/2 8G4/3 12C5/3", "0D5/3 3F5/2 6B4/6 13G4/2"
      ]
    ][world]
    for i, symbol in enumerate(harmony):
        b = i*16
        root, tones = chord(symbol)
        back = i>=8
        if world == 0:
            # Stride left hand against a swung reed and honky-tonk piano.
            for j,n in enumerate([root,root+tones[1],root+7,chord(harmony[(i+1)%16])[0]-1]):
                s.play(b+4*j, "bass", n, .47 if j%2==0 else .37, 2.7, room=.04)
                s.kit(b+4*j, "kick" if j%2==0 else "rim", .62 if j%2==0 else .32)
                s.kit(b+4*j+2, "ride", .148, .44)
            for k in ([4,10,13] if i%2 else [3,6,12]):
                chord_hit(s,b+k,"piano",symbol,.13,1.38,-.21,.09,53)
            line(s,i,"piano" if back else "sax",melody[i],.355,.1,.16,.051)
            if back:
                line(s,i,"marimba",melody[i],.19,-.34,.18,.055,12)
            if i%4==3:
                chord_hit(s,b+10,"brass",symbol,.118,2.31,.36,.22,58)
                s.kit(b+15,"snare",.31,-.24)
        elif world == 1:
            # Bossa. Thumb, fifth, thumb, fifth. The claves span two bars.
            for j in (0,6,8,14):
                s.play(b+j,"bass",root+(7 if j>=8 else 0),.44,3.85 if j%8==0 else 1.54,room=.055)
                s.kit(b+j,"kick",.55 if not j%8 else .34)
            for j in (0,3,6,10,13):
                chord_hit(s,b+j,"rhodes",symbol,.115,2.12,-.28,.22)
            for j in ([0,6,12] if i%2==0 else [4,10]):
                s.kit(b+j,"rim",.37,.33,.18,170)
            for j in range(16):
                s.kit(b+j,"shaker",.102 if j%4==2 else .046,-.45)
            for j in (3,7,9,14):
                s.kit(b+j,"conga",.198,.51,.24,230 if j==9 else -186)
            line(s,i,"marimba" if back else "flute",melody[i],.35,.17,.35,.161)
            if back:
                chord_hit(s,b,"pad",symbol,.092,13.4,0,.41)
                line(s,i,"celeste",melody[i],.113,-.31,.36,.18,12)
        elif world == 2:
            # Half-time snare, winding pulse bass, offbeat organ stabs.
            for j in ([0,3,6,13] if i%2 else [0,6,10,14]):
                s.kit(b+j,"subkick",.85 if j<8 else .69,room=.045)
            s.kit(b+8,"break",.73)
            s.kit(b+8.04,"clap",.26,-.26,.23)
            for j in range(0,16,2):
                s.kit(b+j,"open" if j==14 else "hat",.144,.33)
            for j,k in enumerate([0,0,12,7,0,12,0,7]):
                s.play(b+j*2,"pulse",root+k,.43 if not k else .27,1.58,room=.062)
            for k in [2,7,12]:
                chord_hit(s,b+k,"organ",symbol,.099,1.25,-.45,.09)
            line(s,i,"synth" if back else "brass",melody[i],.327,.071,.14,.147)
            arpeggio(s,i,symbol,"arp",.108,[0,1,2,1],range(1,16,2),.37)
            if i%4==3:
                for j in (11,12,14,15):
                    s.kit(b+j,"tom",.34,.41-j*.047,.17,(14-j)*77)
        else:
            # A dancing music box over strings, with answering chimes.
            for k in [0,6,12]:
                s.play(b+k,"pick",root+(7 if k==6 else 0),.36,3.31,room=.16)
                s.kit(b+k,"taiko",.47 if k==0 else .29,room=.27)
            chord_hit(s,b,"strings",symbol,.131,14.72,-.19,.31,51,.14)
            arpeggio(s,i,symbol,"piano",.159,[0,2,1,2,3,2,1,2],range(0,16,2),-.48,room=.27)
            line(s,i,"celeste",melody[i],.31,.28,.36,.105)
            line(s,i,"flute" if back else "bells",melody[i],.20 if back else .145,-.13,.29,.11,-12)
            if back:
                for j in (2,4,7,10,14):
                    s.kit(b+j,"tamb",.143,.39,.19)
    return s

# Key offsets for the pitch-matched in-game handbells, in semitones above C.
tracks = [
    ("Sunbeam Strut", "Valley funk", 5, valley),
    ("Lantern Flight", "Liquid breaks", -5, grove),
    ("Hot Rivets", "Arcade rock", 4, brassworks),
    ("Cathedral Sky", "Orchestral dance", 0, spire),
    ("Tick Tock Swing", "Baron Tick", 0, lambda: guardian(0)),
    ("Wings After Dark", "Madame Luna", 0, lambda: guardian(1)),
    ("Scrap Metal", "Major Brass", 0, lambda: guardian(2)),
    ("King of Quiet", "The Hush King", 0, lambda: guardian(3)),
    ("Citrus Sprint", "Zest", 5, lambda: sprint(0)),
    ("Neon Nocturne", "Riff", -5, lambda: sprint(1)),
    ("Redline", "Ember", 4, lambda: sprint(2)),
    ("Glacier Glide", "Pearl", 0, lambda: sprint(3)),
    ("Belle Bellwether", "Opening theme", 5, theme),
    ("The Valley Rings", "Homecoming", 5, lambda: theme(True)),
    ("Bell Street Shuffle", "Electro swing", 0, bell_run),
    ("Applejack Stomp", "Stride piano", 5, lambda: vault(0)),
    ("Dew on Velvet", "Forest bossa", -5, lambda: vault(1)),
    ("Switchyard Slide", "Half-time funk", 4, lambda: vault(2)),
    ("Gilded Wings", "Music box", 0, lambda: vault(3)),
]


def build():
    data = []
    for i, (title, style, key, arrange) in enumerate(tracks):
        song = arrange()
        path = OUT / f"{i+1:02} {title}.mp3"
        mp3(song.render(), path, title)
        print(path.name, f"{song.size/RATE:.2f}s", flush=True)
        data.append(dict(title=title, style=style, key=key, bpm=song.bpm, bars=song.bars,
                         mp3=base64.b64encode(path.read_bytes()).decode()))
    (GAME / "soundtrack.js").write_text("// Generated by sound/album.py\nconst album = " + json.dumps(data) + ";\n")


if __name__ == "__main__":
    build()
