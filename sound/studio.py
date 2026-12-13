"""Render original instruments, percussion and stereo loops for Belle Bellwether.

This is an offline asset tool. Nothing here runs in the game.
"""
from functools import lru_cache
import subprocess
import numpy as np
from numpy import cos, sin, exp, pi, tanh
from scipy.signal import butter, sosfilt, oaconvolve

RATE = 44100
TAU = 2 * pi


def times(length):
    return np.arange(round(length * RATE)) / RATE


def freq(n):
    return 440 * (2 ** ((n - 69) / 12))


def phase(hz):
    return TAU / RATE * np.cumsum(hz)


def peak(x):
    return x / max(1e-6, abs(x).max())


def filt(x, cutoff, kind="lowpass", order=2):
    sos = butter(order, cutoff, btype=kind, fs=RATE, output="sos")
    return sosfilt(sos, x, axis=0)


def band(x, lo, hi, order=2):
    return filt(x, [lo, hi], "bandpass", order)


def smooth(t, length):
    return np.clip(t / length, 0, 1)


def noise(t, rng, low, high):
    x = band(rng.normal(size=len(t)), low, high)
    return x / max(1e-8, x.std())


def cymbal(t, rng, bell, tail, brightness):
    # Several closely spaced modes around the bow and a bright, short stick hit.
    x = noise(t, rng, brightness, 15900)
    metal = np.zeros_like(t)
    for f in [551, 839, 1179, 1745, 2335, 2831, 3962, 4181, 5519, 7219, 8511, 9513]:
        for scale in [0.99, 1, 1.006]:
            metal += sin(TAU * f * scale * t + rng.uniform(-pi, pi)) * exp(-t * (f / 6200) / tail)
    return ((0.48 * x + metal * bell) * exp(-t / tail)
            + noise(t, rng, 4550, 12800) * exp(-t * 49))


@lru_cache(None)
def drum(name, variation=0):
    rng = np.random.default_rng(27 + variation + sum(map(ord, name)))
    t = times({"crash": 3, "ride": 1.2, "hat": .14, "shaker": .19,
               "kick": .45, "clap": .42, "rim": .28}.get(name, .72))

    def air(lo, hi):
        return noise(t, rng, lo, hi)

    if name in ("kick", "subkick"):
        base = 52 if name == "kick" else 45
        p = phase(base + 173 * exp(-t * 58) + 190 * exp(-t * 260))
        x = (sin(p) + .22 * sin(p * 2.02) * exp(-t * 24) + .21 * sin(3 * p) * exp(-t * 36))
        x *= exp(-t * (14 if name == "kick" else 9))
        x += .34 * air(750, 5000) * exp(-t * 240) + .1 * air(85, 300) * exp(-t * 28)
        x = tanh(1.55 * x)
    elif name in ("snare", "break", "rim"):
        note = {"snare": 189, "break": 226, "rim": 355}[name]
        p = phase(note + 73 * exp(-t * 55) + 140 * exp(-t * 266))
        shell = (sin(p) + .52 * sin(p * 1.57) + .32 * sin(p * 2.22)) * exp(-t * 30)
        wires = air(1030, 11100) * (.34 * exp(-t * 22) + .14 * exp(-t * 11))
        if name == "rim":
            x = .4 * shell + .33 * sin(p * 2.57) * exp(-t * 38) + .29 * wires
        else:
            x = .83 * shell + .35 * air(340, 1480) * exp(-t * 27) + wires
            x += .32 * sin(p * 3.17) * exp(-t * 85)
            if name == "break":
                x = .65 * x + .5 * wires
                x *= exp(-t * 4)
        x = tanh(1.48 * x)
    elif name == "clap":
        env = sum(np.where(t >= dt, exp((dt - t) * speed), 0)
                  for dt, speed in [(0, 232), (.011, 155), (.019, 220), (.032, 19)])
        x = tanh(env * (.63 * air(850, 1950) + .38 * air(1800, 8400)))
    elif name == "shaker":
        x = air(4600, 14500) * smooth(t, .025) * exp(-t * 33)
    elif name == "crash":
        x = cymbal(t, rng, .046, .65, 3100) * (.5 + smooth(t, .14))
        x += .19 * air(920, 4000) * exp(-t * 2.7)
    elif name in ("hat", "open", "ride"):
        amount, tail, cutoff = {"hat": (.025, .026, 7300), "open": (.025, .136, 6400),
                                "ride": (.084, .29, 4600)}[name]
        x = cymbal(t, rng, amount, tail, cutoff)
    elif name in ("tom", "floor", "taiko", "conga"):
        base = {"tom": 155, "floor": 98, "taiko": 74, "conga": 324}[name]
        p = phase(base + base * .34 * exp(-t * 18))
        x = (sin(p) + .46 * sin(p * 1.61) * exp(-t * 7) + .25 * sin(p * 2.19)) * exp(-t * 9)
        x += .18 * air(320, 4000) * exp(-t * 67)
        if name == "taiko":
            x += .15 * air(55, 435) * exp(-t * 6)
        if name == "conga":
            x *= exp(-t * 12)
        x = tanh(x * 1.36)
    elif name == "tamb":
        x = air(6300, 14700) * (exp(-t * 21) + .3 * exp(-t * 81)) * (1 + .38 * sin(173 * t))
    elif name == "crush":
        x = tanh(.9 * air(150, 4200) + .58 * sin(phase(300 * exp(-t * 11) + 49))) * exp(-t * 8)
    else:
        raise ValueError(name)
    return peak(x * smooth(t, .0005) * smooth(t[-1] - t, .028)).astype(np.float32)


