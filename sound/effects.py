"""Design the individual sound effects and pack them as signed 16-bit game samples."""
from pathlib import Path
import base64
import json
import numpy as np
from numpy import exp, pi, sin, tanh
from scipy.signal import resample_poly
from studio import RATE, TAU, times, smooth, peak, freq, noise, phase, bell, drum, instrument, struck, filt

rng = np.random.default_rng(95)
effects = {}
target = Path(__file__).resolve().parents[1] / "assets" / "sounds.js"


def save(name, x, fade=.025):
    if name in effects:
        raise ValueError(f"Duplicate sound {name}")
    t = times(len(x)/RATE)
    x = filt(x, 39, "highpass") * smooth(t, .00085) * smooth(t[-1] - t, fade)
    effects[name] = peak(x)


def air(t, lo=470, hi=6200):
    return noise(t, rng, lo, hi)


def wind(t, length=.22):
    u = smooth(t, length)
    gust = (.55 * air(t, 220, 840) + .24 * air(t, 940, 4700) + .12 * air(t, 5200, 8100))
    return gust * sin(pi * u ** .68) ** 2


def spring(name, low, high, length):
    t = times(length)
    u = t / length
    p = phase(low + (high - low) * u ** 1.24 + 51 * exp(-t * 68))
    x = sin(p + (.51 + .36*u)*sin(p * 2)) + .25 * sin(p * 1.502)
    x *= exp(-2 * u) * smooth(t, .005)
    x += .27 * air(t, 320, 1700)*exp(-t * 69) + .37 * wind(t, length)
    save(name, x, .05)


spring("jump", 225, 624, .203)
spring("double", 414, 966, .176)
spring("spring", 139, 831, .33)

t = times(.389)
p = phase(345 * exp(-9*t) + 54)
save("rush", 1.41 * wind(t, .312) + .63 * sin(p + .45*sin(2*p)) * exp(-t*9) + .32 * air(t, 66, 250) * exp(-t*12))
p = phase(156 + 487 * smooth(t, .31) ** .69)
save("lift", 1.06 * wind(t, .275) + .55*sin(p + .22*sin(p*2)) * exp(-t*4.7) + .31 * sin(p*1.499) * exp(-t*6))
t = times(.133)
save("land", (.57 * air(t, 130, 1250) + .24 * air(t, 1200, 4400)) * exp(-t*48)
     + sin(phase(165 * exp(-t*91) + 72)) * exp(-t*52))
t = times(.127)
save("tap", sin(TAU * 715 * t) * exp(-t*51) + .33 * air(t, 1600, 5300) * exp(-t*118))

# Distinct attacks with short, gently damped tails. The title cue for each Belle
# uses a pitched excerpt of her actual sound.
for name, high, low, length, shape in [
        ("pew", 890, 161, .119, .19), ("arc", 1470, 285, .137, 1.32),
        ("petal", 973, 352, .125, .19), ("bass", 525, 73, .207, .79),
        ("flame", 516, 96, .244, .43), ("ice", 1775, 478, .154, .14),
        ("disc", 560, 183, .266, .47), ("slice", 867, 210, .103, .25),
        ("stars", 1161, 483, .142, .12), ("enemy", 570, 150, .265, .74),
        ("tempo", 1040, 277, .117, .17)]:
    t = times(length)
    u = t / length
    p = phase(low + (high-low) * exp(-u * (4.2 if name != "disc" else 2)))
    body = sin(phase(57 + 211 * exp(-t * 61))) * exp(-t * 34)
    x = .51 * sin(p + shape * sin(p * 2.07)) * exp(-u*4.1)
    x += .24 * air(t, 600, 3700) * exp(-t * 104) + .16 * air(t, 4500, 8600) * exp(-t * 98)
    if name == "arc":
        x += .32 * air(t, 1700, 4900) * (1 + sin(418*t)) * exp(-u*4.7)
    if name == "slice":
        x += .58 * wind(t, length*.72)
    if name == "ice":
        x += .25 * struck(t, 1096, [(1, .63, .051), (1.57, .45, .041), (3.1, .27, .042)])
    if name in ("stars", "petal"):
        x += .23 * sin(p * 1.49) * exp(-u*2.5)
    if name == "disc":
        x += .32 * sin(p*2.005) * exp(-u*1.7) * (.7+.3*sin(169*t)) + .19*wind(t, .24)
    if name == "tempo":
        x += .28 * sin(p*1.501) * exp(-u*3)
        delay = round(.046 * RATE)
        x[delay:] += .61 * x[:-delay]
    if name == "flame":
        x += air(t, 230, 1400) * .39 * exp(-u*3.1) + .37 * wind(t, length)
    if name == "bass":
        x += .38 * sin(p*.5 + .33*sin(p)) * exp(-u*2.3)
    if name == "enemy":
        x += .23 * sin(p*1.071) * exp(-u*1.94)
    x += body * (.58 if name in ("bass", "flame", "pew") else .36)
    save(name, tanh(1.4 * x))

