"use strict";
// The camera and course previews use the same 640 by 360 stage coordinates.
// All motion is evaluated at render time. It never advances combat or clocks.
function landscape(scene, x, y, w, h, g) {
  const t = g?.skyTime ?? time,
    cam = g?.cam || 0;
  // A complete rail melody also wakes the scenery. The Wild Star chase
  // uses its own start time, so playing the rail cannot extend its timer.
  const age = t - max(g?.wildTime ?? -10, g?.gate?.rail?.finale ?? -10);
  const wild = clamp(min(age * 3, (7 - age) * 1.25), 0, 1);
  const echo = max(wild, clamp(1 - (t - (g?.toll ?? -10)) * 0.51, 0, 1));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / W, h / H);
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  if (scene >= 12) image("raceslive", scene % 2 ? 838 : 1, scene >= 14 ? 472 : 1, 833, 465, 0, 0, W, H);
  else {
    const r = floor(scene / 3),
      stage = scene % 3;
    if (!stage) image(places[r], 0, 0, W, H);
    else image(panoramas[r], 0, stage === 1 ? 0 : 629, 1254, 625, 0, 0, W, H);
  }
  switch (scene) {
    case 0:
      morning(t, cam, echo);
      break;
    case 1:
      windmills(t, cam, echo);
      break;
    case 2:
      belltown(t, echo);
      break;
    case 3:
      fireflyHollow(t, cam, echo);
      break;
    case 4:
      highBridge(t, echo);
      break;
    case 5:
      moonGarden(t, cam, echo);
      break;
    case 6:
      copperCity(t, cam, echo);
      break;
    case 7:
      overtime(t, echo);
      break;
    case 8:
      furnace(t, echo);
      break;
    case 9:
      starfall(t, cam, echo);
      break;
    case 10:
      cloudCity(t, cam, echo);
      break;
    case 11:
      roseWindow(t, echo);
      break;
    case 12:
      sailing(t, cam, echo);
      break;
    case 13:
      funfair(t, echo);
      break;
    case 14:
      lastTrain(t, echo);
      break;
    case 15:
      snowPass(t, cam, echo);
      break;
  }
  if (scene < 12) {
    // Each recovered key joins its world's airship. On the way out of a
    // vault the ship comes into view immediately, above the new rail.
    const world = floor(scene / 3);
    if ((save.vaults >> (world * 3)) & 7) {
      const launch = g?.gate?.rail?.start;
      const x = mod(launch == null ? 314 + 46 * t - 0.025 * cam : 440 + 46 * (g.t - launch), 824) - 64;
      if (x > -48 && x < W + 106) {
        const y = 106 + 8 * sin(t * 0.87) + 9 * sin(x * 0.017);
        ctx.save();
        ctx.globalAlpha *= 0.79;
        ship(x, y, 0.84, t, true, ["#fa374a", "#964cbd", "#cf5626", "#644cde"][world], world);
        ctx.restore();
      }
    }
  }
  if (wild && (!g.festival || g.wildScene === scene)) wildFestival(scene, age, wild);
  ctx.restore();
}
function polygon(c, ...points) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}
function disc(x, y, r, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function bar(x, y, u, v, c, size = 1) {
  ctx.strokeStyle = c;
  ctx.lineWidth = size;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  ctx.stroke();
}
function driftingCloud(id, x, y, width, alpha) {
  const crop = [
    [2, 80, 834, 385],
    [865, 90, 800, 373],
    [21, 625, 786, 205],
    [886, 568, 735, 265],
  ][id];
  ctx.save();
  ctx.globalAlpha *= alpha;
  image("cloudbank", ...crop, x - width / 2, y - (width * crop[3]) / crop[2], width, (width * crop[3]) / crop[2]);
  ctx.restore();
}
// A light tail of small clouds separates the mountain ridge from the
// broad, higher drifts. Heights are measured to the bottom of a cloud.
function summerSky(t, cam) {
  ctx.save();
  ctx.globalAlpha *= 0.19 + 0.11 * sin(t * 0.34);
  rect(0, 0, 640, 152, gradient(0, 152, "#0044ff", "#16a3ff55", "#16a3ff00"));
  ctx.restore();
  for (let i = 0; i < 7; i++) {
    const x = mod(169 * i - 14 - t * 6.2 - cam * 0.018, 933) - 138;
    driftingCloud((i % 2) + 2, x, 129 + 20 * sin(i * 2 + t * 0.24), 82 + 51 * noise(8 * i), 0.72);
  }
  for (let i = 0; i < 4; i++) {
    const x = mod(312 + 262 * i - t * 11.7 - cam * 0.035, 1060) - 174;
    driftingCloud(i % 2, x, 114 - 22 * (i % 2) + 4 * cos(i + t * 0.44), i % 2 ? 269 : 220, 0.98);
  }
  for (let i = 0; i < 3; i++) {
    const x = mod(70 + 332 * i - t * 17.5 - cam * 0.061, 880) - 100;
    driftingCloud(2, x, 88 + 27 * sin(i * 2 + t * 0.17), 167, 0.94);
  }
}
function pennant(x, y, w, t, color = "#fa343b") {
  const d = (time) => sin(time * 6.3 + x * 0.11);
  for (let i = 0; i < w; i++) {
    const q = i / w;
    const a = d(t - q * 1.2);
    const height = max(1, w * 0.225 * (1 - q * q));
    const dy = q * w * (a * 0.097 + 0.06 * sin(t * 2));
    rect(x + i, y + dy, 1, height, a < -0.32 ? "#bf274b" : color);
    rect(x + i, y + dy, 1, 1, "#ffbe69");
  }
}
function towerBell(id, x, y, h, t, big, rope = 0) {
  // Pivot at the pin. The clapper lags the rim and swings farther on the return.
  const speed = clamp(3.9 - h * 0.014, 1.77, 3.8);
  const phase = t * speed + x * 0.13;
  const angle = sin(phase) * (0.115 + big * 0.39);
  ctx.save();
  ctx.translate(x, y - rope);
  ctx.rotate(angle * (rope ? 0.31 : 1));
  if (rope) {
    bar(0, -4, 0, rope + 3, "#381643", max(1.5, h * 0.045));
    const gap = max(4, h * 0.087);
    for (let i = 0; i < rope + 2; i += gap)
      rim(0, i, gap * 0.25, i % 2 ? "#efd282" : "#cc744a", max(1, gap * 0.18), 1.9);
    ctx.translate(0, rope);
    ctx.rotate(angle * 0.69);
  }
  const c = ["#ffbe41", "#99ffff", "#f97c31", "#ff83fd"][id];
  if (big > 0.03) glow(0, h * 0.58, h * 1.12, c, big * 0.41);
  ctx.save();
  ctx.rotate(0.18 * sin(phase - 1.9) + big * 0.14 * sin(phase * 2.1));
  bar(0, h * 0.7, 0, h * 1.02, "#8e4425", max(1, h * 0.031));
  disc(0, h * 0.984, h * 0.071, "#813644");
  disc(0, h * 0.976, h * 0.056, c);
  disc(-h * 0.011, h * 0.956, h * 0.022, white);
  ctx.restore();
  image("peals", (id % 2) * 627, floor(id / 2) * 627, 627, 627, -h * 0.51, -h * 0.085, h * 1.02, h * 1.055);
  if (big > 0.1) star(-h * 0.22, h * 0.75, floor(6 * big * abs(cos(phase))), "#fff7a0");
  ctx.restore();
}
function clockHands(x, y, r, t, c) {
  // A weighted escapement steps the long hand once a second.
  const step = floor(t) + min(mod(t, 1) * 5, 1) ** 0.48;
  for (const [angle, width, l] of [
    [-2.24 + t * 0.009, 0.084, 0.55],
    [1 + (step * TAU) / 60, 0.055, 0.81],
  ]) {
    const dx = sin(angle) * r,
      dy = -cos(angle) * r;
    bar(x - 0.17 * dx, y - 0.17 * dy, x + dx * l, y + dy * l, c, max(0.83, r * width));
    if (r > 20) disc(x + dx * l * 0.72, y + dy * l * 0.72, r * 0.064, c);
  }
  disc(x, y, max(1, r * 0.095), c);
  disc(x, y, max(0.5, r * 0.04), yellow);
}
function water(x, y, w, t, n, colors) {
  for (let i = 0; i < n; i++) {
    const life = mod(t * 0.72 + noise(34 + i), 1);
    const xx = x + noise(i + 163) * w + life * 11,
      yy = y + noise(i + 98) * 23;
    const size = sin(life * PI);
    rect(xx, yy, 1 + size * 11, 1, colors[i % colors.length]);
    if (size > 0.95 && i % 5 === 1) star(xx, yy, 2, white);
  }
}
function cascade(x, y, w, h, t, hot = false) {
  // Water and metal pick up speed as they fall. Individual ribbons start
  // at different phases and break into droplets near the foot.
  const color = hot ? "#ffffa9" : "#d4fdff";
  for (let j = 0; j < floor(w * 0.85) + 3; j++) {
    const u = mod(t * (1.2 + 0.47 * noise(112 + j)) + noise(j * 3 + x), 1);
    const xx = x + noise(62 + j) * w;
    const yy = y + h * (u * 0.25 + 0.75 * u * u);
    const end = min(h + y, yy + h * (0.08 + u * 0.205));
    bar(xx, yy, xx + 1, end, j % 2 ? color : hot ? "#fff156ae" : "#ffffff8e", 1 + noise(j * 3));
  }
  for (let j = 0; j < 10; j++) {
    const u = mod(t * 1.51 + noise(j + x), 1);
    const dx = noise(82 + j) * 2 - 1;
    rect(x + w * 0.5 + dx * (w * 0.6 + u * 5), y + h - 29 * u * (1 - u) * abs(dx), 2, 1, color);
  }
  glow(x + w * 0.5, y + h, w * 1.21, color, hot ? 0.58 : 0.33);
}
function gearWheel(x, y, r, a, n, metal, facet, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  for (let i = 0; i < n; i++) {
    ctx.rotate(TAU / n);
    rect(-r * 0.075, -r, r * 0.15, r * 0.158, metal);
    rect(-r * 0.075, -r, r * 0.14, 1, facet);
  }
  for (let i = 0; i < 8; i++) {
    ctx.rotate(PI / 4);
    rect(-r * 0.051, 0, r * 0.104, r * 0.84, dark);
    rect(-r * 0.032, 0, r * 0.062, r * 0.82, metal);
  }
  rim(0, 0, r * 0.82, dark, r * 0.16);
  rim(0, 0, r * 0.826, metal, r * 0.12);
  rim(0, 0, r * 0.85, facet, 1);
  disc(0, 0, r * 0.24, dark);
  disc(0, 0, r * 0.18, metal);
  disc(0, 0, r * 0.096, facet);
  ctx.restore();
}
function smallBirds(x, y, t, n, c) {
  for (let i = 0; i < n; i++) {
    const u = x - 14 * i,
      v = y + abs(n / 2 - i) * 6 + sin(t * 3 + i) * 4;
    const dy = sin(9 * t - i * 1.34) * 3.4;
    for (const d of [-1, 1]) {
      bar(u, v, u + d * 3, v - dy, c, 1.62);
      bar(u + d * 3, v - dy, u + d * 6, v - 0.73 * dy + 1, c, 1);
    }
  }
}
function morning(t, cam, echo) {
  summerSky(t, cam);
  pennant(518, 117, 31, t);
  pennant(576, 174, 15, t);
  towerBell(0, 515.8, 176, 21, t, echo);
  smallBirds(mod(390 + t * 30 - cam * 0.05, 810) - 18, 154 + sin(t * 0.67) * 16, t, 5, white);
  cascade(175, 290, 20, 28, t);
  cascade(240, 291, 11, 17, t + 0.2);
  cascade(271, 289, 16, 15, t);
  cascade(93, 302, 15, 34, t);
  disc(67, 289, 16, "#75472e");
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6 + t * 1.14;
    bar(67, 289, 67 + 15 * cos(a), 289 + 15 * sin(a), "#f9b36a", 1.5);
    rect(66 + 16 * cos(a), 288 + 16 * sin(a), 3, 3, "#ffc372");
  }
  disc(67, 289, 3, "#e4aa67");
  disc(67, 289, 1, "#462b34");
  train(141, 362, 257, t, 0.47, 1, true);
}
function mill(x, y, r, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 72, r / 72);
  ctx.rotate(angle);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(PI / 2);
    polygon("#844222", -3, -73, 16, -73, 7, -10, -3, -10);
    polygon("#fff4d9", -1, -71, 14, -71, 6, -12, -1, -12);
    polygon("#e4d4c1", 0, -71, 4, -71, 2, -13, 0, -13);
    for (let k = 15; k < 71; k += 9) bar(-3, -k, 6 + k * 0.13, -k, "#bf8652", 1.15);
    rect(-4, -74, 3, 76, "#753c21");
    rect(-3, -74, 1, 76, "#edba72");
  }
  disc(0, 0, 7, "#623d39");
  disc(0, 0, 5, "#eb9e4d");
  disc(0, 0, 2, "#553850");
  ctx.restore();
}
function windmills(t, cam, echo) {
  driftingCloud(2, mod(185 - t * 12 - cam * 0.03, 960) - 145, 92, 238, 0.78);
  water(64, 257, 97, t, 22, ["#a5eaff", "#4fccff"]);
  mill(211, 236, 26, t * 1.62 + 0.5);
  mill(337, 185, 44, t * 1.28 + 0.26);
  mill(561, 113, 81, t * 0.92 + 0.46);
  for (let i = 0; i < 13; i++) {
    const life = mod(t * 0.63 + i * 0.257, 1);
    const x = 337 + (63 + life * 57) * cos(t * 1.9 + i * 7.3);
    const y = 185 + (59 + life * 35) * sin(t * 1.9 + i * 7.3);
    if (echo > 0.22) star(x, y, round((1 - life) * 4 * echo), "#fffdd0");
  }
  smallBirds(mod(322 + t * 23 - cam * 0.033, 795) - 33, 131 + sin(t * 0.48) * 11, t, 6, "#2a6397");
}
function belltown(t, echo) {
  for (const [x, y, w] of [
    [197, 157, 24],
    [242, 111, 28],
    [303, 69, 65],
    [399, 120, 23],
    [451, 23, 66],
  ])
    pennant(x, y, w, t);
  clockHands(563, 87, 38, t, "#541c2e");
  clockHands(297, 184, 16, t + 25, "#691e36");
  towerBell(0, 569, 157, 64, t, echo);
  towerBell(0, 300, 213, 32, t, echo);
  smallBirds(mod(208 + t * 33, 827) - 32, 93 + 21 * sin(t * 0.49), t, 9, "#583463");
  glow(60, 217, 85 + 9 * sin(t * 0.97), "#ffe77f", 0.54);
  driftingCloud(2, mod(475 - t * 9, 902) - 131, 212, 219, 0.24);
}

