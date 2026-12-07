// PF Audio v3. Only real recordings from assets/audio/ (listed in manifest.json); nothing is synthesised.
// A missing file simply stays silent. Starts after a user gesture.
//
// Three separate "dimensions" feed the speakers, so one can never leak into another:
//   worldBus - the island and the castle hall: ambience, river/fire, footsteps, jump
//   pageBus  - a section page opened over the world (loop page_<id> + sounds the page asks for)
//   uiBus    - short interface sounds (ui_ready, ui_open, ui_close)
// While a page is open the world bus is muted completely; when it closes the world fades back in.
(() => {
  const KEY = 'pf-muted', BASE = 'assets/audio/';
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, master, worldBus, pageBus, uiBus, started = false, readyDone = false, muted = false, manifest = null;
  let zoneName = 'island', night = false, pageId = null, wetNow = false, pageLoop = null, lastStep = 0, lastVariant = '';
  const buffers = {}, wanted = {}, amb = {}, srcs = {};
  try { muted = localStorage.getItem(KEY) === '1'; } catch {}
  const LVL = .9;
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const nameOf = f => f.replace(/\.[^.]+$/, '');

  // ---------- files ----------
  async function loadManifest() {
    if (manifest) return manifest;
    try { const r = await fetch(BASE + 'manifest.json?' + Date.now()); manifest = r.ok ? (await r.json()).files || [] : []; } catch { manifest = []; }
    return manifest;
  }
  function buffer(name) {
    if (name in wanted) return wanted[name];
    wanted[name] = loadManifest().then(async list => {
      const file = list.find(f => nameOf(f) === name); if (!file) return null;
      try { const ab = await (await fetch(BASE + file)).arrayBuffer(); buffers[name] = await new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no)); return buffers[name]; } catch { return null; }
    });
    return wanted[name];
  }
  function shot(name, g = 1, rate = 1, bus = worldBus) {
    const b = buffers[name]; if (!b) return false;
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(gain(g, bus)); s.start(); return true;
  }
  const play = (name, g = 1, rate = 1, bus = worldBus) => { if (ctx) buffer(name).then(b => { if (b) shot(name, g, rate, bus); }); };
  // MP3 decoders may leave a few ms of padding at both ends; keep the loop on real audio so it does not tick.
  function loopOf(name, bus) {
    const out = gain(0, bus), L = { name, out, has: false, src: null, dead: false, onready: null };
    buffer(name).then(b => {
      if (!b || L.dead) return;
      const d = b.getChannelData(0), n = d.length, lim = Math.min(n >> 1, Math.round(b.sampleRate * .06)), th = .0005;
      let a = 0, z = n; while (a < lim && Math.abs(d[a]) < th) a++; while (n - z < lim && Math.abs(d[z - 1]) < th) z--;
      const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
      if (a > 0 || z < n) { s.loopStart = a / b.sampleRate; s.loopEnd = z / b.sampleRate; }
      s.connect(out); s.start(0, a / b.sampleRate); L.src = s; L.has = true; L.onready && L.onready();
    });
    L.stop = () => { L.dead = true; try { L.src && L.src.stop(); } catch {} try { out.disconnect(); } catch {} };
    return L;
  }

  // ---------- world: ambience, sources, steps ----------
  function mixAmbience() {
    if (!ctx) return;
    const t = ctx.currentTime, want = pageId ? null : zoneName === 'hall' ? 'amb_castle' : night ? 'amb_island_night' : 'amb_island_day';
    if (want && !amb[want]) { amb[want] = loopOf(want, worldBus); amb[want].onready = mixAmbience; }
    for (const n in amb) amb[n].out.gain.setTargetAtTime(n === want && amb[n].has ? .8 : 0, t, 1.4);
  }
  // A point source (campfire, waterfall). Its loop is only fetched once the player gets reasonably close.
  function source(key, x, z, r, level = 1) { srcs[key] = { x, z, r, level, g: 0, loop: null }; }
  function listen(x, z) {
    if (!ctx || pageId) return;
    const t = ctx.currentTime;
    for (const k in srcs) {
      const s = srcs[k], d = Math.hypot(x - s.x, z - s.z);
      s.g = zoneName === 'hall' ? 0 : Math.pow(Math.max(0, 1 - d / s.r), 2);
      if (s.g < .01) s.g = 0;
      if (!s.loop && d < s.r * 1.6 && zoneName !== 'hall') s.loop = loopOf('loop_' + k, worldBus);
      if (s.loop && s.loop.has) s.loop.out.gain.setTargetAtTime(s.g * s.level, t, .25);
    }
  }
  function variants(prefix) { const v = []; for (let i = 1; i <= 8; i++) if (buffers[prefix + '_' + i]) v.push(prefix + '_' + i); return v; }
  function step(surface = 'ground', run = false) {
    if (!ctx || muted || pageId) return;
    const now = ctx.currentTime; if (now - lastStep < .14) return; lastStep = now;
    let v = variants('step_' + surface); if (!v.length && surface === 'grass') v = variants('step_ground');
    if (!v.length) return;
    let pick; do { pick = v[Math.floor(Math.random() * v.length)]; } while (v.length > 1 && pick === lastVariant); lastVariant = pick;
    shot(pick, (run ? 1 : .8) * (.85 + Math.random() * .3), .94 + Math.random() * .12);
  }
  // Surface rules: PF_SURFACES = [{surface:'snow', test:(x,z)=>bool}] or circles {surface, x, z, r}.
  function surfaceAt(x, z) {
    for (const s of window.PF_SURFACES || []) if (s.test ? s.test(x, z) : Math.hypot(x - s.x, z - s.z) < s.r) return s.surface;
    return 'ground';
  }
  function jump() { if (!ctx || muted || pageId) return; play(wetNow && manifestHas('jump_water') ? 'jump_water' : 'jump', .7); }
  function manifestHas(n) { return !!(manifest && manifest.some(f => nameOf(f) === n)); }

  // ---------- pages: a separate dimension ----------
  function applyPage(announce) {
    const t = ctx.currentTime;
    worldBus.gain.setTargetAtTime(pageId ? 0 : 1, t, pageId ? .2 : .9);
    for (const k in srcs) { const s = srcs[k]; s.g = 0; s.loop && s.loop.out.gain.setTargetAtTime(0, t, .1); }
    if (pageLoop) {
      const old = pageLoop; pageLoop = null; old.out.gain.setTargetAtTime(0, t, .35);
      setTimeout(() => { old.stop(); delete buffers[old.name]; delete wanted[old.name]; }, 1800); // free the decoded music
    }
    if (pageId) {
      const L = loopOf('page_' + pageId, pageBus); L.onready = () => L.out.gain.setTargetAtTime(.7, ctx.currentTime, .8); pageLoop = L;
      // intro / effect sounds of this page (page_<id>_*) are decoded ahead so they are ready in time
      loadManifest().then(list => list.forEach(f => { if (nameOf(f).startsWith('page_' + pageId + '_')) buffer(nameOf(f)); }));
    }
    if (announce) play(pageId ? 'ui_open' : 'ui_close', pageId ? .8 : .7, 1, uiBus);
    mixAmbience();
  }
  function page(id) {
    const was = pageId; pageId = id || null;
    if (ctx && was !== pageId) applyPage(true);
  }
  // A page asks for one of its own sounds (page_<id>_<what>); it plays on the page bus, never in the world.
  function sfx(name, g = 1, rate = 1) { if (!ctx || muted || !pageId) return; play(name, g, rate, pageBus); }

  // ---------- lifecycle ----------
  function start() {
    if (!AC) return;
    if (started) { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    started = true;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new AC(); if (ctx.state === 'suspended') ctx.resume();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    master.gain.setTargetAtTime(muted ? 0 : LVL, ctx.currentTime, 1);
    worldBus = gain(1, master); pageBus = gain(1, master); uiBus = gain(1, master);
    loadManifest().then(list => { list.forEach(f => { if (/^(step_|jump|ui_)/.test(nameOf(f))) buffer(nameOf(f)); }); mixAmbience(); });
    applyPage(false);
    document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  }
  function loading() {} // no sound while loading
  function ready() {
    if (!ctx || readyDone) return; readyDone = true;
    if (!pageId) play('ui_ready', .9, 1, uiBus);
  }
  function mute(m) { muted = !!m; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch {} if (master) master.gain.setTargetAtTime(muted ? 0 : LVL, ctx.currentTime, .15); paint(); }
  function zone(z) { if (z === zoneName) return; zoneName = z; mixAmbience(); }
  function nightMode(v) { night = !!v; mixAmbience(); }
  function wet(v) { wetNow = !!v; }

  let btn;
  const icon = () => muted ? '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="m17 9 5 6m0-6-5 6"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  function paint() { if (btn) { btn.innerHTML = icon(); btn.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on'); btn.setAttribute('aria-pressed', String(!muted)); } }
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = '#pfSound{display:none;position:fixed;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:60;width:40px;height:40px;padding:0;border-radius:50%;border:1px solid rgba(var(--acc-rgb),.45);background:rgba(var(--bg-rgb),.6);backdrop-filter:blur(6px);color:var(--fg);place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}html.world-on #pfSound{display:grid}#pfSound svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}';
    document.head.append(s);
    btn = document.createElement('button'); btn.id = 'pfSound'; btn.type = 'button'; document.body.append(btn); paint();
    btn.onclick = () => { start(); mute(!muted); };
  });
  window.PFAudio = { start, loading, ready, mute, step, surfaceAt, source, listen, page, sfx, zone, night: nightMode, jump, wet };
})();