t = times(.119)
p = phase(118 + 129 * exp(-t * 96))
save("hit", tanh(.61 * sin(p + .88 * sin(p*3.28)) * exp(-t * 37)
                 + (.63*air(t, 550, 1800) + .4*air(t, 2200, 8800)) * exp(-t * 54)))
t = times(.318)
p = phase(62 + 338 * exp(-t * 71))
save("pop", tanh(.84*sin(p + .33 * sin(p*1.56))*exp(-t*16)
                 + (.48 * air(t, 94, 740) + .26 * air(t, 900, 4800))*exp(-t*22)
                 + .44 * sin(phase(335 + 590 * exp(-t * 109))) * exp(-t*48)))
t = times(.51)
save("boom", tanh(.75*sin(phase(46 + 154*exp(-t*51))) * exp(-t*9)
                  + (.82*air(t, 71, 405) + .39*air(t, 520, 2900)) * exp(-t*11)))
t = times(.282)
x = .18 * air(t, 2400, 7100) * exp(-t*26)
for pos in (0, .012, .025, .047, .082):
    at = round(pos * RATE)
    r = rng.uniform(905, 1600)
    x[at:] += struck(t[:len(t)-at], r, [(1, .32, .038), (1.52, .25, .043), (2.71, .11, .02)])
save("shatter", x)
t = times(.47)
p = phase(73 + 164 * exp(-t * 7) + 40 * sin(54*t))
save("ouch", tanh(sin(p + 1.21 * sin(p * 2.22)) + .33 * air(t, 410, 3000)) * exp(-t * 8))
t = times(.43)
p = phase(251+92*smooth(t, .16))
save("warn", (sin(p + .43*sin(2*p)) + .52*sin(1.503*p)) * smooth(t, .042) * exp(-t*6.5))
save("shield", .47 * wind(t, .25) + struck(t, 757, [(1, .57, .13), (1.503, .33, .11), (2.77, .32, .078)]))
t = times(2.45)
save("toll", .59 * bell(t, freq(48)) + .39 * bell(t, freq(36)) + .072 * air(t, 81, 470) * exp(-t*6), .37)
t = times(1.18)
save("bell", bell(t, freq(72)), .226)
t = times(.422)
save("note", struck(t, freq(72), [(1, 1, .121), (2.005, .41, .081), (3.01, .15, .061), (5.31, .19, .029)])
     + .09 * air(t, 1500, 4800) * exp(-t * 93), .083)
t = times(.536)
save("sparkle", .29 * air(t, 3400, 7300) * exp(-t*19)
     + struck(t, freq(84), [(1, .55, .146), (2.007, .34, .13), (2.998, .19, .072)]), .09)

# A small wordless choir holds the chord under the Full Choir handbell run.
# Independent vibrato and vowel formants keep this distinct from the synth lead.
t = times(1.72)
vowels = np.zeros_like(t)
for j, cents in enumerate([-9, -3, 2, 8]):
    pitch = freq(60) * 2 ** (cents/1200)
    p = phase(pitch * (1 - .026*exp(-t*24) + .0045*sin(TAU*t*(4.57+j*.28)+j)))
    for k in range(1, 17):
        f = pitch*k
        amp = .42/k + sum(g * exp(-.5*((f-c)/w)**2) for c,w,g in
                          [(689,133,.48), (1130,174,.29), (2680,227,.17), (3370,240,.055)])
        vowels += amp*sin(p*k + j*.86 + k*1.37)
vowels += .057 * air(t, 1312, 5450) * (1+exp(-t*22)*3)
save("choir", vowels * smooth(t,.131) * exp(-.76*t), .49)


def sting(name, notes):
    t = times(1.37)
    x = np.zeros_like(t)

    def mix(at, source, length, volume):
        part = x[int(at*RATE):]
        count = min(len(part), len(source), round(length*RATE))
        part[:count] += source[:count] * volume * smooth(t[:count][::-1], .062)

    for j,n in enumerate(notes):
        when = j * .102
        last = j == len(notes)-1
        mix(when, instrument("brass", n), .68 if last else .139, .47)
        mix(when, instrument("bells", n + 12), .8, .166)
        if last:
            mix(when, instrument("brass", n - 5), .58, .24)
            mix(when, drum("crash"), .94, .38)
        if j in (0, 3, 6):
            mix(when, drum("kick"), .24, .59)
            mix(when, instrument("bass", n - 24), .24, .4)
    save(name, tanh(x), .19)


