// Run with node tests/campaign.cjs. Focused input checks use fixtures, then
// the full campaign player moves from start to finish using only game inputs.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

// Walk the vault with keyboard input, including jumps between the petals
// and the ride to the far dock. Only the approach to the checkpoint uses a fixture.
function crossVault(g) {
  const banks = g.platforms.filter((a) => a.kind === "ground");
  function frame(right = false, jump = false) {
    const codes = ["KeyJ", ...(right ? ["KeyD"] : []), ...(jump ? ["Space"] : [])];
    for (const code of ["KeyJ", "KeyD", "Space"]) {
      if (held(actions[code]) !== codes.includes(code))
        handlers[codes.includes(code) ? "keydown" : "keyup"]({ code, preventDefault() {} });
    }
    advance(tick);
  }
  const { p } = g;
  function hop(to, where) {
    frame();
    for (let i = 0; game === g && i < 195; i++) {
      const target = to();
      frame(p.x < target - 8, i < 43 || i > 53);
      if (i > 3 && p.ground && where()) return;
    }
    if (game === g)
      throw Error(
        "missed jump " +
          g.index +
          " lit " +
          g.lights +
          " position " +
          round(p.x) +
          "," +
          round(p.y) +
          " target " +
          round(to()) +
          " on " +
          p.ground?.kind,
      );
  }
  for (const [j, b] of g.switches.entries()) {
    const a = b.parts[0],
      next = banks[j + 1];
    for (let i = 0; i < 145 && (p.x < a.ox - 52 || !a.active); i++) frame(p.x < a.ox - 52);
    if (!a.active) throw Error("missed switch " + g.index + " / " + j);
    hop(
      () => a.x + a.w / 2,
      () => b.lit,
    );
    if (a.dx || a.dy) for (let i = 0; i < 210 && hypot(a.ox + a.dx - a.x, a.oy + a.dy - a.y) > 12; i++) frame();
    if (b.id === 41)
      hop(
        () => b.parts[2].x + 54,
        () => p.ground === b.parts[2],
      );
    hop(
      () => next.x + 58,
      () => p.ground === next,
    );
  }
  for (let i = 0; i < 240 && game === g; i++) frame(true);
  if (game === g) throw Error("crown missed");
  clearControls();
}
function testVaults() {
  const key = (code, down = true) => handlers[down ? "keydown" : "keyup"]({ code, preventDefault() {} });
  function approach(i) {
    clearControls();
    startStage(i);
    const g = game,
      p = g.p,
      b = g.gate;
    assert(!b.rung && b.id === vaultId(i) && vaultStage(b.id) === i);
    g.cam = b.x - 196;
    p.x = b.x;
    p.y = b.base;
    p.ground = g.platforms.find((a) => a.kind === "ground" && p.x >= a.x && p.x < a.x + a.w);
    advance(tick);
    return g;
  }
  const before = JSON.stringify(save.records);
  // The first burst rings Lift without losing the foe. The lift waits
  // through a short run-up, then carries a late jumper up the track.
  startStage(0);
  key("KeyD");
  key("KeyJ");
  advance(tick);
  const lift = game.switches[1].parts[0];
  assert(game.p.lock && game.switches[1].rung);
  for (let f = 1; f < 180; f++) {
    if (f === 42) key("Space");
    if (f === 66) key("KeyD", false);
    advance(tick);
  }
  assert(game.p.ground === lift && lift.y < lift.oy - 25 && !game.hits);
  const late = approach(0);
  ringSwitch(late.gate);
  key("KeyD");
  for (let f = 0; f < 80 && late.p.x < late.gate.x + 106; f++) advance(tick);
  assert(late.p.x > late.gate.x + 103 && atDoor(late));
  key("KeyS");
  advance(tick);
  assert(game.vault && game.outer === late, "late tap while running missed the arch");
  returnFromVault();
  for (let i = 0; i < stages.length; i++) {
    const g = approach(i);
    assert.equal(g.switches.length, 5);
    assert(!g.gate.rail);
    const p = g.p;
    key("Space");
    for (let n = 0; n < 24; n++) advance(tick);
    key("Space", false);
    assert(g.gate.rung && !g.vault && g.cp.id === 1, "key did not open " + i);
    key(i % 2 ? "ArrowDown" : "KeyS");
    advance(tick);
    assert(game.vault && game.index === i && !game.gate && !game.bossStage);
    clearControls();
    const outside = g.elapsed,
      room = game;
    if (i === 0) {
      key("Escape");
      advance(tick);
      assert.equal(mode, "pause");
      assert.equal(room.elapsed, 0);
      key("Escape");
      key("KeyD");
      for (let f = 0; f < 120 && !room.p.hurt; f++) advance(tick);
      assert(
        room.p.hurt > 0 && room.p.hp === life() && room.p.x < 260,
        "missed crossing should return Belle to safety",
      );
      clearControls();
    }
    crossVault(room);
    assert.equal(room.lights, room.switches.length);
    assert(game === g && p === g.p && !game.vault && game.gate.rail && game.shield && game.charge === 100);
    assert(g.elapsed === outside && save.vaults & (1 << i));
    key("KeyD");
    key("Space");
    key("KeyJ");
    let frames = 0,
      landed = 0;
    for (let j = 0; j < 400 && landed < 74; j++) {
      if (j === 66) key("Space", false);
      advance(tick);
      if (p.ground === g.gate.rail && p.vx > 580) frames++;
      else if (frames && (landed || p.ground)) landed++;
    }
    assert(frames > 100 && landed === 74 && !g.hits, "unsafe Crown Rail " + i);
    assert.equal(
      g.items
        .filter((a) => a.royal)
        .map((a) => a.pitch)
        .join(""),
      bridgeSongs[i],
    );
    assert(g.gate.rail.finale > 0 && g.gate.rail.played === 8, "missed rail melody " + i);
    assert.equal(save.wild, 0, "a rail performance should not award a Wild Star");
    const next = approach(i);
    assert.equal(next.platforms.filter((a) => a.royal).length, 1);
    const frost = next.switches.find((a) => a.id === 43);
    touchSwitches(frost.x, frost.y, 1);
    assert(
      next.hazards.some((h) => h.frozen),
      "no trap on ice route " + i,
    );
    key("KeyS");
    advance(tick);
    assert(game.vault);
    key("KeyS", false);
    advance(tick);
    key("KeyS");
    advance(tick);
    advance(tick);
    assert(game === next && !next.shield && next.gate.blocked, "held Down caused re-entry");
  }
  assert.equal(save.vaults, 4095);
  const saved = approach(0),
    rail = saved.gate.rail;
  ringSwitch(saved.gate);
  const x = rail.x + 8,
    y = floorAt(rail, x);
  Object.assign(saved.p, { ground: rail, x, y, vx: 630 });
  key("KeyD");
  key("KeyS");
  key("Space");
  advance(tick);
  assert(game === saved && !saved.p.ground && saved.p.y > y, "Down + Jump should drop through an unlocked rail");
  clearControls();
  assert.equal(JSON.stringify(save.records), before);
  startRush();
  assert(!game.switches.length);
  startBellRun();
  assert(!game.switches.length);
  soundcheck();
  assert(!game.switches.length);
  startRace(0);
  assert(!game.switches.length);
}

