(() => {
  const q = new URLSearchParams(location.search);
  const force = q.has("boot");
  if (!force) {
    if (q.has("noboot") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (/bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent)) return;
    try { if (sessionStorage.getItem("lj-boot")) return; sessionStorage.setItem("lj-boot", "1"); } catch (e) { return; }
  }
  const root = document.documentElement;
  root.classList.add("ljb-on");
  const L = ["##....", "##....", "##....", "##....", "##....", "##....", "##....", "######", "######"];
  const J = ["######", "######", "....##", "....##", "....##", "....##", "##..##", "######", ".####."];
  const rows = L.map((l, i) => l + ".." + J[i]);
  const box = document.createElement("div");
  box.id = "ljb";
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = '<div class="ljb-screen"><pre class="ljb-bios"></pre><div class="ljb-logo">' +
    rows.join("").split("").map(c => c === "#" ? "<i></i>" : '<i class="x"></i>').join("") +
    '</div><div class="ljb-load"></div><div class="ljb-skip">press any key</div></div>';
  document.body.prepend(box);
  const bios = box.querySelector(".ljb-bios"), load = box.querySelector(".ljb-load");
  const px = [...box.querySelectorAll(".ljb-logo i:not(.x)")];
  const timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  let done = false;

  const LINES = [
    "LJ-BIOS v2.6  (c) 2026 luke judges",
    "",
    "cpu ......... dubai / london",
    "memory ...... %K ok",
    "chains ...... xrpl  solana  x402",
    "boot ........ lukejudges.com",
  ];
  let shown = 0, mem = 0;
  const paintBios = () => { bios.textContent = LINES.slice(0, shown).join("\n").replace("%", mem); };
  LINES.forEach((_, i) => at(380 + i * 120, () => { shown = i + 1; paintBios(); }));
  at(740, () => {
    const t = setInterval(() => { mem = Math.min(640, mem + 64); paintBios(); if (mem >= 640) clearInterval(t); }, 45);
    timers.push(t);
  });

  // The letters light up pixel by pixel, in random order.
  const order = px.map((p, i) => [Math.random(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  order.forEach((p, i) => at(520 + i * (760 / order.length), () => p.classList.add("on")));

  // A chunky block progress bar.
  const W = 16;
  let fill = 0;
  const bar = () => {
    const pct = Math.round(fill / W * 100);
    load.innerHTML = `LOADING <span class="d">[</span>${"\u2588".repeat(fill)}<span class="d">${"\u2591".repeat(W - fill)}]</span> ${String(pct).padStart(3)}%`;
  };
  bar();
  let t0 = 700;
  while (fill < W) {
    const step = Math.min(W - fill, 1 + Math.floor(Math.random() * 3));
    fill += step;
    const f = fill;
    at(t0, () => { fill = f; bar(); });
    t0 += 70 + Math.random() * 110;
  }
  fill = 0;
  at(Math.max(t0, 1900), () => { load.innerHTML = 'READY<span class="ljb-cur"></span>'; });

  function finish() {
    if (done) return;
    done = true;
    timers.forEach(t => { clearTimeout(t); clearInterval(t); });
    box.classList.add("off");
    setTimeout(() => { box.remove(); root.classList.remove("ljb-on"); }, 760);
    ["keydown", "pointerdown", "touchstart", "wheel"].forEach(ev => removeEventListener(ev, finish, true));
  }
  at(Math.max(t0, 1900) + 520, finish);
  setTimeout(finish, 4500); // never trap anyone
  ["keydown", "pointerdown", "touchstart", "wheel"].forEach(ev => addEventListener(ev, finish, { capture: true, passive: true }));
  window.__ljb = { finish, done: () => done };
})();;
(() => {
  const cv = document.getElementById("game");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const hud = document.getElementById("hud");
  const promptEl = document.getElementById("prompt");
  const logEl = document.getElementById("log");
  const INK = "#e8e8e8", DIM = "#8a8a8a", FAINT = "#4d4d4d", LINE = "#262626", BG = "#0a0a0a";
  const FONT = '"Geist Mono", ui-monospace, Menlo, monospace';
  const q = new URLSearchParams(location.search);
  const AUTOPILOT = q.has("demo");
  const MANUAL = q.has("manual");
  const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAP = matchMedia("(pointer: coarse)").matches;
  const KEY = TAP ? "tap" : "space";

  // 16 x 22 runner, facing right: grey suit, white shirt, headset mic.
  const TOP = [
    "......wwwww.....",
    ".....wwwwwww....",
    ".....wwwwwww....",
    ".....wwwww.ww...",
    ".....wwwwwwww...",
    ".....wwwwwww....",
    "......wwww.w....",
    ".......ww.......",
    "....sswwwwss....",
    "...sssswwssss...",
    "...sssswwssss...",
    "...ssssswssss...",
    "...ssssssssss...",
    "...ssssssssss...",
    "...wssssssssw...",
    "....ssssssss....",
  ];
  const feet = rows => rows.map((r, i) => r.replace(/#/g, i === rows.length - 1 || (i === rows.length - 2 && !rows[rows.length - 1].includes("#")) ? "w" : "s"));
  const LEGS = {
    stand: feet(["....###..###....", "....###..###....", "....##....##....", "....##....##....", "....##....##....", "...###...###...."]),
    a:     feet(["....###..###....", "...###....###...", "..###......##...", "..##.......##...", ".##.........##..", ".##..........##."]),
    b:     feet([".....######.....", ".....###.##.....", "....###..##.....", "....##...##.....", "....##...###....", "...###...###...."]),
    jump:  feet(["....###..###....", "...###...###....", "..###....##.....", "..##.....##.....", ".........###....", "................"]),
  };
  const SUIT = "#8f8f8f";
  const MIC = [".###.", "#####", "#####", "#####", ".###.", "..#..", ".###."];
  const S = 2, RH = 44;

  // The level is the career, in order. Every label is on the page below.
  const LEVEL = [
    { era: "origin",  name: "UKFast",              note: "sales, Linux, servers and support", label: { word: "UKFast", italic: true }, h: 26, w: 18 },
    { era: "earlier", name: "PA Consulting",       note: "cloud & security consultant",       label: { word: "PA" }, h: 34, w: 16 },
    { era: "earlier", name: "Gartner",             note: "strategic operations & IT consultancy", label: { logo: "assets/logos/gartner.svg", ar: 100 / 23, lh: 10 }, h: 30, w: 22 },
    { era: "2022",    name: "Synx",                note: "founded. storage on Solana, 180+ countries", label: { word: "synx" }, h: 40, w: 16 },
    { era: "2023",    name: "Stake City",          note: "founded. Solana validator, $30M delegated", label: { word: "STAKE CITY", small: true }, h: 30, w: 26 },
    { era: "2023",    name: "Ripple",              note: "strategic partnerships on the XRP Ledger", label: { logo: "assets/logos/ripple.svg", ar: 1, lh: 14 }, h: 42, w: 18 },
    { era: "2024",    name: "DeepFlows, ArenaTwo", note: "seed investor", label: { word: "seed", small: true }, h: 22, w: 26 },
    { era: "2025",    name: "Ripple",              note: "director, XRPL ecosystem partnerships", label: { logo: "assets/logos/ripple.svg", ar: 1, lh: 14 }, h: 38, w: 20 },
    { era: "2026",    name: "CanopyX",             note: "founded. an RFQ market for AI inference", label: { logo: "assets/logos/omnious.svg", ar: 1, lh: 16 }, h: 34, w: 22 },
  ];
  let x = 640;
  LEVEL.forEach((o, i) => { o.x = x; x += i === 7 ? 1100 : 560; });
  const MEDIA = [
    { x: LEVEL[7].x + 200, era: "2025", type: "talk",     name: "EthCC[8], Cannes" },
    { x: LEVEL[7].x + 480, era: "2025", type: "talk",     name: "XRPL Apex, Singapore" },
    { x: LEVEL[7].x + 760, era: "2025", type: "fireside", name: "Solana Breakpoint, Abu Dhabi" },
    { x: LEVEL[8].x + 240, era: "2026", type: "panel",    name: "Istanbul Blockchain Week" },
    { x: LEVEL[8].x + 540, era: "2026", type: "talk",     name: "Crypto Expo Dubai" },
  ];
  const FLAG = LEVEL[8].x + 880;
  const WORDS = ["XRPL", "x402", "USDC", "Solana", "RWA", "RFQ", "validator", "ledger", "Dubai", "London"];

  let W = 900, H = 170, GY = 140, RX = 64, dpr = 1;
  let state = "idle", worldX = 0, y = 0, vy = 0, ground = true, t = 0, era = "origin", got = 0, raf = 0, last = 0;
  const G = 2400, V = 640;

  function tint(label) {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(label.lh * label.ar * k), h = Math.round(label.lh * k);
      const oc = document.createElement("canvas");
      oc.width = w; oc.height = h;
      const c = oc.getContext("2d");
      c.drawImage(img, 0, 0, w, h);
      c.globalCompositeOperation = "source-in";
      c.fillStyle = INK;
      c.fillRect(0, 0, w, h);
      label.tex = oc;
      draw();
    };
    img.src = label.logo;
  }
  LEVEL.forEach(o => o.label.logo && tint(o.label));

  function resize() {
    const r = cv.getBoundingClientRect();
    W = Math.max(280, Math.round(r.width));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    RX = W < 520 ? 28 : 64;
    draw();
  }

  function sprite(rows, sx, sy, s, pal) {
    for (let r = 0; r < rows.length; r++)
      for (let c = 0; c < rows[r].length; c++) {
        const col = pal[rows[r][c]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(sx + c * s, sy + r * s, s, s);
      }
  }

  function draw() {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    if (!CALM) {
      ctx.font = `10px ${FONT}`;
      ctx.fillStyle = "#333";
      const span = Math.max(W + 160, WORDS.length * 150);
      WORDS.forEach((w, i) => {
        const sx = (((i * 150 + 60 - worldX * 0.22) % span) + span) % span - 80;
        // At rest, a word cut off by the edge reads as a bug, so leave it out.
        if (state === "idle" && (sx < 0 || sx + ctx.measureText(w).width > W - 4)) return;
        ctx.fillText(w, sx, 26 + (i % 3) * 22);
      });
    }

    ctx.fillStyle = FAINT;
    ctx.fillRect(0, GY, W, 1);
    for (let k = 0; k < W / 23 + 2; k++) {
      const gx = (((k * 23 - worldX) % (W + 23)) + W + 23) % (W + 23);
      ctx.fillRect(gx, GY + 6 + (k % 3) * 4, k % 2 ? 2 : 4, 1);
    }

    ctx.textAlign = "center";
    for (const o of LEVEL) {
      const ox = o.x - worldX;
      if (ox < -60 || ox > W + 60) continue;
      ctx.fillStyle = o.passed ? DIM : INK;
      ctx.fillRect(ox, GY - o.h, o.w, o.h);
      ctx.fillStyle = BG;
      for (let sy = GY - o.h + 5; sy < GY - 3; sy += 7) {
        ctx.fillRect(ox + 3, sy, o.w - 6, 1);
        ctx.fillRect(ox + o.w - 5, sy + 2, 2, 2);
      }
    }

    for (const m of MEDIA) {
      const mx = m.x - worldX;
      if (m.taken || mx < -20 || mx > W + 20) continue;
      sprite(MIC, mx, GY - 79, 2, { "#": INK });
    }

    const fx = FLAG - worldX;
    if (fx < W + 40) {
      ctx.fillStyle = INK;
      ctx.fillRect(fx, GY - 64, 2, 64);
      ctx.fillRect(fx + 2, GY - 64, 24, 13);
      ctx.fillStyle = BG;
      ctx.font = `9px ${FONT}`;
      ctx.fillText("now", fx + 14, GY - 54);
      ctx.fillStyle = FAINT;
      ctx.fillText("2026", fx + 1, GY + 22);
    }
    ctx.textAlign = "left";

    const top = GY - RH + y;
    const pal = state === "crash" ? { w: DIM, s: "#4a4a4a" } : { w: INK, s: SUIT };
    sprite(TOP, RX, top, S, pal);
    const legs = !ground ? LEGS.jump : state === "run" ? (Math.floor(t * 11) % 2 ? LEGS.a : LEGS.b) : LEGS.stand;
    sprite(legs, RX, top + TOP.length * S, S, pal);

    // Labels last, so a crash never hides the name of what you hit.
    ctx.textAlign = "center";
    for (const o of LEVEL) {
      const ox = o.x - worldX;
      if (ox < -60 || ox > W + 60) continue;
      const cx = ox + o.w / 2, lt = GY - o.h - 8;
      const L = o.label;
      if (L.tex) {
        const w = L.lh * L.ar, h = L.lh;
        ctx.globalAlpha = o.passed ? 0.45 : 1;
        ctx.drawImage(L.tex, cx - w / 2, lt - h, w, h);
        ctx.globalAlpha = 1;
      } else if (L.word) {
        ctx.fillStyle = o.passed ? DIM : INK;
        ctx.font = `${L.italic ? "italic " : ""}${L.small ? 9 : 11}px ${FONT}`;
        ctx.fillText(L.word, cx, lt - 1);
      }
      ctx.fillStyle = FAINT;
      ctx.font = `9px ${FONT}`;
      ctx.fillText(o.era, cx, GY + 22);
    }
    ctx.textAlign = "left";

    ctx.font = `11px ${FONT}`;
    if (state === "idle") {
      ctx.fillStyle = DIM;
      ctx.fillText(`${TAP ? "tap" : "click"} to run \u2192`, RX + 48, GY - 18);
    } else if (state === "crash") {
      ctx.fillStyle = INK;
      ctx.fillText("err", RX + 6, top - 8);
    }
  }

  function log(html) {
    const li = document.createElement("li");
    li.dataset.run = "1";
    li.setAttribute("aria-hidden", "true");
    li.innerHTML = html;
    logEl.appendChild(li);
    const runs = logEl.querySelectorAll("li[data-run]");
    if (runs.length > 5) runs[0].remove();
  }
  const setHud = () => { hud.textContent = `${era} \u00b7 media ${got}/5`; };

  function reset() {
    worldX = 0; y = 0; vy = 0; ground = true; t = 0; era = "origin"; got = 0;
    LEVEL.forEach(o => { o.passed = false; });
    MEDIA.forEach(m => { m.taken = false; });
    logEl.querySelectorAll("li[data-run]").forEach(li => li.remove());
    setHud();
  }
  function start() {
    state = "run";
    promptEl.textContent = `${KEY} to jump`;
    last = performance.now();
    if (!MANUAL && !raf) raf = requestAnimationFrame(frame);
  }
  function jump() { if (ground) { vy = -V; ground = false; } }
  function press() {
    if (state === "idle") start();
    else if (state === "run") jump();
    else { reset(); start(); }
  }
  function crash(o) {
    state = "crash";
    log(`<span class="t">err</span>ran into <b>${o.name}</b>`);
    promptEl.textContent = `crashed \u00b7 ${KEY} to retry`;
  }
  function finish() {
    state = "done";
    era = "now"; setHud();
    log(`<span class="t">now</span><b>Global Partner Success Lead, RippleX</b> \u2014 owns the global team`);
    log(`<span class="t">$</span>ls ventures <b>\u2193</b>`);
    promptEl.textContent = `run complete \u00b7 ${KEY} to run again`;
  }

  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

  function step(dt) {
    if (state !== "run") { draw(); return; }
    const speed = 300 + 70 * Math.min(1, worldX / FLAG);
    worldX += speed * dt;
    t += dt;
    if (!ground) {
      vy += G * dt; y += vy * dt;
      if (y >= 0) { y = 0; vy = 0; ground = true; }
    }

    if (AUTOPILOT && ground) {
      const front = RX + 26;
      const o = LEVEL.find(o => !o.passed && o.x - worldX + o.w > RX);
      const m = MEDIA.find(m => !m.taken && m.x - worldX + 10 > RX);
      if (o && o.x - worldX - front < 34 + speed * 0.04) jump();
      else if (m && m.x - worldX - front < 26 && (!o || o.x - m.x > 200)) jump();
    }

    const rb = [RX + 9, GY - RH + y + 4, RX + 24, GY + y];
    for (const o of LEVEL) {
      const ox = o.x - worldX;
      if (!o.passed && hit(rb, [ox + 2, GY - o.h + 2, ox + o.w - 2, GY])) { crash(o); draw(); return; }
      if (!o.passed && ox + o.w < RX + 9) {
        o.passed = true; era = o.era; setHud();
        log(`<span class="t">${o.era}</span>cleared <b>${o.name}</b> \u2014 ${o.note}`);
      }
    }
    for (const m of MEDIA) {
      const mx = m.x - worldX;
      if (!m.taken && hit(rb, [mx, GY - 79, mx + 10, GY - 65])) {
        m.taken = true; got++; setHud();
        log(`<span class="t">${m.era}</span><b>${m.name}</b> \u2014 ${m.type}`);
      }
    }
    if (worldX + RX + 26 >= FLAG - 4) { worldX = FLAG - 4 - RX - 26; finish(); }
    draw();
  }

  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    step(dt);
    raf = state === "run" ? requestAnimationFrame(frame) : 0;
  }

  cv.addEventListener("pointerdown", e => { e.preventDefault(); cv.focus({ preventScroll: true }); press(); });
  addEventListener("keydown", e => {
    if (!["Space", "ArrowUp", "KeyW"].includes(e.code)) return;
    // Before the first run, space only belongs to the game if the track has focus,
    // so readers can still page down through the roles with the space bar.
    const mine = e.target === cv || (e.target === document.body && state !== "idle");
    if (!mine) return;
    const r = cv.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    e.preventDefault();
    if (e.repeat && state !== "run") return;
    press();
  });
  addEventListener("resize", resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  resize();
  window.__run = { press, step, state: () => state, got: () => got };
})();;
(() => {
  const root = document.getElementById("tmap");
  if (!root) return;
  const PINS = {"newyork": [7, 35], "paris": [5, 60], "cannes": [6, 62], "istanbul": [7, 69], "dubai": [10, 78], "abudhabi": [11, 77], "singapore": [15, 94], "sydney": [22, 110]};
  const COLS = 120;
  const CITY = {
    online: "Online",
    newyork: "New York", paris: "Paris", cannes: "Cannes", istanbul: "Istanbul", sydney: "Sydney",
    abudhabi: "Abu Dhabi", dubai: "Dubai", singapore: "Singapore",
  };
  // Which talk on the media list happened where. The list itself is the source of truth.
  const WHERE = {
    "Future of Finance Pavilion": "singapore",
    "Ripple Swell": "newyork",
    "XRP Australia": "sydney",
    "Crypto Expo Dubai": "dubai",
    "Istanbul Blockchain Week": "istanbul",
    "Cointelegraph Connect": "cannes",
    "Solana Breakpoint": "abudhabi",
    "EthCC[8]": "cannes",
    "Sovereign EVM Day": "cannes",
    "XRPL Apex": "singapore",
    "Paris Blockchain Week": "paris",
  };
  const talks = {};
  document.querySelectorAll(".press li").forEach(li => {
    const a = li.querySelector("a"), h = li.querySelector("h3"), tag = li.querySelector(".tag");
    const city = h && (WHERE[h.textContent.trim()] || "online");  // no venue: interviews published online
    if (!city) return;
    (talks[city] = talks[city] || []).push({ li, href: a.href, title: h.textContent.trim(), tag: tag ? tag.textContent.trim() : "" });
  });

  const svg = root.querySelector(".tmap-arcs");
  const NS = "http://www.w3.org/2000/svg";
  const home = PINS.dubai;
  const arcs = {};
  for (const [city, [r, c]] of Object.entries(PINS)) {
    if (city === "dubai") continue;
    const x0 = home[1] + 0.5, y0 = home[0] + 0.5, x1 = c + 0.5, y1 = r + 0.5;
    const mx = (x0 + x1) / 2, my = Math.max(0.5, Math.min(y0, y1) - Math.max(1.2, Math.abs(x1 - x0) * 0.22));
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", `M${x0} ${y0} Q${mx} ${my} ${x1} ${y1}`);
    svg.appendChild(p);
    arcs[city] = p;
  }

  const pins = {};
  root.querySelectorAll(".pin").forEach(el => {
    const city = el.dataset.city;
    pins[city] = el;
    if (PINS[city][1] > COLS * 0.82) el.classList.add("left");
    const label = document.createElement("span");
    label.className = "pin-l";
    label.textContent = city === "dubai" ? "dubai \u00b7 home" : CITY[city].toLowerCase();
    el.appendChild(label);
    el.addEventListener("mouseenter", () => pick(city));
    el.addEventListener("click", () => pick(city));
  });
  const chips = root.querySelectorAll(".tmap-cities button");
  // counts come from the media list, so the map always adds up to it
  chips.forEach(b => { const s = b.querySelector("span"); if (s) s.textContent = (talks[b.dataset.city] || []).length; });
  {
    const all = Object.values(talks).reduce((a, l) => a + l.length, 0);
    const nPlaces = Object.keys(talks).filter(c => c !== "online").length;
    const sum = root.querySelector(".tmap-sum");
    if (sum) sum.textContent = nPlaces + " places" + (talks.online ? " + online" : "") + " \u00b7 " + all + " appearances";
  }
  chips.forEach(b => b.addEventListener("click", () => pick(b.dataset.city)));

  const panel = document.getElementById("tmap-panel");
  const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  let current = null;

  function pick(city) {
    if (city === current) return;
    current = city;
    Object.entries(pins).forEach(([k, el]) => el.classList.toggle("on", k === city));
    Object.entries(arcs).forEach(([k, p]) => p.classList.toggle("on", k === city));
    chips.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.city === city)));
    document.querySelectorAll(".press li.lit").forEach(li => li.classList.remove("lit"));
    const list = talks[city] || [];
    list.forEach(t => t.li.classList.add("lit"));
    const n = list.length;
    panel.innerHTML =
      `<h3>${esc(CITY[city])} <span>\u00b7 ${n} ${n === 1 ? "appearance" : "appearances"}${city === "dubai" ? " \u00b7 home" : ""}</span></h3>` +
      `<ul>${list.map(t => `<li><span class="tag">${esc(t.tag)}</span><a href="${esc(t.href)}">${esc(t.title)} \u2197</a></li>`).join("")}</ul>`;
  }
})();;
(() => {
  // Paper planes along the talks-map arcs. Visual only until a place is picked.
  const root = document.getElementById("tmap");
  if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const stage = root.querySelector(".tmap-stage");
  const svg = root.querySelector(".tmap-arcs");
  if (!stage || !svg) return;
  const PINS = { newyork: [7, 35], paris: [5, 60], cannes: [6, 62], istanbul: [7, 69], dubai: [10, 78], abudhabi: [11, 77], singapore: [15, 94], sydney: [22, 110] };
  const ORDER = ["newyork", "paris", "cannes", "istanbul", "abudhabi", "singapore", "sydney"];
  const CITY = { newyork: "new york", paris: "paris", cannes: "cannes", istanbul: "istanbul", abudhabi: "abu dhabi", dubai: "dubai", singapore: "singapore", sydney: "sydney" };
  const home = PINS.dubai;
  const dFor = city => {
    const [r, c] = PINS[city];
    const x0 = home[1] + 0.5, y0 = home[0] + 0.5, x1 = c + 0.5, y1 = r + 0.5;
    const mx = (x0 + x1) / 2, my = Math.max(0.5, Math.min(y0, y1) - Math.max(1.2, Math.abs(x1 - x0) * 0.22));
    return `M${x0} ${y0} Q${mx} ${my} ${x1} ${y1}`;
  };
  const byD = {};
  svg.querySelectorAll("path").forEach(p => { byD[p.getAttribute("d")] = p; });
  const arcs = {};
  if (!ORDER.every(city => (arcs[city] = byD[dFor(city)]))) return;
  const pins = {};
  root.querySelectorAll(".pin").forEach(el => { pins[el.dataset.city] = el; });
  const live = document.createElement("div");
  live.className = "tmap-live";
  live.setAttribute("aria-hidden", "true");
  stage.appendChild(live);
  const tick = document.createElement("p");
  tick.className = "tmap-tick";
  stage.insertAdjacentElement("afterend", tick);
  const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#e8e8e8" d="M1.4 7.4 22.8 12 10.6 12Z"/><path fill="#8d8d8d" d="M1.4 16.6 22.8 12 10.6 12Z"/><path fill="#c4c4c4" d="M1.4 12 10.6 12 6.4 15.4Z"/></svg>';
  const dots = {}, lens = {}, phase = {}, DURS = {};
  ORDER.forEach((city, i) => {
    const [r, c] = PINS[city];
    DURS[city] = Math.max(1.7, Math.hypot(c - home[1], (r - home[0]) * 1.7) * 0.105);
    phase[city] = i / ORDER.length;
    const plane = document.createElement("span");
    plane.className = "plane";
    plane.innerHTML = PLANE;
    live.appendChild(plane);
    const trail = [plane];
    for (let n = 0; n < 2; n++) {
      const d = document.createElement("i");
      d.className = "blip";
      live.appendChild(d);
      trail.push(d);
    }
    dots[city] = trail;
  });
  let featured = ORDER[0], fi = 1, tourAcc = 0, locked = false, last = 0;
  const TOUR = 2.5;
  const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  function feature(city) {
    featured = city;
    ORDER.forEach(k => {
      arcs[k].classList.toggle("on", k === city);
      if (pins[k]) pins[k].classList.toggle("feat", k === city);
    });
    tick.hidden = false;
    tick.innerHTML = `# paper plane · dubai → <b>${esc(CITY[city])}</b>`;
  }
  function lock() {
    if (locked) return;
    locked = true;
    tick.hidden = true;
    Object.values(pins).forEach(el => el.classList.remove("feat"));
  }
  root.querySelectorAll(".pin").forEach(el => {
    el.addEventListener("mouseenter", lock);
    el.addEventListener("click", lock);
  });
  root.querySelectorAll(".tmap-cities button").forEach(b => b.addEventListener("click", lock));
  function selected() {
    const pin = root.querySelector(".pin.on");
    if (pin) return pin.dataset.city;
    const chip = root.querySelector('.tmap-cities button[aria-pressed="true"]');
    return chip ? chip.dataset.city : null;
  }
  function flash(el) {
    if (!el) return;
    el.classList.remove("arrive");
    void el.offsetWidth;
    el.classList.add("arrive");
    setTimeout(() => el.classList.remove("arrive"), 560);
  }
  function paint(focus) {
    const box = stage.getBoundingClientRect();
    if (!box.width) return;
    for (const city of ORDER) {
      const path = arcs[city];
      const len = lens[city] || (lens[city] = path.getTotalLength());
      const t = phase[city];
      const hot = focus === city || focus === "dubai";
      const edge = t < 0.05 ? t / 0.05 : t > 0.95 ? (1 - t) / 0.05 : 1;
      const dim = focus && focus !== "dubai" && city !== focus ? 0.4 : 1;
      const ctm = path.getScreenCTM();
      if (!ctm) continue;
      const at = u => {
        const pt = path.getPointAtLength(Math.max(0, Math.min(len, Math.max(0, Math.min(0.999, u)) * len)));
        return new DOMPoint(pt.x, pt.y).matrixTransform(ctm);
      };
      dots[city].forEach((dot, i) => {
        const u = t - [0, 0.06, 0.11][i] * (hot ? 1 : 0.65);
        if (u < 0) { dot.style.opacity = "0"; return; }
        const s = at(u);
        const x = s.x - box.left, y = s.y - box.top;
        if (i === 0) {
          const n = at(u + 1.4 / len);
          let ang = Math.atan2(n.y - s.y, n.x - s.x);
          if (!isFinite(ang)) ang = 0;
          ang += Math.sin(t * Math.PI * 5) * (hot ? 0.08 : 0.04);
          dot.classList.toggle("hot", hot);
          dot.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${(ang * 180 / Math.PI).toFixed(1)}deg)${Math.cos(ang) < 0 ? " scaleY(-1)" : ""}`;
        } else {
          dot.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        }
        dot.style.opacity = String(Math.max(0, edge * dim * (1 - i * 0.28)));
      });
    }
  }
  function frame(now) {
    try {
      if (!last) last = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const focus = locked ? selected() : featured;
      if (!locked) {
        tourAcc += dt;
        if (tourAcc >= TOUR) {
          tourAcc -= TOUR;
          feature(ORDER[fi % ORDER.length]);
          fi++;
        }
      }
      for (const city of ORDER) {
        const prev = phase[city];
        phase[city] = (phase[city] + dt / (DURS[city] * ((focus === city) ? 0.62 : 1))) % 1;
        if (prev > 0.9 && phase[city] < 0.12) flash(pins[city]);
      }
      paint(focus);
    } catch (e) {}
    requestAnimationFrame(frame);
  }
  feature(featured);
  requestAnimationFrame(frame);
})();;
(() => {
  // Fit the talks map to its column: draw at 12px, measure what the browser rendered, scale to fit.
  const root = document.getElementById("tmap");
  if (!root || !window.ResizeObserver) return;
  const stage = root.querySelector(".tmap-stage"), art = root.querySelector(".tmap-art");
  if (!stage || !art) return;
  stage.classList.add("fit");
  let last = "";
  function fit() {
    const w = art.offsetWidth, h = art.offsetHeight, avail = root.clientWidth;
    if (!w || !h || !avail) return;
    const key = w + "x" + h + "@" + avail;
    if (key === last) return;
    last = key;
    const s = Math.min(1, avail / w);
    stage.style.setProperty("--s", s.toFixed(4));
    stage.style.setProperty("--w", (w * s).toFixed(2) + "px");
    stage.style.setProperty("--h", (h * s).toFixed(2) + "px");
  }
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(root);
  ro.observe(art);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.__tmapFit = fit;
})();;
(() => {
  const root = document.getElementById("rfq");
  if (!root) return;
  const out = document.getElementById("rfq-out");
  const go = document.getElementById("rfq-go");
  const you = document.getElementById("rfq-you");
  const sr = document.getElementById("rfq-sr");
  const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX = 0.90; // the buyer's ceiling, $ per 1M tokens
  const PROMPTS = [
    { q: "what is canopyx?", a: "an RFQ market for AI inference: every request is auctioned, cleared, streamed back and settled on its own." },
    { q: "why second-price?", a: "the cheapest bid wins but is paid the runner-up's price, so every provider's best move is to bid its true cost." },
    { q: "what is x402?", a: "it puts HTTP's 402 Payment Required to work, so a client can pay per request in USDC without an account." },
  ];
  const PROVIDERS = ["gpu-fra-1", "gpu-sin-2", "gpu-dxb-1", "gpu-iad-3", "gpu-syd-1"];
  const SPIN = "|/-\\";
  let p = 0, busy = false, ran = false;

  root.querySelectorAll(".rfq-prompts button").forEach(b => b.addEventListener("click", () => {
    if (busy) return;
    p = +b.dataset.p;
    root.querySelectorAll(".rfq-prompts button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  }));

  const wait = ms => new Promise(r => setTimeout(r, CALM ? 0 : ms));
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const money = v => "$" + v.toFixed(2);
  const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const id = () => "rq_" + Math.random().toString(16).slice(2, 8);

  function line(html, cls = "") {
    const li = document.createElement("li");
    if (cls) li.className = cls;
    li.innerHTML = html;
    out.appendChild(li);
    return li;
  }
  async function type(el, html, speed = 9) {
    // Types the visible text of `html`, then swaps in the formatted markup.
    if (CALM) { el.innerHTML = html; return; }
    const tmp = document.createElement("span");
    tmp.innerHTML = html;
    const text = tmp.textContent;
    for (let i = 1; i <= text.length; i += 2) { el.textContent = text.slice(0, i); await wait(speed); }
    el.innerHTML = html;
  }
  async function scramble(el, final, ms = 320) {
    if (CALM) { el.textContent = final; return; }
    const end = performance.now() + ms;
    while (performance.now() < end) {
      el.textContent = "$0." + String(Math.floor(Math.random() * 80) + 10);
      await wait(45);
    }
    el.textContent = final;
  }

  async function run() {
    if (busy) return;
    busy = true; ran = true; go.disabled = true;
    out.innerHTML = ""; sr.textContent = "";
    const req = id(), prompt = PROMPTS[p];
    const mine = parseFloat(you.value);
    const bids = PROVIDERS.map(name => ({
      name, price: Math.round((0.22 + Math.random() * 0.6) * 100) / 100, ms: 250 + Math.floor(Math.random() * 850),
    }));
    if (mine > 0 && mine <= MAX) bids.push({ name: "you", price: Math.round(mine * 100) / 100, ms: 120, you: true });

    // 1. The request goes out.
    await type(line(""), `<span class="k">&gt;</span><b>${req}</b> &ldquo;${esc(prompt.q)}&rdquo; <span class="nw">&middot; max ${money(MAX)}/1M tok</span>`);
    if (mine > MAX) line(`<span class="k">you</span>bid ${money(mine)}, over the ${money(MAX)} max, so the router drops it`);

    // 2. Broadcast, with the auction window draining.
    const windowMs = Math.max(...bids.map(b => b.ms)) + 400;
    const bc = line(`<span class="k">window</span>broadcast &rarr; ${bids.length} providers<span class="rfq-window"><i></i></span><span class="rfq-left">${windowMs}ms</span>`);
    const drain = bc.querySelector(".rfq-window i"), left = bc.querySelector(".rfq-left");

    const holder = line("", "bids-li");
    const box = document.createElement("div");
    box.className = "rfq-bids";
    box.setAttribute("aria-hidden", "true");
    holder.appendChild(box);
    const rows = new Map();
    for (const b of bids) {
      const r = document.createElement("div");
      r.className = "rfq-bid-row waiting";
      r.innerHTML = `<span class="k">|</span><span class="n">${esc(b.name)}</span><span class="bw"><span class="bar"></span></span><span class="v">&middot;&middot;</span>`;
      box.appendChild(r);
      rows.set(b, r);
    }
    await frame();
    drain.style.transitionDuration = CALM ? "0ms" : windowMs + "ms";
    drain.style.width = "0%";

    let spin = 0;
    const t0 = performance.now();
    const ticker = CALM ? 0 : setInterval(() => {
      spin = (spin + 1) % SPIN.length;
      rows.forEach(r => { if (r.classList.contains("waiting")) r.querySelector(".k").textContent = SPIN[spin]; });
      left.textContent = Math.max(0, Math.round(windowMs - (performance.now() - t0))) + "ms";
    }, 70);

    // 3. Sealed bids land as they arrive.
    await Promise.all(bids.map(async b => {
      await wait(b.ms);
      const r = rows.get(b);
      r.classList.remove("waiting");
      r.classList.add("sealed", "land");
      r.querySelector(".k").textContent = "sealed";
      r.querySelector(".v").textContent = b.ms + "ms";
      r.querySelector(".bar").style.width = "100%";
    }));
    await wait(Math.max(0, windowMs - (performance.now() - t0)));
    clearInterval(ticker);
    left.textContent = "0ms";
    bc.innerHTML = `<span class="k">window</span>closed &middot; the router opens the bids`;
    await wait(250);

    // 4. Reveal: bars fall to their real price while the numbers settle.
    await Promise.all(bids.map(async b => {
      const r = rows.get(b);
      r.classList.remove("sealed", "land");
      r.querySelector(".k").textContent = "";
      r.querySelector(".bar").style.width = Math.round(b.price / MAX * 100) + "%";
      await scramble(r.querySelector(".v"), money(b.price));
    }));
    await wait(200);

    // 5. Sort by price, sliding each row to its place.
    const ranked = [...bids].sort((a, b) => a.price - b.price || a.ms - b.ms);
    const first = new Map([...rows].map(([b, r]) => [r, r.getBoundingClientRect().top]));
    ranked.forEach(b => box.appendChild(rows.get(b)));
    if (!CALM) {
      rows.forEach(r => {
        const dy = first.get(r) - r.getBoundingClientRect().top;
        r.style.transition = "none";
        r.style.transform = `translateY(${dy}px)`;
      });
      await frame();
      rows.forEach(r => { r.style.transition = "transform .5s cubic-bezier(.2,.8,.2,1)"; r.style.transform = ""; });
      await wait(520);
    }

    // 6. The cheapest wins and is paid the runner-up's price.
    const win = ranked[0], second = ranked[1];
    const wr = rows.get(win), sr2 = rows.get(second);
    wr.classList.add("win");
    wr.querySelector(".k").textContent = "cleared";
    sr2.classList.add("second", "pay");
    sr2.querySelector(".k").textContent = "price";
    ranked.slice(2).forEach(b => rows.get(b).classList.add("out"));
    line(win.you
      ? `<span class="k"></span><b>you</b> win at ${money(win.price)} and are paid ${money(second.price)}, the runner-up&rsquo;s price`
      : `<span class="k"></span><b>${esc(win.name)}</b> wins at ${money(win.price)} and is paid ${money(second.price)}, the runner-up&rsquo;s price`);
    await wait(700);

    // 7. Tokens stream back while the meter runs.
    const words = prompt.a.split(" ");
    const tokens = Math.round(words.length * 1.3);
    const s = line(`<span class="k">stream</span><span class="stream"></span><span class="cur"></span>`);
    const meter = line(`<span class="k">meter</span><span class="rfq-meter"><b>0</b> tok &middot; <b>$0.0000000</b></span>`);
    const target = s.querySelector(".stream"), [mt, mc] = meter.querySelectorAll("b");
    for (let i = 0; i < words.length; i++) {
      target.textContent += (i ? " " : "") + words[i];
      const t = Math.round((i + 1) * 1.3);
      mt.textContent = t;
      mc.textContent = "$" + (t * second.price / 1e6).toFixed(7);
      await wait(48 + Math.random() * 40);
    }
    s.querySelector(".cur").remove();
    mt.textContent = tokens;

    // 8. Settlement.
    const cost = tokens * second.price / 1e6;
    const rc = line("");
    await type(rc, `<span class="k">receipt</span>${req} &middot; ${esc(win.name)} &middot; <span class="nw">${tokens} tok &times; ${money(second.price)}/1M = <b>$${cost.toFixed(7)}</b></span> USDC over x402 &middot; simulated`, 6);
    await wait(120);
    const stamp = document.createElement("span");
    stamp.className = "rfq-stamp";
    stamp.textContent = "SETTLED";
    rc.appendChild(stamp);
    if (bids.some(b => b.you)) {
      const m = bids.find(b => b.you);
      await wait(250);
      line(win.you
        ? `<span class="k">you</span>won, and were paid ${money(second.price)}: more than your ${money(m.price)} bid. bidding your true cost was safe.`
        : `<span class="k">you</span>bid ${money(m.price)}; ${esc(win.name)} came in under you at ${money(win.price)}.`);
    }
    sr.textContent = `${win.you ? "You" : win.name} won at ${money(win.price)} and was paid ${money(second.price)}. Simulated receipt: ${tokens} tokens, $${cost.toFixed(7)} in USDC.`;
    busy = false; go.disabled = false;
  }

  go.addEventListener("click", run);
  you.addEventListener("keydown", e => { if (e.key === "Enter") run(); });
  // Run once on its own the first time it scrolls into view.
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting) && !ran) { io.disconnect(); run(); }
    }, { threshold: 0.6 });
    io.observe(root);
  }
  window.__rfq = { run, busy: () => busy };
})();;
(() => {
  const vd = document.getElementById("vd");
  if (!vd) return;
  const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, CALM ? 0 : ms));
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const fmt = n => n.toLocaleString("en-US");
  const $ = id => document.getElementById(id);

  /* ---------- tabs: click through or swipe ---------- */
  const track = vd.querySelector(".vd-track");
  const panes = [...track.children];
  const tabs = [...vd.querySelectorAll(".vd-tab")];
  const prev = vd.querySelector(".vd-prev"), next = vd.querySelector(".vd-next"), count = vd.querySelector(".vd-count");
  const shown = [];
  let cur = -1;
  const fit = () => { if (cur >= 0) track.style.height = panes[cur].offsetHeight + "px"; };
  function set(i) {
    if (i === cur) { fit(); return; }
    cur = i;
    tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(j === i)); t.tabIndex = j === i ? 0 : -1; });
    panes.forEach((p, j) => { p.inert = j !== i; });
    prev.disabled = i === 0;
    next.disabled = i === panes.length - 1;
    count.textContent = (i + 1) + "/" + panes.length;
    fit();
    shown.forEach(fn => fn(panes[i].id));
  }
  function go(i) {
    i = Math.max(0, Math.min(panes.length - 1, i));
    track.scrollTo({ left: panes[i].offsetLeft, behavior: CALM ? "auto" : "smooth" });
    set(i);
  }
  let settle = 0;
  track.addEventListener("scroll", () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      let best = 0;
      panes.forEach((p, j) => { if (Math.abs(p.offsetLeft - track.scrollLeft) < Math.abs(panes[best].offsetLeft - track.scrollLeft)) best = j; });
      set(best);
    }, 120);
  }, { passive: true });
  tabs.forEach((t, j) => t.addEventListener("click", () => go(j)));
  vd.querySelector(".vd-tabs").addEventListener("keydown", e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(cur + (e.key === "ArrowRight" ? 1 : -1));
    tabs[cur].focus();
  });
  prev.addEventListener("click", () => go(cur - 1));
  next.addEventListener("click", () => go(cur + 1));
  if ("ResizeObserver" in window) { const ro = new ResizeObserver(fit); panes.forEach(p => ro.observe(p)); }
  addEventListener("resize", () => { if (cur >= 0) track.scrollLeft = panes[cur].offsetLeft; fit(); });

  /* ---------- synx: a file window and a map of storage cities ---------- */
  const sx = $("synx"), ring = $("sx-ring"), lines = $("sx-lines"), core = $("sx-core");
  const list = $("sx-list"), meta = $("sx-meta"), openBtn = $("sx-open"), fileIn = $("sx-file");
  const subtle = window.crypto && crypto.subtle;
  const CITIES = ["lon", "fra", "dxb", "sgp", "syd", "tyo", "sao", "nyc"];
  const N = CITIES.length;
  const homes = i => [i, (i + 3) % N]; // two copies, never in the same city
  const POS = CITIES.map((_, j) => {
    const a = (-90 + j * 360 / N) * Math.PI / 180;
    return { x: 50 + 41 * Math.cos(a), y: 50 + 40 * Math.sin(a) };
  });
  const MID = { x: 50, y: 50 };
  const off = new Set();
  let sel = -1, busy = false, ran = false, hold = false, holdTok = 0;
  const holdFor = ms => { // keep the centre message up; the newest hold wins
    const id = ++holdTok;
    hold = true;
    if (ms) setTimeout(() => { if (holdTok === id && !busy) { hold = false; paint(); } }, ms);
  };
  const files = [
    { name: "pitch-deck.pdf", size: 184320 },
    { name: "holiday.jpg", size: 412672 },
    { name: "notes.txt", text: "synx demo. this file was made in your browser and never leaves it.\n".repeat(90) },
  ];
  files.forEach(f => { if (f.text) f.size = new TextEncoder().encode(f.text).length; });

  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  const short = h => h.slice(0, 8) + "\u2026" + h.slice(-6);
  const size = n => n < 1024 ? n + " B" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB";
  const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const txSig = () => Array.from(crypto.getRandomValues(new Uint8Array(88)), b => B58[b % 58]).join("");
  function bytesOf(f) {
    if (f.text) return new TextEncoder().encode(f.text);
    const b = new Uint8Array(f.size);
    for (let o = 0; o < f.size; o += 65536) crypto.getRandomValues(b.subarray(o, Math.min(f.size, o + 65536)));
    return b;
  }

  lines.innerHTML = POS.map(p => `<line x1="50" y1="50" x2="${p.x.toFixed(2)}" y2="${p.y.toFixed(2)}"></line>`).join("");
  const lineEls = [...lines.querySelectorAll("line")];
  const cityEls = CITIES.map((c, j) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sx-city";
    b.style.left = POS[j].x + "%";
    b.style.top = POS[j].y + "%";
    b.innerHTML = `<span class="nm">${c}</span><span class="sh"></span>`;
    b.addEventListener("click", () => {
      if (busy) return;
      off.has(j) ? off.delete(j) : off.add(j);
      hold = false;
      paint();
    });
    ring.appendChild(b);
    return b;
  });

  function health(f) {
    // fewest live copies of any shard, and the first shard with none
    let least = 2;
    const gone = [];
    for (let i = 0; i < N; i++) {
      const live = homes(i).filter(j => !off.has(j)).length;
      if (live < least) least = live;
      if (live === 0) gone.push(i + 1);
    }
    return { least, gone, lost: gone.length ? gone[0] - 1 : -1 };
  }
  function status(f) {
    if (f.busy) return ["", f.busy];
    if (!f.up) return ["", "\u2191 upload"];
    const h = health(f);
    if (h.gone.length) return ["bad", h.gone.length === 1 ? "\u2715 shard " + h.gone[0] + " lost" : "\u2715 " + h.gone.length + " shards lost"];
    if (h.least === 1) return ["warn", "! 1 copy left"];
    return ["ok", "\u2713 2 copies"];
  }
  function paint() {
    list.innerHTML = "";
    files.forEach((f, i) => {
      const [cls, txt] = status(f);
      const li = document.createElement("li");
      li.innerHTML = `<button type="button" class="sx-row" aria-pressed="${i === sel}"><span class="ic">&#9636;</span>` +
        `<span class="nm">${esc(f.name)}</span><span class="sz">${size(f.size)}</span><span class="st ${cls}">${txt}</span></button>`;
      li.firstChild.addEventListener("click", () => pick(i));
      list.appendChild(li);
    });
    $("sx-count").textContent = files.length + " files";
    const f = files[sel];
    cityEls.forEach((b, j) => {
      const down = off.has(j);
      b.classList.toggle("off", down);
      b.setAttribute("aria-pressed", String(down));
      b.setAttribute("aria-label", CITIES[j] + (down ? ", offline. Press to bring back." : ", online. Press to take offline."));
      lineEls[j].classList.toggle("off", down);
      const sh = b.querySelector(".sh");
      const want = f && f.up ? [j, (j - 3 + N) % N].sort((a, b) => a - b) : [];
      const have = [...sh.children].map(e => +e.dataset.s);
      if (want.join() !== have.join() && !(f && f.busy)) sh.innerHTML = want.map(s => `<i data-s="${s}">${s + 1}</i>`).join("");
    });
    openBtn.disabled = busy || !f || !f.up;
    if (f && f.up && !f.busy && !hold) {
      const h = health(f);
      setCore(f.name, h.gone.length ? `${h.gone.length === 1 ? "shard" : "shards"} ${h.gone.join(", ")}: no live copy` : off.size ? `${N - off.size} of ${N} cities up` : `on ${N} cities`, h.gone.length ? "bad" : "");
    }
    if (f && !f.busy) {
      meta.innerHTML = f.up
        ? `<span class="nw">sha256 ${short(f.digest)}</span> &middot; <span class="nw">key on this device</span> &middot; <span class="nw">solana tx ${f.tx.slice(0, 5)}&hellip;${f.tx.slice(-4)} (simulated)</span>` + (f.saved ? ` &middot; <a href="${f.saved}" download="${esc(f.name)}">save restored copy</a>` : "")
        : "not on synx yet. press it to upload.";
    }
  }
  function setCore(name, txt, cls = "", progress = -1) {
    core.className = "sx-core" + (cls ? " " + cls : "");
    core.querySelector("b").textContent = name;
    core.querySelector(".tx").textContent = txt;
    core.querySelector(".pr i").style.width = progress < 0 ? "0" : Math.round(progress * 100) + "%";
    core.querySelector(".pr").style.visibility = progress < 0 ? "hidden" : "visible";
  }
  function fly(from, to, label) {
    if (CALM) return Promise.resolve();
    const s = document.createElement("span");
    s.className = "sx-fly";
    s.textContent = label;
    s.style.left = from.x + "%";
    s.style.top = from.y + "%";
    ring.appendChild(s);
    void s.offsetWidth;
    s.style.left = to.x + "%";
    s.style.top = to.y + "%";
    return new Promise(r => setTimeout(() => { s.remove(); r(); }, 580));
  }
  function lock(on) {
    busy = on;
    sx.querySelector(".sx-own").disabled = on;
    paint();
  }

  async function pick(i) {
    if (busy) return;
    sel = i;
    hold = false;
    if (!files[i].up) return upload(i);
    paint();
  }
  async function upload(i) {
    const f = files[i];
    if (!subtle) { meta.textContent = "this demo needs a secure (https) page for the browser's crypto."; return; }
    ran = true;
    sel = i;
    f.busy = "hashing";
    lock(true);
    const name = f.name;
    const bytes = f.bytes || bytesOf(f);
    delete f.bytes;
    setCore(name, "hashing", "", 0.1);
    meta.textContent = "sha256 \u2026";
    f.digest = hex(await subtle.digest("SHA-256", bytes));
    meta.textContent = "sha256 " + short(f.digest);
    await wait(350);
    f.busy = "encrypting"; paint();
    setCore(name, "encrypting with your key", "", 0.3);
    f.key = await subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    f.iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv: f.iv }, f.key, bytes));
    await wait(450);
    const per = Math.ceil(ct.length / N);
    f.shards = Array.from({ length: N }, (_, s) => ct.slice(s * per, Math.min(ct.length, (s + 1) * per)));
    f.sums = await Promise.all(f.shards.map(s => subtle.digest("SHA-256", s).then(hex)));
    cityEls.forEach(b => { b.querySelector(".sh").innerHTML = ""; });
    let placed = 0;
    setCore(name, "spreading 0/16", "", 0.4);
    const trips = [];
    for (let s = 0; s < N; s++) {
      for (const j of homes(s)) {
        trips.push((async () => {
          await wait((s * 2 + (j === s ? 0 : 1)) * 75);
          lineEls[j].classList.add("hot");
          await fly(MID, POS[j], s + 1);
          lineEls[j].classList.remove("hot");
          const sh = cityEls[j].querySelector(".sh");
          sh.insertAdjacentHTML("beforeend", `<i data-s="${s}">${s + 1}</i>`);
          [...sh.children].sort((a, b) => a.dataset.s - b.dataset.s).forEach(c => sh.appendChild(c));
          placed++;
          f.busy = `syncing ${placed}/16`;
          setCore(name, `spreading ${placed}/16`, "", 0.4 + 0.5 * placed / 16);
          const row = list.children[i];
          if (row) row.querySelector(".st").textContent = f.busy;
        })());
      }
    }
    await Promise.all(trips);
    f.tx = txSig();
    setCore(name, "recording on solana", "", 0.95);
    await wait(450);
    f.up = true;
    delete f.busy;
    setCore(name, `on ${N} cities \u2713`, "done", 1);
    holdFor(1800);
    lock(false);
  }
  async function open() {
    const f = files[sel];
    if (!f || !f.up || busy) return;
    holdFor(0);
    lock(true);
    const h = health(f);
    if (h.gone.length) {
      const one = h.gone.length === 1;
      const both = homes(h.lost).map(j => CITIES[j]).join(" and ");
      setCore(f.name, one ? `\u2715 shard ${h.gone[0]}: ${both} both down` : `\u2715 shards ${h.gone.join(", ")}: no copy up`, "bad");
      meta.innerHTML = `can't open: every shard lives in two cities, and ${one ? `shard ${h.gone[0]}'s two are` : `shards ${h.gone.join(" and ")} each have both`} offline. real networks keep more copies.`;
      busy = false; sx.querySelector(".sx-own").disabled = false; openBtn.disabled = false;
      return;
    }
    if (f.saved) { URL.revokeObjectURL(f.saved); delete f.saved; }
    const parts = [];
    let got = 0;
    setCore(f.name, `fetching 0/${N}`, "", 0);
    await Promise.all(Array.from({ length: N }, (_, s) => (async () => {
      const from = homes(s).find(j => !off.has(j));
      await wait(s * 110);
      const chip = cityEls[from].querySelector(`.sh i[data-s="${s}"]`);
      chip && chip.classList.add("hot");
      lineEls[from].classList.add("hot");
      await fly(POS[from], MID, s + 1);
      lineEls[from].classList.remove("hot");
      chip && chip.classList.remove("hot");
      if (hex(await subtle.digest("SHA-256", f.shards[s])) !== f.sums[s]) throw new Error("shard check failed");
      parts[s] = f.shards[s];
      got++;
      setCore(f.name, `fetching ${got}/${N} \u00b7 from ${CITIES[from]}`, "", got / N * 0.8);
    })()));
    const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
    let o = 0;
    for (const p of parts) { all.set(p, o); o += p.length; }
    setCore(f.name, "decrypting", "", 0.9);
    const plain = await subtle.decrypt({ name: "AES-GCM", iv: f.iv }, f.key, all);
    const again = hex(await subtle.digest("SHA-256", plain));
    await wait(300);
    const ok = again === f.digest;
    setCore(f.name, ok ? "opened \u2713 matches solana" : "hash mismatch", ok ? "done" : "bad", 1);
    if (f.own && ok) f.saved = URL.createObjectURL(new Blob([plain]));
    busy = false;
    sx.querySelector(".sx-own").disabled = false;
    paint();
    meta.innerHTML = `opened ${size(plain.byteLength)}${off.size ? ` with ${off.size} of ${N} cities down` : " from all 8 cities"} &middot; sha256 ${short(again)} ${ok ? "= the solana record" : "&ne; record"}` +
      (f.saved ? ` &middot; <a href="${f.saved}" download="${esc(f.name)}">save restored copy</a>` : "");
    holdFor(2600);
  }
  async function takeFile(file) {
    if (!file || busy) return;
    if (file.size > 25 * 1048576) { meta.textContent = `${file.name} is ${size(file.size)}. try something under 25 MB.`; return; }
    const f = { name: file.name.length > 40 ? file.name.slice(0, 37) + "\u2026" : file.name, size: file.size, own: true, bytes: new Uint8Array(await file.arrayBuffer()) };
    files.push(f);
    if (files.length > 6) files.splice(3, 1);
    upload(files.indexOf(f));
  }
  sx.querySelector(".sx-own").addEventListener("click", () => fileIn.click());
  fileIn.addEventListener("change", () => { takeFile(fileIn.files[0]); fileIn.value = ""; });
  sx.addEventListener("dragover", e => { e.preventDefault(); sx.classList.add("over"); });
  sx.addEventListener("dragleave", e => { if (!sx.contains(e.relatedTarget)) sx.classList.remove("over"); });
  sx.addEventListener("drop", e => { e.preventDefault(); sx.classList.remove("over"); takeFile(e.dataTransfer.files[0]); });
  openBtn.addEventListener("click", open);
  shown.push(id => { if (id === "synx" && !ran) upload(0); });
  meta.textContent = "press a file to upload it, or drop your own here.";
  paint();

  /* ---------- stake city: stake bar over a moving chain ---------- */
  const sc = $("stake"), bar = $("sc-bar"), under = $("sc-under"), chain = $("sc-chain"), rail = $("sc-rail");
  const foot = $("sc-foot"), msg = $("sc-msg"), playBtn = $("sc-play"), delBtn = $("sc-del"), plugBtn = $("sc-plug");
  const VALS = [
    { n: "stake-city", s: 120, me: true }, { n: "fra-1", s: 360 }, { n: "nyc-1", s: 320 }, { n: "tyo-1", s: 280 },
    { n: "ams-1", s: 260 }, { n: "sgp-1", s: 240 }, { n: "sao-1", s: 220 }, { n: "syd-1", s: 200 },
  ]; // thousands of SOL
  VALS.forEach(v => { v.on = true; v.cr = 0; });
  const ME = VALS[0];
  const EPOCH = 64, GROUPS = EPOCH / 4, SLOT_MS = 400, CAP = 1200, GAP = 14;
  let slot = 0, epoch = 0, sched = [], pending = 0, timer = 0, paused = CALM, seen = false, active = false;
  let missed = 0, skipped = 0, stalled = false;
  const blocks = [];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const total = () => VALS.reduce((a, v) => a + v.s, 0);
  const pct = s => (s / total() * 100).toFixed(1) + "%";
  const segs = VALS.map(v => { const d = document.createElement("div"); d.className = "sc-seg" + (v.me ? " me" : ""); d.textContent = v.n; bar.appendChild(d); return d; });
  const say = html => { msg.innerHTML = html; msg.classList.remove("new"); void msg.offsetWidth; msg.classList.add("new"); };
  const visible = () => (innerWidth <= 640 ? 3 : 6);

  function schedule(first) {
    const t = total();
    const want = VALS.map(v => ({ v, q: v.s / t * GROUPS }));
    want.forEach(w => { w.k = Math.floor(w.q); });
    let left = GROUPS - want.reduce((a, w) => a + w.k, 0);
    [...want].sort((a, b) => (b.q - b.k) - (a.q - a.k)).forEach(w => { if (left > 0) { w.k++; left--; } });
    sched = [];
    want.forEach(w => { for (let i = 0; i < w.k; i++) sched.push(w.v); });
    for (let i = sched.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [sched[i], sched[j]] = [sched[j], sched[i]]; }
    if (first) { const at = sched.indexOf(ME); if (at >= 0) [sched[at], sched[12]] = [sched[12], sched[at]]; }
  }
  function newEpoch(quiet) {
    epoch++;
    const add = pending;
    if (pending) { ME.s += pending; pending = 0; }
    schedule(epoch === 1);
    const mine = sched.filter(v => v === ME).length * 4;
    if (!quiet) say(add
      ? `epoch ${epoch}: your ${add}k SOL is live. stake-city now holds ${pct(ME.s)} and leads <b>${mine} of ${EPOCH}</b> slots.`
      : `epoch ${epoch}: stake-city holds ${pct(ME.s)} of stake and leads <b>${mine} of ${EPOCH}</b> slots.`);
  }
  function tick(quiet) {
    const k = slot % EPOCH;
    if (k === 0) newEpoch(quiet);
    const leader = sched[Math.floor(k / 4)];
    const b = { n: slot, leader, st: leader.on ? "p" : "x", voted: new Set(), v: 0 };
    blocks.push(b);
    if (blocks.length > 80) blocks.shift();
    if (b.st === "x") {
      if (leader === ME) skipped++;
      const before = blocks[blocks.length - 2];
      if (!quiet && !(before && before.leader === leader && before.st === "x")) say(`slot ${fmt(slot)}: ${leader.n} should lead but it's offline. <b>no block.</b>`);
    }
    const t = total();
    const on = VALS.reduce((a, v) => a + (v.on ? v.s : 0), 0) / t;
    for (const o of blocks) {
      if (o.st !== "p" || o === b) continue;
      const age = slot - o.n;
      VALS.forEach((v, vi) => { if (v.on && !o.voted.has(vi) && (age >= 2 || rnd() < 0.7)) o.voted.add(vi); });
      o.v = [...o.voted].reduce((a, vi) => a + VALS[vi].s, 0) / t;
      if (o.v >= 2 / 3) {
        o.st = "c";
        o.voted.forEach(vi => VALS[vi].cr++);
        if (!ME.on) missed++;
      }
    }
    if (on < 2 / 3) {
      if (!stalled && !quiet) say(`only ${(on * 100).toFixed(0)}% of stake is voting. <b>nothing can confirm</b> until 2/3 is back.`);
      stalled = true;
    } else stalled = false;
    slot++;
    if (!quiet) render(true);
  }
  function tileHtml(o) {
    const words = o.st === "x" ? "skipped" : o.st === "c" ? "confirmed" : `voting ${Math.round(o.v * 100)}%`;
    return `<span class="sl">#${fmt(o.n)}</span><span class="ld">${o.leader.n}</span>` +
      `<span class="vt">${VALS.map((_, vi) => `<i${o.voted.has(vi) ? ' class="on"' : ""}></i>`).join("")}</span><span class="ss">${words}</span>`;
  }
  function paintTile(o) {
    o.el.className = "sc-tile " + o.st + (o.leader === ME ? " me" : "");
    o.el.innerHTML = tileHtml(o);
  }
  function sizeTiles() {
    const n = visible();
    const w = Math.max(60, (chain.clientWidth - (n - 1) * GAP) / n);
    rail.querySelectorAll(".sc-tile").forEach(t => { t.style.width = w + "px"; });
    return w;
  }
  function build() {
    rail.innerHTML = "";
    blocks.forEach(o => { delete o.el; });
    blocks.slice(-visible()).forEach(o => { o.el = document.createElement("div"); paintTile(o); rail.appendChild(o.el); });
    sizeTiles();
  }
  function render(fresh) {
    const n = visible();
    const newest = blocks[blocks.length - 1];
    if (fresh && newest && !newest.el) {
      newest.el = document.createElement("div");
      rail.appendChild(newest.el);
      paintTile(newest);
      const w = sizeTiles();
      while (rail.children.length > n) {
        const gone = blocks.find(o => o.el === rail.firstElementChild);
        if (gone) delete gone.el;
        rail.firstElementChild.remove();
      }
      if (!CALM) {
        rail.style.transition = "none";
        rail.style.transform = `translateX(${w + GAP}px)`;
        void rail.offsetWidth;
        rail.style.transition = "transform .3s cubic-bezier(.2,.8,.2,1)";
        rail.style.transform = "translateX(0)";
      }
    }
    blocks.forEach(o => { if (o.el) paintTile(o); });
    const t = total();
    const lead = newest ? newest.leader : null;
    VALS.forEach((v, i) => {
      segs[i].style.width = `calc(${(v.s / t * 100).toFixed(3)}% - 2px)`;
      segs[i].className = "sc-seg" + (v.me ? " me" : "") + (v === lead && newest.st !== "x" ? " lead" : "") + (v.on ? "" : " off");
      const room = v.s / t * bar.clientWidth - 14;
      segs[i].textContent = room >= v.n.length * 6.8 ? v.n : v.me ? "" : v.n.split("-")[0];
    });
    under.innerHTML = `<span><b>stake-city</b> ${pct(ME.s)} &middot; ${fmt(ME.s)}k SOL${pending ? ` &middot; +${pending}k next epoch` : ""}</span>` +
      `<span>leader <b>${lead ? lead.n : ""}</b>${newest && newest.st === "x" ? " (offline)" : ""}</span>`;
    const k = (slot - 1) % EPOCH;
    let deep = 0, final = null;
    for (let i = blocks.length - 1; i >= 0; i--) { if (blocks[i].st === "x") continue; if (deep === 32) { final = blocks[i]; break; } deep++; }
    foot.innerHTML = `<span>epoch <b>${epoch}</b> &middot; slot <b>${fmt(slot - 1)}</b> &middot; ${k + 1}/${EPOCH}</span>` +
      `<span>final up to <b>#${final ? fmt(final.n) : "&ndash;"}</b> (32 blocks back)</span>` +
      `<span>stake-city: votes missed <b>${fmt(missed)}</b> &middot; slots skipped <b>${fmt(skipped)}</b></span>`;
  }
  function sync() {
    const run = active && seen && !paused && document.visibilityState === "visible";
    if (run && !timer) timer = setInterval(() => tick(false), SLOT_MS);
    if (!run && timer) { clearInterval(timer); timer = 0; }
  }
  playBtn.addEventListener("click", () => {
    paused = !paused;
    playBtn.textContent = paused ? "run \u25b8" : "pause";
    if (!paused && !timer) tick(false);
    sync();
  });
  delBtn.addEventListener("click", () => {
    if (ME.s + pending >= CAP) return;
    pending += 200;
    if (ME.s + pending >= CAP) delBtn.disabled = true;
    say(`you delegated 200k SOL to stake-city. it counts from the next epoch, and <b>the SOL stays yours</b>.`);
    render(false);
  });
  plugBtn.addEventListener("click", () => {
    ME.on = !ME.on;
    plugBtn.setAttribute("aria-pressed", String(!ME.on));
    plugBtn.textContent = ME.on ? "unplug stake-city" : "plug stake-city back in";
    say(ME.on ? "stake-city is back and voting." : "stake-city is offline: its votes stop and its leader slots will be skipped. <b>the job is staying up.</b>");
    render(false);
  });
  for (let i = 0; i < 44; i++) tick(true);
  build();
  render(false);
  say(`epoch 1: stake-city holds ${pct(ME.s)} of stake and leads <b>${sched.filter(v => v === ME).length * 4} of ${EPOCH}</b> slots.`);
  if (CALM) playBtn.textContent = "run \u25b8";
  addEventListener("resize", () => { build(); render(false); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => { seen = es.some(e => e.isIntersecting); sync(); }, { threshold: 0.25 }).observe(sc);
  } else seen = true;
  document.addEventListener("visibilitychange", sync);
  shown.push(id => { active = id === "stake"; if (active) { build(); render(false); } sync(); });

  set(0);
  window.__vd = { go, cur: () => cur };
  window.__sx = { pick, open, busy: () => busy, toggle: j => cityEls[j].click(), files: () => files.map(f => ({ name: f.name, up: !!f.up, st: status(f)[1] })) };
  window.__sc = { tick: () => tick(false), state: () => ({ slot, epoch, me: ME.s, on: ME.on, pending, running: !!timer, missed, skipped, tiles: rail.children.length }) };
})();;
(() => {
  window.__lj = window.__lj || {};
  __lj.cmds = __lj.cmds || {};

  const HIST_KEY = "lj-prompt-hist";
  const ORDER = ["help", "whoami", "ls", "roles", "ventures", "companies", "media", "talks", "contact", "canopyx", "synx", "stake", "play", "linkedin", "x", "github", "clear", "history", "echo", "date", "sudo", "exit", "keys"];
  const JUMPS = { r: ["roles", "#roles"], v: ["ventures", "#companies"], m: ["media", "#media"], t: ["talks", "#tmap"], c: ["contact", "#contact"] };
  const DEMOS = { canopyx: "vt-0", synx: "vt-1", stake: "vt-2" };
  const SECTIONS = [["#roles", "roles"], ["#partners", "partners"], ["#run", "run"], ["#companies", "ventures"], ["#media", "media"], ["#tmap", "talks"], ["#contact", "contact"]];
  const KEYS = [
    ["/", "focus the prompt"],
    ["j / k", "next / previous item"],
    ["g then", "r roles \u00b7 v ventures \u00b7 m media \u00b7 t talks \u00b7 c contact"],
    ["?", "toggle this list"],
    ["esc", "close, or blur the prompt"],
    ["tab", "complete a command"],
    ["up / down", "command history"],
  ];

  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scrollBehavior = () => {
    if (reduce()) return "auto";
    return getComputedStyle(document.documentElement).scrollBehavior === "smooth" ? "smooth" : "auto";
  };
  const headerHeight = () => {
    const h = document.querySelector("header.bar");
    return (h && h.getBoundingClientRect().height) || 50;
  };
  function releasePromptFocus() {
    const a = document.activeElement;
    if (a && root.contains(a) && a.blur) a.blur();
  }
  function scrollStart(el) {
    if (!el) return;
    releasePromptFocus();
    const top = window.scrollY + el.getBoundingClientRect().top - headerHeight();
    window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() });
  }
  function scrollCenter(el) {
    if (!el) return;
    const head = headerHeight();
    const rect = el.getBoundingClientRect();
    const view = Math.max(0, window.innerHeight - head);
    const top = window.scrollY + rect.top - head - Math.max(0, (view - rect.height) / 2);
    window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() });
  }
  function tokenize(line) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(line))) out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]);
    return out;
  }
  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function cityButtons() { return [...document.querySelectorAll("#tmap .tmap-cities button[data-city]")]; }
  function cityLabel(btn) {
    let s = "";
    btn.childNodes.forEach(n => { if (n.nodeType === 3) s += n.textContent; });
    return s.replace(/\s+/g, " ").trim().toLowerCase();
  }
  function matchCities(q) {
    const nq = norm(q);
    if (!nq) return [];
    const scored = cityButtons().map(b => {
      const id = norm(b.dataset.city);
      const label = norm(cityLabel(b));
      let score = 0;
      if (id === nq || label === nq) score = 3;
      else if (id.startsWith(nq) || label.startsWith(nq)) score = 2;
      else if (nq.length >= 3 && (id.includes(nq) || label.includes(nq))) score = 1;
      return { b, score };
    }).filter(x => x.score);
    if (!scored.length) return [];
    const best = Math.max.apply(null, scored.map(x => x.score));
    return scored.filter(x => x.score === best).map(x => x.b);
  }
  function findLink(kind) {
    const links = [...document.querySelectorAll("#contact .links a")];
    if (kind === "linkedin") return links.find(a => /linkedin\.com/i.test(a.href));
    if (kind === "github") return links.find(a => /github\.com/i.test(a.href));
    return links.find(a => /(?:^https?:\/\/(?:www\.)?)(?:x|twitter)\.com\//i.test(a.href));
  }
  function typingTarget(t) {
    if (!t || !t.closest) return false;
    if (t.isContentEditable) return true;
    return !!t.closest("input, textarea, select, [contenteditable]");
  }
  function bootOn() {
    const box = document.getElementById("ljb");
    return !!(box && !box.classList.contains("off"));
  }

  const block = document.querySelector(".screen > .block");
  const roles = document.getElementById("roles");
  if (!block || !roles || document.querySelector(".lj-prompt")) return;

  const root = document.createElement("div");
  root.className = "lj-x lj-prompt";
  const row = document.createElement("div");
  row.className = "lj-x lj-row";
  const ps = document.createElement("span");
  ps.className = "lj-x lj-ps";
  const bold = document.createElement("b");
  bold.className = "lj-x";
  bold.textContent = "luke";
  ps.appendChild(bold);
  ps.appendChild(document.createTextNode("@judges:~"));
  const dol = document.createElement("span");
  dol.className = "lj-x lj-dol";
  dol.textContent = "$";
  ps.appendChild(dol);
  const input = document.createElement("input");
  input.className = "lj-x lj-in";
  input.type = "text";
  input.placeholder = "type help";
  input.setAttribute("aria-label", "command prompt");
  input.setAttribute("autocomplete", "off");
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocorrect", "off");
  input.setAttribute("spellcheck", "false");
  input.setAttribute("enterkeyhint", "go");
  input.spellcheck = false;
  const log = document.createElement("ol");
  log.className = "lj-x lj-log";
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  log.setAttribute("aria-relevant", "additions");
  log.setAttribute("aria-label", "command output");
  const chips = document.createElement("div");
  chips.className = "lj-x lj-chips";
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "commands");
  ["help", "roles", "ventures", "talks", "contact"].forEach(name => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "lj-x";
    b.textContent = name;
    b.addEventListener("click", () => runLine(name));
    chips.appendChild(b);
  });
  row.appendChild(ps);
  row.appendChild(input);
  root.appendChild(row);
  root.appendChild(log);
  root.appendChild(chips);
  block.insertAdjacentElement("afterend", root);


  const MAX = 64;
  function addLine(text, cls) {
    const li = document.createElement("li");
    li.className = cls ? "lj-x " + cls : "lj-x";
    li.textContent = text;
    log.appendChild(li);
  }
  function trim() {
    while (log.children.length > MAX) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }
  function print(text) {
    let s = text == null ? "" : String(text);
    if (s.endsWith("\n")) s = s.slice(0, -1);
    s.split("\n").forEach(line => addLine(line, ""));
    trim();
  }
  function echoCmd(line) {
    addLine("luke@judges:~$ " + line, "lj-cmd");
    trim();
  }

  function jump(label, sel) {
    const el = document.querySelector(sel);
    if (!el) { print("not found: " + label); return; }
    print("ok \u00b7 " + label);
    scrollStart(el);
  }
  function whoamiRun(args, print) {
    const h1 = document.querySelector("h1");
    let name = "";
    if (h1) {
      name = [...h1.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(" ");
      name = name.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    }
    const comment = document.querySelector(".block > .comment");
    const line = comment ? comment.textContent.replace(/\s+/g, " ").trim() : "";
    print([name, line].filter(Boolean).join(" \u2014 "));
  }
  function lsRun(args, print) {
    const rows = SECTIONS.filter(([sel]) => document.querySelector(sel));
    const w = rows.reduce((m, [, name]) => Math.max(m, name.length), 0);
    rows.forEach(([sel, name]) => {
      const el = document.querySelector(sel);
      const h = el.querySelector(":scope > h2");
      const label = h ? h.textContent.replace(/\s+/g, " ").trim().toLowerCase() : name;
      print(name.padEnd(w) + "  " + label);
    });
  }
  function names() {
    const have = Object.keys(__lj.cmds);
    const known = ORDER.filter(n => have.includes(n));
    const extra = have.filter(n => !ORDER.includes(n)).sort();
    return known.concat(extra);
  }
  function helpRun(args, print) {
    const list = names();
    const w = list.reduce((m, n) => Math.max(m, n.length), 0);
    list.forEach(n => {
      const cmd = __lj.cmds[n];
      print(n.padEnd(w) + "  " + ((cmd && cmd.help) || ""));
    });
  }
  function talksRun(args, print) {
    const tmap = document.getElementById("tmap");
    if (!tmap) { print("not found: talks"); return; }
    const q = args.join(" ").trim();
    if (!q) { print("ok \u00b7 talks"); scrollStart(tmap); return; }
    const hits = matchCities(q);
    if (!hits.length) {
      print("no such place: " + q + " \u00b7 " + cityButtons().map(b => cityLabel(b) || b.dataset.city).join(" "));
      return;
    }
    if (hits.length > 1) {
      print("which place? " + hits.map(b => cityLabel(b) || b.dataset.city).join(" "));
      return;
    }
    const btn = hits[0];
    btn.click();
    if (btn.getAttribute("aria-pressed") !== "true") {
      const pin = document.querySelector('#tmap .pin[data-city="' + btn.dataset.city + '"]');
      if (pin) pin.click();
    }
    print("ok \u00b7 talks \u00b7 " + (cityLabel(btn) || btn.dataset.city));
    scrollStart(tmap);
  }
  function demoRun(tabId, label) {
    const btn = document.getElementById(tabId);
    const vd = document.getElementById("vd");
    if (btn) btn.click();
    if (btn && btn.getAttribute("aria-selected") !== "true" && window.__vd && typeof __vd.go === "function") {
      __vd.go(tabId === "vt-0" ? 0 : tabId === "vt-1" ? 1 : 2);
    }
    print("ok \u00b7 " + label);
    if (vd) scrollStart(vd);
  }
  function playRun() {
    const run = document.getElementById("run");
    const game = document.getElementById("game");
    print("ok \u00b7 runner");
    if (run) scrollStart(run);
    if (game && game.focus) game.focus({ preventScroll: true });
  }
  function openSocial(kind) {
    const a = findLink(kind);
    if (!a) { print("not found: " + kind); return; }
    window.open(a.href, "_blank", "noopener,noreferrer");
    print("ok \u00b7 " + kind);
  }
  function clearRun() { log.replaceChildren(); }
  function historyRun(args, print) {
    if (!hist.length) { print("no history"); return; }
    hist.forEach((line, i) => print(String(i + 1).padStart(3) + "  " + line));
  }
  function echoRun(args, print) { print(args.join(" ")); }
  function dateRun(args, print) { print(new Date().toString().toLowerCase()); }
  function sudoRun() { print("luke is not in the sudoers file. this incident will be reported."); }
  function exitRun() {
    print("no logout. the way out is contact.");
    const el = document.getElementById("contact");
    if (el) scrollStart(el);
  }

  let keysEl = null;
  function closeKeys() {
    if (keysEl) { keysEl.remove(); keysEl = null; }
  }
  function openKeys() {
    if (keysEl) return;
    const overlay = document.createElement("div");
    overlay.className = "lj-x lj-keys";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "keyboard shortcuts");
    const box = document.createElement("div");
    box.className = "lj-x lj-keys-box";
    const h = document.createElement("p");
    h.className = "lj-x lj-keys-h";
    h.textContent = "keys";
    const ul = document.createElement("ul");
    ul.className = "lj-x";
    KEYS.forEach(([k, v]) => {
      const li = document.createElement("li");
      li.className = "lj-x";
      const kk = document.createElement("span");
      kk.className = "lj-x lj-k";
      kk.textContent = k;
      const vv = document.createElement("span");
      vv.className = "lj-x";
      vv.textContent = v;
      li.appendChild(kk);
      li.appendChild(vv);
      ul.appendChild(li);
    });
    const f = document.createElement("p");
    f.className = "lj-x lj-keys-f";
    f.textContent = "esc or click outside to close";
    box.appendChild(h);
    box.appendChild(ul);
    box.appendChild(f);
    overlay.appendChild(box);
    overlay.addEventListener("click", e => { if (e.target === overlay) closeKeys(); });
    document.body.appendChild(overlay);
    keysEl = overlay;
  }
  function toggleKeys() { if (keysEl) closeKeys(); else openKeys(); }
  function keysRun() { openKeys(); print("ok \u00b7 keys"); }

  const BUILT = [
    ["help", "list commands", helpRun],
    ["whoami", "who this page is", whoamiRun],
    ["ls", "list sections", lsRun],
    ["roles", "jump to roles", () => jump("roles", "#roles")],
    ["ventures", "jump to ventures", () => jump("ventures", "#companies")],
    ["companies", "alias of ventures", () => jump("ventures", "#companies")],
    ["media", "jump to media", () => jump("media", "#media")],
    ["talks", "talks map, optional city", talksRun],
    ["contact", "jump to contact", () => jump("contact", "#contact")],
    ["canopyx", "open the canopyx demo", () => demoRun(DEMOS.canopyx, "canopyx")],
    ["synx", "open the synx demo", () => demoRun(DEMOS.synx, "synx")],
    ["stake", "open the stake city demo", () => demoRun(DEMOS.stake, "stake")],
    ["play", "focus the career runner", playRun],
    ["linkedin", "open linkedin", () => openSocial("linkedin")],
    ["x", "open x", () => openSocial("x")],
    ["github", "open github", () => openSocial("github")],
    ["clear", "clear this log", clearRun],
    ["history", "show command history", historyRun],
    ["echo", "print arguments", echoRun],
    ["date", "print the date", dateRun],
    ["sudo", "not permitted", sudoRun],
    ["exit", "there is no logout", exitRun],
    ["keys", "show keyboard shortcuts", keysRun],
  ];
  BUILT.forEach(([name, help, run]) => { __lj.cmds[name] = { help, run }; });

  let hist = [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(HIST_KEY) || "[]");
    if (Array.isArray(saved)) hist = saved.filter(x => typeof x === "string").slice(-50);
  } catch (e) { hist = []; }
  let histIdx = hist.length;
  let draft = "";
  function pushHist(line) {
    if (hist[hist.length - 1] !== line) hist.push(line);
    if (hist.length > 50) hist = hist.slice(-50);
    histIdx = hist.length;
    draft = "";
    try { sessionStorage.setItem(HIST_KEY, JSON.stringify(hist)); } catch (e) {}
  }

  function runLine(line) {
    const raw = String(line == null ? "" : line).replace(/^\s+/, "").replace(/\s+$/, "");
    if (!raw) return;
    echoCmd(raw);
    pushHist(raw);
    const args = tokenize(raw);
    const name = args[0];
    const cmd = __lj.cmds[name];
    if (!cmd || typeof cmd.run !== "function") {
      print("command not found: " + name + " \u00b7 try help");
      return;
    }
    try { cmd.run(args.slice(1), print); }
    catch (err) { print("error: " + (err && err.message ? err.message : err)); }
  }

  function complete() {
    const v = input.value;
    const pos = input.selectionStart == null ? v.length : input.selectionStart;
    const before = v.slice(0, pos);
    const after = v.slice(pos);
    const lead = (before.match(/^\s*/) || [""])[0];
    const rest = before.slice(lead.length);
    const endsSpace = rest === "" || /\s$/.test(rest);
    const parts = rest.trim() ? rest.trim().split(/\s+/) : [];
    let prefix, prior;
    if (endsSpace) { prior = parts; prefix = ""; }
    else { prefix = parts.pop() || ""; prior = parts; }
    let cands = [];
    if (prior.length === 0) {
      const p = prefix.toLowerCase();
      cands = names().filter(n => n.startsWith(p));
    } else if (prior.length === 1 && prior[0] === "talks") {
      const p = norm(prefix);
      cands = cityButtons().map(b => b.dataset.city).filter(id => !p || id.startsWith(p) || norm(id).startsWith(p));
    } else return;
    cands = [...new Set(cands)];
    if (!cands.length) return;
    if (cands.length === 1) {
      const done = lead + prior.concat(cands[0]).join(" ") + " ";
      input.value = done + after.replace(/^\s+/, "");
      input.setSelectionRange(done.length, done.length);
      return;
    }
    let common = cands[0];
    cands.forEach(c => {
      let i = 0;
      while (i < common.length && i < c.length && common[i] === c[i]) i++;
      common = common.slice(0, i);
    });
    if (common.length > prefix.length) {
      const done = lead + prior.concat(common).join(" ");
      input.value = done + after;
      input.setSelectionRange(done.length, done.length);
    }
    print(cands.join("  "));
  }

  input.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      const v = input.value;
      input.value = "";
      histIdx = hist.length;
      draft = "";
      runLine(v);
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      complete();
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!hist.length) return;
      if (histIdx === hist.length) draft = input.value;
      if (histIdx > 0) histIdx--;
      input.value = hist[histIdx] || "";
      input.setSelectionRange(input.value.length, input.value.length);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx >= hist.length) return;
      histIdx++;
      input.value = histIdx >= hist.length ? draft : (hist[histIdx] || "");
      input.setSelectionRange(input.value.length, input.value.length);
      return;
    }
    if (e.key === "Escape" || e.key === "Esc") {
      e.preventDefault();
      input.blur();
    }
  });

  let hi = -1;
  let gAt = 0;
  function items() {
    return [
      ...document.querySelectorAll("#roles article.entry"),
      ...document.querySelectorAll("#companies article.entry"),
      ...document.querySelectorAll("#media ul.press li"),
    ];
  }
  function move(dir) {
    const list = items();
    if (!list.length) return;
    list.forEach(el => el.classList.remove("lj-hi"));
    if (hi < 0 || hi >= list.length) hi = dir > 0 ? 0 : list.length - 1;
    else hi = Math.max(0, Math.min(list.length - 1, hi + dir));
    const el = list[hi];
    el.classList.add("lj-hi");
    scrollCenter(el);
  }

  addEventListener("keydown", e => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.shiftKey && e.key !== "?") return;
    if (bootOn()) return;
    const esc = e.key === "Escape" || e.key === "Esc";
    if (keysEl && (esc || e.key === "?")) {
      e.preventDefault();
      closeKeys();
      return;
    }
    if (typingTarget(e.target)) return;
    if (keysEl) return;
    if (gAt && Date.now() - gAt < 1000 && JUMPS[e.key]) {
      gAt = 0;
      e.preventDefault();
      jump(JUMPS[e.key][0], JUMPS[e.key][1]);
      return;
    }
    if (e.key !== "g") gAt = 0;
    if (e.key === "g") { gAt = Date.now(); return; }
    if (e.key === "j") { e.preventDefault(); move(1); return; }
    if (e.key === "k") { e.preventDefault(); move(-1); return; }
    if (e.key === "/") { e.preventDefault(); input.focus(); return; }
    if (e.key === "?") { e.preventDefault(); toggleKeys(); }
  });

  __lj.prompt = {
    focus() { input.focus(); },
    exec(line) { runLine(line); },
  };
})();;
/* lj-xic */
(() => {
  const EMAIL = "lukejudges" + "@" + "gmail.com";
  const SERVERS = ["wss://xrplcluster.com", "wss://s1.ripple.com", "wss://s2.ripple.com"];
  const RIPPLE_EPOCH = 946684800;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const lj = (window.__lj = window.__lj || {});
  lj.cmds = lj.cmds || {};
  if (lj.xic) return;
  lj.xic = true;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    n.className = "lj-x" + (cls ? " " + cls : "");
    if (text != null) n.textContent = text;
    return n;
  }
  function commas(n) {
    return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function hostOf(url) {
    return String(url || "").replace(/^wss:\/\//, "").replace(/\/$/, "");
  }
  function hiddenNow() {
    return document.visibilityState === "hidden" || !!document.hidden;
  }
  function ageLabel(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    if (sec < 60) return sec.toFixed(1) + "s ago";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    if (m < 60) return m + "m " + String(s).padStart(2, "0") + "s ago";
    const h = Math.floor(m / 60);
    return h + "h " + String(m % 60).padStart(2, "0") + "m ago";
  }

  const boot = document.querySelector(".boot");
  const val = el("span", "ok", "connecting\u2026");
  val.id = "lj-xrpl";
  if (boot) {
    const line = el("p");
    line.append("xrpl" + " " + "\u00a0".repeat(8), val);
    boot.appendChild(line);
  }

  let mode = "connecting";
  let state = null;
  let ws = null;
  let gen = 0;
  let si = 0;
  let fails = 0;
  let backoff = 3000;
  let retry = 0;
  let tick = 0;

  function ageSec() {
    if (!state || typeof state.time !== "number") return 0;
    return Date.now() / 1000 - (state.time + RIPPLE_EPOCH);
  }
  function bootText() {
    if (mode === "offline") return "offline";
    if (!state || typeof state.index !== "number") return "connecting\u2026";
    let s = "ledger\u00a0#" + commas(state.index);
    if (typeof state.txns === "number") s += " \u00b7 " + state.txns + "\u00a0txns";
    s += " \u00b7 closed\u00a0" + ageLabel(ageSec()).replace(/ /g, "\u00a0");
    return s;
  }
  function commandLine() {
    if (mode === "offline" || !state || typeof state.index !== "number") {
      return mode === "offline" ? "xrpl offline" : "xrpl connecting\u2026";
    }
    const parts = ["ledger #" + commas(state.index)];
    if (typeof state.txns === "number") parts.push(state.txns + " txns");
    parts.push("closed " + ageLabel(ageSec()));
    if (typeof state.fee === "number") parts.push("fee " + state.fee + " drops");
    if (state.server) parts.push(hostOf(state.server));
    return parts.join(" \u00b7 ");
  }
  function paint() {
    if (!val.isConnected) return;
    const next = bootText();
    if (val.textContent !== next) val.textContent = next;
    val.dataset.state = mode === "live" && state ? "live" : mode;
  }
  function blink() {
    if (reduce || !val.isConnected) return;
    val.classList.remove("lj-xic-blink");
    void val.offsetWidth;
    val.classList.add("lj-xic-blink");
  }
  function take(src, server) {
    if (!src || typeof src.ledger_index !== "number" || typeof src.ledger_time !== "number") return false;
    const next = {
      index: src.ledger_index,
      time: src.ledger_time,
      txns: typeof src.txn_count === "number" ? src.txn_count : (state && state.index === src.ledger_index ? state.txns : null),
      fee: typeof src.fee_base === "number" ? src.fee_base : (state ? state.fee : null),
      reserve: typeof src.reserve_base === "number" ? src.reserve_base : (state ? state.reserve : null),
      server: server
    };
    const changed = !state || state.index !== next.index;
    state = next;
    mode = "live";
    fails = 0;
    backoff = 3000;
    if (changed) blink();
    paint();
    document.dispatchEvent(new CustomEvent("lj:ledger", { detail: {
      index: next.index, txns: next.txns, hash: src.ledger_hash || null, live: src.type === "ledgerClosed" } }));
    return true;
  }
  function hangup() {
    gen++;
    if (retry) clearTimeout(retry);
    retry = 0;
    if (!ws) return;
    const s = ws;
    ws = null;
    s.onopen = s.onmessage = s.onerror = s.onclose = null;
    try { s.close(); } catch (e) {}
  }
  function later(ms) {
    if (retry) clearTimeout(retry);
    retry = setTimeout(connect, ms);
  }
  function onFail() {
    fails++;
    si = (si + 1) % SERVERS.length;
    if (fails >= SERVERS.length) {
      mode = "offline";
      paint();
      const wait = backoff;
      backoff = Math.min(backoff * 2, 30000);
      fails = 0;
      si = 0;
      later(wait);
      return;
    }
    later(450);
  }
  function connect() {
    if (hiddenNow()) return;
    if (typeof WebSocket !== "function") {
      mode = "offline";
      paint();
      return;
    }
    hangup();
    const my = ++gen;
    const url = SERVERS[si];
    if (!state) { mode = "connecting"; paint(); }
    let sock;
    try { sock = new WebSocket(url); }
    catch (e) { if (my === gen) onFail(); return; }
    ws = sock;
    let got = false;
    const kill = setTimeout(() => { try { sock.close(); } catch (e) {} }, 8000);
    sock.onopen = () => {
      if (my !== gen) { try { sock.close(); } catch (e) {} return; }
      try { sock.send(JSON.stringify({ command: "subscribe", streams: ["ledger"] })); }
      catch (e) {}
    };
    sock.onmessage = (ev) => {
      if (my !== gen) return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg && typeof msg.id === "string" && msg.id.indexOf("lj-bf-") === 0) {
        const L = msg.result && msg.result.ledger;
        if (L) document.dispatchEvent(new CustomEvent("lj:ledger-old", { detail: {
          index: +L.ledger_index, hash: L.ledger_hash || null,
          txns: Array.isArray(L.transactions) ? L.transactions.length : null } }));
        return;
      }
      if (msg && (msg.status === "error" || msg.error)) {
        try { sock.close(); } catch (e) {}
        return;
      }
      const src = msg && msg.type === "ledgerClosed" ? msg : (msg && msg.result) || null;
      if (take(src, url)) {
        got = true;
        clearTimeout(kill);
        if (msg.type !== "ledgerClosed" && typeof src.ledger_index === "number") {
          for (let k = 0; k <= 4; k++) {
            try { sock.send(JSON.stringify({ id: "lj-bf-" + k, command: "ledger", ledger_index: src.ledger_index - k, transactions: true })); }
            catch (e) {}
          }
        }
      }
    };
    sock.onerror = () => {};
    sock.onclose = () => {
      clearTimeout(kill);
      if (my !== gen) return;
      if (ws === sock) ws = null;
      if (hiddenNow()) return;
      if (got) later(700);
      else onFail();
    };
  }
  function startTick() {
    if (tick) return;
    tick = setInterval(() => { if (!hiddenNow()) paint(); }, 100);
  }
  function stopTick() {
    if (tick) clearInterval(tick);
    tick = 0;
  }
  function onVis() {
    if (hiddenNow()) {
      stopTick();
      hangup();
    } else {
      startTick();
      fails = 0;
      backoff = 3000;
      connect();
    }
  }
  document.addEventListener("visibilitychange", onVis);
  if (!hiddenNow()) {
    startTick();
    connect();
  }
  paint();

  lj.xrpl = {
    line: () => (val.isConnected ? val.textContent : ""),
    command: commandLine,
    connected: () => !!(ws && ws.readyState === 1),
    readyState: () => (ws ? ws.readyState : 3),
    snapshot: () => state ? {
      index: state.index,
      txns: state.txns,
      fee: state.fee,
      reserve: state.reserve,
      server: state.server,
      age: ageSec(),
      mode: mode
    } : { mode: mode }
  };

  const footer = document.getElementById("contact");
  const emailP = footer && footer.querySelector("h2 + p");
  const inviteBtn = el("button", null, "$ invite luke");
  const cvBtn = el("button", null, "$ cv --print");
  inviteBtn.type = "button";
  cvBtn.type = "button";
  inviteBtn.setAttribute("aria-expanded", "false");
  inviteBtn.setAttribute("aria-pressed", "false");
  const row = el("div", "lj-xic-row");
  row.append(inviteBtn, cvBtn);
  const form = el("form", "lj-xic-form");
  form.hidden = true;
  form.noValidate = true;
  form.setAttribute("autocomplete", "off");
  function field(name, label, opts) {
    opts = opts || {};
    const lab = el("label");
    const input = el("input");
    input.name = name;
    input.type = opts.type || "text";
    input.autocomplete = opts.auto || "off";
    input.spellcheck = false;
    if (opts.required) {
      input.required = true;
      input.setAttribute("aria-required", "true");
    }
    if (opts.placeholder) input.placeholder = opts.placeholder;
    if (opts.inputmode) input.inputMode = opts.inputmode;
    lab.append(el("span", "lj-xic-k", label), input);
    return lab;
  }
  form.append(
    field("event", "event:", { required: true }),
    field("city", "city:"),
    field("date", "date:"),
    field("audience", "audience:", { placeholder: "size / type" }),
    field("topic", "topic:"),
    field("name", "your name:", { auto: "name" }),
    field("email", "your email:", { type: "email", auto: "email", inputmode: "email" })
  );
  const actions = el("div", "lj-xic-actions");
  const composeBtn = el("button", "lj-xic-primary", "compose email");
  const copyBtn = el("button", null, "copy");
  const cancelBtn = el("button", null, "cancel");
  composeBtn.type = "button";
  copyBtn.type = "button";
  cancelBtn.type = "button";
  actions.append(composeBtn, copyBtn, cancelBtn);
  const note = el("p", "lj-xic-note");
  note.setAttribute("aria-live", "polite");
  form.append(actions, note);
  if (emailP) {
    emailP.insertAdjacentElement("afterend", row);
    row.insertAdjacentElement("afterend", form);
  }

  function valOf(name) {
    const n = form.querySelector('[name="' + name + '"]');
    return n ? n.value.trim() : "";
  }
  function draft() {
    const event = valOf("event");
    if (!event) return null;
    const city = valOf("city");
    const date = valOf("date");
    const subject = "Speaking invite: " + [event, city, date].filter(Boolean).join(", ");
    const body = [
      "event: " + event,
      "city: " + city,
      "date: " + date,
      "audience: " + valOf("audience"),
      "topic: " + valOf("topic"),
      "name: " + valOf("name"),
      "email: " + valOf("email")
    ].join("\r\n");
    const text = "To: " + EMAIL + "\r\nSubject: " + subject + "\r\n\r\n" + body;
    const url = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    return { subject: subject, body: body, text: text, url: url };
  }
  function say(msg) { note.textContent = msg || ""; }
  function openForm() {
    form.hidden = false;
    inviteBtn.setAttribute("aria-expanded", "true");
    inviteBtn.setAttribute("aria-pressed", "true");
    try {
      form.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    } catch (e) {
      form.scrollIntoView();
    }
    const first = form.querySelector("input");
    if (first) first.focus();
  }
  function closeForm() {
    form.hidden = true;
    inviteBtn.setAttribute("aria-expanded", "false");
    inviteBtn.setAttribute("aria-pressed", "false");
    say("");
  }
  function goCompose() {
    const d = draft();
    if (!d) {
      say("event is required");
      const first = form.querySelector('[name="event"]');
      if (first) first.focus();
      return null;
    }
    say("");
    return d.url;
  }
  inviteBtn.addEventListener("click", () => {
    if (form.hidden) openForm();
    else closeForm();
  });
  cvBtn.addEventListener("click", () => { window.print(); });
  cancelBtn.addEventListener("click", () => {
    closeForm();
    inviteBtn.focus();
  });
  composeBtn.addEventListener("click", () => {
    const url = goCompose();
    if (url) location.href = url;
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const url = goCompose();
    if (url) location.href = url;
  });
  copyBtn.addEventListener("click", async () => {
    const d = draft();
    if (!d) {
      say("event is required");
      const first = form.querySelector('[name="event"]');
      if (first) first.focus();
      return;
    }
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(d.text);
        ok = true;
      }
    } catch (e) { ok = false; }
    if (!ok) {
      const ta = el("textarea");
      ta.value = d.text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { ok = !!document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
    }
    lj.invite.lastCopied = ok ? d.text : "";
    say(ok ? "copied" : "copy failed");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || form.hidden) return;
    const t = e.target && e.target.nodeType === 1 ? e.target : document.activeElement;
    if (form.contains(t) || t === inviteBtn || form.contains(document.activeElement)) {
      e.preventDefault();
      closeForm();
      inviteBtn.focus();
    }
  });
  form.addEventListener("input", () => { if (note.textContent === "event is required") say(""); });

  lj.invite = {
    open: openForm,
    close: closeForm,
    compose: () => {
      const d = draft();
      return d ? d.url : null;
    },
    text: () => {
      const d = draft();
      return d ? d.text : null;
    },
    lastCopied: ""
  };

  function sayLine(print, text) {
    if (typeof print === "function") print(text);
  }
  lj.cmds.xrpl = {
    help: "print the live xrp ledger",
    run(args, print) { sayLine(print, commandLine()); }
  };
  lj.cmds.ledger = {
    help: "alias of xrpl",
    run(args, print) { lj.cmds.xrpl.run(args, print); }
  };
  lj.cmds.invite = {
    help: "open the speaking invite form",
    run(args, print) {
      openForm();
      sayLine(print, "invite: form open");
    }
  };
  lj.cmds.cv = {
    help: "print this page as a cv",
    run(args, print) {
      sayLine(print, "cv: printing");
      window.print();
    }
  };
  lj.cmds.print = {
    help: "alias of cv",
    run(args, print) { lj.cmds.cv.run(args, print); }
  };
})();;
(() => {
  const API = String(window.LJ_API || "/api").replace(/\/$/, "");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const footer = document.getElementById("contact");
  const fine = footer && footer.querySelector("p.fine");
  window.__lj = window.__lj || {};
  __lj.cmds = __lj.cmds || {};

  const el = (tag, cls) => {
    const node = document.createElement(tag);
    node.className = cls ? "lj-x " + cls : "lj-x";
    return node;
  };
  const say = (print, line) => { if (typeof print === "function") print(String(line)); };

  let entries = [];
  let count = null;
  let online = true;
  let expanded = false;
  let openedAt = 0;
  const SHOW = 8;

  const root = el("div", "lj-guest");
  root.id = "lj-guest";
  const top = el("div", "lj-top");
  const sig = el("span", "lj-sig");
  sig.textContent = "$";
  top.append(sig, document.createTextNode(" guestbook"));
  const list = el("div", "lj-list");
  const actions = el("div", "lj-actions");
  const more = el("button", "");
  more.type = "button";
  more.hidden = true;
  more.textContent = "more";
  const signBtn = el("button", "");
  signBtn.type = "button";
  signBtn.setAttribute("aria-expanded", "false");
  const signSig = el("span", "lj-sig");
  signSig.textContent = "$";
  signBtn.append(signSig, document.createTextNode(" sign --guestbook"));
  actions.append(more, signBtn);

  const form = el("form", "lj-form");
  form.hidden = true;
  form.noValidate = true;
  form.setAttribute("autocomplete", "off");
  const nameField = el("label", "lj-field");
  const nameLab = el("span", "");
  nameLab.textContent = "name";
  const nameInput = el("input", "");
  nameInput.type = "text";
  nameInput.maxLength = 32;
  nameInput.required = true;
  nameInput.autocomplete = "name";
  nameInput.setAttribute("aria-label", "name");
  nameField.append(nameLab, nameInput);
  const msgField = el("label", "lj-field");
  const msgLab = el("span", "");
  const msgWord = el("span", "");
  msgWord.textContent = "message";
  const left = el("span", "lj-left");
  left.textContent = "140";
  msgLab.append(msgWord, left);
  const msgInput = el("textarea", "");
  msgInput.maxLength = 140;
  msgInput.required = true;
  msgInput.rows = 3;
  msgInput.setAttribute("aria-label", "message");
  msgField.append(msgLab, msgInput);
  const hp = el("input", "lj-hp");
  hp.type = "text";
  hp.name = "lj_hp";
  hp.tabIndex = -1;
  hp.autocomplete = "off";
  hp.setAttribute("aria-hidden", "true");
  const submit = el("button", "primary");
  submit.type = "submit";
  submit.textContent = "sign";
  submit.style.marginTop = "8px";
  const note = el("p", "lj-note");
  note.hidden = true;
  note.setAttribute("role", "status");
  form.append(nameField, msgField, hp, submit, note);

  const countline = el("p", "lj-countline");
  const vlabel = el("span", "");
  vlabel.textContent = "you are visitor";
  const odo = el("span", "lj-odo");
  odo.setAttribute("role", "img");
  odo.setAttribute("aria-label", "visitor count");
  if (reduce) odo.classList.add("lj-calm");
  const cells = [];
  for (let i = 0; i < 7; i++) {
    const cell = el("span", "lj-cell");
    cell.setAttribute("aria-hidden", "true");
    const reel = el("span", "lj-reel");
    reel.style.setProperty("--i", String(6 - i));
    for (let n = 0; n < 10; n++) {
      const digit = el("span", "");
      digit.textContent = String(n);
      reel.appendChild(digit);
    }
    cell.appendChild(reel);
    cells.push(cell);
    odo.appendChild(cell);
  }
  countline.append(vlabel, odo);
  root.append(top, list, actions, form, countline);
  if (footer && fine) footer.insertBefore(root, fine);

  function paint(n) {
    const shown = Math.max(0, Math.min(9999999, n | 0));
    const s = String(shown).padStart(7, "0");
    odo.setAttribute("aria-label", "visitor " + shown);
    cells.forEach((cell, i) => {
      cell.firstChild.style.setProperty("--n", s.charAt(i));
      cell.dataset.d = s.charAt(i);
    });
  }
  function showNote(text, bad) {
    note.textContent = text || "";
    note.hidden = !text;
    note.classList.toggle("bad", !!bad);
  }
  function render() {
    list.replaceChildren();
    if (!online) {
      const off = el("p", "lj-off");
      off.textContent = "guestbook offline";
      list.appendChild(off);
      actions.hidden = true;
      countline.hidden = true;
      return;
    }
    actions.hidden = false;
    const shown = expanded ? entries : entries.slice(0, SHOW);
    if (!shown.length) {
      const empty = el("p", "lj-empty");
      empty.textContent = "# no entries yet \u00b7 be the first to sign";
      list.appendChild(empty);
    }
    shown.forEach((entry) => {
      const row = el("p", "lj-row");
      const date = el("span", "lj-date");
      date.textContent = entry.date || "";
      const name = el("span", "lj-name");
      name.textContent = entry.name || "";
      const message = el("span", "lj-msg");
      message.textContent = entry.msg || "";
      row.append(date, document.createTextNode("  "), name, document.createTextNode("  "), message);
      list.appendChild(row);
    });
    more.hidden = entries.length <= SHOW;
    more.textContent = expanded ? "less" : "more";
  }
  function openForm() {
    if (!footer || !fine) return;
    if (form.hidden) openedAt = Date.now();
    form.hidden = false;
    signBtn.setAttribute("aria-expanded", "true");
    root.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    nameInput.focus();
  }
  more.addEventListener("click", () => { expanded = !expanded; render(); });
  signBtn.addEventListener("click", () => {
    if (form.hidden) openForm();
    else {
      form.hidden = true;
      signBtn.setAttribute("aria-expanded", "false");
    }
  });
  msgInput.addEventListener("input", () => {
    left.textContent = String(140 - msgInput.value.length);
  });
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const name = nameInput.value.trim();
    const msg = msgInput.value.trim();
    if (!name || !msg) { showNote("check name and message", true); return; }
    if (!openedAt) openedAt = Date.now();
    submit.disabled = true;
    showNote("", false);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    fetch(API + "/guestbook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      signal: ctrl.signal,
      body: JSON.stringify({ name: name, msg: msg, hp: hp.value, t: Date.now() - openedAt })
    }).then((res) => res.json().catch(() => ({})).then((data) => ({ res: res, data: data })))
      .then(({ res, data }) => {
        if (res.status === 202) {
          showNote("thanks, it will show once luke approves it.", false);
          nameInput.value = "";
          msgInput.value = "";
          left.textContent = "140";
          return;
        }
        if (res.status === 429) { showNote("slow down", true); return; }
        if (data && data.error === "no links please") { showNote("no links please", true); return; }
        showNote((data && data.error) || "could not sign", true);
      })
      .catch(() => showNote("guestbook offline", true))
      .finally(() => { clearTimeout(timer); submit.disabled = false; });
  });

  function fetchJSON(path, opts) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    return fetch(API + path, Object.assign({ cache: "no-store", signal: ctrl.signal }, opts || {}))
      .finally(() => clearTimeout(timer))
      .then((res) => res.json().catch(() => ({})).then((data) => {
        if (!res.ok) throw new Error("bad");
        return data;
      }));
  }
  function loadGuest() {
    return fetchJSON("/guestbook").then((data) => {
      if (!data || !Array.isArray(data.entries)) throw new Error("bad");
      entries = data.entries;
      online = true;
      render();
    }).catch(() => { online = false; entries = []; render(); });
  }
  function loadCount() {
    let method = "GET";
    try { if (sessionStorage.getItem("lj-visit") !== "1") method = "POST"; } catch (e) { method = "GET"; }
    return fetchJSON("/visit", { method: method }).then((data) => {
      if (!data || typeof data.count !== "number") throw new Error("bad");
      count = data.count;
      try { if (method === "POST") sessionStorage.setItem("lj-visit", "1"); } catch (e) {}
      if (!online) { countline.hidden = true; return; }
      countline.hidden = false;
      if (reduce) paint(count);
      else requestAnimationFrame(() => requestAnimationFrame(() => paint(count)));
    }).catch(() => { countline.hidden = true; });
  }
  const ready = footer && fine ? Promise.all([loadGuest(), loadCount()]) : Promise.resolve().then(() => { online = false; });

  __lj.cmds.guestbook = {
    help: "scroll to the guestbook and print the newest entries",
    run(args, print) {
      ready.then(() => {
        if (footer && fine) root.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
        if (!online) { say(print, "guestbook offline"); return; }
        const top3 = entries.slice(0, 3);
        if (!top3.length) { say(print, "# no entries yet \u00b7 be the first to sign"); return; }
        top3.forEach((entry) => say(print, entry.date + "  " + entry.name + "  " + entry.msg));
      }).catch(() => say(print, "guestbook offline"));
    }
  };
  __lj.cmds.sign = {
    help: "open the guestbook sign form",
    run(args, print) {
      openForm();
      say(print, "$ sign --guestbook");
    }
  };
  __lj.cmds.visitors = {
    help: "print the visitor count",
    run(args, print) {
      ready.then(() => { say(print, count == null ? "unavailable" : String(count)); })
        .catch(() => say(print, "unavailable"));
    }
  };
  window.__ljGuest = {
    count: () => count,
    entries: () => entries.slice(),
    online: () => online,
    open: openForm
  };
})();;
(() => {
  // One-line live chain for the xrpl boot line: #<newest ledger> [hash]-[hash]-...-[open].
  // Data comes from the lj-xic socket: "lj:ledger" (subscribe answer + every ledgerClosed)
  // and "lj:ledger-old" (backfilled recent ledgers). Hashes are the real ledger hashes.
  const val = document.getElementById("lj-xrpl");
  if (!val) return;
  const line = val.closest("p");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BW = 6, STEP = BW + 1;                 // "[ABCD]" + "-"
  const MAXN = 5;
  const commas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const HEX = "0123456789ABCDEF";
  const scramble = () => { let s = ""; for (let i = 0; i < 4; i++) s += HEX[(Math.random() * 16) | 0]; return s; };
  const mk = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const wrap = mk("span", "lj-x xch-v");
  const xc = mk("span", "lj-x xc");
  xc.setAttribute("aria-hidden", "true");
  const num = mk("span", "xc-n", "connecting\u2026");
  const tx = mk("span", "xc-t", "");
  const win = mk("span", "xc-win"), row = mk("span", "xc-row");
  win.appendChild(row);
  xc.append(num, tx, win);
  val.replaceWith(wrap);
  wrap.append(val, xc);
  val.classList.add("xch-sr");

  const known = new Map();   // ledger index -> { txns, hash }
  let head = 0, n = MAXN, busy = false, dirty = false, openedAt = performance.now();
  const secs = () => { const s = Math.max(0, (performance.now() - openedAt) / 1000); return (s < 10 ? s.toFixed(1) + "s" : Math.min(99, Math.round(s)) + "s ").slice(0, 4); };

  function fill(b, i, open) {
    const d = known.get(i);
    const hx = open ? secs() : (d && d.hash ? d.hash.slice(0, 4).toUpperCase() : "\u00b7\u00b7\u00b7\u00b7");
    b.textContent = "";
    b.append(mk("span", "br", "["), mk("span", "hx", hx), mk("span", "br", "]"));
    b.title = open ? "ledger #" + commas(i) + " \u00b7 open " + secs() : "ledger #" + commas(i) + (d && d.txns != null ? " \u00b7 " + d.txns + " txns" : "");
  }
  function blockEl(i, open) { const b = mk("span", "xc-b" + (open ? " open" : "")); b.dataset.i = i; fill(b, i, open); return b; }
  const dash = () => mk("span", "xc-d", "-");

  function size() {
    // fit n blocks in the value column; if even 3 won't fit beside the number, put the chain on the next line
    const probe = mk("span", "", "0000000000");
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
    line.appendChild(probe);
    const ch = probe.getBoundingClientRect().width / 10;
    probe.remove();
    const valueW = line.clientWidth - 13 * ch;
    const cols = valueW / ch;
    const PRE = 26;   // "#108,364,990 \u00b7 265 txns "
    const inline = cols >= PRE + 3 * STEP - 1;
    xc.classList.toggle("wrap", !inline);
    const room = inline ? cols - PRE : cols;
    const next = Math.max(2, Math.min(MAXN, Math.floor((room + 1) / STEP)));
    win.style.width = (next * STEP - 1) + "ch";
    if (next !== n) { n = next; render(); }
  }

  function render() {
    if (busy) { dirty = true; return; }
    row.classList.remove("go");
    row.style.transition = "none";
    row.style.transform = "";
    row.textContent = "";
    if (!head) return;
    for (let i = head - (n - 2); i <= head; i++) row.append(blockEl(i, false), dash());
    row.append(blockEl(head + 1, true));
  }

  function advance() {
    const open = row.lastElementChild;
    if (!open || +open.dataset.i !== head || reduce) return render();
    busy = true;
    open.classList.remove("open");
    fill(open, head, false);
    open.classList.add("seal");
    setTimeout(() => open.classList.remove("seal"), 650);
    row.append(dash(), blockEl(head + 1, true));
    if (row.querySelectorAll(".xc-b").length <= n) { busy = false; return; }
    void row.offsetWidth;
    row.style.transition = "";
    row.classList.add("go");
    row.style.transform = "translateX(-" + STEP + "ch)";
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      row.classList.remove("go");
      row.style.transition = "none";
      row.firstElementChild && row.firstElementChild.remove();
      row.firstElementChild && row.firstElementChild.remove();
      row.style.transform = "";
      busy = false;
      if (dirty) { dirty = false; render(); }
    };
    row.addEventListener("transitionend", end, { once: true });
    setTimeout(end, 700);
  }

  function setTx() {
    const d = known.get(head);
    tx.textContent = head ? " \u00b7 " + (d && d.txns != null ? d.txns : "\u2026") + " txns" : "";
  }
  function setNum() {
    num.textContent = head ? "#" + commas(head) : "connecting\u2026";
    setTx();
    if (!reduce && head) { num.classList.remove("tick"); void num.offsetWidth; num.classList.add("tick"); }
  }

  document.addEventListener("lj:ledger", e => {
    const d = e.detail || {};
    if (typeof d.index !== "number") return;
    const was = known.get(d.index) || {};
    known.set(d.index, { txns: d.txns != null ? d.txns : was.txns, hash: d.hash || was.hash });
    if (d.index > head) {
      const step = head && d.index === head + 1;
      head = d.index;
      openedAt = performance.now();
      setNum();
      if (step && !document.hidden) advance(); else render();
    } else {
      const b = row.querySelector('.xc-b[data-i="' + d.index + '"]:not(.open)');
      if (b) fill(b, d.index, false);
      if (d.index === head) setTx();
    }
    for (const k of known.keys()) if (k < head - 12) known.delete(k);
  });
  document.addEventListener("lj:ledger-old", e => {
    const d = e.detail || {};
    if (!isFinite(d.index)) return;
    const was = known.get(d.index) || {};
    known.set(d.index, { txns: d.txns != null ? d.txns : was.txns, hash: d.hash || was.hash });
    const b = row.querySelector('.xc-b[data-i="' + d.index + '"]:not(.open)');
    if (b) fill(b, d.index, false);
    if (d.index === head) setTx();
  });

  setInterval(() => {
    if (document.hidden) return;
    const snap = window.__lj && window.__lj.xrpl ? window.__lj.xrpl.snapshot() : null;
    if (snap && snap.mode === "offline") { num.textContent = "offline"; win.hidden = true; return; }
    win.hidden = false;
    const open = row.lastElementChild;
    if (open && open.classList.contains("open")) fill(open, +open.dataset.i, true);
  }, 100);

  if (window.ResizeObserver) new ResizeObserver(() => size()).observe(line);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  size();
  window.__lj = window.__lj || {};
  window.__lj.xchain = () => ({ head, n, blocks: [...row.querySelectorAll(".xc-b")].map(b => (b.classList.contains("open") ? "open:" : "") + b.dataset.i + ":" + b.textContent) });
})();;
/* lj-pay */
(() => {
  const MARK = "lj-pay";
  if (document.getElementById(MARK)) return;

  const lj = (window.__lj = window.__lj || {});
  lj.cmds = lj.cmds || {};

  const FAUCET = "https://faucet.altnet.rippletest.net/accounts";
  const SERVERS = [
    "wss://s.altnet.rippletest.net:51233",
    "wss://testnet.xrpl-labs.com"
  ];
  const LIB = "assets/vendor/xrpl-5.3.0.min.js";
  const TEN_XRP_DROPS = "10000000";
  const TIMEOUT_MS = 60000;
  const COOLDOWN_MS = 30000;
  const FAUCET_COOLDOWN_MS = 60000;
  const LABEL = "real XRPL testnet · test XRP has no value";

  let busyFlag = false;
  let lastResult = null;
  let nextAt = 0;
  let client = null;
  let printFn = null;
  let goBtn = null;
  let logEl = null;
  let root = null;
  let panel = null;
  let toggleBtn = null;
  let libPromise = null;
  let tickers = [];
  let deadline = 0;
  let timedOut = false;

  function fmt(label, text) {
    const lab = String(label).padEnd(9).slice(0, 9);
    const body = text == null ? "" : String(text);
    return body.split("\n").map((ln, i) => (i ? "         " : lab) + ln).join("\n");
  }

  function emit(label, text) {
    if (typeof printFn !== "function") return;
    try { printFn(fmt(label, text)); } catch (e) {}
  }

  function mid(value, keep) {
    const s = String(value || "");
    const n = keep || 6;
    if (s.length <= n * 2 + 1) return s;
    return s.slice(0, n) + "…" + s.slice(-n);
  }

  function secs(ms) {
    return (Math.max(0, ms) / 1000).toFixed(1) + "s";
  }

  function sleep(ms) {
    return new Promise((resolve) => { setTimeout(resolve, ms); });
  }

  function stopTicks() {
    tickers.forEach((id) => { clearInterval(id); });
    tickers = [];
  }

  function errName(e) {
    if (!e) return "";
    const data = e.data;
    if (data && data.error) return String(data.error);
    return e.message ? String(e.message) : String(e);
  }

  function isNotFound(e) {
    const t = errName(e);
    return t === "actNotFound" || t.indexOf("actNotFound") !== -1 || t.indexOf("Account not found") !== -1;
  }

  function isTxnMissing(e) {
    const t = errName(e);
    return t === "txnNotFound" || t.indexOf("txnNotFound") !== -1;
  }

  function publicMsg(e) {
    if (!e) return "request failed";
    if (e.code === "timeout" || timedOut || e.name === "AbortError") return "timed out";
    if (e.code === "faucet-busy") return "testnet faucet is busy · try again in a minute";
    let m = e.message ? String(e.message) : "request failed";
    if (m.indexOf("seed") !== -1 || m.indexOf("private") !== -1) return "request failed";
    if (m.length > 160) m = m.slice(0, 160);
    return m;
  }

  function checkDeadline() {
    if (timedOut || Date.now() >= deadline) {
      const e = new Error("timed out");
      e.code = "timeout";
      throw e;
    }
  }

  async function pause(ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      checkDeadline();
      await sleep(Math.min(200, end - Date.now()));
    }
  }

  function addLine(label, text) {
    if (text != null) emit(label, text);
    if (!logEl) return { set: function () {}, node: null };
    const li = document.createElement("li");
    li.className = "lj-x";
    const lab = document.createElement("span");
    lab.className = "lj-x lj-pay-lab";
    lab.textContent = label;
    const val = document.createElement("span");
    val.className = "lj-x lj-pay-val";
    val.textContent = text == null ? "" : String(text);
    li.append(lab, val);
    logEl.appendChild(li);
    return {
      node: val,
      set: function (t) { val.textContent = t == null ? "" : String(t); }
    };
  }

  function titled(text, full) {
    const span = document.createElement("span");
    span.className = "lj-x";
    span.textContent = text;
    if (full) span.title = full;
    return span;
  }

  function expand() {
    if (!panel || !toggleBtn) return;
    panel.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
    toggleBtn.textContent = "collapse";
  }

  function collapse() {
    if (!panel || !toggleBtn) return;
    panel.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.textContent = "expand";
  }

  function mount() {
    const section = document.getElementById("roles");
    if (!section || document.getElementById(MARK)) return;
    root = document.createElement("div");
    root.id = MARK;
    root.className = "lj-x lj-pay";
    root.setAttribute("role", "region");
    root.setAttribute("aria-label", "XRPL testnet payment");

    const line = document.createElement("div");
    line.className = "lj-x lj-pay-line";
    const cmd = document.createElement("span");
    cmd.className = "lj-x lj-pay-cmd";
    const sig = document.createElement("span");
    sig.className = "lj-x lj-pay-sig";
    sig.textContent = "$";
    cmd.append(sig, document.createTextNode(" xrpl pay --testnet"));
    cmd.title = LABEL;

    toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "lj-x lj-pay-toggle";
    toggleBtn.textContent = "expand";
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.setAttribute("aria-controls", "lj-pay-panel");
    toggleBtn.setAttribute("aria-label", "expand testnet payment");

    panel = document.createElement("div");
    panel.id = "lj-pay-panel";
    panel.className = "lj-x lj-pay-panel";
    panel.hidden = true;

    const tag = document.createElement("p");
    tag.className = "lj-x lj-pay-tag";
    tag.textContent = LABEL;

    goBtn = document.createElement("button");
    goBtn.type = "button";
    goBtn.className = "lj-x lj-pay-go";
    goBtn.textContent = "send 10 test XRP";

    logEl = document.createElement("ol");
    logEl.className = "lj-x lj-pay-log";
    logEl.setAttribute("role", "log");
    logEl.setAttribute("aria-live", "polite");
    logEl.setAttribute("aria-relevant", "additions");
    logEl.setAttribute("aria-label", "testnet payment output");

    toggleBtn.addEventListener("click", () => {
      if (panel.hidden) expand();
      else collapse();
    });
    goBtn.addEventListener("click", () => { run(); });

    line.append(cmd, toggleBtn);
    panel.append(tag, goBtn, logEl);
    root.append(line, panel);
    section.appendChild(root);
  }

  function loadLib() {
    if (window.xrpl && window.xrpl.Wallet && window.xrpl.Client) return Promise.resolve(window.xrpl);
    if (libPromise) return libPromise;
    libPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.className = "lj-x";
      s.src = new URL(LIB, document.baseURI).href;
      s.async = true;
      s.onload = () => {
        if (window.xrpl && window.xrpl.Wallet && window.xrpl.Client) resolve(window.xrpl);
        else reject(new Error("xrpl.js did not load"));
      };
      s.onerror = () => reject(new Error("could not load xrpl.js"));
      document.head.appendChild(s);
    });
    libPromise.catch(() => { libPromise = null; });
    return libPromise;
  }

  function scrub(body) {
    if (!body || typeof body !== "object") return;
    delete body.seed;
    delete body.secret;
    delete body.privateKey;
    if (body.account && typeof body.account === "object") {
      delete body.account.seed;
      delete body.account.secret;
      delete body.account.privateKey;
    }
  }

  function amountLabel(body) {
    if (!body || typeof body !== "object") return "";
    const raw = body.amount != null ? body.amount : (body.xrpAmount != null ? body.xrpAmount : body.balance);
    if (raw == null || raw === "") return "";
    const num = Number(raw);
    if (!isFinite(num)) return String(raw) + " XRP";
    if (num >= 1000000) return (num / 1000000) + " XRP";
    return num + " XRP";
  }

  async function postFaucet(address) {
    checkDeadline();
    const ctrl = new AbortController();
    const remain = Math.max(1, deadline - Date.now());
    const timer = setTimeout(() => { ctrl.abort(); }, remain);
    let res;
    try {
      res = await fetch(FAUCET, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination: address }),
        signal: ctrl.signal
      });
    } catch (e) {
      if (timedOut || e.name === "AbortError") {
        const err = new Error("timed out");
        err.code = "timeout";
        throw err;
      }
      throw e;
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 429 || res.status >= 500) {
      const err = new Error("testnet faucet is busy · try again in a minute");
      err.code = "faucet-busy";
      throw err;
    }
    if (!res.ok) {
      throw new Error("faucet HTTP " + res.status);
    }
    const body = await res.json();
    scrub(body);
    const funded = body && body.account && (body.account.classicAddress || body.account.address);
    if (!funded) throw new Error("faucet returned no account");
    if (funded !== address) throw new Error("faucet funded a different account");
    return { amount: amountLabel(body) };
  }

  async function connect(xrpl) {
    let last = null;
    for (let i = 0; i < SERVERS.length; i++) {
      checkDeadline();
      const url = SERVERS[i];
      const c = new xrpl.Client(url);
      try {
        await c.connect();
        client = c;
        return url;
      } catch (e) {
        last = e;
        try { c.disconnect(); } catch (x) {}
        if (client === c) client = null;
      }
    }
    throw last || new Error("could not connect");
  }

  async function waitAccount(xrpl, address, onTick) {
    while (Date.now() < deadline) {
      checkDeadline();
      onTick();
      try {
        const info = await client.request({
          command: "account_info",
          account: address,
          ledger_index: "validated"
        });
        const drops = info.result.account_data.Balance;
        const xrp = xrpl.dropsToXrp ? xrpl.dropsToXrp(drops) : String(Number(drops) / 1000000);
        return { drops: String(drops), xrp: String(xrp) };
      } catch (e) {
        if (timedOut) throw e;
        if (!isNotFound(e) && errName(e).indexOf("timeout") !== -1) throw e;
        await pause(1200);
      }
    }
    const err = new Error("timed out");
    err.code = "timeout";
    throw err;
  }

  function txFields(res) {
    const r = (res && res.result) || {};
    const tx = r.tx_json || r;
    const meta = r.meta || r.metaData || {};
    return {
      hash: r.hash || tx.hash || "",
      ledger: r.ledger_index,
      validated: r.validated === true,
      result: meta.TransactionResult || meta.transaction_result || "",
      fee: tx.Fee != null ? String(tx.Fee) : (r.Fee != null ? String(r.Fee) : "")
    };
  }

  async function waitValidated(hash, onTick) {
    while (Date.now() < deadline) {
      checkDeadline();
      onTick();
      try {
        const res = await client.request({ command: "tx", transaction: hash });
        const fields = txFields(res);
        if (fields.validated && fields.hash) return fields;
      } catch (e) {
        if (timedOut) {
          const err = new Error("timed out");
          err.code = "timeout";
          throw err;
        }
        if (!isTxnMissing(e)) await pause(800);
      }
      await pause(1000);
    }
    const err = new Error("timed out");
    err.code = "timeout";
    throw err;
  }

  function dropClient() {
    const c = client;
    client = null;
    if (!c) return;
    try { c.disconnect(); } catch (e) {}
  }

  async function doRun() {
    let walletA = null;
    let walletB = null;
    let signed = null;
    timedOut = false;
    deadline = Date.now() + TIMEOUT_MS;
    const killer = setTimeout(() => {
      timedOut = true;
      dropClient();
    }, TIMEOUT_MS);
    try {
      if (logEl) logEl.replaceChildren();
      if (typeof printFn === "function") {
        try { printFn(LABEL); } catch (e) {}
      }
      const xrpl = await loadLib();
      checkDeadline();

      walletA = xrpl.Wallet.generate();
      const addrA = walletA.classicAddress;
      const aLine = addLine("wallet A", null);
      if (aLine.node) aLine.node.append(titled(mid(addrA, 6), addrA));
      emit("wallet A", mid(addrA, 6));

      const fundLine = addLine("fund", "requesting");
      const fundT0 = Date.now();
      let lastPrint = 0;
      const fundTick = setInterval(() => {
        const t = "requesting · " + secs(Date.now() - fundT0);
        fundLine.set(t);
        if (Date.now() - lastPrint >= 2000) {
          lastPrint = Date.now();
          emit("fund", t);
        }
      }, 200);
      tickers.push(fundTick);

      const faucetP = postFaucet(addrA);
      faucetP.catch(() => {});
      const url = await connect(xrpl);
      addLine("server", url);
      const funded = await faucetP;
      clearInterval(fundTick);
      const got = funded.amount ? funded.amount + " from faucet" : "funded";
      fundLine.set(got + " · waiting for account · " + secs(Date.now() - fundT0));
      emit("fund", got + " · waiting for account");

      let fundPrinted = Date.now();
      const bal = await waitAccount(xrpl, addrA, () => {
        const t = got + " · waiting for account · " + secs(Date.now() - fundT0);
        fundLine.set(t);
        if (Date.now() - fundPrinted >= 2000) {
          fundPrinted = Date.now();
          emit("fund", t);
        }
      });
      const fundDone = got + " · balance " + bal.xrp + " XRP · " + secs(Date.now() - fundT0);
      fundLine.set(fundDone);
      emit("fund", fundDone);

      walletB = xrpl.Wallet.generate();
      const addrB = walletB.classicAddress;
      const bLine = addLine("wallet B", null);
      if (bLine.node) bLine.node.append(titled(mid(addrB, 6), addrB));
      emit("wallet B", mid(addrB, 6));

      const drops = xrpl.xrpToDrops ? xrpl.xrpToDrops("10") : TEN_XRP_DROPS;
      if (String(drops) !== TEN_XRP_DROPS) throw new Error("refusing unexpected amount");
      const prepared = await client.autofill({
        TransactionType: "Payment",
        Account: addrA,
        Destination: addrB,
        Amount: drops
      });
      signed = walletA.sign(prepared);
      const signText = "10 XRP · " + mid(addrA, 6) + " → " + mid(addrB, 6);
      const signLine = addLine("sign", null);
      if (signLine.node) {
        signLine.node.append(
          document.createTextNode("10 XRP · "),
          titled(mid(addrA, 6), addrA),
          document.createTextNode(" → "),
          titled(mid(addrB, 6), addrB)
        );
      }
      emit("sign", signText);

      const submitAt = Date.now();
      const subLine = addLine("submit", url + " · 0.0s");
      const subTick = setInterval(() => {
        subLine.set(url + " · " + secs(Date.now() - submitAt));
      }, 200);
      tickers.push(subTick);
      const submitted = await client.submit(signed.tx_blob);
      const prelim = submitted && submitted.result && submitted.result.engine_result;
      if (prelim && String(prelim).indexOf("tem") === 0) {
        throw new Error(String(prelim));
      }
      const hash = signed.hash;
      const fields = await waitValidated(hash, () => {
        subLine.set(url + " · " + secs(Date.now() - submitAt));
      });
      const elapsedMs = Date.now() - submitAt;
      clearInterval(subTick);
      subLine.set(url + " · " + secs(elapsedMs));
      emit("submit", url + " · " + secs(elapsedMs));

      if (!fields.validated) throw new Error("not validated");
      if (fields.hash && fields.hash.toUpperCase() !== String(hash).toUpperCase()) throw new Error("hash mismatch");
      const code = fields.result || prelim || "";
      const ledger = Number(fields.ledger);
      const fee = fields.fee;
      if (!isFinite(ledger) || fee === "" || !/^[A-Fa-f0-9]{64}$/.test(fields.hash)) throw new Error("incomplete result");

      addLine("result", code);
      addLine("ledger", String(ledger));
      addLine("fee", fee + " drops");
      const shownSecs = (elapsedMs / 1000);
      addLine("time", shownSecs.toFixed(1) + "s");

      const txLine = addLine("tx", null);
      const href = "https://testnet.xrpl.org/transactions/" + fields.hash;
      if (txLine.node) {
        const a = document.createElement("a");
        a.className = "lj-x";
        a.href = href;
        a.title = fields.hash;
        a.textContent = mid(fields.hash, 8);
        a.rel = "noopener noreferrer";
        a.target = "_blank";
        txLine.node.append(a);
      }
      emit("tx", mid(fields.hash, 8));
      emit("link", href);

      lastResult = {
        hash: fields.hash,
        ledger: ledger,
        seconds: Math.round(shownSecs * 1000) / 1000,
        result: code
      };
    } catch (e) {
      stopTicks();
      if (e && e.code === "faucet-busy") {
        nextAt = Date.now() + FAUCET_COOLDOWN_MS;
        addLine("error", "testnet faucet is busy · try again in a minute");
      } else if ((e && e.code === "timeout") || timedOut || (e && e.name === "AbortError")) {
        addLine("error", "timed out");
      } else {
        addLine("error", publicMsg(e));
      }
    } finally {
      clearTimeout(killer);
      stopTicks();
      dropClient();
      walletA = null;
      walletB = null;
      signed = null;
    }
  }

  function run(print) {
    if (busyFlag) {
      expand();
      printFn = typeof print === "function" ? print : printFn;
      addLine("busy", "a payment is already running");
      return;
    }
    const now = Date.now();
    if (nextAt && now < nextAt) {
      expand();
      printFn = typeof print === "function" ? print : null;
      const left = Math.ceil((nextAt - now) / 1000);
      addLine("wait", "one run per 30s · " + left + "s left");
      return;
    }
    busyFlag = true;
    nextAt = Date.now() + COOLDOWN_MS;
    printFn = typeof print === "function" ? print : null;
    if (goBtn) {
      goBtn.disabled = true;
      goBtn.textContent = "sending…";
    }
    expand();
    if (root && root.scrollIntoView) {
      try { root.scrollIntoView({ block: "nearest", behavior: "auto" }); } catch (e) {}
    }
    void doRun().finally(() => {
      busyFlag = false;
      printFn = null;
      if (goBtn) {
        goBtn.disabled = false;
        goBtn.textContent = "send 10 test XRP";
      }
    });
  }

  function busy() { return busyFlag; }

  function last() {
    if (!lastResult) return null;
    return {
      hash: lastResult.hash,
      ledger: lastResult.ledger,
      seconds: lastResult.seconds,
      result: lastResult.result
    };
  }

  mount();

  if (!lj.cmds.pay) {
    lj.cmds.pay = {
      help: "send 10 test XRP on the XRPL testnet",
      run(args, print) {
        expand();
        run(print);
      }
    };
  }

  window.__pay = { run: run, busy: busy, last: last };

  window.addEventListener("pagehide", () => { dropClient(); });
})();;
/* lj-grep — grep <term>: search this page. literal, case-insensitive.
   grep / grep -c / grep clear   clear highlights and results
   grep -n / grep next           next match (wraps)
   grep <same term> again        cycles to the next match
   grep -- <term>                search a term that looks like a flag
   Escape in the prompt input    clears too, without taking the prompt's blur
   Highlights use the CSS Custom Highlight API (no content DOM edits). */