sting("win", [65, 69, 72, 74, 72, 76, 77])
sting("death", [68, 67, 63, 62, 60, 55, 48])

# Row two. Give each attack its own transient, pitch envelope and material.
t = times(.17)
p = phase(282 + 794 * smooth(t, .063) ** 2)
save("bubble", (sin(p) + .27 * sin(2.03*p)) * exp(-t*26) + .22 * air(t, 760, 3610) * exp(-t*83))
p = phase(356 + 421 * exp(-t*33) + 24*sin(t*157))
save("bee", (.5*sin(p + .48*sin(2*p)) + .29*sin(p*.505)) * (.78 + .22*sin(t*381)) * exp(-t*16)
     + .32 * air(t, 1200, 4700) * exp(-t*61))
p = phase(518 + 542 * exp(-t*44))
save("seed", sin(.49*p) * exp(-t*39) + sin(1.02*p) * exp(-t*33) + .58 * air(t, 445, 2190) * exp(-t*73))
p = phase(142 + 527 * exp(-t*55))
save("gear", (.62 * sin(p) + .27 * sin(2.43*p)) * exp(-t*36)
     + .44 * struck(t, 837, [(1, .59, .037), (1.41, .41, .025), (2.36, .36, .024)])
     + (.64 + .37*sin(410*t)) * air(t, 1300, 3700) * exp(-t*48))
p = phase(154 + 793 * exp(-t*76))
save("chili", tanh(.66*sin(p + .52*sin(1.55*p)) * exp(-t*49) + .73 * air(t, 350, 5100) * exp(-t*63)))
p = phase(345 + 283 * exp(-t*67) + 162 * sin(t*71)*exp(-t*19))
save("ball", (sin(p) + .22*sin(p*2.01)) * exp(-t*24) + .35 * air(t, 430, 3000) * exp(-t*94))
t = times(.261)
p = phase(205 + 614 * exp(-t*28))
save("moon", (.59 * sin(p) + .24 * sin(1.49*p + 3*sin(t*27))) * exp(-t*16)
     + .38 * wind(t, .19) + .26 * struck(t, 626, [(1, .8, .095), (2.02, .37, .05)]))
p = phase(114 + 412 * exp(-t*56))
save("tide", .74 * sin(p) * exp(-t*19) + .73 * wind(t, .17)
     + (.37*air(t, 820, 2400) + .43*air(t, 3200, 6900))*exp(-t*17))
p = phase(173 + 214 * exp(-t*36))
save("claw", .83 * sin(p)*exp(-t*32) + 1.36 * wind(t, .103)
     + .48 * sin(p*2.61)*exp(-t*31) + .22*air(t, 1300, 5900)*exp(-t*27))
x = .58 * sin(phase(250 + 781*exp(-t*61))) * exp(-t*32)
for i, pitch in enumerate((735, 1102, 1470)):
    at = round(.022 * i * RATE)
    x[at:] += struck(t[:len(t)-at], pitch, [(1, .42, .071), (1.995, .13, .042), (3.27, .084, .024)])
save("gem", x)

# The sixteen stage instruments. Each has its own set of ringing modes.
# Contacts are (time, semitones, strength). A mechanism can strike several times.
def peal(name, length, note, modes, contacts=((0, 0, 1),), hammer=.12, wood=.18):
    t = times(length)
    x = np.zeros_like(t)
    for when, offset, strength in contacts:
        i = round(when * RATE)
        u = t[:len(t)-i]
        f = freq(note + offset)
        ring = struck(u, f, modes)
        ring += hammer * air(u, 1900, 9400) * exp(-u * 203)
        ring += wood * (sin(phase(166 + 270 * exp(-u*97))) + .41 * air(u, 265, 1900)) * exp(-u * 75)
        x[i:] += strength * ring * smooth(u, .0008)
    save(name, tanh(x * .69), min(.53, length*.25))


# Chime Valley. Plunger, dry clonk, bicycle ratchet and the recess call.
peal("desk", 1.38, 84, [(1, .86, .41), (1.005, .24, .37), (2.69, .25, .121),
                        (4.91, .18, .067), (6.18, .12, .028)], wood=.56)
peal("cow", .52, 72, [(1, .96, .075), (1.482, .73, .11), (1.43, .34, .042),
                      (2.47, .26, .059), (3.37, .49, .036), (4.127, .26, .024),
                      (5.61, .22, .02), (7.2, .27, .014)], hammer=.31, wood=.78)