// Drop onto both edges and the centre of every outdoor deck at different
// points in the course animation. Old ledges and rails must not steal a ride.
function testOutdoorDecks() {
  for (let stage = 0; stage < stages.length; stage++) {
    for (const [offset, t, unlocked] of [
      [0.12, 0, false],
      [0.26, 0.57, true],
      [0.5, 1.72, true],
      [0.88, 2.87, false],
    ]) {
      save.vaults = unlocked ? 1 << stage : 0;
      for (let index = 1; index <= 4; index++) {
        for (let leaf = 0; leaf < (index === 2 ? 3 : 1); leaf++) {
          startStage(stage);
          const g = game,
            p = g.p,
            b = g.switches[index],
            a = b.parts[leaf];
          const where = stageID(stage) + " " + instruments[b.id].name + " deck " + leaf + " at " + offset;
          g.enemies = [];
          g.t = t;
          touchSwitches(b.x, b.y, 1);
          g.t += leaf * 0.14;
          updatePlatforms(tick);
          Object.assign(p, { x: a.x + a.w * offset, y: a.y - 25, vy: 200, ground: null, hurt: 4 });
          for (let f = 0; f < 28 && p.ground !== a; f++) advance(tick);
          assert(p.ground === a, "Blocked landing on " + where);
          if (!a.dx && !a.dy) continue;
          for (let f = 0; f < 260 && (a.travel ?? 0) < 0.999; f++) {
            advance(tick);
            assert(p.ground === a && Math.abs(p.x - a.x - offset * a.w) < 1, "Lost passenger on " + where);
          }
          assert(a.travel >= 0.999, "Dock not reached on " + where);
        }
      }
    }
  }
}

