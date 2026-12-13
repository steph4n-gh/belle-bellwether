"use strict";
// Each row is one painted room. Let the camera drift across the architecture,
// with hot metal, birds, clock hands and other moving details anchored to it.
function vaultSky(i, g) {
  const r = floor(i / 3),
    t = g.skyTime;
  const hit = clamp(1 - (t - g.toll) * 0.72, 0, 1);
  const pan = g.width ? g.cam / (g.width - W) : 0.5 + 0.25 * sin(t * 0.18);
  const top = i === 8 ? 1001 : (i % 3) * 512 + 4;
  const bottom = i === 6 ? 497 : i === 7 ? 987 : ((i % 3) + 1) * 512 - 4;
  ctx.save();
  ctx.translate(-round(98 * pan), round(-6 + (-g.camY || 0) * 0.026));
  image(vaultArt[r], 0, top, 1024, bottom - top, 0, 0, 738, 372);
  switch (i) {
    case 0:
      water(277, 266, 195, t, 34, ["#91e8ff", "#ffefb8", white]);
      smallBirds(333 + 83 * sin(0.46 * t), 141 + sin(0.9 * t) * 18, t, 6, "#553a73");
      beams(
        t,
        [
          [288, 54, 28],
          [470, 41, 66],
        ],
        "#fff6ac",
      );
      for (let j = 0; j < 7; j++) {
        const f = mod(t * 0.23 + j * 0.51, 1);
        const x = 113 + noise(j) * 471 + 15 * sin(9 * f + j);
        ctx.save();
        ctx.globalAlpha *= sin(PI * f) * 0.86;
        ctx.translate(x, 40 + 252 * f);
        ctx.rotate(f * 10 + j);
        oval(0, 0, 3, 6, j % 2 ? "#ceff63" : "#ffe46d");
        ctx.restore();
      }
      break;
    case 1:
      smallBirds(mod(t * 53, 1260) - 55, 136 + 12 * sin(t), t, 10, "#502e50");
      gearWheel(253, 31, 66, t * 0.82 + hit, 16, "#b95d17", "#ffc253", "#450f18");
      gearWheel(354, 37, 48, 1.2 - t * 1.16 - hit * 1.35, 12, "#825023", "#ffe175", "#3c1413");
      beams(
        t,
        [
          [254, 56, 44],
          [582, 51, 58],
        ],
        "#fff2b2",
      );
      break;
    case 2:
      clockHands(371, 174, 129, t * 4, "#552251");
      for (const s of [-1, 1])
        gearWheel(370 + s * 211, 281, 51, s * (t * 0.7 + hit), 14, "#a85119", "#ffd773", "#391849");
      glow(372, 175, 143 + sin(t * 2) * 4, "#ffbe44", 0.11 + hit * 0.42);
      break;
    case 3:
      beams(
        t,
        [
          [234, 13, 36],
          [428, 31, 56],
        ],
        "#b3ff97",
      );
      glowBugs(t, 0, hit);
      for (let j = 0; j < 3; j++)
        moth(359 + 156 * sin(0.63 * t + j * 1.8), 135 + j * 26 + 21 * cos(t + j), 0.78, t + j, "#fcff85", "#ff9246");
      break;
    case 4:
      cascade(430, 124, 16, 119, t);
      cascade(397, 159, 7, 85, t + 0.51);
      water(177, 259, 411, t, 116, ["#abfff7", "#7acdff", "#e1faff"]);
      beams(
        t,
        [
          [473, -25, 50],
          [533, -31, 43],
        ],
        "#9bffff",
      );
      break;
    case 5:
      for (let j = 0; j < 6; j++) {
        const x = 149 + mod(j * 167 + t * 20, 433),
          y = 145 + 58 * sin(j + 1.4 * t);
        moth(x, y, 0.94, t + j, j % 2 ? "#eda9ff" : "#fff1ae", "#6981fb");
      }
      glow(397, 113, 137, "#ffaaff", 0.25 + 0.12 * sin(t * 2));
      glowBugs(t, 0, hit, false);
      break;
    case 6:
      for (const s of [-1, 1]) {
        const a = sin(3 * t + s),
          x = 369 + s * 278;
        rect(x - 10, 32, 20, 95 + a * 19, "#3d2339");
        rect(x - 4, 32, 4, 89 + a * 19, "#f4a988");
        box(x - 21, 114 + a * 19, 42, 22, "#45172e", 3);
        rect(x - 18, 117 + a * 19, 36, 12, gradient(117 + a * 19, 12, "#ffde91", "#ae3b0b", "#f48519"));
        gearWheel(x, 182, 33, t * 3 + s, 13, "#933e21", "#ffbe48", "#381b33");
        smoke(x, 196, t + s, 44, s);
      }
      sparks(t, 367, 289, 57, 136, 29, true);
      break;
    case 7:
      for (const s of [-1, 1]) {
        const x = 369 + s * 263;
        glow(x, 63, 87, "#55fbff", 0.58 + sin(t * 6 + s) * 0.2);
        for (let j = 0; j < 6; j++) {
          const v = mod(j + t * 3, 6);
          rim(x, 230 - v * 24, 29, "#90ffff", 1.7, 0.18);
        }
      }
      if (save.shake) {
        const a = mod(t, 2.44);
        if (a < 0.29) lightning(370, 0, floor(t * 13), 0.76 - a * 2);
      }
      break;
    case 8:
      cascade(178, 89, 13, 218, t, true);
      cascade(537, 119, 11, 195, t + 1, true);
      sparks(t, 367, 336, 230, 282, 94);
      for (const x of [179, 369, 541]) glow(x, 310, 136, "#ff6818", 0.36 + 0.12 * sin(t * 3 + x));
      break;
    case 9:
      for (let j = 0; j < 4; j++) {
        const a = mod(t * 0.18 + j / 4, 1);
        comet(529 - 301 * a, 7 + 126 * a, 77 * sin(a * PI), "#fbf6ff");
      }
      glow(394, 70, 129, "#ffe7bc", 0.23 + 0.095 * sin(t * 1.8));
      break;
    case 10:
      ship(86 + mod(t * 47, 761), 140 + 24 * sin(t), 0.64, t, true, "#ef4863");
      ship(673 - mod(t * 22, 665), 177 + 21 * sin(0.83 * t), 0.36, t + 1, true, "#6049f5");
      smallBirds(mod(t * 39 + 398, 961), 110 + 13 * sin(t * 0.72), t, 8, "#7449a4");
      break;
    case 11:
      for (let j = 0; j < 8; j++) {
        const a = (j * TAU) / 8 + t * 0.31;
        star(368 + 54 * cos(a), 121 + 54 * sin(a), 3 + 2 * sin(t * 3 + j), yellow);
      }
      petals(t, 31);
      beams(
        t,
        [
          [357, -2, 66],
          [460, 4, 52],
        ],
        "#ffabed",
      );
      glow(368, 121, 144, "#ff59cf", 0.32 + 0.09 * sin(t * 2));
      break;
  }
  ctx.restore();
  rect(0, 0, W, H, gradient(0, H, "#06042e4f", "#03033435", "#09012b7a"));
  if (hit) {
    const c = switchColors[g.lights % 4] || yellow;
    for (let j = 0; j < 3; j++) glow(110 + 207 * j, 202, 188, c, hit * 0.23);
  }
}