peal("bike", 1.013, 84, [(1, .6, .173), (1.017, .2, .16), (2.18, .31, .053),
                         (3.48, .39, .097), (6.29, .19, .029)],
     [(0, 0, 1), (.055, .09, .67), (.224, 0, .89), (.275, -.04, .51)], .21, .31)
peal("school", 1.64, 72, [(1, .78, .43), (1.503, .11, .29), (2.003, .38, .33),
                          (2.66, .29, .2), (3.24, .16, .097), (5.78, .19, .046)],
     [(0, 0, 1), (.218, .12, .65), (.387, -.08, .37)])

# Moonlit Grove. A felt mallet, a suspended log, glass and a bouncing bead.
peal("bowl", 2.7, 60, [(1, .72, 1.07), (1.012, .23, .97), (2.71, .48, .52),
                       (5.03, .19, .46), (7.76, .083, .29), (10.91, .09, .147)], hammer=.034, wood=.29)
peal("temple", 3.1, 48, [(.501, .42, 1.2), (1, .88, .87), (2.012, .47, .85),
                         (2.707, .42, .57), (3.76, .24, .47), (5.82, .25, .235),
                         (7.005, .2, .12), (9.14, .105, .085)], hammer=.067, wood=.91)
peal("windbell", 1.6, 84, [(1, .68, .389), (2.36, .22, .182), (3.81, .26, .14),
                           (5.1, .16, .092)], [(0, 0, 1), (.149, .03, .28), (.462, -.06, .37)], .055, .04)
peal("sleigh", .694, 84, [(1, .49, .075), (1.54, .32, .051), (1.982, .39, .079),
                          (2.806, .27, .058), (3.27, .24, .072), (4.12, .16, .034), (6.29, .14, .043)],
     [(i, rng.uniform(-.37, .37), v) for i, v in [(0, .67), (.023, 1), (.05, .69), (.086, .47),
        (.129, .28), (.211, .61), (.244, .71), (.269, .44), (.302, .58), (.39, .23)]], .32, .11)

# Brassworks. Punchy gong, solid brass, fast clapper and twin telephone bells.
peal("boxing", 1.512, 72, [(.52, .19, .52), (1, .64, .473), (1.016, .3, .337),
                           (1.68, .39, .31), (2.37, .39, .192), (3.84, .15, .17),
                           (4.69, .19, .085), (6.93, .17, .03)], hammer=.22, wood=.59)
peal("train", 2.306, 60, [(1, .77, .74), (1.158, .25, .39), (1.519, .39, .326),
                          (2.006, .43, .64), (2.88, .42, .218), (3.946, .23, .24),
                          (4.722, .27, .091), (6.4, .19, .042)], [(0, 0, 1), (.366, .07, .77)], .23, .45)
peal("alarm", .927, 72, [(1, .71, .127), (1.81, .37, .111), (2.107, .29, .099),
                         (3.27, .3, .051), (4.92, .18, .026)],
     [(i*.064, i%2*.16, 1 - i*.059) for i in range(7)], .28, .26)
peal("phone", 1.121, 72, [(1, .55, .13), (2.021, .27, .043), (3.16, .28, .084),
                          (4.76, .18, .041), (6.82, .09, .023)],
     [(i*.037 + pause, (i%2)*4.89, .96 - i*.04) for pause in (0, .369) for i in range(7)], .12, .16)

# Starfall Spire. A cut-glass ping, a great bell, falling tubes and a wedding peal.
peal("crystal", 1.77, 84, [(1, .57, .51), (1.001, .36, .24), (2.006, .29, .093),
                           (3.29, .17, .144), (4.64, .11, .09)], hammer=.043, wood=.08)
t = times(3.38)
x = bell(t, freq(48)) + .51 * bell(t, freq(60))
x += (.72*sin(phase(47 + 139*exp(-t*41))) + .31 * air(t, 73, 570))*exp(-t*13)
save("cathedral", tanh(x*.59), .73)
peal("tubes", 2.15, 60, [(1, .55, .56), (1.99, .52, .43), (2.61, .21, .14),
                         (3.012, .19, .31), (4.32, .24, .126), (6.4, .095, .067)],
     [(0, 12, .72), (.079, 7, .75), (.167, 2, .67), (.27, 0, .98)], .09, .13)
peal("wedding", 2.4, 72, [(.5, .14, .55), (1, .73, .72), (2.003, .41, .37),
                          (2.515, .13, .26), (3.06, .15, .173), (4.33, .17, .081)],
     [(0, 0, 1), (.194, 7, .69), (.446, .04, .75), (.642, 7, .44)], .091, .13)

# The upstairs choir. Short tails leave space for the stage bells and melody.
peal("halo", .287, 79, [(1, .61, .074), (1.51, .18, .061), (2.7, .22, .041)],
     [(0, 0, 1), (.042, 7, .38)], .05, .35)
