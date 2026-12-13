"use strict";
const announce = document.getElementById("announce");
let buttons = [],
  selected = 0,
  page = 0,
  returnTo = "title",
  aim = null,
  mouseShot = false;
let touchMode = matchMedia("(pointer:coarse)").matches,
  padMode = false;
const pressedKeys = new Set(),
  edges = new Set(),
  touches = new Map(),
  padKeys = new Set();
const aliases = {
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  KeyZ: "jump",
  KeyX: "shoot",
  KeyJ: "shoot",
  KeyC: "dash",
  ShiftLeft: "dash",
  ShiftRight: "dash",
  KeyV: "ring",
  KeyE: "ring",
};
const actionNames = {
  left: "Run left",
  right: "Run right",
  jump: "Jump",
  down: "Drop / fall",
  shoot: "Fire",
  dash: "Dash",
  ring: "Ring",
  auto: "Auto fire",
  swap: "Swap partner",
  cycle: "Rotate trio",
};
const physicalKeys = new Set();
const keys = {};
let actions,
  primary,
  editing = "",
  keyError = "";
function keyName(code) {
  return (
    {
      ShiftLeft: "L SHIFT",
      ShiftRight: "R SHIFT",
      ArrowLeft: "LEFT",
      ArrowRight: "RIGHT",
      ArrowDown: "DOWN",
      ArrowUp: "UP",
      Comma: ",",
      Period: ".",
      Slash: "/",
      Minus: "-",
      Equal: "=",
      Space: "SPACE",
    }[code] || code.replace(/^Key|^Numpad/, code.startsWith("Numpad") ? "NUM " : "")
  );
}
function mapKeys() {
  // Preserve bindings set before partner and trio switching were added.
  const free = [..."RTBYUINOGHZXCV"]
    .map((k) => "Key" + k)
    .filter((code) => !Object.values(save.bindings).includes(code));
  primary = {
    left: "KeyA",
    right: "KeyD",
    down: "KeyS",
    jump: save.spaceFire ? "KeyW" : "Space",
    shoot: save.spaceFire ? "Space" : "KeyJ",
    dash: "KeyK",
    ring: "KeyL",
    auto: "KeyQ",
    swap: save.bindings.swap || free.shift(),
    cycle: save.bindings.cycle || free.shift(),
    ...save.bindings,
  };
  actions = { ...aliases };
  for (const [act, code] of Object.entries(primary)) {
    actions[code] = act;
    keys[act] = keyName(code).toUpperCase();
  }
}
function resetKeys(spaceFire) {
  save.spaceFire = spaceFire;
  save.bindings = {};
  mapKeys();
  persist();
}
function remap(code) {
  keyError = "";
  if (code !== "Escape") {
    if (
      !/^(Key[A-Z]|Numpad[0-9]|Space|Shift(Left|Right)|Arrow(Down|Left|Right|Up)|Comma|Period|Slash|Minus|Equal)$/.test(
        code,
      ) ||
      ["KeyM", "KeyF", "KeyP"].includes(code)
    ) {
      keyError = "RESERVED KEY. TRY ANOTHER.";
      return;
    }
    const conflict = Object.keys(primary).find((act) => primary[act] === code);
    if (conflict) save.bindings[conflict] = primary[editing];
    save.bindings[editing] = code;
    mapKeys();
    persist();
    music.fx("check");
  }
  editing = "";
}
mapKeys();
const padNames = { down: "DOWN", jump: "A", shoot: "X", dash: "B", ring: "Y" };
const binding = (act) =>
  touchMode
    ? { shoot: "FIRE", jump: "UP", dash: ">>", down: "DOWN", ring: "BELL" }[act]
    : padMode
      ? padNames[act]
      : keys[act];
