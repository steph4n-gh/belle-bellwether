"use strict";
// Stereo songs are pre-rendered. Only the current song and the most recent
// one stay decoded. Short effects keep their own pitch, placement and gain.
const music = (() => {
  let ac,
    master,
    band,
    effects,
    current,
    duck,
    meter,
    hall,
    request = 0;
  const spectrum = new Uint8Array(256);
  let track = -1,
    section = 0,
    tone = 0,
    minor = false,
    onEnd = null;
  const clips = new Map(),
    songs = new Map(),
    last = {};
  let sequence = 0,
    shots = 0;

  function open() {
    if (ac) {
      if (ac.state === "suspended" || ac.state === "interrupted") ac.resume().catch(() => {});
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      ac = new Context({ latencyHint: "interactive" });
    } catch {
      return;
    }
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 3;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.092;
    master = ac.createGain();
    band = ac.createGain();
    effects = ac.createGain();
    master.gain.value = 0;
    duck = ac.createGain();
    meter = ac.createAnalyser();
    meter.fftSize = 512;
    meter.smoothingTimeConstant = 0.65;
    band.connect(duck);
    duck.connect(meter);
    meter.connect(master);
    effects.connect(master);
    // A short stereo tail only for bells and pitched cues. Keep impacts dry.
    hall = ac.createConvolver();
    const room = ac.createBuffer(2, Math.round(ac.sampleRate * 1.18), ac.sampleRate);
    for (let side = 0; side < 2; side++) {
      const out = room.getChannelData(side);
      let reflected = 0;
      for (let i = Math.round(0.022 * ac.sampleRate); i < out.length; i++) {
        reflected = 0.69 * reflected + 0.31 * (Math.random() * 2 - 1);
        out[i] = reflected * 0.012 * Math.exp((-i * 5.65) / ac.sampleRate);
      }
      [0.019, 0.043, 0.076, 0.107].forEach((delay, i) => {
        out[Math.round(ac.sampleRate * (delay + side * 0.006))] += [0.16, -0.12, 0.094, -0.069][i];
      });
    }
    hall.normalize = false;
    hall.buffer = room;
    hall.connect(effects);
    master.connect(limiter);
    limiter.connect(ac.destination);
    volume();
    if (track >= 0) start();
  }

  function volume() {
    if (!ac) return;
    const menu = mode === "pause" || mode === "guide" || mode === "controls";
    const now = ac.currentTime;
    master.gain.setTargetAtTime(save.sound && !document.hidden ? 0.91 : 0, now, 0.014);
    band.gain.setTargetAtTime(save.music * (menu ? 0.0029 : 0.0062), now, 0.047);
    effects.gain.setTargetAtTime(save.sfx * 0.0102, now, 0.012);
  }

  async function start() {
    const token = ++request,
      id = track;
    if (current) {
      current.gain.gain.setTargetAtTime(0, ac.currentTime, 0.035);
      current.source.stop(ac.currentTime + 0.18);
      current = null;
    }
    if (id < 0) return;
    const song = album[id];
    let work = songs.get(id);
    if (!work) {
      if (songs.size >= 2) songs.delete(songs.keys().next().value);
      work = ac.decodeAudioData(audioBytes(song.mp3).buffer);
      songs.set(id, work);
    }
    let buffer;
    try {
      buffer = await work;
    } catch {
      songs.delete(id);
      return;
    }
    if (token !== request) return;
    const source = ac.createBufferSource(),
      gain = ac.createGain();
    source.buffer = buffer;
    source.loop = !onEnd;
    source.onended = () => {
      if (token === request) onEnd?.();
    };
    const length = (song.bars * 240) / song.bpm;
    // Some MP3 decoders keep the encoder's short leading pad.
    const trim = buffer.duration - length > 0.021 ? Math.min(1105 / 44100, buffer.duration - length) : 0;
    source.loopStart = trim;
    source.loopEnd = min(trim + length, buffer.duration);
    const offset = (section * 240) / song.bpm;
    source.connect(gain);
    gain.connect(band);
    const now = ac.currentTime;
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.linearRampToValueAtTime(1, now + 0.045);
    source.start(now, trim + offset);
    current = { source, gain, length, start: now - offset };
  }
  function play(id, entry = 0, after = null) {
    onEnd = after;
    if (track === id && entry === section) {
      if (current) current.source.loop = !onEnd;
      return;
    }
    track = id;
    section = entry;
    if (id >= 0) {
      tone = album[id].key;
      minor = (id < 12 && id !== 0 && id !== 8) || id === 16 || id === 17;
    }
    sequence = 0;
    if (ac) start();
  }
  function position() {
    return current ? mod(ac.currentTime - current.start, current.length) : 0;
  }
  function levels() {
    meter?.getByteFrequencyData(spectrum);
    return spectrum;
  }
  function sample(id) {
    if (clips.has(id)) return clips.get(id);
    const buf = bellSample(ac, id);
    clips.set(id, buf);
    return buf;
  }
  function fx(name, value, x) {
    if (!ac || !save.sound || !save.sfx || document.hidden) return;
    const now = ac.currentTime,
      elapsed = now - (last[name] ?? -10);
    const minTime = {
      hit: 0.067,
      pop: 0.07,
      note: 0.057,
      land: 0.09,
      enemy: 0.12,
      arc: 0.09,
      flame: 0.09,
      shatter: 0.094,
      bounce: 0.096,
      block: 0.067,
      bloom: 0.069,
      nav: 0.038,
    }[name];
    if (elapsed < minTime) return;
    last[name] = now;
    if (
      value?.check ||
      ["bell", "warn", "toll", "encore", "death", "check", "ouch", "parry", "solo"].includes(name)
    ) {
      duck.gain.cancelScheduledValues(now);
      duck.gain.setTargetAtTime(0.61, now, 0.012);
      duck.gain.setTargetAtTime(1, now + (name === "encore" ? 0.63 : 0.19), 0.14);
    }
    const pan = interactive() ? clamp((((x ?? game.p.x) - game.cam - W / 2) / W) * 1.36, -0.72, 0.72) : 0;
    const third = minor ? 3 : 4,
      sixth = minor ? 8 : 9;
    const jitter = Math.random() * 0.94 - 0.47;
    function sound(id, amount, pitch = 0, wait = 0, place = pan) {
      const src = ac.createBufferSource(),
        gain = ac.createGain();
      src.buffer = sample(id);
      src.playbackRate.value = 2 ** (pitch / 12);
      gain.gain.value = amount;
      src.connect(gain);
      if (name === "instrument" || ["note", "toll", "bell", "sparkle", "choir", "shield"].includes(id))
        gain.connect(hall);
      if (ac.createStereoPanner && place) {
        const stereo = ac.createStereoPanner();
        stereo.pan.value = clamp(place, -1, 1);
        gain.connect(stereo);
        stereo.connect(effects);
      } else gain.connect(effects);
      src.start(now + wait);
    }
    function chimes(intervals, volume, spacing = 0.062, voice = "bell") {
      intervals.forEach((n, i) =>
        sound(voice, volume * (1 - i * 0.048), n + tone, spacing * i, pan * 0.7 + (i % 2 ? 0.18 : -0.18)),
      );
    }

    switch (name) {
      case "echoWin":
        [0, 4, 7, 12].forEach((step, i) => sound("sparkle", 0.27, step, 0.09 + i * 0.078));
        sound("choir", 0.22, 0, 0.13);
        sound("choir", 0.18, 7, 0.15);
        break;
      case "ambient": {
        const { scene, step } = value;
        const calls = [
          ["birdsong", "breeze"],
          ["breeze", "alpine"],
          ["carillon", "birdsong"],
          ["reed", "lily"],
          ["reed", "breeze"],
          ["moth", "reed"],
          ["whistle", "boiler"],
          ["rumble", "whistle"],
          ["boiler", "rumble"],
          ["breeze", "snow"],
          ["airship", "breeze"],
          ["rose", "breeze"],
          ["surf", "birdsong"],
          ["ferris", "surf"],
          ["whistle", "boiler"],
          ["breeze", "alpine"],
        ];
        const voice = calls[scene][step % 2];
        const natural = ["surf", "reed", "birdsong", "breeze", "whistle", "boiler", "rumble"].includes(voice);
        const level = voice === "birdsong" ? 0.07 : voice === "whistle" ? 0.075 : natural ? 0.154 : 0.056;
        const distance = mode === "lookout" ? 1.5 : game.chase || game.p.cd ? 0.45 : 0.88;
        sound(voice, level * distance, natural ? jitter * 3 - 1.3 : tone - 5, 0, (step % 2 ? 1 : -1) * 0.52);
        break;
      }
      case "wildNote": {
        const step = [0, third, 7, 12, 7, sixth, third + 12, 19][value];
        sound("bell", 0.19, tone + step);
        sound("lily", 0.079, tone + step - 12, 0.053, -pan);
        if (value === 7) chimes([0, 7, third + 12, 19], 0.144, 0.07, "sparkle");
        break;
      }
      case "keyBell": {
        const region = value.region ?? game.region;
        const pitch =
          value.region == null && game.festival
            ? [0, 4, 7, 12][value.step]
            : album[region].key + [0, region === 0 ? 4 : 3, 7, 12][value.step];
        sound("bell", 0.28, pitch, value.delay);
        sound("note", 0.142, pitch - 12, value.delay);
        break;
      }
      case "parade":
        chimes([0, third, 7, 12, 7, 12, 12 + third, 19], 0.199, 0.087);
        sound("choir", 0.17, tone, 0);
        sound("choir", 0.14, tone + 7, 0.11);
        break;
      case "pet":
        sound("note", 0.113, tone + [0, third, 7, 12][value]);
        break;
      case "instrument": {
        const bell = instruments[value.id];
        const region = value.id < 40 ? value.id >> 2 : value.id % 4;
        const offset =
          value.pitch ??
          (interactive() ? tone : album[region].key) +
            [0, interactive() ? third : region === 0 ? 4 : 3, -5, 0][value.id % 4];
        sound(bell.sound, bell.gain * (value.gain ?? 1), offset, value.delay, value.pan ?? pan);
        break;
      }
      case "nav":
        sound("tap", 0.167, 1 + jitter);
        break;
      case "count":
        sound("bell", 0.283, -5);
        sound("tap", 0.23, -5);
        break;
      case "rail":
        sound("rush", 0.185, 5);
        chimes([-5, 0, third, 7], 0.137, 0.052, "note");
        break;
      case "go":
        sound("tap", 0.14);
        chimes([0, 7], 0.121, 0.05, "note");
        break;
      case "swap":
        sound(belles[save.belle].shot || "pew", 0.25);
        chimes([0, third, 7, 12].slice(0, 2 + (save.belle % 3)), 0.14, 0.047, "note");
        break;
      case "jump":
        sound("jump", 0.305, jitter);
        break;
      case "double":
        sound("double", 0.28, jitter);
        chimes([7, 12], 0.106, 0.033, "sparkle");
        break;
      case "doubleUp":
        sound("tempo", 0.227, 3);
        sound("tempo", 0.175, 10, 0.078, -pan);
        break;
      case "skip":
        sound("lift", 0.355);
        chimes([0, 7], 0.162, 0.062, "note");
        break;
      case "boing":
        sound("spring", 0.32);
        chimes([-12, 0, 7], 0.156, 0.064, "note");
        break;
      case "land":
        sound("land", clamp(value / 3740, 0.09, 0.21), jitter * 3);
        break;
      case "dash":
        sound("rush", 0.402, jitter);
        break;
      case "drop":
        sound("boom", 0.32, 1);
        sound("bell", 0.27, tone - 13);
        break;
      case "block":
        sound("shield", 0.207, jitter);
        break;
      case "parry":
        sound("shield", 0.31);
        chimes([7, 12, 19], 0.151, 0.049);
        break;
      case "ride":
        sound("rush", 0.135, 6);
        sound("bell", 0.235, tone + [-5, 0, third, 7, 12, 19][value]);
        break;
      case "harmony":
        if (value < 2) sound(belles[friendID(value)].shot || "pew", 0.127, 3 + jitter);
        sound("note", 0.087, tone + [0, third, 7][value]);
        break;
      case "encore": {
        [0, third, 7, 12].forEach((n, i) => sound("choir", 0.161, tone + n, 0.015 * i, 0.37 * (i - 1.5)));
        const notes = [-5, 0, third, 7, 12, 7, 12, 12 + third];
        notes.forEach((n, i) => sound("bell", 0.202, tone + n, 0.08 * i + 0.13, 0.68 * sin(i * 1.4)));
        chimes([0, third, 7], 0.104, 0.035, "sparkle");
        break;
      }
      case "arc":
        sound("arc", 0.16, 7 + jitter);
        break;
      case "shatter":
        sound("shatter", 0.19, jitter);
        break;
      case "flame":
        sound("boom", 0.191, 4 + jitter);
        break;
      case "pounce":
        sound("claw", 0.235, 5 + jitter);
        sound("claw", 0.134, 12, 0.05);
        break;
      case "split":
        sound("sparkle", 0.106, 4 + jitter);
        break;
      case "moonfall":
        sound("moon", 0.125, -7 + jitter);
        break;
      case "bloom":
        sound("seed", 0.174, (value === 2 ? 5 : 12) + jitter);
        break;
      case "bounce":
        sound("ball", 0.114, 2 + value * 3 + jitter);
        break;
      case "thunder":
        sound("storm", 0.35, -9);
        sound("boom", 0.26, -3, 0.035);
        break;
      case "downbeat":
        sound("drum", 0.36, -8);
        sound("drum", 0.21, 4, 0.057);
        break;
      case "collapse":
        sound("nova", 0.17, -5);
        break;
      case "splat":
        sound("jam", 0.23, 7);
        break;
      case "shot": {
        if (elapsed > 0.38) shots = 0;
        const emphasis = shots++ === 0 ? 1 : shots % 4 === 0 ? 0.77 : 0.62;
        const voice = ["trio", "echo", "bolt"].includes(value) ? "pew" : value || "pew";
        const level =
          {
            pew: 0.249,
            slice: 0.249,
            gear: 0.39,
            gem: 0.214,
            chili: 0.239,
            moon: 0.236,
            seed: 0.34,
            bee: 0.314,
            riff: 0.187,
            clonk: 0.251,
            baton: 0.19,
            storm: 0.218,
            leaf: 0.37,
          }[voice] || 0.281;
        const beat = game.p.sequence;
        const pitch =
          voice === "baton"
            ? tone + [0, -7, -7 + third, 0, 2, 5][beat]
            : voice === "riff"
              ? beat === 4
                ? -5
                : 0
              : voice === "gear"
                ? beat - 3
                : voice === "chili"
                  ? [0, 0, 4, -5][beat]
                  : 0;
        sound(voice, level * emphasis, pitch + jitter + (shots % 2 ? -0.41 : 0.41), 0, pan * 0.65);
        if (voice === "tide" && beat === 3) sound("rush", 0.23, -5);
        if (voice === "chili" && beat === 3) sound("bass", 0.18, 4);
        if (voice === "riff" && beat === 4) sound("drum", 0.26, -5);
        if (voice === "baton" && beat === 5) chimes([0, third, 7], 0.104, 0.018, "note");
        if (value === "bolt") sound("bass", 0.129 * emphasis, 3);
        if (value === "trio" || value === "echo") sound("sparkle", 0.04 * emphasis, tone + 7);
        break;
      }
      case "hit":
        sound("hit", 0.199, jitter * 4);
        break;
      case "crash":
        sound("boom", 0.381, -3);
        chimes([-12, -5, 0], 0.146);
        break;
      case "pop":
        sound("pop", 0.327, jitter * 3);
        if (game?.combo >= 2)
          sound("note", 0.136, tone + [0, third, 7, 12, 12 + third, 19][min(5, game.combo)], 0.043);
        break;
      case "ouch":
        sound("ouch", 0.326);
        sound("hit", 0.25, -5);
        break;
      case "enemy":
        sound("enemy", 0.215, jitter);
        break;
      case "tick":
        sound("tap", 0.31, 4);
        sound("tap", 0.33, -3, value);
        sound("bell", 0.17, tone + 7, 2 * value);
        break;
      case "petals":
        sound("rush", 0.22, 6);
        chimes([12, 10, 7, 3, 0], 0.183, 0.06, "sparkle");
        break;
      case "hush":
        sound("choir", 0.29, -12);
        sound("choir", 0.189, -5, 0.05);
        sound("rush", 0.36, -10);
        break;
      case "chord":
        sound("boom", 0.29, -3);
        chimes([-12, -5, 0, 3, 7], 0.18, 0.027);
        break;
      case "solo":
        sound("shield", 0.231, -5);
        chimes(
          [7, 3, 0, -5].map((n) => n + value),
          0.176,
          0.079,
        );
        break;
      case "warn":
        sound("warn", 0.205);
        sound("warn", 0.212, 2, 0.184);
        break;
      case "note": {
        if (elapsed > 0.68) sequence = 0;
        const tune = [0, third, 7, 12, 7, 12, 12 + third, 12, 7, third];
        sound("note", sequence === 0 ? 0.161 : 0.114, tone + tune[sequence++ % tune.length]);
        break;
      }
      case "ready":
        chimes([0, 7, 12], 0.151, 0.095, "sparkle");
        break;
      case "toll":
        sound("toll", 0.421, tone);
        sound("boom", 0.34, -4);
        chimes([-12, -5, 0], 0.178, 0.038);
        break;
      case "bell":
        sound("bell", 0.335, tone - 12);
        chimes([0, third, 7, 12, 19], 0.236, 0.066);
        sound("sparkle", 0.175, tone, 0.204, -pan);
        break;
      case "check":
        chimes([-5, 0, 7], 0.207, 0.09);
        break;
      case "power":
        chimes([third, 7, sixth, 12], 0.149, 0.055, "note");
        break;
      case "death":
        sound("death", 0.43, 0, 0, 0);
        break;
      case "win":
        sound("win", 0.584, 0, 0, 0);
        break;
    }
  }
  return { open, play, fx, volume, position, levels };
})();