// A continuous run. Only the flowers need jumps. In particular, neither
// a lift nor a ferry should let a passenger run into an empty gap.
function sprintVaults() {
  for (let lead = 0; lead < belles.length; lead++) {
    setTrio(lead);
    save.auto = lead % 2 === 1;
    for (let i = 0; i < stages.length; i++) {
      clearControls();
      startStage(i);
      ringSwitch(game.gate);
      startStage(i, null, "vault");
      const room = game,
        p = room.p;
      pressedKeys.add("right");
      if (!save.auto) pressedKeys.add("shoot");
      let release = 0;
      for (let n = 0; n < 1200 && game === room; n++) {
        const next = room.switches.find((b) => !b.lit);
        const approach = next?.id === 41 && p.x >= next.parts[0].x - 100;
        const flower = p.ground?.kind === "machine" && room.switches[p.ground.switch].id === 41;
        if (p.ground && (approach || flower) && n > release) {
          edges.add("jump");
          pressedKeys.add("jump");
          release = n + (flower ? 42 : 54);
        }
        if (n === release) pressedKeys.delete("jump");
        advance(tick);
        assert(!p.hurt, belles[lead].name + " fell in " + vaultNames[i]);
      }
      assert(game === room.outer && game.shield, belles[lead].name + " missed the crown in " + vaultNames[i]);
    }
  }
}
function testControls() {
  const key = (code, down = true) => handlers[down ? "keydown" : "keyup"]({ code, preventDefault() {} });
  const frames = (n) => {
    for (let i = 0; i < n; i++) advance(tick);
  };
  const tap = (code) => {
    key(code);
    key(code, false);
  };
  function fresh() {
    clearControls();
    startStage(0);
    frames(1);
    return game.p;
  }
  let p = fresh();
  tap("Digit9");
  assert.equal(save.belle, 0, "Stella was available before any bells were collected");
  tap("Digit0");
  assert.equal(save.belle, 0, "Tempo was available before any races were won");
  const foe = game.enemies[0];
  key("KeyD");
  key("KeyJ");
  frames(10);
  assert(p.vx > 290 && p.lock === foe, "failed to acquire while running");
  key("KeyA");
  key("Space");
  frames(9);
  assert(
    p.vx < 0 && p.vy < 0 && p.aimFace === 1 && p.face === -1 && p.lock === foe,
    "jumping reversal broke the lock",
  );
  key("KeyK");
  frames(12);
  assert(
    p.dash > 0 && p.vx < 0 && game.shots.length >= 3 && game.shots.every((s) => s.vx > 0),
    "cannot fire while dashing away",
  );
  key("KeyA", false);
  key("Space", false);
  frames(28);
  assert(p.vx > 0 && foe.hp <= 0, "missed the locked moving target");
  key("KeyX");
  key("KeyJ", false);
  assert(held("shoot"), "releasing one of two fire keys stopped both");
  key("KeyX", false);
  assert(!held("shoot"));
  key("KeyD", false);
  const stopAt = p.x;
  frames(11);
  assert(p.vx === 0 && p.x - stopAt < 14, "excessive sliding after release");

  p = fresh();
  tap("KeyX");
  frames(16);
  assert.equal(game.shots.length, 2, "quick tap lost its follow-up");
  tap("KeyJ");
  frames(14);
  assert.equal(game.shots.length, 3, "tap during cooldown was lost");
  tap("Digit3");
  assert(save.belle === 2 && p.lock === game.enemies[0]);
  tap("Digit1");
  p = fresh();
  tap("KeyQ");
  key("ArrowRight");
  frames(20);
  assert(save.auto && game.shots.length === 2);
  tap("KeyQ");
  frames(2);
  assert(!p.lock && !save.auto);
  key("ArrowRight", false);
  resetKeys(true);
  key("Space");
  frames(2);
  assert(p.ground && p.lock, "alternate space binding did not fire");
  key("KeyW");
  frames(2);
  assert(p.vy < 0 && p.lock);
  tap("Escape");
  assert(mode === "pause" && !held("shoot") && !held("jump"));
  tap("Escape");
  resetKeys(false);

  function runway() {
    const hero = fresh();
    game.items = [];
    game.platforms = game.platforms.filter((a) => a.kind !== "ledge");
    game.enemies = [];
    return hero;
  }

  p = runway();
  key("KeyD");
  frames(65);
  assert.equal(p.vx, 402);
  const brake = p.x;
  key("KeyD", false);
  frames(6);
  assert(!p.vx && p.x - brake < 8, "running stop slid too far");
  function jumpRange(steps, dashAt) {
    const hero = runway();
    key("KeyD");
    frames(50);
    const start = hero.x;
    if (dashAt === 0) tap("KeyK");
    key("Space");
    frames(1);
    assert(hero.vy < 0 && !hero.dash, "jump must interrupt dash immediately");
    let top = hero.y;
    for (let i = 1; i < 112 && !hero.ground; i++) {
      if (i === steps) key("Space", false);
      if (i === dashAt) tap("KeyK");
      frames(1);
      assert.equal(hero.jumps, hero.ground ? 0 : 1, "dash spent the air jump");
      top = Math.min(top, hero.y);
    }
    assert(hero.ground);
    return { distance: hero.x - start, height: hero.y - top };
  }
  const low = jumpRange(1),
    high = jumpRange(60),
    long = jumpRange(60, 0);
  assert(low.height < 55 && high.height > 98 && high.distance > 280 && long.distance > 344);
  for (const delay of [1, 4, 8]) {
    const late = jumpRange(60, delay);
    assert(late.height === high.height && late.distance > 344, "a slightly late dash flattened the long jump");
  }
  key("Space");
  frames(1);
  assert(game.p.vy < 0 && game.p.vx > 475, "landing jump lost its momentum");
  p = runway();
  p.x = 1025;
  key("KeyD");
  frames(11);
  assert(!p.ground && p.coyote);
  tap("Space");
  frames(1);
  assert(p.vy < 0 && p.jumps === 1, "edge jump used up the air jump");

  p = runway();
  Object.assign(p, { ground: null, y: 286, vy: 460, coyote: 0, jumps: 2 });
  tap("Space");
  frames(1);
  assert(p.vy < 0 && p.jumps === 1, "pre-landing jump was lost");
  p = runway();
  key("Space");
  key("KeyJ");
  frames(31);
  key("KeyS");
  tap("KeyK");
  frames(2);
  assert(p.dive && p.vy > 950 && game.shots.length > 0);
  frames(13);
  assert(!p.dive && p.spring && p.vy < -565 && p.jumps === 1 && held("shoot"), "Bell Drop failed to rebound");
  key("KeyS", false);
  key("Space", false);
  tap("Space");
  frames(1);
  assert(p.jumps === 2 && p.vy < 0);

  p = runway();
  const rail = game.platforms.find((a) => a.kind === "staff");
  p.x = rail.x + 55;
  Object.assign(p, { y: floorAt(rail, p.x) - 2, vy: 370, cool: 0.3, ground: null });
  key("KeyD");
  frames(27);
  assert(p.ground === rail && !p.cool && p.vx >= 600, "rail did not accelerate and refresh the dash");
  frames(102);
  assert(!p.ground && p.vy < 0 && p.boost && p.jumps === 1, "rail exit did not launch the runner");

  p = runway();
  Object.assign(p, { ground: null, x: 1060, y: 339, vy: 690, coyote: 0, jumps: 2 });
  key("KeyD");
  frames(1);
  assert(game.rescue && p.hp === life() - 1 && !p.cool && p.vy < 0 && p.jumps === 1);
  frames(90);
  assert(p.x > 1250 && p.hp === life() - 1, "held direction caused a second fall");

  // Drop the three real medals together to exercise collection and the choir.
  p = fresh();
  game.enemies = [];
  for (const a of game.items.filter((a) => a.type === "bell")) {
    a.x = p.x;
    a.y = p.y - 18;
  }
  frames(1);
  assert(game.shield && game.bells === 7 && game.choir.length === 3 && game.charge === 100);
  tap("KeyL");
  frames(1);
  assert(game.encore === choirDuration && game.charge === 0);
  shootAt(p.x + 36, p.y - 17, Math.PI, 230);
  frames(9);
  assert(game.hostile.length === 0 && game.shield && p.hp === life());
  tap("KeyK");
  frames(1);
  assert(p.dash && p.cool === dashCooldown / 2);
  frames(120 * 4);
  assert.equal(game.encore, 0);

  // Check actual projectile behavior at the same range, with no other enemies.
  function volleyFrom(id, running = false) {
    const hero = fresh();
    tap("Digit" + id);
    game.items = [];
    game.enemies = [207, 260].map((x) => ({ ...game.enemies[0], x, y: hero.y - 17, r: 12, hp: 10, lo: x, hi: x }));
    if (running) {
      key("KeyD");
      hero.vx = 402;
    }
    tap("KeyJ");
    advance(tick);
    return game.enemies;
  }
  function travel(n) {
    for (let i = 0; i < n; i++) updateShots(tick);
  }
  let pair = volleyFrom(5);
  travel(16);
  assert.deepEqual(
    pair.map((e) => e.hp),
    [7, 8],
    "missing Ember's splash",
  );
  pair = volleyFrom(6);
  travel(16);
  assert(pair[0].frost > game.t && pair[0].hp === 9);
  game.p.cd = 0;
  advance(tick);
  travel(16);
  assert(pair[0].hp === 6 && !pair[0].frost, "ice should shatter on the next hit");
  pair = volleyFrom(7);
  travel(26);
  assert(game.shots[0]?.returning && pair[0].hp === 8);
  const disc = game.shots[0];
  shootAt(disc.x, disc.y, Math.PI);
  travel(30);
  assert(game.hostile[0].life === 0 && pair[0].hp === 7 && !game.shots.length, "Riff's return missed");
  pair = volleyFrom(8);
  const slow = game.p.cd;
  travel(27);
  assert(pair[1].hp === 10);
  pair = volleyFrom(8, true);
  travel(27);
  assert(game.p.cd < slow && pair[1].hp < 10, "sprint should speed up and pierce with Zest");
  tap("Digit1");

  // Swap leads without disturbing movement, held keys, power-ups or target tracking.
  p = fresh();
  assert.equal(roster().length, 28);
  key("KeyD");
  key("KeyJ");
  frames(6);
  const locked = p.lock,
    running = p.vx;
  p.power = "echo";
  p.powerTime = 8;
  tap("Digit2");
  tap("KeyR");
  assert.equal(save.belle, 10);
  tap("Digit0");
  assert.equal(save.belle, 19);
  tap("KeyR");
  assert(save.belle === 1 && save.partner === 19);
  assert(p.lock === locked && p.vx === running && held("shoot") && p.power === "echo");
  for (const id of [20, 19, 1]) {
    tap("KeyT");
    assert.equal(save.belle, id);
    assert(p.lock === locked && held("shoot") && held("right") && p.vx === running && p.power === "echo");
  }
  assert.equal(new Set(game.cast).size, 28);
  assert(!game.cast.includes(8) && !game.cast.includes(9));
  const lastBell = game.items.find((b) => b.type === "bell" && b.id === 2);
  lastBell.x = p.x;
  lastBell.y = p.y - 18;
  frames(1);
  assert(game.choir[0].bell === 2 && friendID(0) === 19, "missing the first two bells cost us our partner");
  game.shots = [];
  game.choir[0].cd = 0;
  updateChoir(tick);
  assert(game.shots[0].voice === "ball", "duet partner fired a generic note");
  tap("KeyR");
  assert(friendID(0) === 1);
  assert.equal(new Set(game.cast.slice(1)).size, 27);
  assert(!game.cast.slice(1).includes(save.belle));
  save.bindings = { shoot: "KeyR" };
  mapKeys();
  assert(actions.KeyR === "shoot" && primary.swap !== "KeyR", "lost an existing R binding");
  resetKeys(false);
  editing = "swap";
  remap("KeyT");
  tap("KeyT");
  assert.equal(save.belle, 1);
  resetKeys(false);
  tap("Digit1");
  tap("KeyR");

  pair = volleyFrom(1);
  shootAt(153, pair[0].y, PI);
  travel(18);
  assert(game.hostile[0].life === 0 && pair[0].hp === 6, "Pip missed the orb or the charge");
  pair = volleyFrom(2);
  pair[0].hp = 1;
  travel(55);
  assert(pair[0].hp === 0 && pair[1].hp === 9, "Honey's second bee did not retarget");
  pair = volleyFrom(2);
  game.shots = [];
  game.p.cd = 0;
  aim = { x: pair[1].x - game.cam, y: pair[1].y - game.camY };
  updateAim(tick);
  travel(1);
  assert(game.shots.length === 2 && game.shots.every((b) => b.lock === pair[1]), "Honey ignored the pointed target");
  pair = volleyFrom(3);
  travel(15);
  assert(game.shots.some((b) => b.voice === "fall" && b.vy > 0) && pair[0].hp === 8);
  travel(30);
  assert.equal(pair[0].hp, 7, "Vesper's second crescent missed");
  pair = volleyFrom(4);
  travel(21);
  assert(game.shots.some((b) => b.voice === "flower"));
  travel(85);
  assert.equal(pair[0].hp, 6, "Fern should plant one sunflower with two seeds");
  pair = volleyFrom(5);
  game.p.sequence = 2;
  game.p.cd = 0;
  game.shots = [];
  updateAim(tick);
  for (const x of [151, 235]) shootAt(x, pair[0].y, PI);
  travel(28);
  assert(
    game.hostile.every((o) => o.life === 0) && pair.every((e) => e.hp === 7),
    "Marina's crest should sweep the whole line",
  );
  pair = volleyFrom(6);
  const cold = game.p.cd;
  for (let i = 0; i < 5; i++) {
    game.p.burst = 1;
    game.p.cd = 0;
    updateAim(tick);
  }
  assert(game.shots.at(-1).fast && game.p.cd < cold);
  game.t += 0.6;
  game.p.burst = 1;
  game.p.cd = 0;
  updateAim(tick);
  assert.equal(game.p.cd, cold, "Tinker's gears should cool down");
  pair = volleyFrom(7);
  frames(40);
  assert.equal(pair[0].hp, 6, "one Pepper tap should fire a complete three-shot phrase");
  p = runway();
  key("KeyJ");
  frames(49);
  assert.equal(p.sequence, 1);
  key("KeyJ", false);
  frames(20);
  assert.equal(p.sequence, 3, "releasing fire midway cut off Pepper's last chili");
  p = runway();
  aim = { x: 395, y: 75 };
  edges.add("shoot");
  frames(22);
  assert(game.shots.length === 3 && game.shots.every((b) => b.vy < -270), "Pepper lost mouse aim after one shot");
  assert(!aim, "mouse tap left controls stuck in manual aim");
  p = runway();
  tap("Digit8");
  tap("KeyK");
  frames(1);
  assert(game.shots.length === 3 && game.shots.every((b) => b.voice === "claw"));
  pair = volleyFrom(9);
  travel(14);
  assert.equal(game.shots.filter((b) => b.voice === "shard").length, 3);
  travel(13);
  assert(pair[0].hp === 8 && pair[1].hp < 10, "Prism should refract toward a different target");
  p = runway();
  tap("Digit0");
  tap("Space");
  frames(5);
  assert(game.shots[0]?.hops === 1 && game.shots[0].vy < 0 && p.vy < 0, "Pogo's jump did not bounce a ball");
  p = runway();
  const marker = { x: 465, y: p.y - 84 };
  aim = { x: marker.x - game.cam, y: marker.y - game.camY };
  updateAim(tick);
  const ball = game.shots[0];
  travel(Math.round((marker.x - ball.x) / (ball.vx * tick)));
  assert(hypot(ball.x - marker.x, ball.y - marker.y) < 6, "Pogo's throw missed the cursor");
  tap("KeyR");
  tap("Digit1");

  // Soundcheck starts as a trio and keeps the campaign clean even at the right edge.
  const before = JSON.stringify(save);
  clearControls();
  soundcheck();
  assert(game.practice && game.choir.length === 2 && friendID(0) === 19 && friendID(1) === 20);
  key("KeyJ");
  frames(1);
  assert(game.shots.some((s) => s.voice === "ball"));
  key("KeyJ", false);
  tap("KeyL");
  frames(2);
  assert(game.encore && game.enemies.some((e) => e.hp <= 0));
  key("KeyD");
  frames(120 * 12);
  assert(game.charge === 100 && game.enemies.every((e) => e.hp === e.full));
  assert(mode === "play" && game.p.x > 600 && game.p.hp === life() && !game.hits);
  assert.equal(JSON.stringify(save), before, "practice changed a save");
  tap("Escape");
  restart();
  assert(game.practice && game.p.x === game.cp.x && !game.elapsed && mode === "play");

  // Each shot in row three has a distinct effect, including after switching out.
  tap("KeyT");
  assert.equal(save.belle, 20);
  pair = volleyFrom(1);
  for (const x of [122, 152]) shootAt(x, pair[0].y, PI);
  travel(18);
  assert(game.hostile.every((o) => !o.life) && pair[0].hp === 6, "Clara did not catch both orbs");
  pair = volleyFrom(2);
  game.shots = [];
  game.p.cd = 0;
  game.p.sequence = 3;
  updateAim(tick);
  travel(22);
  assert(
    pair.every((e) => e.hp === 6),
    "Roxy's fourth shot missed a foe",
  );
  pair = volleyFrom(3);
  travel(19);
  assert(game.shots.some((s) => s.stuck === pair[0]));
  tap("KeyR");
  travel(30);
  assert.equal(pair[1].hp, 8, "swapping lost Mochi's pop");
  tap("KeyR");
  p = fresh();
  tap("Digit4");
  p.y -= 2;
  p.vy = 530;
  p.ground = null;
  frames(1);
  assert.equal(game.shots.filter((s) => s.voice === "drum" && s.fast).length, 2);
  pair = volleyFrom(5);
  game.p.sequence = 4;
  game.p.cd = 0;
  game.shots = [];
  updateAim(tick);
  assert.equal(game.shots.length, 5);
  pair = volleyFrom(6);
  travel(28);
  assert(
    pair.every((e) => e.hp === 8),
    "Maple's two leaves did not pierce",
  );
  pair = volleyFrom(7);
  game.shots = [];
  game.p.burst = 0;
  tap("Space");
  frames(8);
  tap("Space");
  frames(1);
  assert(game.arcs.length && pair[0].hp === 7, "thunder jump");
  pair = volleyFrom(8);
  const chargeBefore = game.charge;
  travel(19);
  assert(pair[0].hp === 7 && game.charge === chargeBefore + 4, "cowbell did not feed Ring");
  pair = volleyFrom(9);
  const orb = shootAt(204, pair[0].y - 78, 0);
  travel(45);
  assert(!orb.life && game.shots.some((b) => b.stuck), "Nova did not swallow an orb");
  travel(32);
  assert.equal(pair[1].hp, 9);
  pair = volleyFrom(0);
  pair.push({ ...pair[0], x: 162, y: pair[0].y - 57 });
  travel(47);
  assert(
    pair.every((e) => e.hp === 8),
    "Mira must strike three different targets",
  );
  pickBelle(0, 10, 20);

  p = fresh();
  editing = "jump";
  remap("KeyP");
  assert(editing && keyError && actions.KeyP === undefined);
  remap("KeyJ");
  assert(actions.Space === "shoot" && actions.KeyJ === "jump");
  key("Space");
  key("KeyJ");
  key("KeyD");
  frames(7);
  assert(p.lock && p.vy < 0 && p.vx > 0, "rebound keys did not work in combination");
  resetKeys(false);

  p = fresh();
  save.races = rivalRuns.map((r) => r.time - 0.1);
  tap("Digit0");
  assert(save.belle === 9 && !unlocked(8) && roster().length === belles.length - 1);
  startStage(0);
  assert(game.cast[0] === 9 && !game.cast.includes(8));
  tap("KeyK");
  frames(1);
  assert(game.double && game.shots[0]?.power === "choir", "Tempo did not leave a firing double");
  frames(180);
  assert(!game.double && game.enemies[0].hp <= 0);
  tap("Digit1");
  save.races = [];

  for (let n = 0; n < stages.length; n++) {
    clearControls();
    startStage(n);
    const first = game.sky[0];
    const road = game.platforms.find((a) => a.kind === "ground" && a.x < first.x && a.x + a.w > first.x);
    const hero = game.p;
    hero.x = first.x - 127;
    hero.y = road.y;
    game.cam = hero.x - 200;
    key("ArrowRight");
    key("KeyJ");
    tap("ShiftLeft");
    frames(10);
    assert(hero.link === first && game.shots.length, "failed to launch at sky bell");
    if (n === 0) {
      tap("Space");
      frames(2);
      assert(!hero.link && !hero.dash && hero.vy < 0, "jump did not exit the ride");
      tap("KeyK");
    }
    frames(170);
    assert(
      !hero.link && !hero.dash && game.sky.every((b) => b.taken),
      "could not finish the sky route in " + stageID(n),
    );
  }

  // Replay the keyboard guide. Keep shooting through the reversal, six swaps,
  // the rail, the whole sky chain and the last jump-then-dash.
  clearControls();
  startStage(0);
  const jumps = [
    [316, 473],
    [914, 1070],
    [1120, 1260],
    [1350, 1455],
    [1700, 1860],
    [2078, 2217],
    [4440, 4620],
    [4830, 4970],
    [5300, 5460],
    [5700, 5855],
    [6560, 6710],
    [6875, 7010],
    [7410, 7610],
    [7800, 7980],
    [8305, 8500],
    [8580, 8755],
    [8830, 8990],
    [9700, 9850],
    [10280, 10492],
  ];
  const taps = [
    [1120, "Digit2"],
    [2260, "Digit7"],
    [3128, "KeyK"],
    [3460, "Digit5"],
    [4100, "KeyK"],
    [4550, "KeyL"],
    [4750, "Digit3"],
    [6120, "Digit6"],
    [7120, "KeyK"],
    [8100, "Digit8"],
    [9150, "KeyL"],
    [9380, "KeyK"],
    [10302, "KeyK"],
  ];
  key("KeyJ");
  key("KeyD");
  frames(19);
  key("KeyA");
  frames(29);
  key("KeyA", false);
  let rodeRail = false,
    rangChoir = false;
  for (let i = 0; i < 30 * 120 && mode === "play"; i++) {
    const { x, ground } = game.p;
    if (ground?.kind === "staff") rodeRail = true;
    if (game.encore) rangChoir = true;
    const jump = jumps.some(([from, to]) => x >= from && x < to);
    if (jump !== held("jump")) key("Space", jump);
    if (x >= taps[0]?.[0]) tap(taps.shift()[1]);
    frames(1);
  }
  assert(mode === "results" && game.rank === "S" && game.elapsed < 24, "opening S route lost its pace");
  assert.equal(game.peal, 15, "opening guide missed a stage bell");
  assert(rodeRail && rangChoir && game.sky.every((b) => b.taken) && save.belle === 7);
  pickBelle(0);

  clearControls();
  save.auto = true;
  startRush();
  frames(120 * 14);
  assert(game.boss?.guard && game.boss.hp === game.boss.full / 2, "auto fire bypassed the shield");
  for (const missing of [0, 1, 3]) {
    game.p.hp = life() - missing;
    startRush(game);
    const gain = Math.min(2, missing);
    assert.equal(game.p.hp, life() - missing + gain);
    assert(game.toast.message.endsWith(gain ? "+" + gain + " HP" : "FULL HP"));
  }
}

