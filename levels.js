"use strict";
const regions = [
  { name: "Chime Valley", boss: "Baron Tick", color: "#fff35e", light: "#99ff56" },
  { name: "Moonlit Grove", boss: "Madame Luna", color: "#6affed", light: "#43f2e6" },
  { name: "Brassworks", boss: "Major Brass", color: "#ffc252", light: "#ff922f" },
  { name: "Starfall Spire", boss: "The Hush King", color: "#ff94ec", light: "#cc94ff" },
];
// Each stretch specifies its set piece, the gap after it, and height in tiles.
// A star puts a collectible on the optional route through that stretch.
const stages = [
  [
    "Morning Glory",
    [
      ["start*", 2],
      ["stairs", 3, 1],
      ["gliss", 3],
      ["skyway", 2],
      ["charge", 2],
      ["orchard", 3],
      ["spring*", 3, 1],
      ["duet", 4, 2],
      ["choir", 2],
      ["canopy*", 3, 1],
      ["sprint", 2],
    ],
  ],
  [
    "Windmill Run",
    [
      ["wind", 3],
      ["canopy", 4, 1],
      ["bridge*", 5, 1],
      ["skyway", 3],
      ["crescendo", 4],
      ["lift", 4],
      ["stairs", 3, 2],
      ["bellhop*", 5],
      ["sprint", 4, 1],
      ["spikes", 3],
      ["wind*", 6],
      ["choir", 3, 1],
    ],
  ],
  [
    "Alarm Above",
    [
      ["duet*", 3],
      ["spikes", 4, 1],
      ["slalom", 3],
      ["spring*", 4],
      ["skyway", 4, 1],
      ["bridge", 4, 2],
      ["orchard*", 3],
      ["sprint", 2],
    ],
  ],
  [
    "Firefly Hollow",
    [
      ["orchard", 3],
      ["mushroom*", 4, 1],
      ["skyway", 4, 1],
      ["fade", 5],
      ["choir", 3, 1],
      ["cascade", 4],
      ["lift*", 5, 2],
      ["swarm", 4],
      ["canopy", 3, 1],
      ["fade*", 5],
      ["rain", 3],
      ["spring", 3, 1],
    ],
  ],
  [
    "Vanishing Trail",
    [
      ["fade", 5],
      ["swarm*", 3, 1],
      ["bridge", 5],
      ["gliss", 3],
      ["mushroom", 5, 2],
      ["bells", 4, 1],
      ["rain*", 4],
      ["skyway", 4],
      ["bounce", 6],
      ["fade", 4, 1],
      ["wind", 6, 2],
      ["mushroom*", 4],
      ["sprint", 4],
    ],
  ],
  [
    "Silk and Shadow",
    [
      ["bells*", 4, 1],
      ["rain", 4],
      ["fade", 5, 2],
      ["skyway", 3],
      ["swarm*", 5],
      ["crescendo", 4],
      ["spikes", 4, 1],
      ["bounce*", 5],
      ["duet", 2],
    ],
  ],
  [
    "Copper Express",
    [
      ["charge", 3],
      ["piston*", 4, 1],
      ["gears", 4],
      ["skyway", 4, 1],
      ["duet", 5, 1],
      ["rail*", 4, 2],
      ["laser", 4],
      ["slalom", 4],
      ["sprint", 5, 1],
      ["gears*", 4],
      ["lift", 5, 1],
      ["piston", 4],
      ["charge", 3],
    ],
  ],
  [
    "Overtime",
    [
      ["rail", 4, 1],
      ["laser", 4],
      ["press*", 4, 1],
      ["gliss", 3],
      ["spring", 5],
      ["piston", 4, 2],
      ["bells", 4, 1],
      ["gears", 5],
      ["switch*", 5, 1],
      ["skyway", 5, 1],
      ["press", 3],
      ["rail*", 5, 1],
      ["sprint", 5],
      ["laser", 3],
    ],
  ],
  [
    "Furnace Beat",
    [
      ["gears", 4],
      ["press*", 4, 1],
      ["cascade", 5],
      ["skyway", 3],
      ["laser", 5],
      ["switch*", 5, 1],
      ["sprint", 4],
      ["rail*", 4, 2],
      ["piston", 2],
    ],
  ],
  [
    "Cloud Cathedral",
    [
      ["wind", 6],
      ["bounce", 5, 1],
      ["stars*", 5],
      ["crescendo", 4],
      ["swarm", 5, 1],
      ["bridge", 6, 2],
      ["switch", 5],
      ["canopy*", 4, 1],
      ["skyway", 4, 1],
      ["rain", 5],
      ["lift", 5, 1],
      ["bells*", 5, 2],
      ["stars", 5],
      ["choir", 4],
    ],
  ],
  [
    "The Last Ascent",
    [
      ["switch", 5],
      ["fade", 5, 1],
      ["stars*", 6, 2],
      ["press", 4],
      ["swarm", 5, 1],
      ["rail", 5, 2],
      ["cascade", 5],
      ["bounce*", 6],
      ["wind", 6, 1],
      ["skyway", 4],
      ["laser", 5, 2],
      ["rain", 4],
      ["stairs", 4, 1],
      ["switch*", 5, 2],
      ["sprint", 5],
    ],
  ],
  [
    "Midnight Toll",
    [
      ["bells", 4],
      ["stars*", 5, 1],
      ["press", 4, 2],
      ["bounce", 5],
      ["rain*", 5, 1],
      ["gliss", 4],
      ["skyway", 4, 1],
      ["laser", 4],
      ["fade", 5, 2],
      ["switch*", 4, 1],
      ["choir", 2],
    ],
  ],
];
const races = [
  {
    name: "Citrus Coast",
    rival: 7,
    path: [
      ["gliss*", 3],
      ["charge", 3],
      ["slalom", 4, 1],
      ["skyway", 3],
      ["canopy*", 4],
      ["sprint", 4, 1],
      ["cascade", 3],
      ["duet", 3],
      ["crescendo*", 3],
    ],
  },
  {
    name: "Neon Narrows",
    rival: 6,
    path: [
      ["slalom", 3],
      ["mushroom*", 4, 1],
      ["gliss", 4],
      ["fade", 4],
      ["crescendo*", 4, 2],
      ["skyway", 5],
      ["rain", 3],
      ["cascade*", 4],
      ["swarm", 3, 1],
      ["sprint", 3],
    ],
  },
  {
    name: "Boiler Bend",
    rival: 4,
    path: [
      ["charge", 3],
      ["cascade*", 4, 1],
      ["piston", 4],
      ["rail", 4],
      ["gliss*", 5],
      ["skyway", 4, 1],
      ["laser", 3],
      ["slalom*", 5],
      ["press", 4],
      ["crescendo", 3, 1],
    ],
  },
  {
    name: "Aurora Pass",
    rival: 5,
    path: [
      ["crescendo*", 4],
      ["bounce", 4, 1],
      ["stars", 5],
      ["gliss", 4, 1],
      ["switch*", 4],
      ["cascade", 4, 1],
      ["wind", 4, 2],
      ["skyway", 5],
      ["slalom*", 4],
      ["fade", 5, 1],
      ["gliss", 4],
    ],
  },
];
// One continuous sprint. Every four stretches change the scenery and the
// instruments. The final two numbers put each bell on its intended racing line.
const bellRun = [
  ["overture*", 3, 0, 9.6, 0],
  ["choir", 3, 1, 4.4, 0.51],
  ["gliss", 4, 0, 13.5, 1.62],
  ["wind", 4, 1, 12, 1.48],
  ["orchard", 4, 0, 9.2, 0],
  ["swarm", 3, 1, 6.75, 0.15],
  ["cascade*", 4, 0, 17, 2.4],
  ["rain", 5, 1, 7, 4.77],
  ["piston", 4, 0, 9.68, 2.47],
  ["charge", 4, 1, 8.2, 2.25],
  ["slalom", 4, 2, 13, 0.94],
  ["gears*", 4, 0, 10.24, 4.33],
  ["bridge", 4, 1, 5.73, 2.02],
  ["skyway", 5, 0, 13, 0.28],
  ["crescendo", 4, 1, 21, 5.98],
  ["sprint", 3, 0, 17, 4.28],
];
// Each stage ends with two four-note phrases. Digits are scale steps on the
// four colored pads in the Bell Tower. The big bells use the same key colors.
const bridgeSongs = [
  "01232120",
  "02131230",
  "12023210",
  "31020213",
  "13202103",
  "21203120",
  "00231210",
  "20213102",
  "01203230",
  "31201023",
  "10231320",
  "01233210",
];
// Section, horizontal tile, height of the bell's base above the road.
// The quartet is independent of the three gold bells, including in old saves.
const quartets = [
  [
    [0, 10.65, 0],
    [1, 6, 0.27],
    [2, 13.5, 1.57],
    [4, 18.5, 4.05],
  ],
  [
    [1, 4.97, 0],
    [3, 13, 0.48],
    [6, 10.6, 4.65],
    [9, 11.8, 4.94],
  ],
  [
    [0, 6.3, 0],
    [1, 6.5, 3.84],
    [4, 14, 0.15],
    [6, 9.75, 3.96],
  ],
  [
    [0, 9.04, 0],
    [2, 13, 0.32],
    [5, 17, 2.35],
    [7, 5, 4.59],
  ],
  [
    [0, 8.9, 2],
    [1, 7, 0.08],
    [3, 10.7, 2],
    [6, 7, 4.69],
  ],
  [
    [0, 4.08, 2.36],
    [2, 14.72, 1.29],
    [4, 14.5, 0.11],
    [7, 9, 3.89],
  ],
  [
    [0, 11.5, 1.9],
    [2, 10.5, 4.24],
    [4, 11.4, 0.19],
    [7, 15.3, 4.48],
  ],
  [
    [0, 9.82, 2.08],
    [1, 5.55, 2.5],
    [4, 11.85, 0.59],
    [6, 14.7, 6.33],
  ],
  [
    [0, 9.1, 3.55],
    [1, 11.52, 3.36],
    [3, 13.85, 0.28],
    [5, 5.2, 3.88],
  ],
  [
    [0, 16.9, 1.99],
    [2, 7.3, 2.96],
    [4, 13.64, 0.54],
    [7, 14.28, 3],
  ],
  [
    [0, 6.75, 2.05],
    [1, 14.8, 2.39],
    [5, 7.8, 4.52],
    [7, 16, 2.03],
  ],
  [
    [0, 13.05, 2.47],
    [2, 12.35, 3.34],
    [4, 10.32, 2.25],
    [7, 14.8, 4.22],
  ],
];
// Height of the five-line staff under a runner's feet.
function railY(a, x) {
  const t = clamp((x - a.x) / a.w, 0, 1);
  return a.y + a.dy * t + a.dx * sin(PI * t);
}
const floorAt = (a, x) => (a.kind === "staff" || a.kind === "piano" ? railY(a, x) : a.y);
const stageID = (n) => 1 + floor(n / 3) + "-" + ((n % 3) + 1);
function buildLevel(index, race = null, special = "") {
  let region = floor(index / 3);
  const practice = special === "practice",
    festival = special === "run";
  const bossStage = index % 3 === 2;
  const level = {
    region,
    index,
    race,
    practice,
    festival,
    vault: special === "vault",
    bossStage: bossStage && special !== "vault",
    switches: [],
    platforms: [],
    enemies: [],
    items: [],
    sky: [],
    instruments: [],
    wilds: [],
    bridges: [],
    hazards: [],
    signs: [],
    props: [],
    checkpoints: [],
  };
  let x = 0,
    base = 300,
    medals = 0,
    section = 0,
    road;
  const X = (u) => x + u * 32,
    Y = (h) => base - h * 32;
  function platform(u, h, length, kind = "ledge", dx = 0, dy = 0) {
    const p = {
      x: X(u),
      y: Y(h),
      region,
      w: length * 32,
      kind,
      ox: X(u),
      oy: Y(h),
      dx: dx * 32,
      dy: dy * 32,
      phase: section * 1.85 + u,
      fall: 0,
    };
    level.platforms.push(p);
    return p;
  }
  function item(type, u, h, extra = {}) {
    level.items.push({ type, x: X(u), y: Y(h), ...extra });
  }
  function trail(u, h, n = 5, step = 1, arch = 0, rise = 0) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      item("note", u + i * step, h + sin(t * PI) * arch + t * rise);
    }
  }
  function enemy(type, u, h = 0, p = road) {
    const flying = type === "bat" || type === "wisp" || type === "ringer";
    const hp = { bat: 2, walk: 2, hop: 3, horn: 4, wisp: 3, ram: 5, ringer: 8 + region }[type];
    const ey = Y(h) - (flying ? 0 : 14);
    const ex = X(u);
    level.enemies.push({
      type,
      x: ex,
      y: ey,
      ox: ex,
      oy: ey,
      lo: max(ex - 96, p.ox + 18),
      hi: min(ex + 96, p.ox + p.w - 18),
      hp,
      full: hp,
      r: type === "ringer" ? 21 : type === "ram" ? 17 : 13,
      face: -1,
      t: 0,
      flash: 0,
      cd: type === "ringer" ? 0.58 : 0.43 + noise(ex) * 0.58,
      vx: 0,
      vy: 0,
      mode: 0,
    });
  }
  function hazard(type, u, h = 0, len = 1, dy = 0) {
    level.hazards.push({ type, x: X(u), y: Y(h), w: len * 32, dy: dy * 32, phase: u * 1.37 + section * 0.7 });
  }
  const padAt = (u) => item("spring", u, 0);
  const chord = (u, h) => item("chime", u, h);
  const bonus = (u, h = 0, power = ["trio", "echo", "bolt"][(section + region) % 3]) => item(power, u, h + 0.65);
  function check(u) {
    const cp = { x: X(u), y: base, id: level.checkpoints.length + 1, bell: 16 + region };
    level.checkpoints.push(cp);
  }
  function staff(u, h, v, end, depth) {
    const a = platform(u, h, v - u, "staff", depth, h - end);
    for (let i = 1; i < v - u; i += 1.3) item("note", u + i, (base - railY(a, X(u + i))) / 32 + 0.72);
    return a;
  }
  if (level.vault) return buildVault(level);
  // One screen with a ground line, a high perch and a moving target for each shot type.
  if (practice) {
    level.width = W;
    base = 274;
    road = platform(0, 0, W / 32, "ground");
    platform(2, 2.65, 3.25);
    platform(13, 2.65, 3.5);
    enemy("walk", 8.85);
    enemy("horn", 12.1);
    enemy("horn", 14.75, 2.65);
    enemy("wisp", 9.8, 4.05);
    enemy("walk", 17);
    return level;
  }
  // Clear air between the first two phrases of each course leaves room
  // for a Wild Bell and its wings, away from gold bells and landings.
  if (special !== "rush") {
    const scene = race ? 12 + region : index;
    const spots = [
      [697, 148],
      [713, 124],
      [713, 164],
      [1001, 164],
      [1401, 196],
      [1033, 148],
      [1001, 164],
      [1177, 148],
      [1049, 164],
      [1241, 164],
      [1065, 132],
      [1033, 164],
      [969, 164],
      [1001, 164],
      [1017, 164],
      [681, 220],
    ];
    const route = festival
      ? [
          [713, 164],
          [4489, 212],
          [8329, 164],
          [12233, 164],
        ]
      : [spots[scene]];
    level.wilds = route.map(([x, y], i) => ({
      x,
      y,
      id: wildId(festival ? i * 3 : scene),
      rung: false,
      caught: 0,
      best: 0,
    }));
  }
  const path = festival ? bellRun : race ? race.path : stages[index][1];
  for (section = 0; section < path.length; section++) {
    if (festival) region = floor(section / 4);
    const [raw, gap, alt = 0, bellX, bellY] = path[section],
      kind = raw.replace("*", "");
    const marked = raw.endsWith("*");
    base = 300 - alt * 32;
    const length = ["start", "sprint", "skyway", "gliss", "cascade", "crescendo"].includes(kind)
      ? 32
      : kind === "bounce"
        ? 26
        : 24;
    const medal = (u, h) => {
      if (marked) item("bell", u, h, { id: medals++ });
      else bonus(u, h - 0.65);
    };
    road = platform(0, 0, length, "ground");
    if (
      festival
        ? section > 0 && section % 4 === 0
        : section === floor(path.length / 3) || section === floor((path.length * 2) / 3)
    ) {
      check(1.8);
      bonus(3, 0, "heart");
    }
    if (section === 0 && index !== 0 && !["wind", "gears", "stars"].includes(kind)) bonus(4);
    const groundMob = region > 1 ? "ram" : region === 1 ? "hop" : "walk";
    const flier = region ? "wisp" : "bat";
    switch (kind) {
      case "gliss": {
        level.signs.push({ x: X(5.25), y: base, kind: "rail" });
        const high = staff(8, 2.5, 28, 3.65, 1.91);
        trail(6.4, 0.9, 3, 0.7, 0.1, 2.38);
        enemy(groundMob, 10);
        enemy(flier, 14, 4.5);
        enemy(groundMob, 20);
        enemy("horn", 26);
        bonus(16);
        medal(23, (base - railY(high, X(23))) / 32 + 0.98);
        if (region > 0) hazard("spike", 17, 0, 2.5);
        trail(28.5, 4.8, 5, 1.1, 0.98, 0.85);
        break;
      }
      case "slalom":
        item("speed", 4.5, 0.2);
        platform(6, 2.23, 3);
        staff(9, 2.23, 18, 3.6, -0.97);
        platform(20, 2.55, 3.5);
        chord(9.3, 1);
        enemy("walk", 13);
        enemy(groundMob, 15.75);
        enemy(flier, 19, 5.7);
        enemy("horn", 22);
        hazard("spike", 11, 0, 2.2);
        if (region === 2) hazard("jet", 18, 0, 1.4, 3);
        trail(6, 2.84, 3);
        trail(13.95, 0.82, 6);
        medal(20.6, 5.4);
        break;
      case "cascade":
        padAt(5.3);
        trail(6.1, 2, 5, 0.83, 0.68, 3.7);
        staff(10, 5.6, 21, 2.4, 1.36);
        staff(22, 2.73, 30, 4.5, 0.66);
        enemy(groundMob, 9);
        enemy(flier, 13.5, 3.5);
        enemy("ringer", 25, 4.1);
        enemy("horn", 29);
        hazard("spike", 14, 0, 3);
        if (region > 1) hazard("saw", 24, 0, 1, 2.8);
        bonus(12, 0, "trio");
        medal(27, 3.96);
        chord(18.5, 1.39);
        trail(22, 0.8, 7);
        break;
      case "crescendo":
        staff(6.4, 1.57, 18, 4.28, 0.73);
        platform(20, 4.74, 4.5);
        staff(24.6, 4.66, 31, 2.4, 0.61);
        trail(20, 5.4, 5);
        trail(6, 0.75, 5);
        medal(19.45, 5.87);
        enemy("bat", 10, 3.45);
        enemy("horn", 14);
        chord(15, 2);
        enemy(groundMob, 18.2);
        enemy("ram", 24);
        enemy(flier, 28, 4.4);
        item("speed", 21, 0.16);
        if (region) hazard("spike", 25.6, 0, 2.4);
        trail(22, 0.85, 8, 1, 2.55);
        break;
      case "overture":
        trail(4, 1.1, 5, 1, 1.65);
        platform(12.75, 4.6, 5.25);
        medal(15, 5.69);
        trail(11, 2.75, 4, 0.83, 0.52, 2.72);
        trail(16.5, 5.36, 5, 1.05, 0.63, -4.5);
        enemy("walk", 14);
        enemy("bat", 19, 3);
        bonus(19.25);
        break;
      case "start":
        level.signs.push(
          { x: 148, y: base, kind: "move" },
          { x: 534, y: base, kind: "jump" },
          { x: 899, y: base, kind: "dash" },
        );
        trail(6.7, 0.89, 5, 0.72, 0.15, 0.84);
        enemy("walk", 13.5);
        platform(11.75, 2.8, 4.5);
        trail(12.25, 3.55, 2);
        medal(14.75, 3.78);
        enemy("bat", 18, 4.25);
        platform(21, 2.2, 4);
        bonus(23, 2.2, "trio");
        trail(19.3, 1, 4, 0.65, 1.2, 2.2);
        enemy("walk", 26);
        enemy("walk", 30);
        chord(23.6, 1.12);
        break;
      case "skyway": {
        const route = [
          [1.6, 3.3, 4.8, 5.4, 4.5, 3.6],
          [2.2, 4.6, 3.5, 2.1, 4.8, 5.1],
          [1.65, 3.4, 2.3, 4.5, 3.2, 4.9],
          [2.1, 4.3, 6.4, 3.8, 5.6, 4.1],
        ][region];
        level.signs.push({ x: X(4.3), y: base, kind: "ride" });
        let last;
        route.forEach((h, i) => {
          const bell = { x: X(7 + i * 4), y: Y(h), step: i };
          if (last) last.next = bell;
          level.sky.push(bell);
          last = bell;
        });
        trail(5.7, 0.78, 5);
        trail(17, 0.8, 5, 1.25, 2.6);
        enemy(groundMob, 11);
        enemy("horn", 16);
        enemy("ringer", 22, 3.4);
        if (region) hazard("spike", 18.8, 0, 2.4);
        platform(25.5, route[5] - 1, 4.5);
        bonus(29, route[5] - 1);
        break;
      }
      case "stairs": {
        platform(4, 2, 4);
        platform(9.5, 3.7, 4);
        const top = platform(15, 5.4, 5);
        trail(4.5, 2.7, 4);
        trail(10, 4.4, 4);
        medal(18, 6.45);
        enemy("walk", 8);
        enemy(groundMob, 13);
        enemy("bat", 22, 3);
        enemy("walk", 16, 5.4, top);
        chord(18, 2.25);
        trail(16, 0.75, 5);
        break;
      }
      case "charge":
        item("speed", 4, 0.2);
        trail(5, 0.8, 9);
        enemy(groundMob, 10);
        enemy("walk", 14);
        enemy(groundMob, 18);
        platform(13, 3, 7);
        bonus(15, 3);
        trail(16, 3.8, 4);
        enemy(flier, 21, 4);
        chord(16, 1.5);
        break;
      case "orchard":
        platform(4, 2.5, 5);
        platform(13, 3, 4);
        platform(18, 5, 4);
        trail(4, 3.25, 5);
        trail(13.5, 3.8, 4);
        enemy("hop", 7);
        enemy("walk", 15);
        enemy("bat", 17, 5);
        chord(11, 2);
        medal(20, 6);
        bonus(21, 0, "heart");
        break;
      case "spring":
        padAt(6);
        trail(6, 1.2, 7, 0.78, 1.36, 5.35);
        platform(9, 4.8, 6);
        medal(12, 6.45);
        enemy(groundMob, 10);
        enemy("bat", 16, 3);
        enemy("horn", 21);
        platform(17, 2.4, 4);
        trail(16, 4.8, 6, 1, 0, -2);
        break;
      case "duet":
        platform(6, 2.2, 4);
        platform(15, 2.2, 4);
        enemy("horn", 8);
        enemy("horn", 17);
        chord(12.5, 2.9);
        trail(7, 3, 6, 2, 1.3);
        enemy("bat", 19, 5.3);
        medal(12.5, 5.1);
        enemy(groundMob, 21);
        break;
      case "choir":
        enemy("walk", 6);
        enemy("hop", 9);
        enemy("walk", 13);
        enemy("horn", 19);
        chord(9, 1.35);
        chord(16, 1.65);
        platform(12, 3.5, 5);
        trail(6, 3, 6, 1.3, 1);
        trail(13, 4.2, 4);
        enemy("ringer", 21, 3);
        bonus(21, 0, "heart");
        break;
      case "canopy":
        platform(4, 2, 3);
        platform(9, 4, 4, "lift", 1.4);
        platform(15, 5, 7);
        trail(4.5, 2.8, 3);
        trail(8, 4.7, 5, 1, 1);
        medal(19, 6);
        enemy("bat", 12, 3);
        enemy("hop", 8);
        enemy(groundMob, 15);
        enemy("horn", 21);
        trail(15, 1, 6, 1, 1);
        break;
      case "sprint":
        item("speed", 4, 0.2);
        enemy("walk", 8);
        enemy("walk", 10);
        chord(12, 1.1);
        trail(6, 1, 7);
        hazard("spike", 15, 0, 2);
        trail(13, 1, 7, 1, 2);
        enemy("bat", 19, 3);
        enemy(groundMob, 22);
        enemy("walk", 25);
        enemy("horn", 29);
        chord(25, 1.5);
        trail(21, 0.75, 8);
        break;
      case "wind":
        hazard("wind", 6, 0, 3, 5.8);
        platform(11, 4.65, 5);
        platform(18, 3.2, 4);
        trail(7, 0.75, 6, 0.2, 0, 4.7);
        trail(10.5, 5.4, 6);
        medal(19, 4.3);
        enemy("bat", 14, 3);
        enemy(groundMob, 13);
        enemy("horn", 20);
        bonus(4);
        break;
      case "bridge": {
        platform(3, 2, 4);
        platform(10, 3.5, 4, "lift", 2.8);
        const p = platform(17, 4.1, 5);
        enemy("horn", 18, 4.1, p);
        medal(21, 5);
        trail(7, 3, 6, 1, 1.4, 1);
        trail(14, 0.8, 6);
        hazard("spike", 8, 0, 3);
        enemy("hop", 13);
        enemy("bat", 18, 2.5);
        break;
      }
      case "lift":
        platform(5, 2.8, 4, "lift", 0, 2.2);
        platform(12, 4.5, 4, "lift", 0, 1.2);
        platform(19, 3.45, 3);
        trail(6, 2, 5, 1, 1, 2);
        medal(14, 6.5);
        bonus(20, 3.45, "heart");
        enemy("walk", 6);
        enemy(flier, 11, 3);
        enemy("horn", 16);
        hazard("spike", 18, 0, 2);
        break;
      case "bellhop":
        padAt(5);
        chord(9, 4);
        chord(16, 2);
        platform(12, 5.3, 6);
        medal(15, 6.25);
        enemy("bat", 8, 3);
        enemy("hop", 14);
        enemy("hop", 18);
        enemy("ringer", 20, 3);
        trail(6, 4, 5, 1, 1, 1.8);
        padAt(21);
        break;
      case "spikes":
        hazard("spike", 6, 0, 3);
        hazard("spike", 15, 0, 4);
        trail(5, 1, 6, 1, 2);
        trail(14, 1, 7, 1, 2);
        platform(10, 2.5, 4);
        bonus(12, 2.5);
        enemy(flier, 10, 4);
        enemy("horn", 21);
        chord(13, 1.15);
        break;
      case "mushroom":
        padAt(5);
        platform(10, 5, 3, "fade");
        platform(16, 4.3, 3, "fade");
        medal(17.5, 5.4);
        trail(6, 3.6, 6, 1, 1.5, 2.2);
        enemy("hop", 10);
        enemy("hop", 14);
        enemy("wisp", 19, 3);
        padAt(21);
        hazard("spike", 15, 0, 3);
        break;
      case "fade":
        hazard("spike", 6, 0, 13);
        platform(5, 2.1, 3, "fade");
        platform(10.5, 3.3, 3, "fade");
        platform(16, 2.3, 3, "fade");
        trail(5.5, 3, 7, 2, 1.3);
        medal(12, 5.5);
        enemy("bat", 10, 5);
        enemy(flier, 20, 3);
        bonus(21);
        break;
      case "swarm":
        enemy("bat", 6, 3);
        enemy("bat", 9, 4);
        enemy("wisp", 12, 3.5);
        enemy("bat", 15, 5);
        enemy("ringer", 21, 2.5);
        chord(10, 2.4);
        platform(7, 2, 4);
        platform(13, 4.5, 5);
        trail(8, 2.75, 6, 1, 1, 2.5);
        medal(16, 5.5);
        bonus(19, 0, "trio");
        break;
      case "rain":
        hazard("rain", 5, 0, 14);
        platform(5, 2.6, 4);
        platform(12, 4.2, 4);
        platform(18, 2, 4);
        trail(6, 3.4, 6, 1.2, 1, 1.65);
        medal(14, 5.2);
        enemy("horn", 10);
        enemy("wisp", 16, 2.4);
        enemy(groundMob, 21);
        break;
      case "bells":
        chord(6, 1.1);
        chord(12, 1.6);
        chord(18, 1.2);
        enemy("ram", 9);
        enemy("hop", 14);
        enemy("horn", 18);
        platform(8, 3, 4);
        platform(14, 4, 4);
        trail(7, 3.8, 7, 1, 1, 1);
        medal(16, 5.2);
        enemy("bat", 11, 5.4);
        enemy(flier, 21, 4);
        break;
      case "bounce":
        padAt(6);
        hazard("spike", 7, 0, 14);
        platform(11, 3, 3, "lift", 2);
        platform(18, 4.5, 4, "fade");
        trail(6, 2, 7, 1, 2.9, 2);
        trail(13, 4, 5, 1, 1, 1.5);
        medal(20, 5.5);
        enemy("wisp", 13, 2.5);
        enemy("bat", 18, 3);
        padAt(23);
        break;
      case "piston":
        hazard("jet", 6, 0, 1.5, 3.2);
        hazard("jet", 12, 0, 1.5, 4);
        hazard("jet", 18, 0, 1.5, 3.4);
        platform(8, 2.4, 3);
        platform(14, 4, 3);
        medal(15.5, 5.1);
        enemy("horn", 10);
        enemy("ram", 21);
        trail(5, 1.5, 6, 1, 1.5, 1.5);
        trail(16, 5, 6, 1, 0, -4);
        break;
      case "gears":
        hazard("saw", 7, 0, 1, 4);
        hazard("saw", 16, 0, 1, 3);
        // Keep the opening lift in Furnace Beat clear of the ice over both saws.
        platform(10, index === 8 && section === 0 ? 3.5 : 2, 4, "lift", 0, 1.4);
        platform(18, 4, 4);
        medal(20, 5.1);
        enemy("walk", 6);
        enemy("ram", 13);
        enemy("horn", 21);
        trail(8, 1, 8, 1, 2);
        bonus(4);
        break;
      case "rail":
        hazard("spike", 5, 0, 15);
        platform(4, 1.8, 4, "lift", 2);
        platform(11, 3.2, 4, "lift", 2.2);
        platform(18, 4.6, 3, "lift", 1.4);
        trail(5, 2.75, 8, 1.7, 0.4, 2.5);
        medal(20, 5.65);
        enemy("bat", 9, 4);
        enemy("ringer", 15, 2.7);
        enemy("horn", 22);
        break;
      case "laser":
        hazard("laser", 7, 0, 1, 4.4);
        hazard("laser", 16, 0, 1, 5.3);
        platform(9, 2.5, 5);
        enemy("horn", 12);
        chord(11, 3.6);
        enemy("wisp", 19, 4);
        enemy("ram", 21);
        trail(5, 1, 5);
        trail(14, 1, 5);
        bonus(20, 0, "heart");
        break;
      case "press":
        hazard("saw", 6, 0, 1, 3);
        hazard("jet", 11, 0, 2, 4);
        hazard("saw", 18, 0, 1, 4);
        platform(8, 2.7, 3, "fade");
        platform(14, 4, 3, "fade");
        medal(15, 5.25);
        enemy("horn", 9);
        enemy("bat", 14, 3);
        enemy(groundMob, 21);
        trail(7, 3.6, 7, 1, 1, 0.7);
        break;
      case "switch":
        hazard("spike", 8, 0, 10);
        hazard("laser", 12, 0, 1, 4.5);
        platform(5, 2, 4, "fade");
        platform(11, 4.4, 4, "lift", 0, 1.1);
        platform(17, 2, 4, "fade");
        trail(6, 3, 7, 2.1, 2.8);
        medal(13, 6.3);
        enemy("bat", 9, 3);
        enemy("wisp", 20, 4);
        bonus(21);
        break;
      case "stars":
        hazard("wind", 5, 0, 2.5, 6);
        hazard("rain", 9, 0, 10);
        hazard("spike", 8, 0, 10);
        platform(10, 4.8, 3);
        platform(16, 3.2, 4, "fade");
        trail(6, 1, 6, 0.45, 0.5, 4.5);
        medal(11.5, 5.9);
        enemy("wisp", 14, 4);
        enemy("horn", 20);
        trail(13, 5.5, 6, 1, 0, -1.5);
        break;
    }
    function instrument(u, h, role) {
      const a = { x: X(u), y: Y(h) - 22, role, id: region * 4 + role, rung: false, cd: 0 };
      level.instruments.push(a);
      // Give the instrument a clear silhouette where it crosses a trail.
      level.items = level.items.filter((item) => item.type !== "note" || hypot(item.x - a.x, item.y - a.y) > 32);
    }
    if (festival) instrument(bellX, bellY, section % 4);
    else if (!race)
      quartets[index].forEach(([part, u, h], role) => {
        if (part === section) instrument(u, h, role);
      });
    // A sweep of notes sketches the next jump, including the change in elevation.
    const up = (path[section + 1]?.[2] || 0) - alt;
    const lift = gap >= 5 ? platform(length + gap / 2 - 1, 0.4 + up / 2, 2, "lift", 0, 0.7) : null;
    if (festival ? section % 4 >= 2 : !race && section >= path.length - 2) {
      const keys = [];
      for (let j = 0; j < 4; j++) {
        const f = j / 3;
        keys.push({
          x: X(length - 0.93 + (gap + 1.82) * f),
          y: Y(0.88 + sin(f * PI) * (gap >= 5 ? 2.52 : 1.93) + up * f),
          pitch: Number(bridgeSongs[festival ? region * 3 : index][(level.bridges.length % 2) * 4 + j]),
        });
      }
      level.bridges.push({ kind: "piano", x: X(length), y: base, w: gap * 32, dx: 0, dy: -up * 32, keys, lift });
    } else trail(length - 0.5, 1, gap + 2, 1, gap >= 5 ? 3 : 1.85, up);
    level.props.push(
      { x: X(section === 0 ? 0.35 : 2.7), y: base, id: section, region },
      { x: X(length - 1.4), y: base, id: section + 2, region },
    );
    x = X(length + gap);
  }
  base = 300;
  if (bossStage) {
    level.arena = x + 256;
    check(5);
    bonus(7, 0, "heart");
    platform(0, 0, 29, "ground");
    platform(10, 2.7, 3.4);
    platform(22.5, 2.7, 3.4);
    level.end = x + 834;
    level.width = x + 896;
  } else {
    platform(0, 0, 15, "ground");
    trail(1, 0.9, 6, 1, 1);
    level.end = X(10);
    level.width = X(15);
  }
  if (!race && !special) stageSwitches(level);
  return level;
}