def struck(t, f, modes):
    x = np.zeros_like(t)
    for k, (ratio, level, decay) in enumerate(modes):
        r = TAU * f * ratio
        if f * ratio > 18000:
            continue
        x += level * (sin(r * t + k) + .45 * sin((r * 1.0019 + 2) * t + k)) * exp(-t / decay)
    return x


def bell(t, f):
    return struck(t, f, [(.5, .25, 1.21), (1, 1, .97), (1.204, .105, .57),
                          (1.503, .17, .66), (2.001, .53, .41), (2.56, .14, .24),
                          (2.993, .15, .17), (3.42, .09, .12), (4.22, .075, .08),
                          (5.43, .075, .039), (6.83, .095, .017)]) * smooth(t, .0013)


def pluck(t, f, rng, slap=False):
    # Partial-dependent damping and a very short pitch bend at the bridge.
    length = .87 if slap else 1.3
    p = phase(f * (1 + .023 * exp(-t * 55) + .006 * exp(-t * 8)))
    x = np.zeros_like(t)
    for i in range(1, min(28, int(17000 / f))):
        gain = sin(i * (.37 if slap else .53)) / (i ** 1.14)
        x += gain * cos(p * i * (1 + .000021 * i * i)) * exp(-t * (1 / length + .26 * i + .051 * i*i))
    x += .067 * noise(t, rng, 2000, 7000) * exp(-t * 100)
    return tanh(1.83 * x) * smooth(t, .0025)


def strings(t, f, rng):
    p = TAU * f * t
    x = np.zeros_like(t)
    for cents in (-12, -5, 2, 8, 11):
        vibrato = .0035 * sin(TAU * rng.uniform(4.65, 5.4) * t + rng.uniform(-pi, pi))
        a = phase(f * 2**(cents / 1200) * (1 + vibrato)) + rng.uniform(-pi, pi)
        x += (a / pi + 1) % 2 - 1
    return filt(x, 4800) + .65 * band(x, 520, 950) + .41 * sin(p)