// Use the earned roster. Check the two support volleys for every order of all
// 1,000 trios without replaying the whole campaign for every possible rotation.
function testTrios() {
  clearControls();
  soundcheck();
  const ids = roster();
  const records = JSON.stringify(save.records);
  let count = 0;
  for (const lead of ids)
    for (const partner of ids)
      for (const third of ids) {
        if (new Set([lead, partner, third].map(rowOf)).size !== 3) continue;
        pickBelle(lead, partner, third);
        assert.equal(friendID(0), partner);
        assert.equal(friendID(1), third);
        assert.equal(new Set(game.cast).size, ids.length);
        game.p.lock = game.enemies[0];
        game.shots = [];
        for (const f of game.choir) f.cd = 0;
        updateChoir(tick);
        assert.equal(game.shots[0].voice, belles[partner].shot);
        assert.equal(game.shots.at(-1).voice, belles[third].shot);
        count++;
      }
  assert.equal(count, 6000);
  assert.equal(JSON.stringify(save.records), records);
  pickBelle(0, 10, 20);
}

function testBells() {
  const frames = (n) => {
    for (let k = 0; k < n; k++) {
      time += tick;
      advance(tick);
    }
  };
  const tap = (code) => {
    handlers.keydown({ code, preventDefault() {} });
    handlers.keyup({ code });
  };
  openTower();
  tap("KeyQ");
  assert.equal(tower.stage, 39);
  assert.equal(new Set(instruments.map((a) => a.sound)).size, 56);
  for (let n = 0; n < 16; n++) {
    const id = wildId(n);
    assert(bellTuned(id) && wildScene(id) === n);
    openLookout(n);
    tap("KeyJ");
    assert.equal(lookout.wildTime, time);
    tap("Escape");
  }
  tap("KeyO");
  tap("KeyT");
  assert(mode === "lookout" && lookout.tour);
  for (let i = 0; i < 16; i++) {
    time = lookout.start + ((16 * i + 4) * 60) / album[14].bpm;
    updateLookout();
    assert.equal(lookout.scene, i % 4 === 3 ? 12 + floor(i / 4) : 3 * floor(i / 4) + (i % 4));
    assert.equal(lookout.wildTime, time);
  }
  tap("KeyT");
  assert(!lookout.tour && lookout.scene === 15);
  tap("ArrowRight");
  assert.equal(lookout.scene, 0);
  tap("Escape");
  assert.equal(save.wild, 0, "preview awarded a Wild Star");
  startStage(0);
  const wild = game.wilds[0];
  game.p.x = wild.x;
  game.p.y = wild.y + 17;
  game.cam = wild.x - 216;
  updateWild(game);
  assert(game.chase === wild && wild.rung);
  game.p.x += wingStep;
  updateWild(game);
  assert.equal(wild.caught, 1);
  assert.equal(game.score, 100);
  tap("Escape");
  const frozen = game.skyTime;
  frames(130);
  assert.equal(game.skyTime, frozen);
  tap("Escape");
  game.skyTime += chaseTime;
  updateWild(game);
  assert(!game.chase && !wild.rung && !save.wild, "missed flock did not reset");
  game.p.y = 299;
  game.p.x = wild.x - 177;
  game.charge = 100;
  tap("KeyL");
  frames(1);
  assert.equal(game.chase, wild, "Ring missed a nearby Wild Bell");
  const previous = game.score;
  for (let i = 1; i <= 8; i++) {
    game.p.x = wild.start + wingStep * i;
    updateWild(game);
  }
  assert(!game.chase && save.wild === 1);
  assert.equal(game.score - previous, 2400, "retry scored a bell twice");
  assert.equal(game.returning[0].length, 0, "a float changed midway across the screen");
  startStage(1);
  assert.equal(game.returning[0].join(), "24");
  assert.equal(homeBells(1).length, 0);
  const fx = music.fx;
  const replies = [];
  music.fx = (name, v) => {
    if (name === "instrument") replies.push(v.id);
  };
  for (let r = 0; r < 4; r++) {
    save.wild = (7 << (3 * r)) | (1 << (12 + r));
    openLookout(12 + r);
    tap("Space");
    replies.length = 0;
    time = lookout.first - 0.01;
    updateLookout();
    assert.equal(replies.length, 0);
    for (let i = 0; i < 4; i++) {
      time = lookout.first + lookout.beat * i;
      updateLookout();
      updateLookout();
      assert.equal(replies.length, i + 1);
      assert.equal(replies[i], 24 + 4 * i + r);
    }
  }
  music.fx = fx;
  save.wild = 0;
  openTower(27);
  for (let i = 0; i < 4; i++) tap("KeyQ");
  tap("KeyA");
  assert(tower.stage === 15 && !tower.jam.length, "a fresh save already has Daybreak");
  tap("KeyQ");
  for (const code of towerPads) tap(code);
  assert.equal(tower.jam.join(), "16,17,18,19");
  for (let i = 0; i < 10; i++) tap("KeyE");
  tap("KeyS");
  tap("KeyC");
  assert.equal(save.chime.join(), "16,17,18,19,1");
  tap("Backspace");
  assert.equal(save.chime.length, 5, "undo changed the saved tune");
  openTower();
  assert.equal(tower.jam.join(), save.chime.join());
  const heard = [];
  music.fx = (name, voice) => {
    if (name === "instrument") heard.push(voice.id);
  };
  function reachCheck(n) {
    startStage(n);
    const g = game,
      p = g.p,
      cp = g.checkpoints[0];
    g.enemies = [];
    g.hazards = [];
    g.soloAt = 0;
    p.x = cp.x;
    p.y = cp.y;
    p.hp = 3;
    g.cam = cp.x - 217;
    p.ground = g.platforms.find((a) => a.kind === "ground" && a.x <= p.x && p.x < a.x + a.w);
    frames(1);
    assert(g.cp === cp && p.hp === 4, "checkpoint heal");
  }
  reachCheck(0);
  assert.equal(heard.join(), "16");
  tap("Escape");
  frames(320);
  assert.equal(heard.length, 1, "chime advanced during pause");
  tap("Escape");
  frames(200);
  assert.equal(heard.join(), save.chime.join(), "wrong checkpoint chime");
  openTower();
  tap("KeyC");
  assert(!save.chime.length, "could not return to normal checkpoint bells");
  for (let i = 0; i < 4; i++) {
    reachCheck(i * 3);
    assert.equal(heard.at(-1), 16 + i);
  }
  openTower();
  tap("Escape");
  for (let n = 0; n < stages.length; n++) {
    startStage(n);
    const g = game,
      p = g.p;
    assert.equal(g.instruments.length, 4);
    assert(g.checkpoints.every((cp) => cp.bell === 16 + g.region));
    assert.equal(g.bridges.length, 2);
    assert.equal(g.bridges.flatMap((b) => b.keys.map((k) => k.pitch)).join(""), bridgeSongs[n]);
    const [bounce, blast, dash, call] = g.instruments;
    for (let j = 0; j < 4; j++) {
      const a = g.instruments[j];
      assert.equal(a.id, g.region * 4 + j);
      assert(!g.items.some((b) => b.type === "bell" && hypot(b.x - a.x, b.y - a.y) < 64));
    }
    g.hazards = [];
    g.soloAt = 0;
    g.enemies = [];
    function near(a) {
      p.x = a.x;
      p.y = a.y + 16;
      p.vx = p.vy = 0;
      p.ground = null;
      g.cam = max(0, p.x - 220);
      g.camY = min(0, p.y - 132);
    }
    near(bounce);
    p.y -= 44;
    p.vy = 420;
    frames(5);
    assert(p.vy < -300 && bounce.rung && !p.cool && p.jumps === 1, "landing on " + n);
    const after = g.score;
    ringInstrument(bounce);
    assert.equal(g.score, after);
    near(blast);
    p.x -= 145;
    const orb = { x: blast.x + 8, y: blast.y, vx: 0, vy: 0, type: "orb", life: 1, r: 5 };
    g.hostile.push(orb);
    projectile("", blast.x - 74, blast.y, 0, 835, 1, 4);
    frames(10);
    assert(
      blast.rung && orb.life <= 0 && g.shots.length && g.items.some((i) => i.type === "note" && i.x === orb.x),
      "shoot the blast bell",
    );
    near(dash);
    p.jumps = 2;
    p.cool = 0.4;
    frames(1);
    assert(!p.cool && p.jumps < 2 && p.boost > 1 && dash.rung);
    const strikes = heard.length;
    for (let j = 0; j < 360; j++) updateInstruments(tick);
    assert.equal(heard.length, strikes, "an idle touch kept playing a bell");
    near(call);
    p.x -= 132;
    g.charge = 100;
    tap("KeyL");
    frames(1);
    assert(call.rung && g.peal === 15 && g.parade > 7 && new Set(g.pets.map((a) => a.kind)).size === 4);
    for (let j = 0; j < 1000; j++) updateInstruments(tick);
    assert.equal(g.pets.length, 1);
    assert.equal(g.pets[0].kind, g.region);
    complete();
    assert.equal(save.records[n].peal, 15);
    assert.equal(g.unlockedBell, n % 3 === 2);
    assert.equal(instrumentCount(g.region), 4 * ((n % 3) + 1));
    // Cross every bridge on foot using only movement input from the approach.
    for (let j = 0; j < 2; j++) {
      startStage(n);
      const b = game.bridges[j],
        hero = game.p;
      game.enemies = [];
      game.hazards = [];
      game.soloAt = 0;
      hero.x = b.x - 66;
      hero.y = b.y;
      game.cam = hero.x - 220;
      hero.ground = game.platforms.find((a) => a.x + a.w === b.x && a.kind === "ground");
      pressedKeys.add("right");
      frames(13);
      assert(b.open && game.platforms.includes(b), "closed piano " + stageID(n));
      let crossed = false;
      for (let f = 0; f < 100 && hero.x < b.x + b.w + 34; f++) {
        frames(1);
        if (hero.ground === b) crossed = true;
      }
      assert(
        crossed && hero.x >= b.x + b.w && !game.hits && hero.ground?.kind === "ground",
        "piano crossing " + n + "-" + j + " at " + hero.x,
      );
      clearControls();
    }
  }
  assert.equal(instrumentCount(), 48);
  assert.equal(collection(), 0);
  startStage(0);
  complete();
  assert.equal(instrumentCount(), 48, "replay lost a quartet");
  const before = JSON.stringify(save.records);
  openTower();
  for (let i = 0; i < 4; i++) {
    for (const code of towerPads) tap(code);
    tap("KeyE");
  }
  assert.equal(tower.jam.join(), "8,9,10,11,12,13,14,15");
  assert.equal(tower.stage, 12);
  for (const code of towerPads) tap(code);
  assert.equal(tower.jam.join(), "12,13,14,15,16,17,18,19");
  tap("KeyE");
  for (const code of towerPads) tap(code);
  assert.equal(tower.jam.join(), "16,17,18,19,20,21,22,23");
  for (let i = 24; i < 56; i += 4) {
    tap("KeyE");
    for (const code of towerPads) tap(code);
    assert.deepEqual(Array.from(tower.jam.slice(-4)), [i, i + 1, i + 2, i + 3]);
  }
  tap("KeyC");
  assert.equal(save.chime.join(), "48,49,50,51,52,53,54,55");
  tap("KeyC");
  assert(!save.chime.length);
  tap("Space");
  frames(480);
  assert(tower.mode === "loop" && tower.cursor > 8);
  tap("Space");
  tap("Backspace");
  assert.equal(tower.jam.length, 7);
  tap("KeyR");
  frames(480);
  tap("Digit2");
  assert(tower.mode === "miss" && !echoCount());
  for (let n = 0; n < stages.length; n++) {
    assert.equal(tower.stage, n);
    const song = bridgeSongs[n];
    for (const phrase of [song.slice(0, 4), song.slice(4), song]) {
      frames(600);
      assert.equal(tower.mode, "copy");
      for (const note of phrase) tap("Digit" + (Number(note) + 1));
    }
    assert.equal(tower.mode, "won");
    assert.equal(echoCount(), n + 1);
    tap("Space");
  }
  assert.equal(JSON.stringify(save.records), before);
  tap("Escape");
  assert.equal(mode, "title");
}