function smoke(x, y, t, w, dir, c = "#ffebcd") {
  // A puff drifts independently after leaving the stack.
  ctx.save();
  const opacity = ctx.globalAlpha;
  for (let i = 0; i < 10; i++) {
    const f = mod(i * 0.1 + t * 0.52, 1);
    ctx.globalAlpha = opacity * 0.58 * (1 - f);
    const r = (0.135 + f * 0.52) * w;
    const u = x + dir * w * f * f + sin(f * 7 + t * 4) * r * 0.47;
    const v = y - 2 * w * f;
    disc(u, v, r, c);
    disc(u + 0.48 * r, v - 0.46 * r, r * 0.71, c);
  }
  ctx.restore();
}
function train(start, end, y, t, scale, dir = 1, day = false) {
  const span = (end - start) / scale;
  const distance = mod(t * 88 + span * 0.57, span + 368);
  const color = day ? "#9e2726" : "#273158",
    trim = day ? "#ffcb48" : "#e6ac52",
    black = day ? "#3b3544" : "#171a3a";
  ctx.save();
  ctx.translate(dir === 1 ? start : end, y);
  ctx.scale(dir * scale, scale);
  ctx.beginPath();
  ctx.rect(0, -90, span, 97);
  ctx.clip();
  ctx.translate(distance, 0);
  smoke(-10, -28, t, 22, -2.8, day ? "#ffffe6" : "#b5d4ea");
  for (let j = 0; j < 5; j++) {
    ctx.save();
    ctx.translate(-51 * j, 0);
    rect(-54, -8, 52, 3, black);
    if (!j) {
      box(-36, -20, 32, 14, black, 3);
      rect(-28, -18, 21, 10, color);
      rect(-25, -18, 16, 1, trim);
      rect(-14, -27, 7, 10, black);
      rect(-16, -28, 11, 4, black);
      rect(-16, -26, 11, 1, trim);
      box(-49, -25, 20, 18, color);
      rect(-51, -27, 23, 4, black);
      rect(-43, -21, 10, 9, trim);
      rect(-39, -21, 1, 9, black);
      rect(-5, -15, 2, 6, trim);
      polygon(black, -7, -9, 0, -3, -8, -3);
      glow(-3, -13, 25, "#ffe375", 0.65);
      disc(-4, -13, 2, "#fffbc8");
    } else {
      box(-49, -22, 47, 15, color);
      rect(-49, -23, 47, 3, black);
      rect(-49, -10, 47, 1, trim);
      for (let k = 0; k < 5; k++) {
        const x = -46 + k * 9;
        rect(x, -19, 6, 7, black);
        rect(x + 1, -18, 4, 5, (k + j) % 3 ? "#fff09b" : "#ffad49");
        if ((k + j) % 3) rect(x + 2, -15, 2, 2, "#834456");
      }
    }
    for (let k = 0; k < 3; k++) {
      const x = -12 - k * 13;
      disc(x, -5, 5, black);
      rim(x, -5, 3.6, trim, 1);
      disc(x + 2 * sin(distance / 4), -5 + 2 * cos(distance / 4), 1, white);
    }
    if (!j)
      bar(
        -38 + 2 * sin(distance / 4),
        -5 + 2 * cos(distance / 4),
        -12 + 2 * sin(distance / 4),
        -5 + 2 * cos(distance / 4),
        "#eb7052",
        1.3,
      );
    ctx.restore();
  }
  ctx.restore();
}