@lru_cache(None)
def instrument(name, note):
    """One sustained sample per pitch. Note durations and tails are handled by the mixer."""
    rng = np.random.default_rng(note * 481 + sum(map(ord, name)))
    f = freq(note)
    t = times({"bells": 3.6, "strings": 3.1, "pad": 3.1, "choir": 3.1, "celeste": 2.3,
               "pick": 1.3, "clav": .73, "bass": 1.25, "muted": .44,
               "marimba": 1.22, "pluck": 1.4, "stab": .6, "piano": 2.75}.get(name, 2.05))
    p = TAU * f * t
    start = .003

    def air(lo, hi):
        return noise(t, rng, lo, hi)

    if name == "bells":
        x = bell(t, f)
        start = .001
    elif name in ("bass", "pick", "clav", "pluck"):
        x = pluck(t, f, rng, name != "pluck")
        if name == "bass":
            x = filt(x, 2450) + .43 * sin(p) * exp(-t * 3.8)
        elif name == "clav":
            x = tanh(2 * x + 3.7 * band(x, 690, 1760)) * exp(-t * 10)
        elif name == "pick":
            x = tanh(2.9 * x) + .22 * sin(p) * exp(-t * 4.5)
        else:
            x += .19 * sin(p * 2.003) * exp(-t * 7)
    elif name in ("sub", "pulse"):
        o = phase(f * (1 + .044 * exp(-t * 72)))
        x = sin(o) + .13 * sin(o * 2) + .27 * sin(3.002 * o)
        x += .135 * sin(.997 * o + .6 * sin(4 * o))
        if name == "pulse":
            x += .73 * ((o / pi + 1) % 2 - 1) * (.35 + .65 * exp(-t * 16))
        x = filt(tanh(1.45 * x), 230 if name == "sub" else 920)
        start = .006
    elif name in ("rhodes", "piano"):
        if name == "piano":
            x = struck(t, f, [(1, 1, .85), (2.001, .48, .74), (3.006, .31, .52), (4.012, .26, .32),
                              (5.023, .29, .23), (6.037, .17, .22), (7.064, .12, .12), (9.095, .11, .13)])
            x += .09 * air(600, 2800) * exp(-t * 72)
        else:
            x = sin(p + (1.24 * exp(-t * 16) + .24 * exp(-t * 3)) * sin(p * 2.003)) * exp(-t * 1.35)
            x += .35 * sin(p * 1.004 + .55 * sin(p)) * exp(-t * 1.8)
            x += .22 * sin(p * 3.493) * exp(-t * 15) + .14 * sin(p * 6.998) * exp(-t * 23)
            x = tanh(1.36 * x) * (1 + .067 * sin(t * 27))
    elif name in ("celeste", "marimba"):
        modes = ([(1, 1, .53), (2.006, .31, .19), (3.997, .24, .11), (5.28, .14, .06)]
                 if name == "celeste" else [(1, 1, .24), (3.973, .51, .058), (9.71, .32, .031), (1.99, .3, .1)])
        x = struck(t, f, modes) + .17 * air(720, 3200) * exp(-t * 160)
    elif name in ("brass", "sax"):
        # Pitch scoops, delayed vibrato and brass partials that open up after the attack.
        sax = name == "sax"
        vibrato = sin(TAU * (5.31 + .23 * sin(t * 5)) * t) * smooth(t - .11, .28)
        q = phase(f * (1 + .006 * vibrato - (.089 if sax else .043) * exp(-t * 84)))
        x = np.zeros_like(t)
        brightness = smooth(t, .026) * (.57 + .43 * exp(-t * 3.5))
        for i in range(1, min(17, int(16800 / f))):
            level = (1.3 if i in (2, 3) else 1) / i ** (.9 if sax else .83)
            if sax:
                level *= .85 + 1.55 * exp(-((i * f - 1230) / 451) ** 2)
            group = sin(q * i + .23 * i)
            if not sax:
                group += .65 * sin(q * i * 1.0052 + 1.2) + .73 * sin(q * i * .9942 + .61)
            x += level * group * (1 if i < 3 else brightness**(i * .27))
        x = filt(x, 6450)
        x += .07 * air(600, 2800) * (.18 + exp(-t * 30))
        x = tanh(.91 * x) * (.74 + .26 * exp(-t * 4))
        start = .012 if sax else .02
    elif name == "flute":
        v = .0052 * sin(t * 33) * smooth(t - .11, .19)
        q = phase(f * (1 + v - .028 * exp(-t * 62)))
        x = sin(q) + .32 * sin(2 * q + .3) + .19 * sin(3 * q + .4)
        x += .16 * air(f*1.3, f*2.75) * (.29 + exp(-t * 18))
        x *= .95 + .05 * sin(31 * t)
        start = .026
    elif name in ("pad", "choir", "strings", "stab"):
        x = strings(t, f, rng)
        if name == "pad":
            x = filt(x, 1320) + .41 * sin(p) + .29 * sin(p * 2)
            start = .124
        elif name == "choir":
            x = .22 * filt(x, 810) + band(x, 640, 815) + .75 * band(x, 990, 1330) + .42 * band(x, 2700, 3210)
            start = .121
        elif name == "strings":
            start = .071
        else:
            x *= exp(-t * 10)
            start = .014
    elif name in ("lead", "synth", "arp"):
        q = phase(f * (1 + sin(t * 36) * .006 * smooth(t - .16, .22) - .021 * exp(-t * 91)))
        saw = (q / pi + 1) % 2 - 1
        if name == "lead":
            x = sin(q + .57 * sin(q * 2 + .32 * sin(t * 17))) + .77 * sin(q * 1.005) - .5 * saw
            x += .22 * sin(q * 2.003 + .6 * sin(q * 3))
        else:
            x = saw + ((q * 1.006 / pi + .93) % 2 - 1) + ((q * .993 / pi + 1.18) % 2 - 1)
            x = filt(x, 4300) * (.48 + .52 * exp(-t * 13))
        if name == "arp":
            x = (filt(x, 1240) + x * exp(-t * 20)) * exp(-t * 6.2)
    elif name in ("drive", "muted", "solo"):
        # A pick at the bridge, two strings into a soft-clipped amp, then a band-limited cabinet.
        q = phase(f * (1 - (.061 if name=="solo" else .012) * exp(-t * 43)
                         + (.009 if name == "solo" else .0015) * sin(31 * t) * smooth(t - .17, .22)))
        x = np.zeros_like(t)
        for ratio in ([1, 1.005] if name == "solo" else [1, 1.498, 2.007]):
            for i in range(1, 10):
                x += sin(q * i * ratio + .16*i) * sin(.64*i) / i**1.15 * exp(-t * (.24 + .46*i))
        x += .23 * air(1100, 4100) * exp(-t * 75)
        if name == "solo":
            x = tanh(4.7 * x + .18)
            x = band(x, 188, 4680, 4) + .53 * band(x, 1360, 2100)
        else:
            x = band(x, 130, 4670) + 1.27 * band(x, 1140, 3000)
            x = tanh(x * 11 + .4)
            x = band(x, 126, 5040, 4) + .84 * band(x, 1750, 2820) + .62 * band(x, 3410, 4090)
            x = tanh(x * 1.23)
            if name == "muted":
                x = filt(x, 3160) * exp(-t * 11)
    elif name == "organ":
        x = sum(amp * sin(p * m) for m, amp in [(1,1), (2,.76), (3,.31), (4,.51), (6,.21), (8,.15)])
        x = tanh(x * (1 + .21 * sin(29*t))) + .24 * sin(p * 3) * exp(-t * 11)
    else:
        raise ValueError(name)
    x *= smooth(t, start) * smooth(t[-1] - t, .06)
    return peak(x).astype(np.float32)