// A short hop onto the desk bell, then take both rails and dash through the sky.
// This route rings everything using the normal right, fire, jump, dash and Ring inputs.
function testBellRun() {
  const before = JSON.stringify(save.records);
  const jumps = [
      [96, 134],
      [692, 868],
      [1382, 1550],
      [1804, 1980],
      [3590, 3752],
      [4350, 4512],
      [5334, 5461],
      [7320, 7485],
      [7700, 7855],
      [7867, 8055],
      [8315, 8480],
      [9103, 9290],
      [9532, 9730],
      [10542, 10695],
      [10711, 10802],
      [11239, 11344],
      [11860, 12043],
      [13285, 13416],
      [14790, 14950],
    ],
    dashes = [
      391, 531, 1022, 1250, 1388, 1808, 2755, 3168, 3593, 4011, 4354, 4800, 5080, 5338, 6570, 6888, 7320, 7702, 8317,
      8610, 9105, 9532, 9890, 10578, 10802, 11069, 11241, 11588, 11864, 12190, 13300, 14422, 14690, 14796, 15173,
      15365, 15491, 15814,
    ];
  startBellRun();
  const g = game,
    p = g.p;
  // Let the landing page sit with auto fire enabled, then make a fresh start.
  toggle("auto");
  padKeys.add("jump");
  for (let i = 0; i < 3 * 120; i++) advance(tick);
  padKeys.clear();
  save.auto = false;
  assert.equal(g.elapsed, 0);
  assert.equal(g.toast, null, "Auto fire tip should clear while the clock waits");
  assert.equal(g.peal, 0);
  assert.equal(g.shots.length, 0);
  assert(g.skyTime > 2.99 && g.t === 0, "waiting for the start froze the world");
  pressedKeys.add("right");
  pressedKeys.add("shoot");
  for (let frame = 0; frame < 31 * 120 && !g.finish; frame++) {
    const jump = jumps.some(([x, end]) => p.x >= x && p.x < end);
    if (jump && !held("jump")) edges.add("jump");
    if (jump) pressedKeys.add("jump");
    else pressedKeys.delete("jump");
    if (p.x >= dashes[0]) {
      edges.add("dash");
      dashes.shift();
    }
    if (g.charge === 100 && g.instruments.some((a) => !a.rung && hypot(a.x - p.x, a.y - p.y + 18) < 316))
      edges.add("ring");
    advance(tick);
  }
  assert(g.finish && g.elapsed < 30 && !g.hits && g.bells === 7, "Bell Run route");
  assert(
    g.instruments[0].bounce &&
      g.sky.every((b) => b.taken) &&
      g.bridges.length === 8 &&
      g.bridges.every((a) => a.open),
  );
  assert.equal(g.peal, 65535);
  assert.equal(g.wilds.length, 4);
  assert(
    g.wilds.every((a) => a.caught === 8),
    "Bell Run missed a flock",
  );
  assert.equal(save.bellRun.count, 16);
  restart();
  assert(game.festival && !game.peal);
  clearControls();
  advance(tick);
  assert.equal(game.elapsed, 0);
  edges.add("shoot");
  advance(tick);
  assert.equal(game.elapsed, tick);
  assert(game.shots.length);
  complete();
  assert.equal(save.bellRun.count, 16, "a faster run with fewer bells replaced the best");
  assert.equal(JSON.stringify(save.records), before);
  assert.equal(save.unlocked, 0);
  return clock(g.elapsed);
}

