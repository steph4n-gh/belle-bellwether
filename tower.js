"use strict";
// The four pads are the same quartet as the level. Free play remembers the
// actual instruments, so a loop can mix any combination of unlocked bells.
let tower;
const towerPads = ["KeyA", "KeyS", "KeyD", "KeyF"];
const towerSet = (world) =>
  regions[world]?.name ||
  [
    "Checkpoints",
    "Great Bells",
    "Wild Bells / Dawn",
    "Wild Bells / Noon",
    "Wild Bells / Dusk",
    "Wild Bells / Races",
    "Switch Bells",
    "Keys / First Doors",
    "Keys / Second Doors",
    "Keys / Final Doors",
  ][world - 4];
const echoCount = () => bridgeSongs.filter((_, i) => save.echoes & (1 << i)).length;
function openTower(stage = 0) {
  tower = {
    stage,
    view: 0,
    jam: save.chime.slice(),
    echo: false,
    round: 0,
    answer: [],
    sequence: [],
    mode: "free",
    cursor: 0,
    last: instruments.map(() => -10),
    error: 0,
  };
  changeMode("tower", 8);
  music.play(-1);
}
function towerPage(dir) {
  const t = tower;
  t.stage = t.echo ? mod(t.stage + dir, stages.length) : mod(floor(t.stage / 3) + dir, bellSheets.length) * 3;
  t.error = t.confirm = 0;
  if (t.echo) startEcho();
  announce.textContent = t.echo ? stages[t.stage][0] : towerSet(floor(t.stage / 3));
}
function soundPad(id) {
  const t = tower;
  t.last[id] = time;
  if (id >= 24 && t.mode !== "loop") t.view = id % 4;
  const role = id % 4;
  // The bridge melody speaks over the strike during the listening game.
  music.fx("instrument", { id, pitch: t.echo ? undefined : 0, gain: t.echo ? 0.48 : 1.14, pan: (role - 1.5) * 0.35 });
  if (t.echo) music.fx("keyBell", { step: role, region: id >> 2 });
}
function towerInput(role) {
  const t = tower;
  const id = floor(t.stage / 3) * 4 + role;
  if (!t.echo) {
    if (!bellTuned(id)) {
      announce.textContent = "Find all 12 bells in " + regions[role].name + " to play " + instruments[id].name;
      t.confirm = 0;
      t.error = time + 2;
      t.locked = role;
      music.fx("nav");
      return;
    }
    t.error = t.confirm = 0;
    soundPad(id);
    if (t.mode !== "loop") t.jam = [...t.jam.slice(-7), id];
    announce.textContent = instruments[id].name;
    return;
  }
  if (t.mode !== "copy") return;
  soundPad(id);
  if (id !== t.sequence[t.answer.length]) {
    t.error = time + 0.76;
    t.mode = "miss";
    announce.textContent = "Try again. Listen for the same phrase.";
    return;
  }
  t.answer.push(id);
  if (t.answer.length !== t.sequence.length) return;
  if (t.round < 2) {
    t.round++;
    listen(0.85);
  } else {
    t.mode = "won";
    save.echoes |= 1 << t.stage;
    persist();
    music.fx("echoWin");
    announce.textContent = "Song matched! " + echoCount() + " of 12 stars.";
  }
}
function startEcho() {
  tower.echo = true;
  if (tower.stage >= stages.length) tower.stage = 0;
  tower.round = 0;
  listen(0.52);
}
function listen(delay = 0.38) {
  const t = tower;
  const song = bridgeSongs[t.stage];
  const phrase = [song.slice(0, 4), song.slice(4), song][t.round];
  t.sequence = [...phrase].map((n) => floor(t.stage / 3) * 4 + Number(n));
  t.mode = "listen";
  t.last.fill(-10);
  t.answer = [];
  t.next = time + delay;
  t.cursor = 0;
  announce.textContent = "Listen. Phrase " + (t.round + 1) + " of 3.";
}
function towerPlay() {
  const t = tower;
  if (t.echo) {
    if (t.mode === "won") towerPage(1);
    else listen();
  } else if (t.mode === "loop") t.mode = "free";
  else if (t.jam.length) {
    t.mode = "loop";
    t.next = time;
    t.cursor = 0;
  }
}
function restoreChime() {
  return save.chime.length && (!tower.jam.length || tower.jam.join() === save.chime.join());
}
function setChime() {
  const t = tower;
  if (t.echo || (!t.jam.length && !save.chime.length)) return;
  save.chime = restoreChime() ? [] : t.jam.slice();
  persist();
  t.confirm = time + 2.4;
  announce.textContent = save.chime.length
    ? "Your tune will play at checkpoints."
    : "Original checkpoint bells restored.";
  if (t.mode !== "loop") music.fx("check");
}
function towerToggle() {
  selected = 8;
  tower.confirm = tower.error = 0;
  if (tower.echo) {
    tower.echo = false;
    tower.mode = "free";
  } else startEcho();
}
function updateTower() {
  const t = tower;
  if (t.mode === "miss" && time >= t.error) listen();
  if ((t.mode !== "loop" && t.mode !== "listen") || time < t.next) return;
  if (t.echo && t.cursor === t.sequence.length) {
    t.mode = "copy";
    announce.textContent = "Your turn. Repeat the bells.";
    return;
  }
  const notes = t.echo ? t.sequence : t.jam;
  soundPad(notes[t.cursor++ % notes.length]);
  t.next += t.echo ? (t.round === 2 ? 0.38 : 0.53) : chimeBeat;
}
function towerKey(code) {
  const role = /^Digit[1-4]$/.test(code) ? Number(code.at(-1)) - 1 : towerPads.indexOf(code);
  if (role >= 0) towerInput(role);
  else if (code === "KeyQ" || code === "KeyE") towerPage(code === "KeyQ" ? -1 : 1);
  else if (code === "KeyR") towerToggle();
  else if (code === "KeyC" && !tower.echo) setChime();
  else if (code === "Space") towerPlay();
  else if (code === "Backspace" && !tower.echo) {
    tower.mode = "free";
    tower.confirm = 0;
    tower.jam.pop();
  } else return false;
  return true;
}
function drawPad(id, cx) {
  const t = tower,
    i = id % 4,
    c = bellColors[i];
  const held = time - t.last[id],
    hit = max(0, 1 - held * 2.65);
  const bell = instruments[id];
  const locked = !bellTuned(id);
  const hot = buttonArea(cx - 61, 79, 122, 131, bell.name, () => towerInput(i));
  const y = 135 + sin(time * 2 + i) * 2 - 12 * hit;
  glow(cx, y, 69, c, 0.26 + hit * 0.62);
  if (hit) {
    ctx.save();
    ctx.globalAlpha = hit;
    rim(cx, 172, 64 - hit * 28, c, 2, 0.22);
    for (let k = 0; k < 9; k++) {
      const angle = (k * TAU) / 9 + time * 0.68;
      star(
        cx + (74 - hit * 33) * cos(angle),
        y + (59 - hit * 15) * sin(angle),
        round(1 + hit * 4),
        k % 2 ? c : white,
      );
    }
    ctx.restore();
  }
  oval(cx, 175, 53, 8, ink);
  oval(cx, 174, 48, 5, "#211c64");
  rim(cx, 173, 49, c, 2, 0.12);
  ctx.save();
  if (locked) ctx.globalAlpha = 0.58;
  ctx.translate(cx, y - 28);
  ctx.rotate(0.35 * sin(held * 33) * hit + 0.047 * sin(time * 2 + i));
  instrumentIcon(id, 0, 28, 76 + hit * 8);
  ctx.restore();
  if (id >= 40 && id < 44)
    plaque(cx, 80, ["GO UP", "GROW STEPS", "SAIL", "FREEZE"][id - 40], switchColors[id - 40], 1.12);
  else if (id >= 24) {
    const scene = id >= 44 ? vaultStage(id) : wildScene(id);
    const found = (id >= 44 ? save.vaults : save.wild) & (1 << scene);
    box(cx - 40, 80, 80, 17, ink, 3);
    star(cx - 28, 88, 5, found ? yellow : "#615198");
    label(
      id >= 44 ? "KEY " + stageID(scene) : scene < 12 ? "MAP " + stageID(scene) : "RACE " + (scene - 11),
      cx + 6,
      84,
      1.25,
      found ? yellow : white,
    );
  } else if (id >= 20) {
    box(cx - 42, 80, 84, 17, ink, 3);
    if (locked) icon("lock", cx - 30, 88, white);
    label(locked ? instrumentCount(i) + " / 12" : "TUNED!", cx + (locked ? 6 : 0), 84, 1.25, locked ? white : yellow);
  }
  const key = padMode ? ["LB", "LT", "RT", "RB"][i] : touchMode ? i + 1 : towerPads[i].at(-1);
  const size = textWidth(bell.name, 1.25) > 92 ? 1 : 1.25;
  box(cx - 60, 183, 120, 23, hot ? yellow : ink, 4);
  box(cx - 57, 186, 21, 17, c, 3);
  label(key, cx - 46, 190, 1.5, ink);
  label(bell.name, cx + 11, 195 - size * 3.5, size, hot ? ink : white);
  if (hot) star(cx - 58, 180, 4);
}
function drawTower() {
  const t = tower,
    world = floor(t.stage / 3),
    playing = t.mode === "loop",
    win = t.mode === "won";
  const done = save.echoes & (1 << t.stage);
  const scene = t.echo
    ? t.stage
    : world < 4
      ? world * 3
      : world === 4
        ? 9
        : world === 5
          ? 11
          : world >= 11
            ? vaultStage(world * 4 + t.view)
            : world === 10
              ? [1, 3, 10, 4][t.view]
              : wildScene(world * 4 + t.view);
  const toll = max(...t.last);
  const wildTime = world >= 6 && world < 10 && t.mode !== "loop" ? t.last[world * 4 + t.view] : -10;
  if (world >= 10) vaultSky(scene, { skyTime: time, toll });
  else landscape(scene, 0, 0, W, H, { skyTime: time, toll, wildTime });
  rect(0, 0, W, H, "#100b3eaa");
  image("balcony", 0, 0, W, H);
  for (let i = 0; i < 4; i++) {
    const x = [84, 104, 547, 565][i],
      y = [59, 44, 46, 66][i];
    const hit = max(0, 1 - (time - t.last[world * 4 + i]) * 0.85);
    towerBell(i, x, y + 24, i === 1 || i === 2 ? 22 : 18, time, hit, 24);
  }
  for (const x of [54, 586]) glow(x, 132, 30, "#ffc73a", 0.32 + 0.12 * sin(time * 5 + x));
  for (let i = 0; i < 27; i++) {
    const x = 65 + mod(i * 91 + time * (2 + (i % 6)), 510);
    star(x, mod(i * 42 - time * 10, 303), round(max(0, 2 * sin(i + time * 2))), i % 2 ? yellow : mint);
  }
  header("BELL TOWER", 14);
  box(12, 10, 88, 25, ink, 5);
  star(26, 22, 7, world >= 6 ? mint : yellow);
  label(
    world >= 10
      ? bellCount(save.vaults) + " / 12"
      : world >= 6
        ? bellCount(save.wild) + " / 16"
        : echoCount() + " / 12",
    64,
    17,
    1.5,
    white,
  );
  tool(568, 10, save.sound && save.sfx ? "sound" : "mute", () => {
    if (!save.sfx) {
      save.sfx = 80;
      save.sound = true;
      persist();
      music.volume();
    } else toggle("sound");
  });
  tool(602, 10, "full", full);
  button(151, 48, 39, 27, "<", () => towerPage(-1), 2);
  button(450, 48, 39, 27, ">", () => towerPage(1), 2);
  if (!touchMode && !padMode) {
    label("Q", 138, 57, 1.25, mint);
    label("E", 498, 57, 1.25, mint, "center", 1);
  }
  label(
    t.echo ? regions[world].name : "FREE PLAY   /   " + (world + 1) + " OF " + bellSheets.length,
    320,
    45,
    1.5,
    regions[world]?.color || yellow,
    "center",
    1,
  );
  const name = t.echo ? stageID(t.stage) + "  " + stages[t.stage][0] : towerSet(world);
  label(name, 320, 62, 1.75, white, "center", 1.25, 1);
  if (t.echo && done) star(325 + textWidth(name, 1.75) / 2 + 6, 68, 6, yellow);
  for (let i = 0; i < 4; i++) drawPad(world * 4 + i, 128 + 128 * i);
  const notes = t.echo ? t.sequence : t.jam;
  const count = t.echo ? notes.length : 8;
  const show = t.mode === "listen";
  const cursor = playing || show ? (t.cursor > 0 ? (t.cursor - 1) % notes.length : -1) : -1;
  const error = t.mode === "miss";
  const pulse = 1 - clamp((time - max(...t.last)) * 3, 0, 1);
  const width = 42 * count;
  box(313 - width / 2, 217, width + 14, 45, ink, 6);
  for (let i = 0; i < count; i++) {
    const cx = 320 + (i - (count - 1) / 2) * 42;
    const right = i < t.answer.length;
    const seen = !t.echo || right || (show && i < t.cursor) || win;
    const miss = error && i === t.answer.length;
    const border = miss
      ? "#ff4365"
      : i === cursor
        ? yellow
        : t.mode === "copy" && i === t.answer.length
          ? mint
          : "#4b53a1";
    box(cx - 19, 221, 38, 37, border, 4);
    box(cx - 17, 223, 34, 33, i === cursor ? "#654673" : "#191750", 3);
    if (seen && notes[i] != null) {
      const id = notes[i];
      const y = 239 - (i === cursor ? pulse * 4 : 0);
      instrumentIcon(id, cx, y, 26);
      rect(cx - 11, 252, 22, 2, bellColors[id % 4]);
    } else label(miss ? "X" : t.echo ? "?" : i + 1, cx, 234, 1.5, miss ? white : border);
  }
  const bounce = round(pulse * 9);
  belleBody(save.belle, 105, 242 - bounce, 34, 43);
  petIcon(world >= 4 ? floor(time * 0.8) % 4 : world, 535, 239 - bounce, 49, -1);
  const hint =
    time < t.confirm
      ? save.chime.length
        ? "SAVED!   PLAYS AT EVERY CHECKPOINT"
        : "ORIGINAL CHECKPOINT BELLS RESTORED"
      : !t.echo && (!save.sound || !save.sfx)
        ? "SOUND OFF   /   TAP THE SPEAKER TO LISTEN"
        : win
          ? "SONG MATCHED!   " + echoCount() + " / 12 STARS"
          : error
            ? "WATCH THE BELLS AGAIN"
            : show
              ? "LISTEN   /   PHRASE " + (t.round + 1) + " OF 3"
              : t.echo
                ? "YOUR TURN   /   REPEAT THE " + count + " BELLS"
                : world === 5 && time < t.error && t.locked != null
                  ? "RING ALL 12 BELLS IN " + regions[t.locked].name
                  : playing
                    ? "PLAY ALONG   /   STOP TO EDIT THE LOOP"
                    : world === 4 && !save.chime.length && !notes.length
                      ? "CROSS A CHECKPOINT TO HEAR ITS BELL"
                      : world === 5 && instrumentCount() < 48
                        ? "FIND 12 INSTRUMENTS IN EACH WORLD TO UNLOCK"
                        : restoreChime() && notes.length
                          ? "YOUR CHECKPOINT TUNE   /   LOOP TO LISTEN"
                          : notes.length
                            ? touchMode
                              ? "SET CHIME TO PLAY AT CHECKPOINTS"
                              : padMode
                                ? "X   LOOP     /     Y   SET CHECKPOINT CHIME"
                                : "SPACE   LOOP     /     C   SET CHECKPOINT CHIME"
                            : touchMode
                              ? "TAP THE BELLS   /   LOOP UP TO 8 NOTES"
                              : padMode
                                ? "PLAY WITH THE BUMPERS AND TRIGGERS"
                                : "PLAY A S D F   /   LOOP YOUR LAST 8 NOTES";
  const hintWidth = textWidth(hint, 1.5) + 26;
  box(320 - hintWidth / 2, 269, hintWidth, 24, ink, 5);
  label(hint, 320, 276, 1.5, win ? yellow : error ? "#ff99b8" : mint);
  if (t.echo) {
    button(53, 311, 142, 29, "FREE PLAY", towerToggle, 1.5, "note");
    button(206, 311, 127, 29, win ? "NEXT SONG" : "REPLAY", towerPlay);
    button(344, 311, 119, 29, "RESTART", startEcho);
    button(474, 311, 113, 29, "BACK", back);
  } else {
    button(15, 311, 127, 29, "ECHO GAME", towerToggle, 1.5, "bell");
    button(153, 311, 94, 29, playing ? "STOP" : "LOOP", towerPlay, 1.5, "", !notes.length);
    button(
      258,
      311,
      96,
      29,
      "CLEAR",
      () => {
        t.jam = [];
        t.mode = "free";
        t.confirm = 0;
      },
      1.5,
      "",
      !notes.length,
    );
    button(
      365,
      311,
      148,
      29,
      restoreChime() ? "USE DEFAULT" : "SET CHIME",
      setChime,
      1.5,
      "note",
      !notes.length && !save.chime.length,
    );
    button(524, 311, 101, 29, "BACK", back);
  }
}