// The bell, its dormant silhouettes and the live collision surfaces share
// coordinates. For lifts, travel is height. For ferries it is the crossing.
function addSwitch(level, id, x, y, start, deck, travel) {
  const bell = { id, x, y, parts: [], rung: false, lit: false };
  function part(x, y, w, dx = 0, dy = 0) {
    bell.parts.push({
      x,
      y,
      ox: x,
      oy: y,
      w,
      dx,
      dy,
      kind: "machine",
      region: level.region,
      switch: level.switches.length,
    });
  }
  if (id === 40) part(start, deck, 120, 0, -travel);
  if (id === 41) for (let j = 0; j < 3; j++) part(start + 110 * j, deck - j * travel, 102);
  if (id === 42) part(start, deck, 132, travel);
  if (id === 43) part(start, deck, travel);
  level.switches.push(bell);
  return bell;
}

function buildCrownRail(g) {
  const gate = g.gate;
  if (gate.rail) return;
  const rail = {
    kind: "staff",
    royal: true,
    x: gate.x + 110,
    y: gate.base - 78,
    w: 752,
    dx: -117,
    dy: -32,
    region: g.region,
  };
  gate.rail = rail;
  g.platforms.push(rail);
  // Leave a short run-in so that the jump from the arch lands before beat one.
  rail.played = 0;
  for (const [j, n] of [...bridgeSongs[g.index]].entries()) {
    const x = rail.x + 123 + j * 84;
    g.items.push({ type: "note", x, y: railY(rail, x) - 23, royal: true, pitch: Number(n) });
  }
}