const archCrops = [
  [37, 2, 556, 584],
  [648, 3, 584, 587],
  [34, 627, 562, 593],
  [650, 614, 576, 614],
];
function arch(x, base, region, open, scene, t) {
  const h = 144,
    y = base - h;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 67, 42, PI, TAU);
  ctx.lineTo(x + 42, base);
  ctx.lineTo(x - 42, base);
  ctx.clip();
  rect(x - 43, y, 86, h, ink);
  if (open) {
    const offset = scene === 8 ? 1005 : (scene % 3) * 512 + 11;
    image(vaultArt[floor(scene / 3)], 370, offset, 300, 460, x - 43, y + 18, 86, 127);
    rect(x - 44, y, 88, h, gradient(y, h, "#28115392", "#1a074567", "#fff1b19a"));
    for (let j = 0; j < 15; j++) {
      const a = mod(j * 31 - t * 34, 110);
      star(x + 35 * sin(j * 226 + t), base - a, sin((a * PI) / 110) * (2 + (j % 3)), j % 2 ? white : yellow);
    }
    glow(x, base, 67, "#fff8b2", 0.65);
  }
  for (const d of [-1, 1]) {
    const left = x + d * round(open * 44) + (d < 0 ? -43 : 0);
    rect(left, y, 43, h, "#321440");
    for (let j = 0; j < 3; j++) {
      const u = left + j * 14;
      rect(u + 1, y, 12, h, "#722544");
      rect(u + 1, y, 3, h, "#a34837");
      rect(u + 6, y + 67 + j * 14, 2, 19, "#4d1b36");
    }
    for (const dy of [53, 107, 133]) {
      box(left, y + dy, 43, 9, ink);
      rect(left + 1, y + dy + 1, 40, 6, "#b35b26");
      rect(left + 1, y + dy + 1, 40, 2, "#f9b24f");
      for (const j of [5, 34]) star(left + j, y + dy + 4, 2, yellow);
    }
    rect(x + d * open * 44 - (d < 0 ? 5 : 0), y, 5, h, "#461947");
    rect(x + d * (2 + open * 44), y, 1, h, "#ffbf55");
  }
  ctx.restore();
  image("archways", ...archCrops[region], x - 69, y - 2, 138, h + 4);
  if (open) glow(x, base - 5, 53, yellow, 0.58 * open);
}
function plaque(x, y, title, c = white, size = 1.25) {
  const w = round(textWidth(title, size)) + 17;
  box(x - w / 2 - 1, y - 1, w + 2, 19, ink, 4);
  box(x - w / 2 + 1, y + 1, w - 2, 15, "#262252", 3);
  label(title, x, y + 9 - size * 3.5, size, c);
}
function drawDoor(g) {
  const b = g.gate,
    x = b.x,
    y = b.base,
    t = g.t;
  const open = b.rung ? clamp((t - b.start) * 2.42, 0, 1) : 0;
  const angle = b.rung ? sin((t - b.start) * 15) * 0.42 * (1 - open) : sin(t * 2) * 0.077;
  arch(x, y, g.region, 0.5 - 0.5 * cos(PI * open), g.index, t);
  const cp = g.checkpoints[0];
  const on = g.cp.x >= x;
  if (on) glow(x - 53, y - 63, 30, yellow, 0.61);
  instrumentIcon(cp.bell, x - 53, y - 63, 26);
  ctx.save();
  ctx.translate(x, b.y - 44 * open);
  ctx.rotate(angle);
  glow(0, 0, 40, yellow, 0.6);
  instrumentIcon(b.id, 0, 0, 54 - 19 * open);
  ctx.restore();
  if (b.rail) instrumentIcon(55, x + 54, y - 63, 32);
  const near = atDoor(g);
  if (b.rung) {
    plaque(x, y - 157, vaultNames[g.index], yellow);
    if (!(b.rail && t - b.rail.start < 1.6))
      plaque(x, y - 92, binding("down") + "  ENTER", near ? yellow : mint, near ? 1.66 : 1.4);
    if (b.rail) plaque(x + 123, y - 157, binding("jump") + "  RAIL", yellow, 1.16);
  } else plaque(x, y - 159, near ? binding("down") + "  OPEN" : "RING THE KEY", yellow);
}
function vaultPortals(g) {
  const t = g.t;
  if (g.cam < 170) {
    arch(73, 300, g.region, 0, g.index, t);
    instrumentIcon(vaultId(g.index), 73, 212, 43);
    plaque(73, 137, binding("down") + "  BACK", white);
  }
  if (g.end - g.cam > W + 90) return;
  const x = g.end,
    y = g.goalY;
  const ready = g.lights === g.switches.length;
  const h = y - 62 + 5 * sin(t * 3);
  const missed = g.switches.find((b) => !b.lit);
  ctx.save();
  if (ready) {
    glow(x, h, 99, yellow, 0.79);
    for (let j = 0; j < 12; j++) {
      const a = t * 1.7 + (j * TAU) / 12;
      star(x + 51 * cos(a), h + 48 * sin(a), 2 + sin(3 * t + j) * 2);
    }
  } else {
    glow(x, h, 74, "#c8c3ff", 0.62);
    ctx.globalAlpha = 0.61;
  }
  instrumentIcon(55, x, h, ready ? 85 : 67);
  ctx.restore();
  if (!ready) {
    rim(x, h, 41, ink, 4);
    rim(x, h, 41, "#beacff", 2);
    for (let j = 0; j < g.switches.length; j++) {
      const a = (j * TAU) / g.switches.length - PI * 0.5;
      const u = x + cos(a) * 41,
        v = h + sin(a) * 41;
      disc(u, v, 7, ink);
      star(u, v, 5, g.switches[j].lit ? yellow : "#605e92");
    }
  }
  plaque(
    x,
    y - 133,
    ready ? "TAKE THE CROWN" : "<  " + switchNames[missed.id - 40] + "  " + (g.switches.indexOf(missed) + 1),
    ready ? yellow : mint,
  );
}
const deckCrops = [
  [20, 76, 1214, 190],
  [10, 381, 1234, 211],
  [12, 694, 1231, 206],
  [11, 1010, 1233, 210],
];
function platformArt(k, x, y, w) {
  const h = [24, 26, 26, 30][k],
    n = k === 3 ? Math.ceil(w / 190) : 1;
  for (let j = 0; j < n; j++) {
    const l = round((j * w) / n);
    image("decks", ...deckCrops[k], x + l - (j ? 2 : 0), y - 2, round(((j + 1) * w) / n) - l + (j ? 2 : 0), h);
  }
}
function drawDeck(a, g) {
  const b = g.switches[a.switch],
    k = b.id - 40;
  const t = g.t,
    x = round(a.x),
    y = round(a.y),
    w = round(a.w);
  const c = b.lit ? yellow : switchColors[k];
  const age = t - a.wake;
  ctx.save();
  if (k === 1) {
    // Shoots unfurl under the flowers as each new step opens.
    for (const side of [-1, 1]) {
      let u = x + w / 2 + side * 20,
        v = y + 15;
      const len = clamp(age * 2.4, 0, 1);
      for (let j = 0; j < 6; j++) {
        const dx = side * (3 + 3.7 * cos(j * 0.9 + t * 1.1 + x)) * len;
        const dy = (6.5 - j * 0.32) * len;
        bar(u, v, u + dx, v + dy, "#19342b", 3.5);
        bar(u, v, u + dx, v + dy, "#76ca46", 1.7);
        u += dx;
        v += dy;
        if (j % 2 && len > 0.4) {
          const s = j === 3 ? -side : side;
          polygon("#17432a", u, v, u + 3 * s, v - 6, u + 13 * s * len, v - 4, u + 7 * s, v + 2);
          bar(u, v - 1, u + 8 * s * len, v - 4, "#c5ff3a", 2);
        }
      }
      if (len > 0.7) {
        for (let j = 0; j < 5; j++)
          disc(u + 3 * sin((j * TAU) / 5), v + 3 * cos((j * TAU) / 5), 2.4, j % 2 ? "#ff9cfe" : "#ff4e86");
        disc(u, v, 2, "#fff692");
      }
    }
  }
  if (age < 0.22) {
    const u = clamp(age / 0.22, 0, 1);
    ctx.translate(x + w * 0.5, y);
    ctx.scale(1, 0.34 + 0.66 * u + 0.35 * sin(u * PI));
    ctx.translate(-x - w * 0.5, -y);
  }
  platformArt(k, x, y, w);
  if (k === 0 || k === 2) {
    const d = k === 2 ? 1 : -1;
    for (const u of [x + 0.19 * w, x + 0.81 * w]) {
      const v = y + 11;
      const r = k === 0 ? 7 : 14;
      disc(u, v, r, ink);
      disc(u, v, r - 1, k === 2 ? "#ed2647" : "#007e98");
      gearWheel(u, v, r, 0.075 * d * (a.x + a.y) + t * 1.8, 10, k === 2 ? "#ffbe3e" : "#fff0b4", white, "#7c2b35");
      glow(u, v, 13, c, 0.41);
    }
  }
  if (k === 2 && a.depart) {
    // The paddles leave a wake on the trailing side, including on the return trip.
    const dir = a.x > a.lastX ? 1 : -1;
    if (abs(a.x - a.lastX) > 0.1)
      for (let j = 0; j < 10; j++) {
        const u = mod(j * 0.37 + t * 2.7, 1);
        const dx = dir > 0 ? x + 19 : x + w - 19;
        const dy = y + 20 + u * 13 - 10 * sin(PI * u);
        rim(dx - dir * u * (28 + 21 * noise(j)), dy, 1 + 3 * (1 - u), j % 2 ? mint : white, 1.5);
      }
  }
  if (k === 3) {
    // Keep the whole surface legible from the very first frame. A frost
    // line travels over the ice, then smaller points of light take over.
    const f = age / 0.57;
    if (f < 1) {
      const u = x + f * w;
      glow(u, y, 45, "#b1ffff", 0.93);
      for (let j = 0; j < 12; j++) {
        const k = mod(t * 3 + j * 0.417, 1);
        star(max(x, u - 81 * k), y - 32 * sin(PI * k) * noise(j + 7), 4 * (1 - k), white);
      }
    }
    for (let j = 18; j < w; j += 37) {
      const u = mod(t * 0.78 + j * 0.73, 1);
      star(x + j + sin(t + j) * 4, y - 23 * u, 2.5 * sin(u * PI), j % 2 ? "#adffff" : white);
    }
  }
  rect(x + 3, y, w - 6, 2, c);
  const spark = mod(t * 99 + x, w - 8);
  star(x + 4 + spark, y, 2 + sin(t * 5));
  if (g.vault) {
    const lit = b.lit;
    const u = x + w / 2;
    if (!lit) {
      const v = y - 12 + sin(t * 5) * 3;
      for (const s of [-1, 1]) {
        bar(u + s * 7, v - 5, u, v + 1, ink, 5);
        bar(u + s * 7, v - 5, u, v + 1, yellow, 2.5);
      }
    } else {
      glow(u, y + 8, 33, yellow, 0.88);
      star(u, y + 8, 8, white);
    }
  }
  ctx.restore();
}
function switchTrack(b, g) {
  const k = b.id - 40,
    t = g.t,
    c = switchColors[k],
    a = b.parts[0];
  if (a.dx || a.dy) {
    const x = a.ox + a.w / 2,
      y = a.oy + 11;
    for (const off of a.dx ? [0] : [-36, 36]) {
      ctx.save();
      ctx.globalAlpha *= b.rung ? 0.78 : 0.46;
      bar(x + off, y, x + off + a.dx, y + a.dy, ink, 4);
      bar(x + off, y, x + off + a.dx, y + a.dy, "#d1b37c", 2);
      for (let j = 0; j < 12; j++) {
        const u = mod(j / 12 + (a.dx ? (a.x - a.ox) / a.dx : (a.y - a.oy) / a.dy), 1);
        disc(x + off + u * a.dx, y + u * a.dy, 1.5, c);
      }
      for (const f of [0, 1]) {
        const u = x + off + a.dx * f,
          v = y + a.dy * f;
        disc(u, v, 7, ink);
        disc(u, v, 5, "#b25d24");
        rim(u, v, 4, yellow);
        star(u, v, 2, white);
      }
      if (!a.dx && b.rung) {
        const u = x + off,
          v = y + a.dy - (a.y - a.oy);
        box(u - 5, v - 10, 10, 20, ink, 3);
        rect(u - 3, v - 8, 6, 15, "#c25517");
        rect(u - 2, v - 8, 2, 15, "#ffda42");
        for (const z of [-6, 4]) rect(u - 5, v + z, 10, 2, mint);
      }
      ctx.restore();
    }
  }
  for (const part of b.parts)
    if (!part.active) {
      const x = part.x,
        y = part.y;
      ctx.save();
      ctx.globalAlpha *= 0.39 + 0.09 * sin(4 * t);
      platformArt(k, x, y, part.w);
      ctx.restore();
      for (let j = 2; j < part.w - 4; j += 12) {
        rect(x + j, y, 7, 2, ink);
        rect(x + j, y, 6, 1, c);
      }
    }
  if (!b.rung || t - b.start < 0.6) {
    for (let j = 0; j < 6; j++) {
      const u = mod(t * 1.38 + j / 6, 1);
      const x = mix(b.x, a.ox + a.w * 0.29, u),
        y = mix(b.y + 14, a.oy, u) - 11 * sin(u * PI);
      disc(x, y, 2.5, ink);
      disc(x, y, 1.6, c);
    }
  }
}
function drawSwitch(b, g) {
  const k = b.id - 40,
    t = g.t;
  const color = b.lit ? yellow : switchColors[k];
  const age = b.rung ? t - b.start : -1;
  const size = b.rung ? 34 + 24 * max(0, 1 - age * 3) : 55;
  ctx.save();
  ctx.translate(b.x, b.y + 3 * sin(t * 3 + k));
  ctx.rotate(age >= 0 ? sin(age * 14) * max(0.062, 0.6 - age * 0.6) : 0.084 * sin(t * 2));
  glow(0, 0, 49, color, 0.62);
  disc(0, 0, size * 0.47, "#191343c4");
  rim(0, 0, size * 0.56, ink, 4);
  rim(0, 0, size * 0.56, color, 2);
  instrumentIcon(b.id, 0, 0, size);
  if (b.lit) star(14, -10, 6, yellow);
  ctx.restore();
  if (!b.rung || (g.vault && !b.lit)) {
    const n = g.vault ? g.switches.indexOf(b) + 1 + "  " : "";
    plaque(b.x, b.y - 54, n + switchNames[k], color, 1.13);
  }
}
function vaultHUD(g) {
  const all = g.lights === g.switches.length;
  const target = g.switches.find((b) => !b.lit);
  box(198, 8, 244, 41, ink, 5);
  label(vaultNames[g.index], 320, 14, 1.5, yellow);
  const riding = g.p.ground?.travel != null && g.p.ground.travel < 0.96 && !held("left");
  const hint = riding
    ? "HOLD " + (touchMode || padMode ? "RIGHT" : keys.right) + " TO RIDE"
    : all
      ? "TOUCH THE CROWN   >"
      : target.x < g.cam - 94
        ? "<   " + switchNames[target.id - 40] + "    " + (g.switches.indexOf(target) + 1)
        : target.rung
          ? "LAND ON THE PLATFORM"
          : binding("shoot") + "  RING EACH SWITCH";
  label(hint, 320, 32, 1.22, mint);
  box(450, 8, 147, 41, ink, 4);
  for (const [i, b] of g.switches.entries()) {
    const x = 524 + (i - (g.switches.length - 1) / 2) * 27;
    instrumentIcon(b.id, x, 25, 23);
    if (b.lit) star(x, 40, 5, yellow);
    else disc(x, 40, 2, b.rung ? mint : "#77709a");
  }
  label("HEARTS SAFE", 594, 54, 1.25, white, "right", 1.25);
}
