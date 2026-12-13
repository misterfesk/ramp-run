// Ramp Run v2: core engine (canvas, loop, input, audio, fx, rng, storage)
(function () {
  "use strict";
  var G = (window.G = {});
  var Q = new URLSearchParams(location.search);
  G.flags = {
    unlock: Q.get("unlock") === "all",
    seed: Q.get("seed") ? parseInt(Q.get("seed"), 10) : null,
    bot: Q.get("bot") === "1",
    scale: parseFloat(Q.get("scale")) || 0,
    manual: Q.get("manual") === "1",
    nosave: Q.get("nosave") === "1",
    ext: Q.get("ext") === "1",           // bot publishes intents; the test drives real keyboard/mouse events
    layout: Q.get("layout") || "",       // "portrait" forces the phone layout (dev)
    hint: Q.get("hint") || "",           // "touch" | "kb" forces the hint style (dev)
    plain: Q.get("plain") === "1"        // ?plain=1 disables the hit-stop micro-freeze
  };
  G.W = 360; G.H = 640;
  G.P = { paper: "#f4ecd8", paper2: "#e6d9b6", ink: "#231f20", orange: "#ff6b35", teal: "#1f9d8f", teal2: "#157568",
    mustard: "#f2b134", sky: "#bfe3dc", card: "#fffaf0", red: "#e5484d", blue: "#3b82f6", grey: "#8a8577", night: "#17151f", green: "#3fbf6f" };
  G.FONT = 'ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono","DejaVu Sans Mono",monospace';

  var cv = document.getElementById("game");
  var ctx = cv.getContext("2d");
  G.cv = cv; G.ctx = ctx;
  // View: logical height is always 640. Portrait/phone keeps the 360x640 view exactly. A landscape window gets a wider view
  // (VW = 640 * aspect) with the same 360-wide play column in the middle and HUD panels / scenery on either side.
  G.VW = 360; G.OX = 0; G.wide = false;
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight, dpr = window.devicePixelRatio || 1;
    var asp = vw / Math.max(1, vh);
    var wide = asp >= 1.25 && G.flags.layout !== "portrait";
    var VW = wide ? Math.min(1536, Math.floor(640 * asp)) : 360;
    var cssH = wide ? vh : Math.min(vh, vw * 16 / 9);
    var S = G.flags.scale || Math.min(cssH * dpr / 640, 2400 / 640, 3840 / VW);   // device pixels per logical px (crisp on hi-dpi)
    G.VW = VW; G.OX = (VW - 360) / 2; G.wide = VW > 360; G.S = S; G.dpr = dpr;
    cv.width = Math.round(VW * S); cv.height = Math.round(640 * S);
    cv.style.width = Math.floor(VW * cssH / 640) + "px"; cv.style.height = Math.floor(cssH) + "px";
    if (G.flags.manual && G.render && G.scene) G.render();
  }
  window.addEventListener("resize", resize); window.addEventListener("orientationchange", resize);
  (function watchDpr() { try { var mq = window.matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)"); var f = function () { resize(); watchDpr(); }; if (mq.addEventListener) mq.addEventListener("change", f, { once: true }); } catch (e) {} })();
  resize();

  // ---------- rng ----------
  G.rng = function (seed) {
    var a = seed >>> 0;
    return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  G.shuffle = function (arr, r) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  // ---------- storage (stars only) ----------
  G.save = { stars: {} };
  try { if (!G.flags.nosave) G.save = JSON.parse(localStorage.getItem("rampRunV2") || "null") || G.save; } catch (e) {}
  G.persist = function () { try { if (!G.flags.nosave) localStorage.setItem("rampRunV2", JSON.stringify(G.save)); } catch (e) {} };

  // ---------- audio: 4 synthesized blips ----------
  var AC = null; G.muted = false;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return AC; }
  G.sfx = function (name) {
    if (G.muted) return; var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.connect(g); g.connect(a.destination);
    var cfg = { swish: ["triangle", 520, 300, 0.07, 0.08], catch: ["square", 660, 1320, 0.06, 0.16], hit: ["sawtooth", 160, 50, 0.12, 0.22], stamp: ["square", 220, 110, 0.09, 0.12] }[name] || ["sine", 440, 440, 0.05, 0.1];
    o.type = cfg[0]; o.frequency.setValueAtTime(cfg[1], t); o.frequency.exponentialRampToValueAtTime(cfg[2], t + cfg[4]);
    g.gain.setValueAtTime(cfg[3], t); g.gain.exponentialRampToValueAtTime(0.0001, t + cfg[4]);
    o.start(t); o.stop(t + cfg[4] + 0.02);
  };

  // ---------- fx ----------
  G.parts = []; G.shakeA = 0; G.freezeT = 0; G.flashT = 0; G.flashC = "#fff"; G.cap = null;
  G.shake = function (a) { G.shakeA = Math.max(G.shakeA, a); };
  G.freeze = function (t) { if (G.flags.plain) return; G.freezeT = Math.max(G.freezeT, t); };
  G.flash = function (c, t) { G.flashC = c; G.flashT = t || 0.15; };
  G.burst = function (x, y, n, cols, spd, opts) {
    opts = opts || {};
    for (var i = 0; i < n; i++) {
      var a = (opts.dir != null ? opts.dir + (Math.random() - 0.5) * (opts.spread || 1.2) : Math.random() * Math.PI * 2);
      var v = spd * (0.4 + Math.random() * 0.8);
      G.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: opts.life || 0.6, max: opts.life || 0.6, c: cols[i % cols.length], s: opts.size || (3 + Math.random() * 4), g: opts.g == null ? 500 : opts.g, wedge: opts.wedge, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12 });
    }
  };
  G.caption = function (text, icon, col) { G.cap = { text: text, icon: icon || "!", col: col || G.P.orange, t: 0 }; };
  function updFx(dt) {
    for (var i = G.parts.length - 1; i >= 0; i--) { var p = G.parts[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += p.vr * dt; if (p.life <= 0) G.parts.splice(i, 1); }
    G.shakeA = Math.max(0, G.shakeA - dt * 30); G.flashT = Math.max(0, G.flashT - dt);
    if (G.cap) { G.cap.t += dt; if (G.cap.t > 1.6) G.cap = null; }
  }
  function drawFx(c) {
    G.parts.forEach(function (p) {
      c.globalAlpha = Math.max(0, p.life / p.max);
      c.fillStyle = p.c;
      if (p.wedge) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, p.s, 0, 1.1); c.closePath(); c.fill(); c.strokeStyle = G.P.ink; c.lineWidth = 2; c.stroke(); c.restore(); }
      else c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    });
    c.globalAlpha = 1;
    if (G.cap) {
      var k = G.cap.t, sc = k < 0.12 ? 0.6 + k * 3.4 : 1, a = 1, yo = 0;
      if (k > 1.35) { var e2 = (k - 1.35) / 0.25; sc = 1 - 0.35 * e2; yo = -46 * e2 * e2; } // exit by shrinking and lifting, never a lingering translucent ghost
      c.save(); c.globalAlpha = a; c.translate(G.fw() / 2, 150 + yo); c.rotate(-0.05); c.scale(sc, sc);
      c.font = "900 22px " + G.FONT; var tw = c.measureText(G.cap.text).width + 64;
      c.fillStyle = G.P.ink; c.fillRect(-tw / 2 + 5, -24 + 5, tw, 48);
      c.fillStyle = G.cap.col; c.fillRect(-tw / 2, -24, tw, 48); c.strokeStyle = G.P.ink; c.lineWidth = 4; c.strokeRect(-tw / 2, -24, tw, 48);
      c.fillStyle = G.P.card; c.beginPath(); c.arc(-tw / 2 + 24, 0, 13, 0, 7); c.fill(); c.fillStyle = G.cap.col; c.font = "900 18px " + G.FONT; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(G.cap.icon, -tw / 2 + 24, 1);
      c.fillStyle = G.P.card; c.font = "900 22px " + G.FONT; c.textAlign = "left"; c.fillText(G.cap.text, -tw / 2 + 46, 2);
      c.restore();
    }
    if (G.flashT > 0) { c.globalAlpha = Math.min(0.6, G.flashT * 4); c.fillStyle = G.flashC; c.fillRect(-2000, -50, 6000, G.H + 100); c.globalAlpha = 1; }
  }

  // ---------- drawing helpers ----------
  G.rr = function (c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  G.box = function (c, x, y, w, h, fill, opts) {
    opts = opts || {}; var sh = opts.shadow == null ? 4 : opts.shadow;
    if (sh) { c.fillStyle = G.P.ink; c.fillRect(x + sh, y + sh, w, h); }
    c.fillStyle = fill; c.fillRect(x, y, w, h); c.strokeStyle = G.P.ink; c.lineWidth = opts.lw || 3; c.strokeRect(x, y, w, h);
  };
  G.text = function (c, s, x, y, size, col, align, weight) {
    c.font = (weight || 900) + " " + size + "px " + G.FONT; c.fillStyle = col || G.P.ink; c.textAlign = align || "left"; c.textBaseline = "middle"; c.fillText(s, x, y);
  };
  G.circle = function (c, x, y, r, fill, stroke, lw) { c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } };
  G.cog = function (c, x, y, r, ang, col) {
    c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col || G.P.ink;
    for (var i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillRect(-r * 0.22, -r * 1.25, r * 0.44, r * 0.5); }
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = G.P.paper; c.beginPath(); c.arc(0, 0, r * 0.38, 0, 7); c.fill(); c.restore();
  };

  // ---------- coins (visual identity, not brand logos) ----------
  G.drawCoin = function (c, x, y, r, coin, opts) {
    opts = opts || {}; var sx = opts.sx || 1, sy = opts.sy || 1, spin = opts.spin || 0;
    c.save(); c.translate(x, y); c.scale(sx, sy);
    G.circle(c, 0, 0, r + 3, G.P.ink);
    G.circle(c, 0, 0, r, coin.col);
    c.strokeStyle = "rgba(0,0,0,.22)"; c.lineWidth = 2;
    for (var i = 0; i < 10; i++) { var a = spin + i * Math.PI / 5; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke(); }
    G.circle(c, 0, 0, r * 0.72, null, "rgba(255,255,255,.35)", 2);
    G.text(c, coin.sym, 0, 1, Math.round(r * 1.05), coin.symCol || G.P.card, "center");
    c.restore();
  };

  // ---------- input ----------
  G.input = { down: false, x: 0, y: 0, vx: 0, sx: 0, sy: 0, st: 0, type: "mouse", inside: false };
  G.lastInput = "";
  function colX() { return G.scene && G.scene.fullWidth ? 0 : G.OX; }
  G.colX = colX;
  G.fw = function () { return G.scene && G.scene.fullWidth ? G.VW : G.W; };
  // x,y are in the active scene's own coordinates (column coordinates, or view coordinates for fullWidth scenes); vx is always view x
  function toLogical(e) { var b = cv.getBoundingClientRect(); var vx = (e.clientX - b.left) / b.width * G.VW; return { x: vx - colX(), y: (e.clientY - b.top) / b.height * G.H, vx: vx }; }
  G.hintMode = function () {
    if (G.flags.hint) return G.flags.hint; if (G.lastInput) return G.lastInput;
    var coarse = false; try { coarse = window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(hover: hover)").matches; } catch (e) {}
    return coarse ? "touch" : "kb";
  };
  G.keycap = function (c, x, y, label, w) { w = w || 24; G.box(c, x - w / 2, y - 12, w, 24, G.P.card, { shadow: 2, lw: 2 }); G.text(c, label, x, y, label.length > 2 ? 9 : 12, G.P.ink, "center"); };

  // ---------- pause ----------
  G.paused = false; G.pt = 0;
  function pauseRects() { var x = G.VW / 2 - 100; return [{ id: "resume", label: "RESUME", key: "P", x: x, y: 276, w: 200, h: 44 }, { id: "menu", label: "MENU", key: "Q", x: x, y: 332, w: 200, h: 44 }, { id: "sound", label: "SOUND " + (G.muted ? "OFF" : "ON"), key: "M", x: x, y: 388, w: 200, h: 44 }]; }
  function pauseDo(id) {
    if (id === "resume") G.paused = false;
    else if (id === "menu") { G.paused = false; G.setScene(G.Menu); }
    else if (id === "sound") G.muted = !G.muted;
  }
  function pauseAction(a) { if (a === "pause" || a === "enter" || a === "space") pauseDo("resume"); else if (a === "back") pauseDo("menu"); }
  function pauseClick(vx, y) { pauseRects().forEach(function (r) { if (vx >= r.x && vx <= r.x + r.w && y >= r.y && y <= r.y + r.h) { G.sfx("stamp"); pauseDo(r.id); } }); }
  G.setPaused = function (v) { G.paused = v; };
  G.pauseRects = pauseRects;
  function drawPause(c) {
    var VW = G.VW, P = G.P; c.fillStyle = "rgba(23,21,31,.62)"; c.fillRect(0, 0, VW, G.H);
    G.box(c, VW / 2 - 130, 190, 260, 296, P.card, { shadow: 6 });
    G.box(c, VW / 2 - 130, 190, 260, 56, P.ink, { shadow: 0 }); G.text(c, "PAUSED", VW / 2, 218, 26, P.card, "center");
    var I = G.input;
    pauseRects().forEach(function (r) {
      var hov = I.type === "mouse" && I.inside && I.vx >= r.x && I.vx <= r.x + r.w && I.y >= r.y && I.y <= r.y + r.h;
      G.box(c, r.x, r.y - (hov ? 2 : 0), r.w, r.h, r.id === "resume" ? P.mustard : hov ? P.sky : P.paper, { shadow: hov ? 5 : 3 });
      G.text(c, r.label, r.x + 16, r.y + r.h / 2 - (hov ? 2 : 0), 14, P.ink, "left");
      if (G.hintMode() === "kb") G.keycap(c, r.x + r.w - 24, r.y + r.h / 2 - (hov ? 2 : 0), r.key, 24);
    });
    G.text(c, "your run is frozen", VW / 2, 462, 9, P.grey, "center", 700);
  }

  G.emit = function (a, x, y) {
    ac();
    if (G.paused) { pauseAction(a); return; }
    if (a === "pause" && G.scene && G.scene.canPause && G.scene.canPause()) { G.paused = true; G.sfx("stamp"); return; }
    if (G.scene && G.scene.onAction) G.scene.onAction(a, x, y);
  };
  cv.addEventListener("pointerdown", function (e) {
    e.preventDefault(); ac(); var p = toLogical(e); var I = G.input;
    I.type = e.pointerType || "mouse"; G.lastInput = (I.type === "touch" || I.type === "pen") ? "touch" : "kb"; I.inside = true;
    I.down = true; I.x = I.sx = p.x; I.y = I.sy = p.y; I.vx = p.vx; I.st = performance.now(); I.swiped = false; I.ignore = false;
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    if (G.paused) { I.ignore = true; pauseClick(p.vx, p.y); return; }
    if (G.scene && G.scene.onPointer) G.scene.onPointer("down", p.x, p.y);
  });
  cv.addEventListener("pointermove", function (e) {
    var p = toLogical(e); var I = G.input; I.type = e.pointerType || "mouse"; I.inside = true; I.x = p.x; I.y = p.y; I.vx = p.vx;
    if (G.paused) return;
    if (G.scene && G.scene.onPointer) G.scene.onPointer("move", p.x, p.y);
    if (I.down && !I.swiped && G.scene && G.scene.swipes) { var dx = p.x - I.sx, dy = p.y - I.sy; if (Math.abs(dx) > 26 || Math.abs(dy) > 26) { I.swiped = true; G.emit(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")); } }
  });
  cv.addEventListener("pointerup", function (e) {
    var p = toLogical(e); var I = G.input; I.down = false; I.vx = p.vx;
    if (I.ignore) { I.ignore = false; return; }
    if (G.paused) return;
    if (G.scene && G.scene.onPointer) G.scene.onPointer("up", p.x, p.y);
    if (!I.swiped && Math.hypot(p.x - I.sx, p.y - I.sy) < 14 && performance.now() - I.st < 400) G.emit("tap", p.x, p.y);
  });
  cv.addEventListener("pointerleave", function () { G.input.inside = false; if (G.scene && G.scene.onPointer) G.scene.onPointer("leave", -1, -1); });
  cv.addEventListener("pointercancel", function () { G.input.down = false; });
  G.keys = {};
  window.addEventListener("keydown", function (e) {
    var k = e.key; G.keys[k] = true;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var map = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", " ": "space", Enter: "enter",
      Escape: "pause", p: "pause", P: "pause", q: "back", Q: "back", m: "mute", M: "mute" };
    if (map[k]) { e.preventDefault(); G.lastInput = "kb"; if (!e.repeat) { if (map[k] === "mute") G.muted = !G.muted; else G.emit(map[k]); } }
  });
  window.addEventListener("keyup", function (e) { G.keys[e.key] = false; });
  // never lose a run to a stray alt-tab: auto-pause when the window loses focus
  function autoPause() { if (!G.flags.manual && !G.paused && G.scene && G.scene.canPause && G.scene.canPause()) G.paused = true; }
  window.addEventListener("blur", autoPause);
  document.addEventListener("visibilitychange", function () { if (document.hidden) autoPause(); });

  // ---------- scenes & loop ----------
  G.time = 0;
  // scene change: a short soft dip through dark (no wipe)
  var snap = document.createElement("canvas"), snapOk = false;
  G.trans = null;
  G.setScene = function (s, arg) {
    if (G.scene) { snap.width = cv.width; snap.height = cv.height; snap.getContext("2d").drawImage(cv, 0, 0); snapOk = true; G.trans = { t: 0, dur: 0.25 }; }
    G.parts = []; G.cap = null; G.paused = false; cv.style.cursor = ""; G.scene = s; if (s.enter) s.enter(arg);
  };
  G.step = function (dt) {
    if (G.paused) { G.pt += dt; return; }
    G.time += dt;
    if (G.trans) { G.trans.t += dt; if (G.trans.t >= G.trans.dur) G.trans = null; }
    if (G.freezeT > 0) { G.freezeT -= dt; } else if (G.scene && G.scene.update) G.scene.update(dt);
    updFx(dt);
  };
  G.render = function () {
    var c = ctx; c.setTransform(G.S, 0, 0, G.S, 0, 0);
    var cx = colX(), sx = (Math.random() - 0.5) * G.shakeA, sy = (Math.random() - 0.5) * G.shakeA;
    c.save(); c.translate(cx + sx, sy);
    if (G.scene && G.scene.draw) G.scene.draw(c);
    drawFx(c);
    c.restore();
    if (G.scene && G.scene.drawUI) { c.save(); c.translate(cx, 0); G.scene.drawUI(c); c.restore(); }
    if (G.trans && snapOk) drawTrans(c);
    if (G.paused) drawPause(c);
  };
  function drawTrans(c) {   // soft dip through dark: old frame fades to ink, then the new scene fades in
    var k = Math.min(1, G.trans.t / G.trans.dur);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (k < 0.5) { c.drawImage(snap, 0, 0, cv.width, cv.height); c.globalAlpha = k * 2; }
    else c.globalAlpha = 1 - (k - 0.5) * 2;
    c.fillStyle = G.P.ink; c.fillRect(0, 0, cv.width, cv.height);
    c.restore();
  }
  var last = performance.now();
  function frame(now) { var dt = Math.min(0.05, (now - last) / 1000); last = now; if (!G.flags.manual) { G.step(dt); G.render(); } requestAnimationFrame(frame); }
  G.start = function () { requestAnimationFrame(frame); };
  // deterministic stepping (dev)
  window.__advance = function (ms) { var n = Math.round(ms / (1000 / 60)); for (var i = 0; i < n; i++) G.step(1 / 60); G.render(); return G.scene && G.scene.name; };
})();
