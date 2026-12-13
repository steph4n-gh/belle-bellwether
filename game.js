"use strict";
const SAVE_KEY = "belle-bellwether.v1";
const save = {
  unlocked: 0,
  records: [],
  echoes: 0,
  wild: 0,
  vaults: 0,
  chime: [],
  races: [],
  sound: true,
  music: 80,
  sfx: 80,
  shake: true,
  auto: false,
  spaceFire: false,
  bindings: {},
  belle: 0,
  assist: false,
  finished: false,
};
try {
  const old = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (old && Array.isArray(old.records)) {
    Object.assign(save, old);
    for (const key of ["music", "sfx"]) {
      if (typeof save[key] === "boolean") save[key] = save[key] ? 80 : 0;
    }
    // Earlier saves used slot 5 for Stella. Store names so a new lineup keeps the same Belle.
    if (typeof old.belle === "string") save.belle = belles.findIndex((b) => b.name === old.belle);
    else if (old.belle === 4) save.belle = 8;
  }
} catch {}
const collection = () => save.records.reduce((n, r) => n + bellCount(r?.bells || 0), 0);
function instrumentCount(region) {
  const records = region == null ? save.records : save.records.slice(region * 3, region * 3 + 3);
  return records.reduce((n, r) => n + bellCount(r?.peal || 0), 0);
}
function homeBells(world) {
  return [24, 28, 32, 36].map((i) => i + world).filter((id) => save.wild & (1 << wildScene(id)));
}
const chimeBeat = 0.345;
function bellTuned(id) {
  return id < 20 || id >= 24 || instrumentCount(id - 20) === 12;
}
if (
  !Array.isArray(save.chime) ||
  save.chime.length > 8 ||
  !save.chime.every((id) => Number.isInteger(id) && instruments[id] && bellTuned(id))
)
  save.chime = [];
const raceWins = () => rivalRuns.filter((run, i) => save.races[i] && save.races[i] < run.time).length;
const unlocked = (id) =>
  id === 8
    ? collection() === 36
    : id === 9
      ? raceWins() === races.length
      : Number.isInteger(id) && id >= 0 && id < belles.length;
// Stella and Tempo can be earned in either order. Their number keys never move.
const roster = () => belles.map((_, i) => i).filter(unlocked);
if (!Number.isInteger(save.belle) || !unlocked(save.belle)) save.belle = 0;
const rowOf = (id) => floor(id / 10);
function setTrio(...choices) {
  // Keep the most recent pick from each row. Older duet saves get the
  // first Belle in the missing row without losing either previous choice.
  const order = [];
  for (const id of [...choices, save.belle, save.partner, save.third, 0, 10, 20]) {
    if (unlocked(id) && !order.some((pick) => rowOf(pick) === rowOf(id))) order.push(id);
  }
  [save.belle, save.partner, save.third] = order;
}
setTrio(
  save.belle,
  belles.findIndex((b) => b.name === save.partner),
  belles.findIndex((b) => b.name === save.third),
);
function persist() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...save,
        belle: belles[save.belle].name,
        partner: belles[save.partner].name,
        third: belles[save.third].name,
      }),
    );
  } catch {}
}
let mode = "load",
  game = null,
  time = 0;
