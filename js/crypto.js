// Ramp Run v2: "Signal in the Noise" crypto round.
// The coin is a patch of the same static as the background. It is only coherent while it moves (coherence ~ speed),
// so a paused frame, or a coin at rest, is just noise. Inspired by the motion-defined-form illusion MoonPay posted.
(function () {
  "use strict";
  var P = G.P, CS = 3, NW = 120, NH = 214, RC = 11;
  var PAL = [[22, 20, 30], [22, 20, 30], [22, 20, 30], [40, 36, 52], [255, 107, 53], [242, 177, 52], [31, 157, 143], [244, 236, 216], [91, 110, 220], [214, 52, 96], [150, 28, 70], [255, 120, 150], [255, 250, 240], [12, 10, 18], [120, 230, 215]];
  var nc = document.createElement("canvas"); nc.width = NW; nc.height = NH; var nctx = nc.getContext("2d"); var img = nctx.createImageData(NW, NH);
  var bg = new Uint8Array(NW * NH);
  function CX() { return G.VW / 2; }                 // centre of the field (the field is the whole view)
  function GW() { return G.wide ? Math.min(G.VW - 120, 560) : 280; }
  function ensureNoise() {
    var w = Math.ceil(G.VW / CS); if (w === NW) return;
    NW = w; nc.width = NW; nc.height = NH; img = nctx.createImageData(NW, NH); bg = new Uint8Array(NW * NH); for (var q = 0; q < bg.length; q++) bg[q] = rp();
  }
  function rp() { return Math.floor(Math.random() * PAL.length); }
  for (var i = 0; i < bg.length; i++) bg[i] = rp();
  // coin texture: same idea as the noise but higher contrast (bright paper / deep ink / teal), so the moving disc reads clearly.
  // It is only drawn with probability = coherence, so at rest the disc is plain background noise and stays invisible.
  function rc() { var q = Math.random(); return q < 0.34 ? 12 : q < 0.62 ? 13 : q < 0.78 ? 14 : q < 0.9 ? 7 : 5; }
  function mkTex(mark, forged) {
    var n = 2 * RC + 1, t = new Uint8Array(n * n);
    for (var j = 0; j < n; j++) for (var k = 0; k < n; k++) {
      var v = forged ? rp() : rc();
      if (!forged) { var ex = k - RC, ey = j - RC, rr = ex * ex + ey * ey; if (rr >= (RC - 1) * (RC - 1)) v = 12; } // bright rim
      if (forged) { // forgeries: red-tinted static with a broken "X" (a signature that does not check out)
        var dx = k - RC, dy = j - RC, onX = (Math.abs(Math.abs(dx) - Math.abs(dy)) <= 1) && (dx * dx + dy * dy) < (RC - 1) * (RC - 1) && !((dx + dy + 40) % 5 === 0);
        v = onX ? 11 : (Math.random() < 0.55 ? 9 : Math.random() < 0.5 ? 10 : 0);
      }
      t[j * n + k] = v;
    }
    return { t: t, mark: !!mark, forged: !!forged };
  }

  // ---- tiny SHA-256 (sync, so it works from file:// too) ----
  function sha256(bytes) {
    var K = [], H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], p = 2, n = 0;
    while (n < 64) { var isP = true; for (var f = 2; f * f <= p; f++) if (p % f === 0) { isP = false; break; } if (isP) { K[n++] = (Math.pow(p, 1 / 3) % 1) * 4294967296 | 0; } p++; }
    var l = bytes.length, m = new Uint8Array(((l + 9 + 63) >> 6) << 6); m.set(bytes); m[l] = 0x80; var bl = l * 8; m[m.length - 4] = bl >>> 24; m[m.length - 3] = bl >>> 16; m[m.length - 2] = bl >>> 8; m[m.length - 1] = bl;
    var w = new Int32Array(64);
    for (var o = 0; o < m.length; o += 64) {
      for (var t = 0; t < 16; t++) w[t] = (m[o + t * 4] << 24) | (m[o + t * 4 + 1] << 16) | (m[o + t * 4 + 2] << 8) | m[o + t * 4 + 3];
      for (t = 16; t < 64; t++) { var a0 = w[t - 15], a1 = w[t - 2]; var s0 = ((a0 >>> 7) | (a0 << 25)) ^ ((a0 >>> 18) | (a0 << 14)) ^ (a0 >>> 3), s1 = ((a1 >>> 17) | (a1 << 15)) ^ ((a1 >>> 19) | (a1 << 13)) ^ (a1 >>> 10); w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0; }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], ff = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)), ch = (e & ff) ^ (~e & g), t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
        h = g; g = ff; ff = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + ff) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32); for (var q = 0; q < 8; q++) { out[q * 4] = H[q] >>> 24; out[q * 4 + 1] = H[q] >>> 16; out[q * 4 + 2] = H[q] >>> 8; out[q * 4 + 3] = H[q]; } return out;
  }
  G.sha256 = sha256;
  function hex(b) { return Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function glyph(c, x, y, s, h) {
    var col = "hsl(" + Math.round(h[0] / 255 * 360) + ",70%,55%)";
    G.box(c, x - 3, y - 3, s * 5 + 6, s * 5 + 6, P.card, { shadow: 2, lw: 2 });
    for (var r = 0; r < 5; r++) for (var k = 0; k < 3; k++) { var bit = (h[1 + r * 3 + k] & 1); if (bit) { c.fillStyle = col; c.fillRect(x + k * s, y + r * s, s, s); c.fillRect(x + (4 - k) * s, y + r * s, s, s); } }
  }

  var C = null;
  function coinObj(x, y, mark, forged) { return { x: x, y: y, vx: 0, vy: 0, coh: 0, tex: mkTex(mark, forged) }; }
  G.Crypto = {
    name: "crypto", swipes: false, fullWidth: true,
    enter: function () {
      var enc = new TextEncoder().encode("ramp-run coin | 20.00 USD | to: Rafi");
      var dec = enc.slice(); dec[dec.length - 1] ^= 1; // flip ONE bit
      G.cv.style.cursor = "crosshair";
      C = { t: 0, beat: 0, bt: 0, coin: coinObj(CX(), 540), value: 100, hits: [], decoy: null, forg: [], flicked: 0, leaked: 0, spawnT: 0, slitX: 180, hand: null, stamp: 0, stamped: false, h: sha256(enc), hd: sha256(dec), state: "go", tgt: null, wipe: 0, marked: false, gateFlash: 0, gateCol: null };
      G.C = C;
    },
    onPointer: function (k, x, y) {
      if (!C) return;
      if (G.input.type === "mouse") { if (k === "move" || k === "down") C.tgt = { x: x, y: y }; return; }   // mouse and trackpad: just move the pointer
      if (k === "down" || k === "move") { if (G.input.down) C.tgt = { x: x, y: y - 70 }; } if (k === "up") C.tgt = null;
    },
    canPause: function () { return !!C && C.state === "go"; },
    onAction: function (a, x, y) {
      if (a === "back") return G.setScene(G.Menu);
      if (a === "tap") flick(G.input.type === "mouse" ? null : x, y);   // mouse click flicks the nearest fake to the coin; touch taps the fake itself
      else if (a === "space") flick();
    },
    update: function (dt) { upd(dt); },
    draw: function (c) { draw(c); },
    drawUI: function (c) { ui(c); }
  };
  function flick(x, y) {
    var best = null, bd = 1e9;
    C.forg.forEach(function (f) { if (f.dead) return; var d = x == null ? Math.hypot(f.x - C.coin.x, f.y - C.coin.y) : Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } });
    if (best && (x == null ? bd < 260 : bd < 48)) { best.dead = true; best.fl = 0; var a = Math.atan2(best.y - C.coin.y, best.x - C.coin.x); best.vx = Math.cos(a) * 600; best.vy = Math.sin(a) * 600; C.flicked++; G.sfx("swish"); G.burst(best.x, best.y, 22, ["#d63460", P.card, P.mustard, "#ff7896"], 300, { g: 0, size: 5, life: 0.55 }); C.rings = C.rings || []; C.rings.push({ x: best.x, y: best.y, t: 0 }); best.flicked = true; }
  }
  G.cryptoFlick = flick;
  function hit(name, amt) {
    C.value = Math.max(0, C.value - amt); C.hits.push(name); G.shake(10); G.freeze(0.07); G.flash(P.red, 0.15); G.sfx("hit"); G.caption(name, "!", P.red);
    G.burst(C.coin.x, C.coin.y, 12, [P.orange, P.mustard, P.card], 260, { g: 0, size: 5 });
  }
  function nextBeat() { C.beat++; C.bt = 0; C.wipe = 1; C.coin.x = CX(); C.coin.y = 560; C.coin.vx = C.coin.vy = 0; C.tgt = null; C.decoy = null; C.hand = null; }
  function moveCoin(o, dt, tx, ty, max) {
    if (tx != null) { var dx = tx - o.x, dy = ty - o.y; var vx = dx * 7, vy = dy * 7, sp = Math.hypot(vx, vy); if (sp > max) { vx *= max / sp; vy *= max / sp; } o.vx += (vx - o.vx) * Math.min(1, dt * 10); o.vy += (vy - o.vy) * Math.min(1, dt * 10); }
    else { var fr = Math.pow(0.04, dt); o.vx *= fr; o.vy *= fr; }
    o.x = Math.max(20, Math.min(G.VW - 20, o.x + o.vx * dt)); o.y = Math.max(70, Math.min(600, o.y + o.vy * dt));
    var spd = Math.hypot(o.vx, o.vy); o.coh += (Math.min(1, spd / 110) - o.coh) * Math.min(1, dt * 12);
  }
  function upd(dt) {
    C.t += dt; C.bt += dt; C.wipe = Math.max(0, C.wipe - dt * 2.5); C.stamp = Math.max(0, C.stamp - dt * 3); C.gateFlash = Math.max(0, C.gateFlash - dt); if (C.rings) C.rings.forEach(function (q) { q.t += dt; });
    if (C.state !== "go") { C.bt += 0; if (C.state === "win" && C.bt > 1.4) end(true); if (C.state === "lost" && C.bt > 1.4) end(false); return; }
    if (G.cryptoBot) G.cryptoBot(C, dt);
    var tx = null, ty = null;
    var anyKey = G.keys.ArrowLeft || G.keys.ArrowRight || G.keys.ArrowUp || G.keys.ArrowDown || G.keys.a || G.keys.d || G.keys.w || G.keys.s || G.keys.A || G.keys.D || G.keys.W || G.keys.S;
    if (anyKey && !G.flags.bot) C.tgt = null;
    if (C.tgt) { tx = C.tgt.x; ty = C.tgt.y; }
    else if (anyKey) {
      tx = C.coin.x + ((G.keys.ArrowRight || G.keys.d || G.keys.D) ? 60 : 0) - ((G.keys.ArrowLeft || G.keys.a || G.keys.A) ? 60 : 0); ty = C.coin.y + ((G.keys.ArrowDown || G.keys.s || G.keys.S) ? 60 : 0) - ((G.keys.ArrowUp || G.keys.w || G.keys.W) ? 60 : 0);
    }
    var co = C.coin; var py = co.y;
    moveCoin(co, dt, tx, ty, 380);
    if (C.beat === 0) {
      var inPress = Math.abs(co.x - CX()) < 40 && Math.abs(co.y - 180) < 36;
      if (inPress && !C.stamped) { C.stamped = true; C.stamp = 1; C.st = C.bt; G.sfx("stamp"); G.shake(8); G.caption("HASHED", "#", P.teal); C.decoy = coinObj(CX() - 120, 380); C.decoy.a = 0; }
      if (C.decoy) { var d = C.decoy; d.a += dt; var dtx = CX() + Math.sin(d.a * 1.3) * (G.wide ? 260 : 130), dty = 390 + Math.sin(d.a * 2.1) * 120; moveCoin(d, dt, dtx, dty, 160);
        if (Math.hypot(d.x - co.x, d.y - co.y) < RC * CS * 1.6 && !C.swapCd) { C.swapCd = 1; hit("SWAPPED", 25); }
        if (C.swapCd) C.swapCd = Math.max(0, C.swapCd - dt); if (C.swapCd === 0) C.swapCd = 0;
      }
      if (C.stamped && C.bt - C.st > 4.2) nextBeat();
    } else if (C.beat === 1) {
      C.slitX = CX() + Math.sin(C.bt * 1.1) * (G.wide ? 250 : 105);
      var wallY = 300, half = 30;
      if (co.y < wallY + 14 && py >= wallY + 14 && Math.abs(co.x - C.slitX) > half - 8) { co.y = wallY + 16; co.vy = Math.abs(co.vy) * 0.5; G.shake(3); }
      if (!C.hand && C.bt > 1.5) C.hand = { x: G.VW + 20, y: 470, cd: 0 };
      if (C.hand) { var hd = C.hand; hd.cd = Math.max(0, hd.cd - dt); if (hd.cd === 0) { var ang = Math.atan2(co.y - hd.y, co.x - hd.x); var HS = 38 * Math.pow(G.VW / 360, 0.8); hd.x += Math.cos(ang) * HS * dt; hd.y += Math.sin(ang) * HS * dt; } else { hd.x += 120 * dt; }
        if (Math.hypot(hd.x - co.x, hd.y - co.y) < 34 && hd.cd === 0) { hit("PHISHED", 30); hd.cd = 2.5; }
      }
      if (co.y < wallY - 20 && !C.marked) { C.marked = true; co.tex.mark = true; G.sfx("catch"); G.caption("SIGNED", "\u270E", P.teal); C.mt = C.bt; G.burst(co.x, co.y, 16, [P.mustard, P.card], 200, { g: 0, size: 4 }); }
      if (C.marked && C.bt - C.mt > 1.0) nextBeat();
    } else if (C.beat === 2) {
      C.spawnT -= dt;
      if (C.spawnT <= 0 && C.forg.filter(function (q) { return !q.dead; }).length < 3) { C.spawnT = 1.3; var side = C.forg.length % 2 ? 1 : -1; var f = coinObj(side > 0 ? G.VW - 10 : 10, 330 + Math.random() * 140, false, true); f.ph = Math.random() * 6; f.side = side; C.forg.push(f); }
      C.forg.forEach(function (f) {
        if (f.dead) { f.fl += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.coh = Math.max(0, 1 - f.fl * 1.5); return; }
        f.age = (f.age || 0) + dt; moveCoin(f, dt, CX() + Math.sin(f.age * 1.4 + f.ph) * (G.wide ? 280 : 110), f.y - 60, 75);
        if (f.y < 150) { f.dead = true; f.fl = 0; f.vx = 0; f.vy = 300; C.leaked++; C.gateFlash = 0.5; C.gateCol = P.red; G.sfx("hit"); G.caption("INVALID SIG", "\u2717", P.red); }
        if (Math.hypot(f.x - co.x, f.y - co.y) < RC * CS * 1.7) { f.dead = true; f.fl = 0; f.vx = (f.x - co.x) * 8; f.vy = (f.y - co.y) * 8; hit("FORGED", 20); }
      });
      if (co.y < 150 && C.bt > 1.0 && (!G.wide || Math.abs(co.x - CX()) < GW() / 2)) { C.state = "win"; C.bt = 0; C.gateFlash = 1.4; C.gateCol = P.green; G.sfx("catch"); G.flash(P.green, 0.2); G.caption("VERIFIED", "\u2713", P.teal); G.burst(co.x, 130, 30, [P.mustard, P.teal, P.card], 300, { g: 300, size: 5 }); }
    }
    if (C.value <= 0) { C.state = "lost"; C.bt = 0; }
  }
  function end(ok) {
    var stars = ok ? [C.hits.length === 0, C.t <= 70, C.leaked === 0] : [false, false, false];
    var n = stars.filter(Boolean).length; G.save.stars.crypto = Math.max(G.save.stars.crypto || 0, n); G.persist();
    G.save.runs = (G.save.runs || 0) + 1; G.persist();
    G.setScene(G.Result, { kind: "crypto", ok: ok, stars: stars, hits: C.hits, time: C.t, flicked: C.flicked, leaked: C.leaked, value: C.value, h: hex(C.h).slice(0, 8) });
  }
  function paintNoise() {
    ensureNoise(); var d = img.data;
    for (var i = 0; i < bg.length; i++) if (Math.random() < 0.4) bg[i] = rp();
    var objs = [C.coin]; if (C.decoy) objs.push(C.decoy); C.forg.forEach(function (f) { if (!f.dead || f.coh > 0.05) objs.push(f); });
    var buf = bg.slice();
    objs.forEach(function (o) {
      var cx = Math.floor(o.x / CS), cy = Math.floor(o.y / CS), n = 2 * RC + 1;
      for (var j = -RC; j <= RC; j++) for (var k = -RC; k <= RC; k++) {
        var r2 = j * j + k * k; if (r2 > RC * RC) continue;
        var X = cx + k, Y = cy + j; if (X < 0 || Y < 0 || X >= NW || Y >= NH) continue;
        if (Math.random() < o.coh) { var v = o.tex.t[(j + RC) * n + (k + RC)]; if (o.tex.mark && r2 > (RC - 3) * (RC - 3) && r2 <= (RC - 1) * (RC - 1) && v < 4) v = 5; buf[Y * NW + X] = v; }
      }
    });
    for (var q = 0; q < buf.length; q++) { var c = PAL[buf[q]]; d[q * 4] = c[0]; d[q * 4 + 1] = c[1]; d[q * 4 + 2] = c[2]; d[q * 4 + 3] = 255; }
    nctx.putImageData(img, 0, 0);
  }
  function draw(c) {
    paintNoise(); c.imageSmoothingEnabled = false; c.drawImage(nc, 0, 0, NW * CS, NH * CS); c.imageSmoothingEnabled = true;
    if (C.beat === 0) {
      c.save(); c.translate(CX() - 180, 0);
      var pz = C.stamp > 0 ? 0 : 1, py = 120 + (1 - Math.min(1, C.stamp * 2)) * 0;
      G.box(c, 130, 70, 100, 30, P.ink, { shadow: 0 }); G.text(c, "HASH", 180, 85, 13, P.card, "center");
      c.fillStyle = "#9aa7b3"; c.fillRect(170, 100, 20, C.stamp > 0 ? 50 : 22); c.strokeStyle = P.ink; c.lineWidth = 3; c.strokeRect(170, 100, 20, C.stamp > 0 ? 50 : 22);
      G.box(c, 140, C.stamp > 0 ? 150 : 122, 80, 16, P.orange, { shadow: 3 });
      c.strokeStyle = P.card; c.lineWidth = 3; c.setLineDash([8, 6]); c.strokeRect(140, 144, 80, 72); c.setLineDash([]);
      if (C.stamped) {
        G.box(c, 30, 470, 300, 110, P.card, { shadow: 4 });
        glyph(c, 60, 492, 11, C.h); glyph(c, 245, 492, 11, C.hd);
        G.text(c, "YOURS", 87, 562, 9, P.ink, "center"); G.text(c, "1 BIT OFF", 272, 562, 9, P.red, "center");
        G.text(c, hex(C.h).slice(0, 8), 180, 505, 10, P.ink, "center"); G.text(c, "\u2260", 180, 527, 18, P.red, "center"); G.text(c, hex(C.hd).slice(0, 8), 180, 549, 10, P.red, "center");
      } else if (C.bt < 4) {
        var pulse = 1 + Math.sin(C.t * 6) * 0.08; c.save(); c.translate(180, 180); c.scale(pulse, pulse); c.strokeStyle = P.mustard; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, 50); c.lineTo(0, 40); c.lineTo(10, 50); c.stroke(); c.restore();
      }
      c.restore();
    } else if (C.beat === 1) {
      var sx = C.slitX, wy = 300;
      G.box(c, -10, wy - 12, sx - 30 + 10, 24, "#4b4658", { shadow: 0 }); G.box(c, sx + 30, wy - 12, G.VW + 20 - sx, 24, "#4b4658", { shadow: 0 });
      c.fillStyle = P.mustard; c.fillRect(sx - 30, wy - 3, 6, 6); c.fillRect(sx + 24, wy - 3, 6, 6);
      G.box(c, sx - 26, wy - 44, 52, 22, P.mustard, { shadow: 2, lw: 2 }); G.text(c, "\u26BF PRIV", sx, wy - 33, 9, P.ink, "center");
      G.box(c, CX() - 60, 70, 120, 30, P.ink, { shadow: 0 }); G.text(c, "SIGN", CX(), 85, 13, P.card, "center");
      if (C.hand) { var h = C.hand; c.save(); c.translate(h.x, h.y);
        c.strokeStyle = P.ink; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 0); c.lineTo(400, 30); c.stroke(); c.strokeStyle = "#e8b48f"; c.lineWidth = 6; c.stroke();
        G.circle(c, 0, 0, 16, "#e8b48f", P.ink, 3); for (var f = 0; f < 4; f++) { c.fillStyle = "#e8b48f"; c.fillRect(-26 + f * 2, -12 + f * 7, 14, 6); c.strokeStyle = P.ink; c.lineWidth = 2; c.strokeRect(-26 + f * 2, -12 + f * 7, 14, 6); }
        var lw = 108, lx = Math.max(6 - h.x, Math.min(-10, G.VW - 6 - lw - h.x)); // keep the label fully on screen
        G.box(c, lx, -52, lw, 26, P.card, { shadow: 2, lw: 2 }); G.text(c, "support: key pls?", lx + lw / 2, -39, 9, P.ink, "center");
        c.restore(); }
    } else {
      var gc = C.gateFlash > 0 ? C.gateCol : P.card, gw = GW(), gx = CX() - gw / 2;
      G.box(c, gx, 100, gw, 36, P.ink, { shadow: 0 }); G.text(c, "PUBLIC KEY", CX(), 118, 13, P.card, "center");
      c.fillStyle = gc; c.fillRect(gx, 136, gw, 8); c.fillStyle = P.ink; c.fillRect(gx - 10, 96, 14, 60); c.fillRect(gx + gw - 4, 96, 14, 60);
      G.box(c, CX() - 60, 60, 120, 30, P.ink, { shadow: 0 }); G.text(c, "VERIFY", CX(), 75, 13, P.card, "center");
    }
    (C.rings || []).forEach(function (q) { if (q.t > 0.45) return; var k = q.t / 0.45; c.globalAlpha = 1 - k; c.strokeStyle = P.card; c.lineWidth = 5 * (1 - k) + 1; G.circle(c, q.x, q.y, 14 + k * 46, null, P.card, c.lineWidth); c.strokeStyle = "#ff7896"; G.circle(c, q.x, q.y, 8 + k * 34, null, "#ff7896", 3); c.globalAlpha = 1; });
    if (C.beat === 2 && C.bt > 0.6 && C.bt < 3.2) { var fm = G.hintMode() === "touch" ? "tap a red fake to flick it" : "click or SPACE flicks the nearest fake"; G.box(c, CX() - 130, 596, 260, 26, P.card, { shadow: 2, lw: 2 }); G.text(c, fm, CX(), 609, 10, P.ink, "center"); }
    if (C.wipe > 0) { c.fillStyle = P.mustard; c.fillRect(0, 0, G.VW * C.wipe, G.H); }
  }
  function ui(c) {
    c.save(); c.translate(CX() - 180, 0);
    ["HASH", "SIGN", "VERIFY"].forEach(function (b, i) { var x = 22 + i * 108; G.box(c, x, 12, 100, 26, i === C.beat ? P.mustard : i < C.beat ? P.teal : P.card, { shadow: 2, lw: 2 }); G.text(c, (i + 1) + " " + b, x + 50, 25, 11, P.ink, "center"); });
    c.fillStyle = P.paper2; c.fillRect(22, 44, 316, 6); c.fillStyle = C.value > 50 ? P.teal : P.red; c.fillRect(22, 44, 316 * C.value / 100, 6);
    if (C.t < 3.5 && C.beat === 0) { G.box(c, 30, 600, 300, 26, P.card, { shadow: 2, lw: 2 }); G.text(c, (G.hintMode() === "touch" ? "drag to steer" : "move the mouse, or use arrows") + " \u00B7 still = invisible", 180, 613, 9, P.ink, "center"); }
    c.restore();
    if (G.input.down && C.tgt && G.input.type !== "mouse") { c.strokeStyle = "rgba(255,250,240,.85)"; c.lineWidth = 2; G.circle(c, G.input.x, G.input.y, 10, null, "rgba(255,250,240,.85)", 2); c.setLineDash([3, 4]); c.beginPath(); c.moveTo(G.input.x, G.input.y - 12); c.lineTo(G.input.x, G.input.y - 52); c.stroke(); c.setLineDash([]); }
    if (G.botTap) { var bt2 = G.botTap; G.circle(c, bt2.x, bt2.y, 16 + bt2.t * 30, "rgba(255,250,240,.25)", P.card, 3); }
    if (G.botFinger) { var bf = G.botFinger; G.circle(c, bf.x, bf.y, 14, "rgba(255,250,240,.35)", P.card, 2); }
  }
})();
