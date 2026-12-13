// Ramp Run v2: coin select, results, share card
(function () {
  "use strict";
  var P = G.P;
  var LIST = ["usdt", "xrp", "eth", "btc", "crypto"];
  var META = { usdt: "~30s \u00B7 easy", xrp: "~25s \u00B7 fast", eth: "~30s \u00B7 tricky", btc: "~70s \u00B7 heavy", crypto: "~20s \u00B7 drag" };
  function total() { var s = 0; ["usdt", "xrp", "eth", "btc"].forEach(function (k) { s += G.save.stars[k] || 0; }); return s; }
  G.unlocked = function (id) {
    if (G.flags.unlock) return true; var st = G.save.stars;
    return id === "usdt" || (id === "xrp" && (st.usdt || 0) >= 1) || (id === "eth" && (st.xrp || 0) >= 1) || (id === "btc" && total() >= 6) || (id === "crypto" && !!G.save.played);
  };
  var NEED = { xrp: "1\u2605 on USDT", eth: "1\u2605 on XRP", btc: "6\u2605 total", crypto: "finish any coin" };
  function trapCount(id) { return G.COINS[id].segs.filter(function (s) { return ["lanes_usdt", "lanes_eth", "portal_evm", "portal_btc", "memo", "drone", "tds", "gas", "chest", "storm", "claw"].indexOf(s) >= 0; }).length; }
  function start(id) { if (!G.unlocked(id)) { G.shake(6); G.sfx("hit"); return; } G.sfx("stamp"); if (id === "crypto") G.setScene(G.Crypto); else G.setScene(G.Run, id); }
  G.start_ = start;
  function stars(c, x, y, n, of, s) { for (var i = 0; i < (of || 3); i++) star(c, x + i * (s * 2.3), y, s, i < n); }
  function star(c, x, y, r, on) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fillStyle = on ? P.mustard : P.paper2; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2; c.stroke(); }
  G.star = star;
  function bgTiles(c, t) {
    var fw = G.scene && G.scene.fullWidth, A = fw ? 0 : G.OX, x0 = -A - 80, x1 = (fw ? G.VW : 360) + A + 80;
    c.fillStyle = P.teal; c.fillRect(x0, 0, x1 - x0, G.H);
    c.fillStyle = P.teal2; var sh = t * 12 % 80;
    for (var y = -40; y < G.H + 40; y += 40) for (var x = Math.floor(x0 / 40) * 40; x < x1 + 80; x += 40) if ((((x + y) / 40) % 2 + 2) % 2 === 0) c.fillRect(x - sh, y + sh - 40, 40, 40);
  }
  var sel = 0, T = 0, hov = -1, lastCoin = 0, lift = [0, 0, 0, 0, 0];
  var TLAB = { lanes_usdt: "network lanes", lanes_eth: "network lanes", portal_evm: "poisoned address", portal_btc: "poisoned address", memo: "memo lock", drone: "fake support", claw: "claw link", tds: "fake 3DS door", gas: "gas waves", chest: "approval chest", storm: "fee storm", shortcut: "shortcut bridge" };
  function trapLabels(id) { var seen = {}, out = []; G.COINS[id].segs.forEach(function (sg) { var l = TLAB[sg]; if (l && !seen[l]) { seen[l] = 1; out.push(l); } }); return out; }
  function wideRects() {
    var VW = G.VW, gap = 16, cw = Math.min(250, Math.floor((VW - 80 - 3 * gap) / 4)), tot = 4 * cw + 3 * gap, x0 = Math.round((VW - tot) / 2), y = 142, ch = 292, r = [];
    for (var i = 0; i < 4; i++) r.push({ x: x0 + i * (cw + gap), y: y, w: cw, h: ch });
    r.push({ x: x0, y: y + ch + gap, w: tot, h: 92 });
    return r;
  }
  function hitIdx(x, y) {
    if (G.wide) { var rs = wideRects(); for (var i = 0; i < rs.length; i++) if (x >= rs[i].x && x <= rs[i].x + rs[i].w && y >= rs[i].y && y <= rs[i].y + rs[i].h) return i; return -1; }
    var j = Math.floor((y - 140) / 88); return (j >= 0 && j < 5 && x >= 24 && x <= 336 && (y - 140) % 88 < 78) ? j : -1;
  }
  // test hooks
  G.menuRects = function () { return G.wide ? wideRects() : LIST.map(function (_, i) { return { x: 24, y: 140 + i * 88, w: 312, h: 78 }; }); };
  G.menuState = function () { return { sel: sel, hov: hov }; };
  G.Menu = {
    name: "menu", swipes: false, fullWidth: true,
    enter: function () { T = 0; hov = -1; },
    update: function (dt) {
      T += dt;
      for (var i = 0; i < 5; i++) lift[i] += ((i === sel ? 1 : 0) - lift[i]) * Math.min(1, dt * 14);
      G.cv.style.cursor = hov >= 0 ? (G.unlocked(LIST[hov]) ? "pointer" : "not-allowed") : "";
    },
    onPointer: function (k, x, y) {
      if (k === "leave") { hov = -1; return; }
      if (k === "move" && G.input.type !== "mouse") return;
      var i = hitIdx(x, y); if (k === "move") hov = i; if (i >= 0) { sel = i; if (i < 4) lastCoin = i; }
    },
    onAction: function (a, x, y) {
      if (a === "left" || (a === "up" && !G.wide)) sel = (sel + 4) % 5;
      else if (a === "right" || (a === "down" && !G.wide)) sel = (sel + 1) % 5;
      else if (a === "down" && G.wide) { if (sel < 4) lastCoin = sel; sel = 4; }
      else if (a === "up" && G.wide) { sel = sel === 4 ? lastCoin : sel; }
      else if (a === "enter" || a === "space") start(LIST[sel]);
      else if (a === "tap") {
        if (G.wide ? (y > 590 && x > G.VW - 120) : (y > 596 && x > 270)) { G.muted = !G.muted; return; }
        var i = hitIdx(x, y); if (i >= 0) { sel = i; start(LIST[i]); }
      }
      if (sel < 4) lastCoin = sel;
    },
    draw: function (c) { if (G.wide) drawWide(c); else drawNarrow(c); }
  };
  function drawNarrow(c) {
      bgTiles(c, T);
      // title
      G.box(c, 24, 22, 312, 96, P.card, { shadow: 5 });
      G.text(c, "RAMP RUN", 180, 58, 34, P.ink, "center");
      G.text(c, "card \u2192 coin \u2192 wallet. dodge the scams.", 180, 92, 10, P.grey, "center", 700);
      var rx = ((T * 70) % 400) - 20; G.drawCoin(c, rx, 116, 10, G.COINS.usdt, { spin: T * 6 });
      LIST.forEach(function (id, i) {
        var y = 140 + i * 88, on = G.unlocked(id), hi = i === sel;
        G.box(c, 24 + (hi ? -4 : 0), y, 312 + (hi ? 8 : 0), 78, on ? (id === "crypto" ? P.night : P.card) : "#d9ceb2", { shadow: hi ? 6 : 4 });
        if (id === "crypto") {
          for (var k = 0; k < 140; k++) { c.fillStyle = ["#ff6b35", "#f2b134", "#1f9d8f", "#f4ecd8", "#5b6edc"][k % 5]; c.fillRect(30 + ((k * 37) % 70), y + 6 + ((k * 53) % 66), 3, 3); }
          G.text(c, "SIGNAL IN THE NOISE", 108, y + 24, 13, P.card); G.text(c, "hash \u00B7 sign \u00B7 verify", 108, y + 44, 9, "#bdb6a5", "left", 700);
          G.text(c, META[id], 108, y + 62, 9, "#bdb6a5", "left", 700);
          stars(c, 274, y + 24, G.save.stars.crypto || 0, 3, 8);
        } else {
          var co = G.COINS[id];
          G.drawCoin(c, 64, y + 39, 24, co, { spin: hi ? T * 4 : 0 });
          G.text(c, co.name, 104, y + 22, 18, P.ink); G.text(c, co.title, 104, y + 42, 10, P.grey);
          G.text(c, META[id] + " \u00B7 " + trapCount(id) + " traps", 104, y + 61, 9, P.ink, "left", 700);
          for (var d = 0; d < 4; d++) { c.fillStyle = d < co.diff ? P.orange : P.paper2; c.fillRect(250 + d * 12, y + 56, 9, 9); c.strokeStyle = P.ink; c.lineWidth = 1.5; c.strokeRect(250 + d * 12, y + 56, 9, 9); }
          stars(c, 258, y + 24, G.save.stars[id] || 0, 3, 8);
        }
        if (!on) { c.fillStyle = "rgba(35,31,32,.55)"; c.fillRect(24, y, 312, 78); G.box(c, 116, y + 24, 128, 30, P.mustard, { shadow: 3 }); G.text(c, "\u26BF " + NEED[id], 180, y + 39, 10, P.ink, "center"); }
      });
      G.text(c, "fan demo \u00B7 not affiliated with MoonPay \u00B7 no real money", 20, 612, 8, P.card, "left", 700);
      G.text(c, G.muted ? "\u266A off" : "\u266A on", 336, 612, 10, P.card, "right");
  }
  function drawWide(c) {
    var VW = G.VW, rs = wideRects();
    bgTiles(c, T);
    G.box(c, VW / 2 - 210, 20, 420, 100, P.card, { shadow: 5 });
    G.text(c, "RAMP RUN", VW / 2, 58, 40, P.ink, "center");
    G.text(c, "card \u2192 coin \u2192 wallet. dodge the scams.", VW / 2, 98, 11, P.grey, "center", 700);
    var cs = ["usdt", "xrp", "eth", "btc"], rx = ((T * 80) % (VW + 80)) - 40; G.drawCoin(c, rx, 126, 9, G.COINS[cs[Math.floor(T * 0.5) % 4]], { spin: T * 6 });
    for (var i = 0; i < 4; i++) {
      var r = rs[i], id = LIST[i], co = G.COINS[id], on = G.unlocked(id), hi = i === sel, lf = lift[i], y = r.y - lf * 8;
      if (hi) { c.fillStyle = P.mustard; c.fillRect(r.x - 5, y - 5, r.w + 10, r.h + 10); }
      G.box(c, r.x, y, r.w, r.h, on ? P.card : "#d9ceb2", { shadow: 4 + lf * 4 });
      c.fillStyle = hi ? P.sky : P.paper2; c.fillRect(r.x + 3, y + 3, r.w - 6, 104);
      c.save(); c.beginPath(); c.rect(r.x + 3, y + 3, r.w - 6, 104); c.clip();
      c.fillStyle = "rgba(35,31,32,.07)"; for (var t2 = -2; t2 < 12; t2++) c.fillRect(r.x + 3 + t2 * 28 - (T * (hi ? 40 : 10)) % 28, y + 3, 14, 104);
      c.restore();
      G.drawCoin(c, r.x + r.w / 2, y + 56, 34 + lf * 4, co, { spin: hi ? T * 5 : T * 0.4 });
      G.text(c, co.name, r.x + 16, y + 132, 24, P.ink); G.text(c, co.title, r.x + 16, y + 154, 11, P.grey);
      G.text(c, META[id].replace("~", "~") + " \u00B7 " + trapCount(id) + " traps", r.x + 16, y + 176, 10, P.ink, "left", 700);
      for (var d = 0; d < 4; d++) { c.fillStyle = d < co.diff ? P.orange : P.paper2; c.fillRect(r.x + 16 + d * 14, y + 190, 10, 10); c.strokeStyle = P.ink; c.lineWidth = 1.5; c.strokeRect(r.x + 16 + d * 14, y + 190, 10, 10); }
      var labs = trapLabels(id), line = 0; for (var q = 0; q < labs.length; q += 2) { G.text(c, labs.slice(q, q + 2).join(" \u00B7 "), r.x + 16, y + 218 + line * 14, 9, P.grey, "left", 700); line++; if (line >= 3) break; }
      stars(c, r.x + 24, y + r.h - 22, G.save.stars[id] || 0, 3, 9);
      if (on && hi) { G.box(c, r.x + r.w - 82, y + r.h - 36, 70, 24, P.mustard, { shadow: 3, lw: 2 }); G.text(c, "PLAY \u25B8", r.x + r.w - 47, y + r.h - 24, 11, P.ink, "center"); }
      if (!on) { c.fillStyle = "rgba(35,31,32,.55)"; c.fillRect(r.x, y, r.w, r.h); G.box(c, r.x + r.w / 2 - 66, y + r.h / 2 - 16, 132, 32, P.mustard, { shadow: 3 }); G.text(c, "\u26BF " + NEED[id], r.x + r.w / 2, y + r.h / 2, 10, P.ink, "center"); }
    }
    // crypto round card: a little patch of static with a coin you can only see while it moves
    var rc = rs[4], hc = sel === 4, yc = rc.y - lift[4] * 6, onc = G.unlocked("crypto");
    if (hc) { c.fillStyle = P.mustard; c.fillRect(rc.x - 5, yc - 5, rc.w + 10, rc.h + 10); }
    G.box(c, rc.x, yc, rc.w, rc.h, P.night, { shadow: 4 + lift[4] * 4 });
    var sw = { x: rc.x + 10, y: yc + 10, w: 150, h: rc.h - 20 }, cell = 5, ang = T * (hc ? 3.2 : 1.6), px = sw.x + sw.w / 2 + Math.cos(ang) * 44, py = sw.y + sw.h / 2 + Math.sin(ang * 1.3) * 18;
    var NP = ["#16141e", "#16141e", "#28243a", "#ff6b35", "#f2b134", "#1f9d8f", "#f4ecd8", "#5b6edc"];
    for (var gy = 0; gy < sw.h / cell; gy++) for (var gx = 0; gx < sw.w / cell; gx++) {
      var cxp = sw.x + gx * cell + cell / 2, cyp = sw.y + gy * cell + cell / 2, inC = Math.hypot(cxp - px, cyp - py) < 16;
      c.fillStyle = inC ? NP[((gx * 7 + gy * 13 + ((gx * gy) % 5)) * 5) % 8] : NP[Math.floor(Math.random() * 8)]; c.fillRect(sw.x + gx * cell, sw.y + gy * cell, cell, cell);
    }
    c.strokeStyle = P.card; c.lineWidth = 2; c.strokeRect(sw.x, sw.y, sw.w, sw.h);
    G.text(c, "SIGNAL IN THE NOISE", rc.x + 182, yc + 28, 20, P.card); G.text(c, "hash \u00B7 sign \u00B7 verify  \u2014  the coin only shows while it moves", rc.x + 182, yc + 54, 10, "#bdb6a5", "left", 700);
    G.text(c, META.crypto + (G.hintMode() === "touch" ? " \u00B7 drag" : " \u00B7 mouse or arrows"), rc.x + 182, yc + 74, 10, "#bdb6a5", "left", 700);
    stars(c, rc.x + rc.w - 100, yc + 34, G.save.stars.crypto || 0, 3, 11);
    if (onc && hc) { G.box(c, rc.x + rc.w - 94, yc + rc.h - 36, 70, 24, P.mustard, { shadow: 3, lw: 2 }); G.text(c, "PLAY \u25B8", rc.x + rc.w - 59, yc + rc.h - 24, 11, P.ink, "center"); }
    if (!onc) { c.fillStyle = "rgba(35,31,32,.6)"; c.fillRect(rc.x, yc, rc.w, rc.h); G.box(c, rc.x + rc.w / 2 - 80, yc + rc.h / 2 - 16, 160, 32, P.mustard, { shadow: 3 }); G.text(c, "\u26BF " + NEED.crypto, rc.x + rc.w / 2, yc + rc.h / 2, 10, P.ink, "center"); }
    // footer: input hints only for the input the player is using
    var by = 584;
    if (G.hintMode() === "touch") { G.text(c, "tap a card to play", VW / 2, by + 14, 12, P.card, "center"); }
    else {
      G.keycap(c, VW / 2 - 150, by + 14, "\u2190"); G.keycap(c, VW / 2 - 122, by + 14, "\u2192"); G.text(c, "choose", VW / 2 - 104, by + 14, 11, P.card, "left");
      G.keycap(c, VW / 2 - 20, by + 14, "\u21B5", 34); G.text(c, "play", VW / 2 + 4, by + 14, 11, P.card, "left");
      G.keycap(c, VW / 2 + 74, by + 14, "M"); G.text(c, "sound", VW / 2 + 94, by + 14, 11, P.card, "left");
    }
    G.text(c, "fan demo \u00B7 not affiliated with MoonPay \u00B7 no real money", 24, 624, 9, "rgba(255,250,240,.85)", "left", 700);
    G.text(c, G.muted ? "\u266A off" : "\u266A on", VW - 24, 624, 10, P.card, "right");
  }

  // ---------- results ----------
  var RS = null;
  var LAB = ["NO HITS", "UNDER PAR", "ALL TRAPS"];
  G.Result = {
    name: "result", swipes: false,
    enter: function (r) { RS = r; RS.t = 0; RS.shown = 0; G.lastResult = r; },
    update: function (dt) { RS.t += dt; var n = Math.min(3, Math.floor((RS.t - 0.5) / 0.35)); if (n > RS.shown) { RS.shown = n; if (RS.stars[n - 1]) { G.sfx("catch"); G.burst(110 + (n - 1) * 70, 250, 14, [P.mustard, P.card], 220, { g: 200, size: 4 }); } } },
    onAction: function (a, x, y) {
      if (a === "enter" || (a === "tap" && y > 540 && x >= 24 && x < 120)) return RS.kind === "crypto" ? G.setScene(G.Crypto) : G.setScene(G.Run, RS.coin.id);
      if (a === "back" || a === "pause" || a === "space" || (a === "tap" && y > 540 && x >= 120 && x < 240)) return G.setScene(G.Menu);
      if (a === "tap" && y > 540 && x >= 240 && x <= 336) G.downloadShare();
    },
    draw: function (c) {
      bgTiles(c, RS.t * 0.3);
      var ok = RS.ok;
      G.box(c, 24, 30, 312, 500, P.card, { shadow: 6 });
      var head = RS.kind === "crypto" ? (ok ? "VERIFIED" : "COMPROMISED") : (ok ? "DELIVERED" : "RUN LOST");
      G.box(c, 24, 30, 312, 54, ok ? P.teal : P.red, { shadow: 0 }); G.text(c, head, 180, 58, 26, P.card, "center");
      if (RS.kind === "run") {
        var r = 10 + 30 * RS.value / 100; G.drawCoin(c, 180, 150, ok ? r : 10, RS.coin, { spin: RS.t * 2 });
        G.text(c, RS.coin.name + " \u00B7 " + RS.coin.title, 180, 200, 11, P.grey, "center");
      } else { G.text(c, "hash \u2192 sign \u2192 verify", 180, 140, 14, P.ink, "center"); G.text(c, "fingerprint " + RS.h + "\u2026", 180, 170, 10, P.grey, "center", 700); }
      for (var i = 0; i < 3; i++) { var on = i < RS.shown && RS.stars[i]; var sc = i < RS.shown ? 1 : 0.6; star(c, 110 + i * 70, 250, 22 * sc, on); G.text(c, RS.kind === "crypto" ? ["NO HITS", "UNDER 70s", "NO FORGERY"][i] : LAB[i], 110 + i * 70, 284, 8, on ? P.ink : P.grey, "center"); }
      var y = 318;
      if (RS.kind === "run") {
        G.text(c, "DELIVERED", 48, y, 10, P.grey); G.text(c, (RS.mult > 1 ? Math.round(RS.value) + " x2 = " : "") + RS.delivered, 312, y, 16, P.ink, "right"); y += 26;
        G.text(c, "TRAPS CAUGHT", 48, y, 10, P.grey); G.text(c, RS.caught + "/" + RS.traps, 312, y, 16, RS.caught === RS.traps ? P.teal2 : P.ink, "right"); y += 26;
        G.text(c, "TIME", 48, y, 10, P.grey); G.text(c, RS.time.toFixed(1) + "s / par " + RS.par + "s", 312, y, 12, P.ink, "right"); y += 30;
        var seen = {}; var ls = RS.hits.filter(function (h) { if (seen[h] || !G.LESSON[h]) return false; seen[h] = 1; return true; }).slice(0, 3);
        if (!ls.length) { G.text(c, "Clean run. Every trap read and dodged.", 180, y + 30, 10, P.teal2, "center"); }
        ls.forEach(function (h, k) { G.box(c, 40, y + k * 46, 280, 40, P.paper, { shadow: 0, lw: 2 }); G.text(c, h, 50, y + k * 46 + 12, 9, P.red); wrap(c, G.LESSON[h], 50, y + k * 46 + 28, 9); });
      } else {
        ["Hash = fingerprint.", "Private key signs.", "Public key verifies.", "Never share the private key."].forEach(function (s, k) { G.text(c, s, 180, y + 6 + k * 30, k === 3 ? 13 : 14, k === 3 ? P.red : P.ink, "center"); });
        G.text(c, "forgeries flicked " + RS.flicked + " \u00B7 " + RS.time.toFixed(1) + "s", 180, y + 138, 10, P.grey, "center", 700);
      }
      [["RETRY", P.mustard], ["COINS", P.card], ["SHARE", P.teal]].forEach(function (b, k) { G.box(c, 24 + k * 110, 552, 92, 42, b[1], { shadow: 4 }); G.text(c, b[0], 70 + k * 110, 573, 13, k === 2 ? P.card : P.ink, "center"); });
      G.text(c, "fan demo \u00B7 not affiliated with MoonPay", 180, 618, 8, P.card, "center", 700);
    }
  };
  function wrap(c, s, x, y, size) { G.text(c, s.length > 50 ? s.slice(0, 50) + "\u2026" : s, x, y, size, P.ink, "left", 700); }

  // ---------- share card 1200x675 ----------
  G.shareCard = function () {
    var r = G.lastResult; if (!r) return null;
    var cv = document.createElement("canvas"); cv.width = 1200; cv.height = 675; var c = cv.getContext("2d"); c.scale(1200 / 640, 675 / 360);
    c.fillStyle = P.teal; c.fillRect(0, 0, 640, 360); G.box(c, 20, 20, 600, 320, P.card, { shadow: 8 });
    G.text(c, "RAMP RUN", 44, 58, 30, P.ink);
    var nm = r.kind === "crypto" ? "SIGNAL IN THE NOISE" : r.coin.name + " \u00B7 " + r.coin.title; G.text(c, nm, 44, 92, 14, P.grey);
    for (var i = 0; i < 3; i++) star(c, 60 + i * 52, 140, 20, r.stars[i]);
    if (r.kind === "run") { G.drawCoin(c, 500, 130, 56, r.coin, {}); G.text(c, (r.ok ? "delivered " + r.delivered : "run lost") + " \u00B7 caught " + r.caught + "/" + r.traps + " traps", 44, 200, 15, P.ink);
      var miss = r.hits.filter(function (h) { return G.LESSON[h]; }); G.text(c, miss.length ? "fell for: " + Array.from(new Set(miss)).join(", ").toLowerCase() : "fell for nothing.", 44, 232, 13, miss.length ? P.red : P.teal2); }
    else { G.text(c, "hash \u00B7 sign \u00B7 verify  " + (r.ok ? "\u2713" : "\u2717"), 44, 200, 16, P.ink); G.text(c, "never share the private key.", 44, 232, 13, P.red); }
    G.text(c, "fan demo \u00B7 not affiliated with MoonPay \u00B7 no real money", 44, 312, 11, P.grey, "left", 700);
    return cv.toDataURL("image/png");
  };
  G.downloadShare = function () { var u = G.shareCard(); if (!u) return; var a = document.createElement("a"); a.href = u; a.download = "ramp-run.png"; document.body.appendChild(a); a.click(); a.remove(); G.sfx("stamp"); };
})();