# Render on a sixteenth-note grid. Odd steps can swing. All tails wrap naturally
# to the beginning of the loop, including the room and the tempo-synced delays.
class Song:
    def __init__(self, bars, bpm, swing=0., seed=36):
        self.rng = np.random.default_rng(seed)
        self.bpm = bpm
        self.bars = bars
        self.swing = swing
        self.step = RATE * 15 / bpm
        self.size = round(self.step * 16 * bars)
        self.dry = np.zeros((self.size, 2), np.float32)
        self.band = np.zeros_like(self.dry)
        self.delay = np.zeros_like(self.dry)
        self.room = np.zeros_like(self.dry)
        self.duck = np.ones(self.size, np.float32)

    def sample(self, start):
        return round((start + self.swing * (start % 2 == 1)) * self.step)

    def put(self, buf, start, x):
        loc = start % self.size
        n = min(len(x), self.size - loc)
        buf[loc:loc+n] += x[:n]
        if n < len(x):
            buf[:len(x)-n] += x[n:]

    def play(self, start, name, note, volume, length=None, pan=0., room=.1, delay=0., tune=0, tight=False):
        drums = note is None
        bass = name in ("sub", "bass", "pick", "pulse")
        pos = self.sample(start)
        if not (tight or bass or name in ("kick", "subkick")):
            pos += round(self.rng.normal(0, 87))
        if drums:
            data = drum(name, int(self.rng.integers(3)))
        else:
            data = instrument(name, note)
        if tune:
            indices = np.arange(0, len(data), 2 ** (tune / 1200))
            data = np.interp(indices, np.arange(len(data)), data)
        if length is not None:
            release = {"bass": .028, "sub": .028, "pulse": .029, "pick": .023, "drive": .058,
                       "strings": .181, "pad": .32, "choir": .34, "bells": .32, "rhodes": .154,
                       "marimba": .123, "piano": .18, "arp": .083}.get(name, .055)
            hold = round(self.step * length)
            end = min(len(data), hold + int(release * RATE))
            data = data[:end].copy()
            if end > hold:
                data[hold:] *= np.linspace(1, 0, end - hold, dtype=np.float32) ** 1.55
        level = volume * self.rng.uniform(.958, 1.025)
        gain = np.sqrt([1 - pan, 1 + pan]) * level
        x = data[:,None] * gain.astype(np.float32)
        self.put(self.dry if drums or bass else self.band, pos, x)
        if room:
            self.put(self.room, pos, x * room)
        if delay:
            self.put(self.delay, pos, x * delay)
        if name in ("kick", "subkick", "taiko"):
            t = times(.21)
            amount = .35 if name == "subkick" else .18
            self.put(self.duck, pos, -amount * (exp(-t*21) - exp(-t*600)))

    def kit(self, start, name, volume, pan=0., room=.08, tune=0):
        self.play(start, name, None, volume, pan=pan, room=room, tune=tune)

    def render(self):
        # Stereo chamber, arranged early reflections followed by a diffuse tail.
        t = times(1.72)
        rng = np.random.default_rng(36)
        for channel in (0, 1):
            ir = band(rng.normal(size=len(t)), 290, 6900) * exp(-t * 5.9) * smooth(t - .033, .038)
            ir /= np.linalg.norm(ir) * 1.14
            for dt, gain in [(.013, .33), (.024, -.27), (.043, .23), (.079, -.18)]:
                ir[round((dt + rng.uniform(0, .01)) * RATE)] += gain
            v = .7 * self.room[:,channel] + .3 * self.room[:,1-channel]
            y = oaconvolve(v, ir.astype(np.float32))
            self.put(self.band[:,channel], 0, y)
        for mult, level in [(3, .91), (6, .47), (9, .26), (12, .12)]:
            self.put(self.band, self.sample(mult), self.delay[:,::-1] * level)
            self.delay = self.delay[:,::-1]
        mix = self.dry + self.band * self.duck[:,None]
        mix = filt(mix, 32, "highpass")
        # Wide-range soft compression, with a short lookahead on strong transients.
        x = mix * (.197 / np.sqrt((mix ** 2).mean()))
        from scipy.ndimage import maximum_filter1d, uniform_filter1d
        loud = maximum_filter1d(abs(x).max(axis=1), int(.093 * RATE), mode="wrap")
        trim = uniform_filter1d(np.maximum(loud / .775, 1) ** -.66, int(.069 * RATE), mode="wrap")
        return (.94 * tanh(x * trim[:,None] * 1.17)).astype("<f4")


def mp3(stereo, file, title, artist="Belle Bellwether"):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
                    "-i", "-", "-codec:a", "libmp3lame", "-q:a", "4",
                    "-metadata", f"title={title}", "-metadata", f"artist={artist}",
                    "-metadata", "album=Belle Bellwether Original Soundtrack", str(file)],
                   input=stereo.tobytes(), check=True)