function beams(t, positions, c) {
  for (const [x, y, r] of positions) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.44 + 0.081 * sin(t * 0.6 + x));
    ctx.globalAlpha *= 0.55 + 0.38 * cos(t * 0.82 + y + x);
    const shaft = gradient(0, 260, c + "00", c + "4d", c + "13", c + "00");
    polygon(shaft, -r * 0.34, 0, r * 0.24, 0, r, 245, -r, 270);
    polygon(shaft, r * 0.38, 0, r * 0.53, 0, 1.78 * r, 243, r * 1.4, 270);
    ctx.restore();
  }
}
function glowBugs(t, cam, echo, green = true) {
  const c = green ? "#bcff76" : "#69ffff";
  for (let i = 0; i < 32; i++) {
    const f = sin(t * (1.8 + noise(54 + i) * 0.9) + i * 5);
    if (f < -0.65) continue;
    const x = mod(i * 151 + 16 * sin(t * 1.51 + i * 3.7) - cam * (i % 2 ? 0.117 : 0.23) + t * 11, 716) - 40;
    const y = 93 + noise(i * 4 + 7) * 182 + sin(t * 0.9 + i * 22) * 28 + cos(t * 4 + i) * 3;
    glow(x, y, 8 + 5 * f + 5 * echo, c, 0.42 + 0.27 * f + echo * 0.16);
    rect(x - 1, y, 2, 2, f > 0.6 ? white : c);
    if (f > 0.94) star(x, y, 2 + round(echo), white);
  }
}
function lanterns(t, count, echo) {
  for (let i = 0; i < count; i++) {
    const x = mod(i * 103.1 + 13 * sin(i + t * 0.93) + 22 * sin(t * 0.36 + i), 676) - 18;
    const f = mod(t * (0.059 + 0.037 * noise(i + 31)) + 0.192 * i, 1);
    const y = 314 - f * 343;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= clamp(min((1 - f) * 8, f * 6), 0, 1) * (0.59 + 0.17 * echo);
    ctx.rotate(0.16 * sin(i * 6 + t * 1.33));
    const c = i % 3 ? "#ffac47" : "#ff98db";
    const h = 4 + 4 * noise(i * 11);
    glow(0, 0, 3.2 * h, c, 0.5 + 0.24 * sin(6 * t + i));
    box(-h * 0.5, -h * 0.67, h, h * 1.12, c, 2);
    rect(-h * 0.28, -h * 0.45, h * 0.56, h * 0.83, "#fffac3");
    rect(-h * 0.36, h * 0.39, h * 0.81, 1, "#a34555");
    ctx.restore();
  }
}
function moth(x, y, r, t, c, trim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.28 * sin(t * 2.7 + 1));
  ctx.scale(r, r);
  for (const d of [-1, 1]) {
    ctx.save();
    ctx.scale(d * (0.16 + 0.84 * abs(sin(9 * t))), 1);
    polygon(c, 0, 0, 3, -4, 10, -7, 9, -1, 4, 2, 7, 3, 6, 7, 2, 5, 0, 1);
    polygon(trim, 2, 0, 5, -3, 9, -6, 6, -1);
    disc(5.5, 3.8, 1.15, trim);
    ctx.restore();
  }
  bar(-0.5, -1.5, -2, -4, c, 1);
  bar(0.5, -1.5, 2, -4, c, 1);
  bar(0, -2, 0, 4, c, 1.45);
  ctx.restore();
}
function fireflyHollow(t, cam, echo) {
  beams(
    t,
    [
      [264, 14, 39],
      [297, 2, 13],
      [516, 67, 48],
      [448, 158, 24],
    ],
    "#80feff",
  );
  glow(466, 50, 93 + sin(t * 0.91) * 14, "#aafffe", 0.32 + 0.26 * echo);
  for (const [x, y] of [
    [29, 91],
    [41, 76],
    [75, 64],
    [17, 120],
    [169, 121],
    [181, 108],
    [271, 67],
    [284, 76],
    [586, 112],
    [604, 94],
    [615, 81],
    [628, 136],
    [317, 155],
    [291, 183],
    [302, 165],
    [80, 233],
    [74, 196],
    [121, 218],
    [186, 204],
    [601, 215],
  ]) {
    const f = 0.41 + 0.34 * sin(t * 2 + x * 0.07) + 0.22 * echo;
    glow(x, y, 13 + 13 * f, x % 2 ? "#ff8aba" : "#ffce5f", f);
    if (f > 0.87) star(x, y, 3);
  }
  for (const [x, y, w, h] of [
    [132, 229, 22, 45],
    [158, 282, 26, 30],
    [435, 224, 11, 34],
    [564, 237, 11, 36],
  ])
    cascade(x, y, w, h, t);
  water(139, 308, 381, t, 54, ["#bcf5ff", "#94f2ff", "#fe99ef"]);
  lanterns(t, 14, echo);
  glowBugs(t, cam, echo, false);
}
function frog(x, y, k, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  const air = sin(PI * phase);
  for (let d of [-1, 1]) {
    bar(d * 3, -2, d * (8 - air * 3), -3 + air * 7, "#1c4d5c", 3);
    bar(d * 3, 0, d * (10 - air * 3), air * 8, "#97d847", 2);
    disc(d * 3, -7, 3, "#1a4948");
    disc(d * 3, -7, 2.4, "#b6ea5c");
    disc(d * 3 + 0.6, -7, 1.17, "#282949");
  }
  oval(0, -4, 6, 3, "#58b641");
  oval(0, -2, 4, 2, "#fff177");
  rect(-2, -4, 5, 1, "#684238");
  ctx.restore();
}
function highBridge(t, echo) {
  beams(
    t,
    [
      [277, 0, 77],
      [346, 9, 29],
      [429, 0, 48],
      [494, 11, 23],
    ],
    "#a7ffdb",
  );
  glowBugs(t, 0, echo);
  for (let i = 0; i < 8; i++)
    glow(120 + 43 * i, 85 + 52 * sin(i * 0.37), 27, "#fff06e", 0.54 + 0.32 * sin(2.8 * t - i));
  for (const [x, y] of [
    [53, 164],
    [84, 217],
    [551, 254],
    [595, 222],
    [365, 180],
    [133, 78],
  ])
    glow(x, y, 61 + 14 * sin(t + x), "#ffff73", 0.26 + 0.18 * sin(t * 2 - x) + 0.25 * echo);
  // A procession of frogs bounds across the rope bridge and passes through the tree doors.
  for (let j = 0; j < 5; j++) {
    const p = mod(t * 0.77 - j * 1.38, 14);
    if (p > 10) continue;
    const f = clamp((mod(p, 1) - 0.49) / 0.51, 0, 1);
    const u = (floor(p) + f) / 10;
    const x = 135 + 341 * u;
    const y = 87 + 54 * sin(PI * u) + u * 25 - 19 * u * u - 22 * sin(PI * f);
    frog(x, y, 0.84 + echo * 0.32, f);
  }
}
function moonGarden(t, cam, echo) {
  const moon = gradient(25, 159, "#ffc79e", "#ffcbad", "#f78eb2");
  disc(375, 92, 64, moon);
  glow(375, 92, 111, "#ffb479", 0.29 + 0.26 * echo);
  for (let i = 0; i < 28; i++) {
    const a = i * 7.1,
      rr = 56 * sqrt(noise(3 * i + 1));
    disc(375 + rr * cos(a), 92 + rr * sin(a), 2 + noise(4 * i) * 6, "#f594ae30");
  }
  for (const [x, y] of [
    [128, 85],
    [199, 110],
    [283, 62],
    [584, 80],
    [567, 147],
    [90, 149],
  ]) {
    const f = 0.52 + 0.38 * sin(t * 2.19 + x * 0.13);
    glow(x, y, 23 + 28 * f, "#ffaf73", f);
    for (let i = -1; i < 2; i++) {
      const u = x + sin(t * 1.8 + i * 0.2) * 5 + i * 7;
      const yy = y + 21 - abs(i) * 4;
      bar(x + i * 6, y, u, yy, "#ffce78");
      disc(u, yy, 1.8 + echo, "#fff4b3");
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = 374 + sin(t * 0.674 + i * 8) * (i < 3 ? 68 : 172);
    const y = 99 + 27 * cos(t * 1.17 + i * 1.68) + sin(t * 3.1 + i) * 7;
    moth(x, y, i < 3 ? 1.33 : 0.83, t + i, "#5b2560", "#be6d9b");
  }
  water(150, 292, 337, t, 48, ["#ffb3ed", "#ffd6dc", "#9cb0ff"]);
  for (let i = 0; i < 23; i++) {
    const x = mod(i * 146 + cam * -0.08 + t * 23 + 14 * sin(i + t * 2), 676) - 18;
    const y = mod(i * 82 + t * 27, 344) - 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 4 + i);
    rect(-2, -1, 4, 2, "#ffacd7");
    rect(-1, 0, 2, 1, "#fff6de");
    ctx.restore();
  }
}