(() => {
  const lj = (window.__lj = window.__lj || {});
  lj.cmds = lj.cmds || {};
  if (lj.grep && lj.grep.on) return;

  const HL = "lj-grep";
  const CUR = "lj-grep-cur";
  const SKIP = "script, style, canvas, svg, button, input, textarea, select, pre.tmap-art, .lj-x, .lj-prompt";
  const MAX_LINES = 8;
  const CTX = 50;
  const state = { term: "", key: "", matches: [], cur: -1 };

  function reduceMotion() {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function scrollBehavior() {
    if (reduceMotion()) return "auto";
    try {
      return getComputedStyle(document.documentElement).scrollBehavior === "smooth" ? "smooth" : "auto";
    } catch (e) {
      return "auto";
    }
  }
  function headerOffset() {
    const h = document.querySelector("header.bar");
    const measured = h ? h.getBoundingClientRect().height : 0;
    return Math.max(58, Math.ceil(measured || 0));
  }
  function hlOn() {
    return typeof Highlight === "function" && window.CSS && CSS.highlights && typeof CSS.highlights.set === "function";
  }
  function rendered(el) {
    if (!el || el.nodeType !== 1) return false;
    if (typeof el.checkVisibility === "function") {
      try {
        return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
      } catch (e1) {
        try { return el.checkVisibility(); } catch (e2) {}
      }
    }
    let cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs || cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse") return false;
    if (cs.opacity === "0") return false;
    if (el.offsetParent !== null) return true;
    const r = el.getBoundingClientRect();
    return r.width > 0 || r.height > 0;
  }
  function sectionOf(node) {
    const el = node.parentElement;
    if (!el) return "page";
    if (el.closest("#contact")) return "contact";
    if (el.closest("#media")) return "media";
    if (el.closest("#companies")) return "ventures";
    if (el.closest("#roles")) return "roles";
    if (el.closest(".block")) return "intro";
    return "page";
  }
  function roots() {
    const out = [];
    const block = document.querySelector(".screen > .block");
    if (block) out.push(block);
    ["roles", "companies", "media", "contact"].forEach(id => {
      const el = document.getElementById(id);
      if (el) out.push(el);
    });
    return out;
  }
  function textNodes(root) {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !/\S/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        if (!rendered(p)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  }
  function escapeRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function findIn(text, term) {
    const hits = [];
    if (!term) return hits;
    const re = new RegExp(escapeRe(term), "gi");
    let m;
    while ((m = re.exec(text))) {
      if (!m[0].length) { re.lastIndex += 1; continue; }
      hits.push({ start: m.index, len: m[0].length });
    }
    return hits;
  }
  function collect(term) {
    const hits = [];
    if (!term) return hits;
    roots().forEach(root => {
      textNodes(root).forEach(node => {
        const text = node.nodeValue;
        findIn(text, term).forEach(hit => {
          const range = document.createRange();
          range.setStart(node, hit.start);
          range.setEnd(node, hit.start + hit.len);
          hits.push({
            range: range,
            node: node,
            start: hit.start,
            len: hit.len,
            section: sectionOf(node),
            text: text
          });
        });
      });
    });
    return hits;
  }
  function parts(text, start, len) {
    const norm = s => s.replace(/\s+/g, " ");
    const mid = norm(text.slice(start, start + len));
    let pre = norm(text.slice(0, start));
    let post = norm(text.slice(start + len));
    const budget = Math.max(0, CTX - mid.length);
    const left = Math.floor(budget / 2);
    const right = budget - left;
    let le = false;
    let re = false;
    if (pre.length > left) {
      pre = pre.slice(pre.length - left);
      le = true;
      const sp = pre.indexOf(" ");
      if (sp >= 0 && sp < 8) pre = pre.slice(sp + 1);
    }
    if (post.length > right) {
      post = post.slice(0, right);
      re = true;
      const sp = post.lastIndexOf(" ");
      if (sp >= 0 && post.length - sp < 8) post = post.slice(0, sp);
    }
    pre = pre.replace(/^\s+/, "");
    post = post.replace(/\s+$/, "");
    return { pre: (le ? "\u2026" : "") + pre, mid: mid, post: post + (re ? "\u2026" : "") };
  }
  function clearHighlights() {
    if (!(window.CSS && CSS.highlights)) return;
    try { CSS.highlights.delete(HL); } catch (e) {}
    try { CSS.highlights.delete(CUR); } catch (e) {}
  }
  function paint(matches, cur) {
    clearHighlights();
    if (!hlOn() || !matches.length) return;
    try {
      const rest = [];
      matches.forEach((m, i) => { if (i !== cur) rest.push(m.range); });
      if (rest.length) CSS.highlights.set(HL, new Highlight(...rest));
      if (matches[cur]) {
        const h = new Highlight(matches[cur].range);
        if ("priority" in h) h.priority = 1;
        CSS.highlights.set(CUR, h);
      }
    } catch (e) {
      clearHighlights();
    }
  }
  function scrollToMatch(m) {
    if (!m || !m.range) return;
    const behavior = scrollBehavior();
    const head = headerOffset();
    let rect = null;
    try {
      const rects = m.range.getClientRects();
      if (rects && rects.length) rect = rects[0];
    } catch (e) {}
    if (!rect || (!rect.width && !rect.height)) {
      const el = m.node && m.node.parentElement;
      if (el && el.scrollIntoView) el.scrollIntoView({ block: "center", inline: "nearest", behavior: behavior });
      return;
    }
    const view = Math.max(0, window.innerHeight - head);
    let top = window.scrollY + rect.top - head - Math.max(0, (view - rect.height) / 2);
    if (rect.top < head) top = window.scrollY + rect.top - head - 12;
    window.scrollTo({ top: Math.max(0, top), behavior: behavior });
    if (behavior !== "auto") return;
    let again = null;
    try {
      const rects = m.range.getClientRects();
      if (rects && rects.length) again = rects[0];
    } catch (e) {}
    if (again && again.top < head) {
      window.scrollTo({ top: Math.max(0, window.scrollY + again.top - head - 12), behavior: "auto" });
    }
  }
  function mount() {
    const box = document.createElement("div");
    box.className = "lj-x lj-grep";
    box.setAttribute("role", "list");
    box.setAttribute("aria-label", "search results");
    const prompt = document.querySelector(".lj-prompt");
    if (prompt && prompt.parentNode) prompt.insertAdjacentElement("afterend", box);
    else {
      const screen = document.querySelector(".screen");
      (screen || document.body).appendChild(box);
    }
    return box;
  }
  function dropPanel() {
    document.querySelectorAll(".lj-grep").forEach(el => el.remove());
  }
  function showLines(matches, cur) {
    const focused = document.activeElement && document.activeElement.closest && document.activeElement.closest(".lj-grep");
    dropPanel();
    if (!matches.length) return;
    const box = mount();
    const n = matches.length;
    let start = 0;
    if (n > MAX_LINES) start = Math.max(0, Math.min(cur - 3, n - MAX_LINES));
    const end = Math.min(n, start + MAX_LINES);
    for (let i = start; i < end; i++) {
      const m = matches[i];
      const p = parts(m.text, m.start, m.len);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lj-x lj-grep-hit";
      btn.setAttribute("data-idx", String(i));
      btn.setAttribute("aria-posinset", String(i + 1));
      btn.setAttribute("aria-setsize", String(n));
      if (i === cur) btn.setAttribute("aria-current", "true");
      const sec = document.createElement("span");
      sec.className = "lj-x lj-grep-sec";
      sec.textContent = m.section;
      const dot = document.createElement("span");
      dot.className = "lj-x";
      dot.textContent = " \u00b7 ";
      const ctx = document.createElement("span");
      ctx.className = "lj-x lj-grep-ctx";
      if (p.pre) {
        const s = document.createElement("span");
        s.className = "lj-x";
        s.textContent = p.pre;
        ctx.appendChild(s);
      }
      const mid = document.createElement("span");
      mid.className = "lj-x lj-grep-mid";
      mid.textContent = p.mid;
      ctx.appendChild(mid);
      if (p.post) {
        const s = document.createElement("span");
        s.className = "lj-x";
        s.textContent = p.post;
        ctx.appendChild(s);
      }
      btn.appendChild(sec);
      btn.appendChild(dot);
      btn.appendChild(ctx);
      btn.addEventListener("click", () => go(i));
      box.appendChild(btn);
    }
    if (focused) {
      const curBtn = box.querySelector('[aria-current="true"]');
      if (curBtn && curBtn.focus) curBtn.focus({ preventScroll: true });
    }
  }
  function go(i) {
    if (!state.matches.length) return;
    const n = state.matches.length;
    state.cur = ((i % n) + n) % n;
    paint(state.matches, state.cur);
    showLines(state.matches, state.cur);
    scrollToMatch(state.matches[state.cur]);
  }
  function reset() {
    clearHighlights();
    dropPanel();
    state.term = "";
    state.key = "";
    state.matches = [];
    state.cur = -1;
  }
  function say(print, text) {
    if (typeof print === "function") print(text);
  }
  function quoted(term) {
    return '"' + term + '"';
  }
  function run(args, print) {
    const a = Array.isArray(args) ? args.slice() : [];
    if (!a.length) { reset(); say(print, "cleared"); return; }
    const head = String(a[0] == null ? "" : a[0]);
    const flag = head.toLowerCase();
    if (flag === "-c" || flag === "--clear" || flag === "clear") {
      reset();
      say(print, "cleared");
      return;
    }
    if (flag === "-n" || flag === "--next" || flag === "next") {
      if (!state.matches.length) { say(print, "no active search"); return; }
      go(state.cur + 1);
      say(print, "match " + (state.cur + 1) + " of " + state.matches.length);
      return;
    }
    const term = head === "--" ? a.slice(1).join(" ") : a.join(" ");
    if (!term) { reset(); say(print, "cleared"); return; }
    const key = term.toLowerCase();
    const same = key === state.key && state.matches.length > 0;
    const prev = state.cur;
    const matches = collect(term);
    state.term = term;
    state.key = key;
    state.matches = matches;
    if (!matches.length) {
      clearHighlights();
      dropPanel();
      state.cur = -1;
      say(print, "no matches for " + quoted(term));
      return;
    }
    state.cur = same ? (prev + 1) % matches.length : 0;
    paint(matches, state.cur);
    showLines(matches, state.cur);
    say(print, matches.length + " matches for " + quoted(term));
    scrollToMatch(matches[state.cur]);
  }

  lj.cmds.grep = { help: "search this page", run: run };

  /* Prompt already blurs on Escape. Clear on the same key without stopping it. */
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" && e.key !== "Esc") return;
    if (document.querySelector(".lj-keys")) return;
    const input = document.querySelector(".lj-prompt input.lj-in");
    if (!input || e.target !== input) return;
    if (!state.matches.length && !state.key) return;
    reset();
  });

  lj.grep = {
    on: true,
    clear: reset,
    state: () => ({
      term: state.term,
      n: state.matches.length,
      cur: state.cur,
      hl: hlOn(),
      sections: state.matches.map(m => m.section)
    })
  };
})();;
/* lj-lb runner leaderboard */
(() => {
  window.__lj = window.__lj || {};
  var lj = window.__lj;
  lj.cmds = lj.cmds || {};

  var API = String(window.LJ_API || "/api").replace(/\/$/, "");
  var BEST_KEY = "lj-lb-best";
  var reduce = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches; };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    n.className = "lj-x" + (cls ? " " + cls : "");
    if (text != null) n.textContent = text;
    return n;
  }
  function scoreText(s) {
    var roles = s.roles + (s.roles === 1 ? " role" : " roles");
    var mics = s.media + (s.media === 1 ? " mic" : " mics");
    if (s.done) return roles + " \u00b7 " + mics + " \u00b7 " + (s.ms / 1000).toFixed(1) + "s";
    return "crash \u00b7 " + roles + " \u00b7 " + mics;
  }
  function better(a, b) {
    if (!b) return true;
    if ((a.done | 0) !== (b.done | 0)) return a.done > b.done;
    if (a.roles !== b.roles) return a.roles > b.roles;
    if (a.media !== b.media) return a.media > b.media;
    if (a.done && b.done && a.ms !== b.ms) return a.ms < b.ms;
    return false;
  }
  function same(a, b) {
    return !!(a && b && a.name === b.name && a.roles === b.roles && a.media === b.media && (a.done | 0) === (b.done | 0) && a.ms === b.ms);
  }
  function loadBest() {
    try {
      var raw = JSON.parse(localStorage.getItem(BEST_KEY) || "null");
      if (!raw || typeof raw.name !== "string") return null;
      if (typeof raw.roles !== "number" || typeof raw.media !== "number" || typeof raw.done !== "number" || typeof raw.ms !== "number") return null;
      return raw;
    } catch (e) { return null; }
  }
  function saveBest(s, name) {
    var next = { name: name, roles: s.roles, media: s.media, done: s.done, ms: s.ms, pending: true };
    var cur = loadBest();
    if (cur && !better(next, cur)) return cur;
    try { localStorage.setItem(BEST_KEY, JSON.stringify(next)); } catch (e) {}
    return next;
  }

  var scores = [];
  var online = null;
  var best = loadBest();
  var offer = null;
  var posting = false;

  var runEl = document.getElementById("run");
  var logEl = document.getElementById("log");
  var box = null, list = null, you = null, form = null, nameIn = null, saveBtn = null, note = null;

  function render() {
    if (!list) return;
    list.replaceChildren();
    if (!scores.length) {
      list.appendChild(el("li", "lj-lb-empty", "# no scores yet"));
      return;
    }
    scores.forEach(function (s, i) {
      var li = el("li", "");
      li.appendChild(el("span", "lj-lb-rank", String(i + 1)));
      var nm = el("span", "lj-lb-name", s.name || "");
      nm.title = s.name || "";
      li.appendChild(nm);
      li.appendChild(el("span", "lj-lb-sc", scoreText(s)));
      list.appendChild(li);
    });
  }
  function renderYou() {
    if (!you) return;
    if (!best) { you.hidden = true; you.textContent = ""; return; }
    var listed = scores.some(function (s) { return same(s, best); });
    if (listed) {
      you.hidden = true;
      you.textContent = "";
      best.pending = false;
      try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (e) {}
      return;
    }
    you.hidden = false;
    you.textContent = "you \u00b7 " + scoreText(best) + (best.pending ? " (pending)" : "");
  }
  function showOffer(s) {
    if (!form || online !== true || !s) return;
    offer = s;
    if (note) { note.hidden = true; note.textContent = ""; }
    form.hidden = false;
    nameIn.value = best && best.name ? best.name : "";
    saveBtn.disabled = false;
    posting = false;
  }
  function hideOffer() {
    if (form) form.hidden = true;
    offer = null;
  }
  function sayNote(text) {
    if (!note) return;
    note.hidden = !text;
    note.textContent = text || "";
  }

  function build() {
    if (!runEl || !logEl || document.getElementById("lj-lb")) return;
    box = el("div", "lj-lb");
    box.id = "lj-lb";
    box.hidden = true;
    var top = el("div", "lj-lb-top");
    top.append(el("span", "lj-lb-sig", "$"), document.createTextNode(" top --runner"));
    list = el("ol", "lj-lb-list");
    you = el("p", "lj-lb-you");
    you.hidden = true;
    form = el("form", "lj-lb-save");
    form.hidden = true;
    form.noValidate = true;
    form.setAttribute("autocomplete", "off");
    form.appendChild(document.createTextNode("save score? name ["));
    nameIn = el("input", "lj-lb-in");
    nameIn.type = "text";
    nameIn.maxLength = 16;
    nameIn.setAttribute("aria-label", "name");
    nameIn.setAttribute("autocomplete", "off");
    nameIn.setAttribute("autocapitalize", "off");
    nameIn.setAttribute("autocorrect", "off");
    nameIn.setAttribute("spellcheck", "false");
    nameIn.setAttribute("enterkeyhint", "done");
    nameIn.spellcheck = false;
    saveBtn = el("button", "lj-lb-go", "save");
    saveBtn.type = "submit";
    form.append(nameIn, document.createTextNode("] ["), saveBtn, document.createTextNode("]"));
    note = el("p", "lj-lb-note");
    note.hidden = true;
    note.setAttribute("role", "status");
    box.append(top, list, you, form, note);
    logEl.insertAdjacentElement("afterend", box);

    nameIn.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
        return;
      }
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        hideOffer();
        nameIn.blur();
      }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submit();
    });
  }

  function submit() {
    if (posting || !offer || online !== true) return;
    var name = String(nameIn.value || "").replace(/^\s+|\s+$/g, "");
    if (!name) return;
    posting = true;
    saveBtn.disabled = true;
    var body = { name: name, roles: offer.roles | 0, media: offer.media | 0, done: offer.done | 0, ms: offer.ms | 0 };
    var kept = { roles: body.roles, media: body.media, done: body.done, ms: body.ms };
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 8000);
    fetch(API + "/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      signal: ctrl.signal,
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { res: res, data: data }; });
    }).then(function (out) {
      if (out.res.status === 202) {
        best = saveBest(kept, name);
        hideOffer();
        sayNote("saved \u00b7 shows after review");
        renderYou();
        return load();
      }
      posting = false;
      saveBtn.disabled = false;
      if (out.res.status === 429) { sayNote("slow down"); return; }
      if (out.data && out.data.error) sayNote(String(out.data.error));
    }).catch(function () {
      posting = false;
      saveBtn.disabled = false;
    }).finally(function () { clearTimeout(timer); });
  }

  function load() {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 8000);
    return fetch(API + "/scores", { cache: "no-store", signal: ctrl.signal })
      .finally(function () { clearTimeout(timer); })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error("bad");
          return data;
        });
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.scores)) throw new Error("bad");
        scores = data.scores;
        online = true;
        if (box) box.hidden = false;
        render();
        renderYou();
        if (offer && form && form.hidden) showOffer(offer);
        return true;
      })
      .catch(function () {
        if (online !== true) {
          online = false;
          offer = null;
          if (box) box.hidden = true;
        }
        return false;
      });
  }

  function say(print, line) {
    if (typeof print === "function") print(String(line));
  }
  lj.cmds.top = {
    help: "runner leaderboard",
    run: function (args, print) {
      if (runEl) {
        try { runEl.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "nearest" }); } catch (e) {}
      }
      if (online !== true) return;
      if (!scores.length) { say(print, "# no scores yet"); return; }
      scores.forEach(function (s, i) {
        say(print, (i + 1) + "  " + (s.name || "") + "  " + scoreText(s));
      });
    }
  };

  build();

  var runner = window.__run;
  if (runner && logEl && typeof runner.step === "function" && typeof runner.state === "function") {
    var clears = 0;
    var seen = typeof WeakSet === "function" ? new WeakSet() : null;
    var seenList = [];
    var stepMs = 0, pollMs = 0, viaStep = false, ended = false, prev = "idle", lastPoll = 0;
    function seenBefore(li) {
      if (seen) return seen.has(li);
      return seenList.indexOf(li) !== -1;
    }
    function markSeen(li) {
      if (seen) seen.add(li);
      else seenList.push(li);
    }
    function scan() {
      logEl.querySelectorAll("li[data-run]").forEach(function (li) {
        if (seenBefore(li)) return;
        markSeen(li);
        if ((li.textContent || "").indexOf("cleared") !== -1) clears += 1;
      });
    }
    function resetRun() {
      clears = 0;
      stepMs = 0;
      pollMs = 0;
      viaStep = false;
      ended = false;
      lastPoll = 0;
      hideOffer();
    }
    function finishScore(stateName) {
      if (ended) return;
      scan();
      ended = true;
      var done = stateName === "done" ? 1 : 0;
      var snap = {
        roles: done ? 9 : clears,
        media: typeof runner.got === "function" ? (runner.got() | 0) : 0,
        done: done,
        ms: Math.max(0, Math.round(viaStep ? stepMs : pollMs))
      };
      if (online === false) return;
      offer = snap;
      if (online === true) showOffer(snap);
    }
    var origStep = runner.step;
    runner.step = function (dt) {
      var before = runner.state();
      if (before === "run" && typeof dt === "number" && isFinite(dt) && dt > 0) {
        viaStep = true;
        stepMs += dt * 1000;
      }
      var out = origStep.apply(this, arguments);
      scan();
      var after = runner.state();
      if (before === "run" && (after === "crash" || after === "done")) finishScore(after);
      return out;
    };
    if (typeof runner.press === "function") {
      var origPress = runner.press;
      runner.press = function () {
        var before = runner.state();
        var out = origPress.apply(this, arguments);
        if (before === "crash" || before === "done") resetRun();
        return out;
      };
    }
    function poll(now) {
      var st = runner.state();
      if (st === "run") {
        if (prev !== "run") resetRun();
        if (!viaStep && lastPoll) {
          var dt = Math.min(0.033, (now - lastPoll) / 1000);
          if (dt > 0) pollMs += dt * 1000;
        }
        lastPoll = now;
      } else if (prev === "run" && (st === "crash" || st === "done")) {
        finishScore(st);
        lastPoll = 0;
      } else {
        lastPoll = 0;
      }
      prev = st;
      requestAnimationFrame(poll);
    }
    requestAnimationFrame(poll);
  }

  if (runEl && logEl) load();
})();;
/* lj-saver */
(() => {
  if (window.__saver) return;

  const SERVERS = ["wss://xrplcluster.com", "wss://s1.ripple.com", "wss://s2.ripple.com"];
  const IDLE_MS = 60000;
  const FORCE_MS = 2000;
  const OFFLINE_MS = 5000;
  const FADE_MS = 320;
  const SPAWN_PER_SEC = 6;
  const MOVE2 = 64;
  const FONT_PX = 15;
  const FONT = FONT_PX + 'px "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const WATCH = "$ xrpl --watch \u00b7 live mainnet transactions \u00b7 any key to exit";
  const OFFLINE_LINE = "feed offline \u00b7 any key to exit";

  const fineQ = matchMedia("(hover: hover) and (pointer: fine)");
  const reduceQ = matchMedia("(prefers-reduced-motion: reduce)");
  const printQ = matchMedia("print");

  let active = false;
  let holding = false;
  let swallowKeys = false;
  let keyTimer = 0;
  let idleTimer = 0;
  let offlineTimer = 0;
  let fadeTimer = 0;
  let retry = 0;
  let raf = 0;
  let gen = 0;
  let si = 0;
  let ws = null;
  let live = false;
  let offline = false;
  let server = "";
  let txSeen = 0;
  let ledger = null;
  let printLock = false;
  let savedX = 0;
  let savedY = 0;
  let startedAt = 0;
  let lastBump = 0;
  let origin = null;
  let restoring = false;
  let overlay = null;
  let canvas = null;
  let ctx = null;
  let lineEl = null;
  let statEl = null;
  let dpr = 1;
  let glyphW = 9;
  let glyphH = 19;
  let cols = 1;
  let rows = 1;
  let colors = ["rgb(232,232,232)", "rgb(77,77,77)"];
  let bg = "#0a0a0a";
  const columns = [];
  const queue = [];
  const seenAt = [];
  const seenHash = new Set();
  const seenOrder = [];
  let spawnAcc = 0;
  let lastFrame = 0;
  let hudAt = 0;

  function flag(name) {
    try { return new URLSearchParams(location.search).has(name); }
    catch (e) { return new RegExp("[?&]" + name + "(=|&|$)").test(location.search); }
  }
  function reduced() { return reduceQ.matches; }
  function fineHover() { return fineQ.matches; }
  function coarse() { return matchMedia("(pointer: coarse)").matches; }
  function printing() { return printLock || printQ.matches; }
  function running() {
    try { return !!(window.__run && typeof window.__run.state === "function" && window.__run.state() === "run"); }
    catch (e) { return false; }
  }
  function typing() {
    const t = document.activeElement;
    if (!t || t === document.body || t === document.documentElement) return false;
    if (t.isContentEditable) return true;
    const tag = t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    return !!(t.closest && t.closest("input, textarea, select, [contenteditable]"));
  }
  function permanentBlock() {
    if (flag("nosaver")) return "nosaver";
    if (reduced()) return "reduced motion";
    if (coarse()) return "pointer";
    if (printing()) return "print";
    return "";
  }
  function transientBlock() {
    if (document.getElementById("ljb")) return "boot";
    if (running()) return "run";
    if (typing()) return "typing";
    return "";
  }
  function commas(n) {
    return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function el(tag, cls) {
    const n = document.createElement(tag);
    n.className = "lj-x" + (cls ? " " + cls : "");
    return n;
  }
  function hexCur(cur) {
    if (!cur) return "";
    if (cur.length <= 3) return cur;
    if (!/^[0-9A-Fa-f]{40}$/.test(cur)) return cur.slice(0, 4);
    let s = "";
    for (let i = 0; i < cur.length; i += 2) {
      const c = parseInt(cur.substr(i, 2), 16);
      if (c === 0) continue;
      if (c < 32 || c > 126) return cur.slice(0, 3);
      s += String.fromCharCode(c);
    }
    return s || cur.slice(0, 3);
  }
  function trimNum(v) {
    const n = Number(v);
    if (!isFinite(n)) return String(v == null ? "" : v).slice(0, 10);
    const a = Math.abs(n);
    if (a === 0) return "0";
    if (a >= 1000) return String(Math.round(n));
    if (a >= 1) return String(Math.round(n * 100) / 100);
    return String(Math.round(n * 1e6) / 1e6);
  }
  function amountStr(a) {
    if (a == null) return "";
    if (typeof a === "string" || typeof a === "number") {
      const drops = Number(a);
      if (!isFinite(drops)) return "";
      return trimNum(drops / 1e6) + " XRP";
    }
    if (typeof a !== "object") return "";
    if (a.mpt_issuance_id) return trimNum(a.value) + " MPT";
    if (a.currency) return trimNum(a.value) + " " + hexCur(String(a.currency));
    return "";
  }
  function txText(msg) {
    try {
      const tx = msg.transaction || msg.tx_json || {};
      const type = String(tx.TransactionType || "tx");
      const hash = String(tx.hash || msg.hash || "");
      const short = hash.length >= 8 ? hash.slice(0, 4) + "\u00b7" + hash.slice(-4) : "";
      const meta = msg.meta || {};
      let extra = "";
      if (type === "Payment") extra = amountStr(meta.delivered_amount || meta.DeliveredAmount || tx.Amount);
      else if (type === "OfferCreate") extra = amountStr(tx.TakerPays) || amountStr(tx.TakerGets);
      else if (type === "TrustSet") extra = amountStr(tx.LimitAmount);
      else if (tx.Amount) extra = amountStr(tx.Amount);
      let s = type;
      if (extra) s += " " + extra;
      if (short) s += " " + short;
      if (s.length > 32) s = s.slice(0, 32);
      return s;
    } catch (e) { return ""; }
  }
  function parseHex(hex, fb) {
    const h = String(hex || "").trim().replace("#", "");
    if (h.length === 3) return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
    if (h.length === 6) return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    return fb;
  }
  function mix(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  function rgb(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
  function readPalette() {
    const cs = getComputedStyle(document.documentElement);
    const ink = parseHex(cs.getPropertyValue("--ink"), [232, 232, 232]);
    const dim = parseHex(cs.getPropertyValue("--dim"), [138, 138, 138]);
    const faint = parseHex(cs.getPropertyValue("--faint"), [77, 77, 77]);
    bg = (cs.getPropertyValue("--bg") || "#0a0a0a").trim() || "#0a0a0a";
    const steps = 10;
    colors = [];
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      colors.push(rgb(t < 0.5 ? mix(ink, dim, t / 0.5) : mix(dim, faint, (t - 0.5) / 0.5)));
    }
  }
  function build() {
    if (overlay) return;
    readPalette();
    overlay = el("div");
    overlay.id = "lj-saver";
    overlay.setAttribute("role", "presentation");
    overlay.setAttribute("aria-hidden", "true");
    canvas = el("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const hud = el("div", "lj-saver-hud");
    lineEl = el("div", "lj-saver-line");
    statEl = el("div", "lj-saver-stat");
    lineEl.textContent = WATCH;
    statEl.textContent = "connecting\u2026";
    hud.appendChild(lineEl);
    hud.appendChild(statEl);
    overlay.appendChild(canvas);
    overlay.appendChild(hud);
    ctx = canvas.getContext("2d", { alpha: false });
    document.body.appendChild(overlay);
  }
  function resize() {
    if (!canvas || !ctx) return;
    dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = FONT;
    glyphW = Math.max(6, Math.ceil(ctx.measureText("M").width) || 9);
    glyphH = FONT_PX + 4;
    cols = Math.max(1, Math.floor(w / glyphW));
    rows = Math.max(1, Math.ceil(h / glyphH) + 2);
  }
  function maxCols() {
    return Math.max(4, Math.min(32, Math.floor(cols / 3) || 4));
  }
  function freeCol() {
    if (cols < 2) return -1;
    const taken = Object.create(null);
    for (let i = 0; i < columns.length; i++) taken[columns[i].col] = 1;
    const gap = cols > 40 ? 1 : 0;
    const opts = [];
    for (let i = 0; i < cols; i++) {
      if (taken[i]) continue;
      if (gap && (taken[i - 1] || taken[i + 1])) continue;
      opts.push(i);
    }
    if (!opts.length) return -1;
    return opts[(Math.random() * opts.length) | 0];
  }
  function rate() {
    const now = Date.now();
    while (seenAt.length && now - seenAt[0] > 4000) seenAt.shift();
    return seenAt.length / 4;
  }
  function paintHud(force) {
    if (!lineEl) return;
    const now = Date.now();
    if (!force && now < hudAt) return;
    hudAt = now + 180;
    if (offline && !live) {
      lineEl.textContent = OFFLINE_LINE;
      statEl.textContent = "ledger " + (ledger == null ? "--" : "#" + commas(ledger)) + " \u00b7 no feed";
      return;
    }
    lineEl.textContent = WATCH;
    if (!live) { statEl.textContent = "connecting\u2026"; return; }
    statEl.textContent = "ledger " + (ledger == null ? "--" : "#" + commas(ledger)) + " \u00b7 " + rate().toFixed(1) + " tx/s";
  }
  function update(dt) {
    spawnAcc += dt * SPAWN_PER_SEC;
    let spawned = 0;
    const cap = maxCols();
    while (spawnAcc >= 1 && queue.length && columns.length < cap && spawned < 2) {
      spawnAcc -= 1;
      spawned++;
      const text = queue.shift();
      const col = freeCol();
      if (col < 0) { queue.unshift(text); spawnAcc = 0; break; }
      columns.push({ col: col, y: 0, chars: text, speed: 7 + Math.random() * 6 });
    }
    if (spawnAcc > 1.5) spawnAcc = 1.5;
    for (let i = columns.length - 1; i >= 0; i--) {
      const c = columns[i];
      c.y += c.speed * dt;
      if (c.y - c.chars.length > rows + 1) columns.splice(i, 1);
    }
  }
  function draw() {
    if (!ctx || !canvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    if (!columns.length) return;
    ctx.font = FONT;
    ctx.textBaseline = "top";
    const buckets = [];
    for (let i = 0; i < colors.length; i++) buckets.push([]);
    for (let ci = 0; ci < columns.length; ci++) {
      const c = columns[ci];
      const n = c.chars.length;
      const head = Math.floor(c.y);
      for (let i = 0; i < n; i++) {
        const row = head - i;
        if (row < 0 || row >= rows) continue;
        const ch = c.chars.charAt(n - 1 - i);
        if (ch === " ") continue;
        const t = n <= 1 ? 0 : i / (n - 1);
        const bi = Math.min(colors.length - 1, Math.round(t * (colors.length - 1)));
        const b = buckets[bi];
        b.push(c.col * glyphW, row * glyphH, ch);
      }
    }
    for (let bi = colors.length - 1; bi >= 0; bi--) {
      const b = buckets[bi];
      if (!b.length) continue;
      ctx.fillStyle = colors[bi];
      for (let i = 0; i < b.length; i += 3) ctx.fillText(b[i + 2], b[i], b[i + 1]);
    }
  }
  function frame(now) {
    if (!active) return;
    if (!lastFrame) lastFrame = now;
    const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0);
    lastFrame = now;
    if (document.hidden) {
      raf = requestAnimationFrame(frame);
      return;
    }
    if (window.scrollX !== savedX || window.scrollY !== savedY) restoreScroll();
    if (running()) { stop(); return; }
    update(dt);
    draw();
    paintHud(false);
    if (active) raf = requestAnimationFrame(frame);
  }
  function hangup() {
    gen++;
    if (retry) { clearTimeout(retry); retry = 0; }
    live = false;
    const s = ws;
    ws = null;
    if (!s) return;
    s.onopen = s.onmessage = s.onerror = s.onclose = null;
    try {
      if (s.readyState === 1) s.send(JSON.stringify({ command: "unsubscribe", id: "lj-saver-unsub", streams: ["transactions"] }));
    } catch (e) {}
    try { s.close(); } catch (e) {}
  }
  function armFailover(my) {
    if (retry) clearTimeout(retry);
    retry = setTimeout(() => {
      retry = 0;
      if (!active || document.hidden || gen !== my) return;
      si = (si + 1) % SERVERS.length;
      connect();
    }, 400);
  }
  function markLive(url) {
    live = true;
    offline = false;
    server = url;
    if (offlineTimer) { clearTimeout(offlineTimer); offlineTimer = 0; }
    paintHud(true);
  }
  function armOffline() {
    if (offlineTimer) clearTimeout(offlineTimer);
    offlineTimer = setTimeout(() => {
      offlineTimer = 0;
      if (!active || live) return;
      if (document.hidden) { armOffline(); return; }
      offline = true;
      paintHud(true);
    }, OFFLINE_MS);
  }
  function noteTx(msg, url) {
    const tx = msg.transaction || msg.tx_json || {};
    const hash = String(tx.hash || msg.hash || "");
    if (hash) {
      if (seenHash.has(hash)) return;
      seenHash.add(hash);
      seenOrder.push(hash);
      if (seenOrder.length > 400) seenHash.delete(seenOrder.shift());
    }
    txSeen++;
    seenAt.push(Date.now());
    if (typeof msg.ledger_index === "number" && isFinite(msg.ledger_index)) ledger = msg.ledger_index;
    const text = txText(msg);
    if (text) {
      queue.push(text);
      if (queue.length > 48) queue.splice(0, queue.length - 48);
    }
    markLive(url);
  }
  function connect() {
    if (!active || document.hidden) return;
    if (typeof WebSocket !== "function") { offline = true; paintHud(true); return; }
    hangup();
    const my = gen;
    const url = SERVERS[si % SERVERS.length];
    let sock;
    try { sock = new WebSocket(url); }
    catch (e) { armFailover(my); return; }
    ws = sock;
    const kill = setTimeout(() => { if (my === gen) { try { sock.close(); } catch (e) {} } }, 4000);
    sock.onopen = () => {
      if (my !== gen) { try { sock.close(); } catch (e) {} return; }
      try { sock.send(JSON.stringify({ command: "subscribe", id: "lj-saver-sub", streams: ["transactions"] })); }
      catch (e) {}
    };
    sock.onmessage = (ev) => {
      if (my !== gen) return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "response" || msg.id === "lj-saver-sub") {
        if (msg.status === "success" && !msg.error) { clearTimeout(kill); markLive(url); }
        else { try { sock.close(); } catch (e) {} }
        return;
      }
      if (msg.type !== "transaction" || msg.validated === false) return;
      if (!msg.transaction && !msg.tx_json) return;
      clearTimeout(kill);
      noteTx(msg, url);
    };
    sock.onerror = () => {};
    sock.onclose = () => {
      clearTimeout(kill);
      if (my !== gen) return;
      if (ws === sock) ws = null;
      live = false;
      if (!active || document.hidden) return;
      armFailover(my);
    };
  }
  function restoreScroll() {
    if (Math.abs(window.scrollX - savedX) < 0.5 && Math.abs(window.scrollY - savedY) < 0.5) return;
    restoring = true;
    try { window.scrollTo({ left: savedX, top: savedY, behavior: "instant" }); }
    catch (e) { window.scrollTo(savedX, savedY); }
    if (Math.abs(window.scrollY - savedY) > 0.5 || Math.abs(window.scrollX - savedX) > 0.5) {
      const root = document.documentElement;
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(savedX, savedY);
      root.style.scrollBehavior = prev;
    }
    restoring = false;
  }
  function resetRain() {
    columns.length = 0;
    queue.length = 0;
    seenAt.length = 0;
    seenHash.clear();
    seenOrder.length = 0;
    spawnAcc = 0;
    txSeen = 0;
    ledger = null;
    live = false;
    offline = false;
    server = "";
    origin = null;
    lastFrame = 0;
  }
  function begin() {
    if (active || holding) return false;
    if (permanentBlock() || transientBlock()) return false;
    savedX = window.scrollX;
    savedY = window.scrollY;
    build();
    resetRain();
    readPalette();
    resize();
    startedAt = Date.now();
    holding = true;
    block(true);
    active = true;
    overlay.classList.add("hold");
    void overlay.offsetWidth;
    overlay.classList.add("on");
    paintHud(true);
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    si = 0;
    connect();
    armOffline();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (active) resize(); });
    return true;
  }
  function stop() {
    if (!active) return;
    active = false;
    if (overlay) overlay.classList.remove("on");
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (offlineTimer) { clearTimeout(offlineTimer); offlineTimer = 0; }
    hangup();
    restoreScroll();
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => {
      fadeTimer = 0;
      holding = false;
      block(false);
      origin = null;
      if (overlay) overlay.classList.remove("hold");
      restoreScroll();
      armIdle();
    }, FADE_MS);
  }
  // Blocking (non-passive) wheel/touch listeners exist only while the overlay holds the page,
  // so scrolling everywhere else stays on the fast passive path.
  const BLOCK = { capture: true, passive: false };
  let blocking = false;
  function block(on) {
    if (on === blocking) return;
    blocking = on;
    const m = on ? "addEventListener" : "removeEventListener";
    window[m]("wheel", onWheel, BLOCK);
    window[m]("touchstart", onTouchStart, BLOCK);
    window[m]("touchmove", onTouchMove, BLOCK);
    window[m]("touchend", onTouchEnd, BLOCK);
  }
  function swallow(e, exit) {
    if (!holding && !swallowKeys) return false;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (exit && active) stop();
    return true;
  }
  function onKeyDown(e) {
    if (holding || swallowKeys) {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (active) {
        swallowKeys = true;
        if (keyTimer) clearTimeout(keyTimer);
        keyTimer = setTimeout(() => { swallowKeys = false; keyTimer = 0; }, 1200);
        stop();
      }
      return;
    }
    onActivity();
  }
  function onKeyUp(e) {
    if (!(holding || swallowKeys)) return;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    swallowKeys = false;
    if (keyTimer) { clearTimeout(keyTimer); keyTimer = 0; }
  }
  function onKeyPress(e) { swallow(e, false); }
  function onPointerDown(e) {
    if (holding) { swallow(e, true); return; }
    onActivity();
  }
  function onPointerUp(e) { if (holding) swallow(e, false); }
  function onPointerMove(e) {
    if (holding) {
      if (Date.now() - startedAt < 600) { origin = { x: e.clientX, y: e.clientY }; return; }
      if (!origin) { origin = { x: e.clientX, y: e.clientY }; return; }
      const dx = e.clientX - origin.x, dy = e.clientY - origin.y;
      if (dx * dx + dy * dy < MOVE2) return;
      swallow(e, true);
      return;
    }
    onActivity();
  }
  function onMouseDown(e) { if (holding) swallow(e, true); }
  function onMouseUp(e) { if (holding) swallow(e, false); }
  function onClick(e) { if (holding) swallow(e, true); }
  function onContext(e) { if (holding) swallow(e, true); }
  function onWheel(e) {
    if (holding) { swallow(e, true); return; }
    onActivity();
  }
  function onTouchStart(e) {
    if (holding) { swallow(e, true); return; }
    onActivity();
  }
  function onTouchMove(e) { if (holding) swallow(e, false); }
  function onTouchEnd(e) { if (holding) swallow(e, false); }
  function onScroll() {
    if (restoring) return;
    if (holding) { restoreScroll(); return; }
    onActivity();
  }
  function onActivity() {
    if (active || holding) return;
    const now = Date.now();
    if (now - lastBump < 400) return;
    lastBump = now;
    armIdle();
  }
  function armIdle() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = 0;
    if (active || holding) return;
    if (!fineHover() || permanentBlock() || transientBlock()) return;
    idleTimer = setTimeout(onIdle, IDLE_MS);
  }
  function onIdle() {
    idleTimer = 0;
    if (!fineHover() || permanentBlock()) return;
    if (transientBlock()) { idleTimer = setTimeout(onIdle, 4000); return; }
    begin();
  }
  function onVis() {
    if (document.hidden) {
      if (active) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        hangup();
      }
      return;
    }
    if (active) {
      lastFrame = 0;
      connect();
      if (!raf) raf = requestAnimationFrame(frame);
      if (!live) armOffline();
    } else armIdle();
  }
  function requestStart(explicit) {
    if (active) return true;
    if (holding) return false;
    const why = permanentBlock();
    if (why) return false;
    if (explicit) {
      const a = document.activeElement;
      if (a && a !== document.body && a.blur) a.blur();
    }
    if (transientBlock()) return false;
    return begin();
  }
  function forceTry(n) {
    if (active || holding || permanentBlock()) return;
    if (transientBlock()) {
      if (n < 48) setTimeout(() => forceTry(n + 1), 250);
      return;
    }
    begin();
  }
  function say(print, text) { if (typeof print === "function") print(text); }

  window.__lj = window.__lj || {};
  __lj.cmds = __lj.cmds || {};
  __lj.cmds.saver = {
    help: "watch live XRPL transactions",
    run(args, print) {
      const why = permanentBlock();
      if (why) { say(print, "saver off \u00b7 " + why); return; }
      const a = document.activeElement;
      if (a && a !== document.body && a.blur) a.blur();
      const soft = transientBlock();
      if (soft) { say(print, "saver off \u00b7 " + soft); return; }
      if (!begin()) { say(print, "saver off"); return; }
      say(print, "saver on \u00b7 any key to exit");
    }
  };
  window.__saver = {
    start() { return requestStart(true); },
    stop() { stop(); },
    active() { return active; },
    stats() {
      return {
        connected: !!(live && ws && ws.readyState === 1),
        server: server || "",
        txSeen: txSeen,
        ledger: ledger
      };
    }
  };

  addEventListener("keydown", onKeyDown, true);
  addEventListener("keyup", onKeyUp, true);
  addEventListener("keypress", onKeyPress, true);
  addEventListener("pointerdown", onPointerDown, true);
  addEventListener("pointerup", onPointerUp, true);
  addEventListener("pointermove", onPointerMove, true);
  addEventListener("mousedown", onMouseDown, true);
  addEventListener("mouseup", onMouseUp, true);
  addEventListener("click", onClick, true);
  addEventListener("auxclick", onClick, true);
  addEventListener("contextmenu", onContext, true);
  addEventListener("wheel", onActivity, { passive: true });
  addEventListener("touchstart", onActivity, { passive: true });
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { if (active) resize(); });
  document.addEventListener("visibilitychange", onVis);
  document.addEventListener("focusout", () => { if (!active) setTimeout(armIdle, 0); });
  window.addEventListener("beforeprint", () => { printLock = true; stop(); });
  window.addEventListener("afterprint", () => { printLock = false; armIdle(); });
  const coarseQ = matchMedia("(pointer: coarse)");
  if (fineQ.addEventListener) fineQ.addEventListener("change", () => { if (permanentBlock()) stop(); else armIdle(); });
  if (coarseQ.addEventListener) coarseQ.addEventListener("change", () => { if (permanentBlock()) stop(); else armIdle(); });
  if (reduceQ.addEventListener) reduceQ.addEventListener("change", () => { if (permanentBlock()) stop(); else armIdle(); });
  if (printQ.addEventListener) printQ.addEventListener("change", () => { if (printing()) stop(); });

  armIdle();
  if (flag("saver")) setTimeout(() => forceTry(0), FORCE_MS);
})();