// Place each set by the geometry of the course. The original ground route
// stays open. Ice covers real traps and the upper lanes cross the longer gaps.
function stageSwitches(level) {
  const cp = level.checkpoints[0],
    i = level.index;
  const gate = (level.gate = addSwitch(level, vaultId(i), cp.x, cp.y - 79));
  gate.base = cp.y;
  if (save.vaults & (1 << i)) buildCrownRail(level);
  // Bell x, bell y, platform left, platform top, travel.
  const routes = [
    [
      [185, 176, 239, 203, 102],
      [1592, 178, 1685, 213, 42],
      [5480, 166, 5672, 266, 197],
      [9618, 226, 9758, 283, 154],
    ],
    [
      [4796, 144, 4888, 207, 135],
      [7092, 206, 7220, 213, 48],
      [2265, 186, 2370, 197, 294],
      [8892, 213, 8966, 253, 459],
    ],
    [
      [241, 161, 298, 210, 130],
      [3800, 154, 3934, 193, 36],
      [5177, 166, 5310, 185, 256],
      [965, 189, 1020, 250, 448],
    ],
    [
      [1340, 154, 1400, 213, 153],
      [485, 166, 603, 203, 42],
      [3458, 176, 3534, 193, 301],
      [8640, 181, 8716, 280, 488],
    ],
    [
      [5170, 134, 5288, 219, 156],
      [1325, 202, 1415, 200, 46],
      [8191, 162, 8320, 194, 342],
      [124, 185, 173, 282, 486],
    ],
    [
      [409, 134, 538, 213, 132],
      [4216, 126, 4354, 221, 49],
      [6430, 173, 6524, 203, 286],
      [1884, 134, 1960, 218, 484],
    ],
    [
      [204, 188, 254, 245, 152],
      [4825, 139, 4882, 160, 35],
      [7771, 170, 7910, 197, 388],
      [927, 178, 1037, 250, 473],
    ],
    [
      [4722, 160, 4790, 184, 114],
      [7054, 192, 7247, 209, 40],
      [1377, 189, 1494, 228, 293],
      [9713, 192, 9742, 282, 473],
    ],
    [
      [4295, 159, 4380, 215, 147],
      [6375, 156, 6484, 196, 48],
      [2287, 149, 2370, 126, 405],
      [148, 207, 203, 282, 381],
    ],
    [
      [952, 165, 1004, 211, 153],
      [5573, 175, 5677, 178, 35],
      [388, 230, 632, 192, 296],
      [6040, 199, 6154, 281, 370],
    ],
    [
      [3222, 158, 3357, 223, 147],
      [9514, 214, 9635, 190, 36],
      [7285, 150, 7425, 211, 288],
      [110, 181, 235, 282, 374],
    ],
    [
      [204, 162, 309, 166, 102],
      [5148, 170, 5304, 189, 44],
      [2146, 109, 2363, 175, 317],
      [7033, 183, 7144, 282, 383],
    ],
  ];
  routes[i].forEach((args, j) => addSwitch(level, 40 + j, ...args));
  level.items = level.items.filter(
    (item) => item.type !== "note" || level.switches.every((b) => hypot(item.x - b.x, item.y - b.y) > 38),
  );
}