// A car hangs plumb while its trolley follows the slope of the cable.
function cableway(t, y, sag, dir, night = false) {
  const slope = (x) => sag * (1 - ((x - 320) / 380) ** 2);
  const rope = night ? "#57407e" : "#643252";
  ctx.beginPath();
  ctx.moveTo(-60, y);
  ctx.quadraticCurveTo(320, y + sag * 2, 700, y);
  ctx.strokeStyle = rope;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const x = mod(t * dir * 32 + i * 270 + 280, 810) - 85;
    ctx.save();
    ctx.translate(x, y + slope(x));
    ctx.rotate((-2 * sag * (x - 320)) / (380 * 380));
    for (const dx of [-5, 5]) {
      disc(dx, -0.6, 2.35, rope);
      disc(dx, -0.8, 0.9, "#ffc271");
    }
    ctx.rotate((2 * sag * (x - 320)) / (380 * 380) + 0.067 * sin(t * 2.1 + i * 4.1));
    bar(0, 0, 0, 8, rope, 2.3);
    const trim = night ? "#c7fcff" : "#ffdc73";
    const body = night ? "#237cad" : i === 1 ? "#237d86" : "#d84929";
    polygon(rope, -14, 8, 13, 8, 16, 14, 16, 26, 11, 30, -11, 30, -16, 26, -16, 14);
    box(-14, 10, 28, 18, body, 3);
    rect(-13, 12, 26, 10, trim);
    for (let j = -1; j <= 1; j++) {
      const dx = j * 9;
      if (j < 1) rect(dx + 4, 12, 1.5, 10, rope);
      disc(dx, 18 + sin(t * 5 + i * 7 + j), 2.1, rope);
      rect(dx - 2, 20, 5, 2, rope);
      rect(dx - 2, 14, 4, 1, white);
    }
    rect(-12, 24, 24, 1, trim);
    rect(-13, 9, 26, 1, trim);
    towerBell(night ? 1 : 0, 0, 30, 10, t, 0.36);
    if (night) glow(0, 16, 24, "#92fbff", 0.32);
    ctx.restore();
  }
}
function sunset(x, y, r, t) {
  glow(x, y, r * 1.74, "#ffa858", 0.59 + 0.14 * sin(t * 1.1));
  ctx.save();
  disc(x, y, r, gradient(y - r, 2 * r, "#fffed2", "#ffe771", "#ff9e59"));
  ctx.clip();
  for (let i = 0; i < 6; i++) {
    const dy = (0.15 + i * 0.13) * r;
    rect(x - r, y + dy, r * 2, 1 + i * 0.4, "#ff7367a6");
  }
  ctx.restore();
}
function copperCity(t, cam, echo) {
  sunset(319, 141, 58, t);
  driftingCloud(2, mod(680 - t * 18 - cam * 0.026, 974) - 158, 131, 270, 0.33);
  clockHands(103, 151, 15.5, t, "#532539");
  clockHands(569, 218, 6.5, t + 32, "#59203f");
  for (const [x, y, w] of [
    [24, 174, 19],
    [36, 182, 16],
    [202, 201, 24],
    [211, 204, 16],
    [440, 231, 28],
    [592, 181, 29],
    [607, 198, 21],
  ])
    smoke(x, y, t + x, w, -1.36);
  cableway(t, 53, 54, 1);
  train(-20, 665, 292, t, 0.88, 1, true);
  if (echo > 0.05) glow(319, 141, 133, "#ffff96", 0.51 * echo);
  smallBirds(mod(87 + t * 39, 847) - 29, 66 + 14 * cos(t * 0.83), t, 6, "#62204b");
}
function lightning(x, y, seed, level) {
  ctx.save();
  ctx.globalAlpha *= level;
  for (let n = 0; n < 3; n++) {
    let u = x,
      v = y;
    let a = n === 0 ? 0 : n === 1 ? 1 : -1;
    for (let j = 0; j < (n ? 7 : 14); j++) {
      let dx = (noise(seed + n * 22 + j) - 0.5) * 38 + a * 7;
      let dy = -(6 + noise(seed + 44 + j) * 10);
      if (n === 0) {
        bar(u, v, u + dx, v + dy, "#8fc6ff64", 7);
        bar(u, v, u + dx, v + dy, "#bbceff", 2.2);
      }
      bar(u, v, u + dx, v + dy, "#edffff", n ? 1 : 1.7);
      u += dx;
      v += dy;
    }
  }
  glow(x, y, 87, "#aadcff", 0.62);
  ctx.restore();
}
function cityLights(t, x, y, w, h, c) {
  for (let i = 0; i < 46; i++) {
    const u = x + floor((noise(i) * w) / 5) * 5,
      v = y + floor((noise(i + 121) * h) / 6) * 6;
    const pulse = sin(t * (1 + noise(i * 3)) + i * 36);
    if (pulse < 0.08) continue;
    rect(u, v, 2, pulse > 0.45 ? 3 : 1, c);
    if (pulse > 0.82) glow(u, v, 7, c, 0.46);
  }
}
function overtime(t, echo) {
  const flash = mod(t + 1.8, 6.27);
  if (flash < 0.61 && save.shake) {
    const seed = floor((t + 1.8) / 6.27);
    lightning(265 + noise(seed) * 145, 139, seed * 47, clamp(min(flash * 12, 1 - flash * 1.74), 0, 1));
  }
  clockHands(130, 102, 25, t, "#473050");
  clockHands(600, 122, 11, t + 19, "#49334d");
  gearWheel(115, 167, 18, -t * 0.69, 14, "#9b423f", "#ffb34e", "#3e1b37");
  train(156, 580, 145, t, 0.83, -1);
  for (const [x, y] of [
    [176, 215],
    [196, 219],
    [598, 215],
  ])
    smoke(x, y, t + x, 29, -1.67, "#9ec3ed");
  cityLights(t, 160, 168, 400, 122, "#ffcc6e");
  glow(130, 102, 56, "#ffa943", 0.19 + echo * 0.4);
}
function sparks(t, x, y, r, high, n, gold = false) {
  for (let j = 0; j < n; j++) {
    const f = mod(t * 0.68 + noise(3 * j + x), 1);
    const u = x + (noise(j + 112) - 0.5) * r * f;
    const v = y - high * (noise(j + x) * 0.6 + 0.45) * 4 * f * (1 - f);
    const c = gold ? (j % 2 ? "#ffc23d" : "#fff4a0") : j % 2 ? "#ff863e" : "#ffd650";
    bar(u, v, u + (noise(j + 112) - 0.5) * r * 0.026, v - high * 0.07 * (1 - f * 2), c, j % 3 ? 1 : 2);
    if (j % 4 === 0) glow(u, v, 6, c, 0.7);
  }
}
function furnace(t, echo) {
  for (const [x, y, w, h] of [
    [213, 120, 17, 53],
    [214, 199, 14, 36],
    [264, 244, 30, 83],
    [432, 296, 18, 59],
  ])
    cascade(x, y, w, h, t, true);
  glow(287, 251, 147, "#ff781b", 0.18 + 0.13 * sin(3 * t));
  gearWheel(21, 282, 95, t * 0.46, 18, "#842737", "#ed6d2d", "#461938");
  gearWheel(606, 294, 84, 0.12 - t * 0.48, 17, "#591634", "#ef6027", "#2f1537");
  towerBell(2, 264, 38, 62, t, 0.36 + echo * 0.43, 48);
  towerBell(2, 114, 81, 112, t, 0.48 + echo * 0.42, 117);
  towerBell(2, 494, 43, 164, t, 0.33 + echo * 0.38, 63);
  sparks(t, 224, 243, 129, 64, 22);
  sparks(t + 3, 416, 314, 188, 117, 26);
}