const held = (act) => pressedKeys.has(act) || padKeys.has(act) || [...touches.values()].includes(act);
const pressed = (act) => edges.has(act);
const interactive = () => mode === "play" && !game.dead && !game.finish;
function clearControls() {
  edges.clear();
  pressedKeys.clear();
  physicalKeys.clear();
  touches.clear();
  padKeys.clear();
  mouseShot = false;
  aim = null;
}
function changeMode(next, focus = 0) {
  clearControls();
  mode = next;
  if (document.body) document.body.dataset.mode = next;
  selected = focus;
  buttons = [];
  screenCanvas.style.cursor = "default";
  editing = keyError = "";
  music.volume();
  if (next === "title") music.play(12);
  if (next === "ending") music.play(13);
  if (next === "play")
    announce.textContent = game.vault
      ? vaultNames[game.index] + ". Ring each switch and land on its platform."
      : game.festival
        ? "Bell Run. Ring all 16 instruments." + (game.t ? "" : " Move or fire to start the clock.")
        : game.practice
          ? "Soundcheck. Try your trio. Your hearts are safe."
          : game.race
            ? game.race.name + " race"
            : "Stage " + stageID(game.index) + " " + stages[game.index][0];
  else
    announce.textContent =
      {
        title: "Belle Bellwether. Start game",
        pause: "Paused",
        levels: "Level select",
        guide: "How to play",
        settings: "Settings",
        controls: "Keyboard controls",
        jukebox: "Jukebox",
        tower:
          "Bell Tower. Play the bells with A, S, D, F. Change tune with Q and E. C sets the checkpoint tune. R starts Echo.",
        races: "Belle races",
        results: game?.festival
          ? "Bell Run results"
          : game?.race
            ? "Race results"
            : game?.rush
              ? "Boss Rush results"
              : "Stage complete",
        ending: "The valley rings again",
      }[next] || "";
}
function full() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  else if (document.documentElement.webkitRequestFullscreen) document.documentElement.webkitRequestFullscreen();
}
function toggle(id) {
  save[id] = !save[id];
  persist();
  music.volume();
  if (id === "assist" && game) game.p.hp = clamp(game.p.hp + (save.assist ? 3 : -3), 1, life());
  if (id === "auto" && interactive()) {
    toast(save.auto ? "AUTO FIRE ON" : "AUTO FIRE OFF", save.auto ? mint : white, 0.95);
    music.fx("nav");
  }
}
function pickBelle(id, partner, third) {
  if (!unlocked(id)) {
    if (interactive()) toast(id === 9 ? "BEAT 4 RIVALS TO UNLOCK TEMPO" : "36 GOLD BELLS UNLOCK STELLA");
    return;
  }
  if (game && (mode === "pause" || interactive()) && save.belle !== id) {
    game.p.sequence = 0;
  }
  setTrio(id, partner, third);
  if (game && (mode === "pause" || interactive())) game.cast = choirOrder(game.region);
  persist();
  const b = belles[id];
  music.fx("swap");
  announce.textContent = b.name + ", " + b.skill;
  if (interactive()) {
    // Another input can arrive before the live picker has drawn its new row.
    if (game.practice) buttons = [];
    const p = game.p;
    wave(p.x, p.y - 18, b.color, 52, 0.28);
    burst(p.x, p.y - 20, b.color, 12, 92, "star");
    if (!game.practice) toast(b.name + "  /  " + b.skill, b.color);
  } else selected = 0;
}
function pause() {
  if (interactive()) changeMode("pause");
  else if (mode === "pause") changeMode("play");
}
function subMenu(name) {
  returnTo = mode;
  guidePage = 0;
  changeMode(name);
}
function back() {
  if (mode === "pause" || mode === "play") pause();
  else if (mode === "controls") changeMode("settings", 1);
  else if (mode === "settings" || mode === "guide") changeMode(returnTo);
  else if (["levels", "ending", "jukebox", "races", "tower", "lookout"].includes(mode)) changeMode("title");
  else if (mode === "results" && game.race) changeMode("races", game.region);
  else if (mode === "results") changeMode(!game.rush && game.index === 11 ? "ending" : "title");
}
function levels() {
  page = floor((mode === "results" ? game.index : save.unlocked) / 3);
  changeMode("levels", (mode === "results" ? game.index : save.unlocked) % 3);
}
function changePage(dir) {
  page = mod(page + dir, 4);
  selected = save.unlocked < page * 3 ? 3 : 0;
  buttons = [];
}
function choose(i, point) {
  const b = buttons[i];
  if (!b || b.disabled) return;
  music.open();
  if (!b.adjust && mode !== "tower" && mode !== "lookout") music.fx("go");
  b.action(point);
}
function moveSelection(dir, horizontal = false) {
  if (!buttons.length) return;
  const n = mode === "title" || mode === "pause" ? belles.length : 0;
  const avatar = save.belle + 1;
  let i = mod(selected + dir, buttons.length);
  // The rows line up even when Stella or Tempo is still locked.
  const last = n + (save.finished ? 9 : 8);
  if (mode === "tower" && !horizontal && selected === 12) {
    i = dir > 0 ? 1 : 7;
  } else if (mode === "tower" && horizontal && selected >= 4 && selected <= 7) {
    i = 4 + mod(selected - 4 + dir, 4);
  } else if (mode === "tower" && !horizontal && selected >= 4 && selected <= 11) {
    i = selected + (dir > 0 ? 4 : -4);
    if (i >= 12) i -= 12;
  } else if (mode === "title" && selected > n && selected <= last) {
    const row = selected - n;
    if (horizontal) {
      i = selected + dir * 2;
      if (i <= n || i > last) i = last + 1;
    } else if (row % 2 && dir < 0) i = 21 + (save.belle % 10);
    else if (row % 2 === 0 && dir > 0) i = last + 1;
  } else if (n && horizontal && selected <= n) {
    const id = (selected || avatar) - 1;
    const row = id - (id % 10);
    i = row + mod(id + dir, 10) + 1;
  } else if (n && selected > 0 && selected <= n) {
    i = clamp(selected + dir * 10, 0, n + 1);
  } else if (n && !horizontal && i >= 1 && i <= n) {
    i = dir > 0 ? [save.belle, save.partner, save.third].find((id) => id < 10) + 1 : 21 + (save.belle % 10);
  }
  for (let k = 0; k < buttons.length; k++) {
    if (!buttons[i].disabled) {
      selected = i;
      music.fx("nav");
      announce.textContent = buttons[i].label;
      return;
    }
    i = mod(i + dir, buttons.length);
  }
}
function navigate(key) {
  if (key === "Escape" || key === "KeyP") {
    back();
    return;
  }
  if (key === "KeyM") {
    toggle("sound");
    return;
  }
  if (key === "KeyF") {
    full();
    return;
  }
  if (mode === "play" || mode === "load") return;
  if (mode === "title" && key === "KeyO") return openLookout();
  if (mode === "lookout" && key === "KeyT") return toggleTour();
  if (mode === "lookout" && (key === "Space" || key === "KeyJ")) return ringView();
  if (mode === "lookout") {
    if (key === "ArrowLeft" || key === "KeyA") return openLookout(lookout.scene - 1);
    if (key === "ArrowRight" || key === "KeyD") return openLookout(lookout.scene + 1);
  }
  // A second key may arrive before the next animation frame builds the menu.
  if (!buttons.length) render();
  if (key === "ArrowLeft" || key === "ArrowRight" || key === "KeyA" || key === "KeyD") {
    const dir = key === "ArrowLeft" || key === "KeyA" ? -1 : 1;
    if (mode === "guide") {
      changeGuide(dir);
      music.fx("nav");
    } else if (buttons[selected]?.adjust) {
      buttons[selected].adjust(dir);
    } else if (mode === "jukebox" && selected < 3) {
      nextTrack(dir);
    } else if (mode === "levels") {
      changePage(dir);
      music.fx("nav");
    } else moveSelection(dir, true);
  }
  if (key === "ArrowUp" || key === "KeyW") moveSelection(-1);
  if (key === "ArrowDown" || key === "KeyS") moveSelection(1);
  if (["Enter", "Space", "KeyZ", "KeyJ"].includes(key)) choose(selected);
}
addEventListener("keydown", (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.code === "Tab") return;
  if (ev.target?.tagName === "A" && ev.code === "Enter") return;
  if (editing) {
    ev.preventDefault();
    if (!ev.repeat) remap(ev.code);
    return;
  }
  if (actions[ev.code] || ["Enter", "Escape", "ArrowDown", "KeyF", "KeyM", "KeyP"].includes(ev.code))
    ev.preventDefault();
  if (ev.repeat) return;
  music.open();
  touchMode = padMode = false;
  if (mode === "tower" && towerKey(ev.code)) {
    ev.preventDefault();
    return;
  }
  if (interactive() || mode === "title" || mode === "pause") {
    if (/^Digit[0-9]$/.test(ev.code)) return pickBelle(rowOf(save.belle) * 10 + (Number(ev.code.at(-1)) || 10) - 1);
    if (interactive() ? actions[ev.code] === "swap" : ev.code === "KeyR") return pickBelle(save.partner);
    if (interactive() ? actions[ev.code] === "cycle" : ev.code === "KeyT") return pickBelle(save.third);
  }
  if (mode === "play" && actions[ev.code]) {
    const action = actions[ev.code];
    if (action === "auto") return toggle("auto");
    physicalKeys.add(ev.code);
    pressedKeys.add(action);
    if (action === "left") edges.delete("right");
    if (action === "right") edges.delete("left");
    edges.add(action);
  } else navigate(ev.code);
});
addEventListener("keyup", (e) => {
  physicalKeys.delete(e.code);
  const action = actions[e.code];
  for (const code of physicalKeys) if (actions[code] === action) return;
  pressedKeys.delete(action);
});
const touchButtons = [
  ["left", 42, 311, 31],
  ["right", 112, 311, 31],
  ["down", 76, 238, 25],
  ["shoot", 505, 307, 33],
  ["jump", 588, 301, 36],
  ["dash", 567, 226, 25],
  ["ring", 491, 235, 24],
];
function position(ev) {
  const b = screenCanvas.getBoundingClientRect();
  return { x: ((ev.clientX - b.left) * W) / b.width, y: ((ev.clientY - b.top) * H) / b.height };
}
function onButton({ x, y }) {
  return buttons.findIndex((b) => !b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}
function onTouch(point) {
  const action = touchButtons.find(([name, x, y, r]) => hypot(point.x - x, point.y - y) < r + 7);
  return action?.[0];
}
screenCanvas.addEventListener("pointerdown", (ev) => {
  ev.preventDefault();
  music.open();
  screenCanvas.setPointerCapture(ev.pointerId);
  touchMode = ev.pointerType === "touch";
  padMode = false;
  if (!buttons.length) render();
  const pos = position(ev),
    index = onButton(pos);
  if (index !== -1) {
    choose(index, pos);
    return;
  }
  if (!interactive()) return;
  if (touchMode) {
    const a = onTouch(pos);
    if (a) {
      touches.set(ev.pointerId, a);
      edges.add(a);
    }
  } else if (ev.button === 0) {
    aim = pos;
    mouseShot = true;
    edges.add("shoot");
  } else if (ev.button === 2) edges.add("dash");
});
screenCanvas.addEventListener("pointermove", (ev) => {
  const pos = position(ev);
  if (ev.pointerType === "touch") {
    const current = touches.get(ev.pointerId);
    if (current === "left" || current === "right" || current === "down") {
      const a = onTouch(pos);
      if (a === "left" || a === "right" || a === "down") touches.set(ev.pointerId, a);
    }
    return;
  }
  if (mouseShot) aim = pos;
  const i = onButton(pos);
  screenCanvas.style.cursor = i !== -1 ? "pointer" : mode === "play" ? "crosshair" : "default";
  if (mode !== "play" && i !== -1 && selected !== i) {
    selected = i;
    if (mode !== "tower") music.fx("nav");
  }
});
function release(ev) {
  touches.delete(ev.pointerId);
  if (ev.pointerType !== "touch" && ev.button === 0) {
    mouseShot = false;
    if (!pressed("shoot") && !game?.p.burst) aim = null;
  }
}
screenCanvas.addEventListener("pointerup", release);
screenCanvas.addEventListener("pointercancel", release);
screenCanvas.addEventListener("contextmenu", (ev) => ev.preventDefault());
function blurGame() {
  clearControls();
  if (interactive()) pause();
}
window.addEventListener("blur", blurGame);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) blurGame();
  music.volume();
});
let oldPad = [];
function readGamepad() {
  let controller;
  try {
    controller = navigator.getGamepads?.()?.find((p) => p && p.connected);
  } catch {
    // Embedded browsers can block gamepad access.
    padKeys.clear();
    return;
  }
  if (!controller) {
    padKeys.clear();
    oldPad = [];
    return;
  }
  const b = controller.buttons.map((b) => b.pressed);
  b[14] ||= controller.axes[0] < -0.4;
  b[15] ||= controller.axes[0] > 0.4;
  b[12] ||= controller.axes[1] < -0.5;
  b[13] ||= controller.axes[1] > 0.5;
  padKeys.clear();
  const binds = {
    0: "jump",
    1: "dash",
    2: "shoot",
    3: "ring",
    4: "dash",
    5: "shoot",
    6: "dash",
    7: "shoot",
    13: "down",
    14: "left",
    15: "right",
  };
  for (let i = 0; i < b.length; i++)
    if (b[i]) {
      const down = !oldPad[i];
      if (down) {
        music.open();
        padMode = true;
        touchMode = false;
      }
      if (mode === "lookout" && down && i === 2) toggleTour();
      else if (mode === "tower" && down && i === 2) towerPlay();
      else if (mode === "tower" && down && i === 3) setChime();
      else if (mode === "tower" && down && i >= 4 && i <= 7) towerInput([0, 3, 1, 2][i - 4]);
      else if (down && i === 10 && (interactive() || mode === "pause" || mode === "title")) pickBelle(save.partner);
      else if (interactive() && down && i === 12 && controller.buttons[12]?.pressed) pickBelle(save.third);
      else if (interactive() && down && i === 8) toggle("auto");
      else if (interactive() && down && i === 11) {
        const ids = roster();
        pickBelle(ids[(ids.indexOf(save.belle) + 1) % ids.length]);
      } else if (mode === "play" && binds[i]) {
        if (down) edges.add(binds[i]);
        padKeys.add(binds[i]);
      } else if (down)
        navigate(
          { 0: "Enter", 1: "Escape", 9: "KeyP", 12: "ArrowUp", 13: "ArrowDown", 14: "ArrowLeft", 15: "ArrowRight" }[
            i
          ],
        );
    }
  oldPad = b;
}
function buttonArea(x, y, w, h, title, action, disabled = false) {
  const index = buttons.length;
  buttons.push({ x, y, w, h, label: title, action, disabled });
  return selected === index && !disabled;
}
function bevel(x, y, w, h, active = false, disabled = false) {
  const [top, face, mid, shade, rim] = disabled
    ? ["#777a9f", "#50547c", "#464265", "#313151", "#464769"]
    : active
      ? ["#fff9b5", "#ffe95c", "#ffcb24", "#eb771b", "#d23d13"]
      : ["#869dff", "#4452bc", "#303389", "#20175d", "#17104c"];
  box(x - 2, y - 2, w + 4, h + 7, ink, 6);
  box(x, y + 2, w, h + 1, rim, 5);
  box(x, y, w, h, shade, 5);
  box(x + 1, y, w - 2, h - 4, gradient(y, h - 4, face, mid), 4);
  rect(x + 5, y, w - 10, 2, top);
  rect(x + 2, y + 2, 3, 2, top);
  rect(x + 1, y + 4, 2, h - 10, face);
  rect(x + w - 5, y + 2, 2, 2, face);
  rect(x + 5, y + h - 5, w - 10, 1, active ? "#ffad17" : "#333298");
  if (active) {
    rect(x + 8, y + 1, 12, 2, white);
    rect(x + 22, y + 1, 3, 2, white);
    rect(x + w - 8, y + 3, 3, 2, "#fffab6");
  }
}
function icon(name, x, y, c) {
  ctx.save();
  ctx.translate(round(x), round(y));
  switch (name) {
    case "play":
      for (let k = 0; k < 9; k++) rect(k - 4, -6 + floor(k * 0.75), 1, 13 - 2 * floor(k * 0.75), c);
      break;
    case "map":
      for (let i = -7; i <= 7; i++) rect(i, -5 + floor(((i + 7) % 5) / 3) + (i >= -2 && i < 3 ? 1 : 0), 1, 10, c);
      rect(-3, -4, 1, 10, "#616dbe");
      rect(2, -4, 1, 9, "#616dbe");
      rect(4, -3, 2, 2, "#f74753");
      break;
    case "pad":
      box(-8, -5, 16, 9, c, 2);
      box(-8, 0, 4, 6, c, 1);
      box(4, 0, 4, 6, c, 1);
      rect(-6, -1, 5, 1, "#363476");
      rect(-4, -3, 1, 5, "#363476");
      rect(2, 0, 2, 2, "#f9325e");
      rect(4, -2, 2, 2, "#416acb");
      break;
    case "sound":
    case "mute":
      rect(-7, -2, 4, 6, c);
      for (let i = 0; i < 5; i++) rect(i - 5, -1 - i, 1, 4 + i * 2, c);
      if (name === "sound") {
        rect(1, -2, 2, 6, c);
        rect(5, -3, 2, 8, c);
        rect(3, -5, 2, 2, c);
        rect(3, 5, 2, 2, c);
      } else {
        line(1, -2, 6, 3, c, 2);
        line(1, 3, 6, -2, c, 2);
      }
      break;
    case "full":
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          rect(i > 0 ? 2 : -7, j > 0 ? 5 : -7, 5, 2, c);
          rect(i > 0 ? 5 : -7, j > 0 ? 2 : -7, 2, 5, c);
        }
      break;
    case "settings":
      for (let i = 0; i < 8; i++) rect(cos((i * PI) / 4) * 5.5 - 1.5, sin((i * PI) / 4) * 5.5 - 1.5, 3, 3, c);
      oval(0, 0, 5, 5, c);
      oval(0, 0, 2, 2, "#242155");
      break;
    case "bell":
      bellIcon(0, 0);
      break;
    case "flag":
      rect(-6, -7, 2, 15, c);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) rect(-4 + 3 * i, -7 + 3 * j, 3, 3, (i + j) % 2 ? white : ink);
      break;
    case "note":
      noteIcon(0, 0);
      break;
    case "pause":
      rect(-5, -5, 4, 11, c);
      rect(2, -5, 4, 11, c);
      break;
    case "lock":
      box(-4, -7, 8, 9, c, 2);
      rect(-2, -5, 4, 6, "#383854");
      box(-6, -2, 12, 9, c);
      rect(-1, 0, 2, 4, "#383854");
      break;
    case "left":
    case "right":
      if (name === "left") ctx.scale(-1, 1);
      line(-3, -6, 3, 0, c, 2);
      line(3, 0, -3, 6, c, 2);
      break;
  }
  ctx.restore();
}
function button(x, y, w, h, title, action, s = 1.5, symbol = "", disabled = false) {
  const active = buttonArea(x, y, w, h, title, action, disabled);
  const c = active ? ink : disabled ? "#a5aac5" : white;
  if (active) y -= 1;
  bevel(x, y, w, h, active, disabled);
  if (symbol) icon(symbol, x + 17, y + h / 2 - 1, c);
  label(title, x + w / 2 + (symbol ? 7 : 0), y + (h - 7 * s) / 2 - 1, s, c, "center", 0, active ? 0 : 1);
}
function tool(x, y, name, action) {
  const active = buttonArea(x, y, 26, 25, name, action);
  bevel(x, y, 26, 25, active);
  icon(name, x + 13, y + 12, active ? ink : white);
}
function titleArt() {
  image("title", 0, 0, W, H);
  driftingCloud(2, mod(274 - time * 11, 860) - 108, 83, 196, 0.51);
  smallBirds(mod(155 + time * 28, 832) - 88, 114 + 21 * sin(time * 0.81), time, 6, "#185dae");
  pennant(604, 9, 34, time);
  glow(602, 123, 27, "#ffe93f", 0.31 + 0.24 * sin(time * 3));
  const chime = mod(time * 0.59, 1);
  ctx.save();
  ctx.globalAlpha *= (1 - chime) * 0.55;
  rim(602, 129, 10 + 34 * chime, "#fff3a7", 2, 0.34);
  ctx.restore();
  for (let i = 0; i < 22; i++) {
    const x = mod(noise(i) * 681 - time * 6, 681) - 20,
      y = mod(noise(i + 87) * 380 + time * 8, 380) - 10;
    if (y < 98 || sin(time * 2 + i) < -0.31) continue;
    rect(x, y, 2, 1, "#fff7b3");
    rect(x + 1, y - 1, 2, 1, "#ffffffae");
  }
  for (const [x, y, k] of [
    [296, 43, 1],
    [375, 106, 2],
    [528, 112, 3],
    [459, 14, 4],
    [508, 310, 5],
    [171, 309, 6],
    [242, 187, 7],
    [306, 94, 9],
    [580, 11, 11],
    [373, 85, 14],
  ]) {
    const r = round(8 * max(0, sin(time * 2.45 + k * 1.8)) ** 7);
    if (r > 1) {
      glow(x, y, r * 2, "#fffeca", 0.6);
      star(x, y, r);
    }
  }
}
function lineup(x, y) {
  let preview = save.belle;
  const keyboard = !touchMode && !padMode;
  const live = mode === "play";
  belles.forEach((b, i) => {
    if (live && rowOf(i) !== rowOf(save.belle)) return;
    const cx = x + ((i % 10) - 4.5) * 30;
    const top = y + (live ? 0 : rowOf(i) * 34);
    const current = save.belle === i,
      partner = save.partner === i,
      open = unlocked(i);
    const tip = open
      ? b.name + " / " + b.skill
      : i === 8
        ? "Stella / Collect 36 gold bells"
        : "Tempo / Beat all 4 rivals";
    const hot = buttonArea(cx - 15, top - 2, 30, live ? 39 : 34, tip, () => {
      if (open || live) pickBelle(i);
      else {
        selected = i + 1;
        announce.textContent = tip;
      }
    });
    if (hot) preview = i;
    const bob = hot || current ? round(sin(time * 5) * 1.5) - 2 : 0;
    bevel(cx - 13, top, 27, live ? 33 : 29, hot || current, !open && !hot);
    if (current) glow(cx, top + 14, 21, b.color, 0.8);
    if (!open) ctx.globalAlpha = 0.46;
    belleBody(i, cx, top + (live ? 14 : 12) + bob, live ? 24 : 22, live ? 29 : 26);
    ctx.globalAlpha = 1;
    if (!open) icon("lock", cx, top + 19, white);
    else if (keyboard && rowOf(i) === rowOf(save.belle))
      label((i + 1) % 10, cx - 12, top + (live ? 21 : 18), 1.25, white, "left", 1.25);
    if (current) star(cx + 10, top + 4, 3);
    if (partner || save.third === i) {
      const c = partner ? mint : "#ff98ed";
      rect(cx - 10, top + 26, 21, 3, c);
      star(cx + 10, top + 4, 4, c);
    }
  });
  if (live) return;
  const belle = belles[preview];
  const line = unlocked(preview)
    ? belle.name + "  /  " + belle.skill
    : preview === 8
      ? "STELLA  /  GET ALL 36 GOLD BELLS"
      : "TEMPO  /  BEAT ALL FOUR RIVALS";
  if (!touchMode) label(padMode ? "L3 SWAP" : "R / T", x - 144, y + 107, 1.25, mint, "left", 1.25);
  label(
    line,
    x + (touchMode ? 0 : 28),
    y + 106,
    textWidth(line, 1.5) > 229 ? 1.25 : 1.5,
    belle.color,
    "center",
    1.5,
    0.5,
  );
}
function title() {
  titleArt();
  const y = round(1 + sin(time * 2.2) * 2);
  image("logo", 32, y, 244, 122);
  star(78, y + 20, round(max(0, sin(time * 3)) * 7));
  star(225, y + 48, round(max(0, cos(time * 3)) * 6));
  const first = save.finished ? "PLAY AGAIN" : save.unlocked ? "CONTINUE" : "START GAME";
  button(63, 124, 181, 26, first, () => startStage(save.finished ? 0 : save.unlocked), 2, "play");
  lineup(154, 158);
  button(12, 283, 153, 25, "LEVEL SELECT", levels, 1.5, "map");
  button(12, 316, 153, 25, "HOW TO PLAY", () => subMenu("guide"), 1.5, "pad");
  button(174, 283, 120, 25, "RACES", () => changeMode("races"), 1.5, "flag");
  button(174, 316, 120, 25, "JUKEBOX", openJukebox, 1.5, "note");
  button(309, 283, 132, 25, "SOUNDCHECK", soundcheck, 1.5, "pad");
  button(309, 316, 132, 25, "BELL TOWER", () => openTower(), 1.5, "bell");
  button(451, 283, 94, 25, "BELL RUN", startBellRun, 1.33, "flag");
  button(552, 283, 76, 25, "LOOKOUT", () => openLookout(), 1.4);
  if (!save.finished) {
    box(454, 316, 75, 25, ink, 5);
    star(466, 328, 6, mint);
    label(bellCount(save.wild) + "/16", 500, 323, 1.5, white);
  }
  if (save.finished) button(454, 316, 75, 25, "BOSS RUSH", () => startRush(), 1.25);
  tool(538, 316, save.sound ? "sound" : "mute", () => toggle("sound"));
  tool(570, 316, "settings", () => subMenu("settings"));
  tool(602, 316, "full", full);
  label("A GAME BY STEPH4N", 320, 348, 1.25, white, "center", 1.5);
}
function panel(x, y, w, h) {
  box(x - 3, y - 3, w + 6, h + 9, ink, 9);
  box(x, y, w, h + 2, "#43349d", 7);
  box(x, y, w, h - 1, "#98b6ff", 7);
  box(x + 2, y + 2, w - 4, h - 5, "#273382", 6);
  box(x + 5, y + 5, w - 10, h - 11, gradient(y, h, "#212e76", "#111341"), 5);
  for (let xx of [x + 8, x + w - 10])
    for (let yy of [y + 8, y + h - 10]) {
      rect(xx - 1, yy - 1, 4, 4, ink);
      rect(xx, yy, 2, 2, yellow);
    }
}
function header(title, y, s = 3) {
  label(title, 320, y, s, gradient(y, s * 7, "#fffcbd", "#ffd21a"), "center", 2, 2);
  const d = textWidth(title, s) / 2 + 16;
  star(320 - d, y + 10, 4, yellow);
  star(320 + d, y + 10, 4, yellow);
}
function raceSelect() {
  panel(46, 18, 548, 321);
  header("BELLE RACES", 36);
  belleBody(9, 169, 74, 19, 22);
  label(
    unlocked(9) ? "4 / 4   TEMPO UNLOCKED!" : raceWins() + " / 4   BEAT EVERY RIVAL FOR TEMPO",
    337,
    70,
    1.5,
    unlocked(9) ? mint : white,
  );
  const index = min(3, selected),
    best = save.races[index],
    r = races[index];
  box(71, 98, 203, 119, ink, 4);
  landscape(12 + index, 74, 101, 197, 113);
  if (best && best < rivalRuns[index].time) {
    box(86, 185, 172, 21, ink, 3);
    label("RIVAL BEATEN!", 172, 190, 1.5, yellow);
  }
  label("PERSONAL BEST", 172, 232, 1.25, mint);
  label(best ? clock(best) : "--:--.--", 172, 249, 2, white);
  races.forEach(({ name, rival }, i) => {
    const y = 96 + i * 46,
      b = belles[rival],
      goal = rivalRuns[i].time;
    const active = buttonArea(292, y, 273, 37, name + " vs " + b.name, () => startRace(i));
    bevel(292, y, 273, 37, active);
    belleBody(rival, 313, y + 16, 26, 31);
    label(name, 338, y + 5, 1.5, active ? ink : white, "left");
    label(b.name, 338, y + 21, 1.25, active ? "#781e32" : b.color, "left");
    label(clock(goal), 550, y + 13, 1.5, active ? ink : mint, "right");
    if (save.races[i] && save.races[i] < goal) star(465, y + 17, 5, active ? white : yellow);
    if (save.wild & (1 << (i + 12))) star(283, y + 17, 5, mint);
  });
  button(71, 292, 103, 26, "BACK", back);
  bellIcon(206, 305, 1.12);
  label("GOLD BELLS BOOST YOUR SPEED", 229, 300, 1.5, yellow, "left");
}
function wildResult(g) {
  const a = g.wilds[0];
  const won = a.caught === 8;
  box(227, 4, 186, 24, ink, 5);
  instrumentIcon(a.id, 245, 16, 21);
  if (won) star(398, 16, 5, yellow);
  label(
    won ? "WILD STARS  " + bellCount(save.wild) + " / 16" : instruments[a.id].name + "  " + a.caught + "/8",
    322,
    11,
    1.25,
    won ? yellow : mint,
  );
}
function raceResults(g) {
  const b = belles[g.race.rival],
    goal = rivalRuns[g.region].time;
  panel(122, 26, 396, 304);
  wildResult(g);
  header(g.won ? "YOU WIN!" : g.elapsed === goal ? "TIE!" : "FINISH!", 45);
  label(g.race.name, 320, 81, 1.75, mint);
  for (const [id, x, n, score] of [
    [save.belle, 243, "YOU", g.elapsed],
    [g.race.rival, 397, b.name, goal],
  ]) {
    glow(x, 138, 39, belles[id].color, 0.8);
    belleBody(id, x, 134, 42, 50);
    label(n, x, 171, 1.5, belles[id].color);
    label(clock(score), x, 189, 2, white);
  }
  label("VS", 320, 135, 2, yellow, "center", 1);
  label(
    g.unlockedTempo ? "TEMPO JOINS THE CHOIR!" : (g.best ? "NEW BEST  " : "BEST  ") + clock(save.races[g.region]),
    320,
    220,
    1.5,
    yellow,
  );
  if (g.unlockedTempo) {
    belleBody(9, 204, 225, 24, 28);
    button(213, 245, 214, 27, "RACE AS TEMPO", () => {
      pickBelle(9);
      startRace(0);
    });
  } else
    button(213, 245, 214, 27, g.won ? "NEXT RACE" : "RETRY", () => startRace(g.won ? (g.region + 1) % 4 : g.region));
  button(165, 286, 144, 23, g.won ? "RETRY" : "NEXT RACE", () => startRace(g.won ? g.region : (g.region + 1) % 4));
  button(330, 286, 145, 23, "ALL RACES", () => changeMode("races", g.region));
}
function levelSelect() {
  panel(52, 25, 536, 308);
  header("LEVEL SELECT", 46);
  const rg = regions[page],
    unlocked = save.unlocked >= page * 3;
  label(rg.name, 320, 88, 2, rg.color, "center", 1, 0.5);
  landscape(page * 3 + (selected < 3 ? selected : 0), 86, 122, 200, 113);
  for (let i = 0; i < 3; i++) {
    const n = page * 3 + i,
      disabled = n > save.unlocked,
      y = 118 + i * 49;
    const hot = buttonArea(304, y, 253, 36, stages[n][0], () => startStage(n), disabled);
    bevel(304, y, 253, 36, hot, disabled);
    const c = disabled ? "#a5aace" : hot ? ink : white;
    const title = stageID(n) + "  " + stages[n][0];
    label(
      title,
      314,
      y + 13,
      min(1.5, (save.vaults & (1 << n) ? 171 : 193) / textWidth(title)),
      c,
      "left",
      0,
      hot ? 0 : 1,
    );
    if (save.wild & (1 << n)) star(295, y + 17, 5, mint);
    if (save.vaults & (1 << n)) instrumentIcon(55, 501, y + 18, 22);
    if (disabled) icon("lock", 538, y + 17, c);
    else {
      for (let j = 0; j < 3; j++) {
        if (!(save.records[n]?.bells & (1 << j))) ctx.globalAlpha = 0.32;
        bellIcon(519 + 14 * j, y + 17, 0.77);
        ctx.globalAlpha = 1;
      }
    }
  }
  const level = page * 3 + (selected < 3 ? selected : 0);
  const crown = save.vaults & (1 << level);
  box(86, 211, 200, 24, ink);
  instrumentIcon(vaultId(level), 101, 222, 25);
  label(crown ? vaultNames[level] : "FIRST CHECKPOINT", 182, 218, 1.23, crown ? yellow : white);
  if (crown) instrumentIcon(55, 271, 222, 22);
  label("CROWN RAILS  " + bellCount(save.vaults) + " / 12", 431, 263, 1.36, yellow);
  const rec = selected < 3 && save.records[page * 3 + selected];
  if (rec) {
    label("BEST  " + clock(rec.time), 186, 249, 1.5, white);
    label("RANK " + rec.rank + "    " + rec.score, 186, 267, 1.5, yellow);
  } else label(unlocked ? "WORLD " + (page + 1) + " / 4" : "CLEAR WORLD " + page + " FIRST", 186, 251, 1.5, rg.color);
  button(82, 81, 32, 25, "<", () => changePage(-1), 2);
  button(525, 81, 32, 25, ">", () => changePage(1), 2);
  bellIcon(98, 299, 1.2);
  label(collection() + " / 36", 116, 288, 1.5, yellow, "left");
  label(collection() === 36 ? "STELLA UNLOCKED" : "FIND ALL FOR STELLA", 116, 304, 1, white, "left");
  button(266, 284, 108, 26, "BACK", () => changeMode("title", belles.length + 1));
  quartetIcons(page, save.records[level]?.peal || 0, 431, 297, 19, 24);
  label(instrumentCount() + " / 48", 522, 292, 1.5, mint);
}
let guidePage = 0;
const guideTitles = [
  "Controls",
  "Stage bells",
  "Bell Tower",
  "Speed tricks",
  "Wild bells",
  "Secret rooms",
  "Belles 1 / 3",
  "Belles 2 / 3",
  "Belles 3 / 3",
];
function changeGuide(dir) {
  guidePage = mod(guidePage + dir, guideTitles.length);
  announce.textContent = guideTitles[guidePage];
}
function guide() {
  panel(39, 17, 562, 325);
  header(guideTitles[guidePage], 36);
  if (guidePage === 0) {
    label("RING THE GREAT BELL AT THE END OF EACH STAGE!", 320, 72, 1.5, yellow);
    const rows = touchMode
      ? [
          ["<  >", "MOVE LEFT OR RIGHT"],
          ["UP", "TAP TWICE TO DOUBLE JUMP"],
          ["FIRE", "HOLD TO TRACK. TAP AUTO TO FIRE"],
          [">>", "DASH THROUGH FOES. PARRY SHOTS"],
          ["BELL", "BLAST FOES AND CLEAR SHOTS"],
          ["SWAP / NEXT", "TAG A PARTNER OR ROTATE THE TRIO"],
        ]
      : padMode
        ? [
            ["STICK", "MOVE LEFT OR RIGHT"],
            ["A", "PRESS TWICE TO DOUBLE JUMP"],
            ["X  /  RT", "TRACK FOES. SELECT FOR AUTO"],
            ["B", "DASH THROUGH FOES. PARRY SHOTS"],
            ["Y", "BLAST FOES AND CLEAR SHOTS"],
            ["L3 / PAD UP", "SWAP OR ROTATE. R3 FOR NEXT BELLE"],
          ]
        : [
            [keys.left + "   " + keys.right, "MOVE LEFT OR RIGHT"],
            [keys.jump, "HOLD FOR HEIGHT. PRESS TWICE TO DOUBLE JUMP"],
            [keys.shoot, "HOLD TO TRACK. " + keys.auto + " TO TOGGLE AUTO FIRE"],
            [keys.dash, "DASH THROUGH FOES. PARRY SHOTS"],
            [keys.ring, "BLAST FOES AND CLEAR SHOTS"],
            ["1-0  " + keys.swap + "  " + keys.cycle, "PICK IN ROW  /  SWAP  /  ROTATE TRIO"],
          ];
    rows.forEach(([key, description], i) => {
      const y = 98 + i * 22;
      box(68, y - 4, 134, 19, "#0a1039", 3);
      label(key, 135, y, key.length > 14 ? 1.25 : 1.5, mint);
      label(description, 217, y, description.length > 39 ? 1.25 : 1.5, white, "left");
    });
    noteIcon(87, 239);
    label("NOTES CHARGE YOUR RING. SHOOT CHIMES FOR A BLAST.", 106, 234, 1.5, white, "left");
    bellIcon(87, 260, 1.1);
    label("GET 3 FOR A SHIELD AND RING TO CALL THE CHOIR.", 106, 255, 1.5, yellow, "left");
    image("ringers", 12, 70, 678, 590, 75, 272, 24, 20);
    label("DASH TOWARD BLUE BELLS. JUMP TO LEAVE THE RIDE.", 106, 276, 1.5, mint, "left");
  } else if (guidePage === 1) {
    label("TOUCH OR SHOOT THEM. YOUR CHARGED RING WORKS TOO.", 320, 70, 1.5, yellow);
    const parts = [
      "LAND ON TOP. HOLD JUMP FOR MORE HEIGHT.",
      "HIT NEARBY FOES. TURN RED ORBS INTO NOTES.",
      "REFILL DASH AND JUMP. TOUCH FOR A SPEED BOOST.",
      "A LITTLE BELL FRIEND JOINS THE FIGHT.",
    ];
    parts.forEach((tip, role) => {
      const y = 107 + role * 40;
      box(66, y - 19, 508, 37, "#0a1039", 3);
      for (let i = 0; i < 4; i++) instrumentIcon(i * 4 + role, 90 + 36 * i, y, 31);
      label(bellVerbs[role], 228, y - 13, 1.5, bellColors[role], "left");
      label(tip, 228, y + 4, 1.25, white, "left");
    });
    for (let i = 0; i < 4; i++) petIcon(i, 90 + 36 * i, 266, 33);
    label("ALL FOUR IN ONE RUN START A BELL PARADE!", 228, 250, 1.25, yellow, "left");
    label("8 SECONDS WITH ALL 4 FRIENDS AND A HEART.", 228, 268, 1.25, mint, "left");
  } else if (guidePage === 2) {
    const play = touchMode ? "TAP A BELL" : padMode ? "LB   LT   RT   RB" : "A S D F   OR   1 2 3 4";
    const tips = [
      ["PIANO BRIDGES", "RING ANY LITTLE HANDBELL TO LAY A PATH ACROSS A GAP."],
      ["BELL RUN", "RACE THROUGH 4 WORLDS. HIT ALL 16 BELLS FOR THE TOP TIME."],
      ["FREE PLAY     " + play, "MIX 8 NOTES. USE SET CHIME TO HEAR THEM AT CHECKPOINTS."],
      ["ECHO GAME", "COPY BOTH HALVES OF A BRIDGE TUNE. THEN PLAY IT IN FULL."],
    ];
    tips.forEach(([title, tip], i) => {
      const y = 78 + 42 * i;
      box(66, y - 8, 508, 38, "#0a1039", 3);
      label(title, 83, y, 1.5, i === 1 ? yellow : mint, "left");
      label(tip, 83, y + 15, 1.25, white, "left");
    });
    for (let i = 0; i < 4; i++) instrumentIcon(20 + i, 90 + 34 * i, 265, 32);
    label("RING ALL 12 INSTRUMENTS IN A WORLD", 233, 249, 1.25, yellow, "left");
    label("TO PLAY ITS GREAT BELL IN THE TOWER.", 233, 267, 1.25, white, "left");
  } else if (guidePage === 3) {
    const down = touchMode || padMode ? "DOWN" : keys.down;
    const jump = binding("jump"),
      dash = binding("dash");
    const tips = [
      ["LONG JUMP", "DASH AND JUMP TOGETHER OR JUMP DURING A DASH.", dash + " + " + jump],
      ["SKIP", "JUMP AGAIN AS YOU LAND TO KEEP YOUR SPEED.", jump],
      ["RAIL RIDE", "LAND ON A RAIL. RIDE OFF THE END TO LAUNCH.", ">"],
      ["FAST FALL", "HOLD DOWN TO FALL FASTER. ADD JUMP ON A LEDGE TO DROP.", down],
      ["BELL DROP", "DASH DOWN IN MIDAIR. HOLD JUMP TO BOUNCE ON IMPACT.", down + " + " + dash],
    ];
    tips.forEach(([move, tip, combo], i) => {
      const y = 77 + i * 44;
      box(67, y - 6, 506, 39, "#0a1039", 3);
      label(move, 81, y, 1.5, yellow, "left");
      label(combo, 558, y, 1.5, mint, "right");
      label(tip, 81, y + 16, tip.length > 51 ? 1.25 : 1.5, white, "left");
    });
  } else if (guidePage === 4) {
    label("FIND A WINGED BELL IN EVERY STAGE AND RACE.", 320, 72, 1.5, yellow);
    label("TOUCH IT, SHOOT IT OR RING TO WAKE THE WORLD.", 320, 92, 1.5, white);
    label("RUN RIGHT FOR 8 LITTLE BELLS IN 7 SECONDS.", 320, 110, 1.5, mint);
    for (let scene = 0; scene < 16; scene++) {
      const id = wildId(scene),
        x = 110 + (scene % 8) * 60,
        y = 156 + 60 * floor(scene / 8);
      const won = save.wild & (1 << scene);
      box(x - 27, y - 22, 54, 55, ink, 4);
      instrumentIcon(id, x, y - 2, 35);
      star(x + 17, y - 12, 5, won ? yellow : "#675092");
      label(scene < 12 ? stageID(scene) : "RACE " + (scene - 11), x, y + 19, 1.18, won ? yellow : white);
    }
    label(bellCount(save.wild) + " / 16 WILD STARS", 320, 256, 1.5, yellow);
    label("LOOKOUT LETS YOU PLAY ALL 16 BELLS AND SEE WHAT THEY DO.", 320, 276, 1.25, mint);
  } else if (guidePage === 5) {
    label("AT THE FIRST CHECKPOINT, RING THE KEY BELL.", 320, 75, 1.52, mint);
    label("PRESS " + binding("down") + " IN THE ARCH TO STEP INSIDE.", 320, 95, 1.42, white);
    for (let i = 0; i < 4; i++) {
      const x = 137 + 122 * i;
      instrumentIcon(40 + i, x, 149, 61);
      platformArt(i, x - 45, 182, 90);
      label(["RIDE UP", "GROW STEPS", "SAIL ACROSS", "ICE BRIDGE"][i], x, 217, 1.28, switchColors[i]);
    }
    label("FIRE AT A SWITCH. LAND ON ITS PLATFORM TO LIGHT IT.", 320, 242, 1.32, white);
    label("LIGHT THEM ALL. TAKE THE CROWN TO BUILD A RAIL.", 320, 259, 1.32, white);
    label("RIDE THE RAIL. ALL 8 CHIMES FIRE A RING.    " + bellCount(save.vaults) + "/12", 320, 277, 1.25, yellow);
  } else {
    const tips = [
      "RAPID FIRE FOLLOWS YOUR TARGET THROUGH TURNS.",
      "CHAIN SPARK JUMPS TO A SECOND FOE.",
      "THREE PETALS HIT HARD AT CLOSE RANGE.",
      "BASS SHOTS PUNCH THROUGH A WHOLE LINE.",
      "FIREBALLS EXPLODE AND HIT NEARBY FOES.",
      "FREEZE A FOE. HIT OR TOUCH IT TO SHATTER IT.",
      "RETURNING RECORDS HIT TWICE AND BLOCK ORBS.",
      "RUN FAST TO TURN SLICES INTO PIERCING SHOTS.",
      unlocked(8) ? "TWIN COMETS CAN TRACK TWO TARGETS AT ONCE." : "COLLECT ALL 36 GOLD BELLS FOR TWIN COMETS.",
      unlocked(9) ? "DASH TO LEAVE A DOUBLE THAT KEEPS FIRING." : "BEAT ALL FOUR RIVALS FOR A DASH DOUBLE.",
      "CATCH AN ORB TO POWER UP YOUR BUBBLE.",
      "TWO BEES SEEK OUT THE NEXT FOE.",
      "HITS CALL DOWN A SECOND MOON FROM ABOVE.",
      "ACORNS GROW FLOWERS THAT FIRE FOR YOU.",
      "EVERY THIRD WAVE CLEARS ORBS AND PIERCES.",
      "KEEP FIRING TO SPIN UP PIERCING GEARS.",
      "A THREE-SHOT BURST ENDS WITH EXTRA HEAT.",
      "DASH TO THROW THREE EXTRA CLAWS.",
      "CRYSTALS SPLIT INTO THREE RAINBOW SHARDS.",
      "BALLS BOUNCE. JUMPS DROP AN EXTRA BALL.",
      "HALOS GROW STRONGER AS THEY ABSORB ORBS.",
      "EVERY FOURTH SHOT SENDS A WIDE POWER CHORD.",
      "MOCHI STICKS TO A FOE AND BURSTS INTO JAM.",
      "LAND HARD TO SEND BEATS IN BOTH DIRECTIONS.",
      "KEEP FIRING FOR A FIVE-NOTE FINALE.",
      "TWIN LEAVES WEAVE THROUGH A LINE OF FOES.",
      "DOUBLE JUMP TO CALL DOWN LIGHTNING.",
      "COWBELL HITS CHARGE YOUR RING FASTER.",
      "THE WELL PULLS IN RED ORBS AND IMPLODES.",
      "MIRROR BALLS CAN RICOCHET TO TWO MORE FOES.",
    ];
    const first = (guidePage - 6) * 10;
    belles.slice(first, first + 10).forEach((b, slot) => {
      const i = first + slot;
      const y = 69 + 22 * slot;
      if (i === save.belle) box(65, y - 5, 510, 21, "#3c4091", 3);
      label((i + 1) % 10, 78, y + 2, 1.25, white);
      if (unlocked(i)) belleBody(i, 105, y + 5, 17, 21);
      else icon("lock", 105, y + 5, white);
      label(b.name, 127, y, 1.5, b.color, "left");
      label(tips[i], 217, y + 1, 1.25, white, "left");
    });
  }
  button(265, 301, 110, 24, "GOT IT", back);
  button(68, 301, 170, 24, "< " + guideTitles[mod(guidePage - 1, guideTitles.length)], () => changeGuide(-1));
  button(402, 301, 170, 24, guideTitles[mod(guidePage + 1, guideTitles.length)], () => changeGuide(1));
}
function mixerRow(id, x, y, w) {
  const value = save[id],
    name = id === "music" ? "MUSIC" : "SOUND FX";
  const end = x + w - 79,
    start = end - 140;
  function set(v) {
    if (v <= 0 && save[id]) save[id + "BeforeMute"] = save[id];
    save[id] = clamp(v, 0, 100);
    persist();
    music.volume();
    if (id === "sfx") music.fx("bell");
    else music.fx("nav");
    announce.textContent = name + " " + save[id] + "%";
  }
  const hot = buttonArea(x, y, w, 24, name + " " + value + "%", (point) => {
    if (!point || point.x < start - 19) set(save[id] ? 0 : save[id + "BeforeMute"] || 80);
    else if (point.x < start) set(save[id] - 10);
    else if (point.x > end) set(save[id] + 10);
    else set(round((point.x - start) / 14) * 10);
  });
  buttons.at(-1).adjust = (dir) => set(save[id] + 10 * dir);
  bevel(x, y, w, 24, hot);
  const color = hot ? ink : white;
  label(name, x + 14, y + 6, 1.5, color, "left");
  label("-", start - 10, y + 5, 1.5, color);
  label("+", end + 10, y + 5, 1.5, color);
  box(start - 2, y + 4, 143, 14, ink, 2);
  for (let i = 0; i < 10; i++) {
    const active = value > i * 10;
    rect(start + i * 14, y + 6, 12, 10, active ? (i >= 8 ? yellow : mint) : "#303457");
    if (active) rect(start + i * 14, y + 6, 12, 2, white);
  }
  label(value + "%", x + w - 13, y + 6, 1.5, color, "right");
}
function settings() {
  panel(113, 12, 414, 333);
  header("SETTINGS", 30);
  [
    ["auto", "AUTO FIRE"],
    ["controls", "KEYBOARD"],
    ["assist", "EXTRA HEARTS"],
    ["shake", "SHAKE + FLASH"],
    ["sound", "MASTER SOUND"],
  ].forEach(([id, name], i) => {
    const y = 63 + i * 31;
    const active = buttonArea(142, y, 356, 23, name, () => (id === "controls" ? changeMode("controls") : toggle(id)));
    bevel(142, y, 356, 23, active);
    label(name, 156, y + 6, 1.5, active ? ink : white, "left");
    const state = id === "controls" ? "REMAP KEYS >" : save[id] ? "ON" : "OFF";
    label(state, 484, y + 6, 1.5, active ? ink : save[id] || id === "controls" ? mint : "#dcadff", "right");
  });
  mixerRow("music", 142, 218, 356);
  mixerRow("sfx", 142, 249, 356);
  label(
    [
      "TRACK AND FIRE WHILE YOU MOVE",
      "CHOOSE YOUR OWN KEYS OR A PRESET",
      "MORE LIFE AND LONGER RECOVERY",
      "SCREEN EFFECTS ON HIT",
      "PRESS M TO MUTE OR UNMUTE",
      "LEFT / RIGHT TO ADJUST. ENTER TO MUTE.",
      "LEFT / RIGHT TO ADJUST. ENTER TO MUTE.",
    ][selected] || "",
    320,
    285,
    1.25,
    mint,
  );
  button(268, 303, 104, 24, "BACK", back);
}
function keyboardMenu() {
  panel(95, 11, 450, 334);
  header("KEYBOARD", 28);
  label("ACTION", 135, 61, 1.25, mint, "left");
  label("KEY", 319, 61, 1.25, mint);
  label("ALSO WORKS", 439, 61, 1.25, mint);
  Object.entries(actionNames).forEach(([act, name], i) => {
    const y = 73 + i * 20;
    const hot = buttonArea(122, y, 396, 19, name + " " + keys[act], () => {
      editing = act === editing ? "" : act;
      keyError = "";
    });
    const seen = Object.keys(actions).filter((code) => actions[code] === act && code !== primary[act]);
    const alternate = seen.map(keyName).join(" / ");
    box(122, y, 396, 19, hot ? "#5151b8" : "#0a1039", 2);
    label(name, 135, y + 5, 1.5, white, "left");
    box(266, y, 106, 19, editing === act ? mint : hot ? yellow : "#384890", 2);
    label(editing === act ? "PRESS KEY" : keys[act], 319, y + 4, 1.5, hot || editing === act ? ink : white);
    label(alternate || "-", 441, y + 5, alternate.length > 15 ? 1 : 1.25, "#c4daff");
  });
  label(
    keyError || (editing ? "ESC TO CANCEL. USED KEYS SWAP PLACES." : "SELECT AN ACTION AND PRESS A KEY."),
    320,
    277,
    1.25,
    keyError ? "#ffb681" : mint,
  );
  button(122, 299, 116, 25, "DEFAULTS", () => resetKeys(false));
  button(248, 299, 141, 25, "SPACE FIRES", () => resetKeys(true));
  button(399, 299, 119, 25, "BACK", back);
}