function playCampaign(hunt = false) {
  const results = [];
  const unlockedAtStart = unlocked(8);
  const hold = (name) => {
    if (!previous.has(name)) edges.add(name);
    pressedKeys.add(name);
  };
  function fight(g, p) {
    const b = g.boss;
    if (b.guard) {
      const next = b.guard.filter((a) => !a.taken).sort((a, c) => Math.abs(a.x - p.x) - Math.abs(c.x - p.x))[0];
      const dx = next.x - p.x,
        d = Math.abs(dx);
      if (d > 12) hold(dx < 0 ? "left" : "right");
      if (d > 215 && !p.cool) hold("dash");
      if (next.y < 220 && !p.dash && d < 130 && ((p.ground && p.y > 235) || p.vy < 0)) hold("jump");
      if (next.y > 220 && p.ground && p.y < 240) {
        hold("down");
        hold("jump");
      }
      return;
    }
    if (b.x < p.x) hold("left");
    else if (p.face === -1 || (b.x - p.x > 90 && p.x < g.arena + 106)) hold("right");
    if (p.ground ? g.t % 1.16 < 0.65 : p.vy < 0) hold("jump");
    if (g.charge === 100 && !b.intro && Math.abs(p.x - b.x) < 430) hold("ring");
    if (b.state === "rush" && Math.abs(b.x - p.x) < 105) hold("dash");
    if (!p.cool && !p.stun) {
      const incoming = g.hostile.some((s) => Math.hypot(s.x + s.vx * 0.12 - p.x, s.y + s.vy * 0.12 - p.y + 17) < 37);
      const slam = b.state === "slam" && Math.abs(b.x - p.x) < 83;
      if (slam || incoming || Math.hypot(b.x - p.x, b.y - p.y + 17) < 78) hold("dash");
    }
  }
  let previous = new Set();
  for (let n = 0; n < stages.length; n++) {
    if (save.unlocked < n) throw Error("Stage locked: " + stageID(n));
    startStage(n);
    const g = game,
      ground = g.platforms.filter((a) => a.kind === "ground");
    if (g.items.filter((a) => a.type === "bell").length !== 3) throw Error("Expected three bells");
    let air = 0,
      steps = 0;
    while (mode === "play" && steps++ < 120 * 120) {
      const p = g.p;
      pressedKeys.clear();
      if (!g.dead && !g.finish) {
        if (!save.auto) hold("shoot");
        if (g.boss) {
          fight(g, p);
        } else {
          if (
            hunt &&
            g.charge === 100 &&
            g.instruments.some((a) => !a.rung && Math.hypot(a.x - p.x, a.y - p.y + 18) < 332)
          )
            hold("ring");
          const road = ground.find((a) => a.x + a.w >= p.x - 8);
          const bell = g.items.find((a) => !a.taken && a.type === "bell");
          air = p.ground ? 0 : air + 1 / 120;
          if (!bell || bell.x - p.x >= 27) hold("right");
          if (bell && bell.x - p.x < -12) hold("left");
          if (p.ground) {
            // Jump through the two raised bells before the first enemy pack.
            if (hunt && ((n === 5 && p.x < 112) || (n === 6 && p.x > 246 && p.x < 300))) hold("jump");
            if (road.x + road.w - p.x < 49) hold("jump");
            for (const h of g.hazards) {
              const d = h.x - p.x;
              if (h.type === "wind" || h.type === "rain" || d <= 0) continue;
              if (d < 55 && p.y > h.y - 16) hold("jump");
              if (d < 70 && h.type === "laser") hold("dash");
            }
          } else if (
            air < 0.424 ||
            (air >= 0.485 && air < 0.82 && p.jumps < 2 && p.y > 60) ||
            (p.jumps === 2 && p.vy < 0)
          )
            hold("jump");
          if (bell && bell.x - p.x < 224) {
            const height = p.y - 18 - bell.y;
            if (p.ground && height > 24) hold("jump");
            if (!p.ground && p.jumps < 2 && p.vy >= 0 && p.vy <= 240 && height > 21) {
              if (previous.has("jump")) pressedKeys.delete("jump");
              else hold("jump");
            }
          }
        }
      }
      advance(tick);
      previous = new Set(pressedKeys);
      if (g.freeze < 0) throw Error("Negative hit stop timer");
    }
    if (mode !== "results" || g.bells !== 7 || g.choir.length !== 3 || (g.bossStage && !g.cleared))
      throw Error("Incomplete stage " + stageID(n) + " at " + g.p.x + " with bell mask " + g.bells);
    if (hunt) assert.equal(g.peal, 15, belles[save.belle].name + " missed a bell in " + stageID(n));
    if (hunt && save.belle === 0)
      assert(
        g.switches.every((b) => b.rung),
        "missed a world bell in " + stageID(n),
      );
    if (g.unlockedStella !== (!unlockedAtStart && n === stages.length - 1))
      throw Error("Incorrect Stella unlock on " + stageID(n));
    results.push({
      stage: stageID(n),
      level: stages[n][0],
      bells: bellCount(g.bells),
      rank: g.rank,
      retries: g.losses,
    });
  }
  if (!save.finished || save.records.length !== 12 || collection() !== 36 || !unlocked(8))
    throw Error("Missing completion record");
  const records = JSON.stringify(save.records);
  startRush();
  for (let i = 0; i < 120 * 100 && mode === "play"; i++) {
    pressedKeys.clear();
    if (game.boss && !game.dead) {
      if (!save.auto) hold("shoot");
      fight(game, game.p);
    }
    advance(tick);
    previous = new Set(pressedKeys);
  }
  if (mode !== "results" || game.rush.length !== 4 || !save.rushBest)
    throw Error("Boss rush failed on " + game.region);
  if (JSON.stringify(save.records) !== records) throw Error("Boss rush changed campaign records");
  return results;
}

