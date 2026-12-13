"use strict";
(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const double = (n) => String(n).padStart(2, "0");
  const icon = (id, cls = "") => '<svg class="icon ' + cls + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  const template = $("#arcade");
  const inGame = () =>
    location.hash === "#run" ||
    /^#stage-(?:[1-9]|1[0-2])$/.test(location.hash) ||
    /^#tower(?:-(?:[1-9]|[1-3][0-9]|4[0-2]))?$/.test(location.hash) ||
    /^#lookout(?:-(?:[1-9]|1[0-6]))?$/.test(location.hash) ||
    /^#(?:play|soundcheck)(?:-[12]?\d){0,3}$/.test(location.hash);
  let preview, bank;

  // Enter the game in this document so even file-based saves keep their original address.
  function launch() {
    preview?.close();
    preview = null;
    const music = $("audio");
    if (music) {
      music.ontimeupdate = music.onloadedmetadata = music.onended = music.onplay = music.onpause = null;
      music.pause();
    }
    $("video")?.pause();
    document.title = "Belle Bellwether";
    const node = template.content;
    const scripts = [...node.querySelectorAll("script")];
    for (const s of scripts) s.remove();
    const canvas = node.querySelector("canvas");
    const [route, lead, partner, third] = location.hash.split("-");
    if (route === "#soundcheck") canvas.dataset.practice = "1";
    if (route === "#run") canvas.dataset.run = "1";
    if (route === "#stage") canvas.dataset.stage = lead;
    else if (route === "#tower") canvas.dataset.tower = lead || "1";
    else if (route === "#lookout") canvas.dataset.lookout = lead || "1";
    else if (lead) {
      canvas.dataset.belle = lead;
      if (partner) canvas.dataset.partner = partner;
      if (third) canvas.dataset.third = third;
      // Treat the portrait as the initial choice only. Reloads should respect later switches.
      history.replaceState(null, "", route);
    }
    document.body.replaceChildren(node);
    document.body.className = "playing";
    window.scrollTo(0, 0);
    const exit = document.createElement("a");
    exit.id = "back-site";
    exit.href =
      route === "#lookout"
        ? "#worlds"
        : route === "#tower" || route === "#run" || route === "#stage"
          ? "#bells"
          : route === "#soundcheck"
            ? "#belles"
            : "#top";
    exit.innerText = "‹  Back to site";
    exit.addEventListener("click", (e) => {
      e.preventDefault();
      location.replace(exit.hash);
    });
    document.body.append(exit);
    // Keep the active run paused while the player checks this stage's hints.
    const guide = document.createElement("a");
    guide.id = "stage-help";
    guide.href = "manual.html";
    guide.target = "_blank";
    guide.rel = "noopener";
    guide.innerText = "Stage guide ↗";
    guide.setAttribute("aria-label", "Open this stage’s guide in a new tab");
    guide.onclick = () => {
      const topic = game.vault
        ? "key-" + (game.index + 1)
        : game.festival
          ? "bell-run"
          : game.practice
            ? "soundcheck"
            : game.race
              ? "race-" + (game.region + 1)
              : game.boss
                ? "boss-" + (game.region + 1)
                : "stage-" + (game.index + 1);
      guide.href = "manual.html#" + topic;
      canvas.focus({ preventScroll: true });
    };
    document.body.append(guide);
    canvas.focus({ preventScroll: true });
    for (const s of scripts) {
      if (document.querySelector("script[src='" + s.getAttribute("src") + "']")) continue;
      const el = document.createElement("script");
      el.src = s.getAttribute("src");
      el.async = false;
      el.onerror = () => {
        document.body.dataset.mode = "error";
        exit.innerText = "Game files unavailable. Back to site";
        exit.style.display = "block";
      };
      document.head.append(el);
    }
  }
  if (template) {
    addEventListener("hashchange", () => {
      if (document.body.classList.contains("playing")) location.reload();
      else if (inGame()) launch();
    });
    if (inGame()) return launch();
  }
  // Browsers may open a local HTML file or PDF in place despite the download attribute.
  if (location.protocol === "file:") {
    for (const a of $$('a[download]:not([href$=".zip"])')) {
      if (a.protocol !== "file:") continue;
      a.removeAttribute("download");
      a.target = "_blank";
      a.rel = "noopener";
      a.title = "Open the local file in a new tab";
      const arrow = a.querySelector('use[href="#i-download"]');
      if (arrow) {
        arrow.setAttribute("href", "#i-arrow");
        arrow.style.transformOrigin = "center";
        arrow.style.rotate = "-45deg";
      }
    }
  }
  const nav = $(".site-nav"),
    toggle = $(".mobile-toggle");
  function menu(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  toggle.onclick = () => menu(!nav.classList.contains("open"));
  document.addEventListener("click", (e) => {
    if (!toggle.contains(e.target)) menu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      menu(false);
      toggle.focus();
    }
  });
  const dialog = $("#viewer");
  const screen = $(".screen");
  function view(title, media) {
    preview?.suspend();
    $("#player")?.pause();
    $("#viewer-title").textContent = title;
    screen.replaceChildren(media);
    dialog.showModal();
    if (media.tagName === "VIDEO") {
      media.focus({ preventScroll: true });
      media.play().catch(() => {});
    }
  }
  function inspect(src, title) {
    const picture = new Image();
    picture.src = src;
    picture.alt = title;
    view(title, picture);
  }
  $$("[data-video]").forEach(
    (b) =>
      (b.onclick = () => {
        const video = document.createElement("video");
        video.controls = true;
        video.playsInline = true;
        video.src = "site/" + b.dataset.video + ".mp4";
        if (b.dataset.video === "trailer") {
          video.poster = "site/trailer.webp";
          const captions = document.createElement("track");
          captions.kind = "captions";
          captions.srclang = "en";
          captions.label = "English";
          // Keep native captions available when index.html is opened directly from disk.
          captions.src = "data:text/vtt;charset=utf-8," + encodeURIComponent($("#trailer-captions").textContent.trim() + "\n");
          video.append(captions);
        }
        view(
          b.dataset.video === "vaults"
            ? "The Apple bell • Inside Cider Cellar"
            : b.dataset.video === "homecoming"
              ? "Homecoming • A Wild Bell chase and four quartets"
              : b.dataset.video === "grand-tour"
                ? "Grand Tour • 16 Wild Bells"
                : b.dataset.video === "keys"
                  ? "Morning Glory • Keyboard walkthrough"
                  : b.dataset.video === "bell-run"
                    ? "Bell Run • 16 bells, no damage"
                    : "One Little Bell",
          video,
        );
      }),
  );
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  dialog.onclose = () => {
    screen.querySelector("video")?.pause();
    screen.replaceChildren();
    preview?.close();
    preview = null;
  };
  // Load the game's sample bank only on the first request to play an instrument.
  function loadBells() {
    return (bank ||= new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "assets/sounds.js";
      s.async = false;
      s.onload = resolve;
      s.onerror = () => {
        s.remove();
        bank = null;
        reject();
      };
      document.head.append(s);
    }));
  }
  async function previewBell(bell, button, status) {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      button.firstElementChild.animate(
        [
          { transform: "rotate(0)" },
          { transform: "rotate(-13deg) scale(1.1)" },
          { transform: "rotate(9deg)" },
          { transform: "rotate(-4deg)" },
          { transform: "rotate(0)" },
        ],
        { duration: 510 },
      );
    try {
      preview ||= new (window.AudioContext || window.webkitAudioContext)();
      const ac = preview;
      await Promise.all([ac.resume(), loadBells()]);
      if (preview !== ac || document.hidden || dialog.open || !button.isConnected) return;
      const src = ac.createBufferSource(),
        gain = ac.createGain();
      src.buffer = bellSample(ac, bell.sound);
      gain.gain.value = bell.gain * 0.74;
      src.connect(gain).connect(ac.destination);
      src.start();
    } catch {
      status.textContent = "Sound preview unavailable.";
    }
  }

  if (!template) {
    function showBellInfo(b) {
      const entry = b.closest(".quartet-entry"),
        id = Number(b.dataset.bell);
      const name = instruments[id].name,
        status = entry.querySelector("output");
      status.textContent = b.dataset.sight ? name + " · " + b.dataset.sight : name;
      if (id >= 44) {
        for (const button of entry.querySelectorAll("[data-bell]"))
          button.setAttribute("aria-pressed", String(button === b));
        const i = vaultStage(id),
          img = entry.querySelector(".spread img");
        img.src = "site/stills/vault-" + (i + 1) + ".webp";
        img.alt = vaultNames[i];
      }
      return status;
    }
    for (const b of $$("[data-bell]")) {
      b.onclick = () => previewBell(instruments[b.dataset.bell], b, showBellInfo(b));
    }
    $$("[data-photo]").forEach(
      (b) =>
        (b.onclick = () => {
          const pic = b.querySelector("img");
          inspect(pic.src, pic.alt);
        }),
    );
    function openStage() {
      const section = document.getElementById(location.hash.slice(1));
      if (section?.tagName === "DETAILS") section.open = true;
      if (section?.dataset.bell) showBellInfo(section);
    }
    openStage();
    addEventListener("hashchange", openStage);
  }
  const anchors = template ? $$(".site-nav a[href^='#']:not(.brand)") : $$(".contents a");
  function currentSection() {
    if (!nav.isConnected) return;
    let current = anchors[0];
    for (const a of anchors) if ($(a.hash).getBoundingClientRect().top < innerHeight * 0.35) current = a;
    for (const a of anchors) {
      if (a === current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  }
  currentSection();
  addEventListener("scroll", currentSection, { passive: true });
  if (!template) return;

  // Three rows, with the same number keys as the game.
  const cast = [
    [
      "Belle",
      "Rapid fire",
      "#ffdf43",
      "Belle heard the valley go quiet halfway through her favorite song. Hold fire and she’ll keep a bead on the nearest foe, even when you turn to run the other way.",
    ],
    [
      "Bluebell",
      "Chain spark",
      "#66dfff",
      "Bluebell loves a crowded bridge. Her spark jumps from the first target to a second one nearby. Lead a pack into a tight group and let the lightning do the work.",
    ],
    [
      "Rosie",
      "Petal spread",
      "#ff92cb",
      "Rosie sends three petals out in a fan. Catch an entire swarm from a distance, or get close enough to land all three on one stubborn foe.",
    ],
    [
      "Jingle",
      "Bass pierce",
      "#58ef9c",
      "Jingle likes the low notes. Each heavy shot punches through a line of enemies. Stay on the ground and wait for the marchers to line up.",
    ],
    [
      "Ember",
      "Fire splash",
      "#ff8a55",
      "One hit from Ember sets off a burst of sparks. Aim for the middle of a crowd and the blast will catch the neighbors too.",
    ],
    [
      "Pearl",
      "Freeze & shatter",
      "#a7faff",
      "Pearl can stop a charging enemy in its tracks. Fire a second shot to shatter it, or run straight through the ice and keep your speed.",
    ],
    [
      "Riff",
      "Vinyl return",
      "#c99fff",
      "Riff throws a record that hits on the way out and back. Move after the throw to change its return path and catch an incoming orb.",
    ],
    [
      "Zest",
      "Speed slice",
      "#c5f04c",
      "Zest gets stronger as she gets faster. At a full sprint, her citrus slices fire faster and cut straight through the pack.",
    ],
    [
      "Stella",
      "Twin comets",
      "#fcabff",
      "Stella’s two comets can follow separate enemies. Collect all 36 gold bells across the twelve stages to bring this star into the choir.",
    ],
    [
      "Tempo",
      "Dash double",
      "#4fffdf",
      "Tempo leaves a double behind every time she dashes. It keeps firing while she races ahead. Beat all four rivals to unlock her.",
    ],
    [
      "Pip",
      "Bubble guard",
      "#ffa4ec",
      "Pip sees a red orb coming and blows a bubble right at it. The bubble swallows the orb, grows a gold star and hits twice as hard. Keep firing as you back away.",
    ],
    [
      "Honey",
      "Bee chase",
      "#ffcf46",
      "Honey never flies solo. Her bees come in from two angles and chase a moving target. If the first bee finishes the job, the other flies off to find a new one.",
    ],
    [
      "Vesper",
      "Moonfall",
      "#c7a8ff",
      "Vesper gets two moons every night. Land a crescent and a second one falls from above. Aim high in a crowd to catch enemies on the way down.",
    ],
    [
      "Fern",
      "Sunflower",
      "#83f483",
      "Fern’s acorns plant little sunflowers where they land a hit. Each flower can fire two seeds of its own. Leave a few behind you as you race down a rail.",
    ],
    [
      "Marina",
      "Third wave",
      "#62f9ff",
      "Marina counts in threes. After two quick drops, a curl of blue water rolls through the crowd and sweeps away incoming orbs. Save that third shot for a busy bridge.",
    ],
    [
      "Tinker",
      "Windup gears",
      "#ffb976",
      "Tinker built her own clockwork chimes. Hold fire to wind them up. By the sixth gear, the teeth glow turquoise and cut straight through a line of foes.",
    ],
    [
      "Pepper",
      "Hot trio",
      "#ff8b6b",
      "Pepper likes a loud finish. Tap once for a burst of three little chilies. The last one hits twice as hard. Hold the button to keep the rhythm going.",
    ],
    [
      "Sable",
      "Cat pounce",
      "#ff96af",
      "Sable can hear a mouse sneeze three towers away. Her claws hit harder up close, and each dash flings three more in the direction she pounces.",
    ],
    [
      "Prism",
      "Refraction",
      "#ffb2fc",
      "Prism turns one crystal into a rainbow. It splits on impact and sends three shards toward the next foe. Pick a target near the middle of the pack.",
    ],
    [
      "Pogo",
      "Super bounce",
      "#ffbe4f",
      "Pogo brought a whole bag of striped balls. They skip off platforms and bounce toward nearby foes. Every jump drops another ball, even while your hands are off the fire button.",
    ],
    [
      "Clara",
      "Halo guard",
      "#fff4ae",
      "Clara hides behind a spinning halo. Send one into a volley of red orbs. Each orb it catches makes the halo bigger and adds another point of damage, up to six.",
    ],
    [
      "Roxy",
      "Power chord",
      "#ff729e",
      "Roxy plays a very loud fourth beat. Hold fire to build a power chord wide enough to punch through a crowd. Leave a little room for the opening three notes.",
    ],
    [
      "Mochi",
      "Sticky mochi",
      "#72ffd5",
      "Mochi sticks a sweet pink rice cake to the first foe it hits. The filling bursts a moment later. Tag a fast flyer just before it crosses the rest of its flock.",
    ],
    [
      "Bongo",
      "Drum stomp",
      "#ffad45",
      "Bongo turns the ground into a drum. Land hard and a beat travels out on either side. A Bell Drop sends two even bigger beats down the road.",
    ],
    [
      "Coda",
      "Crescendo",
      "#94b2ff",
      "Coda conducts with both hands. Keep firing for five beats and her fifth note opens into a whole chord that bends back toward her target.",
    ],
    [
      "Maple",
      "Leaf dance",
      "#ff9866",
      "Maple sends two autumn leaves weaving through a line of foes. They keep going after the first hit. Run alongside and let the leaves clear a path ahead.",
    ],
    [
      "Nimbus",
      "Thunder jump",
      "#85e5ff",
      "Nimbus packed a storm cloud for the trip. A second jump calls a lightning bolt down on a nearby foe. Try it while crossing a bridge with both hands busy.",
    ],
    [
      "Dottie",
      "More cowbell",
      "#afff56",
      "Dottie can never have enough cowbell. Each spinning brass bell hits for three and adds four points to your Ring meter. A crowd means an early encore.",
    ],
    [
      "Nova",
      "Gravity well",
      "#cf9bff",
      "Nova’s first hit leaves a tiny gravity well. It pulls red orbs out of the air, feeds your Ring and collapses with a flash. Aim into a cluster while the orbs are still close.",
    ],
    [
      "Mira",
      "Mirror ball",
      "#ffaeff",
      "Mira angles her mirrors just right. A shining ball skips from one foe to two more without hitting the same one twice. Try it on a whole row of bats.",
    ],
  ];
  let save = {};
  try {
    save = JSON.parse(localStorage.getItem("belle-bellwether.v1")) || {};
  } catch {}
  const gold = (Array.isArray(save.records) ? save.records : []).reduce(
    (n, r) => n + [1, 2, 4].filter((bit) => r?.bells & bit).length,
    0,
  );
  const wins = rivalRuns.filter((r, i) => save.races?.[i] && save.races[i] < r.time).length;
  const available = (i) => (i === 9 ? wins === 4 : i === 8 ? gold === 36 : true);
  // Left and right also work with the world and stage selectors.
  function chooseWithArrows(group) {
    group.addEventListener("keydown", (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      let step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (group === roster && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        const columns = getComputedStyle(group).gridTemplateColumns.split(" ").length;
        step = e.key === "ArrowUp" ? -columns : columns;
      }
      const options = [...group.querySelectorAll("button")],
        n = options.length,
        current = options.indexOf(e.target);
      let i;
      if (step) i = (current + step + n) % n;
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = n - 1;
      else if (group === roster && !e.repeat && ["KeyR", "KeyT"].includes(e.code))
        i = trio[e.code === "KeyR" ? 1 : 2];
      else if (group === roster && /^Digit[0-9]$/.test(e.code))
        i = Math.floor(current / 10) * 10 + (Number(e.code.at(-1)) || 10) - 1;
      else return;
      e.preventDefault();
      options[i].click();
      options[i].focus({ preventScroll: group !== roster });
    });
  }
  const roster = $(".portraits");
  const picked =
    typeof save.belle === "number" ? (save.belle === 4 ? 8 : save.belle) : cast.findIndex((c) => c[0] === save.belle);
  const rowOf = (i) => Math.floor(i / 10);
  let trio = [];
  for (const id of [picked, ...[save.partner, save.third].map((n) => cast.findIndex((c) => c[0] === n)), 0, 10, 20]) {
    if (cast[id] && available(id) && !trio.some((n) => rowOf(n) === rowOf(id))) trio.push(id);
  }
  cast.forEach(([name, _, accent], i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.style.setProperty("--tint", accent);
    const sheet =
      i >= 28
        ? "disco"
        : i >= 24
          ? "maestro"
          : i >= 20
            ? "halo"
            : i >= 18
              ? "spring"
              : i >= 14
                ? "tide"
                : i >= 10
                  ? "bloom"
                  : i === 0 || i >= 8
                    ? name.toLowerCase()
                    : i < 4
                      ? "choir"
                      : "quartet";
    const cell = i >= 28 ? i - 10 : i >= 20 ? 4 + (i % 4) : i >= 10 && i < 18 ? 4 + ((i - 10) % 4) : i;
    const lock = available(i) ? "" : icon("lock");
    button.innerHTML = `<span class="portrait" aria-hidden="true"><span class="sprite s${cell}"><img alt="" src="assets/${sheet}.webp"></span>${lock}</span><span class="name">${name}</span>`;
    button.onclick = () => showBell(i);
    roster.appendChild(button);
  });
  chooseWithArrows(roster);
  function showBell(i) {
    const [name, skill, accent, copy] = cast[i];
    const row = rowOf(i);
    const [partner, third] = trio.filter((n) => rowOf(n) !== row);
    if (available(i)) trio = [i, partner, third];
    const box = $(".profile"),
      pic = $(".figure");
    box.style.setProperty("--tint", accent);
    pic.className = "figure f" + (i % 10);
    pic.firstElementChild.src = "site/cast-" + "abcdefghi"[row * 3 + Math.floor((i % 10) / 4)] + ".webp";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      pic.animate(
        [
          { opacity: 0, transform: "translateX(-15px) rotate(-4deg)" },
          { opacity: 1, transform: "translateX(0)" },
        ],
        { duration: 240, easing: "ease-out" },
      );
    [...roster.children].forEach((b, n) => {
      b.tabIndex = n === i ? 0 : -1;
      b.setAttribute("aria-pressed", String(n === i));
      b.classList.toggle("partner", n === partner);
      b.classList.toggle("third", n === third);
      const note = !available(n) ? ", unlockable" : n === partner ? ", partner" : n === third ? ", third" : "";

      b.setAttribute("aria-label", cast[n][0] + ", row " + (rowOf(n) + 1) + ", key " + ((n + 1) % 10) + note);
    });
    $("#slot").textContent = "Row " + (row + 1) + " · Key " + ((i + 1) % 10);
    $("#skill").textContent = skill;
    $("#bell-name").textContent = name;
    $("#bell-copy").textContent = copy;
    $("#tech").href = "manual.html#belle-" + name.toLowerCase();
    $("#duet").innerHTML = "<kbd>R</kbd>" + cast[partner][0];
    $("#third").innerHTML = "<kbd>T</kbd>" + cast[third][0];
    $("#third").onclick = () => showBell(third);
    $("#duet").onclick = () => showBell(partner);
    const play = $("#play-as");
    const practice = $("#try-duet");
    practice.hidden = !available(i);
    if (available(i)) {
      practice.href = "#soundcheck-" + trio.join("-");
      practice.title = "Try " + name + ", " + cast[partner][0] + " and " + cast[third][0] + " in Soundcheck";
      practice.setAttribute("aria-label", practice.title);
      play.href = "#play-" + trio.join("-");
      play.innerHTML = icon("game") + "Play as " + name;
    } else {
      play.href = "manual.html#unlock";
      play.innerHTML = icon("lock") + (i === 8 ? gold + " / 36 bells" : wins + " / 4 rivals");
    }
  }
  showBell(trio[0]);

  const worlds = [
    ["Chime Valley", "Baron Tick", "Citrus Coast", ["Morning Glory", "Windmill Run", "Alarm Above"]],
    ["Moonlit Grove", "Madame Luna", "Neon Narrows", ["Firefly Hollow", "Vanishing Trail", "Silk and Shadow"]],
    ["Brassworks", "Major Brass", "Boiler Bend", ["Copper Express", "Overtime", "Furnace Beat"]],
    ["Starfall Spire", "The Hush King", "Aurora Pass", ["Cloud Cathedral", "The Last Ascent", "Midnight Toll"]],
  ];
  const map = $(".map-tabs"),
    stages = $("#stages"),
    monitor = $(".monitor img");
  function record(world, choice) {
    const best = (t) => {
      const n = Math.round(t * 100);
      return double(Math.floor(n / 6000)) + ":" + double(Math.floor(n / 100) % 60) + "." + double(n % 100);
    };
    if (choice === 4) {
      const t = save.races?.[world];
      return t
        ? "Best " +
            best(t) +
            (t < rivalRuns[world].time ? "   ·   Rival beaten" : "   ·   Target " + best(rivalRuns[world].time))
        : "";
    }
    const row = save.records?.[world * 3 + Math.min(choice, 2)];
    if (!row?.time) return "";
    if (choice === 3) return "Guardian defeated";
    const count = [1, 2, 4].filter((bit) => row.bells & bit).length;
    return (
      "Rank " +
      row.rank +
      "   ·   " +
      count +
      " / 3 gold   ·   " +
      [1, 2, 4, 8].filter((bit) => row.peal & bit).length +
      " / 4 instruments   ·   Best " +
      best(row.time)
    );
  }
  function showWorld(i) {
    const [title, guardian, race, list] = worlds[i];
    [...map.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    $("#where").textContent = title;
    stages.replaceChildren();
    [...list, guardian, race].forEach((name, k) => {
      const button = document.createElement("button");
      const type = k === 4 ? "Race" : k === 3 ? "Boss" : i + 1 + "-" + (k + 1);
      button.type = "button";
      button.innerHTML = "<span>" + type + "</span>" + name + icon("back", "flip");
      button.onclick = () => {
        [...stages.children].forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        const shot = k === 4 ? "race-" + (i + 1) : k === 3 ? "boss-" + (i + 1) : "stage-" + (i * 3 + 1 + k);
        monitor.src = "site/stills/" + shot + ".webp";
        monitor.alt = name + " in " + title;
        $("#hint").href = "manual.html#" + shot;
        const scene = k === 4 ? 12 + i : i * 3 + Math.min(k, 2);
        const nameTag = instruments[wildId(scene)].name;
        $("#scene-link").href = "#lookout-" + (scene + 1);
        $("#scene-link span").textContent = "Lookout · " + nameTag;
        $("#stats").textContent = [
          record(i, k),
          save.wild & (1 << scene) ? "Wild Star earned" : "",
          k < 3 && save.vaults & (1 << scene) ? "Crown Rail open" : "",
        ]
          .filter(Boolean)
          .join("   ·   ");
        const door = $("#door-link");
        door.hidden = k >= 3;
        if (k < 3) {
          door.textContent = instruments[vaultId(scene)].name + " · " + vaultNames[scene] + " →";
          door.href = "manual.html#key-" + (scene + 1);
        }
        $("#hint span").textContent = k === 4 ? "Race times" : k === 3 ? "Guardian tactics" : "Find the gold bells";
      };
      stages.append(button);
    });
    stages.firstElementChild.click();
  }
  [...map.children].forEach((b, k) => (b.onclick = () => showWorld(k)));
  chooseWithArrows(map);
  chooseWithArrows(stages);
  showWorld(0);
  $(".monitor").onclick = () => inspect(monitor.src, monitor.alt);
  // The gallery and the game read the same notes, so opening a level after
  // trying a bell reuses the sound bank even in a local copy of the site.
  const shelf = $(".bell-shelf"),
    tip = $(".bell-tip");
  // The phone cover has a different crop. Keep the streams attached to
  // their cliffs and the wheel centred on its axle at either aspect ratio.
  function valley() {
    const canvas = $(".valley"),
      c = canvas.getContext("2d");
    const pocket = matchMedia("(max-width: 680px)");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const { cos, sin, PI } = Math;
    let inView = false,
      frame,
      last = -100,
      struck = -10;
    function sync() {
      cancelAnimationFrame(frame);
      canvas.width = pocket.matches ? 840 : 1280;
      canvas.height = pocket.matches ? 1260 : 544;
      if (inView && !document.hidden && !still.matches) frame = requestAnimationFrame(paint);
    }
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }).observe(canvas);
    for (const query of [pocket, still]) query.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    $(".daybreak").onclick = (e) => {
      struck = performance.now() / 1000;
      previewBell(instruments[20], e.currentTarget, tip);
    };
    function paint(now) {
      frame = requestAnimationFrame(paint);
      if (now - last < 32) return;
      last = now;
      const t = now / 1000,
        age = t - struck;
      c.resetTransform();
      c.clearRect(0, 0, canvas.width, canvas.height);
      const phone = pocket.matches;
      if (phone) c.scale(2, 2);
      if (age < 4) {
        const bx = phone ? 390 : 1227,
          by = phone ? 431 : 193;
        for (let j = 0; j < 3; j++) {
          const f = age - j * 0.24;
          if (f < 0 || f > 1) continue;
          c.globalAlpha = (1 - f) ** 1.5;
          c.strokeStyle = j % 2 ? "#fff" : "#ffdf47";
          c.lineWidth = phone ? 2 : 3;
          c.beginPath();
          c.arc(bx, by, (phone ? 9 : 19) * (1 + 6 * f), 0, 2 * PI);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      if (phone) c.transform(0.516, 0, 0, 0.54, -129, 307);
      if (age < 4) {
        c.globalAlpha = 0.77 * Math.min(1, age * 3, 4 - age);
        ["#ff577a", "#ffa544", "#fff269", "#92ff9a", "#8ffaff", "#b494ff"].forEach((color, i) => {
          c.strokeStyle = color;
          c.lineWidth = 4;
          c.beginPath();
          c.arc(phone ? 392 : 607, 425, 99 - i * 4, -2.82, -2.82 + 2.37 * Math.min(1, age * 1.7));
          c.stroke();
        });
        c.globalAlpha = 1;
      }
      for (const [x, y, h, w] of [
        [455, 456, 43, 13],
        [550, 485, 23, 23],
        [819, 458, 37, 13],
        [860, 458, 23, 16],
      ]) {
        for (let i = 0; i < w; i += 2) {
          const s = (t * 1.54 + i * 0.37) % 1;
          c.fillStyle = i % 4 ? "#4fd6ffb8" : "#ffffffd9";
          c.fillRect(Math.round(x + i - 14 * Math.sin(s * 1.57)), Math.round(y + (h - 8) * s * s), 2, 3 + 6 * s);
          c.fillStyle = "#ffffffc7";
          c.fillRect(x + i - 18 + 4 * sin(t * 5 + i), y + h - 4 * Math.sin(PI * s), 3, 2);
        }
      }
      for (let i = 0; i < 46; i++) {
        const f = (i * 0.32 + t * 0.53) % 1;
        c.fillStyle = i % 3 ? "#fffabc" : "#c1faff";
        c.fillRect(320 + i * 6.1 + f * 24, 493 + i * 0.71 + 5 * sin(i * 45), 8 * sin(f * PI), 1.6);
      }
      // Waterwheel. Only the part above the rooftops is visible.
      c.save();
      c.beginPath();
      c.rect(660, 409, 47, 36);
      c.clip();
      c.translate(684, 435);
      c.rotate(0.89 * t);
      c.fillStyle = "#145180";
      c.beginPath();
      c.arc(0, 0, 18.8, 0, PI * 2);
      c.fill();
      for (let i = 0; i < 10; i++) {
        c.rotate(PI / 5);
        c.fillStyle = "#9b482d";
        c.fillRect(-2, -20, 4, 20);
        c.fillStyle = "#ffba57";
        c.fillRect(-2, -18, 3, 18);
        c.fillStyle = "#fff7b0";
        c.fillRect(-2, -20, 4, 2);
      }
      c.fillStyle = "#442d51";
      c.fillRect(-4, -4, 8, 8);
      c.fillStyle = "#ffc141";
      c.fillRect(-2, -2, 4, 4);
      c.restore();
      // A peal scatters the birds above the rooftops.
      const rise = age < 4 ? Math.sin((age * PI) / 4) : 0;
      for (let i = 0; i < 6; i++) {
        const x = ((t * 42 + 175 + i * 15) % 850) - 90,
          y = (phone ? 410 : 383) + 13 * sin(x * 0.018 + i * 0.31) - rise * (phone ? 16 : 37 + 6 * i);
        c.globalAlpha = 0.9 * Math.max(0, Math.min(1, (660 - x) / 59));
        c.strokeStyle = i % 3 ? "#fff" : "#385092";
        c.lineWidth = 2;
        c.beginPath();
        for (const d of [-1, 1]) {
          c.moveTo(x, y);
          c.lineTo(x + d * 3, y - 2);
          c.lineTo(x + d * 7, y - 2 - 4 * sin(12 * t + i));
        }
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
  valley();
  let shelfPage = 10;
  const sky = $(".sky");
  let skyView;
  const wildCalls = [
    "A rainbow draws a swarm of bees over the viaduct.",
    "A flock of sheep comes bounding past the mills.",
    "Five more bells swing in above the rooftops.",
    "Watch the lilies and lanterns float up through the trees.",
    "The frogs sing from their lily pads.",
    "Follow the moths as they dance in a figure eight.",
    "A second cable line carries a rush of passengers.",
    "Lightning forks over the electric railway.",
    "Fountains of gold erupt between the bells.",
    "A shower of comets races across the sky.",
    "The golden fleet sails through the clouds.",
    "Rose petals spill out of the great window.",
    "Dolphins leap between the boats.",
    "Fireworks bloom across the harbor.",
    "The signal turns green for the express.",
    "Crystal snowflakes drift over the pass.",
  ];
  function showSky(scene, ring = false, wild = false) {
    skyView = { scene, ring, wild, vaults: save.vaults };
    sky.contentWindow?.postMessage(skyView, "*");
    const play = $("#bell-play"),
      link = $("#bell-view");
    const stage = scene >= 16 && shelfPage >= 11 ? scene - 16 : 0;
    const dest = stage <= (save.unlocked || 0) ? stage : save.unlocked || 0;
    const route = 1 + Math.floor(dest / 3) + "-" + ((dest % 3) + 1);
    play.href = scene >= 16 ? "#stage-" + (dest + 1) : "#run";
    play.querySelector("span").textContent = scene >= 16 ? "Play stage " + route : "Play Bell Run";
    if (scene >= 16) {
      link.href = shelfPage >= 11 ? "manual.html#key-" + (stage + 1) : "manual.html#vaults";
      link.querySelector("span").textContent = shelfPage >= 11 ? vaultNames[stage] + " guide" : "Find the keys";
      return;
    }
    $("#bell-view").href = "#lookout-" + (scene + 1);
    $("#bell-view span").textContent = "Lookout · " + instruments[wildId(scene)].name;
  }
  sky.addEventListener("load", () => sky.contentWindow?.postMessage(skyView, "*"));
  function playBell(id, button) {
    const i = id % 4,
      world = Math.floor(id / 4),
      bell = instruments[id];
    const action = [
      "Land on top and hold jump to spring higher.",
      "Blast nearby foes and turn red orbs into notes.",
      "Refill your dash and air jump. Touch the bell for a burst of speed.",
      "Call " + petNames[world] + " to join you for the rest of the stage.",
    ];
    const found = world === 5 ? tuned(i) : 0;
    if (id >= 40) {
      const stage = id >= 44 ? vaultStage(id) : 0;
      showSky(16 + (id >= 44 ? stage : [1, 3, 10, 4][i]), true);
      tip.textContent =
        id >= 44
          ? "In " +
            worlds[i][3][world - 11] +
            ", ring the " +
            bell.name +
            " at the first checkpoint. Press Down to enter " +
            vaultNames[stage] +
            "."
          : [
              "Jump onto the rising platform to reach a higher route.",
              "Three flower steps grow in time with the bell. Hop up the petals.",
              "A paddle boat ferries you across a gap. In a vault, it waits for you to board.",
              "Freeze spikes, saws, jets and lasers. Cross the ice while the traps stay still.",
            ][i];
      previewBell(bell, button, tip);
      return;
    }
    const scene = id >= 24 ? wildScene(id) : world < 4 ? world * 3 : i * 3 + (world === 5 ? 2 : 0);
    showSky(scene, true, id >= 24);
    tip.textContent =
      world >= 6
        ? wildCalls[scene]
        : world === 4
          ? "Cross a checkpoint in " + worlds[i][0] + " to ring the " + bell.name + "."
          : world < 4
            ? action[i]
            : found === 12
              ? bell.name + " is tuned! Play it in the Bell Tower."
              : worlds[i][0] +
                "   ·   " +
                found +
                " / 12 instruments found. Collect all 12 to play " +
                bell.name +
                ".";

    previewBell(bell, button, tip);
  }
  function tuned(world) {
    let count = 0;
    for (let i = 0; i < 3; i++) {
      const bits = save.records?.[3 * world + i]?.peal || 0;
      count += [1, 2, 4, 8].filter((bit) => bits & bit).length;
    }
    return count;
  }
  function fillShelf(n) {
    shelfPage = (n + bellSheets.length) % bellSheets.length;
    const wild = shelfPage >= 6 && shelfPage < 10;
    showSky(
      shelfPage >= 11
        ? 16 + vaultStage(shelfPage * 4)
        : shelfPage === 10
          ? 16
          : wild
            ? wildScene(shelfPage * 4)
            : shelfPage < 4
              ? shelfPage * 3
              : shelfPage === 4
                ? 9
                : 11,
    );
    $("#bell-world").textContent =
      ["Switch Bells", "Keys · First Doors", "Keys · Second Doors", "Keys · Final Doors"][shelfPage - 10] ||
      worlds[shelfPage]?.[0] ||
      (wild
        ? "Wild Bells · " + ["Dawn", "Noon", "Dusk", "Races"][shelfPage - 6]
        : shelfPage === 4
          ? "Checkpoints"
          : "Great Bells");
    $("#to-tower").href = shelfPage ? "#tower-" + (shelfPage * 3 + 1) : "#tower";
    tip.textContent =
      shelfPage === 10
        ? "Fire at a switch to change your route. Turn the page for the twelve key bells."
        : shelfPage >= 11
          ? "Ring a key to look inside its secret room. Find the door at the first checkpoint."
          : wild
            ? "Find a winged bell, then catch eight little bells in seven seconds."
            : shelfPage === 4
              ? "Use Set Chime in the Bell Tower to play your own tune at checkpoints."
              : shelfPage === 5
                ? "Each Great Bell rings at the end of its world’s stages."
                : "Play all 16 on the run or make a loop in the Bell Tower.";
    shelf.replaceChildren();
    for (let i = 0; i < 4; i++) {
      const id = shelfPage * 4 + i,
        bell = instruments[id];
      const b = document.createElement("button");
      b.type = "button";
      b.style.setProperty("--tone", shelfPage === 10 ? switchColors[i] : bellColors[i]);
      const tag =
        shelfPage === 10
          ? ["Raise a lift", "Grow steps", "Call a boat", "Freeze traps"][i]
          : shelfPage >= 11
            ? vaultNames[vaultStage(id)]
            : wild
              ? shelfPage === 9
                ? worlds[i][2]
                : worlds[i][3][shelfPage - 6]
              : shelfPage >= 4
                ? worlds[i][0]
                : bellVerbs[i];
      b.innerHTML =
        '<span class="relic f' +
        i +
        '"><img src="assets/' +
        bellSheets[shelfPage] +
        '.webp" loading="lazy" alt=""></span><strong>' +
        bell.name +
        "</strong><span>" +
        tag +
        "</span>";
      b.onclick = () => playBell(id, b);
      shelf.append(b);
    }
  }
  $("#prev-bells").onclick = () => fillShelf(shelfPage - 1);
  $("#next-bells").onclick = () => fillShelf(shelfPage + 1);
  fillShelf(shelfPage);
  chooseWithArrows(shelf);
  const tracks = [
    ["Sunbeam Strut", 146, 53],
    ["Lantern Flight", 169, 45],
    ["Hot Rivets", 158, 49],
    ["Cathedral Sky", 142, 54],
    ["Tick Tock Swing", 168, 23],
    ["Wings After Dark", 176, 22],
    ["Scrap Metal", 171, 22],
    ["King of Quiet", 158, 24],
    ["Citrus Sprint", 159, 24],
    ["Neon Nocturne", 149, 26],
    ["Redline", 166, 23],
    ["Glacier Glide", 174, 22],
    ["Belle Bellwether", 138, 28],
    ["The Valley Rings", 112, 34],
    ["Bell Street Shuffle", 156, 49],
    ["Applejack Stomp", 132, 29],
    ["Dew on Velvet", 112, 34],
    ["Switchyard Slide", 154, 25],
    ["Gilded Wings", 144, 27],
  ];
  const player = $("#player"),
    seek = $("#progress"),
    playlist = $(".playlist");
  let track = 0;
  const clock = (sec) => Math.floor(sec / 60) + ":" + double(Math.floor(sec % 60));
  tracks.forEach(([title, _, duration], i) => {
    const li = document.createElement("li");
    li.innerHTML =
      '<button type="button"><span>' +
      double(i + 1) +
      "</span>" +
      title +
      "<time>" +
      clock(duration) +
      "</time></button>";
    li.firstChild.onclick = () => {
      if (i === track && !player.paused) player.pause();
      else select(i, true);
    };
    playlist.appendChild(li);
  });
  function select(i, play = false) {
    const next = (i + tracks.length) % tracks.length;
    if (track !== next || !player.hasAttribute("src")) player.src = "site/music/" + (next + 1) + ".mp3";
    track = next;
    const [title, bpm, duration] = tracks[track];
    $("#track").textContent = title;
    $("#track-count").textContent = double(track + 1) + " / " + tracks.length + "   ·   " + bpm + " BPM";
    $("#duration").textContent = clock(duration);
    seek.max = duration;
    [...playlist.children].forEach((row, n) => {
      const b = row.firstChild;
      b.setAttribute("aria-pressed", String(n === track));
      if (
        track === n &&
        (row.offsetTop + row.offsetHeight > playlist.scrollTop + playlist.clientHeight ||
          row.offsetTop < playlist.scrollTop)
      )
        playlist.scrollTop = row.offsetTop;
    });
    progress();
    if (play)
      player.play().catch((e) => {
        if (player.isConnected && e.name !== "AbortError") $("#track-count").textContent = "Track unavailable";
      });
  }
  function progress() {
    const t = player.currentTime;
    seek.value = t;
    seek.style.setProperty("--position", (100 * t) / Number(seek.max) + "%");
    $("#pos").textContent = clock(t);
    seek.setAttribute("aria-valuetext", clock(t) + " of " + $("#duration").textContent);
  }
  player.ontimeupdate = progress;
  player.onloadedmetadata = () => {
    if (Number.isFinite(player.duration)) seek.max = player.duration;
  };
  seek.oninput = () => {
    player.currentTime = Number(seek.value);
    progress();
  };
  player.onplay = player.onpause = () => {
    $(".deck").classList.toggle("active", !player.paused);
    $("#listen").setAttribute("aria-label", player.paused ? "Play" : "Pause");
  };
  player.onended = $("#next").onclick = () => select(track + 1, true);
  $("#prev").onclick = () => select(track - 1, true);
  $("#listen").onclick = () => (player.paused ? select(track, true) : player.pause());
  const repeat = $("#repeat"),
    silence = $("#silence"),
    volume = $("#volume");
  repeat.onclick = () => {
    player.loop = !player.loop;
    repeat.setAttribute("aria-pressed", String(player.loop));
    repeat.title = player.loop ? "Repeat album" : "Repeat current track";
    repeat.querySelector("span").textContent = player.loop ? "Loop one" : "Loop all";
  };
  function changeVolume() {
    const level = Number(volume.value);
    player.volume = level / 100;
    // Some mobile browsers only allow the device's volume buttons.
    volume.hidden = Math.abs(player.volume - level / 100) > 0.01;
    player.muted = !level;
    silence.classList.toggle("muted", !level);
    silence.setAttribute("aria-label", level ? "Mute album" : "Unmute album");
    volume.style.setProperty("--position", level + "%");
    volume.setAttribute("aria-valuetext", level + "%");
  }
  let previousLevel = volume.value;
  silence.onclick = () => {
    if (Number(volume.value)) {
      previousLevel = volume.value;
      volume.value = "0";
    } else volume.value = previousLevel;
    changeVolume();
  };
  volume.oninput = changeVolume;
  changeVolume();
  select(0);

  const box = $(".case");
  box.onclick = $(".turn").onclick = () => {
    const flipped = box.classList.toggle("turned");
    box.setAttribute("aria-pressed", String(flipped));
    $(".turn span").textContent = flipped ? "See the front" : "See the back";
  };
  $("#inspect").onclick = () => {
    const flipped = box.classList.contains("turned");
    inspect(flipped ? "site/back.webp" : "extras/Belle-Bellwether-Front.png", flipped ? "Back cover" : "Front cover");
  };
})();