let trackIndex = 0,
  stopped = false,
  repeatOne = false;
function openJukebox() {
  changeMode("jukebox");
  nextTrack(0);
}
function nextTrack(by) {
  trackIndex = mod(trackIndex + by, album.length);
  stopped = false;
  music.play(trackIndex, 0, repeatOne ? null : () => nextTrack(1));
  announce.textContent = album[trackIndex].title;
}
function jukebox() {
  panel(59, 12, 522, 333);
  header("JUKEBOX", 29);
  const song = album[trackIndex],
    pos = music.position(),
    length = (song.bars * 240) / song.bpm;
  const accent = trackIndex < 12 ? regions[trackIndex % 4].color : yellow;
  const spectrum = music.levels();
  const spun = pos * 3.55;
  const cx = 0,
    cy = 0;
  ctx.save();
  ctx.translate(210, 123);
  ctx.scale(0.766, 0.766);
  glow(cx, cy, 81, accent, 0.45);
  for (let r = 68; r >= 30; r -= 3) oval(cx, cy, r, r, r % 2 ? "#1e1b52" : "#111334");
  rim(cx, cy, 66, "#7775c6", 2);
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < 6; k++) {
      let a = spun + i * PI + k * 0.061;
      line(
        cx + 35 * cos(a),
        cy + 35 * sin(a),
        cx + 62 * cos(a),
        cy + 62 * sin(a),
        k === 0 ? "#9998e3" : "#4f5694",
        2,
      );
    }
  }
  oval(cx, cy, 31, 31, accent);
  oval(cx, cy, 28, 28, "#101345");
  const beats = (pos * song.bpm) / 60;
  belleBody(floor(beats / 8) % 2 ? save.partner : save.belle, cx + 6, cy + sin(beats * TAU) * 1.9, 27, 33);
  ctx.restore();
  box(76, 60, 127, 128, ink);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  image("cover", 78, 62, 122, 122);
  ctx.restore();
  star(118, 102, 3 + 2 * cos((pos * song.bpm * TAU) / 60), white);
  label(pad(trackIndex + 1) + " / " + album.length + "    " + song.style, 391, 71, 1.5, accent);
  label(song.title, 391, 93, 2.25, white, "center", 1);
  for (let i = 0; i < 31; i++) {
    const idx = round(1 + i + i * i * 0.102);
    const amplitude = !save.sound || stopped ? 0 : spectrum[idx] / 255;
    const h = 2 + round(31 * amplitude ** 1.9);
    rect(270 + 8 * i, 151 - h, 6, h, accent);
    rect(270 + 8 * i, 151 - h, 6, 1.5, white);
  }
  meter(269, 158, 246, pos / length, accent);
  label(clock(pos).slice(0, 5), 269, 173, 1.25, white, "left");
  label(song.bpm + " BPM", 392, 173, 1.25, mint);
  label(clock(length).slice(0, 5), 515, 173, 1.25, white, "right");
  button(333, 192, 118, 24, stopped ? "PLAY" : "STOP", () => {
    if (stopped) nextTrack(0);
    else {
      stopped = true;
      music.play(-1);
    }
  });
  button(269, 192, 54, 24, "<", () => nextTrack(-1));
  button(461, 192, 54, 24, ">", () => nextTrack(1));
  button(102, 192, 132, 24, repeatOne ? "LOOP ONE" : "LOOP ALL", () => {
    repeatOne = !repeatOne;
    if (!stopped) nextTrack(0);
  });
  mixerRow("music", 129, 232, 382);
  mixerRow("sfx", 129, 264, 382);
  button(
    174,
    299,
    137,
    24,
    save.sound ? "MUTE" : "UNMUTE",
    () => toggle("sound"),
    1.5,
    save.sound ? "sound" : "mute",
  );
  button(326, 299, 137, 24, "BACK", back);
}
// A route hint on pause keeps the hidden gold bells a surprise.
function pauseBells(g) {
  const region = g.region;
  panel(10, 54, 126, 250);
  const title = g.festival ? "WORLD " + (region + 1) : "STAGE BELLS";
  label(title, 73, 71, 1.5, mint);
  const quartet = g.instruments.filter((a) => a.id >> 2 === region);
  for (const a of quartet) {
    const y = 91 + a.role * 44;
    const behind = a.x < g.p.x;
    const percent = round((100 * a.x) / g.end) + "%";
    const color = bellColors[a.role];
    box(19, y, 108, 39, ink, 4);
    instrumentIcon(a.id, 38, y + 19, 29);
    const point = behind ? "< " + percent : percent + " >";
    label(bellVerbs[a.role], 89, y + 6, 1.33, color);
    label(a.rung ? "RUNG" : point, 89, y + 22, 1.35, a.rung ? yellow : white);
    if (a.rung) star(52, y + 32, 3, yellow);
  }
  const at = clamp(g.p.x / g.end, 0, 1);
  label("YOU   " + round(100 * at) + "%", 73, 273, 1.25, white);
  meter(26, 287, 94, at, yellow);

  panel(504, 54, 126, 250);
  if (g.festival) {
    label("BELL RUN", 567, 71, 1.5, yellow);
    for (let i = 0; i < 4; i++) {
      const y = 93 + i * 45;
      label(regions[i].name, 567, y, 1.08, i === region ? mint : white);
      quartetIcons(i, g.peal >> (i * 4), 567, y + 24, 19, 25);
    }
    label(bellCount(g.peal) + " / 16", 567, 278, 1.5, mint);
    return;
  }
  label("BELL PARADE", 567, 71, 1.4, yellow);
  for (let i = 0; i < 4; i++) {
    const x = 542 + (i % 2) * 50,
      y = 111 + floor(i / 2) * 42;
    if (g.peal === 15 || (i === region && g.pets.length)) glow(x, y, 30, bellColors[i], 1);
    else ctx.globalAlpha = 0.57;
    petIcon(i, x, y, 39);
    ctx.globalAlpha = 1;
  }
  label(g.peal === 15 ? "ALL 4 RUNG!" : "RING ALL FOUR", 567, 181, 1.22, mint);
  label(g.peal === 15 ? "+2000 POINTS" : "IN ONE VISIT", 567, 194, 1.2, white);
  rect(518, 211, 98, 1, "#575ea9");
  const saved = instrumentCount(region);
  const id = 20 + region;
  if (saved === 12) glow(567, 238, 35, yellow, 0.66);
  instrumentIcon(id, 567, 238, 43);
  label(instruments[id].name, 567, 263, 1.35, yellow);
  label(saved === 12 ? "TUNED!" : saved + " / 12 SAVED", 567, 279, 1.18, white);
}
function paused() {
  if (game.gate) {
    const g = game,
      door = g.gate,
      won = save.vaults & (1 << g.index);
    for (const [x, id, title, sub] of [
      [11, door.id, vaultNames[g.index], binding("down") + " AT " + round((100 * door.x) / g.end) + "%"],
      [505, 55, "CROWN RAILS", bellCount(save.vaults) + " / 12"],
    ]) {
      box(x, 307, 124, 38, ink, 4);
      instrumentIcon(id, x + 17, 326, 27);
      label(title, x + 75, 315, min(1.18, 91 / textWidth(title)), won ? yellow : mint);
      label(sub, x + 75, 329, 1.21, white);
    }
  }
  if (game.vault) {
    panel(10, 38, 126, 274);
    label("LAND ON", 73, 53, 1.35, mint);
    for (const [i, b] of game.switches.entries()) {
      const y = 88 + 44 * i;
      instrumentIcon(b.id, 37, y, 32);
      label(switchNames[b.id - 40], 87, y - 11, 1.16, white);
      label(b.lit ? "LIT" : b.rung ? "LAND" : "RING", 87, y + 3, 1.25, b.lit ? yellow : mint);
    }
    panel(504, 38, 126, 274);
    instrumentIcon(55, 567, 101, 75);
    for (const [i, str] of [
      "LIGHT EACH",
      "CROSSING.",
      "",
      "GET THE CROWN",
      "AT THE END.",
      "",
      "YOUR STAGE",
      "CLOCK WAITS.",
    ].entries())
      label(str, 567, 154 + 17 * i, 1.2, i < 2 ? yellow : white);
  }
  if (game.instruments.length) pauseBells(game);
  if (game.wilds.length) {
    const a = game.wilds[game.festival ? game.region : 0];
    const won = save.wild & (1 << wildScene(a.id));
    box(11, 13, 124, 35, ink, 4);
    instrumentIcon(a.id, 29, 30, 27);
    label(instruments[a.id].name, 84, 20, 1.08, won ? yellow : mint);
    const where = round((100 * a.x) / game.end) + "%";
    const status =
      a.caught === 8 ? "STAR WON" : game.chase === a ? a.caught + "/8" : a.x < game.p.x ? "< " + where : where + " >";
    label(status, 83, 33, 1.14, white);
    if (won) star(41, 39, 4, yellow);
    box(506, 13, 123, 35, ink, 4);
    label("WILD STARS", 568, 19, 1.25, mint);
    label(bellCount(save.wild) + " / 16", 568, 32, 1.5, yellow);
  }
  panel(150, 12, 340, 333);
  header("PAUSED", 25, 2.5);
  label(
    game.vault
      ? vaultNames[game.index]
      : game.festival
        ? "BELL RUN   /   " + regions[game.region].name
        : game.practice
          ? "SOUNDCHECK"
          : game.race
            ? game.race.name
            : game.rush
              ? "BOSS RUSH  " + (game.region + 1) + " / 4"
              : stageID(game.index) + "  " + stages[game.index][0],
    320,
    49,
    1.5,
    mint,
  );
  label(clock(game.elapsed), 430, 30, 1.25, white);
  button(231, 68, 178, 25, "RESUME", pause);
  lineup(320, 98);
  button(
    231,
    224,
    178,
    21,
    game.vault
      ? "RETURN TO STAGE"
      : game.festival
        ? "RESTART RUN"
        : game.practice
          ? "RESET ROOM"
          : game.race
            ? "RESTART RACE"
            : game.rush
              ? "RESTART RUSH"
              : "RESTART STAGE",
    restart,
  );
  button(231, 252, 178, 21, "HOW TO PLAY", () => subMenu("guide"));
  button(231, 280, 178, 21, "SETTINGS", () => subMenu("settings"));
  button(231, 308, 178, 21, "TITLE SCREEN", () => changeMode("title"));
}
function results() {
  const g = game;
  if (g.race) return raceResults(g);
  if (g.festival) {
    const total = bellCount(g.peal);
    panel(99, 18, 442, 318);
    header(total === 16 ? "ALL 16 BELLS!" : "BELL RUN", 38);
    label(total + " / 16      " + clock(g.elapsed), 320, 74, 2, yellow);
    for (let i = 0; i < 4; i++) {
      const y = 116 + i * 35;
      petIcon(i, 143, y, 32);
      label(regions[i].name, 168, y - 5, 1.5, regions[i].color, "left");
      quartetIcons(i, g.peal >> (i * 4), 421, y, 23, 34);
    }
    label(
      (g.best ? "NEW BEST" : "BEST") + "   " + save.bellRun.count + " / 16   " + clock(save.bellRun.time),
      320,
      251,
      1.5,
      mint,
    );
    button(127, 286, 118, 28, "TRY AGAIN", startBellRun);
    button(256, 286, 125, 28, "BELL TOWER", () => openTower());
    button(392, 286, 119, 28, "TITLE", () => changeMode("title"));
    return;
  }
  if (g.rush) {
    panel(138, 28, 364, 301);
    header(g.rush.length === 4 ? "RUSH CLEAR!" : "RUSH OVER", 50);
    label("BOSS RUSH   /   " + clock(g.elapsed), 320, 89, 2, mint);
    for (let i = 0; i < 4; i++) {
      const t = g.rush[i];
      label(regions[i].boss, 186, 129 + i * 23, 1.5, t ? white : "#9098c3", "left");
      label(
        t ? clock(t - (g.rush[i - 1] || 0)) : "--:--.--",
        454,
        129 + i * 23,
        1.5,
        t ? yellow : "#9098c3",
        "right",
      );
    }
    if (save.rushBest) label((g.best ? "NEW BEST  " : "BEST  ") + clock(save.rushBest), 320, 231, 1.5, mint);
    button(164, 273, 142, 27, "TRY AGAIN", () => startRush());
    button(325, 273, 150, 27, "TITLE SCREEN", () => changeMode("title"));
    return;
  }
  panel(126, 24, 388, 306);
  wildResult(g);
  header(g.unlockedStella ? "STELLA UNLOCKED!" : "STAGE CLEAR", 44);
  if (g.unlockedStella) {
    glow(175, 119, 30, "#e867ff");
    belleBody(8, 175, 115, 37, 45);
    if (!g.unlockedBell) label("NEW!", 472, 113, 1.5, yellow, "center", 1);
  }
  label(stageID(g.index) + "  " + stages[g.index][0], 320, 80, 1.5, mint);
  for (let i = 0; i < 3; i++) {
    const x = 225 + i * 40;
    if (!(g.bells & (1 << i))) ctx.globalAlpha = 0.25;
    else glow(x, 119, 26, "#ffbc2e", 0.65);
    bellIcon(x, 119 + sin(time * 5 + i) * 2, 1.7);
    ctx.globalAlpha = 1;
  }
  quartetIcons(g.region, g.peal, 389, 119, 24, 30);
  if (g.unlockedBell) {
    instrumentIcon(20 + g.region, 476, 118, 36);
    label(instruments[20 + g.region].name + " UNLOCKED IN BELL TOWER", 320, 138, 1.25, yellow);
  } else if (g.peal === 15) label("BELL PARADE", 389, 138, 1, mint);
  [
    ["TIME", clock(g.elapsed)],
    ["NOTES", g.notes],
    ["HITS", g.hits],
    ["SCORE", g.score],
  ].forEach(([name, value], i) => {
    label(name, 176, 155 + i * 20, 1.5, "#a7c3ff", "left");
    label(value, 340, 155 + i * 20, 1.5, white, "right");
  });
  label("RANK", 423, 154, 1.5, yellow);
  label(g.rank, 423, 174, 6, gradient(172, 45, "#fffddb", "#ffac0e"), "center", 2, 2);
  if (g.best) label("NEW BEST!", 423, 226, 1, mint);
  button(213, 246, 214, 27, g.index === 11 ? "FINALE" : "NEXT STAGE", () =>
    g.index === 11 ? changeMode("ending") : startStage(g.index + 1),
  );
  button(188, 285, 116, 25, "RETRY", () => startStage(g.index));
  button(322, 285, 129, 25, "LEVEL SELECT", levels);
}
function ending() {
  image("finale", 0, 0, W, H);
  petals(time, 39);
  fireworks(445, 68, time, 59, "#ffda84");
  for (const [x, y, k, c] of [
    [330, 63, 0, mint],
    [420, 41, 1, yellow],
    [518, 30, 2, "#ff40ce"],
    [547, 203, 3, "#fd84ff"],
  ]) {
    const age = mod(time * 0.65 + k * 0.61, 1);
    ctx.save();
    ctx.globalAlpha = (1 - age) ** 2;
    glow(x, y, 69, c, 0.65);
    for (let i = 0; i < 21; i++) {
      const angle = (i / 21) * TAU,
        d = age * (65 + noise(i) * 20);
      star(x + d * cos(angle), y + d * sin(angle) + age * age * 27, 2, c);
    }
    ctx.restore();
  }
  for (let world = 0; world < 4; world++) flyingKeys(world, 37 + 64 * world, -1, time);
  label("THE VALLEY", 134, 42, 3.5, white, "center", 2, 2);
  label("RINGS AGAIN!", 134, 75, 3.5, gradient(75, 25, "#fffcb2", "#ffa211"), "center", 2, 2);
  label("THE HUSH KING HAS FALLEN.", 134, 126, 1.5, mint, "center", 1);
  const credit = [save.belle, save.partner, save.third].map((id) => belles[id].name).join(" + ");
  label(credit, 134, 144, textWidth(credit, 1.5) > 250 ? 1.25 : 1.5, white, "center", 1);
  const cast = roster();
  const beat = (music.position() * album[13].bpm) / 60;
  cast.forEach((id, i) => {
    const x = 430 + ((i % 15) - 7) * 25;
    const y = i < 15 ? 319 : 347;
    const hop = max(0, sin((beat - i * 0.21) * PI));
    oval(x, y, 10, 3, "#09093499");
    belleBody(id, x, y - 11 - 8 * hop, 18, 23);
  });
  const count = collection();
  bellIcon(51, 188, 1.5);
  star(48, 182, 4);
  label(count + " / 36 GOLD BELLS", 148, 181, 1.5, yellow, "center", 1);
  label(
    save.vaults === 4095
      ? "ALL 12 CROWNS RESTORED!"
      : count === 36
        ? "STELLA JOINS THE CHOIR!"
        : "THANKS FOR PLAYING!",
    134,
    208,
    1.5,
    white,
    "center",
    1,
  );
  button(53, 236, 162, 27, "TITLE SCREEN", () => changeMode("title"));
  button(53, 274, 162, 27, "LEVEL SELECT", levels);
  button(53, 312, 162, 27, "BOSS RUSH", () => startRush(), 1.5, "bell");
  label("A GAME BY STEPH4N", 134, 346, 1.25, mint, "center", 1.5);
}
function touchOverlay() {
  for (const [a, x, y, r] of touchButtons) {
    const down = held(a);
    ctx.save();
    oval(x, y, r, r, down ? "#eb922f87" : "#0d0c3348");
    rim(x, y, r - 1, "#07032977", 3);
    rim(x, y, r - 1, down ? yellow : "#ffffffab", 1.3);
    ctx.globalAlpha = down ? 1 : 0.8;
    if (a === "ring") bellIcon(x, y, 1.45);
    else if (a === "left" || a === "right" || a === "down") {
      ctx.translate(x, y);
      if (a === "down") ctx.rotate(PI / 2);
      ctx.scale(2, 2);
      icon(a === "down" ? "right" : a, 0, 0, white);
    } else label(binding(a), x, y - 7, 2, white, "center", 1);
    ctx.restore();
  }
}
function render() {
  buttons = [];
  ctx.save();
  if (mode === "title") title();
  else if (mode === "ending") ending();
  else if (mode === "tower") drawTower();
  else if (mode === "lookout") drawLookout();
  else if (mode === "load") {
    rect(0, 0, W, H, ink);
    bellIcon(320, 157, 2);
    label("TUNING UP...", 320, 193, 1.5, yellow);
  } else {
    if (
      mode === "play" ||
      mode === "pause" ||
      mode === "results" ||
      (["guide", "settings", "controls"].includes(mode) && returnTo === "pause")
    )
      drawWorld();
    else titleArt();
    if (mode === "play") {
      drawHUD();
      selected = -1;
      tool(605, 10, "pause", pause);
      if (touchMode) touchOverlay();
    } else {
      rect(0, 0, W, H, "#080828af");
      ({
        guide,
        settings,
        controls: keyboardMenu,
        jukebox,
        races: raceSelect,
        pause: paused,
        results,
        levels: levelSelect,
      })[mode]();
    }
  }
  ctx.restore();
}
let last = 0,
  accumulator = 0;