function raceRun(index, fast = false) {
  clearControls();
  startRace(index);
  const g = game,
    points = [],
    rails = new Set();
  const ground = g.platforms.filter((a) => a.kind === "ground");
  let jumpUntil = -1,
    dashNext = 1,
    falls = 0,
    prevX = 80;
  function readPosition() {
    const p = g.p;
    points.push(round(p.x), round(p.y) * 4 + (p.ground ? 1 : 0) + (p.dash ? 2 : 0));
  }
  readPosition();
  while (g.countdown) advance(tick);
  for (let frame = 0; frame < 120 * 58 && !g.finish; frame++) {
    const p = g.p,
      x = p.x;
    if (x < prevX - 30) falls++;
    prevX = x;
    if (p.ground?.kind === "staff") rails.add(p.ground);
    pressedKeys.clear();
    pressedKeys.add("right");
    pressedKeys.add("shoot");
    const rail = g.platforms.find((a) => a.kind === "staff" && a.x > x && a.x - x < 224);
    const road = ground.find((a) => a.x + a.w > x - 8);
    const edge = road.x + road.w - x;
    const danger = g.hazards.find(
      (h) => !["rain", "wind"].includes(h.type) && h.x > x && h.x - x < 67 && p.y > h.y - 11,
    );
    const board = (fast || index > 1) && rail && x > rail.x - 135 && rail.y < p.y - 20 && rail.y >= p.y - 95;
    if (
      p.ground &&
      g.t > jumpUntil + 0.056 &&
      p.ground.kind !== "staff" &&
      !p.dash &&
      (edge < 49 || danger || board)
    ) {
      jumpUntil = g.t + (board || edge < 49 ? 0.27 : 0.172);
      edges.add("jump");
    }
    if (
      !p.ground &&
      p.jumps < 2 &&
      !p.dash &&
      p.vy >= 0 &&
      g.t > jumpUntil + 0.04 &&
      (road.x > x + 3 || edge < 32) &&
      p.y > road.y - 73
    ) {
      jumpUntil = g.t + 0.22;
      edges.add("jump");
    }
    if (g.t < jumpUntil) pressedKeys.add("jump");
    const toSky = g.sky[0].x - x;
    const sky = (index >= 1 || fast) && !g.sky[0].taken && toSky < 152 && toSky > 20 && !p.link;
    if (
      !p.cool &&
      !p.dash &&
      !pressedKeys.has("jump") &&
      !edges.has("jump") &&
      (sky ||
        ((fast || index >= 2) && g.t >= dashNext && (edge > 235 || !p.ground) && toSky < 0) ||
        (fast && edge > 285 && toSky > 465))
    ) {
      edges.add("dash");
      dashNext = g.t + (fast ? 0.55 : 2.5);
    }
    advance(tick);
    if (frame % 6 === 5 || g.finish) readPosition();
  }
  assert(g.finish && g.elapsed < 58, "Unfinished race " + g.race.name + " at " + g.p.x);
  return {
    time: +g.elapsed.toFixed(5),
    points,
    falls,
    rails: rails.size,
    hits: g.hits,
    sky: g.sky.filter((a) => a.taken).length,
    bells: g.bells,
    losses: g.losses,
  };
}

