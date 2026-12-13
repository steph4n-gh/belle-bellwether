"use strict";
const screenCanvas = document.querySelector("canvas");
const ctx = screenCanvas.getContext("2d", { alpha: false });
const W = 640,
  H = 360,
  ink = "#100d35",
  white = "#fffdf3",
  yellow = "#ffdf39",
  mint = "#5fffee";
const { sin, cos, abs, min, max, round, floor, PI, hypot, sqrt, atan2 } = Math;
const TAU = PI * 2;
const clamp = (v, a, b) => max(a, min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const mod = (v, n) => ((v % n) + n) % n;
const ease = (v, target, amount) => v + clamp(target - v, -amount, amount);
const noise = (n) => mod(sin(n * 134.713 + 63.117) * 13812.71, 1);
const pad = (n) => String(floor(n)).padStart(2, "0");
function clock(t) {
  const hundredths = round(t * 100);
  return pad(hundredths / 6000) + ":" + pad((hundredths / 100) % 60) + "." + pad(hundredths % 100);
}
const assets = {};
const places = ["meadowlive", "grove", "foundrylive", "spirelive"];
const panoramas = ["valleylive", "hollow", "factorylive", "thronelive"];
const belles = [
  { name: "Belle", shot: "", color: yellow, scarf: "#fa153f", shade: "#ba0039", skill: "Rapid fire" },
  { name: "Bluebell", shot: "arc", color: "#7eeaff", scarf: "#3452ff", shade: "#2536af", skill: "Chain spark" },
  { name: "Rosie", shot: "petal", color: "#ff96cd", scarf: "#e738aa", shade: "#9a166e", skill: "Petal spread" },
  { name: "Jingle", shot: "bass", color: "#73ffab", scarf: "#00bf87", shade: "#04645f", skill: "Bass pierce" },
  { name: "Ember", shot: "flame", color: "#ff9864", scarf: "#ff7200", shade: "#bf1429", skill: "Fire splash" },
  { name: "Pearl", shot: "ice", color: "#bfffff", scarf: "#10c9fb", shade: "#126bba", skill: "Freeze + shatter" },
  { name: "Riff", shot: "disc", color: "#deb0ff", scarf: "#ffbe0c", shade: "#7617b8", skill: "Vinyl return" },
  { name: "Zest", shot: "slice", color: "#e2ff59", scarf: "#ff6400", shade: "#70aa0a", skill: "Speed slice" },
  { name: "Stella", shot: "stars", color: "#e9a4ff", scarf: "#ab2cf5", shade: "#6e13bb", skill: "Twin comets" },
  { name: "Tempo", shot: "tempo", color: "#6bffef", scarf: "#ff2584", shade: "#ad085b", skill: "Dash double" },
  { name: "Pip", shot: "bubble", color: "#ffa4ec", scarf: "#2cdbff", shade: "#1440c7", skill: "Bubble guard" },
  { name: "Honey", shot: "bee", color: "#ffd352", scarf: "#e58432", shade: "#912d19", skill: "Bee chase" },
  { name: "Vesper", shot: "moon", color: "#bfa7ff", scarf: "#ff2465", shade: "#8d075b", skill: "Moonfall" },
  { name: "Fern", shot: "seed", color: "#89ff87", scarf: "#fff2cc", shade: "#15945c", skill: "Sunflower" },
  { name: "Marina", shot: "tide", color: "#51faff", scarf: "#ff668c", shade: "#d41158", skill: "Third wave" },
  { name: "Tinker", shot: "gear", color: "#ffb978", scarf: "#03b6c5", shade: "#00508d", skill: "Windup gears" },
  { name: "Pepper", shot: "chili", color: "#ff8761", scarf: "#393453", shade: "#e5222f", skill: "Hot trio" },
  { name: "Sable", shot: "claw", color: "#ff91b4", scarf: "#ff2042", shade: "#451545", skill: "Cat pounce" },
  { name: "Prism", shot: "gem", color: "#ffb6ff", scarf: "#ee37d4", shade: "#7e0db3", skill: "Refraction" },
  { name: "Pogo", shot: "ball", color: "#ffbe4f", scarf: "#0798ff", shade: "#1625b6", skill: "Super bounce" },
  { name: "Clara", shot: "halo", color: "#fff4ae", scarf: "#42c1ff", shade: "#1456c9", skill: "Halo guard" },
  { name: "Roxy", shot: "riff", color: "#ff729e", scarf: "#533454", shade: "#ea155d", skill: "Power chord" },
  { name: "Mochi", shot: "jam", color: "#72ffd5", scarf: "#ff61a7", shade: "#bc167d", skill: "Sticky mochi" },
  { name: "Bongo", shot: "drum", color: "#ffad45", scarf: "#0fe5cb", shade: "#02688a", skill: "Drum stomp" },
  { name: "Coda", shot: "baton", color: "#94b2ff", scarf: "#ff2344", shade: "#960c40", skill: "Crescendo" },
  { name: "Maple", shot: "leaf", color: "#ff9866", scarf: "#fff2c9", shade: "#bd4023", skill: "Leaf dance" },
  { name: "Nimbus", shot: "storm", color: "#85e5ff", scarf: "#ffd325", shade: "#1065ca", skill: "Thunder jump" },
  { name: "Dottie", shot: "clonk", color: "#afff56", scarf: "#82e32e", shade: "#218721", skill: "More cowbell" },
  { name: "Nova", shot: "nova", color: "#cf9bff", scarf: "#11e7ec", shade: "#6415b2", skill: "Gravity well" },
  { name: "Mira", shot: "mirror", color: "#ffaeff", scarf: "#b82aff", shade: "#7821bf", skill: "Mirror ball" },
];
function instrumentIcon(id, x, y, size) {
  const crop = instruments[id].crop;
  const ratio = size / max(crop[2], crop[3]);
  const w = round(crop[2] * ratio),
    h = round(crop[3] * ratio);
  image(bellSheets[id >> 2], ...crop, x - w / 2, y - h / 2, w, h);
}
function petIcon(region, x, y, size, face = 1) {
  const crop = [
    [40, 44, 556, 506],
    [644, 38, 584, 546],
    [19, 660, 593, 536],
    [631, 668, 597, 530],
  ][region];
  const h = round((size * crop[3]) / crop[2]);
  ctx.save();
  ctx.translate(round(x), round(y));
  ctx.scale(face, 1);
  image("bellpets", ...crop, -size / 2, -h / 2, size, h);
  ctx.restore();
}
// The website's bell shelf uses the actual scenery renderer. It only needs
// the plates and the foreground sprites used by the animated landscape.
const vaultArt = ["cellars", "hollows", "motors", "heavens"];
const files = screenCanvas.dataset?.scenery
  ? [
      ...places,
      ...panoramas,
      "raceslive",
      "cloudbank",
      "peals",
      "balcony",
      ...vaultArt,
      "archways",
      ...bellSheets.slice(10),
    ]
  : [
      ...bellSheets,
      ...vaultArt,
      "archways",
      "decks",
      "bellpets",
      "balcony",
      "title",
      "logo",
      ...places,
      ...panoramas,
      "bosses",
      "terrain",
      "foes",
      "scenery",
      "parade",
      "belle",
      "choir",
      "quartet",
      "bloom",
      "tide",
      "spring",
      "halo",
      "maestro",
      "disco",
      "raceslive",
      "cloudbank",
      "peals",
      "villages",
      "soloists",
      "ringers",
      "stella",
      "tempo",
      "cover",
      "finale",
    ];
// Decode before the first frame of a stage. Small sprites can use much less
// texture memory than the full-size backdrops, even on a high-density display.
const reduction = {
  belle: 4,
  stella: 4,
  tempo: 4,
  choir: 4,
  quartet: 4,
  bloom: 4,
  tide: 4,
  spring: 5,
  halo: 4,
  maestro: 4,
  disco: 5,
  ringers: 4,
  bellpets: 3,
  sunbells: 3,
  moonbells: 3,
  forgebells: 3,
  starbells: 3,
  waybells: 3,
  greatbells: 3,
  wild1: 3,
  wild2: 3,
  wild3: 3,
  wild4: 3,
  switchbells: 3,
  keybells1: 3,
  keybells2: 3,
  keybells3: 3,
  archways: 2,
  decks: 2,
  peals: 2,
  villages: 2,
  cloudbank: 2,
  soloists: 3,
  foes: 3,
  cover: 3,
  bosses: 2,
  parade: 2,
  logo: 2,
};
const loading = files.map(async (name) => {
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(name);
    img.src = "assets/" + name + ".webp";
  });
  let source = img;
  if (window.createImageBitmap) {
    const factor = reduction[name];
    const size = factor
      ? { resizeWidth: round(img.width / factor), resizeHeight: round(img.height / factor), resizeQuality: "high" }
      : {};
    try {
      source = await createImageBitmap(img, size);
    } catch {
      // The loaded image still works in browsers that cannot make a WebP bitmap.
    }
  }
  assets[name] = { source, sx: source.width / img.width, sy: source.height / img.height };
});
ctx.scale(2, 2);
ctx.imageSmoothingEnabled = false;
function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(round(x), round(y), round(w), round(h));
}
function box(x, y, w, h, c, r = 2) {
  rect(x + r, y, w - r * 2, h, c);
  rect(x, y + r, w, h - r * 2, c);
  if (r >= 3) rect(x + floor(r / 2), y + floor(r / 2), w - 2 * floor(r / 2), h - 2 * floor(r / 2), c);
}
function line(x, y, x2, y2, c, w = 1) {
  const len = max(abs(x2 - x), abs(y2 - y), 1);
  for (let i = 0; i <= len; i++) rect(mix(x, x2, i / len), mix(y, y2, i / len), w, w, c);
}
function oval(x, y, rx, ry, c) {
  for (let i = -floor(ry); i <= ry; i++) {
    const width = round(rx * sqrt(1 - (i / (ry + 0.12)) ** 2));
    rect(x - width, y + i, 2 * width + 1, 1, c);
  }
}
function rim(x, y, r, col, w = 1, squish = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * squish, 0, 0, TAU);
  ctx.lineWidth = w;
  ctx.strokeStyle = col;
  ctx.stroke();
}
function glow(x, y, r, color, opacity = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  ctx.save();
  ctx.globalAlpha *= opacity;
  rect(x - r, y - r, r * 2, r * 2, g);
  ctx.restore();
}
function star(x, y, r, c = white) {
  if (r <= 0) return;
  rect(x, y - r, 1, 2 * r + 1, c);
  rect(x - r, y, 2 * r + 1, 1, c);
  if (r > 2) rect(x - 1, y - 1, 3, 3, c);
  if (r > 5) {
    rect(x - 1, y - r / 2, 3, r + 1, c);
    rect(x - r / 2, y - 1, r + 1, 3, c);
  }
}
function gradient(y, h, ...stops) {
  let g = ctx.createLinearGradient(0, y, 0, y + h);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
function image(name, ...args) {
  const { source, sx, sy } = assets[name];
  if (args.length === 8) {
    args[0] *= sx;
    args[1] *= sy;
    args[2] *= sx;
    args[3] *= sy;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(source, ...args);
  ctx.imageSmoothingEnabled = false;
}
// Each digit is one row of the game's five-column typeface, encoded in base 32.
const alphabet = {
  A: "ehhvhhh",
  B: "uhhuhhu",
  C: "fhggghf",
  D: "uhhhhhu",
  E: "vgguggv",
  F: "vgguggg",
  G: "fhgnhhf",
  H: "hhhvhhh",
  I: "e44444e",
  J: "72222ic",
  K: "hikokih",
  L: "ggggggv",
  M: "hrllhhh",
  N: "hplljjh",
  O: "ehhhhhe",
  P: "uhhuggg",
  Q: "ehhhlid",
  R: "uhhukih",
  S: "fhge1hu",
  T: "v444444",
  U: "hhhhhhe",
  V: "hhhhha4",
  W: "hhhllla",
  X: "hha4ahh",
  Y: "hha4444",
  Z: "v1248gv",
  0: "ehjlphe",
  1: "4c4444e",
  2: "eh1248v",
  3: "u11e11u",
  4: "26aiv22",
  5: "vggu11u",
  6: "egguhhe",
  7: "v124888",
  8: "ehhehhe",
  9: "ehhf11e",
  ".": "0000066",
  ":": "0660660",
  "!": "4444404",
  "?": "eh12404",
  "'": "4400000",
  "’": "4400000",
  "-": "000e000",
  "/": "11248gg",
  "+": "004e400",
  "%": "pp248jj",
  "<": "248g842",
  ">": "8421248",
  "=": "00v0v00",
  "(": "2488842",
  ")": "8422248",
  ",": "0000064",
  "*": "0lhvhl0",
  "&": "cik8lip",
};
const glyphs = {};
for (const [char, rows] of Object.entries(alphabet)) {
  const parts = (glyphs[char] = []);
  for (let y = 0; y < 7; y++) {
    const row = parseInt(rows[y], 32);
    let start = -1;
    for (let i = 0; i <= 5; i++) {
      if (i < 5 && row & (16 >> i)) {
        if (start < 0) start = i;
      } else if (start >= 0) {
        parts.push([start, y, i - start]);
        start = -1;
      }
    }
  }
}
function textWidth(str, s = 1) {
  return (String(str).length * 6 - 0.65) * s;
}
function label(str, x, y, s = 1, c = white, align = "center", outline = 0, shadow = 0) {
  str = String(str).toUpperCase();
  if (align === "center") x -= textWidth(str, s) / 2;
  if (align === "right") x -= textWidth(str, s);
  x = round(x * 2) / 2;
  y = round(y * 2) / 2;
  function pass(color, edge, dy) {
    ctx.fillStyle = color;
    for (let i = 0; i < str.length; i++) {
      const rows = glyphs[str[i]];
      if (!rows) continue;
      for (const [a, b, w] of rows) {
        const left = x + (i * 6 + a) * s;
        ctx.fillRect(left - edge, y + b * s + dy - edge, w * s + (s >= 1.5 ? 0.5 : 0) + edge * 2, s + edge * 2);
      }
    }
  }
  if (shadow) pass(ink, outline, shadow);
  if (outline) pass(ink, outline, 0);
  pass(c, 0, 0);
}
function pixelSprite(rows, colors) {
  const spr = document.createElement("canvas");
  spr.width = max(...rows.map((row) => row.length));
  spr.height = rows.length;
  const g = spr.getContext("2d");
  rows.forEach((row, y) =>
    [...row].forEach((k, x) => {
      if (colors[k]) {
        g.fillStyle = colors[k];
        g.fillRect(x, y, 1, 1);
      }
    }),
  );
  return (x, y, size = 1) =>
    ctx.drawImage(
      spr,
      round(x - (spr.width * size) / 2),
      round(y - (spr.height * size) / 2),
      spr.width * size,
      spr.height * size,
    );
}
const gold = {
  k: ink,
  b: "#823124",
  r: "#db5917",
  o: "#ff9313",
  y: "#ffda20",
  l: "#fff478",
  w: "#fffef1",
  t: "#30daca",
  p: "#fa3552",
};
const handbells = bellColors.map((v, i) =>
  pixelSprite(
    [
      "......kkkk......",
      ".....kwyyok.....",
      "......kylk......",
      "......kork......",
      "....kkkyykkk....",
      "...kwwvvvvvdk...",
      "...kwvvvvvddk...",
      "..kwvvvwvvvddk..",
      "..kvvvwwwvvddk..",
      "..kvvvvwvvvddk..",
      ".kdvvvvvvvddddk.",
      "kwwvvvvvvvvvdddk",
      "kvdddkkyykkdddmk",
      ".kkmmkoyyokmmkk.",
      "...kkkkoorkkk...",
      "......kkkk......",
    ],
    { ...gold, v, d: ["#0aaa66", "#fc4840", "#0784fc", "#b421ea"][i], m: "#44265c" },
  ),
);
const bellIcon = pixelSprite(
  [
    "......kkkk......",
    ".....kylork.....",
    ".....kykkok.....",
    "....kkoyyrkk....",
    "...koylllyork...",
    "...kywwylyork...",
    "..koywlyyyorkk..",
    "..kyllyyyyoork..",
    "..kylyyyyyoork..",
    ".koyyyyyoorrbrk.",
    ".korrroorrbbbok.",
    "kyllyyyyyyyyoork",
    "koyyyoooooooorrk",
    ".kkkkkroorkkkkk.",
    "......kook......",
    ".......kk.......",
  ],
  gold,
);
const notePixels = [
  ".........kkk",
  ".......kklyk",
  ".....kkwlyok",
  "....kwlyyook",
  "....kylorkok",
  "....kyokkrok",
  "....kyok.kok",
  "....kyok.kkk",
  "..kkkyok....",
  ".kwwlyok....",
  "kyllyook....",
  "kyyoork.....",
  "koorrbk.....",
  ".kkkkk......",
];
const noteIcon = pixelSprite(notePixels, gold);
const discord = pixelSprite(notePixels, {
  ...gold,
  b: "#84094e",
  r: "#bc0052",
  o: "#fa0055",
  y: "#ff4764",
  l: "#ffa87d",
});
const heart = pixelSprite(
  [
    "..kkk...kkk..",
    ".krppk.krppk.",
    "krwwppkpppppk",
    "kpwpppppppprk",
    "kpppppppppprk",
    "krpppppppprrk",
    ".krpppppprrk.",
    "..krpppprrk..",
    "...krpprrk...",
    "....krrrk....",
    ".....krk.....",
    "......k......",
  ],
  { k: ink, p: "#ff2c4c", r: "#a40c47", w: "#ffecdb" },
);
const shoes = belles.map((b) =>
  pixelSprite(
    [
      "..kkkkkkk....",
      "..kwwwwpk....",
      ".kprrrrpkkk..",
      ".kppwwpppwkk.",
      "krrrpppwwwskk",
      "krrppppwwwssk",
      "ksssssssssssk",
      ".kkkkkkkkkkk.",
    ],
    { k: ink, w: white, p: b.scarf, r: b.shade, s: "#bdb7e6" },
  ),
);
const horn = pixelSprite(
  [
    "..............kkk.",
    "............kkyok.",
    "..kkkkkkkkkkoyylk.",
    ".kytwwtttkoyyyyok.",
    "kytwwttttkoyyyork.",
    "koyttttotkoyyoork.",
    "kbotddtdtkorroork.",
    ".kkkkkkkkkkkroork.",
    "....kok......kkbk.",
    "....krk........kk.",
    "....kkk...........",
  ],
  { ...gold, d: "#046484" },
);
function glove(x, y) {
  box(x - 5, y - 4, 10, 9, ink);
  box(x - 4, y - 3, 8, 7, "#b0a1d4", 1);
  box(x - 4, y - 3, 7, 5, white, 1);
  rect(x, y, 3, 1, "#d8cce9");
}
function belleBody(id, x, y, w, h) {
  if (id === 0) image("belle", 107, 15, 1038, 1225, x - w / 2, y - h / 2, w, h);
  else if (id === 8) image("stella", 142, 8, 963, 1239, x - w / 2, y - h / 2, w, h);
  else if (id === 9) image("tempo", 106, 14, 1030, 1231, x - w / 2, y - h / 2, w, h);
  else if (id >= 28) image("disco", id === 28 ? 50 : 786, 33, 710, 980, x - w / 2, y - h / 2, w, h);
  else if (id >= 20)
    image(
      id < 24 ? "halo" : "maestro",
      id % 2 ? 544 : 21,
      id % 4 < 2 ? 32 : 730,
      521,
      703,
      x - w / 2,
      y - h / 2,
      w,
      h,
    );
  else if (id >= 18) image("spring", id === 18 ? 19 : 789, 30, 730, 968, x - w / 2, y - h / 2, w, h);
  else if (id >= 4) {
    const sheet = id < 8 ? "quartet" : id < 14 ? "bloom" : "tide";
    const row = id < 8 ? id >= 6 : (id - 10) % 4 >= 2;
    image(sheet, id % 2 ? 544 : 18, row ? 733 : 37, 522, 685, x - w / 2, y - h / 2, w, h);
  } else image("choir", [0, 9, 598, 1178][id], 60, id === 1 ? 589 : 580, 796, x - w / 2, y - h / 2, w, h);
}
function drawFriend(id, x, y, t, face) {
  ctx.save();
  ctx.translate(round(x), round(y));
  ctx.scale(face, 1);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.translate(5, 0);
    ctx.rotate(sin(t * 21) * 0.48);
    for (let j = 2; j >= 0; j--) {
      const length = 10 - 2 * j;
      rect(0, j * 2 - 5, length + 1, 4, ink);
      rect(0, j * 2 - 4, length, 2, j === 0 ? white : "#afedff");
    }
    ctx.restore();
  }
  belleBody(id, 0, 0, 15, 18);
  ctx.restore();
}
function drawBelle(p, t, ghost = false) {
  const id = p.rival ?? save.belle;
  const belle = belles[id];
  const run = abs(p.vx) > 20,
    skating = p.ground?.kind === "staff" && run,
    air = !p.ground;
  const beat = sin(p.stride),
    fast = abs(p.vx) > 440,
    lean = p.dash > 0 ? 5 : fast ? 3 : run ? 1 : 0;
  ctx.save();
  ctx.translate(round(p.x), round(p.y));
  ctx.scale(p.face, 1);
  if (ghost) ctx.globalAlpha *= p.life * 2.35;
  if (p.hurt > 0 && !p.dash && !ghost) {
    // Mark recovery around the silhouette so the player stays visible in a crowd.
    glow(0, -20, 32, white, 0.57 * min(1, p.hurt * 5));
    for (let i = 0; i < 3; i++) {
      const a = t * 8 + (i * TAU) / 3,
        x = 29 * cos(a),
        y = -21 + 24 * sin(a),
        r = 4 * min(1, p.hurt * 5);
      star(x, y, r + 1, ink);
      star(x, y, r, i === 1 ? yellow : white);
    }
  }
  const bob = p.dive ? 4 : skating ? 2 : air ? 0 : run ? -round(abs(beat) * 3) : round(cos(t * 4));
  // The scarf tip follows Belle's stride and extends into the slipstream.
  const backwards = p.face !== p.aimFace;
  ctx.save();
  if (backwards) ctx.scale(-1, 1);
  for (let i = 0; i < (ghost ? 0 : 2); i++) {
    const len = (backwards ? 16 : p.dash > 0 ? 48 : fast ? 41 : run ? 30 : 22) - i * 6;
    for (let j = 0; j < len; j++) {
      const x = -9 - j,
        y = -19 + bob - i * 4 + round((2 + i) * sin(j * 0.31 - t * 14)) - (run ? j * 0.14 : -j * 0.25);
      const w = 5 - floor((j / len) * 3);
      rect(x, y - 1, 2, w + 2, ink);
      rect(x + 1, y, 1, w, i ? belle.shade : belle.scarf);
      if (!i) rect(x + 1, y, 1, 1, belle.color);
    }
  }
  ctx.restore();
  for (let i of [-1, 1]) {
    const x = i * (p.dive ? 7 : skating ? 12 : air ? 13 : run ? beat * 13 : 7),
      y = p.dive
        ? 0
        : skating
          ? i > 0
            ? 0
            : -3
          : air
            ? i > 0
              ? -1
              : -6
            : run
              ? min(0, -i * cos(p.stride) * 7)
              : 0;
    line(i * 4, -12 + bob, x - 2, y - 7, ink, 4);
    ctx.save();
    ctx.translate(round(x), round(y - 4));
    if (p.dive || skating) ctx.rotate(-0.14 * i);
    else if (air) ctx.rotate(i > 0 ? -0.48 : 0.65);
    else if (run) ctx.rotate(-i * beat * 0.26);
    shoes[id](0, 0, 1.2);
    ctx.restore();
  }
  ctx.translate(lean, bob);
  // Scarf and footwork follow travel. The bell and horn can face the other way.
  ctx.scale(p.aimFace * p.face, 1);
  if (!air && p.landing) ctx.scale(1 + p.landing, 1 - p.landing);
  glove(-15 - (air ? 2 : 0), -17 + (run ? beat * 4 : 0));
  ctx.save();
  ctx.rotate(
    p.dash ? 0.19 : air ? clamp(p.vy * 0.00036, -0.16, 0.18) : run ? 0.065 + 0.035 * beat : sin(t * 3.5) * 0.028,
  );
  belleBody(id, 0, -26, 33, 39);
  ctx.restore();
  ctx.translate(7, -17);
  ctx.rotate(p.angle || 0);
  horn(p.kick > 0 ? 7 : 10, 0, 1.16);
  glove(p.kick > 0 ? 5 : 7, 3);
  if (p.kick > 0.035) {
    glow(20, 0, 14, belle.color, 0.9);
    star(21, 0, 6, belle.color);
    star(21, 0, 4, white);
  }
  ctx.restore();
}