// Layered curtains of light. The edge runs along the same changing curve as
// the long vertical highlights, so the folds stay connected as they travel.
function aurora(t, cam, echo, snow = false) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let b = 0; b < 2; b++) {
    const c = b ? "#30ffb2" : "#a75cff";
    const k = cam * 0.024 + t * (b ? 24 : -17.4);
    const edge = (x) =>
      (snow ? 138 : 118) -
      b * 20 +
      31 * sin(0.013 * (x + k) + b * 1.5) +
      17 * sin(x * 0.024 - k * 0.011 + b * 4) +
      9 * cos(0.052 * (x + k));
    const beam = gradient(-118, 118, c + "00", c + "07", c + "19", c + "31", c + "77", c + "c3", c + "00");
    const alpha = ctx.globalAlpha;
    ctx.fillStyle = beam;
    for (let x = 0; x < W; x += 3) {
      ctx.globalAlpha =
        alpha *
        (0.47 +
          echo * 0.22 +
          0.087 * sin(x * 1.73 + 0.1 * k) +
          0.08 * cos(0.19 * x + t) +
          0.13 * sin(x * 0.039 + t * 0.93));
      const y = edge(x);
      ctx.translate(0, y);
      ctx.fillRect(x, -118, 3.15, 118);
      ctx.translate(0, -y);
    }
    ctx.globalAlpha = alpha;
  }
  ctx.restore();
  for (let j = 0; j < 65; j++) {
    const phase = sin(j * 34.4 + t * (1.7 + noise(j) * 3.1));
    if (phase < 0.13) continue;
    const x = noise(j + 81) * 640,
      y = noise(j + 182) * 137;
    if (phase > 0.91) star(x, y, j % 3 ? 1 : 2, white);
    else rect(x, y, 1, 1, j % 2 ? "#7edbff" : "#fdbfff");
  }
}
function comet(x, y, r, c) {
  const tail = ctx.createLinearGradient(x, y, x + r, y - r * 0.48);
  tail.addColorStop(0, c);
  tail.addColorStop(1, c + "00");
  polygon(tail, x - 1, y, x + r, y - r * 0.483, x + r, y - r * 0.45, x + 1, y + 2.1);
  glow(x, y, 12, c, 0.77);
  star(x, y, 2, white);
}
function starfall(t, cam, echo) {
  aurora(t, cam, echo);
  glow(157, 72, 94, "#90ceff", 0.12 + echo * 0.3);
  towerBell(0, 564, 127, 58, t, echo);
  const a = mod(t + 0.7, 4.22);
  if (a < 1.58) comet(561 - a * 285, 6 + a * 136, 96, "#8fffff");
  driftingCloud(2, mod(249 - t * 13 - cam * 0.029, 1010) - 180, 202, 328, 0.24);
  glowBugs(t * 0.83, cam, echo, false);
}
function flyingKeys(world, x, y, t) {
  const mask = (save.vaults >> (world * 3)) & 7;
  if (!mask) return;
  for (let i = 0; i < 3; i++) {
    const u = x + 20 * (i - 1),
      v = y + (i === 1 ? 4 : 0);
    if (!(mask & (1 << i))) {
      star(u, v + 7, 2, "#ffdf82");
      continue;
    }
    ctx.save();
    ctx.translate(u, y);
    ctx.rotate(sin(t * 3.2 + i + world) * 0.22);
    bar(0, 0, 0, v - y + 8, "#63335b", 2.6);
    bar(0, 0, 0, v - y + 8, "#ffe495", 1);
    glow(0, v - y + 12, 16, yellow, mask === 7 ? 0.63 : 0.26);
    instrumentIcon(vaultId(world * 3 + i), 0, v - y + 12, 18);
    ctx.restore();
  }
}
function ship(x, y, k, t, air, color, world = -1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate(0.094 * sin(t * 2.6));
  const trim = air ? "#ffcf4c" : "#f88141";
  const dark = air ? "#562269" : "#264666";
  bar(-21, -3, -21, -36, dark, 2);
  bar(2, -3, 2, -58, dark, 2);
  bar(-33, -21, 36, -16, dark);
  bar(-22, -36, 1, -56, dark, 0.8);
  pennant(3, -58, 22, t, "#ff3865");
  for (const [u, v, w, h] of [
    [3, -50, 25, 33],
    [-21, -33, 19, 17],
  ]) {
    const billow = w * (0.41 + 0.16 * sin(t * 4 + u));
    for (let j = 0; j < 2; j++) {
      ctx.beginPath();
      ctx.moveTo(u, v + 0.5 * h * j);
      ctx.quadraticCurveTo(u + w + billow * 0.15, v + 0.5 * h * j + 3, u + w + 2, v + 0.5 * h * j);
      ctx.quadraticCurveTo(u + w + billow, v + 0.5 * h * j + h * 0.17, u + w + 5, v + 0.5 * h * j + h * 0.47);
      ctx.quadraticCurveTo(u + w * 0.42, v + 0.5 * h * j + h * 0.58, u, v + 0.5 * h * j + h * 0.45);
      ctx.quadraticCurveTo(u + billow * 0.36, v + 0.5 * h * j + h * 0.25, u, v + 0.5 * h * j);
      ctx.fillStyle = j === 0 ? "#fff6cd" : color;
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
  polygon(dark, -38, -14, -19, -10, 18, -10, 39, -16, 24, 2, 16, 6, -23, 6);
  polygon(color, -34, -11, -13, -8, 21, -8, 34, -12, 23, 0, -22, 0);
  bar(-26, 1, 21, 1, trim, 2);
  for (let i = 0; i < 6; i++) disc(-21 + 8 * i, -4, 1.58, "#ffef91");
  if (air) {
    if (world < 0) towerBell(0, 3, 8, 12, t, 0.18);
    else {
      flyingKeys(world, 0, 5, t);
      if (((save.vaults >> (world * 3)) & 7) === 7) {
        for (let j = 0; j < 9; j++) {
          const u = mod(j / 9 + t * 0.61, 1);
          star(-40 - 62 * u, -4 + sin(6 * u + j) * 8 + u * 19, 3 * sin(u * PI), j % 2 ? yellow : white);
        }
        glow(10, -30, 27, yellow, 0.78);
        instrumentIcon(55, 12, -30, 26);
      }
    }
    ctx.save();
    ctx.translate(-39, -6);
    ctx.scale(1, sin(t * 23));
    oval(0, 0, 2, 12, trim);
    ctx.restore();
    for (let i = 0; i < 6; i++) rect(-43 - mod(i * 14 + t * 36, 34), -6 + sin(i + t * 4) * 4, 6, 1, "#fff6df9a");
  }
  ctx.restore();
}
function fleet(t, cam, extra = false) {
  const count = extra ? 6 : save.vaults & (7 << 9) ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const k = 0.44 + 0.19 * (i % 3);
    const x = mod(161 + i * (extra ? 153 : 292) + t * k * (extra ? 134 : 27) - cam * 0.081 * k, 889) - 92;
    const y = 85 + (i % 3) * 34 + sin(t * 1.72 + i * 3) * 8 + sin(i * 1.57 + t * 0.44) * 11;
    ship(x, y, k, t + i, true, extra ? "#ffac32" : ["#8c61df", "#2582be", "#e94954"][i % 3]);
  }
}
function cloudCity(t, cam, echo) {
  for (const [x, y, h] of [
    [80, 80, 27],
    [161, 113, 19],
    [507, 153, 22],
  ])
    towerBell(0, x, y, h, t, echo);
  for (const [x, y, w, h] of [
    [143, 178, 26, 45],
    [159, 227, 24, 68],
    [302, 250, 13, 65],
    [505, 222, 18, 73],
  ])
    cascade(x, y, w, h, t);
  driftingCloud(2, mod(373 - t * 8 - cam * 0.03, 940) - 144, 156, 267, 0.38);
  fleet(t, cam);
  driftingCloud(3, mod(244 - t * 15 - cam * 0.057, 980) - 157, 207, 290, 0.59);
  smallBirds(mod(478 + t * 31, 797) - 49, 91 + 17 * sin(0.84 * t), t, 5, "#804d99");
}
function petals(t, count) {
  for (let i = 0; i < count; i++) {
    const f = noise(i + 8);
    const x = mod(119 * i + t * (19 + f * 30) + 29 * sin(2 * t + i), 683) - 21;
    const y = mod(i * 78.5 + t * (49 + f * 23), 363) - 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 2.91 + i);
    ctx.scale(0.69 + f * 0.59, 0.23 + 0.79 * abs(sin(3.6 * t + i)));
    polygon(i % 3 ? "#fc67ad" : "#ffdae8", -4, 0, 0, -2, 4, -1, 3, 1, 1, 2, -2, 1);
    bar(-2, 0, 2, -1, "#ffd3d7");
    ctx.restore();
  }
}
function roseWindow(t, echo) {
  const hues = ["#ff7799", "#ad76ff", "#ffdd60", "#68cfff"];
  ctx.save();
  ctx.translate(320, 120);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 16; i++) {
    ctx.rotate(PI / 8);
    const p = 0.5 + 0.5 * cos(2 * i - t * 3.1);
    glow(0, -68, 39, hues[i % 4], 0.07 + 0.21 * p + echo * 0.14);
    const y = 35 + 48 * mod(t * 0.39 + i * 0.063, 1);
    star(0, -y, 1 + round(p + echo), "#ffa99e");
  }
  glow(0, 0, 100, "#eda4ff", 0.21 + 0.07 * sin(t * 2) + 0.16 * echo);
  ctx.restore();
  beams(
    t,
    [
      [202, 64, 37],
      [343, 66, 29],
      [486, 49, 34],
    ],
    "#ffa1e0",
  );
  towerBell(3, 320, 82, 78, t, 0.23 + echo * 0.77, 112);
  petals(t, 29);
}