peal("clonk", .246, 64, [(1, .64, .051), (1.698, .49, .039), (2.77, .23, .024),
     (3.77, .23, .021)], [(0, 0, 1), (.058, -.11, .24)], .31, .65)
peal("mirror", .219, 76, [(1, .68, .053), (2.03, .17, .027), (3.18, .091, .031)],
     [(0, 0, 1), (.038, 12, .4), (.075, 19, .25)], .097, .42)
t = times(.209)
p = phase(161 + 32*exp(-t*88) - t*99)
chord = sin(p) + .74*sin(p*1.498) + .36*sin(p*2.006)
save("riff", filt(tanh(2.1*chord), 2310)*exp(-t*18) + air(t, 1400, 4900)*exp(-t*109))
p = phase(311 + 195*sin(54*t) + 530*exp(-t*55))
save("jam", sin(p + .5*sin(p*2.8))*exp(-t*19) + .3*air(t, 220, 1900)*exp(-t*71))
p = phase(147 + 221*exp(-t*47))
save("drum", (sin(p) + .42*sin(p*1.613) + .31*sin(p*2.03))*exp(-t*22)
     + .58*air(t, 136, 3820)*exp(-t*92))
p = phase(391 + 12*exp(-t*82))
save("baton", (sin(p)+.51*sin(2*p)+.33*sin(3*p))*exp(-t*26)
     + .63*air(t, 1200, 4800)*exp(-t*97))
p = phase(466 + t*1606)
save("leaf", .91*wind(t,.16) + .49*air(t,740,4900)*exp(-t*32)
     + .41*sin(p+.37*sin(p*2))*exp(-t*16))
p = phase(123 + 729*exp(-t*48))
save("storm", tanh(sin(p+.97*sin(2.4*p))+.54*air(t,570,4400))*exp(-t*31))
t = times(.329)
p = phase(77 + 295*exp(-t*12))
save("nova", sin(p+.26*sin(3*p))*exp(-t*13) + .56*wind(t,.22)
     + .35*air(t, 215, 3512)*exp(-t*81) + .43*sin(phase(211+t*1293))*exp(-t*19))

# The four goal bells form a spread F chord under the victory tune.
peal("daybreak", 3.4, 53, [(.5, .37, 1.25), (1, .96, 1.09), (1.196, .14, .38),
     (1.503, .35, .55), (2, .68, .61), (3.017, .24, .56), (4.01, .17, .48),
     (6.89, .13, .19), (9.321, .13, .093)], hammer=.22, wood=.82)
peal("moondrop", 3.24, 69, [(.501, .17, .86), (1, .61, .82), (1.003, .29, 1.1),
     (1.99, .3, .61), (2.703, .16, .24), (4.02, .16, .34), (5.002, .15, .27)],
     [(0, 0, 1), (.104, 12, .21)], .08, .38)
peal("fireheart", 3.89, 41, [(.499, .66, 1.36), (1, .89, 1.21), (1.18, .34, .58),
     (1.507, .44, .85), (2.014, .64, .95), (2.73, .15, .63), (4.899, .14, .33),
     (5.11, .17, .24), (6.75, .3, .15), (14.3, .16, .087)], hammer=.34, wood=1.16)
peal("eclipse", 3.74, 60, [(.5, .6, 1.14), (.999, .8, .89), (1.007, .41, 1.31),
     (2, .42, .77), (2.003, .34, .94), (3, .13, .69), (3.84, .14, .52),
     (5.01, .15, .41), (8, .12, .22)], [(0, 0, 1), (.245, 5, .27)], .14, .64)

# Checkpoint bells. Alternate the two cups on the alarm. The door chime
# plays two bars a perfect fourth apart when the button springs back out.
peal("wakeup", .89, 79, [(1, .68, .074), (1.01, .38, .083),
     (2.226, .46, .12), (3.906, .209, .062), (6.134, .167, .044)],
     [(.052*i, (i%2)*1.17, (.92, .64, 1, .76)[i%4]) for i in range(9)], .29, .13)
peal("door", 1.73, 76, [(1, .93, .358), (1.002, .18, .382),
     (2.695, .153, .113), (4.309, .076, .065), (5.18, .06, .095)],
     [(0, 0, 1), (.333, -5, .89)], .065, .29)
# A two-stroke ship's watch, then an intentionally short, split bronze
# partial with a wooden knock for the cracked bell.
peal("ship", 2.01, 72, [(.501, .112, .52), (1, .82, .555),
     (1.2, .45, .37), (1.494, .256, .33), (2, .721, .39),
     (2.871, .23, .19), (4.9, .148, .12), (6.11, .074, .087)],
     [(0, 0, .96), (.231, .025, 1)], .31, .63)