// Lookout shares the actual landscapes, score and bell samples. No level or
// save is touched. The star on each card is earned by catching a wild flock.
let lookout;
function openLookout(scene = 0) {
  scene = mod(scene, 16);
  const world = wildId(scene) % 4;
  const track = scene < 12 ? world : scene - 4;
  lookout = {
    scene,
    world,
    bells: homeBells(world),
    reply: 4,
    beat: 60 / album[track].bpm,
    toll: -10,
    wildTime: -10,
    calls: 0,
    nextCall: time + 0.83,
    tour: false,
  };
  changeMode("lookout");
  music.play(track, scene < 12 ? (scene % 3) * 8 : 0);
  announce.textContent =
    sceneName(scene) + ". Left and right to travel. Space rings the " + instruments[wildId(scene)].name + ".";
}
function sceneName(scene) {
  return scene >= 12 ? races[scene - 12].name : stages[scene][0];
}
function ringView() {
  lookout.toll = lookout.wildTime = time;
  lookout.reply = 0;
  const start = music.position() + 2.54;
  lookout.first = time + 2.54 + mod(-start, lookout.beat);
  const id = wildId(lookout.scene);
  music.fx("instrument", { id, pitch: 0, check: true, pan: 0, gain: 1.24 });
  announce.textContent = instruments[id].name;
}
function toggleTour() {
  if (lookout.tour) return openLookout(lookout.scene);
  changeMode("lookout");
  music.play(14);
  lookout.tour = true;
  lookout.start = time;
  lookout.scene = 0;
  lookout.toll = lookout.wildTime = -10;
  lookout.lastBeat = 0;
  lookout.bar = 0;
  announce.textContent = "Grand Tour. A musical trip through all sixteen worlds and races. Press T to stop.";
}
function updateLookout() {
  const v = lookout;
  if (!v.tour) {
    if (v.reply < v.bells.length && time >= v.first + v.reply * v.beat) {
      const id = v.bells[v.reply];
      // Match each bell's recorded fundamental to the nearest octave of its chord tone.
      const notes = [80, 72, 69, 84, 65, 58, 46, 62, 72, 81, 41, 60, 55, 77, 74, 86];
      const tone = album[v.world].key + [0, v.world === 0 ? 4 : 3, 7, 12][v.reply];
      const pitch = mod(tone - notes[id - 24] + 6, 12) - 6;
      music.fx("instrument", { id, pitch, pan: (time - v.wildTime - 3.5) * 0.42, gain: 0.81 });
      v.reply++;
    }
    return soundscape(v, v.scene, time);
  }
  // Follow the recorded song, including its loop point. A silent browser
  // can still run the tour with the animation clock.
  const beatTime = 60 / album[14].bpm;
  const beat = music.position() / beatTime;
  if (beat < v.lastBeat - 4) v.bar += album[14].bars;
  v.lastBeat = beat;
  const n = beat || v.bar ? v.bar * 4 + beat : (time - v.start) / beatTime;
  const i = mod(floor(n / 16), 16);
  const scene = i % 4 === 3 ? 12 + floor(i / 4) : floor(i / 4) * 3 + (i % 4);
  if (scene !== v.scene) {
    v.previous = v.scene;
    v.scene = scene;
    v.cut = time;
    v.toll = v.wildTime = -10;
    announce.textContent = sceneName(scene);
  }
  if (mod(n, 16) >= 2 && v.wildTime < 0) ringView();
}
function drawLookout() {
  const { scene } = lookout;
  const id = wildId(scene);
  landscape(scene, 0, 0, W, H, lookout);
  if (lookout.previous != null && time - lookout.cut < 0.28) {
    ctx.save();
    ctx.globalAlpha *= 1 - (time - lookout.cut) / 0.28;
    landscape(lookout.previous, 0, 0, W, H);
    ctx.restore();
  }
  const age = time - lookout.wildTime;
  if (!lookout.tour && lookout.bells.length && age < 7) {
    const dx = age - 3.5;
    if (lookout.bells.length === 4 && age > 3.2 && age < 6.8) {
      fireworks(156, 119, age - 3.2, 75, "#ffeca3");
      fireworks(472, 93, age - 3.59, 68, mint);
    }
    bellFloat(
      lookout.world,
      320 + dx * (51 + 6 * dx * dx),
      109 + 12 * sin(age * 2.6),
      105,
      time,
      1,
      lookout.bells,
      (time - lookout.first) / lookout.beat,
    );
  }
  const y = 314,
    lit = !!(save.wild & (1 << scene));
  const title = sceneName(scene);
  const w = 99 + textWidth(title, 1.5);
  box(11, 11, w, 26, "#120e39ef", 5);
  label(pad(scene + 1) + "/16", 22, 19, 1.5, mint, "left");
  label(title, 81, 19, 1.5, white, "left");
  star(w - 4, 24, 6, lit ? yellow : "#676397");
  if (lookout.tour) {
    button(513, 318, 113, 26, "STOP TOUR", toggleTour, 1.5);
    box(12, 313, 185, 33, "#120e39ed", 5);
    instrumentIcon(id, 32, 329, 29);
    label(instruments[id].name, 115, 324, 1.5, yellow);
    return;
  }
  button(225, y, 190, 30, "RING " + instruments[id].name, ringView, 1.5, "bell");
  // Tapping the flying instrument also plays it.
  buttons[0].y -= 60;
  buttons[0].h += 60;
  button(171, y, 42, 30, "<", () => openLookout(scene - 1), 2);
  button(427, y, 42, 30, ">", () => openLookout(scene + 1), 2);
  button(476, 11, 82, 25, "BACK", back, 1.5);
  tool(568, 11, save.sound && save.sfx ? "sound" : "mute", () => {
    if (!save.sfx) {
      save.sfx = 80;
      save.sound = true;
      persist();
      music.volume();
    } else toggle("sound");
  });
  tool(602, 11, "full", full);
  const hit = max(0, 1 - age * 1.5);
  const bounce = 2 * sin(time * 2.6) + 10 * hit;
  ctx.save();
  ctx.translate(320, 288 - bounce);
  ctx.rotate(0.07 * sin(time * 3) + 0.32 * sin(age * 22) * hit);
  glow(0, 0, 37, bellColors[id % 4], 0.84);
  wings(0, 0, 1.25, time);
  instrumentIcon(id, 0, 0, 46);
  ctx.restore();
  button(13, 318, 131, 25, touchMode ? "GRAND TOUR" : padMode ? "X  GRAND TOUR" : "T  GRAND TOUR", toggleTour, 1.45);
  box(492, 317, 134, 25, ink, 5);
  star(506, 329, 6, lit ? yellow : "#756acc");
  label(bellCount(save.wild) + " / 16 STARS", 566, 325, 1.25, lit ? yellow : white);
}
