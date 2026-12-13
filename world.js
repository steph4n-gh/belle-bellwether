"use strict";
const terrainRows = [
  [1, 171, 30],
  [178, 171, 26],
  [377, 153, 2],
  [561, 151, 3],
];
const enemyFrames = {
  walk: [45, 34, 350, 437, 29, 36],
  bat: [470, 80, 545, 343, 43, 27],
  horn: [1032, 78, 487, 391, 43, 34],
  hop: [48, 528, 326, 474, 29, 42],
  wisp: [495, 532, 420, 431, 36, 37],
  ram: [992, 594, 533, 388, 49, 36],
  ringer: [1456, 56, 696, 628, 62, 56],
};
const soloFrames = [
  [19, 21, 597, 586, 64, 62],
  [622, 21, 607, 587, 63, 62],
  [47, 632, 509, 610, 56, 66],
  [604, 641, 623, 602, 69, 66],
];
const bosses = [
  [8, 53, 591, 479, 117, 95],
  [607, 7, 646, 547, 142, 120],
  [0, 586, 576, 647, 110, 123],
  [586, 559, 668, 690, 132, 136],
];
function scenery(region, small, x, y, h) {
  const crop = [
    [1, 0, 438, 428],
    [447, 0, 419, 427],
    [905, 0, 413, 426],
    [1390, 0, 369, 431],
    [2, 530, 436, 315],
    [439, 460, 448, 397],
    [887, 458, 448, 418],
    [1344, 462, 419, 408],
  ][region + (small ? 4 : 0)];
  const w = round((crop[2] * h) / crop[3]);
  image("scenery", ...crop, round(x - w / 2), round(y - h), w, h);
}
function railFront(a, t) {
  const u = a.start == null ? 1 : min(1, (t - a.start) / 0.83);
  return a.x + a.w * (1 - (1 - u) ** 2);
}
function drawStaff(a, g) {
  const end = a.x + a.w;
  ctx.save();
  if (a.royal && a.start != null && g.t - a.start < 0.83) {
    const u = (g.t - a.start) / 0.83;
    const x = railFront(a, g.t);
    const y = railY(a, x);
    glow(x, y, 77, yellow, 0.85);
    for (let j = 0; j < 15; j++) {
      const angle = j * 2.4 + 16 * u;
      const r = 6 + j * 2.4;
      star(x + cos(angle) * r, y + sin(angle) * r, 2 + (j % 5), j % 2 ? yellow : white);
    }
    ctx.beginPath();
    ctx.rect(a.x - 21, -150, x - a.x + 40, 594);
    ctx.clip();
  }
  const stroke = (dy, color, width) => {
    ctx.beginPath();
    ctx.moveTo(a.x, round(a.y + dy));
    for (let x = a.x + 4; x < end; x += 4) ctx.lineTo(x, round(railY(a, x) + dy));
    ctx.lineTo(end, round(railY(a, end) + dy));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  stroke(9, ink, 22);
  stroke(9, a.royal ? "#aa3224" : "#2b2282", 18);
  (a.royal
    ? [white, "#fff889", yellow, "#ff9f12", "#ff6651"]
    : [white, "#6effff", "#5d9dfc", "#bc78ff", "#fa85eb"]
  ).forEach((c, i) => stroke(4 * i + 1, c, i === 0 ? 3 : 2));
  for (let x = a.x + 25; x < end - 10; x += 70) {
    const h = railY(a, x);
    line(x - 3, h + 4, x + 2, h + 9, white, 2);
    line(x + 2, h + 9, x - 3, h + 14, white, 2);
  }
  for (let i = 0; i < a.w; i += 132) {
    const x = a.x + mod(i + g.t * 205, a.w),
      y = railY(a, x);
    glow(x, y, 16, a.royal ? yellow : mint, 0.61);
    star(x, y, 3);
  }
  for (const x of [a.x, end]) {
    const y = railY(a, x);
    box(x - 5, y - 1, 10, 22, ink, 3);
    box(x - 3, y + 1, 6, 18, "#e17622");
    rect(x - 2, y + 2, 3, 16, "#fff277");
    if (a.royal) instrumentIcon(55, x, y + 12, 32);
    else bellIcon(x, y + 12, 1.16);
  }
  ctx.restore();
}
// Replays use the same movement rules and inputs as a live run. Each pair is
// x and four times y, with the two low bits marking ground contact and dash.
function rivalPose(g) {
  const run = rivalRuns[g.region],
    path = run.points;
  const t = min(g.elapsed * 20, path.length / 2 - 1),
    i = floor(t) * 2;
  const j = min(i + 2, path.length - 2);
  const u = t - floor(t);
  const x = mix(path[i], path[j], u);
  const y = mix(path[i + 1] >> 2, path[j + 1] >> 2, u);
  return {
    x,
    y,
    rival: g.race.rival,
    face: 1,
    aimFace: 1,
    ground: path[i + 1] & 1,
    dash: path[i + 1] & 2,
    stride: x * 0.058,
    vx: g.countdown ? 0 : (path[j] - path[i]) * 20,
    vy: ((path[j + 1] >> 2) - (path[i + 1] >> 2)) * 20,
  };
}
function drawRival(g) {
  const p = rivalPose(g);
  if (p.x < g.cam - 60 || p.x > g.cam + W + 60) return;
  // Keep the rival visible on a raised lane while the runners are neck and neck.
  const beside = clamp(1 - abs(g.p.x - p.x) / 82, 0, 1);
  const overlap = hypot(g.p.x - p.x, g.p.y - p.y + beside * 52) < 41;
  const rival = belles[p.rival];
  ctx.save();
  ctx.translate(0, -3 - 52 * beside);
  ctx.globalAlpha = overlap ? 0.23 : 0.66;
  if (beside && p.ground) rim(p.x, p.y, 20, rival.color, 1.5, 0.18);
  glow(p.x, p.y - 17, 34, rival.color, 0.63);
  drawBelle(p, g.t);
  if (!overlap) {
    ctx.globalAlpha = 1;
    label(rival.name, p.x, p.y - 63, 1.25, rival.color, "center", 1.5);
    for (let d of [-1, 1]) line(p.x - 1, p.y - 48, p.x + d * 4 - 1, p.y - 52, rival.color, 2);
  }
  ctx.restore();
}
function raceHud(g) {
  const rival = rivalPose(g),
    b = belles[g.race.rival],
    run = rivalRuns[g.region];
  box(197, 7, 240, 39, ink, 4);
  box(199, 9, 236, 35, "#19154a", 3);
  for (const [p, n, c] of [
    [g.p, 0, mint],
    [rival, 1, b.color],
  ]) {
    const y = 13 + n * 15;
    label(n ? b.name : "YOU", 206, y, 1.25, c, "left");
    meter(255, y, 166, min(1, (p.x - 80) / (g.end - 103)), c);
    belleBody(n ? g.race.rival : save.belle, 257 + 161 * clamp((p.x - 80) / (g.end - 103), 0, 1), y + 4, 12, 14);
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 6; j++) rect(421 + 3 * i, 12 + 4 * j, 3, 4, (i + j) % 2 ? ink : white);
  label(clock(g.elapsed), 594, 14, 2, yellow, "right", 1.5);
  label(clock(run.time), 594, 36, 1.5, b.color, "right", 1.5);
  if (g.countdown > 0) {
    label(g.race.name, 320, 76, 2.5, white, "center", 2, 1.5);
    label("BEAT " + b.name + " TO THE BELL", 320, 102, 1.5, b.color, "center", 1.5);
    const beat = Math.ceil(g.countdown / 0.7);
    const reveal = mod(g.countdown, 0.7) / 0.7;
    glow(320, 167, 62 + 8 * reveal, "#141444", 0.97);
    label(beat, 320, 132 + 6 * (1 - reveal), 8 + reveal, yellow, "center", 3, 2);
  }
}

// Each of the four local instruments gets a seat on its own world's float.
// On the road, the ropes sway with the vehicle. At the Lookout they answer in turn.
function bellFloat(r, x, y, h, t, opacity, bells, beat = -10) {
  const [sx, sy, sw, sh] = [
    [98, 0, 450, 617],
    [705, 0, 468, 620],
    [9, 661, 613, 555],
    [712, 621, 452, 627],
  ][r];

  ctx.save();
  ctx.translate(round(x), round(y));
  ctx.globalAlpha *= opacity;
  ctx.rotate((r === 3 ? 0.015 : 0.057) * cos(t * 1.33));
  if (r === 0) glow(0, h * 0.12, h * 0.32, "#ffc23c", 0.56 + 0.29 * sin(13 * t));
  if (r === 2) smoke(h * 0.38, h * 0.1, t, 15, 2.33);
  if (r === 1) {
    glow(0, 0, h * 0.79, "#62efff", 0.46);
    for (let j = 0; j < 7; j++) {
      const u = mod(t * 0.41 + j / 7, 1);
      rim(sin(t * 2 + j) * 8 + u * 26, h * (0.38 - u * 0.93), u * 3, "#ccffff", 0.67);
    }
  }
  image("parade", sx, sy, sw, sh, (-h * sw) / sh / 2, -h / 2, (h * sw) / sh, h);

  if (bells.length) {
    ctx.scale(h / 100, h / 100);
    ctx.translate(0, 46);
    const reach = (bells.length - 1) * 19 + 11;
    for (const d of [-1, 1]) {
      bar(d * 5, 0, d * reach, 19, "#4b2859", 3.6);
      bar(d * 5, 0, d * reach, 19, "#ffef92", 1.4);
      polygon(
        "#5b285a",
        d * reach,
        15,
        d * (reach + 19),
        21,
        d * (reach + 11),
        22,
        d * (reach + 12),
        29,
        d * reach,
        23,
      );
      polygon(
        "#fa4468",
        d * reach,
        17,
        d * (reach + 14),
        21,
        d * (reach + 8),
        21,
        d * (reach + 9),
        26,
        d * reach,
        21,
      );
    }
    box(-reach - 2, 15, reach * 2 + 4, 8, "#48224a", 3);
    rect(-reach, 17, reach * 2, 3, "#ffad3e");
    rect(-reach, 17, reach * 2, 1, "#fffc9f");
    bells.forEach((id, i) => {
      const age = beat - i;
      const hit = age >= 0 ? max(0, 1 - age * 0.73) : 0;
      const bx = (i - (bells.length - 1) * 0.5) * 38;
      ctx.save();
      ctx.translate(bx, 18);
      ctx.rotate(0.17 * sin(t * 3.1 - i * 0.44) + 0.49 * hit * sin(10 * age));
      disc(0, 0, 4, ink);
      disc(0, 0, 2.4, yellow);
      bar(0, 2, 0, 9, ink, 3);
      bar(0, 2, 0, 9, yellow);
      if (hit) {
        glow(0, 23, 41, bellColors[i], hit);
        rim(0, 23, 19 + (1 - hit) * 13, "#fff99b", 2);
        noteIcon(12, 8 - 32 * (1 - hit), hit);
      }
      instrumentIcon(id, 0, 24, 33 + 7 * hit);
      ctx.restore();
    });
    if (bells.length === 4) {
      for (let i = 0; i < 7; i++) {
        const u = mod(t * 0.81 + i / 7, 1);
        star(82 * cos(i * 3.52 + u), 38 - 109 * u, round(3.4 * sin(u * PI)), i % 2 ? yellow : white);
      }
    }
  }
  ctx.restore();
}
function backdrop(g) {
  if (g.vault) return vaultSky(g.index, g);
  const r = g.region,
    t = g.skyTime,
    progress = g.practice ? 0.5 : g.cam / (g.width - W);
  const w = g.index % 3 === 0 ? 740 : 838;
  const pan = g.index === 11 ? 0.5 : g.index === 0 ? 0.32 + 0.68 * progress : progress;
  if (g.race)
    landscape(12 + r, -round(162 * progress), min(0, round((r < 2 ? -72 : -33) - g.camY * 0.18)), 803, 448, g);
  else if (g.festival) {
    const x = -round((w - W) * pan),
      y = min(0, round(-30 - g.camY * 0.215));
    // The next sky comes into view across the checkpoint bridge.
    const mid = g.cam + W / 2;
    const next = g.checkpoints.find((cp) => cp.x + 148 > mid);
    landscape(next ? (next.id - 1) * 3 : 9, x, y, w, 418, g);
    if (next && mid > next.x - 148) {
      ctx.globalAlpha = (mid - next.x + 148) / 296;
      landscape(next.id * 3, x, y, w, 418, g);
      ctx.globalAlpha = 1;
    }
  } else landscape(g.index, -round((w - W) * pan), min(0, round(-30 - g.camY * 0.215)), w, 418, g);
  const home = g.returning[r];
  const flying = !g.race && !g.bossStage;
  const visible = g.bossStage ? clamp((g.arena - g.cam - 310) / 500, 0, 1) : 1;
  if (flying || (home.length && visible)) {
    for (let i = 0; i < (flying ? 2 : 1); i++) {
      const x =
        mod(
          (home.length && !i ? 288 : 253 + g.index * 195) +
            i * 581 -
            g.cam * (0.175 - i * 0.071) -
            t * ([10, 18, 28, 4][r] - i * 3),
          989,
        ) - 78;
      if (x < -70 || x > W + 70) continue;
      const y = (home.length && !i ? 86 : 119) + 17 * sin(0.59 * t + i * 2 + r) + 14 * i - g.camY * 0.28;
      const h = [69, 74, 67, 93][r] * (i ? 0.56 : 1);
      bellFloat(r, x, y, h, t + i, i ? 0.45 : 0.72 * visible, i ? [] : home);
    }
  }
  // The foreground passes quickly, while the distant skyline pans just once.
  ctx.save();
  ctx.globalAlpha = g.bossStage ? min(visible, 0.86) : 0.89;
  if (visible && !g.race)
    for (let i = floor((g.cam * 0.44) / 295) - 1; i <= floor((g.cam * 0.44) / 295) + 3; i++) {
      const x = i * 295 - g.cam * 0.44 + noise(i + 82) * 75;
      const y = 358 - g.camY * 0.43,
        h = 103 + noise(i + 4) * 68;
      if (mod(i, 3) === 0) scenery(r, false, x, y, h);
      else village(r, mod(i, 3) === 1, x, y, h, t + i, max(0, 1 - (t - g.toll) * 0.5));
    }
  ctx.restore();
  rect(0, 0, W, H, g.bossStage ? "#150e3a42" : ["#93d5ff1c", "#18093718", "#69052c16", "#1c005018"][r]);
  if (g.index === 7 && !g.race) {
    for (let i = 0; i < 120; i++) {
      const x = mod(noise(i + 19) * W - g.cam * 0.45 - t * 96, W),
        y = mod(noise(i) * H + t * 451, H);
      line(x, y, x - 2, y + 9, "#b0f6ff54");
    }
  }
  for (let i = 0; i < 42; i++) {
    const x = mod(noise(i) * W - g.cam * 0.62 - t * (8 + noise(i + 1) * 13), W);
    const y = mod(noise(i * 2) * H - g.camY * 0.5 + t * (r === 0 ? 8 : -6) + sin(t + i) * 6, H);
    const k = sin(t * 2 + i * 8);
    if (k < 0) continue;
    if (r === 0) {
      rect(x, y, 3, 1, "#fffab4");
      rect(x + 1, y - 1, 2, 1, white);
    } else {
      if (k > 0.92) star(x, y, 2, white);
      else rect(x, y, k > 0.6 ? 2 : 1, 2, regions[r].color);
    }
  }
}
function drawPiano(a, g) {
  // Shear the keyboard as one piece, so the tops meet both landing edges.
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.transform(1, a.dy / a.w, 0, 1, 0, 0);
  const count = round(a.w / 13),
    w = a.w / count;
  const beat = floor((g.t - a.start) / a.beat);
  box(-3, -2, a.w + 6, 23, ink, 2);
  for (let j = 0; j < count; j++) {
    const x = round(j * w),
      rw = round((j + 1) * w) - x;
    const active = beat === floor((4 * j) / count) || (g.p.ground === a && abs(g.p.x - a.x - x - w / 2) < w);
    const color = bellColors[a.keys[floor((j * 4) / count)].pitch];
    rect(x, 0, rw - 1, 17, active ? color : "#c6b7ee");
    rect(x, 0, rw - 1, 13, active ? color : white);
    rect(x, 17, rw - 1, 2, color);
    if (j && ![0, 3].includes(j % 7)) {
      box(x - 4, 0, 7, 10, ink, 1);
      rect(x - 3, 1, 4, 6, "#535099");
    }
    if (active) star(x + w / 2, 13, 3);
  }
  ctx.restore();
}
function drawBridgeBells(a, g) {
  const elapsed = a.open ? g.t - a.start : -1;
  if (elapsed > 4 * a.beat + 0.64) return;
  a.keys.forEach((k, i) => {
    const age = a.open ? elapsed - i * a.beat : -1;
    if (age > 0.68) return;
    const x = round(k.x),
      y = round(k.y + sin(g.t * 5 + i * 0.9) * 2);
    const color = bellColors[k.pitch];
    ctx.save();
    ctx.globalAlpha = clamp(1 - age / 0.68, 0, 1);
    if (i < 3 && !k.rang) {
      for (let j = 1; j < 6; j++) {
        const f = j / 6;
        const u = mix(x, a.keys[i + 1].x, f),
          v = mix(y, a.keys[i + 1].y, f);
        rect(u - 1, v - 1, 3, 3, ink);
        rect(u, v, 2, 2, white);
      }
    }
    ctx.translate(x, y - max(0, age) * 56);
    ctx.rotate(age >= 0 ? sin(age * 24) * 0.65 : sin(g.t * 3 + i) * 0.105);
    glow(0, 0, 21, color, 0.71);
    handbells[k.pitch](0, 0, 1.42 + max(0, 0.45 - abs(age) * 2));
    if (!a.open && sin(g.t * 5 + i) > 0.68) star(-6, -5, 3);
    ctx.restore();
  });
}
function drawPlatform(a, g) {
  if (a.kind === "machine") return drawDeck(a, g);
  if (a.kind === "piano") return drawPiano(a, g);
  if (a.kind === "staff") return drawStaff(a, g);
  const r = a.region,
    [sy, sh, top] = terrainRows[r],
    x = round(a.x),
    y = round(a.y),
    w = round(a.w);
  if (a.kind === "ground") {
    const tw = 930,
      th = round((sh * tw) / 2172),
      d = round((top * tw) / 2172);
    rect(x, y, w, 435 - y, ["#49202d", "#1c1246", "#15132f", "#22123f"][r]);
    for (let dx = 0; dx < w; dx += tw) {
      const len = min(w - dx, tw),
        sw = (2172 * len) / tw;
      if (x + dx + len < g.cam || x + dx > g.cam + W) continue;
      image("terrain", 0, sy, sw, sh, x + dx, y - d, len, th);
      let bottom = y + th - d - 1;
      while (bottom < g.camY + H) {
        ctx.save();
        ctx.translate(x + dx, bottom);
        ctx.scale(1, -1);
        image("terrain", 0, sy + sh * 0.43, sw, sh * 0.56, 0, -round(th * 0.56), len, round(th * 0.56));
        ctx.restore();
        bottom += round(th * 0.56);
      }
      rect(x + dx, y + th - d - 1, len, 115, gradient(y + th - d - 1, 88, "#190d3022", "#140c34d0"));
    }
    rect(x, y + 4, 2, 125, "#1b0f36cc");
    rect(x + w - 2, y + 4, 2, 125, "#1b0f36cc");
    return;
  }
  if (a.fall && a.fall < 1.75) {
    if (a.fall < 0.35) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      box(x, y, w, 12, white);
      ctx.restore();
    }
    return;
  }
  if (a.kind === "lift") {
    const ox = a.ox + w / 2,
      oy = a.oy + 11;
    for (let k = -1; k <= 1; k += 0.13) box(ox + a.dx * k - 2, oy + a.dy * k - 2, 4, 4, "#ffffffaa", 1);
  }
  ctx.save();
  if (a.fall) ctx.translate(round(sin(g.t * 82) * 2), 1);
  box(x, y, w, 22, ink, 3);
  const sx = round(noise(a.ox) * 1150);
  const topHeight = r < 2 ? 15 : 11;
  image("terrain", sx, sy, w * 2.8, top + (r < 2 ? 46 : 30), x, y - (r < 2 ? 7 : 1), w, topHeight + (r < 2 ? 7 : 1));
  rect(x + 3, y + topHeight, w - 6, 19 - topHeight, ["#804126", "#44227a", "#64364a", "#482774"][r]);
  rect(x + 4, y + 18, w - 8, 1, "#130c35");
  for (const i of [x + 3, x + w - 10]) {
    box(i, y + 10, 8, 9, ink, 1);
    box(i + 1, y + 11, 6, 7, "#c46736", 1);
    rect(i + 1, y + 11, 5, 3, "#ffcd52");
    rect(i + 2, y + 11, 2, 1, white);
    rect(i + 3, y + 14, 2, 2, ink);
  }
  if (a.kind === "lift") {
    const c = mint;
    for (const i of [-1, 1]) {
      const xx = x + w / 2 + i * 9,
        yy = y + 15;
      if (a.dx) {
        line(xx, yy - 3, xx + 4 * i, yy, c, 2);
        line(xx, yy + 3, xx + 4 * i, yy, c, 2);
      } else {
        line(xx - 3, yy, xx, yy + 3 * i, c, 2);
        line(xx + 3, yy, xx, yy + 3 * i, c, 2);
      }
    }
  } else if (a.kind === "fade") {
    for (let i = x + 16; i < x + w - 8; i += 17) {
      line(i, y, i + 4, y + 6, ink, 2);
      line(i + 4, y + 6, i, y + 11, ink, 2);
      line(i, y + 11, i + 5, y + 19, ink, 2);
    }
    rect(x + 4, y, w - 8, 2, a.fall ? "#ff432a" : "#ffb146");
  }
  ctx.restore();
}
function drawSign(s) {
  const { x, y } = s;
  const underRail = s.kind === "ride" && game.gate?.rail && abs(x - game.gate.x) < 110;
  const action = { move: "FIRE", jump: "JUMP X2", dash: "DASH", ride: "RIDE" }[s.kind];
  const keys = binding(s.kind === "move" ? "shoot" : s.kind === "jump" ? "jump" : "dash");
  const str =
    s.kind === "rail"
      ? "RIDE THE RAIL"
      : s.kind === "move"
        ? save.auto
          ? "AUTO FIRE"
          : touchMode
            ? "HOLD FIRE"
            : "HOLD " + keys + " TO FIRE"
        : touchMode && s.kind !== "ride"
          ? action
          : keys + "  " + action;
  const w = round(textWidth(str, 1.5)) + 18;
  rect(x - 4, y - 52, 8, 53, ink);
  rect(x - 2, y - 52, 4, 52, "#95471d");
  rect(x - 2, y - 45, 1, 45, "#ffb44d");
  ctx.save();
  ctx.translate(0, underRail ? 6 : -13);
  box(x - w / 2, y - 57, w, 25, ink, 3);
  box(x - w / 2 + 2, y - 55, w - 4, 20, "#763626");
  box(x - w / 2 + 2, y - 55, w - 4, 15, "#ba5c22");
  rect(x - w / 2 + 4, y - 55, w - 8, 2, "#ffbc45");
  label(str, x, y - 50, 1.5, white, "center", 0.7, 0.5);
  ctx.restore();
}
function drawHazard(h, g) {
  if (h.frozen) return;
  const { x, y, w, dy } = h,
    t = g.t;
  if (h.type === "spike") {
    for (let i = x; i < x + w; i += 16) {
      for (let j = 0; j < 8; j++) {
        rect(i + 7 - j, y - 16 + j * 2, 2 + j * 2, 2, ink);
        if (j > 0) rect(i + 8 - j, y - 16 + j * 2, 2 * j, 2, "#fa3864");
        if (j > 1) rect(i + 8 - j, y - 16 + j * 2, j - 1, 2, "#fff2c6");
      }
    }
    rect(x, y - 3, w, 4, ink);
    rect(x + 2, y - 3, w - 4, 2, "#ad194d");
  } else if (h.type === "wind") {
    rect(x, y - dy, w, dy, gradient(y - dy, dy, "#54fffb00", "#63fffe75"));
    for (let i = 0; i < 9; i++) {
      const xx = x + mod(i * 19, w),
        yy = y - mod(i * 32 + t * 150, dy);
      rect(xx, yy, 1, 11, "#dbfffcce");
    }
    for (let i = 0; i < 3; i++) {
      const yy = y - mod(i * 54 + t * 78, dy),
        xx = x + w / 2;
      line(xx - 7, yy, xx, yy - 5, white, 2);
      line(xx, yy - 5, xx + 7, yy, white, 2);
    }
    box(x, y - 5, w, 9, ink, 2);
    rect(x + 2, y - 3, w - 4, 3, mint);
  } else if (h.type === "saw") {
    const yy = h.cy || y - 16;
    rect(x + 14, y - dy - 16, 4, dy + 16, "#260e38");
    rect(x + 15, y - dy - 16, 1, dy + 16, "#fadbab");
    ctx.save();
    ctx.translate(x + 16, yy);
    for (let i = 0; i < 10; i++) {
      const a = t * 6 + (i * TAU) / 10;
      ctx.save();
      ctx.rotate(a);
      rect(-3, -18, 8, 10, ink);
      rect(-2, -17, 5, 8, white);
      rect(1, -17, 2, 8, "#ff5598");
      ctx.restore();
    }
    oval(0, 0, 13, 13, ink);
    oval(0, 0, 11, 11, "#ca1947");
    oval(0, 0, 7, 7, ink);
    star(0, 0, 5, "#ffb370");
    ctx.restore();
  } else if (h.type === "jet" || h.type === "laser") {
    const c = h.type === "jet" ? "#ff482e" : "#fa2072";
    if (h.active) {
      const height = round(h.height);
      if (h.type === "jet") {
        glow(x + w / 2, y - height * 0.55, w * 1.4, "#ff4a1a", 0.55);
        for (let i = 0; i < w; i += 3) {
          const f = sin((i / w) * PI),
            pulse = sin(t * 33 + i * 0.48) * 0.12 + cos(i * 15 - t * 27) * 0.09;
          const rise = height * (0.52 + 0.43 * f + pulse);
          rect(x + i, y - rise, 3, rise, c);
          rect(x + i, y - rise * 0.87, 3, rise * 0.87, "#ff962a");
          rect(x + i, y - rise * 0.7, 3, rise * 0.7, "#ffed39");
          rect(x + i, y - rise * 0.58 * f, 3, rise * 0.58 * f, white);
          if (i % 9 === 0) rect(x + i, y - rise - 12 + sin(t * 17 + i) * 7, 2, 6, yellow);
        }
      } else {
        rect(x - 3, y - height, w + 6, height, "#ff205047");
        rect(x + 3, y - height, w - 6, height, c);
        rect(x + 6, y - height, w - 12, height, "#ff90ba");
        rect(x + 10, y - height, w - 20, height, white);
        for (let i = 0; i < 5; i++) rect(x, y - mod(t * 175 + i * 34, height || 1), w, 1, white);
        oval(x + w / 2, y - height, w / 2, 3, white);
      }
    } else if (h.warning) {
      rect(x, y - dy, w, dy, c + "66");
      label("!", x + w / 2, y - 36, 2.5, yellow, "center", 1);
    }
    box(x - 4, y - 8, w + 8, 11, ink, 2);
    rect(x, y - 6, w, 4, h.warning ? yellow : c);
    for (let i = 0; i < w; i += 8) rect(x + i, y - 7, 3, 6, "#b77544");
  }
}
function drawSkyBell(a, t) {
  if (a.taken) return;
  const x = a.x,
    y = a.y + 3 * sin(t * 5 + a.step);
  if (a.next && !a.next.taken) {
    for (let i = 0; i < 8; i++) {
      const f = (i + mod(t * 3, 1)) / 8;
      const xx = mix(x, a.next.x, f),
        yy = mix(y, a.next.y, f);
      rect(xx - 2, yy - 2, 4, 4, "#11317d");
      rect(xx - 1, yy - 1, 2, 2, mint);
    }
  }
  glow(x, y, 32, mint, 0.65);
  image("ringers", 12, 70, 678, 590, x - 23, y - 21, 46, 40);
  star(x, y + 1, 4 + round(sin(t * 8 + a.step) * 3));
}
function drawInstrument(a, t) {
  const { x, id, role, cd } = a,
    c = bellColors[role];
  const bounce = max(0, 1 - (t - (a.bounce ?? -1)) * 4.2);
  const swing = max(0, (cd - 1.44) / 0.96);
  const y = round(a.y + (role ? sin(t * 4 + id) * 2 : 0));
  glow(x, y, 39, c, cd ? 0.35 : 0.84);
  if (!a.rung) {
    for (let i = 0; i < 3; i++) {
      const phase = t * 2.5 + (i * TAU) / 3;
      star(x + cos(phase) * 29, y + sin(phase) * 20, 2 + round(sin(t * 9 + i)), c);
    }
  }
  if (!role) {
    rim(x, y + 20, 23, ink, 3, 0.18);
    rim(x, y + 20, 23, c, 1.5, 0.18);
  }
  ctx.save();
  if (cd && !swing) ctx.globalAlpha = 0.72;
  if (role) {
    ctx.translate(x, y - 19);
    ctx.rotate(sin(t * 3 + id) * 0.077 + sin(swing * 24) * swing * 0.57);
    instrumentIcon(id, 0, 19, role === 1 ? 52 : 46);
  } else {
    ctx.translate(x, y + 22);
    ctx.scale(1 + 0.25 * bounce, 1 - 0.57 * bounce + sin(swing * 21) * swing * 0.12);
    instrumentIcon(id, 0, -22, 45);
  }
  ctx.restore();
  if (!cd) star(x - 8, y - 9, 3 + round(2 * sin(t * 5)));
  const by = y - 40 + round(2 * sin(t * 6));
  if (!a.rung || role === 0 || (role === 2 && !a.boosted)) {
    const w = textWidth(bellVerbs[role], 1) + 12;
    box(x - w / 2, by - 3, w, 13, ink, 3);
    label(bellVerbs[role], x, by, 1, c);
    line(x - 2, by + 9, x, by + 11, ink, 3);
    line(x + 2, by + 9, x, by + 11, ink, 3);
    if (a.rung) {
      star(x + w / 2, by, 6, ink);
      star(x + w / 2, by, 4, yellow);
    }
  } else if (!cd) {
    star(x, by + 4, 6, ink);
    star(x, by + 4, 4, c);
  }
}
function quartetIcons(region, mask, x, y, size, spacing) {
  for (let i = 0; i < 4; i++) {
    const on = mask & (1 << i);
    const cx = x + (i - 1.5) * spacing;
    box(cx - size / 2 - 2, y - size / 2 - 2, size + 4, size + 4, ink, 3);
    if (on) {
      glow(cx, y, size, bellColors[i], 0.65);
      rect(cx - size / 2 + 2, y + size / 2 - 1, size - 4, 2, bellColors[i]);
    } else ctx.globalAlpha = 0.62;
    instrumentIcon(region * 4 + i, cx, y - 1, size - 1);
    ctx.globalAlpha = 1;
  }
}
function drawPet(a, g) {
  const { kind, x, y } = a;
  const c = bellColors[kind];
  const phase = g.t * 10 + kind;
  ctx.save();
  ctx.translate(round(x), round(y));
  ctx.rotate(sin(phase) * 0.09);
  glow(0, 0, 27, c, 0.49);
  for (let i = 0; i < 3; i++) star(-a.face * (17 + i * 6), 5 + i * 2 + 4 * sin(phase - i), 3 - i, c);
  petIcon(kind, 0, 0, 36 + round(1.6 * sin(phase * 1.3)), a.face);
  ctx.restore();
}
function drawItem(a, t) {
  if (a.taken) return;
  const x = round(a.x),
    y = round(a.y + 2.5 * sin(t * 4 + a.x * 0.023));
  switch (a.type) {
    case "note":
      if (a.royal) {
        const c = bellColors[a.pitch];
        glow(x, y, 23, c, 0.75);
        disc(x, y, 12, ink);
        rim(x, y, 10, c, 2);
        instrumentIcon(game.gate.id, x, y, 17);
        star(x + 8, y - 8, 2 + sin(t * 7 + x), white);
        break;
      }
      glow(x, y, 11, "#ffeb42", 0.38);
      noteIcon(x, y, 1.12);
      if (sin(a.x + t * 4) > 0.93) star(x - 3, y - 5, 3);
      break;
    case "bell":
      glow(x, y, 29, "#ffda2f", 0.85);
      for (let i = 0; i < 4; i++)
        star(x + cos(t * 2 + (i * PI) / 2) * 17, y + sin(t * 2 + (i * PI) / 2) * 18, 2, yellow);
      bellIcon(x, y, 1.66);
      star(x - 4, y - 4, 4);
      break;
    case "heart":
      heart(x, y, 1.45);
      break;
    case "chime":
      ctx.save();
      ctx.translate(x, y - 24);
      ctx.rotate(sin(t * (a.cd ? 17 : 3)) * (a.cd ? 0.22 : 0.085));
      if (a.cd) ctx.globalAlpha = 0.58;
      else glow(0, 21, 35, "#ffcd20", 0.7);
      image("ringers", 774, 31, 615, 670, -21, -7, 42, 46);
      if (!a.cd) star(-6, 16, 5);
      ctx.restore();
      break;
    case "spring": {
      const h = a.cd > 0 ? 6 : 13,
        yy = a.y;
      for (let i = 0; i < h; i += 4) {
        rect(x - 10, yy - i - 3, 20, 4, ink);
        rect(x - 8, yy - i - 3, 16, 2, "#adc8f8");
        rect(x - 6, yy - i - 3, 6, 1, white);
      }
      box(x - 18, yy - h - 6, 36, 9, ink, 2);
      box(x - 16, yy - h - 5, 32, 6, "#f53256", 1);
      rect(x - 13, yy - h - 5, 26, 2, "#ffeb88");
      for (let i of [-8, 0, 8]) {
        line(x + i - 3, yy - h - 1, x + i, yy - h - 4, white);
        line(x + i, yy - h - 4, x + i + 3, yy - h - 1, white);
      }
      break;
    }
    case "speed":
      box(x - 20, a.y - 3, 40, 11, ink, 2);
      rect(x - 18, a.y - 2, 36, 6, "#0a697d");
      for (let i of [-12, -2, 8]) label(">", x + i, a.y - 5, 1.5, mint, "center", 1);
      break;
    default:
      powerIcon(a.type, x, y);
  }
}
function powerIcon(type, x, y) {
  const c = { trio: "#ff64a0", echo: mint, bolt: "#ffac25" }[type];
  box(x - 13, y - 13, 26, 26, ink, 5);
  box(x - 11, y - 11, 22, 22, c, 4);
  box(x - 9, y - 9, 18, 18, "#33174d", 3);
  if (type === "trio") {
    for (let i of [-1, 0, 1]) {
      line(x - 5, y, x + 4, y + i * 5, c, 2);
      rect(x + 3, y + i * 5 - 1, 3, 3, white);
    }
  } else if (type === "echo") {
    rim(x, y, 6, c, 2);
    oval(x, y, 2, 2, white);
    rect(x + 5, y - 1, 4, 2, c);
  } else {
    line(x + 2, y - 7, x - 4, y + 1, yellow, 3);
    line(x - 3, y + 1, x + 4, y - 1, yellow, 3);
    line(x + 4, y - 1, x - 2, y + 6, yellow, 3);
  }
  star(x - 8, y - 8, 2);
}
function marker(x, y, active, t, cp) {
  const large = !cp;
  ctx.save();
  ctx.translate(x, y);
  if (large) ctx.scale(1.65, 1.65);
  for (const i of [-23, 23]) {
    box(i - 4, -65, 9, 66, ink);
    rect(i - 2, -64, 5, 63, "#874436");
    rect(i - 2, -61, 2, 58, "#da8233");
    box(i - 6, -10, 13, 10, ink, 1);
    rect(i - 5, -8, 11, 3, "#ffc63a");
  }
  box(-32, -68, 65, 10, ink);
  rect(-30, -66, 61, 5, "#ae5123");
  rect(-28, -66, 57, 2, "#ffd671");
  rect(-2, -63, 5, 13, ink);
  ctx.translate(0, -56);
  const toll = large ? (game.finish ? 1.5 - game.finish : 0) : active ? t - cp.rang : 0;
  const swing = sin(t * (active ? 7 : 2)) * (active ? 0.16 : 0.068);
  ctx.rotate(toll > 0 && toll < 1.5 ? sin(toll * 12) * 0.92 * (1 - toll / 1.5) : swing);
  if (!active && !large) ctx.globalAlpha = 0.7;
  if (active || large) glow(0, 19, 38, "#ffbe21", 0.8);
  instrumentIcon(large ? 20 + game.region : cp.bell, 0, 21, large ? 51 : 46);
  if (active || large) star(-6, 17, 5);
  ctx.restore();
}
function drawEnemy(e, t) {
  const boss = e.isBoss,
    g = game;
  if (e.hp <= 0) return;
  const solo = e.type === "solo";
  const [sx, sy, sw, sh, w, h] = boss ? bosses[g.region] : solo ? soloFrames[g.region] : enemyFrames[e.type];
  ctx.save();
  ctx.translate(
    round(e.x),
    round(e.y + (boss || ["wisp", "bat", "ringer", "solo"].includes(e.type) ? 0 : 14 - h / 2)),
  );
  if (boss) {
    if (e.guard) {
      const r = 69 + 2 * sin(t * 7);
      glow(0, 0, 94, "#4469ff", 0.93);
      rim(0, 0, r, ink, 5);
      rim(0, 0, r, mint, 2.5);
      for (let i = 0; i < 8; i++) star(r * cos(t + (i * PI) / 4), r * sin(t + (i * PI) / 4), 4, white);
    }
    if (e.state === "windup") {
      glow(0, 0, 84, "#ff2647", 0.86);
      const remaining = e.cd / (2 * e.beat);
      if (e.attack === "clock") {
        const hand = -PI / 2 - remaining * TAU;
        rim(0, 0, 80, ink, 5);
        rim(0, 0, 80, yellow, 2.5);
        for (let i = 0; i < 12; i++) {
          const a = (i * PI) / 6,
            x = cos(a) * 80,
            y = sin(a) * 80;
          star(x, y, i % 3 ? 7 : 11, ink);
          star(x, y, i % 3 ? 6 : 10, i % 3 ? white : yellow);
        }
        line(0, 0, cos(hand) * 89, sin(hand) * 89, ink, 6);
        line(0, 0, cos(hand) * 89, sin(hand) * 89, "#ff4c41", 3);
      } else if (e.attack === "petals") {
        for (let i = 0; i < 10; i++) {
          const a = (i * PI) / 5 + t + remaining * (i % 2 ? 1 : -1),
            r = 69 + 26 * remaining;
          star(cos(a) * r, sin(a) * r, 7, "#fa3a82");
          star(cos(a) * r, sin(a) * r, 4, white);
        }
      } else if (e.attack === "silence") {
        chordWall(e, (x, y) => discord(x - e.x, y - e.y, 1.1 + 0.38 * (1 - remaining)));
        const x = e.wallX - e.x,
          y = e.gap - e.y,
          d = e.wallX > g.arena + 320 ? -1 : 1;
        for (let j = 0; j < 3; j++) {
          const start = x + d * (8 + 12 * j - remaining * 14);
          for (let side of [-1, 1]) {
            line(start, y + side * 7, start + 6 * d, y, ink, 5);
            line(start, y + side * 7, start + 6 * d, y, mint, 2.5);
          }
        }
      }
      if (e.attack === "rush") rect(-W, -6, W * 2, 12, "#ff365296");
      if (e.attack === "slam") rect(-16, 0, 32, 280, "#ff365296");
      if (e.attack !== "clock") label("!", 0, -h / 2 - 19, 2.5, yellow, "center", 1.5);
    }
    if (e.phase) glow(0, 0, 91, "#ef1061", 0.53);
  } else {
    if (solo) {
      glow(0, 0, 41, regions[g.region].color, 0.41);
      if (e.mode === 1 && !g.region) {
        const slope = clamp((g.p.y - 21 - e.y) * 2.3, 55, 310) / 385;
        for (let x = 38; x < 158; x += 17) {
          const y = x * slope;
          star(x * e.face, y, 4, ink);
          star(x * e.face, y, 3, yellow);
        }
      }
      ctx.rotate(e.mode === 2 ? e.face * 0.35 : sin(e.t * 6) * 0.094);
      ctx.scale(1 + 0.038 * sin(e.t * 13), 1 - 0.038 * sin(e.t * 13));
    }
    const ready = e.mode === 1 || (["wisp", "horn", "ringer"].includes(e.type) && e.cd < 0.36);
    if (ready) {
      glow(0, 0, 35, "#ff324d", 0.95);
      label("!", 0, -h / 2 - 11, 1.5, yellow, "center", 1);
    }
    if (e.type === "walk") ctx.rotate(sin(e.t * 15) * 0.115);
    if (e.type === "wisp") glow(0, 0, 30, mint, 0.48);
    if (e.type === "ringer") {
      ctx.rotate(sin(e.t * 6) * 0.14);
      if (ready) rim(0, 0, 22 + e.cd * 35, "#ff585e", 2);
    }
  }
  ctx.scale(-e.face, 1);
  if (e.flash > 0.046 && save.shake) ctx.filter = boss ? "brightness(1.48)" : "brightness(2.1) saturate(0.6)";
  if (e.type === "bat") {
    const lift = sin(t * 24) * 0.26;
    for (const side of [-1, 1]) {
      const wing = side < 0 ? 155 : 174;
      ctx.save();
      ctx.translate(side < 0 ? -9 : 8, 0);
      ctx.rotate(lift * side);
      image("foes", side < 0 ? sx : sx + sw - wing, sy, wing, sh, side < 0 ? -13 : 0, -h / 2, 14, h);
      ctx.restore();
    }
    image("foes", sx + 155, sy, sw - 329, sh, -9, -h / 2, 18, h);
  } else
    image(
      boss ? "bosses" : solo ? "soloists" : e.type === "ringer" ? "ringers" : "foes",
      sx,
      sy,
      sw,
      sh,
      -w / 2,
      -h / 2,
      w,
      h,
    );
  if (e.frost > g.t) {
    const r = e.r + 3;
    glow(0, 0, r * 1.7, "#54dfff", 0.94);
    if (!boss && !solo) {
      box(-r, -r, r * 2, r * 2, "#57efff66", 5);
      line(-r + 3, r - 8, r - 9, -r + 3, "#e7feffd9", 2);
      line(-r + 10, r - 7, r - 5, -r + 8, "#e7feff8c", 1.5);
      rect(-r + 4, -r, 2 * r - 8, 2, white);
      rect(r - 2, -r + 4, 2, 2 * r - 8, mint);
      rect(-r, -r + 4, 2, 2 * r - 8, white);
    }
    star(-r * 0.68, -r * 0.81, 5);
    star(r * 0.81, r * 0.67, 3);
  }
  ctx.restore();
  if (solo && !e.leaving) {
    meter(e.x - 26, e.y - 53, 52, e.hp / e.full, "#ff4161");
  } else if (!boss && e.hp < e.full) {
    box(e.x - 10, e.y - e.r - 12, 20, 4, ink, 1);
    rect(e.x - 9, e.y - e.r - 11, (18 * e.hp) / e.full, 2, "#ff587a");
  }
}
// New projectiles use their own silhouettes so their effects are legible in a crowd.
const acorn = pixelSprite(
  [
    ".....kkk.....",
    "....kgkk.....",
    "..kkkgkkkk...",
    ".kgyyyyggkk..",
    "kylyyglyggk..",
    "kgggggggggk..",
    ".kwwoyyorbk..",
    ".klyyooorbk..",
    "..kyooorrk...",
    "...korrbk....",
    "....kbkk.....",
    ".....k.......",
  ],
  { ...gold, g: "#56b026" },
);
const pepper = pixelSprite(
  [
    "............kkk.",
    "........kkkkygk.",
    "......kkrroogkkk",
    "......krpwwpyggk",
    "kk...krpwwpprkk.",
    "krkkkppwppprrk..",
    ".krpppppprrbk...",
    "..krrrrrrbbk....",
    "...kkkkkkk......",
  ],
  { ...gold, r: "#e01333", p: "#ff5836", g: "#7ada11" },
);
function crescent(delay, t) {
  glow(0, 0, 24, delay ? "#a673ff" : "#ffff91", 0.76);
  for (let x = -11; x <= 11; x++) {
    const arc = sqrt(121 - x * x);
    const edge = round(arc);
    const width = round(arc * 0.7) + 1;
    rect(edge - width, x - 1, width + 2, 3, ink);
  }
  for (let x = -11; x <= 11; x++) {
    const arc = sqrt(121 - x * x);
    const edge = round(arc);
    const width = round(arc * 0.7) + 1;
    rect(edge - width + 1, x, width, 1, delay ? "#ed95ff" : "#ffe045");
    rect(edge - 1, x, 2, 1, white);
  }
  star(-4, 0, 4, white);
  star(-12, sin(t * 32) * 5, 3, "#feadff");
  star(-23, -5, 2, yellow);
}
function crystal(color) {
  for (let i = -7; i <= 7; i++) {
    const w = round(10 - abs(i) * 1.3);
    rect(-w - 1, i - 1, w * 2 + 3, 3, ink);
  }
  for (let i = -7; i <= 7; i++) {
    const w = round(10 - abs(i) * 1.3);
    rect(-w, i, w * 2 + 1, 1, color);
  }
  line(-6, 0, 0, -5, white, 1.2);
  line(0, -5, 4, 0, white);
  line(-7, 0, 5, 0, white);
  line(4, 0, 0, 5, white);
  star(0, -3, 3);
}
const signatureShots = {
  halo(b, t) {
    const r = b.r;
    glow(0, 0, r + 11, yellow);
    const tilt = 0.58 + 0.27 * sin(t * 16);
    rim(0, 0, r, ink, 6, tilt);
    rim(0, 0, r, yellow, 4, tilt);
    rim(0, -1, r, white, 1.5, tilt);
    star(cos(t * 18) * r, sin(t * 18) * r * tilt, 5);
    if (r > 10) star(0, 0, r * 0.54);
  },
  riff(b, t) {
    const r = b.fast ? 22 : 7;
    glow(0, 0, r + 11, "#fc218c");
    for (let i = -1; i <= 1; i++) {
      const x = -5 + sin(t * 34 + i) * 3;
      line(-r * 1.6, i * r, x, i * r * 0.84, ink, 4);
      line(-r * 1.6, i * r, x, i * r * 0.84, "#ff53ab", 2);
      line(x, i * r * 0.84, 6, 0, white, 2);
    }
    star(4, 0, 7, ink);
    star(4, 0, 6, yellow);
    star(4, 0, 4);
  },
  jam(b, t) {
    if (b.stuck) ctx.scale(1.3 + 0.17 * sin(t * 55), 1.3);
    glow(0, 0, 18, "#ff69ac");
    oval(0, 0, 10, 8, ink);
    oval(0, 0, 9, 7, "#ff87b0");
    oval(0, -2, 8, 5, "#ffdfdb");
    for (const x of [-3, 3]) oval(x, 0, 1, 1.5, ink);
    oval(1, -6, 3, 2, "#27b86c");
    oval(-4, -4, 2, 1, white);
  },
  drum(b, t) {
    if (b.fast) {
      for (let i = 1; i <= 3; i++) rim(-i * 12 + 12, 0, 17 - i, i === 1 ? white : yellow, 2, 0.88);
      star(-6, sin(t * 32) * 9, 6);
    }
    ctx.rotate(t * 15);
    oval(0, 1, 9, 8, ink);
    oval(0, 1, 8, 7, "#eb490f");
    for (const x of [-5, 0, 5]) line(x, 0, x - 1, 5, yellow, 2);
    rim(0, -2, 7, ink, 3, 0.68);
    oval(0, -2, 7, 4, white);
    oval(0, -2, 4, 2, "#ffb342");
  },
  baton(b, t) {
    line(-22, -3, 0, -3, "#66caff");
    line(-22, 3, 0, 3, "#66caff");
    ctx.rotate(sin(t * 32) * 0.31);
    noteIcon(0, 0, 1.16);
  },
  leaf(b, t) {
    const c = b.side > 0 ? "#ff6736" : "#ffbd26";
    ctx.rotate(t * 17 * b.side);
    line(-5, 0, 10, 0, ink, 2);
    for (let i = -2; i <= 2; i++) {
      const x = -cos(i * 0.85) * (10 - abs(i) * 2),
        y = sin(i * 0.85) * 7;
      line(x, y, 3, 0, ink, 5);
      line(x, y, 3, 0, c, 3);
    }
    line(-5, 0, 7, 0, yellow);
    star(-4, -1, 2);
  },
  storm(b, t) {
    glow(0, 0, 19, "#12cfff");
    for (const [c, w] of [
      [ink, 6],
      ["#39e9ff", 4],
      [white, 2],
    ]) {
      line(-19, sin(t * 42) * 5, -3, -4, c, w);
      line(-3, -4, -6, 3, c, w);
      line(-6, 3, 7, -2, c, w);
    }
    star(5, 0, 5, yellow);
  },
  clonk(b, t) {
    glow(0, 0, 20, yellow);
    ctx.rotate(t * 14);
    instrumentIcon(1, 0, 0, 24);
  },
  nova(b, t) {
    const r = b.stuck ? 17 : 7;
    glow(0, 0, r * 2.25, "#c733ff");
    ctx.rotate(t * 11);
    oval(0, 0, r, r, ink);
    rim(0, 0, r, "#b68dff", 2);
    rim(0, 0, r * 1.59, mint, 1.5, 0.41);
    for (let i = 0; i < 3; i++) {
      star(r * (b.stuck ? 1 + b.life * 4 : 1), 0, 4);
      ctx.rotate(TAU / 3);
    }
    star(0, 0, r * 0.57, "#fff4ca");
  },
  mirror(b, t) {
    glow(0, 0, 20, "#e576ff");
    oval(0, 0, 10, 10, ink);
    const colors = ["#9469fa", "#ff59d1", white, mint];
    for (let x = -2; x <= 2; x++)
      for (let y = -2; y <= 2; y++) {
        if (x * x + y * y <= 5) rect(x * 3.4 - 1, y * 3.4 - 1, 3, 3, colors[mod(floor(t * 16) + x + y, 4)]);
      }
    star(sin(t * 14) * 6, -5, 5);
  },
  bubble(b, t) {
    const r = round(b.r);
    for (let i = 1; i <= 2; i++) rim(-r - 7 * i, sin(t * 25 + i) * 6, 4 - i, i === 1 ? white : mint, 1.4);
    oval(0, 0, r, r, "#31bcf583");
    rim(0, 0, r, ink, 3);
    rim(0, 0, r, b.blocked ? yellow : white, 1.5);
    rim(0, 0, r - 2, "#78feff", 2);
    oval(0, r - 4, r * 0.59, 2, "#ff91ee");
    oval(-r * 0.34, -r * 0.52, r * 0.31, r * 0.16, white);
    star(r * 0.54, -r * 0.57, 4);
    if (b.blocked) {
      glow(0, 0, 22, yellow);
      star(0, 0, 9, yellow);
      star(0, 0, 5);
    }
  },
  bee(b, t) {
    glow(0, 0, 16, yellow, 0.56);
    line(-18, 2, -7, 0, yellow, 1.6);
    const y = 5 + sin(t * 56) * 3;
    oval(-4, -y, 5, 4, ink);
    oval(-4, -y, 4, 3, "#c6f5ff");
    oval(0, 0, 8, 6, ink);
    oval(0, 0, 7, 5, yellow);
    rect(-5, -4, 2, 9, ink);
    rect(-1, -5, 2, 11, ink);
    oval(4, 0, 1.5, 2, ink);
    rect(4, -1, 1, 1, white);
    rect(-4, -3, 6, 1, white);
  },
  moon(b, t) {
    crescent(false, t);
  },
  fall(b, t) {
    crescent(true, t);
  },
  seed() {
    glow(0, 0, 20, "#a5ff51");
    for (const y of [-3, 3]) line(-21, y, -4, 0, "#dfef57", 2);
    ctx.rotate(-1.12);
    acorn(0, 0, 1.4);
  },
  flower(b, t) {
    ctx.rotate(sin(t * 9) * 0.18);
    const size = clamp(min(b.life * 6, (0.89 - b.life) * 11), 0.05, 1.1);
    ctx.scale(size, size);
    glow(0, 0, 23, "#ffea6d", 0.79);
    rect(-1, 4, 3, 14, "#007746");
    oval(-4, 13, 5, 2, ink);
    oval(-4, 13, 4, 1, "#76fb4d");
    oval(4, 15, 5, 2, ink);
    oval(4, 15, 4, 1, "#9af458");
    for (let i = 0; i < 8; i++) {
      oval(0, 7, 4, 5, ink);
      oval(0, 7, 3, 4, "#ffaf1d");
      oval(0, 7, 2, 3, yellow);
      ctx.rotate(PI / 4);
    }
    oval(0, 0, 6, 6, ink);
    oval(0, 0, 5, 5, "#ae4a23");
    rect(-3, -2, 2, 3, white);
    rect(2, -2, 2, 3, white);
    rect(-1, 2, 3, 1, white);
  },
  sprout() {
    line(-23, 0, -4, 0, yellow, 2);
    oval(0, 0, 7, 4, ink);
    oval(0, 0, 6, 3, "#89ff4b");
    rect(-3, -2, 7, 1, white);
  },
  tide(b, t) {
    if (!b.fast) {
      glow(0, 0, 18, "#58faff");
      for (let i = 4; i >= 0; i--) oval(-i * 5, sin(t * 32 + i) * i, 7 - i, 6 - i, i === 0 ? "#079dff" : "#65faff");
      oval(1, -2, 3, 2, white);
      return;
    }
    const r = round(b.r);
    for (let i = 0; i < 7; i++) {
      const x = -i * 6,
        y = cos(t * 25 - i) * i;
      const h = r * (1 - i / 9);
      oval(x, y, 8, h, i === 0 ? "#084d9d" : "#039dffe0");
      oval(x, y, 6, h - 2, "#5af4efbb");
      oval(x, y - h + 4, 6, 5, white);
      star(x, y + h - 3, 3);
    }
    rim(0, 0, r * 0.37, white, 2, 1.7);
    star(7, -3, 6);
  },
  gear(b, t) {
    const r = b.fast ? 10 : 8;
    rect(-26, -2, 26, 4, b.fast ? mint : "#ffca66");
    ctx.rotate(t * (b.fast ? 23 : 11));
    for (let i = 0; i < 8; i++) {
      rect(-3, r - 4, 6, 7, ink);
      rect(-2, r - 3, 4, 5, "#ffa82f");
      rect(-2, r + 1, 4, 1, white);
      ctx.rotate(PI / 4);
    }
    oval(0, 0, r, r, ink);
    oval(0, 0, r - 1, r - 1, "#ffca5d");
    rim(0, 0, r - 3, white, 1.6);
    oval(0, 0, 4, 4, ink);
    oval(0, 0, 2, 2, b.fast ? mint : "#db763a");
    if (b.fast) star(-9, 1, 5, mint);
  },
  chili(b, t) {
    glow(0, 0, b.hot ? 25 : 14, "#ff8412");
    if (b.hot) {
      for (let i = 0; i < 4; i++) oval(-8 - i * 6, sin(t * 26 + i) * i, 9 - i, 6 - i, yellow);
      star(-8, 1, 6, white);
    } else rect(-21, 0, 18, 2, "#ff9936");
    ctx.rotate(2.77);
    pepper(0, 0, b.hot ? 1.52 : 1.09);
  },
  claw() {
    for (let j = -1; j <= 1; j++) {
      for (let i = 0; i <= 11; i++) {
        const edge = round(6 - (i - 6) ** 2 * 0.18);
        const y = j * 6 - i + 6;
        rect(edge - i * 2, y - 1, 6, 5, ink);
        rect(edge - i * 2 + 1, y, 5, 4, "#ff2371");
        rect(edge - i * 2 + 2, y + 2, 4, 2, white);
      }
    }
  },
  gem() {
    ["#ff59cf", "#ffdc58", mint].forEach((color, i) => rect(-31, (i - 1) * 3, 30, 3, color));
    crystal("#8c93ff");
  },
  shard(b) {
    rect(-19, -1, 22, 2, b.color);
    ctx.scale(0.7, 0.7);
    crystal(b.color);
  },
  ball(b, t) {
    glow(0, 0, 17, "#ffce76");
    star(-16, -3, 3, yellow);
    ctx.rotate(t * 17);
    oval(0, 0, 9, 9, ink);
    oval(0, 0, 8, 8, "#279dff");
    for (let i = -7; i <= 7; i++) {
      const h = round(sqrt(64 - i * i));
      rect(i, -h, 1, h, "#ff423e");
      rect(i, -3, 1, 5, yellow);
    }
    oval(-3, -4, 2, 2, white);
  },
};
function drawEffects(g) {
  for (const a of g.arcs) {
    if (a.note) {
      const k = 1 - a.life / 0.24;
      for (let i = 0; i < 6; i++) {
        const u = k - i * 0.065;
        if (u < 0) break;
        const x = mix(a.x, a.x2, u),
          y = mix(a.y, a.y2, u) - 42 * sin(PI * u);
        if (!i) noteIcon(x, y, 1.32);
        else star(x, y, 4 - 0.5 * i, i % 2 ? yellow : white);
      }
      continue;
    }
    let x = a.x,
      y = a.y;
    for (let i = 1; i <= 9; i++) {
      const dx = mix(a.x, a.x2, i / 9) + (i === 9 ? 0 : sin(i * 2.6 + time * 45) * 5);
      const dy = mix(a.y, a.y2, i / 9) + (i === 9 ? 0 : cos(i * 2.9 + time * 51) * 8);
      line(x - 1, y - 1, dx - 1, dy - 1, "#408bff", 3);
      line(x, y, dx, dy, white);
      x = dx;
      y = dy;
    }
  }
  for (const b of g.hostile) {
    if (b.type === "beam") rect(b.x - 5, b.y - 35, 10, 35, "#ff1467a1");
    glow(b.x, b.y, 21, "#ff0b47", 0.88);
    const r = b.r;
    if (b.type === "chord") {
      line(b.x, b.y, b.x - b.vx * 0.14, b.y, "#ff325c98", 3);
      discord(b.x, b.y, 1.64);
      continue;
    }
    if (b.type === "cog" || b.type === "petal") {
      ctx.save();
      ctx.translate(round(b.x), round(b.y));
      if (b.type === "cog") {
        ctx.rotate(g.t * (b.vx < 0 ? -5 : 5));
        for (let i = 0; i < 6; i++) {
          rect(-2.75, -r - 4, 5.5, 6, ink);
          rect(-1.75, -r - 3, 3.5, 5, "#ff7339");
          ctx.rotate(PI / 3);
        }
      } else {
        ctx.rotate(atan2(b.vy, b.vx));
        for (const d of [-1, 1]) {
          oval(-6, d * 4, 7, 4, "#480c47");
          oval(-6, d * 4, 6, 3, "#ff5eb4");
          oval(-6, d * 4, 4, 1, "#ffdad8");
        }
      }
      ctx.restore();
    }
    oval(b.x, b.y, r + 2, r + 2, "#490a39");
    oval(b.x, b.y, r + 1, r + 1, "#ff1040");
    oval(b.x, b.y, r - 2, r - 2, "#ffb32f");
    oval(b.x - 1, b.y - 1, 2, 2, white);
    if (b.type === "cog") oval(b.x, b.y, r * 0.44, r * 0.44, ink);
    if (b.type === "pulse") star(b.x, b.y, 7);
  }
  for (const b of g.shots) {
    const x = b.x,
      y = b.y;
    if (signatureShots[b.voice]) {
      ctx.save();
      ctx.translate(x, y);
      if (b.voice !== "flower") ctx.rotate(atan2(b.vy, b.vx));
      if (b.power === "bolt") rim(-12, 0, 4, yellow, 1.5, 2.7);
      if (b.power === "echo") rim(-12, 0, 8, mint, 1.5);
      signatureShots[b.voice](b, g.t);
      ctx.restore();
      continue;
    }
    if (b.power === "choir") {
      glow(x, y, 13, b.color);
      star(x, y, 6, ink);
      star(x, y, 5, b.color);
      star(x, y, 3);
      continue;
    }
    const c =
      b.voice === "stars"
        ? b.color
        : {
            bolt: "#ffb21d",
            trio: "#ff65cd",
            petal: "#ff8add",
            arc: "#6edaff",
            bass: "#76ffa8",
            disc: b.returning ? "#ffce56" : "#c16aff",
            slice: "#dfff38",
            ice: "#77fdff",
            flame: "#ff7a16",
          }[b.voice || b.power] || mint;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(atan2(b.vy, b.vx));
    glow(0, 0, b.r * 3.4, c);
    if (b.voice === "disc" || b.voice === "slice") {
      const record = b.voice === "disc";
      const r = record || b.fast ? 10 : 7;
      rect(-32, -1, 32, 2, c);
      rect(-21, -4, 18, 1, c);
      rect(-15, 4, 13, 1, white);
      ctx.rotate(g.t * (b.returning ? -16 : 20));
      oval(0, 0, r + 1, r + 1, ink);
      oval(0, 0, r, r, c);
      oval(0, 0, r - 2, r - 2, record ? "#211344" : "#ff9d14");
      if (record) {
        rim(0, 0, 6, "#76429c");
        oval(0, 0, 4, 4, b.returning ? "#48fafe" : yellow);
        oval(0, 0, 1.5, 1.5, ink);
        line(-6, -5, -4, -3, white, 2);
        line(6, 5, 4, 3, white, 2);
      } else {
        for (let i = 0; i < 6; i++) {
          rect(0, 0, r - 1, 1, white);
          ctx.rotate(PI / 3);
        }
        if (b.fast) star(0, -r, 4);
      }
      ctx.restore();
      continue;
    }
    if (b.voice === "flame") {
      for (let i = 0; i < 5; i++)
        oval(-9 - i * 5, sin(g.t * 35 + i) * i, 10 - i, 7 - i, i < 2 ? "#ff4b09" : "#ffb016");
      oval(0, 0, 10, 9, "#b82f11");
      oval(0, 0, 9, 8, "#ff6b14");
      oval(-3, 0, 9, 5, yellow);
      oval(1, 0, 5, 4, white);
      star(-22, 0, 3, yellow);
      ctx.restore();
      continue;
    }
    if (b.voice === "tempo") {
      line(-32, 0, -7, 0, "#ff358c", 4);
      line(-17, 0, -3, 0, white, 2);
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 2; j++) rect(-8 - i * 3, -3 + j * 3, 3, 3, (i + j) % 2 ? ink : white);
      }
      star(0, 0, 9, ink);
      star(0, 0, 8, mint);
      star(0, 0, 5, white);
      ctx.restore();
      continue;
    }
    rect(-22, -1, 21, 3, c);
    rect(-19, 0, 21, 1, white);
    rect(-13, -3, 13, 1, c);
    rect(-11, 3, 11, 1, c);
    oval(0, 0, b.r + 2, b.r + 1, "#22235c");
    oval(0, 0, b.r + 1, b.r, c);
    oval(0, 0, b.r - 1, b.r - 2, white);
    if (b.voice === "bass" || b.power === "bolt") {
      rim(-7, 0, 4, b.power === "bolt" ? yellow : c, 2, 2.6);
      rim(-16, 0, 3, white, 1, 2.2);
    }
    if (b.power === "echo") rim(-6, 0, 6, mint, 1.3);
    if (b.voice === "petal") {
      ctx.rotate(g.t * 17);
      for (let i = 0; i < 4; i++) {
        oval(0, 4, 1.7, 2, c);
        ctx.rotate(PI / 2);
      }
      oval(0, 0, 2, 2, yellow);
    }
    if (b.voice === "arc") star(0, 0, 7);
    if (b.voice === "ice") {
      for (let i = 0; i < 3; i++) {
        line(-8, 0, 8, 0, "#097dce", 3);
        line(-8, -1, 8, -1, white, 1.5);
        ctx.rotate(PI / 3);
      }
      star(0, 0, 4, c);
    }
    if (b.voice === "stars") {
      star(-18, 0, 3, c);
      star(0, 0, 9, c);
      star(0, 0, 6);
    }
    ctx.restore();
  }
  for (const s of g.sparks) {
    if (s.kind === "star") star(s.x, s.y, round(min(1, s.life * 4) * s.r), s.c);
    else rect(s.x, s.y, s.r, s.r, s.c);
  }
}
function wings(x, y, k, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  for (const d of [-1, 1]) {
    ctx.save();
    ctx.scale(d, 1);
    ctx.translate(12, 0);
    ctx.rotate(-0.11 - 0.48 * sin(t * 14));
    polygon(ink, 0, -6, 19, -14, 24, -12, 19, -3, 21, -1, 16, 4, 15, 8, 8, 10, 1, 7);
    polygon("#7cd9ff", 0, -4, 19, -12, 21, -11, 16, -2, 18, -1, 13, 4, 12, 7, 7, 8, 0, 6);
    polygon(white, 0, -4, 20, -11, 16, -6, 3, 0, 14, -3, 9, 2, 1, 5);
    ctx.restore();
  }
  ctx.restore();
}
function drawWild(a, t) {
  if (a.rung) return;
  const x = a.x + 7 * sin(t * 2.18 + a.id),
    y = a.y + 8 * sin(t * 3.2);
  glow(x, y, 49, "#eb5ddf", 0.74);
  wings(x, y, 1.06, t);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.14 * sin(t * 4));
  disc(0, 0, 21, "#211552d0");
  rim(0, 0, 21, mint, 1.5);
  instrumentIcon(a.id, 0, 0, 39);
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const u = t * 2.66 + (i * PI) / 2;
    star(x + 22 * cos(u), y + 22 * sin(u), round(2 + sin(u + t * 4)), white);
  }
  box(x - 21, y - 39, 42, 15, ink, 4);
  label("WILD", x, y - 36, 1.25, mint);
}
function drawChase(g) {
  const a = g.chase;
  if (!a) return;
  for (let i = a.caught; i < 8; i++) {
    const x = a.start + (i + 1) * wingStep;
    if (x > g.cam + W + 25) break;
    const f = clamp((x - g.p.x - 21) / 104, 0, 1);
    const y = mix(g.p.y - 23, g.camY + 107 + sin(i * 1.67 + g.t * 4) * 23 + 18 * sin(g.t * 7 + i), f);
    const k = clamp((g.skyTime - g.wildTime) * 5 - i * 0.43, 0, 1);
    const u = mix(a.x, x, k),
      v = mix(a.y, y, k) - sin(k * PI) * 61;
    const color = bellColors[i % 4];
    glow(u, v, 25, color, 0.84);
    wings(u, v, 0.53, g.t * 1.3 + i);
    disc(u, v, 10, ink);
    rim(u, v, 10, color, 1.5);
    handbells[i % 4](u, v, 1.32);
    star(u - 4, v - 5, 2);
  }
}
function drawWorld() {
  const g = game,
    p = g.p;
  backdrop(g);
  const left = g.cam - 135,
    right = g.cam + W + 135;
  const visible = (a) => a.x > left && a.x < right;
  ctx.save();
  const k = save.shake ? g.shake : 0;
  ctx.translate(round(-g.cam + k * sin(time * 192)), round(-g.camY + k * sin(time * 145)));
  for (const prop of g.props) if (visible(prop) && !(g.gate && abs(g.gate.x - prop.x) < 85)) roadside(g, prop);
  if (g.gate && visible(g.gate)) drawDoor(g);
  if (g.vault) vaultPortals(g);
  for (const b of g.switches) if (b.parts.length && b.x < right && b.x + 794 > left) switchTrack(b, g);
  for (const a of g.platforms) if (a.x + a.w >= left && a.x <= right) drawPlatform(a, g);
  for (const s of g.signs) if (visible(s)) drawSign(s);
  for (const h of g.hazards) if (h.x + h.w > left && h.x < right) drawHazard(h, g);
  for (const a of g.items) if (visible(a) && !(a.royal && a.x > railFront(g.gate.rail, g.t))) drawItem(a, g.t);
  for (const a of g.sky) if (visible(a)) drawSkyBell(a, g.t);
  for (const a of g.instruments) if (visible(a)) drawInstrument(a, g.t);
  for (const a of g.wilds) if (visible(a)) drawWild(a, g.skyTime);
  for (const b of g.switches) if (b !== g.gate && visible(b)) drawSwitch(b, g);
  drawChase(g);
  for (const a of g.bridges) if (a.x + a.w > left && a.x < right) drawBridgeBells(a, g);
  for (const cp of g.checkpoints) if (visible(cp) && cp.x !== g.gate?.x) marker(cp.x, cp.y, g.cp.x >= cp.x, g.t, cp);
  if (!g.rush && !g.vault && g.end < right && (!g.bossStage || g.cleared)) {
    marker(g.end, 300, true, g.t);
    label("GOAL", g.end, 162, 2, yellow, "center", 1.5, 1);
    label(">", g.end - 43, 173, 2, white, "center", 1);
  }
  for (const a of g.telegraphs) {
    rect(a.x - 8, a.y, 16, a.targetY - a.y, "#ff003f4d");
    rect(a.x - 1, a.y, 2, a.targetY - a.y, "#ff274d");
    const y = a.targetY - 33;
    box(a.x - 9, y - 3, 18, 20, ink, 3);
    box(a.x - 7, y - 1, 14, 16, "#bb003d", 2);
    label("!", a.x, y, 2, yellow);
  }
  if (!g.boss) for (const e of g.enemies) if (visible(e)) drawEnemy(e, g.t);
  if (g.boss) drawEnemy(g.boss, g.t);
  if (g.boss?.guard) {
    for (const bell of g.boss.guard)
      if (!bell.taken) {
        const y = bell.y + round(3 * sin(g.t * 6));
        glow(bell.x, y, 46, "#ffcf34", 0.86);
        image("ringers", 774, 31, 615, 670, bell.x - 22, y - 25, 44, 48);
        star(bell.x - 8, y - 4, 5);
        const tip = y - 31 + 2 * sin(g.t * 8);
        for (const dir of [-1, 1]) {
          line(bell.x - 2, tip - 2, bell.x - 2 + dir * 8, tip - 9, ink, 5);
          line(bell.x - 1, tip - 1, bell.x - 1 + dir * 8, tip - 8, yellow, 3);
        }
      }
  }
  const lock = p.lock;
  if (lock?.hp > 0 && !g.dead && !g.finish && !lock.intro) {
    const d = lock.r + 7 + round(1.5 * sin(g.t * 9));
    const c = lock.flash ? white : mint;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const x = lock.x + sx * d,
          y = lock.y + sy * (d - 3);
        rect(x - (sx > 0 ? 6 : 1), y - 1, 9, 4, ink);
        rect(x - 1, y - (sy > 0 ? 6 : 1), 4, 9, ink);
        rect(x - (sx > 0 ? 5 : 0), y, 7, 2, c);
        rect(x, y - (sy > 0 ? 5 : 0), 2, 7, c);
      }
  }
  if (g.race) drawRival(g);
  if (!g.dead) for (const a of g.pets) drawPet(a, g);
  if (g.double && !g.dead && !g.finish) {
    const e = g.double,
      y = e.y - 10 + sin(g.t * 9) * 4;
    ctx.save();
    ctx.translate(e.x, y);
    ctx.globalAlpha = min(0.94, e.life * 3);
    glow(0, 0, 35, mint, 0.82);
    rim(0, 20, 18, mint, 1.5, 0.3);
    ctx.scale(1.43, 1.43);
    drawFriend(9, 0, 0, g.t, e.face);
    star(e.face * 11, 0, 2 + e.cd * 21, "#ff68ca");
    ctx.restore();
  }
  if (g.rescue) {
    const r = g.rescue;
    ctx.save();
    ctx.globalAlpha = min(1, r.life * 4);
    const y = r.y - 8 - 51 * sin(r.life * TAU);
    glow(r.x, y, 28, mint, 0.9);
    drawFriend(friendID(0), r.x, y, time, p.face);
    ctx.restore();
  }
  for (const w of g.waves) {
    const age = w.t / w.duration;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    rim(w.x, w.y, w.r * (1 - (1 - age) ** 2), w.c, (w.r > 80 ? 7 : 3) * (1 - age) + 0.5);
    ctx.restore();
  }
  for (const ghost of g.ghosts) drawBelle(ghost, g.t, true);
  for (const f of g.floats) {
    ctx.globalAlpha = min(1, f.life * 5);
    label(f.str, f.x, f.y, 1.5, f.c, "center", 1);
  }
  ctx.globalAlpha = 1;
  if (!g.dead) {
    if (abs(p.vx) > 445 && !p.link) {
      for (let i = 0; i < 4; i++) {
        const life = mod(g.t * 6 + i * 0.29, 1),
          len = (1 - life) * (p.dash ? 57 : 31);
        const start = p.x - p.face * (14 + life * 55),
          y = p.y - 3 - i * 9;
        line(start, y, start - p.face * len, y, i % 2 ? white : belles[save.belle].color, 1.4);
      }
    }
    if (g.encore) {
      ctx.save();
      ctx.globalAlpha = min(1, g.encore * 4);
      rim(p.x, p.y - 25, 53, mint, 1.5, 0.73);
      rim(p.x, p.y - 25, 87, "#37276dcc", 4, 0.72);
      rim(p.x, p.y - 25, 87, yellow, 1.5, 0.72);
      rim(p.x, p.y - 25, 121, "#ff95e7", 1.5, 0.72);
      for (let id = 0; id < g.cast.length - 1; id++) {
        const b = orbit(g, id);
        glow(b.x, b.y, 18, belles[friendID(id)].color, 0.96);
        drawFriend(friendID(id), b.x, b.y, g.t + id, p.aimFace);
      }
      ctx.restore();
    } else for (const f of g.choir) drawFriend(friendID(f.id), f.x, f.y, g.t + f.id, p.aimFace);
    if (p.ground) oval(p.x, p.y, 15, 2, "#11082766");
    if (p.dive) {
      for (let i = -2; i <= 2; i++) {
        const x = p.x + i * 7;
        rect(x - 1, p.y - 85 + abs(i) * 11, 3, 66 - abs(i) * 10, mint);
        star(x, p.y - 18, 4);
      }
      rim(p.x, p.y, 19, white, 3, 0.38);
      rim(p.x, p.y - 4, 23, mint, 2, 0.4);
    }
    if (p.dash) glow(p.x, p.y - 18, 32, mint, 0.85);
    if (g.shield) {
      const r = 27 + sin(g.t * 5);
      rim(p.x, p.y - 21, r, "#00689da8", 3);
      rim(p.x, p.y - 21, r, mint, 1.6);
      star(p.x + cos(g.t * 4) * r, p.y - 21 + sin(g.t * 4) * r, 4);
    }
    drawBelle(p, g.t);
  }
  drawEffects(g);
  ctx.restore();
  if (g.flash > 0 && save.shake) {
    ctx.globalAlpha = g.flash;
    rect(0, 0, W, H, g.tint);
    ctx.globalAlpha = 1;
  }
}
function meter(x, y, w, value, c) {
  box(x, y, w, 8, ink);
  box(x + 2, y + 2, w - 4, 4, "#342959", 1);
  if (value > 0) {
    rect(x + 2, y + 2, (w - 4) * value, 4, c);
    rect(x + 2, y + 2, (w - 4) * value, 1, "#ffffff8f");
  }
}
function drawHUD() {
  const g = game,
    p = g.p;
  const len = life() * 15;
  box(10, 10, len + 43, 40, ink, 5);
  box(12, 12, len + 39, 36, "#243579", 4);
  box(13, 13, len + 37, 34, "#121940", 4);
  belleBody(save.belle, 27, 29, 25, 30);
  for (let i = 0; i < life(); i++) {
    if (i >= p.hp) ctx.globalAlpha = 0.24;
    heart(48 + i * 15, 23, 1.07);
    ctx.globalAlpha = 1;
  }
  meter(41, 33, len - 1, g.charge / 100, g.charge >= 100 ? yellow : mint);
  const autoLabel = (touchMode || padMode ? "" : keys.auto + "  ") + "AUTO " + (save.auto ? "ON" : "OFF");
  const bw = round(textWidth(autoLabel, 1.25)) + 18;
  buttonArea(10, 51, bw, 22, "Toggle auto fire", () => toggle("auto"));
  box(10, 51, bw, 20, ink, 4);
  box(12, 53, bw - 4, 16, save.auto ? "#01766c" : "#242e69", 3);
  label(autoLabel, 10 + bw / 2, 57, 1.25, save.auto ? mint : white);
  let sx = 12 + bw;
  for (const [id, hotkey, c] of [
    [save.partner, touchMode ? "SWAP" : padMode ? "L3" : keys.swap, mint],
    [save.third, touchMode ? "NEXT" : padMode ? "UP" : keys.cycle, "#ff98ed"],
  ]) {
    const sw = 32 + textWidth(hotkey, 1.25);
    buttonArea(sx, 51, sw, 23, "Switch to " + belles[id].name, () => pickBelle(id));
    box(sx, 51, sw, 20, ink, 4);
    box(sx + 2, 53, sw - 4, 16, "#242e69", 3);
    belleBody(id, sx + 12, 60, 15, 18);
    label(hotkey, sx + 23, 57, 1.25, c, "left");
    sx += sw + 2;
  }
  const prompt = binding("ring") + (g.practice || g.bells === 7 ? " CHOIR" : " RING");
  const promptWidth = g.encore ? 50 : textWidth(prompt, 1.5);
  const promptX = sx + 5;
  const toastLeft = g.toast ? 320 - textWidth(g.toast.message, 1.5) / 2 : W;
  const wideToast = sx + 9 > toastLeft;
  const promptY = !wideToast && promptX + promptWidth > toastLeft - 23 ? 74 : 52;
  if (g.encore) {
    label("CHOIR", promptX, promptY, 1.25, yellow, "left", 1);
    meter(promptX, promptY + 11, 50, g.encore / choirDuration, yellow);
  } else if (g.charge >= 100 && !g.boss?.guard && !g.boss?.intro) {
    star(20, 22, round(4 + 2 * sin(g.t * 7)));
    label(prompt, promptX, promptY + 4, 1.5, yellow, "left", 1);
  }
  if (p.power) {
    powerIcon(p.power, 24, 91);
    meter(40, 87, 52, p.powerTime / 11, mint);
  }
  if (p.cool) meter(p.x - g.cam - 16, p.y - g.camY + 6, 32, 1 - p.cool / dashCooldown, mint);
  if (g.practice) {
    const lead = belles[save.belle],
      partner = belles[save.partner],
      third = belles[save.third];
    box(179, 8, 282, 37, ink, 5);
    label(lead.name + " + " + partner.name + " + " + third.name, 320, 13, 1.25, white);
    label(lead.skill, 320, 30, 1.25, lead.color);
    belleBody(save.belle, 195, 26, 23, 28);
    drawFriend(save.partner, 443, 26, g.t, -1);
    label("SOUNDCHECK", 594, 14, 1.75, yellow, "right", 1.5);
    label("HEARTS SAFE", 594, 34, 1.25, mint, "right", 1);
    const hint = touchMode
      ? "TAP A BELLE   /   SWAP OR NEXT ABOVE"
      : padMode
        ? "X FIRE    L3 SWAP    UP ROTATE    R3 NEXT"
        : keys.shoot + " FIRE    " + keys.swap + " SWAP    " + keys.cycle + " ROTATE    1 - 0 PICK A BELLE";
    const center = touchMode ? 308 : 320;
    label(hint, center, 299, 1.25, white, "center", 1.3);
    lineup(center, 314);
  } else if (g.vault) vaultHUD(g);
  else if (g.race) raceHud(g);
  else if (g.rush) {
    label(clock(g.elapsed), 594, 14, 2, yellow, "right", 1.5);
    label("ROUND " + (g.region + 1) + " / 4", 594, 36, 1.5, white, "right", 1);
  } else {
    if (!g.boss) quartetIcons(g.region, g.festival ? g.peal >> (g.region * 4) : g.peal, 442, 22, 15, 19);
    if (g.parade && !g.boss) meter(407, 36, 70, g.parade / 8, "#ff96ee");
    box(542, 10, 55, 26, ink, 4);
    box(544, 12, 51, 22, "#1c285d", 3);
    if (g.festival) label(bellCount(g.peal) + "/16", 569, 18, 1.5, yellow);
    else {
      noteIcon(554, 23);
      label(String(g.notes).padStart(3, "0"), 589, 18, 1.5, yellow, "right");
    }
    label(g.festival ? clock(g.elapsed) : String(g.score).padStart(7, "0"), 595, 42, 1.5, white, "right", 1, 1);
    if (g.combo >= 2) label("X" + min(5, g.combo) + " COMBO", 593, 60, 1.5, yellow, "right", 1);
    for (let i = 0; i < 3; i++) {
      const x = 489 + i * 19;
      if (!(g.bells & (1 << i))) {
        ctx.globalAlpha = 0.63;
        box(x - 8, 14, 17, 17, ink, 4);
        ctx.globalAlpha = 0.43;
      }
      if (g.bells & (1 << i)) belleBody(friendID(g.choir.findIndex((f) => f.bell === i)), x, 22, 16, 19);
      else bellIcon(x, 22, 0.92);
      ctx.globalAlpha = 1;
    }
  }
  if (g.boss) {
    label(regions[g.region].boss, 320, 12, 1.5, white, "center", 1, 0.5);
    meter(207, 27, 226, g.boss.hp / g.boss.full, g.boss.guard ? mint : "#ff3065");
    if (g.boss.state === "windup") {
      const left = g.boss.cd / (2 * g.boss.beat);
      for (let d of [-1, 1]) {
        const x = 320 + d * (117 + left * 17);
        star(x, 31, 7, ink);
        star(x, 31, 5, left > 0.5 ? yellow : "#ff4551");
      }
    }
  } else if (!g.vault && !g.rush && !g.race && !g.practice) {
    const x = 247;
    label(g.festival ? "RUN" : stageID(g.index), x - 7, 16, 1.5, white, "right", 1, 1);
    meter(x, 18, 146, min(1, p.x / g.end), "#ffcf27");
    for (const cp of g.checkpoints) rect(x + 2 + (142 * cp.x) / g.end, 17, 2, 9, white);
    if (g.gate) instrumentIcon(g.gate.rail ? 55 : g.gate.id, x + 2 + (142 * g.gate.x) / g.end, 20, 19);
    bellIcon(x + 2 + 142 * min(1, p.x / g.end), 21, 0.9);
  }
  if (g.chase) {
    const a = g.chase,
      left = clamp(1 - (g.skyTime - g.wildTime) / chaseTime, 0, 1);
    const y = g.race ? 45 : 30;
    box(249, y, 142, 18, ink, 4);
    instrumentIcon(a.id, 261, y + 8, 16);
    for (let j = 0; j < 8; j++) {
      if (j < a.caught) star(276 + j * 12, y + 6, 4, bellColors[j % 4]);
      else disc(276 + j * 12, y + 6, 2, "#7475ae");
    }
    rect(271, y + 12, 96, 2, "#363780");
    rect(271, y + 12, 96 * left, 2, left < 0.25 ? "#ff546d" : mint);
    label(Math.ceil(left * chaseTime), 379, y + 4, 1.34, yellow);
  }
  if (g.intro > 0 && !g.toast) {
    const d = clamp(min(g.intro * 3, (2.05 - g.intro) * 6), 0, 1);
    ctx.save();
    ctx.globalAlpha = d;
    ctx.translate(round((d - 1) * 36), g.festival && sx > 200 ? 5 : 0);
    label(
      g.festival ? "RING ALL 16 INSTRUMENTS" : regions[g.region].name,
      320,
      72,
      1.5,
      regions[g.region].color,
      "center",
      1.5,
      1,
    );
    label(g.festival ? "BELL RUN" : stages[g.index][0], 320, 88, 3, white, "center", 2, 2);
    ctx.restore();
  }
  if (g.festival && !g.t) {
    const start = "MOVE OR FIRE TO START";
    const hint = touchMode
      ? start
      : padMode
        ? "STICK RUN   A JUMP   X FIRE"
        : keys.right + " RUN   " + keys.jump + " JUMP   " + keys.shoot + " FIRE";
    const size = textWidth(hint, 1.5) > 240 ? 1.25 : 1.5;
    const w = textWidth(hint, size) + 24;
    box(320 - w / 2, 120, w, 23, ink, 5);
    label(hint, 320, 127, size, white);
    if (!touchMode) label(start, 320, 150, 1.25, yellow, "center", 1.5, 1);
  }
  if (g.boss?.guard) {
    const left = g.boss.guard.filter((b) => !b.taken).length;
    label(
      left === 1 ? "TOUCH THE GOLD BELL!" : "TOUCH THE GOLD BELLS!  " + left,
      320,
      44,
      1.5,
      yellow,
      "center",
      1.5,
      1,
    );
  } else if (g.toast) {
    label(g.toast.message, 320, wideToast ? 78 : 54, 1.5, g.toast.color, "center", 1.5, 0.5);
    const cp = g.cp;
    if (g.toast.checkpoint) {
      const note = cp.step ? save.chime[cp.step - 1] : cp.bell;
      instrumentIcon(note, 320 + textWidth(g.toast.message, 1.5) / 2 + 18, wideToast ? 82 : 58, 25);
    }
  }
  if (g.dead) label("OUT OF TUNE!", 320, 150, 3, white, "center", 2, 2);
  if (g.finish)
    label(
      g.race
        ? g.won
          ? "YOU WIN!"
          : "FINISH!"
        : g.festival
          ? "FINISH!"
          : g.bossStage
            ? "BOSS DEFEATED!"
            : "STAGE CLEAR!",
      320,
      145,
      3,
      yellow,
      "center",
      2,
      2,
    );
}