peal("liberty", 2.49, 48, [(.498, .32, .57), (.986, .46, .526), (1.016, .75, .73),
     (1.18, .38, .41), (1.51, .24, .68), (1.976, .68, .34),
     (2.025, .31, .21), (2.63, .394, .123), (4.17, .18, .106),
     (7.83, .21, .127), (9.775, .16, .082)], hammer=.44, wood=1.35)

# Wild bells. Keep the response attached to the initial strike so each
# instrument plays identically in a stage, on a Tower pad and in the WAV kit.
# Dawn. A fluttering rim, porcelain lily, return-spring tram and falling star.
peal("hive", 1.13, 80, [(1, .68, .19), (1.04, .31, .12), (2.217, .26, .15),
     (3.467, .09, .08), (5.304, .055, .054)],
     [(0, 0, .91), (.052, .35, .53), (.108, 0, .68), (.191, 7, .64)], .053, .11)
peal("lily", 2.53, 72, [(.5, .18, .54), (1, .69, .83), (1.006, .26, .65),
     (2.017, .29, .41), (3.69, .11, .37), (5.118, .047, .11)],
     [(0, 0, 1), (.144, 12.014, .31)], .039, .22)
peal("tram", 1.24, 69, [(1, .82, .35), (1.22, .23, .14), (1.536, .22, .27),
     (2.002, .43, .16), (2.697, .15, .18), (4.216, .19, .09)],
     [(0, 0, .88), (.138, -.078, 1), (.407, 0, .35)], .29, .83)
peal("comet", 2.16, 84, [(1, .79, .37), (1.006, .25, .4), (2.418, .18, .16),
     (3.029, .14, .197), (4.945, .039, .17)],
     [(0, 0, 1), (.085, -5, .67), (.154, -12, .56), (.23, -17, .34), (.336, -24, .3)], .074, .08)

# High noon. A split cowbell, a wooden frog rasp, a deep thunder roll and a
# floating horn-shaped bell with a distant answer a fifth above it.
peal("alpine", 1.47, 65, [(1, .83, .31), (1.065, .28, .097), (1.494, .44, .19),
     (2.243, .21, .19), (2.803, .34, .13), (5.632, .08, .06)],
     [(0, 0, 1), (.28, 0, .41), (.58, -.04, .19)], .305, .64)
peal("frog", .916, 58, [(1, .64, .083), (1.51, .37, .05), (2.4, .27, .06),
     (3.021, .32, .073), (3.401, .15, .025), (5.91, .158, .018)],
     [(0, 0, 1), (.055, .6, .59), (.138, 7, .81), (.203, 6.81, .33)], .13, 1.21)
peal("thunder", 2.47, 46, [(.49, .47, .83), (.965, .35, .76), (1, .73, .98),
     (1.583, .28, .3), (2.01, .72, .58), (3.18, .31, .31), (6.43, .25, .086)],
     [(0, 0, 1), (.063, -.31, .62), (.125, -1.3, .33), (.213, -2.1, .24)], .59, 1.26)
peal("airship", 2.03, 62, [(.5, .15, .58), (1, .87, .46), (1.014, .31, .44),
     (1.504, .31, .52), (1.969, .23, .34), (2.335, .27, .13), (4.64, .065, .075)],
     [(0, 0, 1), (.266, 7, .54), (.485, 7, .19)], .16, .36)

# Dusk. A four-bell call across the rooftops, paired wings, heavy molten
# bronze and a glassy rose-window chord.
peal("carillon", 2.62, 72, [(.498, .31, .53), (1, .72, .68), (1.205, .16, .19),
     (1.494, .2, .25), (1.989, .27, .43), (2.67, .14, .26), (3.48, .11, .096)],
     [(0, 0, 1), (.151, -5, .72), (.302, -10, .68), (.54, -12, .81)], .29, .39)
peal("moth", 1.84, 81, [(1, .74, .24), (1.017, .34, .21), (2.002, .29, .26),
     (3.223, .15, .096), (4.309, .09, .073)],
     [(.064*i, (i%2)*7, 1-.118*i) for i in range(7)], .035, .091)
peal("lava", 2.86, 41, [(.511, .59, 1.18), (.98, .49, .59), (1.005, .69, .77),
     (1.21, .24, .51), (1.493, .49, .3), (2.034, .59, .48), (2.81, .42, .16),
     (4.84, .23, .28), (7.49, .22, .09), (10.076, .09, .133)], hammer=.37, wood=1.64)