// One bar per crossing. Each has a safe stone landing on both banks.
// The direction of a flower staircase follows the height of the next bank.
function buildVault(level) {
  const scores = ["LBF", "FBLF", "ILFL", "BBL", "IFBI", "BLFIB", "LILI", "FILB", "ILBIF", "FLBF", "BFLFI", "LBIFL"];
  const score = scores[level.index];
  let x = 0,
    y = 300;
  function bank(width) {
    level.platforms.push({ x, y, w: width, region: level.region, kind: "ground" });
    x += width;
  }
  for (const [i, code] of [...score].entries()) {
    bank(i === 0 ? 260 : 202);
    const id = 40 + "LBFI".indexOf(code);
    const rise = y > 240;
    const next = rise ? ((i + level.index) % 2 ? 226 : 211) : i % 2 ? 276 : 300;
    const deck = id === 41 ? y - 25 : y;
    const travel = id === 40 ? y - next + 32 : id === 41 ? (y - next) / 2 : id === 42 ? 234 + level.region * 29 : 314;
    const bell = addSwitch(level, id, x - 64, y - 69, x - 3, deck, travel);
    if (id === 42) bell.parts[0].dy = next - y;
    const last = bell.parts.at(-1);
    const end = last.x + last.w + last.dx;
    if (id === 43) {
      level.hazards.push({
        type: ["spike", "saw", "jet", "laser"][level.region],
        x: x + 118,
        y: deck + 12,
        w: level.region === 1 ? 32 : 75,
        dy: 115,
        phase: i,
      });
    }
    for (const a of bell.parts) {
      for (let j = 1; j <= 3; j++)
        level.items.push({ type: "note", x: a.x + ((a.w + a.dx) * j) / 4, y: a.y + a.dy - 32 - 15 * (j % 2) });
    }
    x = end + (id === 40 ? 56 : id === 41 ? 20 : 0);
    if (id !== 43) y = next;
  }
  level.end = x + 118;
  level.goalY = y;
  bank(235);
  level.width = x;
  return level;
}