function sailing(t, cam, echo) {
  towerBell(0, 538, 109, 30, t, echo);
  smallBirds(mod(337 + t * 38, 820) - 49, 103 + 13 * sin(t * 0.96), t, 7, "#235582");
  driftingCloud(0, mod(347 - t * 9 - cam * 0.026, 942) - 142, 108, 201, 0.56);
  water(121, 280, 500, t, 109, ["#affffa", "#51dbff", "#ffffcd"]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(135, 190, 479, 163);
  ctx.clip();
  for (let i = 0; i < 3; i++) {
    const k = 0.4 + i * 0.204;
    const x = mod(t * 35 * k + i * 208 + 134 - cam * k * 0.061, 575) + 89;
    const y = 277 + 17 * i + 3 * cos(t * 2.2 + i);
    if (x < 94 || x > 649) continue;
    ctx.save();
    ctx.globalAlpha *= clamp(min((x - 149) / 39, (603 - x) / 55), 0, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, -k * 0.41);
    ctx.globalAlpha *= 0.22;
    ship(0, 0, 1, t + i, false, "#016aba");
    ctx.restore();
    ship(x, y, k, t + i, false, ["#7a4ebe", "#f44435", "#118cfc"][i]);
    for (let j = 0; j < 10; j++) {
      const u = mod(t + j * 0.1, 1);
      rect(x - (21 + u * 53) * k, y + 1 + sin(t * 6 + j) * 3, 4 + (1 - u) * 7, 1, "#e4ffffac");
    }
    ctx.restore();
  }
  ctx.restore();
  for (let j = 0; j < 4; j++) {
    const x = 179 + j * 117 + 5 * sin(t * 1.61 + j),
      y = 318 + 4 * sin(t * 3 + x);
    disc(x, y, 5, "#eb3c24");
    rect(x - 4, y - 1, 8, 2, white);
    rim(x, y + 4, 10, "#aaffff", 1, 0.21);
  }
}
function fireworks(x, y, t, r, c, count = 24) {
  const a = mod(t, 2.71);
  if (a < 0.59) {
    const dy = (0.59 - a) ** 2 * 461;
    glow(x, y + dy, 11, c, 0.61);
    bar(x, y + dy, x + 1, y + dy + 9, "#fffc9c", 2);
    return;
  }
  if (a > 2.15) return;
  const f = (a - 0.59) / 1.56;
  const s = 1 - (1 - f) ** 3;
  ctx.save();
  ctx.globalAlpha *= min(1, (1 - f) * 2.1);
  glow(x, y, r * 0.75, c, 0.58 * (1 - f));
  for (let j = 0; j < count; j++) {
    const angle = (j / count) * TAU,
      dist = r * (j % 3 ? 0.96 : 0.67);
    const dx = cos(angle) * dist,
      dy = sin(angle) * dist;
    const u = x + dx * s,
      v = y + dy * s + f * f * 52;
    const trail = 0.19 * (1 - f) ** 2;
    const color = j % 4 ? c : "#fff9b3";
    bar(u, v, u - trail * dx, v - trail * dy - 6 * f, color, j % 2 ? 1.6 : 1.17);
    if (j % 3 === 1) glow(u, v, 6, c, 0.63);
    if (sin(t * 32 + j) > 0.66) star(u, v, 2, white);
  }
  ctx.restore();
}
function ferrisWheel(x, y, r, t, echo) {
  const rimColor = "#8032ad",
    spoke = "#f68ad3";
  for (const d of [-1, 1]) {
    bar(x, y, x + d * r * 0.47, y + r * 1.46, "#341858", 8);
    bar(x, y, x + d * r * 0.47, y + r * 1.46, "#fa5ec2", 2);
  }
  rim(x, y, r, rimColor, 5);
  rim(x, y, r, spoke, 1.6);
  rim(x, y, r * 0.84, "#f98aff", 1.4);
  rim(x, y, r * 0.38, "#ffd05b", 1.8);
  const n = 12;
  for (let j = 0; j < n; j++) {
    const a = t * 0.32 + (TAU * j) / n;
    const u = x + r * cos(a),
      v = y + r * sin(a);
    const color = ["#34fafa", "#f374ff", "#ffb461", "#8bacff"][j % 4];
    bar(x, y, u, v, color, 1.33);
    bar(x + r * 0.84 * cos(a + 0.52), y + r * 0.84 * sin(a + 0.52), u, v, rimColor, 2);
    for (let i = 0; i < 3; i++) {
      const angle = a + i * 0.1745;
      disc(x + r * cos(angle), y + r * sin(angle), 1.6, i === floor(mod(t * 7, 3)) ? white : color);
    }
    ctx.save();
    ctx.translate(u, v);
    ctx.rotate(0.13 * sin(t * 2.4 + j));
    box(-7, 2, 14, 11, "#341858", 3);
    rect(-6, 5, 12, 5, color);
    rect(-4, 10, 8, 2, spoke);
    rect(-7, 3, 14, 1, "#ffe191");
    rect(-1, 5, 2, 5, "#632286");
    rect(-1, 0, 2, 3, white);
    glow(0, 7, 12, color, 0.46 + echo * 0.22);
    ctx.restore();
  }
  disc(x, y, 9, "#420969");
  disc(x, y, 7, "#f040cc");
  star(x, y, 5, yellow);
}
function funfair(t, echo) {
  fireworks(299, 101, t, 57, "#f480ff");
  fireworks(205, 126, t + 1.37, 46, "#6efbff");
  glow(128, 50, 59, "#bb89ff", 0.38 + 0.13 * sin(t));
  for (const [x, y, h] of [
    [427, 101, 29],
    [372, 160, 20],
    [490, 173, 17],
  ])
    towerBell(0, x, y, h, t, echo);
  cityLights(t, 45, 178, 296, 82, "#8afaff");
  ferrisWheel(545, 169, 60, t, echo);
  water(27, 282, 571, t, 77, ["#f8aaff", "#65fff4", "#9cb0ff"]);
  for (let i = 0; i < 28; i++) {
    const x = 29 + noise(i) * 588,
      y = 289 + mod(t * 14 + i * 8, 51);
    rect(x, y, 9 + sin(i + t * 4) * 6, 2, i % 3 ? "#e144e97a" : "#4cfff98c");
  }
}
function lastTrain(t, echo) {
  clockHands(539, 95, 13, t, "#6c2c35");
  for (const [x, y, w] of [
    [20, 93, 23],
    [45, 117, 29],
    [103, 147, 17],
    [591, 180, 22],
  ])
    smoke(x, y, t + x, w, 1.76, "#ffc998");
  train(168, 425, 248, t, 0.66, -1, true);
  smallBirds(mod(201 + t * 31, 822) - 50, 107 + sin(t * 0.9) * 14, t, 9, "#662943");
  cityLights(t, 118, 196, 280, 41, "#fff6a2");
  glow(308, 147, 129, "#ffa252", 0.24 + 0.16 * sin(t * 0.62) + echo * 0.27);
}
function snowPass(t, cam, echo) {
  aurora(t, cam, echo, true);
  for (const [x, y, h] of [
    [462, 89, 23],
    [363, 123, 21],
    [550, 114, 22],
  ])
    towerBell(0, x, y, h, t, echo);
  cableway(t, 14, 67, -1, true);
  for (let i = 0; i < 112; i++) {
    const d = 0.42 + noise(80 + i) * 0.89;
    const x = mod(194 * i - (t * 29 + cam * 0.12) * d + 19 * sin(2.6 * d * t + i), 690) - 21;
    const y = mod(i * 144.7 + t * (37 + noise(i) * 44) * d, 393) - 19;
    if (i % 14 === 0) star(x, y, 2, white);
    else disc(x, y, 1.16 * d, i % 2 ? "#eeffffb0" : "#a5ddffed");
  }
}

function village(r, leafy, x, y, h, t, echo) {
  const crop = [
    [12, 25, 430, 403],
    [461, 32, 414, 395],
    [901, 0, 406, 423],
    [1436, 0, 246, 428],
    [0, 449, 442, 411],
    [456, 440, 421, 417],
    [901, 449, 419, 414],
    [1330, 439, 444, 417],
  ][r + (leafy ? 4 : 0)];
  const w = (h * crop[2]) / crop[3];
  if (r === 0 && !leafy) smoke(x + w * 0.26, y - h, t, 0.18 * h, -1.74);
  if (r === 2) smoke(x + w * (leafy ? -0.108 : 0.26), y - h * 0.98, t * 0.85, h * 0.33, -1.3, "#d5c1df");
  image("villages", ...crop, x - w / 2, y - h, w, h);
  if (leafy) {
    if (r === 2) gearWheel(x + w * 0.356, y - h * 0.5, h * 0.097, t * 1.12, 11, "#af1128", "#ff6140", "#4d142e");
    else
      for (const d of [-1, 1]) {
        const u = x + w * 0.29 * d;
        const yy = y - h * (r === 1 ? 0.6 : 0.42) + 6 * d;
        const v = 9 + 5 * sin(t * 2 + d);
        if (r === 1) glow(u, yy, v, "#ffcb6e", 0.62 + echo * 0.27);
        else towerBell(r === 3 ? 3 : 0, u, yy, h * 0.099, t, 0.35 + echo * 0.55, h * 0.062);
      }
  } else if (r === 3) {
    towerBell(0, x, y - h * 0.49, h * 0.25, t, 0.19 + echo * 0.56);
  } else {
    const wGlow = h * (0.15 + 0.046 * cos(t * 3.17));
    if (r === 2) gearWheel(x - w * 0.213, y - h * 0.48, 0.071 * h, t, 11, "#f49e22", "#ffdc52", "#77301d");
    const Y = [0.65, 0.49, 0.215][r];
    glow(x, y - Y * h, wGlow, "#ffdd67", 0.47 + 0.27 * sin(t * 2.3) + echo * 0.24);
    if (r === 1) glow(x, y - h * 0.77, wGlow * 1.6, "#ffb981", 0.38 + 0.19 * sin(t * 3.3));
  }
}
// The spectators live behind the route. They track Belle with their eyes,
// jump as she approaches, and wave back when a bell rings.
function neighbor(g, x, y, id, r) {
  const t = g.skyTime;
  const nearby = clamp((188 - abs(x - g.p.x)) / 130, 0, 1);
  const cheer = max(nearby, clamp(1 - (t - g.toll) * 0.51, 0, 1), clamp(6 - (t - g.wildTime), 0, 1));
  const a = t * (4 + noise(id) * 0.42) + id * 1.73;
  const hop = max(0, sin(a)) ** 2;
  const dir = g.p.x > x ? 1 : -1;
  const c = ["#ffb338", "#62f3ce", "#ef9061", "#d396ff"][(r + id) % 4];
  const s = ["#a04846", "#186982", "#923047", "#704baf"][(r + id) % 4];
  const dark = "#35205b";
  ctx.save();
  ctx.translate(x, y - 4 - hop * (2 + cheer * 15));
  const k = 0.72 + 0.23 * noise(id * 2);
  ctx.scale(dir * k, k);
  ctx.rotate(0.125 * cos(a) * (0.25 + cheer));
  for (let d of [-1, 1]) {
    const h = hop * cheer * (d === 1 ? 3 : -4);
    bar(d * 3, -5, d * 5, h, dark, 2);
    oval(d * 6, h, 3, 2, dark);
    rect(d * 6 - 1, h - 1, 3, 1, c);
    const lift = d === 1 ? -11 + sin(a * 2) * 5 : 3 + cos(a) * 3;
    const hand = -10 + mix(4, lift, cheer);
    bar(d * 6, -9, d * 12, hand, dark, 2.3);
    disc(d * 12, hand, 3, dark);
    disc(d * 12, hand, 2, "#fff4dc");
  }
  rim(0, -22, 3, dark, 2);
  rim(0, -22, 3, c, 1);
  disc(0, -14, 8.5, dark);
  disc(0, -14, 7, c);
  polygon(dark, -8, -14, 8, -14, 11, -6, 10, -3, -10, -3, -11, -6);
  polygon(c, -7, -14, 7, -14, 9, -6, -9, -6);
  rect(-9, -6, 18, 2, s);
  rect(-8, -7, 16, 1, "#ffe589");
  rect(-4, -18, 2, 2, white);
  const blink = mod(t + id * 0.6, 3) < 0.1 || hop * cheer > 0.84;
  for (let d of [-1, 1]) {
    rect(d * 3 + 1, -14, 2, blink ? 1 : 4, dark);
    rect(d * 5 + 1, -10, 2, 1, "#ef5c7e");
  }
  if (cheer > 0.56) disc(2, -9, 1.4, dark);
  else rect(1, -9, 2, 1, dark);
  ctx.restore();
}
function roadside(g, prop) {
  const { id, x, y, region: r } = prop,
    t = g.skyTime;
  if (id % 3 === 0) {
    const h = 134 + round(noise(x) * 48);
    if (id % 2 === 0) village(r, false, x - 75, y + 5, h, t + x, 0);
    else scenery(r, false, x - 66, y + 5, h);
  }
  const size = 28 + round(noise(x) * 19);
  if (id % 4 === 3) village(r, true, x, y + 5, size, t, 0);
  else scenery(r, true, x, y + 5, size);
  if (id % 3 === 1 || id === 0 || g.race) {
    const nearStart = x < 90;
    const nx = nearStart ? x + 13 : x - 22;
    neighbor(g, nx, y, id, r);
    if (!nearStart && id % 2 === 1) neighbor(g, nx - 24, y, id + 3, r);
  } else if (r !== 2) {
    const close = clamp((157 - abs(x - g.p.x)) / 141, 0, 1);
    const yy = y - size - 17 - close * 57 + 8 * sin(t * 4 + id);
    moth(x + 22 * sin(2 * t + id) + 26 * close, yy, 0.67, t + id, r === 0 ? "#de4ea0" : "#5dbafe", "#fff999");
  }
}

function honeybee(x, y, k, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.27 * sin(7 * t));
  ctx.scale(k, k);
  const flap = sin(24 * t);
  for (const d of [-1, 1]) {
    ctx.save();
    ctx.translate(d, -3);
    ctx.rotate(d * (0.56 + flap * 0.43));
    oval(0, -3, 3, 5, "#eeffff");
    rim(0, -3, 3, "#70bdea", 0.84, 1.7);
    ctx.restore();
  }
  oval(0, 0, 8, 5, "#50284d");
  oval(0, 0, 7, 4, "#ffcc28");
  rect(-4, -4, 2, 9, "#452446");
  rect(0, -4, 2, 9, "#452446");
  rect(4, -2, 2, 3, "#451231");
  rect(-8, 0, 2, 1, "#261757");
  ctx.restore();
}
function sheep(x, y, k, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  const trot = sin(t * 12);
  for (let d of [-1, 1]) {
    bar(6 * d, -5, 10 * d + trot * 3, 2 + trot * d * 2, "#563158", 3.5);
    bar(6 * d, -5, 7 * d - trot * 3, 2 - trot * d * 2, "#352449", 3);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9;
    disc(8 * cos(a), -10 + 6 * sin(a), 5.36, "#76627f");
    disc(8 * cos(a), -10.4 + 6 * sin(a), 4.81, "#fff4d9");
  }
  oval(0, -10, 10, 7, "#fff4d9");
  oval(11, -11, 5, 6, "#503056");
  disc(8, -14, 3, "#362448");
  disc(13, -12, 1.1, white);
  disc(10, -18, 3, "#fffde3");
  towerBell(0, 8, -6, 6, t, 0.58);
  ctx.restore();
}
function rainbow(t) {
  ctx.save();
  ctx.globalAlpha *= 0.44;
  ctx.translate(319, 435 + 9 * sin(3 * t));
  ["#ff4f80", "#ff8a4a", "#ffef5c", "#5ff881", "#3fdfff", "#607fff", "#d485ff"].forEach((c, i) => {
    rim(0, 0, 382 - 7 * i, c, 7.4);
  });
  ctx.restore();
}
function dolphin(x, y, k, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate(angle);
  const c = "#145595";
  polygon(c, -19, 9, -30, 1, -24, 11, -23, 18, -16, 9);
  polygon(c, -11, -4, -12, -13, -3, -9, 1, -4);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(-21, 11);
  ctx.bezierCurveTo(-12, -14, 12, -12, 14, -3);
  ctx.lineTo(22, -1);
  ctx.lineTo(11, 3);
  ctx.bezierCurveTo(-2, 2, -9, 0, -21, 11);
  ctx.fill();
  polygon("#9df6ff", -13, 5, -3, 0, 16, 0, 10, 3, 1, 4);
  polygon(c, 1, 2, -8, 11, -5, 2);
  disc(10, -3, 1, white);
  ctx.restore();
}
function wildFestival(scene, t, strength) {
  ctx.save();
  ctx.globalAlpha *= strength * 0.94;
  switch (scene) {
    case 0:
      rainbow(t);
      for (let i = 0; i < 14; i++) {
        const x = mod(67 * i + t * 132, 758) - 60;
        const y = 105 + 0.00127 * (x - 322) ** 2 + 17 * sin(i * 3.3 + t * 4) + 12 * cos(t * 4 + x);
        honeybee(x, y, 0.74 + noise(i) * 0.6, t + i);
      }
      break;
    case 1:
      for (let i = 0; i < 15; i++) {
        const x = mod(t * 163 - i * 52, 830) - 94;
        const y = 214 + 31 * sin(0.011 * x) + 11 * (i % 3) - 21 * abs(sin(6 * t + i));
        sheep(x, y, 0.79 + noise(i) * 0.48, t + i);
      }
      for (let i = 0; i < 14; i++) {
        const x = mod(t * 292 + i * 129, 807) - 96,
          y = 65 + noise(i) * 166;
        bar(x, y, x + 35 + 29 * sin(i * 9), y, "#ffffceac", 1.4);
      }
      break;
    case 2:
      for (let i = 0; i < 5; i++) {
        const x = 117 + i * 98;
        towerBell(0, x, 78 + sin(i * 0.82) * 25, 29 + sin(i * 0.82) * 11, t + i * 0.51, 0.97, 127);
        if (sin(t * 6 - i) > 0.58) glow(x, 113, 34, "#ffbf5c", 0.69);
      }
      fireworks(181, 99, t, 64, "#fff294");
      fireworks(421, 134, t + 1.71, 61, "#ffaddf");
      break;
    case 3:
      lanterns(t * 1.62, 62, 1);
      for (let i = 0; i < 13; i++) {
        const y = mod(351 - t * 46 - i * 72, 433) - 31;
        const x = mod(331 + i * 158 + 28 * sin(t * 1.1 + i), 602) + 18;
        glow(x, y, 29, "#ff94bf", 0.74);
        for (let j = -2; j <= 2; j++) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(j * 0.64 + 0.19 * sin(t * 2 + i));
          oval(0, -7, 3, 7, abs(j) === 2 ? "#ff78b7" : "#ffc4e3");
          bar(-1, -2, 0, -11, "#fffad3");
          ctx.restore();
        }
        disc(x, y - 2, 3, "#fff49e");
      }
      break;
    case 4:
      for (let i = 0; i < 11; i++) {
        const x = 18 + 60 * i + 8 * sin(t * 4 + i),
          f = mod(t * 1.35 + i * 0.153, 1);
        const y = 221 + 33 * sin(i * 1.92) - 108 * sin(PI * f);
        oval(x, y + 2, 16, 3, "#219f78");
        rect(x - 13, y + 1, 24, 1, "#8deda9");
        frog(x, y, 1.67, f);
        if (f > 0.32 && f < 0.75) noteIcon(x + 13, y - 28, 0.87);
      }
      break;
    case 5:
      for (let i = 0; i < 29; i++) {
        const a = t * 1.95 + i * 0.65;
        const x = 320 + sin(a) * (146 + 4.38 * i),
          y = 143 + 71 * sin(2 * a) + 28 * sin(t * 4 + i);
        glow(x, y, 19, "#ff8dcf", 0.62);
        moth(x, y, 0.74 + noise(i), t + i, "#824bd1", i % 3 ? "#ffb8d6" : "#9efffb");
      }
      break;
    case 6:
      cableway(t * 3.33 + 3, 97, 76, -1, true);
      for (let j = 0; j < 3; j++) {
        const x = mod(436 - j * 122 + t * 132, 1060) - 165;
        towerBell(2, x, 157 + j * 17, 37, t, 0.64, 250);
      }
      break;
    case 7:
      for (let i = 0; i < 3; i++) {
        const x = 181 + i * 143,
          y = 194 + 21 * cos(t * 2 + i);
        glow(x, y, 116, "#5effff", 0.26 + 0.16 * sin(t * 3 + i));
        if (save.shake) lightning(x, y, i + 37 * floor(t * 1.14), 0.64 + 0.27 * sin(5 * t + i));
        sparks(t + i, x, y, 86, 49, 21, true);
      }
      break;
    case 8:
      for (let i = 0; i < 7; i++) sparks(t + i * 0.22, 87 + i * 79, 260, 138, 181 + sin(t * 1.9 + i) * 33, 37, true);
      break;
    case 9:
      for (let i = 0; i < 16; i++) {
        const f = mod(t * (0.46 + 0.41 * noise(i)) + i * 0.142, 1);
        comet(noise(i + 54) * 680 + 231 - 571 * f, 237 * f - 17, 74 + 54 * noise(i), i % 2 ? "#ffbbff" : "#a8faff");
      }
      break;
    case 10:
      fleet(t, 0, true);
      break;
    case 11:
      petals(t * 1.29, 138);
      for (let i = 0; i < 7; i++) {
        const f = mod(i * 0.143 + t * 0.44, 1);
        ctx.save();
        ctx.globalAlpha *= 1 - f;
        rim(320, 120, 37 + 237 * f, i % 2 ? "#ff9dbc" : "#ffdc80", 3 - 2 * f);
        ctx.restore();
      }
      break;
    case 12:
      for (let i = 0; i < 7; i++) {
        const f = mod(t * 0.53 + noise(i), 1);
        const x = 137 + i * 55 + f * 159,
          y = 286 - 4 * f * (1 - f) * (89 + 37 * noise(i));
        if (f < 0.14 || f > 0.91) rim(x, 285, 26, "#bbffff", 2, 0.16);
        dolphin(x, y, 0.6 + noise(5 * i) * 0.71, (f - 0.5) * 2.54);
      }
      break;
    case 13:
      for (let i = 0; i < 7; i++)
        fireworks(
          91 + i * 75,
          89 + noise(i) * 92,
          t + i * 0.473,
          57 + i * 3,
          ["#7defff", "#ff7fce", "#ffe549"][i % 3],
          29,
        );
      break;
    case 14:
      train(-60, 697, 193, t * 2.5, 1.19, 1, true);
      bar(-5, 194, 648, 194, "#533050", 4);
      bar(-5, 191, 648, 191, "#ffd97d", 1);
      for (let i = 0; i < 7; i++) {
        const x = 34 + i * 98;
        bar(x, 194, x - 28, 301, "#54203a", 5);
        bar(x, 194, x + 29, 301, "#54203a", 5);
        disc(x, 194, 7, "#411f3e");
        disc(x, 194, 4, "#7fffbd");
        glow(x, 194, 24, "#2cffa1", 0.72);
      }
      break;
    case 15:
      for (let i = 0; i < 27; i++) {
        const x = mod(i * 253 + 33 * sin(t * 1.4 + i), 659) - 8;
        const y = mod(i * 187.8 + t * (48 + noise(i) * 73), 420) - 38;
        const r = 7 + noise(i + 45) * 11;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 1.6 + i);
        const c = ["#84ffff", "#f8c9ff", "#fffcff"][i % 3];
        glow(0, 0, r * 2, c, 0.53);
        for (let j = 0; j < 6; j++) {
          ctx.rotate(PI / 3);
          bar(0, 0, r, 0, c, 1.7);
          for (let d of [-1, 1]) bar(r * 0.52, 0, r * 0.79, d * r * 0.28, c);
        }
        ctx.restore();
      }
      break;
  }
  ctx.restore();
}