peal("rose", 2.75, 60, [(.5, .143, .85), (1, .72, .84), (1.003, .41, .97),
     (2.008, .26, .38), (2.692, .14, .27), (5.395, .085, .15)],
     [(0, 0, 1), (.121, 7, .45), (.246, 12, .418), (.368, 14, .19)], .067, .24)

# Race bells. A rocking buoy, a circle of fairground bulbs, railway signal
# strikes and a flurry of very small suspended ice bells.
peal("buoy", 2.42, 55, [(.487, .31, .74), (1, .84, .72), (1.031, .21, .43),
     (1.436, .44, .37), (2.061, .38, .27), (3.2, .21, .113), (4.619, .28, .064)],
     [(0, 0, 1), (.439, -.172, .46)], .26, .77)
peal("ferris", 1.52, 77, [(1, .68, .215), (1.014, .24, .1), (1.998, .198, .093),
     (2.208, .16, .17), (3.56, .07, .144)],
     [(.108*i, s, 1-i*.094) for i, s in enumerate([0, 4, 7, 12, 7, 4])], .058, .23)
peal("signal", 1.36, 74, [(1, .8, .19), (1.021, .37, .147), (1.491, .27, .13),
     (2.316, .28, .113), (3.16, .21, .081), (6.215, .19, .046)],
     [(0, 0, 1), (.171, 0, .8), (.41, -5, 1)], .31, .674)
peal("snow", 2.12, 86, [(1, .59, .52), (1.005, .24, .59), (2.003, .21, .34),
     (2.733, .126, .38), (3.83, .088, .237), (6.11, .054, .093)],
     [(0, 0, 1), (.083, 7, .45), (.178, 4, .37), (.225, 12, .25), (.37, 7, .17)], .056, .093)

# Distant calls and weather. Leave gaps between the individual gestures so
# a player can locate the little sounds against the faster stage music.
t = times(1.31)
x = np.zeros_like(t)
for at, length, base, swoop, level in [(0, .19, 1620, 650, 1), (.23, .134, 1970, -430, .74),
        (.39, .118, 1490, 370, .64), (.68, .27, 1410, 830, .56), (1.02, .17, 1910, -550, .39)]:
    start, n = round(at*RATE), round(length*RATE)
    u = t[:n] / length
    p = phase(base + swoop*u + 166*sin(1.14*pi*u) + 24*sin(17*pi*u*u))
    x[start:start+n] += level*(sin(p)+.14*sin(2*p))*sin(pi*u)**1.74
save("birdsong", x)

t = times(1.52)
x = np.zeros_like(t)
for at, hz, level in [(0, 197, .86), (.41, 151, .53), (.88, 248, .37)]:
    i = round(at*RATE)
    u = t[:-i] if i else t
    p = phase(hz*(1+.6*sin(pi*np.minimum(1, u*3.3))-.19*np.minimum(1, u*4)))
    gate = .52+.48*sin(phase(28+17*exp(-u*2.19)))
    x[i:] += level*(sin(p)+.41*sin(p*2)+.26*sin(p*4.09))*gate*exp(-u*7.45)*smooth(u, .031)
save("reed", x)

t = times(1.71)
p = phase(406 + 8*sin(12.5*t)-96*exp(-t*45) - 42*smooth(t-.82, .4))
x = (.48*sin(p)+.315*sin(1.19*p)+.15*sin(p*1.503)+.19*air(t, 600, 2080))
x *= smooth(t,.081)*exp(-np.maximum(0, t-.48)*5.1)
save("whistle", x+.28*wind(t,1.54), .19)

t = times(2.64)
mask = (.62+.27*sin(t*5+.7)+.11*sin(t*13)) * sin(pi*t/2.64)**1.3
save("surf", (.73*air(t, 70, 490)+.33*air(t, 590, 2710)+.18*air(t, 1970, 6600))*mask)
save("breeze", (air(t, 58, 274)+.22*air(t, 312, 940)+.103*air(t, 3000, 6120))*
     sin(pi*t/2.64)**2*(.82+.18*sin(13*t)))
save("rumble", (air(t, 45, 122)+.45*air(t, 156, 355)+.18*air(t, 371, 960)*exp(-t*1.67))*
     smooth(t,.061)*exp(-t*1.7)*(.65+.23*sin(18*t)+.08*sin(52*t)), .42)
save("boiler", (.62*air(t, 1450, 6300)+.37*air(t, 460, 1190))*
     ((.63+.37*sin(14*t))**2)*smooth(t,.048)*exp(-t*1.67), .29)