const tick = 1 / 120;
function advance(dt) {
  if (mode === "tower") updateTower();
  if (mode === "lookout") updateLookout();
  if (mode === "play") {
    accumulator += dt;
    while (accumulator >= tick && mode === "play") {
      const frozen = game.freeze > 0;
      update(tick);
      accumulator -= tick;
      if (!frozen) edges.clear();
    }
  } else accumulator = 0;
}
function loop(now) {
  const dt = last ? clamp((now - last) / 1000, 0, 0.08) : 0;
  last = now;
  time += dt;
  readGamepad();
  advance(dt);
  render();
  requestAnimationFrame(loop);
}
render();
Promise.all(loading)
  .then(() => {
    changeMode("title");
    const selectedBelle = Number(screenCanvas.dataset?.belle);
    if (unlocked(selectedBelle))
      pickBelle(selectedBelle, Number(screenCanvas.dataset?.partner), Number(screenCanvas.dataset?.third));
    const stage = Number(screenCanvas.dataset?.stage) - 1;
    if (stages[stage] && stage <= save.unlocked) startStage(stage);
    if (screenCanvas.dataset?.practice) soundcheck();
    if (screenCanvas.dataset?.run) startBellRun();
    if (screenCanvas.dataset?.tower) openTower(Number(screenCanvas.dataset.tower) - 1);
    if (screenCanvas.dataset?.lookout) openLookout(Number(screenCanvas.dataset.lookout) - 1);
    requestAnimationFrame(loop);
  })
  .catch((name) => {
    rect(0, 0, W, H, ink);
    label("COULD NOT LOAD " + name, 320, 170, 1.5, yellow);
    label("KEEP THE ASSETS FOLDER BESIDE INDEX.HTML", 320, 195, 1.5, white);
  });