const life = () => (save.assist ? 8 : 5);
const dashCooldown = 0.45;
const choirDuration = 4;
const rescueLine = 338;
const ballGravity = 1290;
function newPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    face: 1,
    lastDir: 1,
    aimFace: 1,
    lock: null,
    burst: 0,
    sequence: 0,
    lastShot: -1,
    dashBuffer: 0,
    launch: 0,
    takeoff: 0,
    ringBuffer: 0,
    landing: 0,
    hp: life(),
    ground: null,
    coyote: 0.11,
    jumps: 0,
    buffer: 0,
    angle: 0,
    stride: 0,
    cd: 0,
    kick: 0,
    dash: 0,
    dive: false,
    cool: 0,
    boost: 0,
    hurt: 0,
    stun: 0,
    power: "",
    powerTime: 0,
    safe: { x, y },
  };
}
function startStage(index, race = null, special = "") {
  const level = buildLevel(index, race, special);
  const origin = { x: level.practice ? 144 : 80, y: level.platforms[0].y };
  game = {
    ...level,
    outer: level.vault ? game : null,
    lights: 0,
    p: newPlayer(origin.x, origin.y),
    cp: origin,
    cam: 0,
    camY: 0,
    look: 196,
    elapsed: 0,
    t: 0,
    score: 0,
    combo: 0,
    soloAt: race || level.practice || level.vault || level.festival ? 0 : level.checkpoints[0].x + 488,
    chain: 0,
    charge: 35,
    notes: 0,
    bells: 0,
    peal: 0,
    parade: 0,
    skyTime: 0,
    nextCall: 1.32,
    calls: 0,
    toll: -10,
    wildTime: -10,
    chase: null,
    returning: [0, 1, 2, 3].map(homeBells),
    pets: [],
    choir: [],
    encore: 0,
    cast: choirOrder(level.region),
    shield: false,
    losses: 0,
    hits: 0,
    shake: 0,
    freeze: 0,
    flash: 0,
    tint: white,
    shots: [],
    sparks: [],
    waves: [],
    arcs: [],
    floats: [],
    ghosts: [],
    telegraphs: [],
    hostile: [],
    intro: race ? 0 : 2.05,
    countdown: race ? 2.099 : 0,
    toast: null,
    boss: null,
    cleared: false,
    dead: 0,
    finish: 0,
  };
  game.p.ground = level.platforms[0];
  if (level.vault) {
    game.intro = 0;
    game.charge = 42;
    flash(mint, 0.3);
    announce.textContent =
      vaultNames[index] + ". Ring each switch and land on its platform. Touch the crown to return.";
  }
  if (level.practice) {
    game.intro = 0;
    game.charge = 100;
    for (let i = 0; i < 2; i++) game.choir.push({ x: origin.x - 19 * (i + 1), y: origin.y - 46, id: i, cd: 0 });
  }
  if (mode !== "play") changeMode("play");
  if (race) {
    music.play(-1);
    music.fx("count");
  } else if (level.vault) music.play(15 + level.region);
  else if (level.festival) music.play(14);
  else if (special !== "rush") music.play(level.region, (index % 3) * 8);
}
function soundcheck() {
  startStage(3, null, "practice");
}
function startBellRun() {
  startStage(0, null, "run");
}
function startRace(n) {
  startStage(n * 3 + 1, races[n]);
}
function restart() {
  if (game.vault) returnFromVault();
  else if (game.festival) startBellRun();
  else if (game.practice) soundcheck();
  else if (game.rush) startRush();
  else startStage(game.index, game.race);
}
function startRush(previous) {
  startStage(previous ? previous.index + 3 : 2, null, "rush");
  const g = game;
  g.soloAt = 0;
  g.rush = previous ? previous.rush : [];
  g.intro = 0;
  g.elapsed = previous?.elapsed || 0;
  g.charge = previous ? previous.charge : 100;
  g.cam = g.arena;
  g.p.x = g.arena + 105;
  g.items = [];
  g.instruments = [];
  g.bridges = [];
  g.enemies = [];
  g.checkpoints = [];
  g.hazards = [];
  spawnBoss();
  if (previous) {
    g.p.hp = min(life(), previous.p.hp + 2);
    const healed = g.p.hp - previous.p.hp;
    toast("ROUND " + (g.region + 1) + (healed ? "   +" + healed + " HP" : "   FULL HP"), yellow, 1.65);
  } else toast("BOSS RUSH   /   ONE LIFE", yellow, 1.65);
}
function toast(message, color = yellow, duration = 1.45) {
  game.toast = { message, color, duration };
}
function floating(x, y, str, c = white) {
  game.floats.push({ x, y, str, c, life: 0.85 });
}
function burst(x, y, c, n = 10, v = 120, kind = "pixel") {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU,
      k = (0.28 + Math.random() * 0.8) * v;
    game.sparks.push({
      x,
      y,
      vx: cos(a) * k,
      vy: sin(a) * k - v * 0.18,
      c,
      kind,
      life: 0.25 + Math.random() * 0.38,
      r: 1 + floor(Math.random() * 3),
    });
  }
}
function wave(x, y, c, r = 42, duration = 0.35) {
  game.waves.push({ x, y, c, r, t: 0, duration });
}
function shake(power, freeze = 0) {
  game.shake = max(game.shake, power);
  game.freeze = max(game.freeze, freeze);
}
function flash(tint, intensity = 0.2) {
  game.flash = intensity;
  game.tint = tint;
}
function fxUpdate(dt) {
  const g = game;
  for (const s of g.sparks) {
    s.life -= dt;
    s.vy += 420 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  for (const f of g.floats) {
    f.life -= dt;
    f.y -= dt * 38;
  }
  for (const w of g.waves) w.t += dt;
  for (const a of g.ghosts) a.life -= dt;
  for (const a of g.arcs) a.life -= dt;
  if (g.rescue && (g.rescue.life -= dt) <= 0) g.rescue = null;
  g.sparks = g.sparks.filter((s) => s.life > 0);
  g.floats = g.floats.filter((f) => f.life > 0);
  g.waves = g.waves.filter((w) => w.t < w.duration);
  g.ghosts = g.ghosts.filter((a) => a.life > 0);
  g.arcs = g.arcs.filter((a) => a.life > 0);
  g.flash = max(0, g.flash - dt * 1.2);
  g.shake = max(0, g.shake - 22 * dt);
  if (g.toast && (g.toast.duration -= dt) < 0) g.toast = null;
}
function charge(n) {
  const g = game;
  if (g.charge < 100 && g.charge + n >= 100) {
    music.fx("ready");
    // The HUD shows the key for as long as the charge lasts. Keep the
    // announcement readable when a quartet or a power-up fills the meter.
    if (!g.toast) toast(g.practice || g.bells === 7 ? "CHOIR READY!" : "RING READY!", mint, 0.9);
  }
  g.charge = min(100, g.charge + n);
}
function points(n, x, y) {
  const g = game;
  g.combo = g.chain > 0 ? g.combo + 1 : 1;
  g.chain = 2.4;
  const score = n * min(5, g.combo);
  g.score += score;
  floating(x, y, "+" + score, g.combo >= 3 ? yellow : white);
}
function hurt(source, fall = false) {
  const g = game,
    p = g.p;
  if (g.practice || g.dead || g.finish || (!fall && (p.hurt > 0 || p.dash > 0))) return;
  if (g.vault) {
    burst(p.x, p.y - 16, mint, 10, 118, "star");
    Object.assign(p, p.safe, {
      vx: 0,
      vy: 0,
      stun: 0,
      cool: 0,
      hurt: 0.63,
      dash: 0,
      link: null,
      dive: false,
      boost: 0,
      ground: null,
      jumps: 0,
      coyote: 0.12,
      spring: false,
    });
    wave(p.x, p.y - 16, mint, 49);
    g.cam = clamp(p.x - g.look, 0, g.width - W);
    music.fx("boing");
    return;
  }
  if (g.shield && !fall) {
    g.shield = false;
    p.hurt = 1;
    wave(p.x, p.y - 16, mint, 68);
    burst(p.x, p.y - 16, mint, 16, 156, "star");
    music.fx("check");
    floating(p.x, p.y - 48, "BLOCK!", mint);
    return;
  }
  p.hp--;
  g.hits++;
  g.chain = g.combo = 0;
  p.hurt = save.assist ? 2.45 : 1.45;
  p.stun = 0.08;
  p.dash = p.launch = 0;
  p.dive = false;
  p.link = null;
  p.boost = 0;
  p.vx = p.x > source ? 145 : -145;
  p.vy = -218;
  p.ground = null;
  shake(4, 0.045);
  flash("#ff204d", 0.23);
  burst(p.x, p.y - 20, "#ff4f60", 14);
  if (p.hp <= 0) {
    g.dead = 1.2;
    music.fx("death");
    burst(p.x, p.y - 15, yellow, 28, 190, "star");
    return;
  }
  music.fx("ouch");
  if (fall) {
    const forward = held("right") || held("left");
    if (!forward) {
      Object.assign(p, p.safe, { vx: 0, vy: 0, stun: 0, jumps: 0, coyote: 0.12, spring: false });
      g.cam = clamp(p.x - 212, 0, g.width - W);
    } else {
      g.rescue = { x: p.x, y: p.y, life: 0.5 };
      // A fast fall can overshoot the rescue line by a full physics step.
      p.y = rescueLine;
      p.stun = p.cool = p.coyote = 0;
      p.vy = -748;
      p.vx = p.face * 327;
      p.jumps = 1;
      p.spring = true;
      p.hurt = max(p.hurt, 1.74);
      music.fx("boing");
      wave(p.x, p.y, mint, 74);
    }
  }
}
function respawn() {
  const g = game;
  g.p = newPlayer(g.cp.x, g.cp.y);
  g.p.hurt = 1.9;
  g.cam = clamp(g.p.x - 175, 0, g.width - W);
  g.camY = 0;
  g.shots = [];
  g.hostile = [];
  g.telegraphs = [];
  g.losses++;
  g.dead = 0;
  g.charge = max(45, g.charge);
  g.encore = 0;
  g.double = null;
  g.boss = null;
  for (const p of g.platforms) p.fall = 0;
  toast(g.cp.id ? "BACK AT THE CHIME" : "BACK IN TUNE");
  if (!g.race && !g.festival) music.play(g.region, (g.index % 3) * 8);
}
function complete() {
  const g = game;
  g.finish = 1.5;
  g.toll = g.skyTime;
  g.p.hurt = 0;
  g.hostile = [];
  g.telegraphs = [];
  g.shots = [];
  music.play(-1);
  // Compare the same precision as the recorded run, including an exact tie.
  if (g.race) g.elapsed = +g.elapsed.toFixed(5);
  music.fx(g.race && g.elapsed >= rivalRuns[g.region].time ? "check" : "win");
  music.fx("instrument", { id: 20 + g.region, pitch: 0, gain: 0.72 }, g.end);
  flash("#fffeda", 0.4);
  wave(g.p.x, g.p.y - 20, yellow, 430, 1.1);
  burst(g.p.x, g.p.y - 20, yellow, 50, 240, "star");
  if (g.race) {
    const hadTempo = unlocked(9);
    g.won = g.elapsed < rivalRuns[g.region].time;
    g.best = !save.races[g.region] || g.elapsed < save.races[g.region];
    if (g.best) save.races[g.region] = g.elapsed;
    g.unlockedTempo = !hadTempo && unlocked(9);
    persist();
    return;
  }
  if (g.festival) {
    const count = bellCount(g.peal);
    const best = save.bellRun;
    g.best = !best || count > best.count || (count === best.count && g.elapsed < best.time);
    if (g.best) save.bellRun = { count, time: g.elapsed };
    persist();
    return;
  }
  const count = bellCount(g.bells);
  const perfect = g.hits === 0;
  g.rank =
    count === 3 && perfect
      ? "S"
      : count === 3 || (count >= 2 && g.losses === 0)
        ? "A"
        : count || g.losses === 0
          ? "B"
          : "C";
  g.score += count * 1500 + max(0, round(10000 - g.elapsed * 70)) + (perfect ? 2500 : 0);
  const previous = save.records[g.index] || {};
  const hadStella = collection() === 36;
  const hadGreatBell = instrumentCount(g.region) === 12;
  g.best = !previous.score || g.score > previous.score;
  save.records[g.index] = {
    score: max(previous.score || 0, g.score),
    time: min(previous.time || Infinity, g.elapsed),
    bells: (previous.bells || 0) | g.bells,
    peal: (previous.peal || 0) | g.peal,
    rank: previous.rank && "SABC".indexOf(previous.rank) < "SABC".indexOf(g.rank) ? previous.rank : g.rank,
  };
  save.unlocked = max(save.unlocked, min(stages.length - 1, g.index + 1));
  if (g.index === stages.length - 1) save.finished = true;
  g.unlockedStella = !hadStella && collection() === 36;
  g.unlockedBell = !hadGreatBell && instrumentCount(g.region) === 12;
  persist();
}
function bellCount(mask) {
  let n = 0;
  for (; mask; mask >>>= 1) n += mask & 1;
  return n;
}
function ringSwitch(b) {
  if (b.rung) return;
  const g = game,
    color = switchColors[b.id - 40] || yellow;
  b.rung = true;
  b.start = g.t;
  g.toll = g.skyTime;
  music.fx("instrument", { id: b.id, pitch: 0 }, b.x);
  wave(b.x, b.y, color, 65);
  burst(b.x, b.y, color, 14, 132, "star");
  if (b === g.gate) {
    announce.textContent = vaultNames[g.index] + " is open. " + binding("down") + " to enter.";
    return;
  }
  if (b.id === 43) {
    const ice = b.parts[0];
    for (const h of g.hazards)
      if (h.type !== "wind" && h.x < ice.x + ice.w && h.x + h.w > ice.x) {
        h.frozen = true;
        h.active = h.warning = false;
        burst(h.x + h.w / 2, h.y - 13, mint, 15, 137, "star");
      }
  }
  if (!g.vault) g.score += 100;
  for (const [j, a] of b.parts.entries()) a.wake = g.t + j * 0.124;
}
function touchSwitches(x, y, r) {
  for (const b of game.switches) if (!b.rung && abs(x - b.x) < r && hypot(x - b.x, y - b.y) < r) ringSwitch(b);
}
// A crossing lights when Belle actually boards. Any leaf of a staircase counts.
function lightDeck(g, b) {
  b.lit = true;
  g.lights++;
  g.toll = g.skyTime;
  music.fx("instrument", { id: g.lights === g.switches.length ? 55 : 41, pitch: g.lights - 1, gain: 0.67 }, g.p.x);
  wave(g.p.x, g.p.y - 12, yellow, 59);
  burst(g.p.x, g.p.y - 10, yellow, 12, 109, "star");
  if (g.lights === g.switches.length) {
    flash("#ffdf39", 0.15);
    announce.textContent = "All platforms lit. Touch the crown on the right.";
  }
}
function returnFromVault(won = false) {
  const room = game;
  game = room.outer;
  const g = game,
    gate = g.gate,
    p = g.p;
  g.cast = choirOrder(g.region);
  // Leave the outdoor clock, shots, enemies and pickups exactly where they were.
  // Land in the doorway with a short grace period. Holding Down cannot loop.
  Object.assign(p, {
    x: gate.x + 12,
    y: gate.base,
    vx: 0,
    vy: 0,
    stun: 0,
    cool: 0,
    hurt: max(p.hurt, 1.4),
    dash: 0,
    link: null,
    dive: false,
    boost: 0,
    launch: 0,
    spring: false,
    jumps: 0,
    buffer: 0,
    dashBuffer: 0,
    ground: g.platforms.find((a) => a.kind === "ground" && a.x <= gate.x && a.x + a.w >= gate.x),
  });
  gate.blocked = true;
  g.cam = clamp(gate.x - 178, 0, g.width - W);
  g.camY = 0;
  if (mode !== "play") changeMode("play");
  music.play(g.region, (g.index % 3) * 8);
  wave(p.x, p.y - 16, yellow, 89);
  if (!won) return;
  save.vaults |= 1 << g.index;
  persist();
  if (!gate.claimed) {
    gate.claimed = true;
    g.score += 2500;
    floating(gate.x, gate.base - 63, "+2500", yellow);
    g.charge = 100;
    g.shield = true;
    p.hp = life();
    buildCrownRail(g);
  }
  g.toll = g.skyTime;
  gate.rail.start = g.t;
  music.fx("instrument", { id: 55, pitch: 0 });
  burst(p.x, p.y - 16, yellow, 33, 206, "star");
  flash(yellow, 0.25);
  toast("CROWN RAIL   " + bellCount(save.vaults) + "/12", yellow, 2.25);
  announce.textContent = "Crown Rail unlocked in " + stages[g.index][0] + ". Jump onto the gold staff.";
}
function atDoor(g) {
  const b = g.gate,
    p = g.p;
  // Allow a late tap as Belle runs past. On a return visit keep Down
  // available to drop through the rail just beyond the arch.
  const late = b.rung && !b.rail ? clamp(p.vx * 0.16, 0, 74) : 0;
  return p.x > b.x - 69 && p.x < b.x + 69 + late && p.y >= b.base - 143 && p.y <= b.base + 22;
}
function enteringDoor(g) {
  const b = g.gate;
  return b && !b.blocked && !g.boss && !g.cleared && (pressed("down") || held("down")) && atDoor(g);
}
function updateDoor(g) {
  const p = g.p,
    down = pressed("down") || held("down");
  if (g.vault) {
    if (p.ground?.kind === "machine") {
      const b = g.switches[p.ground.switch];
      if (!b.lit) lightDeck(g, b);
    }
    if (!down) g.leaveReady = true;
    if (g.leaveReady && down && p.x < 133 && p.y > 157) returnFromVault();
    else if (g.lights === g.switches.length && abs(p.x - g.end) < 55 && abs(p.y - g.goalY + 31) < 79)
      returnFromVault(true);
    return;
  }
  const gate = g.gate;
  if (!gate || g.boss || g.cleared) return;
  if (!down) gate.blocked = false;
  if (enteringDoor(g)) {
    if (!gate.rung) ringSwitch(gate);
    startStage(g.index, null, "vault");
  }
}
function updatePlatforms(dt) {
  const g = game,
    p = g.p;
  for (const b of g.switches)
    if (b.rung)
      for (const part of b.parts) {
        if (part.active || part.wake > g.t) continue;
        part.active = true;
        g.platforms.push(part);
        burst(part.x + part.w / 2, part.y, switchColors[b.id - 40], 8, 100, "star");
      }
  for (const a of g.platforms) {
    if (a.kind === "fade" && a.fall > 0) a.fall = max(0, a.fall - dt);
    let x, y;
    if (a.kind === "machine" && (a.dx || a.dy)) {
      // Ease into a short stop at both docks, with time to jump on at the start.
      // Leave time for a running jump after a long shot. Vault machinery
      // always waits for its first passenger, even if Belle stops to look.
      if (!a.depart) {
        if (p.ground !== a && (g.vault || g.t - a.wake < 0.69)) continue;
        a.depart = g.t;
      }
      const leg = g.vault ? (a.dx ? 1.05 : 0.76) : a.dx ? 1.46 : 1.08;
      const phase = mod(g.t - a.depart, 2 * (leg + 0.54));
      const t = clamp((abs(phase - leg - 0.54) - 0.27) / leg, 0, 1);
      const u = 0.5 + 0.5 * cos(PI * t);
      a.travel = u;
      x = a.ox + a.dx * u;
      y = a.oy + a.dy * u;
      a.lastX = a.x;
      a.lastY = a.y;
    } else if (a.kind === "lift") {
      x = a.ox + a.dx * sin(g.t * 1.7 + a.phase);
      y = a.oy + a.dy * sin(g.t * 1.8 + a.phase);
    } else continue;
    if (a === p.ground) {
      p.x += x - a.x;
      p.y += y - a.y;
    }
    a.x = x;
    a.y = y;
  }
}
// Ride only on a deliberate forward dash. Another jump or a reversal always wins.
function rideBells(g, p) {
  const b = p.link;
  const dx = b.x - p.x,
    dy = b.y + 17 - p.y;
  const distance = hypot(dx, dy);
  p.dash = 0.12;
  p.hurt = max(p.hurt, 0.2);
  p.jumps = 1;
  p.ground = null;
  p.coyote = p.cool = 0;
  if (distance > 8) {
    p.vx = (dx / distance) * 870;
    p.vy = (dy / distance) * 870;
    return;
  }
  b.taken = true;
  g.score += 75 * (b.step + 1);
  charge(5);
  burst(b.x, b.y, mint, 12, 108, "star");
  wave(b.x, b.y, mint, 49);
  music.fx("ride", b.step);
  p.link = b.next?.taken ? null : b.next;
  if (!p.link) {
    p.dash = 0;
    p.vx = 505;
    p.vy = -165;
    p.boost = 0.76;
    floating(p.x, p.y - 49, "ENCORE!", mint);
  }
}
function boostJump(p, dir, longJump) {
  p.boost = max(p.boost, longJump ? 0.84 : 0.58);
  p.vx = dir * (longJump ? 540 : 496);
  burst(p.x, p.y, belles[save.belle].color, 9, 115, "star");
  wave(p.x, p.y - 3, mint, 39, 0.23);
  music.fx("skip");
}
function updatePlayer(dt) {
  const g = game,
    p = g.p;
  for (const k of [
    "hurt",
    "stun",
    "dash",
    "cool",
    "cd",
    "kick",
    "boost",
    "launch",
    "takeoff",
    "ringBuffer",
    "buffer",
    "dashBuffer",
    "coyote",
    "powerTime",
    "landing",
  ])
    p[k] = max(0, p[k] - dt);
  if (p.powerTime === 0) p.power = "";
  const left = held("left") || pressed("left"),
    right = held("right") || pressed("right");
  if (pressed("right")) p.lastDir = 1;
  if (pressed("left")) p.lastDir = -1;
  const dir = right && left ? p.lastDir : +right - left;
  if (pressed("jump")) p.buffer = 0.15;
  if (pressed("dash")) p.dashBuffer = 0.14;
  if (dir && !p.dash && !p.stun) p.face = dir;
  if (p.buffer && held("down") && p.ground && p.ground.kind !== "ground") {
    p.ground = null;
    p.y += 5;
    p.buffer = p.coyote = 0;
    p.vy = 184;
  }
  if (pressed("ring")) p.ringBuffer = 0.18;
  if (p.ringBuffer && !p.stun && !g.boss?.guard && !g.boss?.intro) {
    if (g.charge >= 100) {
      p.ringBuffer = 0;
      g.charge = 0;
      resonate(p.x, p.y - 16, 415, 13, true);
      touchBells(p.x, p.y - 16, 415);
      g.toll = g.skyTime;
      for (const a of g.wilds) if (hypot(p.x - a.x, p.y - 16 - a.y) < 415) ringWild(a);
      for (const a of g.instruments) if (hypot(p.x - a.x, p.y - a.y - 16) < 415) ringInstrument(a);
      p.hurt = max(p.hurt, 0.68);
      if (g.practice || g.bells === 7) {
        g.encore = choirDuration;
        p.cool = 0;
        p.jumps = min(1, p.jumps);
        music.fx("encore");
        toast("FULL CHOIR!", yellow, 1.4);
      }
    } else if (pressed("ring")) toast(g.practice ? "RECHARGING" : "GATHER NOTES TO CHARGE", mint, 0.9);
  }
  if (p.link && (p.buffer || dir < 0)) {
    p.link = null;
    p.dash = p.dashBuffer = 0;
    p.vy = 0;
    if (dir) p.face = dir;
  }
  if (p.dashBuffer && !p.cool && !p.stun && !p.link) {
    p.dashBuffer = 0;
    p.dive = !p.ground && held("down") && !p.buffer;
    p.cool = g.encore ? dashCooldown * 0.5 : dashCooldown;
    if (g.encore) p.jumps = min(1, p.jumps);
    p.hurt = max(p.hurt, 0.225);
    p.dashID = g.t;
    if (belles[save.belle].shot === "tempo") {
      g.double = { x: p.x, y: p.y - 21, life: 1.45, cd: 0, face: p.face };
      music.fx("doubleUp");
    } else if (belles[save.belle].shot === "claw") {
      const a = p.dive ? PI / 2 : p.face < 0 ? PI : 0;
      for (const offset of [-0.31, 0, 0.31]) projectile("claw", p.x, p.y - 17, a + offset, 1140, 1, 8);
      music.fx("pounce");
    }
    // Roll jump into dash in either order. Keep the rising arc and the air jump.
    if (p.takeoff && p.vy < 0 && dir && held("jump") && !p.buffer && !p.dive) {
      boostJump(p, dir, true);
    } else {
      p.dash = p.dive ? 0.42 : 0.135;
      p.launch = p.dive ? 0 : 0.25;
      p.vy = 0;
      p.vx = p.dive ? dir * 245 : p.face * 900;
      if (!p.dive && p.face > 0 && !p.buffer)
        p.link = g.sky.find((b) => !b.taken && b.x > p.x - 20 && b.x < p.x + 188 && abs(b.y - p.y + 17) < 96);
      if (!p.buffer) music.fx("dash");
      wave(p.x, p.y - 16, mint, 32, 0.24);
    }
  }
  // Jump can leave a dash immediately, even on the same input frame.
  if (p.dash && !p.dive && ((p.buffer && p.jumps < 2) || (p.dash < 0.11 && dir * p.face < 0))) {
    p.dash = 0;
    if (dir) p.face = dir;
  }
  // Grant a jump a few frames early at the floor, preserving the next air jump.
  const landing =
    p.buffer &&
    p.vy > 0 &&
    !p.ground &&
    !held("down") &&
    g.platforms.some(
      (a) =>
        (!a.fall || a.fall >= 1.75) &&
        p.x >= a.x - 7 &&
        p.x <= a.x + a.w + 7 &&
        p.y <= floorAt(a, p.x) &&
        floorAt(a, p.x) - p.y <= min(18, p.vy * 0.045),
    );
  if (!p.stun && !p.dash && p.buffer && (p.ground || landing || p.coyote || p.jumps < 2)) {
    const second = !p.ground && !landing && !p.coyote;
    const skip = (p.landing || landing) && dir * p.vx > 320;
    const longJump = (p.launch || p.ground?.kind === "staff") && dir * p.vx > 0;
    if (second) {
      p.jumps = 2;
      wave(p.x, p.y - 5, white, 27, 0.27);
      burst(p.x, p.y, mint, 10, 75, "star");
      if (belles[save.belle].shot === "storm") {
        const e = target(p.x, p.y);
        if (e && !e.intro) {
          g.arcs.push({ x: e.x - 8, y: g.camY, x2: e.x, y2: e.y, life: 0.2 });
          wave(e.x, e.y, yellow, 55);
          hitEnemy(e, 3);
          music.fx("thunder", 0, e.x);
        }
      }
    } else {
      p.jumps = 1;
      burst(p.x, p.y, "#fffce0", 7, 70);
    }
    if (longJump || skip) boostJump(p, dir, longJump);
    else music.fx(second ? "double" : "jump");
    if (belles[save.belle].shot === "ball") {
      projectile("ball", p.x, p.y - 11, PI / 2 - p.face * 0.61, 633, 1, 7);
    }
    p.takeoff = 0.07;
    p.launch = p.landing = 0;
    p.vy = second ? -533 : -574;
    p.spring = false;
    p.ground = null;
    p.coyote = p.buffer = 0;
  }
  if (p.dash) {
    if (!g.ghosts.length || g.ghosts.at(-1).life < 0.144) g.ghosts.push({ ...p, life: 0.17 });
    if (p.link) rideBells(g, p);
    else if (p.dive) {
      p.vy = 1060;
      p.vx = ease(p.vx, dir * 260, dt * 5400);
      if (dir) p.face = dir;
    } else p.vy = 0;
  } else {
    if (!p.stun) {
      // Fast takeoff, a short run-up to top speed and sharp brakes even in the air.
      const forward = dir * p.vx;
      if (forward <= 0) {
        p.launch = 0;
        if (p.boost < 0.9) p.boost = 0;
      }
      const speed = p.ground?.kind === "staff" ? 604 : p.boost ? 492 : 402;
      p.vx = clamp(p.vx, -speed - 62, speed + 62);
      if (dir && abs(p.vx) < 74) p.vx = 118 * dir;
      const accel = !dir
        ? 10800
        : forward < 0
          ? 11700
          : forward > speed
            ? 560
            : speed === 604
              ? 3900
              : !p.boost && forward >= 344
                ? 150
                : p.ground
                  ? 5180
                  : 4610;
      p.vx = ease(p.vx, dir * speed, accel * dt);
    }
    if (!held("jump") && p.vy < -340 && !p.spring) p.vy = ease(p.vy, -340, 9800 * dt);
    const drop = held("down") && p.vy >= -45;
    const gravity = drop ? 5050 : abs(p.vy) < 78 && held("jump") ? 1180 : p.vy < 0 ? 1560 : 2120;
    p.vy = min(drop ? 955 : 805, p.vy + dt * gravity);
  }
  const oldY = p.y,
    oldX = p.x,
    previous = p.ground;
  p.x = clamp(p.x + p.vx * dt, g.boss || g.cleared ? g.arena + 16 : 13, g.width - 15);
  // Keep a running passenger on a vault lift or ferry until the dock
  // meets it. Jump, dash and drop-through all leave the deck immediately.
  if (g.vault && previous?.travel != null && !p.dash) {
    const edge = previous.x + (p.vx > 0 ? previous.w - 12 : 12);
    if ((p.vx > 0 && previous.travel < 0.96 && p.x > edge) || (p.vx < 0 && previous.travel > 0.04 && p.x < edge)) {
      p.x = edge;
      p.vx = 0;
    }
  }
  p.y += p.vy * dt;
  if (p.y < -68) {
    p.y = -68;
    p.vy = max(0, p.vy);
  }
  if (p.vy >= 0) p.spring = false;
  p.ground = null;
  for (const a of g.platforms) {
    if (p.x < a.x - 7 || p.x > a.x + a.w + 7 || (a.fall > 0 && a.fall < 1.75)) continue;
    // Remember the last safe patch even when the upper route never touches down.
    if (a.kind === "ground" && p.x > a.x + 18 && p.x < a.x + a.w - 18 && p.y <= a.y + 1) {
      const x = clamp(p.x, a.x + 92, a.x + a.w - 92);
      const risk = g.hazards.some(
        (h) => !h.frozen && h.type !== "rain" && h.type !== "wind" && x > h.x - 24 && x < h.x + h.w + 24,
      );
      if (!risk) p.safe = { x, y: a.y };
    }
    const rail = a.kind === "staff";
    const y = floorAt(a, p.x);
    const lip =
      a.kind === "ground" ? (p.dash ? 76 : p.boost && abs(p.vx) > 430 ? 52 : 21) : a.kind === "lift" ? 2 : 0.6;
    if (a.kind === "ground" && !p.link && oldY > y + lip) {
      // Keep Belle visible against the side of a cliff until a jump clears the lip.
      if (oldX < a.x - 7) p.x = a.x - 7.01;
      else if (oldX > a.x + a.w + 7) p.x = a.x + a.w + 7.01;
    }
    if (
      !p.link &&
      p.vy >= 0 &&
      (((rail || a.kind === "piano") && previous === a) ||
        (oldY <= (a !== previous && a.lastY != null ? a.lastY : floorAt(a, oldX)) + lip && p.y >= y))
    ) {
      if (rail && previous !== a) {
        music.fx("rail");
        p.cool = 0;
        burst(p.x, y, mint, 8, 103, "star");
      }
      if (p.vy > 360 && !p.dive) {
        p.landing = 0.12;
        music.fx("land", p.vy);
        burst(p.x, y, "#ffefc2", 6, 67);
        if (p.vy > 600) shake(1.3);
      }
      if (p.vy > 360 && belles[save.belle].shot === "drum") {
        for (const side of [-1, 1]) {
          const beat = projectile("drum", p.x, y - 13, side < 0 ? PI : 0, 727, p.dive ? 5 : 3, 17);
          beat.fast = true;
          beat.life = 0.35;
        }
        music.fx("downbeat");
      }
      p.y = y;
      p.vy = 0;
      p.jumps = 0;
      p.coyote = 0.135;
      p.ground = a;
      if (a.kind === "fade" && !a.fall) a.fall = 2.3;
    }
  }
  if (p.dive && p.ground) {
    p.dive = false;
    p.dash = 0;
    p.hurt = max(p.hurt, 0.24);
    p.landing = 0.16;
    p.cool = max(0.15, p.cool);
    resonate(p.x, p.y - 10, 115, 4, false, true);
    burst(p.x, p.y - 7, belles[save.belle].color, 19, 190, "star");
    if (p.buffer || held("jump")) {
      p.ground = null;
      p.jumps = 1;
      p.coyote = p.buffer = 0;
      p.vy = -653;
      p.vx = dir * 497;
      p.boost = max(0.67, p.boost);
      p.spring = true;
    }
  }
  if (previous?.kind === "staff" && !p.ground && !p.link && p.vx > 330 && !held("down")) {
    p.dash = 0;
    p.vy = -441;
    p.spring = true;
    p.boost = max(p.boost, 0.7);
    p.cool = 0;
    p.jumps = 1;
    music.fx("skip");
    wave(p.x, p.y, mint, 38, 0.26);
  }
  if (p.ground) {
    p.stride += abs(p.vx) * dt * 0.058;
    if (p.ground.kind === "staff" && abs(p.vx) > 280) {
      if (Math.random() < dt * 55) burst(p.x - p.face * 11, p.y - 4, mint, 1, 53, "star");
    } else if (abs(p.vx) > 215 && Math.random() < dt * 14) burst(p.x - p.face * 8, p.y - 2, "#fffdd7", 1, 45);
  } else if (!p.coyote && p.jumps === 0) p.jumps = 1;
  if (p.y > rescueLine) {
    hurt(0, true);
    return;
  }
  updateAim(dt);
  for (const cp of g.checkpoints) {
    if (cp.x > g.cp.x && (p.x >= cp.x || (cp.id === 1 && enteringDoor(g)))) {
      g.cp = cp;
      p.safe = cp;
      p.hp = min(life(), p.hp + 1);
      const path = g.race && rivalRuns[g.region].points;
      const i = path?.findIndex((x, j) => j % 2 === 0 && x >= cp.x);
      if (i > 0) {
        const split = (i / 2 - 1 + (cp.x - path[i - 2]) / (path[i] - path[i - 2])) / 20 - g.elapsed;
        toast(
          abs(split) < 0.03 ? "NECK AND NECK!" : abs(split).toFixed(2) + " S " + (split > 0 ? "AHEAD" : "BEHIND"),
          split >= 0 ? mint : yellow,
        );
      } else if (g.festival) toast(regions[cp.id].name, regions[cp.id].color);
      else toast("CHECKPOINT", yellow);
      g.toast.checkpoint = true;
      cp.rang = g.t;
      cp.step = 0;
      g.toll = g.skyTime;
      if (!save.chime.length) music.fx("instrument", { id: cp.bell, pitch: 0, check: true }, cp.x);
      burst(cp.x, cp.y - 42, yellow, 15, 135, "star");
    }
  }
  // Use game time so a pause holds the saved melody at the current note.
  const cp = g.cp;
  if (cp.step < save.chime.length && g.t - cp.rang >= cp.step * chimeBeat) {
    music.fx("instrument", { id: save.chime[cp.step], pitch: 0, gain: 0.8, check: !cp.step, pan: 0 });
    cp.step++;
  }
  if (g.festival) {
    g.region = 0;
    for (const cp of g.checkpoints) if (p.x >= cp.x - 64) g.region++;
  }
  if (g.bossStage && !g.boss && !g.cleared && p.x > g.arena + 33) spawnBoss();
  if (!g.practice && !g.vault && !g.rush && (!g.bossStage || g.cleared) && p.x >= g.end - 23) complete();
}
function updateItems(dt) {
  const g = game,
    p = g.p;
  for (const a of g.items) {
    if (a.taken || abs(a.x - p.x) > 460) continue;
    if (a.cd > 0) a.cd = max(0, a.cd - dt);
    const dx = p.x - a.x,
      dy = p.y - 18 - a.y;
    if (a.type === "note" && !a.royal && dx * dx + dy * dy < (64 + g.choir.length * 11) ** 2) {
      a.x += dx * dt * 14;
      a.y += dy * dt * 14;
    }
    if (a.type === "spring" || a.type === "speed") {
      if (!a.cd && abs(dx) < 21 && abs(p.y - a.y) < 13 && p.vy >= 0) {
        a.cd = 0.38;
        if (a.type === "spring") {
          p.vy = -836;
          p.ground = null;
          p.spring = true;
          p.jumps = 1;
          p.coyote = 0;
          p.dash = 0;
          music.fx("boing");
          wave(a.x, a.y, white);
        } else {
          p.boost = 1.95;
          p.vx = 520;
          music.fx("dash");
          burst(a.x, a.y, mint, 12);
        }
      }
      continue;
    }
    if (a.type === "chime") {
      if (abs(dx) < 25 && abs(dy) < 30 && !a.cd) strikeChime(a);
      continue;
    }
    if (a.type === "bell" ? hypot(dx, dy) > 42 : abs(dx) > 22 || abs(dy) > 27) continue;
    if (a.type === "heart" && p.hp >= life()) continue;
    a.taken = true;
    if (a.type === "note") {
      g.score += a.royal ? 50 : 25;
      g.notes++;
      charge(a.royal ? 8 : 4);
      if (a.royal) {
        const rail = g.gate.rail;
        music.fx("keyBell", { step: a.pitch }, a.x);
        wave(a.x, a.y, bellColors[a.pitch], 32, 0.28);
        if (++rail.played === 8) {
          rail.finale = g.toll = g.skyTime;
          resonate(a.x, a.y, 365, 9, false);
          touchBells(a.x, a.y, 365);
          floating(p.x, p.y - 52, "BRAVO!", yellow);
        }
      } else music.fx("note");
      burst(a.x, a.y, yellow, 4, 72, "star");
    } else if (a.type === "bell") {
      g.bells |= 1 << a.id;
      g.toll = g.skyTime;
      if (g.race) {
        p.boost = 1.75;
        p.hurt = max(p.hurt, 0.4);
      }
      p.cool = 0;
      p.jumps = min(1, p.jumps);
      g.choir.push({ x: a.x, y: a.y, bell: a.id, id: g.choir.length, cd: 0.25 });
      charge(26);
      music.fx("bell");
      wave(a.x, a.y, yellow, 72);
      burst(a.x, a.y, yellow, 24, 165, "star");
      floating(a.x, a.y - 43, g.choir.length + " / 3", yellow);
      if (g.race) toast("TURBO BELL!", mint, 0.68);
      else if (g.choir.length === 1) toast("DUET!  " + belles[save.partner].name + " JOINS IN", yellow);
      else if (g.choir.length === 2) toast("TRIO!  " + belles[save.third].name + " JOINS IN", mint);
      if (g.bells === 7) {
        g.shield = true;
        toast("BELL SHIELD!  RING FOR CHOIR", mint, 2.3);
        wave(p.x, p.y - 18, mint, 160, 0.58);
      }
    } else if (a.type === "heart") {
      p.hp = min(life(), p.hp + 2);
      music.fx("power");
      floating(a.x, a.y - 18, "+HP", "#ff809e");
    } else {
      p.power = a.type;
      p.powerTime = 11;
      p.cd = 0;
      music.fx("power");
      toast({ trio: "TRIPLE CHORD", echo: "SEEKING ECHO", bolt: "PIERCING BOLT" }[a.type], mint);
      burst(a.x, a.y, mint, 15, 140, "star");
    }
  }
}
// The first bell you actually collect brings in your partner, even if you skipped a bell.
function choirOrder(region) {
  const others = roster().filter((id) => id !== save.belle && id !== save.partner && id !== save.third);
  const start = (save.belle + region * 3) % others.length;
  return [save.belle, save.partner, save.third, ...others.slice(start), ...others.slice(0, start)];
}
const friendID = (id) => game.cast[id + 1];
function orbit(g, id) {
  const ring = id < 7 ? 0 : id < 17 ? 1 : 2;
  const first = [0, 7, 17][ring],
    n = [7, 10, g.cast.length - 18][ring],
    r = [53, 87, 121][ring];
  const a = g.t * [3.3, -2.25, 1.66][ring] + (TAU * (id - first)) / n;
  return { x: g.p.x + cos(a) * r, y: g.p.y - 25 + sin(a) * r * 0.72 };
}
function updateChoir(dt) {
  const g = game,
    p = g.p;
  function sing(f, lock, color, cooldown) {
    f.cd = max(0, f.cd - dt);
    if (f.cd || !lock || lock.intro > 0) return false;
    if (f.id === 0 || f.id === 1) {
      // The two chosen partners fire their own attacks.
      fireVolley(f, lock);
    } else {
      const a = atan2(lock.y - f.y, lock.x - f.x);
      const note = projectile("", f.x, f.y, a, 720, 1, 4, lock);
      note.power = "choir";
      note.life = 1.05;
      note.color = color;
    }
    f.cd = cooldown;
    wave(f.x, f.y, white, 16, 0.18);
    return true;
  }
  const echo = g.double;
  if (echo) {
    echo.life -= dt;
    if (echo.life <= 0 || echo.x < g.cam - 36 || echo.x > g.cam + W + 36) g.double = null;
    else {
      const lock = target(echo.x, echo.y);
      if (lock) echo.face = lock.x > echo.x ? 1 : -1;
      if (sing(echo, lock, "#ff70d5", 0.174)) music.fx("harmony", 2, echo.x);
    }
  }
  let x = p.x,
    y = p.y - 40;
  for (const f of g.choir) {
    if (g.encore) Object.assign(f, orbit(g, f.id));
    else {
      f.x = mix(f.x, x - p.face * 19, dt * 22);
      f.y = mix(f.y, y - 6 + sin(g.t * 5 + f.id * 2) * 7, dt * 13);
    }
    x = f.x;
    y = f.y;
    const lock = p.lock || (aim && { x: aim.x + g.cam, y: aim.y + g.camY });
    if (sing(f, !p.stun && lock, belles[friendID(f.id)].color, (1.45 + f.id * 0.12) * (g.encore ? 0.51 : 1)))
      music.fx("harmony", f.id, x);
  }
}
function ringBridge(a) {
  if (a.open) return;
  const g = game;
  // The first chime lays the whole bridge. It is safe to dash onto it
  // immediately, even if the rest of the phrase is still playing.
  a.open = true;
  g.toll = g.skyTime;
  a.start = g.t;
  a.beat = 30 / album[g.festival ? 14 : g.region].bpm;
  if (a.lift) g.platforms.splice(g.platforms.indexOf(a.lift), 1);
  g.platforms.push(a);
  g.score += 400;
  charge(16);
  for (const [i, key] of a.keys.entries()) {
    music.fx("keyBell", { step: key.pitch, delay: a.beat * i }, key.x);
  }
}
function touchBells(x, y, r) {
  touchSwitches(x, y, r + 6);
  for (const a of game.bridges) {
    if (a.open || x < a.x - 31 - r || x > a.x + a.w + 31 + r) continue;
    if (a.keys.some((k) => hypot(x - k.x, y - k.y) < r)) ringBridge(a);
  }
}
// An instrument can be sounded from across the screen. Shooting never consumes
// the shot or takes away a later bounce or dash through the same bell.
function ringInstrument(a) {
  if (a.cd) return;
  const g = game,
    { x, y, role, id } = a,
    color = bellColors[role];
  a.cd = 2.4;
  g.toll = g.skyTime;
  music.fx("instrument", { id }, x);
  burst(x, y, color, 15, 131, "star");
  wave(x, y, color, 73, 0.4);
  if (role === 1) {
    // Convert nearby fire into a trail of notes.
    for (const orb of g.hostile) {
      if (orb.life <= 0 || orb.type !== "orb" || hypot(orb.x - x, orb.y - y) > 228) continue;
      orb.life = 0;
      g.items.push({ type: "note", x: orb.x, y: orb.y });
    }
    for (const e of g.enemies) if (e.hp > 0 && hypot(e.x - x, e.y - y) <= 228) hitEnemy(e, 8);
    wave(x, y, color, 228, 0.41);
    wave(x, y, white, 208, 0.5);
    shake(2.8);
  }
  if (a.rung) return;
  a.rung = true;
  const world = id >> 2,
    shift = g.festival ? world * 4 : 0;
  g.peal |= 1 << (shift + role);
  g.score += 250;
  floating(x, y - 34, instruments[id].name, color);
  if (role === 2) {
    g.p.cool = 0;
    g.p.jumps = min(g.p.jumps, 1);
  }
  if (role === 3) {
    g.parade = 0;
    g.pets = [{ kind: world, x, y, face: 1, cd: 0 }];
    toast(petNames[world] + " JOINS IN!", color);
  }
  if (((g.peal >> shift) & 15) === 15) {
    g.parade = 8;
    g.score += 2000;
    g.p.hp = min(life(), g.p.hp + 1);
    g.pets = petNames.map((_, i) => ({ kind: (world + i) % 4, x, y, face: 1, cd: i * 0.17 }));
    music.fx("parade");
    toast("BELL PARADE!   +2000", yellow, 2.1);
  }
}
const chaseTime = 7;
const wingStep = 112;
function ringWild(a) {
  const g = game;
  if (a.rung || g.chase || a.x < g.cam - 20 || a.x > g.cam + W + 20) return;
  a.rung = true;
  a.caught = 0;
  // The first bird always starts ahead, even if Belle doubles back.
  a.start = max(g.p.x, a.x);
  g.chase = a;
  g.wildScene = wildScene(a.id);
  g.toll = g.wildTime = g.skyTime;
  music.fx("instrument", { id: a.id, pitch: 0, check: true }, a.x);
  wave(a.x, a.y, "#ff9bec", 113, 0.52);
  burst(a.x, a.y, mint, 22, 154, "star");
  floating(a.x, a.y - 22, instruments[a.id].name, yellow);
  toast("RUN RIGHT!  CATCH 8", mint, 1.15);
}
function updateWild(g) {
  const p = g.p;
  for (const a of g.wilds) {
    if (!a.rung && hypot(p.x - a.x, p.y - 17 - a.y) < 47) ringWild(a);
  }
  const a = g.chase;
  if (!a) return;
  if (g.skyTime - g.wildTime >= chaseTime) {
    a.rung = false;
    g.chase = null;
    return;
  }
  // Both lanes catch the flock. Progress depends only on horizontal travel,
  // so a jump, a dash or a rail ride can all finish the same phrase.
  if (p.x + 21 < a.start + (a.caught + 1) * wingStep) return;
  music.fx("wildNote", a.caught, p.x);
  a.caught++;
  if (a.caught > a.best) {
    // A failed attempt can be retried without scoring the same bells twice.
    a.best = a.caught;
    g.score += 100;
  }
  burst(p.x + 13, p.y - 21, bellColors[(a.caught - 1) % 4], 7, 91, "star");
  if (a.caught === 8) {
    g.score += 1700;
    g.chase = null;
    const bit = 1 << wildScene(a.id);
    if (!(save.wild & bit)) {
      save.wild |= bit;
      persist();
    }
    wave(p.x, p.y - 18, yellow, 84, 0.46);
    toast(g.race ? "WILD STAR!  " + bellCount(save.wild) + " / 16" : "WILD STAR!  +2500", yellow, 1.5);
  }
}
function updateInstruments(dt) {
  const g = game,
    p = g.p;
  for (const a of g.instruments) {
    a.cd = max(0, a.cd - dt);
    const dx = abs(a.x - p.x),
      dy = p.y - a.y;
    const bounce = !a.role && p.vy > 0 && dy <= -7 && dx <= 27;
    if (dx > 34 || dy < (bounce ? -19 : -11) || dy > 51 || p.link) {
      a.touched = false;
      continue;
    }
    if (a.touched && !bounce) continue;
    a.touched = true;
    if (bounce) {
      // Land on the cap from above. Running past never forces a jump.
      p.vy = -min(held("jump") ? 792 : 685, sqrt(3120 * max(85, p.y + 38)));
      p.dash = p.coyote = p.cool = 0;
      p.dive = false;
      p.ground = null;
      p.spring = true;
      p.jumps = 1;
      a.bounce = g.t;
      wave(a.x, a.y, white, 59);
      if (a.cd) music.fx("instrument", { id: a.id, pitch: 7 }, a.x);
    }
    if (a.role === 2 && !a.boosted) {
      a.boosted = true;
      p.cool = 0;
      p.jumps = min(p.jumps, 1);
      p.boost = max(p.boost, 1.5);
      p.hurt = max(p.hurt, 0.39);
      wave(p.x, p.y - 16, mint, 100);
      floating(p.x, p.y + 7, "TURBO!", mint);
    }
    ringInstrument(a);
  }
  touchBells(p.x, p.y - 18, 42);
  for (const bridge of g.bridges)
    if (bridge.open) {
      for (const [i, key] of bridge.keys.entries()) {
        if (key.rang || g.t - bridge.start < i * bridge.beat) continue;
        key.rang = true;
        const c = bellColors[key.pitch];
        burst(key.x, key.y, c, 8, 111, "star");
        wave(key.x, key.y, c, 43);
      }
    }
  if (!g.pets.length) return;
  if (g.parade) {
    g.parade = max(0, g.parade - dt);
    if (!g.parade) {
      for (const a of g.pets.splice(1)) burst(a.x, a.y, bellColors[a.kind], 9, 99, "star");
    }
  }
  for (const [i, a] of g.pets.entries()) {
    const phase = g.t * 3.7 + (i * PI) / 2;
    const x = g.parade ? p.x + 111 * cos(phase) : p.x + p.face * (46 + 9 * cos(phase));
    a.x = mix(a.x, x, dt * 13);
    a.y = mix(a.y, p.y - 42 + (g.parade ? 75 : 15) * sin(phase) - (!g.parade ? 17 : 0), dt * 9);
    a.cd = max(0, a.cd - dt);
    const e = target(a.x, a.y);
    a.face = e ? (e.x > a.x ? 1 : -1) : p.face;
    if (!e || e.intro || a.cd || p.stun) continue;
    const angle = atan2(e.y - a.y, e.x - a.x);
    const shot = projectile(["petal", "bubble", "gear", "stars"][a.kind], a.x, a.y, angle, 680, 1, 6, e);
    if (a.kind === 0) projectile("petal", a.x, a.y, angle + 0.18, 680, 1, 5, e);
    if (a.kind === 2) shot.fast = true;
    if (a.kind === 3) shot.power = "echo";
    shot.color = bellColors[a.kind];
    a.cd = g.parade ? 0.73 : 1.28;
    wave(a.x, a.y, shot.color, 18, 0.19);
    music.fx("pet", a.kind, a.x);
  }
}
function strikeChime(a) {
  a.cd = 4.8;
  charge(15);
  resonate(a.x, a.y, 172, 6, false);
}
function resonate(x, y, r, damage, big, drop = false) {
  const g = game;
  wave(x, y, mint, r, 0.47);
  wave(x, y, white, r * 0.82, 0.54);
  wave(x, y, yellow, r * 0.62, 0.58);
  music.fx(drop ? "drop" : "toll");
  shake(big ? 6 : 3, drop ? 0.019 : 0.045);
  if (drop) touchSwitches(x, y, r);
  if (!drop) flash("#ffe558", big ? 0.23 : 0.09);
  for (const e of g.enemies) if (e.hp > 0 && hypot(x - e.x, y - e.y) < r) hitEnemy(e, damage);
  if (g.boss && hypot(x - g.boss.x, y - g.boss.y) < r + 50) hitEnemy(g.boss, damage);
  for (const b of g.hostile)
    if (big || hypot(x - b.x, y - b.y) < r) {
      b.life = 0;
      burst(b.x, b.y, mint, 5, 80, "star");
    }
}
function target(x, y, player = null, skip = null) {
  const g = game;
  if (g.boss && !g.boss.guard) return g.boss;
  let best = Infinity,
    chosen = null;
  for (const e of g.boss ? g.hostile : g.enemies) {
    if (g.boss && (e.type !== "pulse" || e.life <= 0)) continue;
    if (
      e === skip ||
      (Array.isArray(skip) && skip.includes(e)) ||
      e.leaving ||
      e.hp <= 0 ||
      e.x < g.cam ||
      e.x > g.cam + W ||
      e.y < g.camY ||
      e.y > g.camY + H
    )
      continue;
    const dx = e.x - x,
      dy = e.y - y,
      d = hypot(dx, dy);
    if (d > 490 && player?.lock !== e) continue;
    // Keep tracking through reversals and crossovers, but protect against an imminent collision.
    let cost = d + abs(dy) * 0.18;
    if (player) {
      if (player.lock === e) cost -= g.boss ? 20 : 170;
      else if (dx * player.face < 0) cost += 68;
      if (d < 80) cost -= 245;
    }
    if (cost < best) {
      best = cost;
      chosen = e;
    }
  }
  return chosen;
}
function projectile(voice, x, y, angle, speed, damage, r, lock = null) {
  const b = {
    voice,
    x,
    y,
    vx: cos(angle) * speed,
    vy: sin(angle) * speed,
    damage,
    r,
    lock,
    hits: [],
    life: voice === "disc" ? 1.45 : 0.93,
  };
  game.shots.push(b);
  return b;
}
function updateAim(dt) {
  const g = game,
    p = g.p;
  const skill = belles[save.belle].shot;
  if (pressed("shoot")) p.burst = aim ? 1 : 2;
  const firing = held("shoot") || p.burst || aim;
  const x = p.x,
    y = p.y - 17;
  p.lock = !aim && (firing || save.auto) ? target(x, y, p) : null;
  // A bell gets the spare shot only when no foe needs tracking. The next
  // enemy still takes priority, and the player's aim always wins.
  const spare =
    !aim &&
    !p.lock &&
    (firing || save.auto) &&
    (g.instruments.find(inRange) || (!g.chase && g.wilds.find(inRange)) || g.switches.find(inRange));
  function inRange(a) {
    return !a.rung && abs(a.x - x) < 305 && a.x >= g.cam && a.x <= g.cam + W && a.y >= g.camY && a.y <= g.camY + H;
  }
  const point = aim ? { x: aim.x + g.cam, y: aim.y + g.camY } : p.lock || spare;
  if (point) {
    const dx = point.x - x,
      dy = point.y - y;
    if (abs(dx) > 3) p.aimFace = dx >= 0 ? 1 : -1;
    p.angle = atan2(dy, abs(dx));
  } else if (!p.kick || (firing && !p.cd)) {
    p.aimFace = p.face;
    p.angle = firing && !p.cd ? 0 : ease(p.angle, 0, dt * 15);
  }
  if (p.cd || p.stun || (!firing && (!point || point.intro > 0))) return;
  const power = p.power;
  const fastSlice = skill === "slice" && abs(p.vx) >= 365;
  if (skill !== "tide" && g.t - p.lastShot > 0.38) p.sequence = 0;
  p.lastShot = g.t;
  if (skill === "gear") p.sequence = min(6, p.sequence + 1);
  if (skill === "tide" || skill === "chili") p.sequence = (p.sequence % 3) + 1;
  if (skill === "riff" || skill === "baton") p.sequence = (p.sequence % (skill === "riff" ? 4 : 5)) + 1;
  const hot = skill === "chili" && p.sequence === 3;
  p.cd =
    {
      bolt: 0.175,
      echo: 0.15,
      arc: 0.188,
      petal: 0.215,
      bass: 0.255,
      flame: 0.31,
      ice: 0.196,
      disc: 0.285,
      slice: fastSlice ? 0.085 : 0.138,
      stars: 0.175,
      tempo: 0.127,
      bubble: 0.214,
      bee: 0.211,
      moon: 0.303,
      seed: 0.351,
      tide: 0.159,
      gear: 0.245 - p.sequence * 0.013,
      chili: hot ? 0.241 : 0.068,
      claw: 0.119,
      gem: 0.225,
      ball: 0.217,
      halo: 0.218,
      riff: 0.153,
      jam: 0.29,
      drum: 0.24,
      baton: 0.159,
      leaf: 0.205,
      storm: 0.127,
      clonk: 0.302,
      nova: 0.311,
      mirror: 0.227,
    }[skill || power] || 0.115;
  p.kick = 0.079;
  // Once Pepper starts a trio, finish it on the same aim even after release.
  p.burst = skill === "chili" ? 3 - p.sequence : max(0, p.burst - 1);
  if (!mouseShot && !p.burst) aim = null;
  music.fx("shot", skill || power);
  fireVolley(p, point);
  // A nearby switch answers the shot when assisted aim is already busy.
  // Keep the original volley on target and leave pointer aim fully manual.
  if (p.lock || (spare && !spare.parts)) {
    for (const b of g.switches)
      if (inRange(b) && hypot(b.x - x, b.y - y) < 206) {
        g.arcs.push({ x, y, x2: b.x, y2: b.y, life: 0.24, note: true });
        ringSwitch(b);
      }
  }
}
function fireVolley(source, point) {
  const p = game.p,
    lead = source === p;
  const skill = belles[lead ? save.belle : friendID(source.id)].shot;
  const power = lead ? p.power : "";
  const x = source.x,
    y = lead ? source.y - 17 : source.y;
  const a = point ? atan2(point.y - y, point.x - x) : p.face > 0 ? 0 : PI;
  const fastSlice = skill === "slice" && abs(p.vx) >= 365;
  const crest = skill === "tide" && (!lead || p.sequence === 3);
  const hot = skill === "chili" && (!lead || p.sequence === 3);
  const chord = skill === "riff" && (!lead || p.sequence === 4);
  const finale = skill === "baton" && (!lead || p.sequence === 5);

  // Keep the signature shot. Collectibles add extra voices, seeking or piercing.
  function launch(voice, spread, lock, damage) {
    const d = (lock ? atan2(lock.y - y, lock.x - x) : a) + spread;
    const speed =
      power === "echo"
        ? 654
        : fastSlice
          ? 1140
          : {
              disc: 902,
              bass: 820,
              bee: 746,
              bubble: 696,
              seed: 882,
              tide: crest ? 820 : 995,
              ball: 850,
              halo: 772,
              clonk: 755,
              nova: 795,
            }[voice] || 955;
    const muzzle = lead ? min(point ? hypot(point.x - x, point.y - y) : 25, 25) : 0;
    const wide = power === "bolt" || fastSlice || hot;
    const r = chord
      ? 20
      : wide
        ? 8
        : {
            bass: 8,
            flame: 8,
            disc: 8,
            bubble: 7,
            bee: 5,
            moon: 8,
            seed: 6,
            tide: crest ? 12 : 5,
            gear: 7,
            claw: 8,
            gem: 6,
            ball: 7,
            halo: 10,
            jam: 8,
            drum: 7,
            clonk: 10,
            nova: 8,
            mirror: 8,
          }[voice] || 4;
    const b = projectile(voice, x + cos(d) * muzzle, y + sin(d) * muzzle, d, speed, damage, r, lock);
    // A hand-aimed seeker should prefer the foe at the cursor.
    if (point && !lock && (voice === "bee" || power === "echo")) b.lock = target(point.x, point.y);
    if (voice === "ball" && point && !b.lock) {
      // Offset the drop over the flight so the arc passes through the cursor.
      const flight = hypot(point.x - b.x, point.y - b.y) / speed;
      b.vy -= (ballGravity * (flight + tick)) / 2;
    }
    b.power = power;
    b.fast =
      chord ||
      voice === "leaf" ||
      (voice === "slice" && fastSlice) ||
      (voice === "gear" && (!lead || p.sequence === 6)) ||
      (voice === "tide" && crest);
    b.hot = voice === "chili" && hot;
    b.color = spread > 0 ? yellow : "#dd9aff";
  }
  if (skill === "leaf") {
    for (const side of [-1, 1]) {
      launch(skill, 0, p.lock, power === "bolt" || power === "echo" ? 2 : 1);
      game.shots.at(-1).side = side;
    }
  } else if (skill === "stars") {
    const other = p.lock && target(x, y, p, p.lock);
    launch(skill, p.lock ? -0.12 : 0, p.lock, power === "echo" ? 2 : 1);
    launch(skill, 0.12, other || p.lock, power === "bolt" ? 2 : 1);
  } else if (skill === "bee") {
    // Bees steer towards enemies. A bell has no enemy lock, so narrow
    // the pair enough to ring even the farthest auto-aimed switch.
    const spread = point?.rung === false ? 0.048 : point && hypot(point.x - x, point.y - y) < 74 ? 0.14 : 0.64;
    launch(skill, -spread, p.lock, power === "echo" || power === "bolt" ? 2 : 1);
    launch(skill, spread, p.lock, power === "bolt" ? 2 : 1);
  } else {
    const strength =
      {
        bass: 2,
        arc: 2,
        flame: 3,
        disc: 2,
        bubble: 2,
        moon: 2,
        seed: 2,
        tide: crest ? 3 : 1,
        gear: 2,
        chili: hot ? 2 : 1,
        gem: 2,
        ball: 2,
        halo: 2,
        riff: chord ? 4 : 1,
        jam: 2,
        drum: 2,
        clonk: 3,
        nova: 2,
        mirror: 2,
      }[skill] || 1;
    const bonus = power === "bolt" ? (skill === "arc" || skill === "petal" ? 1 : 2) : power === "echo" ? 1 : 0;
    launch(skill, 0, p.lock, strength + bonus);
    if (skill === "petal") for (const side of [-1, 1]) launch(skill, side * 0.145, null, 1);
    if (finale) for (const i of [-2, -1, 1, 2]) launch(skill, i * 0.22, p.lock, 1);
  }
  if (power === "trio") for (const side of [-1, 1]) launch("", side * 0.245, null, 1);
}
function hitEnemy(e, amount) {
  if (e.hp <= 0 || e.leaving || e.intro > 0 || e.guard) return;
  const g = game;
  if (e.type === "pulse") {
    e.hp = e.life = 0;
    burst(e.x, e.y, mint, 8, 80, "star");
    music.fx("hit", 0, e.x);
    return;
  }
  e.hp -= amount;
  if (g.practice) {
    floating(e.x, e.y - e.r - 7, amount, amount > 1 ? yellow : white);
    if (e.hp <= 0) e.returnAt = g.t + 2.1;
  }
  if (e.isBoss && !e.phase) e.hp = max(e.hp, e.full / 2);
  e.flash = 0.084;
  if (e.isBoss) charge(amount * 1.4);
  burst(e.x, e.y, e.isBoss ? yellow : white, 4, 105, "star");
  if (e.hp > 0) {
    music.fx("hit", 0, e.x);
    return;
  }
  if (e.isBoss) {
    g.cleared = true;
    g.boss = null;
    g.hostile = [];
    g.telegraphs = [];
    if (!g.rush) music.play(g.region, 24);
    shake(8, 0.115);
    flash("#fff8ac", 0.45);
    wave(e.x, e.y, yellow, 260, 0.72);
    burst(e.x, e.y, "#ff5424", 65, 240);
    if (g.rush) {
      g.rush.push(g.elapsed);
      g.finish = 1.35;
      g.toast = null;
      g.shots = [];
      music.play(-1);
      music.fx("win");
      if (g.rush.length === 4 && (!save.rushBest || g.elapsed < save.rushBest)) {
        g.best = true;
        save.rushBest = g.elapsed;
        persist();
      }
    } else {
      points(1500, e.x, e.y);
      toast("RING THE GREAT BELL  >");
    }
  } else {
    charge(7);
    if (!g.practice) points(e.type === "solo" ? 750 : e.type === "ringer" ? 350 : 100, e.x, e.y - 20);
    if (e.type === "solo") {
      if (g.shield) g.p.hp = min(life(), g.p.hp + 1);
      g.shield = true;
      g.p.cool = 0;
      wave(e.x, e.y, mint, 106, 0.58);
      burst(e.x, e.y, regions[g.region].color, 28, 155, "star");
      music.fx("check");
      toast("SOLO CLEAR!  BELL SHIELD", mint);
    }
    if (e.type === "ringer") {
      wave(e.x, e.y, "#ff64d8", 66);
      music.fx("crash");
    }
    shake(0.75);
  }
  music.fx("pop", 0, e.x);
  burst(e.x, e.y, yellow, 15, 150, "star");
  wave(e.x, e.y, "#fffacd");
}
function bounceBall(b, lastY) {
  if (b.vy < 0 || b.hops >= 3) return;
  for (const floor of game.platforms) {
    if (b.x < floor.x || b.x > floor.x + floor.w || (floor.fall && floor.fall < 1.75)) continue;
    const top = floorAt(floor, b.x) - b.r;
    if (lastY > top || b.y < top) continue;
    b.hops = (b.hops || 0) + 1;
    b.y = top;
    b.vy = -clamp(b.vy * 0.76, 270, 480);
    b.vx = (b.vx >= 0 ? 1 : -1) * max(466, abs(b.vx));
    b.lock = target(b.x, b.y);
    wave(b.x, b.y, yellow, 18, 0.16);
    music.fx("bounce", b.hops, b.x);
    break;
  }
}
function guardShot(b) {
  const bubble = b.voice === "bubble";
  if (bubble) b.r = b.blocked ? 17 : min(12, 7 + (0.93 - b.life) * 19);
  else if (b.voice === "tide") b.r = min(25, 11 + (0.93 - b.life) * 65);
  if (b.blocked) return;
  for (const orb of game.hostile) {
    if (orb.life <= 0 || orb.type !== "orb" || hypot(orb.x - b.x, orb.y - b.y) > b.r + orb.r + 3) continue;
    orb.life = 0;
    wave(orb.x, orb.y, mint, 36, 0.22);
    music.fx("block");
    charge(3);
    if (bubble) {
      b.damage += 2;
      b.r = 17;
    }
    if (b.voice === "halo") {
      b.damage = min(6, b.damage + 1);
      b.r = min(19, b.r + 3);
    } else if (b.voice !== "tide") {
      b.blocked = true;
      break;
    }
  }
}
function flowerShot(b, dt) {
  b.life -= dt;
  b.cd -= dt;
  if (b.cd > 0 || !b.seeds) return;
  const e = target(b.x, b.y);
  if (!e || e.intro > 0) return;
  projectile("sprout", b.x, b.y, atan2(e.y - b.y, e.x - b.x), 780, 1, 5, e);
  music.fx("bloom", b.seeds, b.x);
  wave(b.x, b.y, yellow, 21, 0.17);
  b.cd = 0.36;
  b.seeds--;
}
// The mochi rides its target. A gravity well stays at the point of impact.
function delayedShot(b, dt) {
  const g = game,
    well = b.voice === "nova";
  b.life -= dt;
  if (!well && b.stuck.hp > 0) {
    b.x = b.stuck.x;
    b.y = b.stuck.y;
  }
  if (well) {
    for (const orb of g.hostile) {
      if (orb.type !== "orb" || orb.life <= 0) continue;
      const dx = b.x - orb.x,
        dy = b.y - orb.y,
        d = hypot(dx, dy);
      if (d > 128) continue;
      if (d <= 20) {
        orb.life = 0;
        charge(2);
        burst(b.x, b.y, mint, 5, 90, "star");
      } else {
        orb.x += (dx / d) * dt * 370;
        orb.y += (dy / d) * dt * 370;
      }
    }
  }
  if (b.life > 0) return;
  const r = well ? 83 : 111,
    color = well ? "#be91ff" : "#ff95c6";
  wave(b.x, b.y, color, r, 0.25);
  burst(b.x, b.y, color, 12, 171, "star");
  for (const e of g.enemies) if (e.hp > 0 && hypot(e.x - b.x, e.y - b.y) < r + e.r) hitEnemy(e, well ? 1 : 2);
  if (g.boss && hypot(g.boss.x - b.x, g.boss.y - b.y) < r + g.boss.r) hitEnemy(g.boss, 1);
  music.fx(well ? "collapse" : "splat", 0, b.x);
}
function updateShots(dt) {
  const g = game;
  for (const b of g.shots) {
    const disc = b.voice === "disc";
    const outside = b.x > g.cam + W + 12 || b.x < g.cam - 12 || b.y < g.camY - 40 || b.y > g.camY + H + 36;
    if (!disc && outside) {
      b.life = 0;
      continue;
    }
    if (b.voice === "flower") {
      flowerShot(b, dt);
      continue;
    }
    if (b.stuck) {
      delayedShot(b, dt);
      continue;
    }
    // Steer both leaves along the same center line. Their sideways motion
    // should never feed back into the next frame's aim correction.
    if (b.voice === "leaf" && b.offset) {
      b.x += b.vy * b.offset;
      b.y -= b.vx * b.offset;
    }
    if (disc && !b.returning && (b.life < 0.93 || outside)) {
      b.returning = true;
      b.hits.length = 0;
      b.damage = max(1, b.damage - 1);
      if (!outside) wave(b.x, b.y, "#f59fff", 24, 0.16);
    }
    if (b.returning) {
      const dx = g.p.x - b.x,
        dy = g.p.y - 18 - b.y;
      const dist = hypot(dx, dy);
      if (dist < 17) {
        b.life = 0;
        burst(b.x, b.y, yellow, 3, 65, "star");
        continue;
      }
      b.vx = (dx * 1050) / dist;
      b.vy = (dy * 1050) / dist;
    } else if ((b.power === "echo" || b.voice === "bee") && !b.hits.length) {
      const t = b.lock?.hp > 0 ? b.lock : target(b.x, b.y);
      if (t) {
        b.lock = t;
        const d = atan2(t.y - b.y, t.x - b.x);
        b.vx = mix(b.vx, cos(d) * 735, dt * 15);
        b.vy = mix(b.vy, sin(d) * 735, dt * 15);
      }
    } else if (b.lock?.hp > 0 && !b.hits.length) {
      // A small course correction keeps moving fliers in reach during a jump.
      const dx = b.lock.x - b.x,
        dy = b.lock.y - b.y;
      const speed = hypot(b.vx, b.vy),
        dist = hypot(dx, dy);
      if (dist && dx * b.vx + dy * b.vy > 0) {
        b.vx = mix(b.vx, (dx * speed) / dist, dt * 20);
        b.vy = mix(b.vy, (dy * speed) / dist, dt * 20);
      }
    }
    if (b.voice === "ball" && !(b.lock?.hp > 0)) b.vy += ballGravity * dt;
    const lastY = b.y;
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.voice === "leaf") {
      b.offset = sin((0.93 - b.life) * 29) * 0.011 * b.side;
      b.x -= b.vy * b.offset;
      b.y += b.vx * b.offset;
    }
    if (b.voice === "ball") bounceBall(b, lastY);
    if (b.returning || b.voice === "bubble" || b.voice === "halo" || (b.voice === "tide" && b.fast)) guardShot(b);
    function collide(e) {
      if (
        e.hp <= 0 ||
        b.life <= 0 ||
        b.stuck ||
        abs(e.x - b.x) > e.r + b.r ||
        abs(e.y - b.y) > e.r + b.r ||
        b.hits.includes(e)
      )
        return;
      const shatter = b.voice === "ice" && e.frost > g.t;
      const close = b.voice === "claw" && b.life > 0.84;
      hitEnemy(e, b.damage + (shatter ? 2 : close ? 1 : 0));
      if (e.intro > 0 || g.finish) {
        b.life = 0;
        return;
      }
      // Bolt can strike a whole line. Trigger each secondary attack just once.
      if (!b.hits.length && (b.voice === "jam" || b.voice === "nova")) {
        const blob = { ...b, stuck: e, life: b.voice === "jam" ? 0.21 : 0.42, vx: 0, vy: 0 };
        g.shots.push(blob);
        if (b.voice === "nova") wave(b.x, b.y, "#c38cff", 117, 0.39);
      }
      if (b.voice === "clonk") {
        charge(4);
        wave(b.x, b.y, yellow, 43, 0.23);
      }
      if (b.voice === "mirror" && !g.boss && b.hits.length < 2) {
        b.hits.push(e);
        const next = target(b.x, b.y, null, b.hits);
        if (next) {
          const angle = atan2(next.y - b.y, next.x - b.x);
          b.vx = 1020 * cos(angle);
          b.vy = 1020 * sin(angle);
          b.life = 0.52;
          wave(b.x, b.y, "#ffa3fb", 34, 0.17);
          music.fx("split", 0, b.x);
          return;
        }
        b.hits.pop();
      }
      if (!b.hits.length && b.voice === "moon") {
        const y = max(g.camY + 7, e.y - 128);
        projectile("fall", e.x, y, PI / 2, 670, 1, 9, e);
        wave(e.x, y, "#ceb2ff", 27, 0.23);
        music.fx("moonfall", 0, e.x);
      }
      if (!b.hits.length && b.voice === "seed") {
        g.shots.push({
          voice: "flower",
          x: b.x,
          y: max(g.camY + 13, e.y - e.r - 21),
          life: 0.89,
          cd: 0.17,
          seeds: 2,
        });
      }
      if (!b.hits.length && b.voice === "gem") {
        const next = !g.boss && target(b.x, b.y, null, e);
        const angle = next ? atan2(next.y - b.y, next.x - b.x) : atan2(b.vy, b.vx);
        for (const i of [-1, 0, 1]) {
          const shard = projectile("shard", b.x, b.y, angle + i * 0.53, 849, 1, 4);
          shard.color = ["#ff66bc", "#ffed5b", "#57ffff"][i + 1];
          shard.hits.push(e);
        }
        burst(b.x, b.y, white, 6, 110, "star");
        music.fx("split", 0, b.x);
      }
      if (b.voice === "ice") {
        e.frost = shatter ? 0 : g.t + 1.1;
        if (shatter) {
          wave(b.x, b.y, "#a1faff", 44, 0.21);
          burst(b.x, b.y, "#78ebff", 12, 179, "star");
          music.fx("shatter");
        }
      }
      if (b.voice === "flame") {
        wave(b.x, b.y, "#ff8e40", 96, 0.24);
        wave(b.x, b.y, yellow, 62, 0.29);
        burst(b.x, b.y, "#ff561c", 17, 185);
        for (const other of g.enemies)
          if (other !== e && other.hp > 0 && hypot(other.x - b.x, other.y - b.y) < 96 && !g.boss) hitEnemy(other, 2);
        music.fx("flame");
      }
      if (b.voice === "arc") {
        let next = null,
          radius = 146;
        for (const other of g.enemies) {
          if (other === e || other.hp <= 0 || g.boss) continue;
          const distance = hypot(other.x - e.x, other.y - e.y);
          if (distance < radius) {
            next = other;
            radius = distance;
          }
        }
        if (next) {
          g.arcs.push({ x: e.x, y: e.y, x2: next.x, y2: next.y, life: 0.13 });
          hitEnemy(next, 1);
          music.fx("arc");
        }
      }
      if (disc && !b.returning) b.life = min(b.life, 1.045);
      if (disc || b.power === "bolt" || b.voice === "bass" || b.voice === "fall" || b.fast) b.hits.push(e);
      else b.life = 0;
    }
    for (const e of g.enemies) collide(e);
    if (g.boss?.guard) {
      for (const incoming of g.hostile) if (incoming.type === "pulse" && incoming.life > 0) collide(incoming);
    } else if (g.boss) collide(g.boss);
    touchBells(b.x, b.y, 16 + b.r);
    for (const a of g.wilds) if (!a.rung && hypot(a.x - b.x, a.y - b.y) < 31 + b.r) ringWild(a);
    for (const a of g.instruments)
      if (!a.cd && abs(a.x - b.x) < 22 + b.r && abs(a.y - b.y) < 22 + b.r) ringInstrument(a);
    for (const a of g.items)
      if (a.type === "chime" && !a.cd && abs(a.x - b.x) < 19 && abs(a.y - b.y) < 20) strikeChime(a);
  }
  g.shots = g.shots.filter((b) => b.life > 0);
}
function shootAt(x, y, angle, speed = 148, r = 5, type = "orb") {
  const s = { x, y, vx: cos(angle) * speed, vy: sin(angle) * speed, r, type, life: 5, hp: 1 };
  game.hostile.push(s);
  return s;
}
function volley(e, n = 1, spread = 0.27, speed = 148) {
  const p = game.p,
    a = atan2(p.y - 16 - e.y, p.x - e.x);
  for (let i = 0; i < n; i++) shootAt(e.x, e.y, a + (i - (n - 1) / 2) * spread, speed);
  music.fx("enemy", 0, e.x);
}
function contact(e) {
  const g = game,
    p = g.p;
  if (e.hp <= 0 || e.intro > 0 || abs(e.x - p.x) > e.r + 9 || abs(e.y - (p.y - 16)) > e.r + 13) return;
  if (p.dash) {
    if (e.dashID !== p.dashID) {
      e.dashID = p.dashID;
      hitEnemy(e, e.isBoss ? 6 : 12);
      wave(p.x, p.y - 14, mint);
      shake(2, 0.025);
      if (!e.isBoss) {
        p.cool = p.dash;
        p.jumps = min(1, p.jumps);
      }
    }
  } else if (!e.isBoss && p.vy > 100 && p.y <= e.y + 6) {
    p.vy = held("jump") ? -555 : -360;
    p.cool = 0;
    p.jumps = 1;
    p.spring = true;
    hitEnemy(e, 4);
    music.fx("jump");
    wave(p.x, p.y, white, 18);
  } else hurt(e.x);
}
const soloists = ["Buzzbell", "Jinx", "Rivet", "Sir Sleet"];
function spawnSoloist(g) {
  const hp = 28 + g.region * 3 + (g.index % 3) * 2,
    x = g.p.x + 339;
  g.enemies.push({
    type: "solo",
    x,
    y: 69,
    r: 24,
    face: -1,
    hp,
    full: hp,
    t: 0,
    flash: 0,
    cd: 0.84,
    start: g.p.x,
    beat: 0,
    mode: 0,
    leaving: false,
  });
  g.soloAt = 0;
  music.fx("solo", g.region, x);
  toast(soloists[g.region] + "!", regions[g.region].color, 1.22);
}
// A moving challenge, never a gate. Outrun the soloist or finish the duel for a shield.
function chase(g, e, dt) {
  const p = g.p;
  if (e.t > 8 || p.x > e.start + 2070 || p.x < e.start - 345 || p.x - e.x > 320 || e.leaving) {
    e.leaving = true;
    e.y -= dt * 411;
    if (e.y < -235) e.hp = 0;
    return;
  }
  e.face = p.x < e.x ? -1 : 1;
  if (e.mode === 2) {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.cd <= 0 || e.y >= 256) {
      e.mode = 0;
      e.cd = 1.09;
      wave(e.x, e.y, regions[g.region].color, 45);
    }
    return;
  }
  const wantX = p.x + 223 + 55 * sin(e.t * 3.47);
  e.x = ease(e.x, wantX, (352 + g.region * 16) * dt);
  e.y = ease(e.y, 132 + sin(e.t * 4.3) * 46, dt * 225);
  if (e.cd > 0.36) return;
  if (!e.mode) {
    e.mode = 1;
    wave(e.x, e.y, "#ff6b6b", 37, 0.31);
  }
  if (e.cd > 0) return;
  e.mode = 0;
  e.beat++;
  e.cd = 1.32;
  switch (g.region) {
    case 0:
      e.mode = 2;
      e.vx = 385 * e.face;
      e.vy = clamp((p.y - 21 - e.y) * 2.3, 55, 310);
      e.cd = 0.44;
      music.fx("dash", 0, e.x);
      break;
    case 1:
      for (let i = 0; i < 9; i++) shootAt(e.x, e.y, ((i + e.beat * 0.48) * TAU) / 9, 143, 6);
      music.fx("enemy", 0, e.x);
      break;
    case 2:
      volley(e, 3, 0.54, 213);
      shootAt(e.x, e.y, PI / 2, 295, 8);
      e.cd = 1.02;
      break;
    case 3:
      for (let i = -1; i <= 1; i++)
        dangerLine(p.x + clamp(p.vx * 0.4, -138, 138) + i * 93, g.camY - 16, 300, 0.64 + abs(i) * 0.081, "drop");
      volley(e, 1, 0, 175);
      e.cd = 1.57;
      break;
  }
}
function updateEnemies(dt) {
  const g = game,
    p = g.p;
  if (g.soloAt && p.x >= g.soloAt && !g.boss) spawnSoloist(g);
  for (const e of g.enemies) {
    if (g.practice && e.hp <= 0 && g.t >= e.returnAt) {
      Object.assign(e, { hp: e.full, x: e.ox, y: e.oy, cd: 0.75, flash: 0, frost: 0 });
      wave(e.x, e.y, mint, 34, 0.24);
    }
    if (e.hp <= 0 || (abs(e.x - p.x) > 610 && e.type !== "solo") || g.boss) continue;
    e.flash = max(0, e.flash - dt);
    if (e.frost > g.t && e.type !== "solo") {
      if (abs(e.x - p.x) < e.r + 12 && abs(e.y - p.y + 16) < e.r + 14) {
        hitEnemy(e, e.hp);
        music.fx("shatter");
        burst(e.x, e.y, "#78ebff", 12, 159, "star");
        p.cool = 0;
      }
      continue;
    }
    e.t += dt;
    const dx = p.x - e.x,
      dy = p.y - 16 - e.y,
      near = abs(dx) < 370 && abs(dy) < 230;
    const dir = dx < 0 ? -1 : 1;
    if (near || e.mode || e.type === "solo") e.cd -= dt;
    switch (e.type) {
      case "solo":
        chase(g, e, dt);
        if (e.leaving) continue;
        break;
      case "ringer":
        e.face = dir;
        e.x = ease(e.x, clamp(p.x - dir * 154, e.ox - 62, e.ox + 130), 102 * dt);
        e.y = ease(e.y, clamp(p.y - 48, e.oy - 45, e.oy + 40) + sin(e.t * 5) * 18, 134 * dt);
        if (near && e.cd <= 0) {
          volley(e, 3, 0.38, 172 + 8 * g.region);
          e.cd = 1.36;
          wave(e.x, e.y, "#ff4479", 42);
        }
        break;
      case "walk":
        e.x += e.face * dt * (61 + g.region * 9);
        if (e.x <= e.lo) e.face = 1;
        if (e.x >= e.hi) e.face = -1;
        e.y = e.oy + sin(e.t * 15) * 1.6;
        break;
      case "hop":
        if (e.y >= e.oy && e.vy >= 0) {
          e.vy = 0;
          e.y = e.oy;
          e.face = dir;
          if (e.cd <= 0) {
            e.vy = -355;
            e.cd = 1.55;
          }
        }
        if (e.vy !== 0) {
          e.vy += 890 * dt;
          e.y += e.vy * dt;
          e.x = clamp(e.x + e.face * 128 * dt, e.lo, e.hi);
        }
        break;
      case "horn":
      case "wisp":
        e.face = dir;
        if (e.type === "wisp") {
          e.x = e.ox + cos(e.t * 1.8) * 52;
          e.y = e.oy + sin(e.t * 2.4) * 33;
        }
        if (e.cd <= 0 && near) {
          volley(e, e.type === "wisp" ? 3 : 1, 0.33, e.type === "horn" ? 193 : 128);
          e.cd = e.type === "horn" ? 1.55 : 2.48;
        }
        break;
      case "bat":
        if (e.mode === 0) {
          e.face = dir;
          e.y = e.oy + sin(e.t * 4) * 17;
          e.x = e.ox + sin(e.t * 2.1) * 46;
          if (e.cd <= 0 && abs(dx) < 221 && abs(dy) < 168) {
            e.mode = 1;
            e.cd = 0.34;
            const d = max(1, hypot(dx, dy));
            e.vx = (dx / d) * 226;
            e.vy = (dy / d) * 226;
          }
        } else if (e.mode === 1 && e.cd <= 0) {
          e.mode = 2;
          e.cd = 0.83;
        } else if (e.mode === 2) {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.cd <= 0) {
            e.mode = 3;
            e.cd = 1.3;
          }
        } else if (e.mode === 3) {
          e.x = ease(e.x, e.ox, 180 * dt);
          e.y = ease(e.y, e.oy, 160 * dt);
          if (e.cd <= 0) {
            e.mode = 0;
            e.cd = 0.7;
          }
        }
        break;
      case "ram":
        if (e.mode === 0) {
          e.face = dir;
          if (abs(dx) < 236 && abs(dy) < 84 && e.cd <= 0) {
            e.mode = 1;
            e.cd = 0.49;
            e.dest = clamp(p.x + dir * 58, e.lo - 38, e.hi + 38);
          }
        } else if (e.mode === 1 && e.cd <= 0) {
          e.mode = 2;
          e.cd = 0.7;
        } else if (e.mode === 2) {
          e.x = ease(e.x, e.dest, 350 * dt);
          if (e.cd <= 0 || e.x === e.dest) {
            e.mode = 0;
            e.cd = 1.34;
          }
        }
        break;
    }
    contact(e);
  }
}
function dangerLine(x, y, targetY, timer, type) {
  game.telegraphs.push({ x, y, targetY, timer, type });
}
function updateHazards(dt) {
  const g = game,
    p = g.p;
  for (const h of g.hazards) {
    if (h.frozen || abs(h.x + h.w / 2 - p.x) > h.w / 2 + 530) continue;
    const phase = (g.t + h.phase) % 2.55;
    const overlap = p.x > h.x - 6 && p.x < h.x + h.w + 6;
    const high = h.y - p.y;
    if (h.type === "wind") {
      if (overlap && high >= -6 && high < h.dy && !p.dash) {
        p.vy = ease(p.vy, -345, dt * 4100);
        p.spring = true;
        p.jumps = 1;
      }
    } else if (h.type === "spike") {
      if (overlap && high >= -15 && high < 12 && !p.dash) hurt(h.x + h.w / 2);
    } else if (h.type === "saw") {
      h.cy = h.y - 16 - h.dy * (0.5 + 0.5 * sin(g.t * 2.75 + h.phase));
      if (hypot(p.x - h.x - 16, p.y - h.cy - 17) < 27) hurt(h.x + 16);
    } else if (h.type === "jet" || h.type === "laser") {
      h.active = phase > 1.45;
      h.warning = phase > 1 && phase <= 1.45;
      h.height = h.active ? h.dy * min(1, (phase - 1.45) * 6, (2.55 - phase) * 8) : 0;
      if (overlap && high >= -18 && high < h.height && h.active) hurt(h.x + h.w / 2);
    } else if (h.type === "rain" && overlap) {
      h.cd = (h.cd || 0) - dt;
      if (h.cd <= 0) {
        h.cd = 0.86;
        dangerLine(p.x + clamp(p.vx * 0.4, -76, 76), g.camY - 10, h.y, 0.68, "drop");
      }
    }
  }
}
function updateHostile(dt) {
  const g = game,
    p = g.p;
  for (const a of g.telegraphs) {
    a.timer -= dt;
    if (a.timer <= 0) {
      shootAt(a.x, a.y, PI / 2, a.type === "beam" ? 485 : 345, a.type === "beam" ? 11 : 7, a.type);
      if (a.type === "beam") music.fx("enemy");
    }
  }
  g.telegraphs = g.telegraphs.filter((a) => a.timer > 0);
  for (const b of g.hostile) {
    if (b.life <= 0) continue;
    b.life -= dt;
    if (b.type === "petal") {
      const a = b.turn * clamp(b.life - 3.65, 0, 1) * dt;
      const vx = b.vx;
      b.vx = vx * cos(a) - b.vy * sin(a);
      b.vy = vx * sin(a) + b.vy * cos(a);
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (g.encore && !p.dash && hypot(b.x - p.x, (b.y - p.y + 25) * 1.39) < 87 + b.r) {
      b.life = 0;
      burst(b.x, b.y, mint, 7, 89, "star");
      music.fx("block");
      continue;
    }
    if (abs(b.x - p.x) < b.r + 8 && abs(b.y - p.y + 17) < b.r + 13) {
      if (p.dash) {
        b.life = 0;
        const enemy = target(b.x, b.y);
        const a = enemy ? atan2(enemy.y - b.y, enemy.x - b.x) : atan2(-b.vy, -b.vx);
        g.shots.push({
          x: b.x,
          y: b.y,
          vx: cos(a) * 580,
          vy: sin(a) * 580,
          power: "echo",
          damage: g.boss ? 6 : 2,
          r: 7,
          hits: [],
          life: 1,
        });
        burst(b.x, b.y, mint, 8, 132, "star");
        wave(b.x, b.y, mint, 32);
        charge(10);
        if (p.parried !== p.dashID) {
          p.parried = p.dashID;
          music.fx("parry");
          floating(p.x, p.y - 50, "PARRY!", mint);
          shake(2, 0.04);
          p.cool = p.dash;
        }
      } else hurt(b.x);
      b.life = 0;
    }
  }
  g.hostile = g.hostile.filter((b) => b.life > 0 && b.y < 420 && b.y > -180 && abs(b.x - p.x) < 750);
}
function spawnBoss() {
  const g = game,
    hp = (g.rush ? [62, 82, 102, 128] : [80, 104, 136, 178])[g.region],
    beat = 60 / album[4 + g.region].bpm;
  g.boss = {
    x: g.arena + 486,
    y: 96,
    r: 40,
    hp,
    full: hp,
    flash: 0,
    face: -1,
    isBoss: true,
    intro: 2 * beat,
    t: 0,
    beat,
    cd: 2 * beat,
    state: "hover",
    step: 0,
    side: 1,
    phase: 0,
  };
  g.p.safe = { x: g.arena + 48, y: 300 };
  g.p.hp = life();
  g.hostile = [];
  g.telegraphs = [];
  music.play(4 + g.region);
  music.fx("warn");
  toast(regions[g.region].boss, "#ffb0b2", 1.65);
}
const patterns = [
  ["clock", "fan", "rush", "fan"],
  ["petals", "rain", "rush", "petals", "fan"],
  ["slam", "forge", "fan", "slam", "rush"],
  ["silence", "rain", "rush", "petals", "slam", "forge", "clock"],
];
// The King's moving chord leaves a jump-sized opening in the staff.
function chordWall(b, emit) {
  for (let y = 5; y <= 300; y += 26) if (abs(y - b.gap) > 52) emit(b.wallX, y);
}
function updateGuard(g, b, p, dt) {
  b.x = ease(b.x, g.arena + 320, 420 * dt);
  b.y = ease(b.y, 132 + 9 * sin(b.t * 2.6), 280 * dt);
  if (b.cd <= 0) {
    const a = atan2(p.y - 18 - b.y, p.x - b.x);
    for (let i = -1; i <= 1; i++) shootAt(b.x, b.y, a + i * 0.38, 153 + g.region * 12, 10, "pulse");
    music.fx("enemy");
    b.cd = b.beat * (g.region < 2 ? 4 : 3);
  }
  for (const bell of b.guard) {
    if (bell.taken || hypot(bell.x - p.x, bell.y - p.y + 18) > 42) continue;
    bell.taken = true;
    wave(bell.x, bell.y, yellow, 92);
    burst(bell.x, bell.y, yellow, 20, 148, "star");
    music.fx("bell");
    p.cool = 0;
    p.jumps = min(1, p.jumps);
    p.hurt = max(p.hurt, 0.53);
    charge(14);
  }
  if (b.guard.every((a) => a.taken)) {
    b.guard = null;
    b.state = "hover";
    b.cd = 2 * b.beat;
    g.hostile = [];
    wave(b.x, b.y, mint, 196, 0.5);
    burst(b.x, b.y, mint, 31, 160, "star");
    music.fx("toll");
    shake(3);
    toast("SHIELD BROKEN!", mint, 1);
  }
}
function updateBoss(dt) {
  const g = game,
    b = g.boss,
    p = g.p,
    region = g.region;
  b.t += dt;
  b.cd -= dt;
  b.intro = max(0, b.intro - dt);
  b.flash = max(0, b.flash - dt);
  b.face = p.x > b.x ? 1 : -1;
  const angry = b.hp <= b.full * 0.5;
  const center = g.arena + 320;
  if (!b.phase && angry) {
    b.phase = 1;
    b.cd = 2 * b.beat;
    b.state = "guard";
    const side = p.x < center ? 190 : -190;
    b.guard = [{ x: center + side, y: 263 }];
    if (region >= 1) b.guard.push({ x: center - side, y: 179 });
    if (region >= 2) b.guard[0].y = 179;
    if (region === 3) b.guard.push({ x: center, y: 264 });
    g.hostile = [];
    g.telegraphs = [];
    g.shots = [];
    g.toast = null;
    shake(4);
    music.fx("warn");
    wave(b.x, b.y, "#ff598b", 115);
    b.step = [2, 1, 1, 0][region];
  }
  if (b.guard) return updateGuard(g, b, p, dt);
  if (b.state === "hover") {
    const u = 1 - Math.exp(-dt * 3.5),
      reach = region === 3 ? 186 : 172;
    b.x = mix(b.x, center + b.side * (reach + cos(b.t * 1.8) * 39), u);
    b.y = mix(b.y, 175 + sin(b.t * 2.7) * 66, u);
    if (b.cd <= 0) {
      const plan = patterns[region];
      b.attack = plan[b.step++ % plan.length];
      b.state = "windup";
      b.cd = 2 * b.beat;
      if (b.attack === "silence") {
        b.wallX = center + (p.x < center ? 280 : -280);
        b.gap = angry ? 125 : 189;
        music.fx("hush");
      }
      if (b.attack === "clock") music.fx("tick", b.beat);
      if (b.attack === "rush") {
        b.destY = clamp(p.y - 18, 86, 251);
        music.fx("warn");
      }
      if (b.attack === "slam") {
        b.destX = clamp(p.x, center - 240, center + 240);
        music.fx("warn");
      }
    }
  } else if (b.state === "windup") {
    if (b.attack === "rush") b.y = ease(b.y, b.destY, 400 * dt);
    if (b.attack === "slam") {
      b.x = ease(b.x, b.destX, 970 * dt);
      b.y = ease(b.y, 79, 500 * dt);
    }
    if (b.cd <= 0) {
      b.state = "hover";
      b.cd = (angry ? 2 : 3) * b.beat;
      const bonus = angry ? 2 : 0;
      switch (b.attack) {
        case "fan":
          volley(b, 3 + bonus + 2 * floor(region / 2), 0.26, 158 + region * 14);
          break;
        case "rush":
          b.state = "rush";
          b.side *= -1;
          music.fx("dash");
          break;
        case "slam":
          b.state = "slam";
          break;
        case "silence":
          chordWall(b, (x, y) => shootAt(x, y, x > center ? PI : 0, angry ? 257 : 228, 9, "chord"));
          music.fx("chord");
          break;
        case "petals":
          for (let i = 0; i < 10 + bonus; i++) {
            const angle = (TAU * i) / (10 + bonus) + b.t;
            const petal = shootAt(b.x, b.y, angle, 162 + 14 * (i % 2), 7, "petal");
            petal.turn = i % 2 ? 1.16 : -1.16;
          }
          music.fx("petals");
          break;
        case "clock": {
          for (let i = 0; i < 12; i++) shootAt(b.x, b.y, (i * PI) / 6, (i % 3 ? 140 : 204) + 12 * region, 7, "cog");
          if (angry) volley(b, 1, 0, 223);
          music.fx("enemy");
          break;
        }
        case "rain":
        case "forge": {
          const n = 5 + bonus;
          for (let i = 0; i < n; i++) {
            const x = clamp(p.x + (i - floor(n / 2)) * 82, center - 307, center + 307);
            dangerLine(x, -10, 300, 0.56 + abs(i - floor(n / 2)) * 0.12, b.attack === "rain" ? "drop" : "beam");
          }
          volley(b, 1);
          break;
        }
      }
    }
  } else if (b.state === "rush") {
    const dest = center + b.side * 212;
    b.x = ease(b.x, dest, (angry ? 655 : 510) * dt);
    if (b.x === dest) {
      b.cd = 2 * b.beat;
      b.state = "hover";
    }
  } else if (b.state === "slam") {
    b.y = ease(b.y, 250, 610 * dt);
    if (b.y === 250) {
      shake(5);
      music.fx("crash");
      burst(b.x, 295, "#ff963b", 22);
      for (const dir of [0, PI]) {
        shootAt(b.x, 281, dir, 224, 11, "cog");
        if (angry) shootAt(b.x, 244, dir, 160, 8, "cog");
      }
      b.side = b.x > center ? 1 : -1;
      b.state = "hover";
      b.cd = 3 * b.beat;
    }
  }
  contact(b);
}
function soundscape(state, scene, t) {
  if (t < state.nextCall) return;
  const step = state.calls++;
  music.fx("ambient", { scene, step });
  state.nextCall = t + (mode === "lookout" ? 4.1 : 6.2) + noise(step + 17 * scene) * 2.24;
}
function update(dt) {
  const g = game,
    p = g.p;
  // A world can be awake before the starting signal. Pausing stops it, too.
  g.skyTime += dt;
  if (!g.finish && !g.dead && !g.boss && !g.practice && !g.vault && !g.countdown) {
    soundscape(g, g.race ? 12 + g.region : g.festival ? g.region * 3 : g.index, g.skyTime);
  }
  // Opening the Bell Run link, picking a trio and checking the map cost no time.
  // Jump and dash use fresh presses so holding a controller's A after selecting
  // the course doesn't also start the clock.
  if (
    g.festival &&
    !g.t &&
    !pressed("jump") &&
    !pressed("dash") &&
    !["left", "right", "shoot"].some((a) => held(a) || pressed(a))
  ) {
    g.intro = 0.34;
    if (g.toast || g.sparks.length || g.waves.length) fxUpdate(dt);
    return;
  }
  if (g.countdown > 0) {
    const beat = Math.ceil(g.countdown / 0.7);
    g.countdown = max(0, g.countdown - dt);
    if (!g.countdown) {
      music.play(8 + g.region);
      music.fx("go");
      if (held("dash")) p.dashBuffer = 0.12;
      if (held("jump")) p.buffer = 0.15;
      toast("GO!", mint, 0.65);
    } else if (Math.ceil(g.countdown / 0.7) < beat) music.fx("count");
    return;
  }
  // The rival keeps racing during a stumble, a hit and a checkpoint restart.
  if (g.race && !g.finish) g.elapsed += dt;
  if (g.freeze > 0) {
    g.freeze = max(0, g.freeze - dt);
    return;
  }
  fxUpdate(dt);
  if (g.dead) {
    if ((g.dead -= dt) <= 0) {
      if (g.rush) {
        g.dead = 0;
        changeMode("results");
        music.play(12);
      } else respawn();
    }
    return;
  }
  if (g.finish) {
    if ((g.finish -= dt) <= 0) {
      if (g.rush && g.rush.length < 4) {
        startRush(g);
        return;
      }
      g.finish = 0;
      changeMode("results");
      music.play(12);
    }
    return;
  }
  g.t += dt;
  if (!g.race) g.elapsed += dt;
  g.intro = max(0, g.intro - dt);
  g.chain = max(0, g.chain - dt);
  g.encore = max(0, g.encore - dt);
  if (g.practice && !g.encore && g.charge < 100) charge(32 * dt);
  if (!g.chain) g.combo = 0;
  updatePlatforms(dt);
  updatePlayer(dt);
  if (g.dead || g.finish) return;
  updateItems(dt);
  updateInstruments(dt);
  if (g.switches.length) {
    updateDoor(g);
    if (game !== g) return;
  }
  if (g.wilds.length) updateWild(g);
  updateChoir(dt);
  updateShots(dt);
  updateEnemies(dt);
  updateHazards(dt);
  if (g.boss) updateBoss(dt);
  updateHostile(dt);
  // Short strafes stay inside the frame. A sustained run pans into the route.
  if (abs(p.vx) > 130) g.look = ease(g.look, p.vx < 0 ? 416 : 196, dt * 242);
  const follow = p.x - g.look;
  let dest = clamp(clamp(g.cam, follow - 13, follow + 13), 0, g.width - W);
  if (g.boss || g.cleared) dest = g.arena;
  // The rail carries Belle up faster than a running jump. Look ahead on
  // the curve so that the top of her arc stays clear of the controls.
  const targetY = p.ground?.royal
    ? clamp(railY(p.ground, p.x + p.vx * 0.075) - 155, -190, 0)
    : g.boss || g.cleared
      ? clamp(p.y - 108, -60, 0)
      : clamp(p.y - 130 + clamp(p.vy * 0.075, -27, 54), -190, 0);
  g.cam = mix(g.cam, dest, 1 - Math.exp(-dt * 14));
  g.camY = mix(g.camY, targetY, 1 - Math.exp(-dt * 10));
}