# The switch bell's stroke follows the movement it sets in motion.
peal("winch", 1.25, 67, [(1,.78,.24),(1.01,.22,.22),(2.46,.32,.13),(4.18,.17,.09)],
     [(0,0,.82),(.088,7,.73),(.188,12,1)], .21,.62)
peal("bloom", 1.54, 76, [(1,.83,.34),(2.011,.21,.18),(3.14,.16,.21),(5.71,.14,.081)],
     [(0,0,.85),(.124,3,.73),(.248,7,.68),(.372,12,.61)], .06,.27)
peal("paddle", 1.84, 56, [(.5,.3,.58),(1,.93,.45),(1.49,.38,.25),(2.39,.31,.16),(4.1,.21,.104)],
     [(0,0,1),(.226,-5,.92)], .24,.79)
peal("frost", 1.68, 86, [(1,.88,.44),(1.007,.22,.47),(2.72,.35,.21),(5.02,.18,.171)],
     [(0,7,.6),(.044,12,.3),(.12,0,.98),(.171,-5,.48)], .22,.02)

# Twelve key signatures. Related rooms share a rhythm within a world.
peal("apple", 1.85, 72, [(1,.75,.42),(1.503,.1,.19),(2.41,.44,.2),(3.97,.22,.13)],
     [(0,0,1),(.11,4,.82),(.29,7,.85)], .14,.49)
peal("mill", 1.87, 65, [(1,.92,.37),(1.006,.26,.39),(2.03,.32,.19),(4.61,.31,.13)],
     [(0,0,.89),(.11,7,.8),(.29,12,.86)], .18,.55)
peal("hourglass", 2.02, 79, [(1,.82,.52),(2.37,.31,.27),(3.92,.38,.25),(6.1,.19,.15)],
     [(0,0,1),(.11,-7,.83),(.29,5,.77),(.4,0,.5)], .23,.02)
peal("acorn", 1.58, 64, [(1,.85,.29),(1.52,.16,.14),(2.08,.54,.137),(3.71,.26,.076)],
     [(0,0,1),(.082,7,.56),(.211,3,.82),(.294,10,.57)], .06,.97)
peal("dew", 2.05, 83, [(1,.88,.54),(1.005,.17,.5),(2.609,.26,.33),(4.56,.21,.18)],
     [(0,0,.86),(.082,2,.46),(.211,7,.8),(.294,14,.42)], .045,.07)
peal("spider", 1.92, 71, [(1,.74,.48),(1.015,.23,.42),(1.97,.37,.15),(3.11,.22,.21),(5.68,.19,.1)],
     [(0,0,.89),(.082,12,.52),(.211,3,.83),(.294,-5,.69)], .21,.12)
peal("piston", 1.71, 55, [(1,.94,.33),(1.45,.39,.17),(2.05,.45,.19),(3.69,.24,.14),(6.3,.24,.08)],
     [(0,0,1),(.155,0,.66),(.314,7,.9)], .34,1.06)
peal("dynamo", 1.76, 67, [(1,.74,.45),(1.023,.32,.45),(2.29,.41,.31),(3.06,.26,.21),(4.94,.17,.12)],
     [(0,0,.88),(.155,3,.8),(.314,12,.83)], .25,.43)
peal("magma", 2.33, 48, [(.503,.39,.72),(1,.81,.6),(1.49,.26,.53),(2.38,.48,.31),(3.57,.19,.21)],
     [(0,0,1),(.155,12,.74),(.314,7,.95)], .19,.8)
peal("crescent", 2.53, 74, [(1,.85,.68),(1.004,.31,.6),(2.068,.19,.31),(3.88,.17,.19)],
     [(0,0,.87),(.064,7,.57),(.31,12,.64)], .05,.19)
peal("zephyr", 2.22, 81, [(1,.83,.48),(2.031,.17,.4),(2.704,.27,.26),(5.29,.21,.21)],
     [(0,0,.79),(.064,5,.54),(.31,-4,.8),(.374,12,.43)], .07,.16)
peal("crown", 2.81, 60, [(.5,.31,.86),(1,.82,.65),(2.013,.31,.41),(2.687,.27,.3),(4.17,.19,.22)],
     [(0,0,1),(.064,12,.48),(.31,7,.89),(.374,16,.54),(.485,24,.37)], .15,.49)

# Signed PCM keeps even the shortest sounds sample-accurate without a decoder queue.
packed = {}
for key, value in effects.items():
    short = resample_poly(value, 320, 441)
    data = (peak(short) * 32000).astype("<i2")
    packed[key] = base64.b64encode(data.tobytes()).decode()
target.write_text("// Generated by sound/effects.py at 32000 Hz.\nconst soundData = " + json.dumps(packed) + ";\n")
print(len(packed), "samples,", target.stat().st_size, "bytes")