const source = ["bells", "art", "levels", "game", "tower", "ui"].map((name) =>
  readFileSync(join(__dirname, "..", name + ".js"), "utf8"),
);
const album = runInNewContext(
  readFileSync(join(__dirname, "..", "assets", "soundtrack.js"), "utf8") + "\nalbum.map(({bpm,key})=>({bpm,key}))",
);
const noop = () => {};
const canvas = {
  style: {},
  getContext: () => ({ scale: noop, fillRect: noop, drawImage: noop, save: noop, restore: noop }),
  addEventListener: noop,
};
const document = {
  querySelector: () => canvas,
  createElement: () => canvas,
  addEventListener: noop,
  getElementById: () => ({}),
};
function run(code) {
  const handlers = {};
  return runInNewContext(source.join("\n") + "\n" + code, {
    handlers,
    album,
    assert: require("node:assert/strict"),
    document,
    window: { addEventListener: noop },
    addEventListener: (type, action) => (handlers[type] = action),
    matchMedia: () => ({ matches: false }),
    Image: class {},
    music: { open: noop, volume: noop, fx: noop, play: noop, position: () => 0 },
  });
}
const raceCode = raceRun.toString() + "\n";
const rivalsPath = join(__dirname, "..", "assets", "rivals.js");
if (process.argv.includes("--rivals")) {
  const runs = run(
    raceCode +
      `
    const rivalRuns=Array(4).fill({time:99});
    races.map((race,index) => {
      save.belle = race.rival;
      const {time, points, falls, losses} = raceRun(index);
      assert.equal(falls+losses,0, race.name+" rival should have a clean run");
      return {time,points};
    })
  `,
  );
  require("node:fs").writeFileSync(
    rivalsPath,
    "// Recorded at 20 Hz with node tests/campaign.cjs --rivals\nconst rivalRuns = " + JSON.stringify(runs) + ";\n",
  );
  console.log(
    "Recorded rivals",
    runs.map((r) => r.time),
  );
  process.exit(0);
}
source.push(readFileSync(rivalsPath, "utf8"));
run("(" + testControls.toString() + ")()");
run("(" + testBells.toString() + ")()");
run(crossVault.toString() + "\n(" + testVaults.toString() + ")()");
run("(" + testOutdoorDecks.toString() + ")()");
run("(" + sprintVaults.toString() + ")()");
console.log("Every Belle cleared every room holding Right and jumping at the flower steps.");
console.log("All 12 vaults, 72 outdoor decks, save flags and Crown Rail landings passed.");
console.log(
  "Bell Run, no damage, all 16 instruments, 8 bridges and 3 gold bells:",
  run("(" + testBellRun.toString() + ")()"),
);
console.log(
  "48 instruments, Bell Parade, 24 piano crossings, 56 playable bells, checkpoint tunes, live looping and all 12 Echo tunes passed.",
);
console.log(
  "Keyboard, jumps, recovery, attacks, Soundcheck, Full Choir, all 12 sky routes and the opening S run passed.",
);
// Optional longer run. The first campaign and races earn both secret Belles
// before the runner reaches their slots. No progress is injected.
if (process.argv.includes("--duets")) {
  const runs = run(`
    ${playCampaign.toString()}
    ${raceCode}
    let total = 0;
    for (let lead = 0; lead < belles.length; lead++) {
      for (let partner = 0; partner < belles.length; partner++) {
        if (rowOf(lead) === rowOf(partner)) continue;
        pickBelle(lead, partner);
        assert.equal(save.belle,lead);
        assert.equal(save.partner,partner);
        save.auto = (lead + partner) % 2 === 1;
        try {
          const result = playCampaign();
          assert.equal(result.length,12);
          assert.equal(result.reduce((n,r)=>n+r.bells,0),36);
          for (let n = 0; n < races.length; n++) {
            const trial=raceRun(n,true);
            assert(game.won && trial.losses===0);
            assert.equal(friendID(0),partner);
            assert.equal(new Set(game.cast).size,game.cast.length);
          }
          total++;
        } catch (error) {
          throw new Error(belles[lead].name+" with "+belles[partner].name+": "+error.message);
        }
      }
    }
    total
  `);
  require("node:assert/strict").equal(runs, 600);
  console.log("All 300 pairs passed in both directions across the campaign, races and Boss Rush.");
  process.exit(0);
}
console.table(
  run(`
  ${playCampaign.toString()}
  ${raceCode}
  ${testTrios.toString()}
  belles.map((b, i) => {
    pickBelle(i);
    assert.equal(save.belle,i);
    save.auto = i%2===1;
    const result = playCampaign(true);
    if (i===0) assert.equal(instrumentCount(),48,"keyboard missed a quartet");
    const rush = clock(game.rush.at(-1));
    const savedCampaign = JSON.stringify(save.records);
    races.forEach((r,n) => {
      const trial=raceRun(n, true);
      assert(game.won && trial.time < rivalRuns[n].time && trial.rails>0,b.name+" could not beat "+r.name);
      assert.equal(trial.losses,0);
      assert.equal(game.unlockedTempo,i===0 && n===3);
    });
    if(i===0)assert.equal(save.wild,0xffff,"keyboard missed a Wild Star");
    assert.equal(roster().length,belles.length);
    assert.equal(JSON.stringify(save.records),savedCampaign);
    if(i===0)testTrios();
    for (const power of ["trio", "echo", "bolt"]) {
      clearControls();
      startStage(0);
      game.p.power = power;
      game.p.powerTime = 11;
      edges.add("shoot");
      advance(tick);
      const base = b.shot === "petal" ? 3 : ["bee","stars","leaf"].includes(b.shot) ? 2 : 1;
      assert.equal(game.shots.length,base + (power==="trio" ? 2 : 0));
      assert(game.shots.slice(0,base).every(s => s.voice===b.shot && s.power===power && s.damage>0));
    }
    return {belle:b.name, input:save.auto ? "auto" : "held", stages:result.length, bells:result.reduce((n,r)=>n+r.bells,0), races:save.races.length, rush};
  })
`),
);
