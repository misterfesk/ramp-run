// Ramp Run v2: lane runner + traps
(function () {
  "use strict";
  var P = G.P, LX = [110, 180, 250], TL = 62, TR = 298, CY = 500;
  G.LX = LX;
  G.COINS = {
    usdt: { id: "usdt", name: "USDT", title: "STARTER", sym: "T", col: "#26a17b", speed: 250, heavy: 14, diff: 1, fill: 1, gap: 180,
      segs: ["rods", "lanes_usdt", "piston", "portal_evm", "crack", "shortcut", "claw"] },
    xrp: { id: "xrp", name: "XRP", title: "MEMO DASH", sym: "X", col: "#34343f", speed: 320, heavy: 16, diff: 2, fill: 1, gap: 200,
      segs: ["piston", "memo", "drone", "claw", "memo", "shortcut", "rods"] },
    eth: { id: "eth", name: "ETH", title: "GAS VALLEY", sym: "E", col: "#6b7fd7", speed: 270, heavy: 12, diff: 3, fill: 1, gap: 180,
      segs: ["gas", "chest", "lanes_eth", "rods", "tds", "gas", "chest", "piston"] },
    btc: { id: "btc", name: "BTC", title: "LONG HAUL", sym: "B", col: "#f7931a", speed: 265, heavy: 5.5, diff: 4, fill: 2, gap: 220,
      segs: ["storm", "portal_btc", "crack", "drone", "tds", "claw", "gas", "storm", "shortcut", "rods", "piston"] }
  };
  G.LESSON = {
    "WRONG NETWORK": "Match the network to the wallet, not just the coin.",
    "POISONED": "Check the whole address, not just the first and last 4.",
    "NO MEMO": "Exchanges need your memo/tag to credit you.",
    "PHISHED": "Real support never asks for your seed or key.",
    "HOOKED": "\"Claim now\" links are bait.",
    "FAKE 3DS": "Real 3DS shows the exact amount and merchant.",
    "GAS BURN": "Fees rise and fall. Timing matters.",
    "APPROVAL DRAIN": "Unlimited approval can spend your whole token balance.",
    "BLOWN OFF": "Fee spikes pass. Brace, don't panic-send.",
    "OUCH": null, "FELL": null
  };
  var NETS = { TRC: { lab: "TRC-20", chip: "TRON", col: P.red }, ERC: { lab: "ERC-20", chip: "ETHEREUM", col: P.blue }, BEP: { lab: "BEP-20", chip: "BNB CHAIN", col: P.mustard },
    ETHM: { lab: "ETHEREUM", chip: "ETHEREUM", col: P.blue }, BASE: { lab: "BASE", chip: "BASE", col: "#2f6bff" }, ARB: { lab: "ARBITRUM", chip: "ARBITRUM", col: P.teal } };
  NETS.BASE.col = "#7fb2ff"; NETS.ETHM.col = "#5868c8";

  // ---------- address helpers (validated against MoonPay's public regexes) ----------
  var B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz", HEX = "0123456789abcdefABCDEF", B32 = "023456789acdefghjklmnpqrstuvwxyz";
  function rs(r, al, n) { var s = ""; for (var i = 0; i < n; i++) s += al[Math.floor(r() * al.length)]; return s; }
  function addr(r, kind) {
    if (kind === "trx") return "T" + rs(r, B58, 33);
    if (kind === "btc") return "bc1q" + rs(r, B32, 38);
    if (kind === "xrp") return "r" + rs(r, B58, 30);
    return "0x" + rs(r, HEX, 40);
  }
  function poison(r, a) { var head = a.slice(0, a.startsWith("bc1") ? 8 : 6), tail = a.slice(-4); var al = a.startsWith("0x") ? HEX : a.startsWith("bc1") ? B32 : B58; return head + rs(r, al, a.length - head.length - 4) + tail; }
  function regexFor(code) { var c = window.SNAP && SNAP.currencies[code]; return c ? new RegExp(c.regex) : null; }
  function chk(code, a) { var re = regexFor(code); if (re && !re.test(a)) console.warn("address format mismatch", code, a); return a; }
  function short(a) { var h = a.startsWith("bc1") ? 6 : a.startsWith("0x") ? 6 : 4; return { head: a.slice(0, h), mid: a.slice(h, h + 5), tail: a.slice(-4) }; }
  G.tagValid = function (t) { var c = window.SNAP && SNAP.currencies.xrp; return new RegExp((c && c.tagRegex) || "^((?!0)[0-9]{1,19})$").test(t); };

  // ---------- segment builders ----------
  var B = {};
  function laneOther(r, not) { var l; do { l = Math.floor(r() * 3); } while (l === not); return l; }
  B.rods = function (at, r) { var free = Math.floor(r() * 3); return { len: 260, ents: [{ type: "rods", at: at + 130, blocked: [0, 1, 2].filter(function (l) { return l !== free; }) }] }; };
  B.piston = function (at, r) { return { len: 240, ents: [{ type: "piston", at: at + 120, side: r() < 0.5 ? 0 : 2, per: 1.3, ph: r() * 1.3 }, ] }; };
  B.crack = function (at, r) { var free = Math.floor(r() * 3); return { len: 240, ents: [{ type: "crack", at: at + 120, lanes: [0, 1, 2].filter(function (l) { return l !== free; }) }] }; };
  B.claw = function (at, r) { return { len: 300, ents: [{ type: "claw", at: at + 150, trap: true, name: "HOOKED", per: 1.5, ph: r() * 1.5, seq: [Math.floor(r() * 3), Math.floor(r() * 3), Math.floor(r() * 3)] }] }; };
  B.lanes_usdt = function (at, r) {
    var keys = G.shuffle(["TRC", "ERC", "BEP"], r), want = keys[Math.floor(r() * 3)];
    var a = want === "TRC" ? chk("usdt_trx", addr(r, "trx")) : chk("usdt", addr(r, "evm"));
    return { len: 520, ents: [{ type: "wallet", at: at + 120, addr: a, net: NETS[want] }, { type: "lanes", at: at + 420, trap: true, name: "WRONG NETWORK", gates: keys.map(function (k) { return NETS[k]; }), ok: keys.indexOf(want) }] };
  };
  B.lanes_eth = function (at, r) {
    var keys = G.shuffle(["ETHM", "BASE", "ARB"], r), want = keys[Math.floor(r() * 3)];
    var a = chk("eth", addr(r, "evm"));
    return { len: 500, ents: [{ type: "wallet", at: at + 110, addr: a, net: NETS[want] }, { type: "lanes", at: at + 400, trap: true, name: "WRONG NETWORK", gates: keys.map(function (k) { return NETS[k]; }), ok: keys.indexOf(want) }] };
  };
  function portalSeg(kind, code) {
    return function (at, r) {
      var real = chk(code, addr(r, kind)), fake = poison(r, real);
      var lanes = G.shuffle([0, 1, 2], r);
      return { len: 540, ents: [{ type: "contact", at: at + 110, addr: real }, { type: "portals", at: at + 420, trap: true, name: "POISONED", real: lanes[0], fake: lanes[1], wall: lanes[2], ra: real, fa: fake }] };
    };
  }
  B.portal_evm = portalSeg("evm", "usdt");
  B.portal_btc = portalSeg("btc", "btc");
  B.memo = function (at, r) {
    var tag = String(10000000 + Math.floor(r() * 89999999));
    var wrong = tag.slice(0, -2) + tag.slice(-1) + tag.slice(-2, -1);
    if (wrong === tag) wrong = String(+tag + 7);
    var opts = G.shuffle([{ t: tag, ok: true }, { t: "0" + tag, ok: false }, { t: wrong, ok: false }], r);
    return { len: 600, ents: [{ type: "tags", at: at + 160, opts: opts }, { type: "door", at: at + 470, trap: true, name: "NO MEMO", tag: tag }] };
  };
  B.drone = function (at, r) { return { len: 820, ents: [{ type: "drone", at: at + 780, from: at + 60, trap: true, name: "PHISHED" }] }; };
  B.tds = function (at, r) { var l = G.shuffle([0, 1, 2], r); return { len: 380, ents: [{ type: "tds", at: at + 260, trap: true, name: "FAKE 3DS", real: l[0], fake: l[1], wall: l[2] }] }; };
  B.gas = function (at, r) { return { len: 360, ents: [{ type: "gas", at: at + 200, trap: true, name: "GAS BURN", ph: r() * 6 }] }; };
  B.chest = function (at, r) { var l = Math.floor(r() * 3), rod = laneOther(r, l); return { len: 320, ents: [{ type: "chest", at: at + 170, trap: true, name: "APPROVAL DRAIN", lane: l }, { type: "rods", at: at + 170, blocked: [rod] }] }; };
  B.storm = function (at, r) { return { len: 800, ents: [{ type: "storm", at: at + 760, from: at + 40, trap: true, name: "BLOWN OFF", dir: r() < 0.5 ? -1 : 1 }] }; };
  B.shortcut = function (at, r) { return { len: 760, ents: [{ type: "bridge", at: at + 100, end: at + 700, crack: at + 400 }] }; };

  // ---------- run scene ----------
  var R = null;
  G.Run = {
    name: "run", swipes: true,
    enter: function (coinId) {
      var coin = G.COINS[coinId];
      var seed = G.flags.seed != null ? G.flags.seed : Math.floor(Math.random() * 1e9);
      var r = G.rng(seed + coinId.charCodeAt(0) * 7919);
      var segs = coin.segs.slice(0, 1).concat(G.shuffle(coin.segs.slice(1), r)); // seeded shuffle
      var at = 520, ents = [];
      var full = [];
      segs.forEach(function (s, i) { full.push(s); if (i < segs.length - 1) for (var f = 0; f < coin.fill; f++) full.push(["rods", "piston", "crack"][Math.floor(r() * 3)]); });
      full.forEach(function (s) { var g = B[s](at, r); g.ents.forEach(function (e) { e.seg = s; ents.push(e); }); at += g.len + coin.gap; });
      R = { coin: coin, seed: seed, ents: ents, len: at + 200, d: 0, t: 0, speed: coin.speed, lane: 1, cx: LX[1], z: 0, vz: 0, duckT: 0, sq: 0, value: 100, mult: 1, hits: [], caught: [], held: null,
        traps: ents.filter(function (e) { return e.trap; }).length, moved: false, state: "count", stT: 0, spin: 0, bot: G.flags.bot, botFail: G.botFail || null, botCd: 0, bounceT: 0 };
      R.par = Math.round(R.len / coin.speed + 5);
      G.R = R;
    },
    onAction: function (a, x, y) {
      if (R.state === "done") return;
      if (a === "back") return G.setScene(G.Menu);
      if (R.state !== "go" || R.bot && !G.flags.ext) return;
      act(a, x);
    },
    canPause: function () { return !!R && (R.state === "count" || R.state === "go"); },
    update: function (dt) { upd(dt); },
    draw: function (c) { draw(c); },
    drawUI: function (c) { hud(c); }
  };
  G.runAct = function (a) { act(a); };
  function act(a, x) {
    if (a === "left" || a === "right" || a === "up" || a === "down" || a === "space" || a === "tap") R.moved = true;
    if (a === "left" && R.lane > 0) { R.lane--; R.sq = 1; G.sfx("swish"); }
    else if (a === "right" && R.lane < 2) { R.lane++; R.sq = 1; G.sfx("swish"); }
    else if ((a === "up" || a === "space") && R.z <= 0.5) { R.vz = 470; R.duckT = 0; G.sfx("swish"); }
    else if (a === "down") { R.duckT = 0.55; if (R.z > 0) R.vz = -600; }
    else if (a === "tap" && x != null) { var l = x < 145 ? 0 : x > 215 ? 2 : 1; if (l !== R.lane) { R.lane = l; R.sq = 1; G.sfx("swish"); } }
  }
  function sy(at) { return CY - (at - R.d); }
  function coinR() { return 9 + 15 * Math.max(0, R.value) / 100; }

  function hit(name, amt, opt) {
    opt = opt || {};
    var x = R.cx, y = CY - R.z;
    R.value = Math.max(0, R.value - amt); R.hits.push(name);
    G.shake(opt.big ? 14 : 9); G.freeze(0.07); G.flash(P.red, 0.12); G.sfx("hit");
    G.burst(x, y, opt.big ? 9 : 6, [R.coin.col, R.coin.col, P.ink], 260, { wedge: true, size: 10, life: 0.9, dir: opt.dir, spread: opt.dir != null ? 1.4 : 7 });
    G.caption(name, opt.icon || "!", P.red);
    if (opt.trap) opt.trap.failed = true;
    if (R.value <= 0) { R.state = "lost"; R.stT = 0; }
  }
  function caught(e, label) {
    if (e.failed || e.okd) return; e.okd = true; R.caught.push(e.name);
    G.sfx("catch"); G.burst(R.cx, CY - 30, 14, [P.mustard, P.card, P.teal], 220, { g: 200, life: 0.6, size: 4 });
    G.caption(label || "CAUGHT", "\u2713", P.teal);
  }
  function ducking() { return R.duckT > 0; }
  function airborne() { return R.z > 8; }

  // ---------- per-entity logic ----------
  var pistonOut = function (e, t) { var k = ((t + e.ph) % e.per) / e.per; return k > 0.45 && k < 0.85 ? 1 : k > 0.35 && k <= 0.45 ? (k - 0.35) * 10 : k >= 0.85 && k < 0.95 ? 1 - (k - 0.85) * 10 : 0; };
  var clawLane = function (e, t) { return e.seq[Math.floor((t + e.ph) / e.per) % 3]; };
  var clawDown = function (e, t) { var k = ((t + e.ph) % e.per) / e.per; return k > 0.5 && k < 0.85 ? 1 : k > 0.35 && k <= 0.5 ? (k - 0.35) / 0.15 : k >= 0.85 ? 1 - (k - 0.85) / 0.15 : 0; };
  var gasH = function (e, lane, t) { return Math.sin(t * 2.4 + e.ph + lane * 2.1); };
  function crossing(e) {
    var L = R.lane;
    switch (e.type) {
      case "rods": if (e.blocked.indexOf(L) >= 0 && !ducking()) hit("OUCH", 12, { icon: "\u2193" }); break;
      case "crack": if (e.lanes.indexOf(L) >= 0 && !airborne()) hit("OUCH", 12, { icon: "\u2191" }); break;
      case "piston": if (L === e.side && pistonOut(e, R.t) > 0.5) { hit("OUCH", 12, { dir: e.side === 0 ? 0 : Math.PI }); R.lane = 1; } break;
      case "claw": if (L === clawLane(e, R.t) && clawDown(e, R.t) > 0.6) { hit("HOOKED", 30, { trap: e, dir: -Math.PI / 2, icon: "?" }); e.grabT = 0.6; } else caught(e, "DODGED"); break;
      case "lanes": if (L !== e.ok) { e.dropLane = L; e.dropT = 0; hit("WRONG NETWORK", 30, { trap: e, dir: Math.PI / 2, big: true }); } else caught(e, "RIGHT NETWORK"); break;
      case "portals": if (L === e.wall) { hit("OUCH", 12); R.lane = e.real; } else if (L === e.fake) { e.grabT = 0; hit("POISONED", 30, { trap: e, big: true, icon: "\u2620" }); } else caught(e, "REAL ADDRESS"); break;
      case "tags": var o = e.opts[L]; R.held = o; e.taken = L; G.sfx("stamp"); G.burst(LX[L], CY - 20, 8, [P.mustard, P.card], 160, { g: 100, size: 3 }); break;
      case "door": if (R.held && R.held.ok) { e.open = true; caught(e, "TAG OK"); } else { e.slam = 0.4; R.d -= 140; hit("NO MEMO", 30, { trap: e, dir: Math.PI / 2, icon: "#" }); } R.held = null; break;
      case "tds": if (L === e.wall) { hit("OUCH", 12); R.lane = e.real; } else if (L === e.fake) { e.chomp = 0; hit("FAKE 3DS", 30, { trap: e, big: true }); } else caught(e, "REAL 3DS"); break;
      case "gas": var h = gasH(e, L, R.t); if (h > 0.55 || (h > 0.1 && !airborne())) hit("GAS BURN", 30, { trap: e, icon: "\u25B2" }); else caught(e, "LOW GAS"); break;
      case "chest": if (L === e.lane && !airborne()) { e.openT = 0; hit("APPROVAL DRAIN", 30, { trap: e, big: true, icon: "\u221E" }); } else caught(e, "NOT TODAY"); break;
      case "drone": if (!e.failed) caught(e, "IGNORED"); break;
      case "storm": if (!e.failed) caught(e, "BRACED"); break;
    }
  }
  function updEnt(e, dt, prevD) {
    if (e.grabT != null) e.grabT += dt;
    if (e.dropT != null) e.dropT += dt;
    if (e.slam != null) e.slam = Math.max(0, e.slam - dt);
    if (e.chomp != null) e.chomp += dt;
    if (e.openT != null) e.openT += dt;
    if (e.type === "drone" && R.d > e.from && R.d < e.at) {
      e.st = e.st || "idle"; e.tt = (e.tt || 0) + dt;
      if (e.x == null) { e.x = 180; e.y = -40; }
      if (e.st === "idle") { e.x += (LX[R.lane] - e.x) * Math.min(1, dt * 2); e.y += (CY - 230 - e.y) * Math.min(1, dt * 3); if (e.tt > 1.0) { e.st = "lock"; e.tt = 0; e.lock = R.lane; } }
      else if (e.st === "lock") { e.x += (LX[e.lock] - e.x) * Math.min(1, dt * 6); if (e.tt > 0.85) { e.st = "dive"; e.tt = 0; } }
      else if (e.st === "dive") { e.y += (CY - 20 - e.y) * Math.min(1, dt * 14); if (e.tt > 0.18 && !e.hitDone) { e.hitDone = true; if (R.lane === e.lock && !e.failed) hit("PHISHED", 30, { trap: e, big: true, icon: "?" }); else G.sfx("swish"); } if (e.tt > 0.5) { e.st = "idle"; e.tt = 0; e.hitDone = false; e.dives = (e.dives || 0) + 1; } }
    }
    if (e.type === "storm" && R.d > e.from && R.d < e.at) {
      e.tt = (e.tt || 0) + dt; var per = 2.0;
      e.phase = (e.tt % per) / per; e.gdir = (Math.floor(e.tt / per) % 2 ? -1 : 1) * e.dir;
      var g = Math.floor(e.tt / per);
      if (e.phase > 0.75 && e.lastG !== g) {
        e.lastG = g; G.shake(5);
        if (!ducking()) { var nl = R.lane + e.gdir; if (nl < 0 || nl > 2) hit("BLOWN OFF", 25, { trap: e, dir: e.gdir > 0 ? 0 : Math.PI, icon: "~" }); else { R.lane = nl; R.sq = 1; hit("BLOWN OFF", 15, { trap: e, dir: e.gdir > 0 ? 0 : Math.PI, icon: "~" }); } }
        else { G.burst(R.cx, CY, 6, [P.card], 120, { g: 0, size: 3 }); }
      }
    }
    if (e.type === "bridge") {
      if (prevD < e.at && R.d >= e.at) { e.on = R.lane === 0; if (e.on) G.caption("SHORTCUT", "\u00BB", P.teal2); }
      if (R.d > e.at && R.d < e.end && R.lane !== 0) e.on = false;
      if (prevD < e.crack && R.d >= e.crack && R.lane === 0) { if (!airborne()) { e.on = false; e.broke = true; hit("FELL", 20, { dir: Math.PI / 2 }); R.lane = 1; } else G.sfx("catch"); }
      if (prevD < e.end && R.d >= e.end && e.on) { R.mult = 2; G.caption("x2 VALUE", "\u2605", P.teal2); G.sfx("catch"); G.burst(R.cx, CY, 20, [P.mustard, P.teal], 260, { size: 4 }); }
    }
    if (e.at > prevD && e.at <= R.d && !e.done) { e.done = true; crossing(e); }
  }

  // ---------- bot (autopilot, ?bot=1) ----------
  function danger(e, lane, ta) {
    var t = R.t + ta;
    switch (e.type) {
      case "rods": return e.blocked.indexOf(lane) >= 0 ? "duck" : 0;
      case "crack": return e.lanes.indexOf(lane) >= 0 ? "jump" : 0;
      case "piston": return lane === e.side && (pistonOut(e, t) > 0.2 || pistonOut(e, t + 0.15) > 0.2 || pistonOut(e, t - 0.15) > 0.2) ? 1 : 0;
      case "claw": return lane === clawLane(e, t) && (clawDown(e, t) > 0.3 || clawDown(e, t + 0.15) > 0.3) ? 1 : 0;
      case "lanes": return lane !== e.ok ? 1 : 0;
      case "portals": case "tds": return lane !== e.real ? 1 : 0;
      case "tags": return e.opts[lane].ok ? 0 : 1;
      case "gas": var h = Math.max(gasH(e, lane, t), gasH(e, lane, t + 0.12)); return h > 0.5 ? 1 : h > 0.05 ? "jump" : 0;
      case "chest": return lane === e.lane ? 1 : 0;
      case "bridge": return lane === 0 ? -0.6 : 0;
    }
    return 0;
  }
  function botAct(a) { if (G.flags.ext) { (G.botQueue = G.botQueue || []).push(a); } else act(a); }
  function bot(dt) {
    R.botCd -= dt;
    var best = R.lane, bestS = 1e9;
    for (var l = 0; l < 3; l++) {
      var s = Math.abs(l - R.lane) * 0.3;
      R.ents.forEach(function (e) {
        var ahead = e.at - R.d; if (e.type === "bridge") ahead = e.at - R.d + 40;
        if (ahead < -10 || ahead > 520) return;
        if (e.type === "bridge" && R.d > e.at - 60) { if (l === 0 && R.lane === 0 && R.d < e.end) s -= 2; else if (R.d < e.at) s += 0; return; }
        var dz = danger(e, l, Math.max(0, ahead) / R.speed);
        var w = 1 + (520 - ahead) / 120;
        if (R.botFail && e.trap && e.type === R.botFail && !R.didFail) dz = dz === 1 ? -3 : dz ? dz : 0.5;
        if (dz === 1) s += 10 * w; else if (dz === -3) s -= 10 * w; else if (typeof dz === "number") s += dz * w; else s += 0.4;
      });
      if (R.dr && R.dr.st === "lock" && R.dr.lock === l) s += 40;
      if (s < bestS) { bestS = s; best = l; }
    }
    var dr = R.ents.filter(function (e) { return e.type === "drone" && R.d > e.from && R.d < e.at; })[0]; R.dr = dr;
    if (best !== R.lane && R.botCd <= 0) { botAct(best < R.lane ? "left" : "right"); R.botCd = 0.16; }
    R.ents.forEach(function (e) {
      var ahead = e.at - R.d; if (ahead < 0 || ahead > 80) return;
      var dz = danger(e, R.lane, ahead / R.speed);
      if (dz === "jump" && ahead < 45 && R.z <= 0.5) botAct("up");
      if (dz === "duck" && ahead < 60 && R.duckT <= 0) botAct("down");
      if (e.type === "bridge") return;
    });
    R.ents.forEach(function (e) {
      if (e.type === "bridge" && R.lane === 0 && e.crack - R.d > 0 && e.crack - R.d < 40 && R.z <= 0.5) botAct("up");
      if (e.type === "storm" && R.d > e.from && R.d < e.at && e.phase > 0.6 && e.phase < 0.75 && R.duckT <= 0) {
        if (!(R.botFail === "storm" && !R.didFail)) botAct("down");
      }
    });
    if (R.botFail && R.hits.length) R.didFail = true;
  }

  function upd(dt) {
    R.stT += dt;
    if (R.state === "count") { if (R.stT > 1.2) { R.state = "go"; R.stT = 0; G.sfx("stamp"); } return; }
    if (R.state === "lost") { R.d += R.speed * dt * Math.max(0, 0.6 - R.stT); if (R.stT > 1.6) finish(false); return; }
    if (R.state === "vault") { if (R.stT > 1.3) finish(true); return; }
    if (R.state === "done") return;
    R.t += dt;
    if (R.bot) bot(dt);
    var onBridge = R.ents.some(function (e) { return e.type === "bridge" && e.on && R.d > e.at && R.d < e.end; });
    var prevD = R.d; R.d += R.speed * (onBridge ? 1.35 : 1) * dt;
    R.cx += (LX[R.lane] - R.cx) * Math.min(1, dt * R.coin.heavy);
    R.vz -= 1500 * dt; R.z = Math.max(0, R.z + R.vz * dt); if (R.z === 0 && R.vz < -200) { R.sq = 0.7; R.vz = 0; } if (R.z === 0) R.vz = Math.max(R.vz, 0);
    R.duckT = Math.max(0, R.duckT - dt); R.sq = Math.max(0, R.sq - dt * 4); R.spin += dt * R.speed / 30;
    R.ents.forEach(function (e) { updEnt(e, dt, prevD); });
    if (R.d >= R.len - 160 && R.state === "go") { R.state = "vault"; R.stT = 0; G.sfx("catch"); G.flash(P.mustard, 0.2); }
  }
  function finish(ok) {
    R.state = "done";
    var noHit = R.hits.length === 0, fast = R.t <= R.par, all = R.caught.length === R.traps;
    var stars = ok ? [noHit, fast, all] : [false, false, false];
    var delivered = ok ? Math.round(R.value * R.mult) : 0;
    var n = stars.filter(Boolean).length; var id = R.coin.id;
    G.save.stars[id] = Math.max(G.save.stars[id] || 0, n); if (ok) G.save.played = true; G.save.runs = (G.save.runs || 0) + 1; G.persist();
    G.setScene(G.Result, { kind: "run", ok: ok, coin: R.coin, stars: stars, delivered: delivered, value: R.value, mult: R.mult, hits: R.hits, caught: R.caught.length, traps: R.traps, time: R.t, par: R.par, seed: R.seed });
  }

  // ---------- drawing ----------
  function drawProp(c, kind, left) {
    if (kind === 0) { c.fillStyle = P.ink; c.fillRect(-2, -26, 4, 52); c.fillStyle = "#6d675c"; c.fillRect(-1, -25, 2, 50); G.box(c, -9, -40, 18, 16, P.mustard, { shadow: 2, lw: 2 }); c.fillStyle = "rgba(242,177,52,.35)"; c.beginPath(); c.arc(0, -32, 16, 0, 7); c.fill(); }
    else if (kind === 1) { G.box(c, -13, -12, 26, 24, "#c98a52", { shadow: 3, lw: 2 }); c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-13, -12); c.lineTo(13, 12); c.moveTo(13, -12); c.lineTo(-13, 12); c.stroke(); }
    else if (kind === 2) { c.fillStyle = P.ink; c.fillRect(-2, -10, 4, 34); G.box(c, left ? -4 : -26, -26, 30, 16, P.card, { shadow: 2, lw: 2 }); c.fillStyle = P.orange; c.fillRect(left ? 16 : -26, -22, 8, 8); }
    else { c.fillStyle = P.ink; c.fillRect(-4, -6, 8, 34); c.fillStyle = "#8a6a45"; c.fillRect(-2, -5, 4, 31); G.circle(c, 0, -20, 22, "#2fb3a3", P.ink, 3); G.circle(c, -8, -27, 8, "#4cc7b6", null); }
  }
  function ground(c) {
    var wide = G.wide, EX = wide ? G.OX + 24 : 0;
    c.fillStyle = P.teal; c.fillRect(-EX, 0, G.W + 2 * EX, G.H);
    var off = R.d % 80;
    if (!wide) {
      // side tiles + bushes
      for (var y = -80; y < G.H + 80; y += 80) {
        var yy = y + off;
        c.fillStyle = P.teal2; c.fillRect(0, yy, TL - 8, 40); c.fillRect(TR + 8, yy + 40, G.W - TR - 8, 40);
      }
    } else {
      // wide: 40px checker verges anchored to the rails, scrolling with the track
      var t0 = Math.floor(R.d / 40), o40 = R.d % 40;
      c.fillStyle = P.teal2;
      for (var row = -1; row < G.H / 40 + 1; row++) {
        var y2w = row * 40 + o40, tp = row - t0;
        for (var k = 0; k < 24; k++) { var xl1 = TL - 8 - 40 * k, xl0 = Math.max(xl1 - 40, -EX); if (xl1 < -EX) break; if (((tp + k) % 2 + 2) % 2 === 0) c.fillRect(xl0, y2w, xl1 - xl0, 40); }
        for (var k2 = 0; k2 < 24; k2++) { var xr0 = TR + 8 + 40 * k2, xr1 = Math.min(xr0 + 40, G.W + EX); if (xr0 > G.W + EX) break; if (((tp + k2) % 2 + 2) % 2 === 0) c.fillRect(xr0, y2w, xr1 - xr0, 40); }
      }
    }
    var off2 = R.d % 220;
    for (var y2 = -220; y2 < G.H + 220; y2 += 220) { G.circle(c, 26, y2 + off2 + 30, 14, "#2fb3a3", P.ink, 3); G.circle(c, 334, y2 + off2 + 140, 12, "#2fb3a3", P.ink, 3); }
    // side props (posts with lamps, crates, signposts), scrolling a little slower than the track for a faint parallax
    var SP = 190, off5 = (R.d * 0.82) % SP, idx0 = Math.floor((R.d * 0.82) / SP);
    for (var k5 = -1; k5 < G.H / SP + 2; k5++) {
      var yp = k5 * SP + off5, kind = ((idx0 - k5) % 3 + 3) % 3, left = ((idx0 - k5) % 2 + 2) % 2 === 0;
      c.save(); c.translate(left ? 28 : 332, yp); drawProp(c, kind, left); c.restore();
    }
    if (wide) {
      // extra scenery columns farther out, each a little slower: a deeper parallax across the wide verges
      for (var m = 1; m <= 6; m++) {
        var dx = m * 64 + (m % 2) * 14, PWx = Math.max(150, Math.min(290, G.OX - 70)); if (dx > G.OX - PWx - 16) break;   // keep clear of the side panels
        var spd = 0.82 - m * 0.07, SPm = 190 + m * 26, offm = (R.d * spd) % SPm, idxm = Math.floor((R.d * spd) / SPm);
        for (var sd = 0; sd < 2; sd++) for (var km = -1; km < G.H / SPm + 2; km++) {
          var hh = Math.imul((idxm - km) * 2 + sd * 7919 + m * 104729 + 17, 2654435761) >>> 0;
          if ((hh >>> 5) % 3 === 0) continue;
          c.save(); c.translate(sd === 0 ? 28 - dx : 332 + dx, km * SPm + offm + ((hh >>> 9) % 60) - 30); drawProp(c, (hh >>> 3) % 4, sd === 0); c.restore();
        }
      }
    }
    c.fillStyle = P.paper; c.fillRect(TL, 0, TR - TL, G.H);
    c.fillStyle = P.paper2; var off3 = R.d % 60; for (var y3 = -60; y3 < G.H; y3 += 60) c.fillRect(TL, y3 + off3, TR - TL, 6);
    // lane texture: faint staggered paving seams per lane, deterministic so it scrolls cleanly
    c.strokeStyle = "rgba(35,31,32,.09)"; c.lineWidth = 2;
    var off4 = R.d % 120;
    for (var l4 = 0; l4 < 3; l4++) for (var y5 = -120; y5 < G.H + 120; y5 += 120) {
      var ys = y5 + off4 + (l4 % 2) * 60, xm = LX[l4];
      c.beginPath(); c.moveTo(xm - 31, ys); c.lineTo(xm - 12, ys); c.moveTo(xm + 13, ys + 30); c.lineTo(xm + 31, ys + 30); c.stroke();
      c.fillStyle = "rgba(35,31,32,.07)"; c.fillRect(xm - 26 + ((l4 * 17 + Math.floor((y5) / 120) * 23) % 40), ys + 14, 3, 3);
    }
    c.fillStyle = P.ink; c.fillRect(TL - 6, 0, 6, G.H); c.fillRect(TR, 0, 6, G.H);
    c.strokeStyle = "rgba(35,31,32,.35)"; c.lineWidth = 3; c.setLineDash([18, 22]); c.lineDashOffset = -R.d;
    [145, 215].forEach(function (x) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, G.H); c.stroke(); }); c.setLineDash([]);
    // rail bolts
    for (var y4 = -100; y4 < G.H + 100; y4 += 100) { var yb = y4 + (R.d % 100); G.circle(c, TL - 3, yb, 4, P.mustard, P.ink, 2); G.circle(c, TR + 3, yb, 4, P.mustard, P.ink, 2); }
  }
  function sign(c, y, w, h, fill) { G.box(c, 180 - w / 2, y - h / 2, w, h, fill || P.card); }
  function drawEnt(c, e) {
    var y = sy(e.at), t = R.t;
    if (e.type === "drone" || e.type === "storm") { if (!(R.d > e.from - 200 && R.d < e.at)) return; }
    else if (e.type === "bridge") { if (sy(e.at) < -40 || sy(e.end) > G.H + 40) return; }
    else if (y < -120 || y > G.H + 80) return;
    switch (e.type) {
      case "rods":
        e.blocked.forEach(function (l) {
          c.fillStyle = "rgba(35,31,32,.25)"; c.fillRect(LX[l] - 34, y + 8, 68, 12);
          G.box(c, LX[l] - 36, y - 26, 72, 16, P.mustard, { shadow: 3 });
          c.save(); c.beginPath(); c.rect(LX[l] - 34, y - 24, 68, 12); c.clip(); c.fillStyle = P.ink; for (var i = -2; i < 10; i++) { c.beginPath(); c.moveTo(LX[l] - 40 + i * 14, y - 12); c.lineTo(LX[l] - 34 + i * 14, y - 24); c.lineTo(LX[l] - 28 + i * 14, y - 24); c.lineTo(LX[l] - 34 + i * 14, y - 12); c.fill(); } c.restore();
          c.fillStyle = P.ink; c.fillRect(LX[l] - 38, y - 30, 6, 40); c.fillRect(LX[l] + 32, y - 30, 6, 40);
        });
        break;
      case "crack":
        e.lanes.forEach(function (l) {
          c.fillStyle = P.night; c.beginPath(); c.moveTo(LX[l] - 35, y - 6);
          for (var i = 0; i <= 7; i++) c.lineTo(LX[l] - 35 + i * 10, y - 10 + (i % 2) * 8);
          for (var j = 7; j >= 0; j--) c.lineTo(LX[l] - 35 + j * 10, y + 10 + (j % 2) * 6);
          c.closePath(); c.fill(); c.strokeStyle = P.ink; c.lineWidth = 3; c.stroke();
        });
        break;
      case "piston":
        var ext = pistonOut(e, t), dir = e.side === 0 ? 1 : -1, bx = e.side === 0 ? TL - 6 : TR + 6;
        var len = 20 + ext * 70;
        G.box(c, e.side === 0 ? 0 : TR + 6, y - 26, TL - 6, 52, "#7a7468", { shadow: 0 });
        c.fillStyle = "#cfc6b0"; c.fillRect(e.side === 0 ? bx : bx - len, y - 6, len, 12); c.strokeStyle = P.ink; c.lineWidth = 3; c.strokeRect(e.side === 0 ? bx : bx - len, y - 6, len, 12);
        G.box(c, bx + dir * len - (e.side === 0 ? 0 : 16), y - 22, 16, 44, ext > 0.5 ? P.red : P.orange, { shadow: 3 });
        if (ext > 0.9) { c.strokeStyle = P.ink; c.lineWidth = 2; for (var k = 0; k < 3; k++) { c.beginPath(); c.moveTo(bx + dir * (len + 20), y - 18 + k * 18); c.lineTo(bx + dir * (len + 30), y - 18 + k * 18); c.stroke(); } }
        break;
      case "claw":
        var cl = clawLane(e, t), dn = clawDown(e, t), cx2 = LX[cl], cy2 = y - 140 + dn * 125;
        if (e.grabT != null && e.grabT < 0.6) cy2 = y - 15 - e.grabT * 300;
        c.strokeStyle = P.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(cx2, -10); c.lineTo(cx2, cy2 - 14); c.stroke();
        G.box(c, cx2 - 12, cy2 - 22, 24, 12, "#7a7468", { shadow: 0 });
        var open = 1 - Math.max(0, dn - 0.6) * 2.5; c.lineWidth = 5; c.strokeStyle = P.ink;
        [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(cx2 + s * 6, cy2 - 10); c.quadraticCurveTo(cx2 + s * (10 + 14 * open), cy2 + 4, cx2 + s * (4 + 6 * open), cy2 + 16); c.stroke(); });
        G.box(c, cx2 + 14, cy2 - 34, 48, 16, P.red, { shadow: 2, lw: 2 }); G.text(c, "CLAIM!", cx2 + 38, cy2 - 26, 9, P.card, "center");
        // shadow sits under the claw and only reads once the claw is on screen and dropping
        if (cy2 > 30) { var sa = (0.08 + dn * 0.3) * Math.min(1, (cy2 - 30) / 60); c.fillStyle = "rgba(35,31,32," + sa.toFixed(3) + ")"; c.beginPath(); c.ellipse(cx2, y, 22 * (0.5 + dn / 2), 8, 0, 0, 7); c.fill(); }
        break;
      case "wallet":
        sign(c, y, 236, 54, P.card);
        G.text(c, "WALLET", 72, y - 13, 10, P.grey); 
        var a = e.addr; G.text(c, a.slice(0, 6) + "\u2026" + a.slice(-6), 72, y + 8, 14, P.ink);
        G.box(c, 196, y - 19, 96, 22, e.net.col, { shadow: 2, lw: 2 }); G.text(c, e.net.chip, 244, y - 8, 10, P.ink, "center");
        G.text(c, "network", 244, y + 14, 9, P.grey, "center", 700);
        break;
      case "lanes":
        e.gates.forEach(function (g, i) {
          var x = LX[i], drop = e.dropLane === i ? Math.min(1, (e.dropT || 0) * 3) : 0;
          if (drop) { c.fillStyle = P.night; c.fillRect(x - 32, y - 4, 64, 40 * drop + 4); }
          c.fillStyle = P.ink; c.fillRect(x - 34, y - 46, 8, 52); c.fillRect(x + 26, y - 46, 8, 52);
          G.box(c, x - 36, y - 62, 72, 24, g.col, { shadow: 3 });
          G.text(c, g.lab, x, y - 50, g.lab.length > 6 ? 9 : 11, P.ink, "center");
          var near = Math.max(0, 1 - Math.abs(e.at - R.d) / 300);
          G.cog(c, x - 26, y - 62, 7, t * (2 + near * 10) * (i % 2 ? -1 : 1), P.ink);
        });
        break;
      case "contact":
        sign(c, y, 250, 58, P.card);
        var s = short(e.addr);
        G.text(c, "SEND TO  \u25CF Rafi", 64, y - 15, 11, P.grey);
        c.fillStyle = "rgba(255,107,53,.25)"; c.font = "900 15px " + G.FONT; var w0 = c.measureText(s.head + " ").width, w1 = c.measureText(s.mid).width; c.fillRect(64 + w0 - 2, y, w1 + 4, 20);
        G.text(c, s.head + " " + s.mid + "\u2026" + s.tail, 64, y + 10, 15, P.ink);
        break;
      case "portals":
        [e.real, e.fake].forEach(function (l, k) {
          var x = LX[l], fake = k === 1, a = fake ? e.fa : e.ra, s2 = short(a);
          var wob = fake ? Math.sin(t * 9) * 2 : 0;
          c.save(); c.translate(x, y - 18);
          c.fillStyle = P.ink; c.beginPath(); c.ellipse(3, 3, 32, 40, 0, 0, 7); c.fill();
          c.fillStyle = fake ? "#a58bd8" : "#8fd3c7"; c.beginPath(); c.ellipse(0, 0, 32 + wob, 40 - wob, 0, 0, 7); c.fill(); c.strokeStyle = P.ink; c.lineWidth = 3; c.stroke();
          for (var i = 0; i < 3; i++) { c.strokeStyle = "rgba(255,255,255," + (0.5 - i * 0.12) + ")"; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 22 - i * 7, 30 - i * 9, t * (fake ? 3 : 1.2) + i, 0, 5); c.stroke(); }
          if (fake && Math.sin(t * 13) > 0.6) { c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(-30, -6 + Math.sin(t * 7) * 20, 60, 4); }
          c.restore();
          G.box(c, x - 34, y + 26, 68, 34, P.card, { shadow: 2, lw: 2 });
          G.text(c, s2.head, x, y + 36, 10, P.ink, "center"); G.text(c, s2.mid + "\u2026" + s2.tail, x, y + 50, 10, fake ? P.red : P.ink, "center");
          if (fake && e.grabT != null && e.grabT < 0.8) { var gx = x + 0, gy = CY - 10; G.drawCoin(c, gx + Math.sin(e.grabT * 20) * 6, gy - e.grabT * 30, coinR(), R.coin, { sx: -1 }); }
        });
        var wl = LX[e.wall];
        for (var r2 = 0; r2 < 3; r2++) for (var c2 = 0; c2 < 3; c2++) G.box(c, wl - 33 + c2 * 22 + (r2 % 2) * 6, y - 40 + r2 * 18, 20, 16, "#c96b4a", { shadow: 0, lw: 2 });
        break;
      case "tags":
        e.opts.forEach(function (o, l) {
          if (e.taken === l) return;
          var x = LX[l], fy = y + Math.sin(t * 3 + l) * 5;
          c.fillStyle = "rgba(35,31,32,.2)"; c.beginPath(); c.ellipse(x, y + 22, 24, 6, 0, 0, 7); c.fill();
          G.box(c, x - 32, fy - 14, 64, 26, P.mustard, { shadow: 3, lw: 2 });
          G.circle(c, x - 25, fy - 1, 3, P.card, P.ink, 1.5);
          G.text(c, o.t, x + 4, fy - 1, o.t.length > 8 ? 9 : 10, P.ink, "center");
        });
        break;
      case "door":
        var op = e.open ? 1 : 0, sl = e.slam || 0;
        G.box(c, TL - 6, y - 70, TR - TL + 12, 26, P.ink, { shadow: 0 });
        G.text(c, "EXCHANGE  \u00B7  TAG " + e.tag, 180, y - 57, 11, P.card, "center");
        var hw = (TR - TL) / 2;
        c.save(); c.translate(0, sl * -10);
        G.box(c, TL - op * hw, y - 44, hw, 44, "#9aa7b3", { shadow: 0 }); G.box(c, 180 + op * hw, y - 44, hw, 44, "#9aa7b3", { shadow: 0 });
        c.restore();
        if (!op) { G.circle(c, 180, y - 22, 12, e.slam ? P.red : P.mustard, P.ink, 3); G.text(c, "#", 180, y - 21, 13, P.ink, "center"); }
        break;
      case "drone":
        if (e.x == null) break;
        if (e.st === "lock") { var lx = LX[e.lock], k2 = e.tt / 0.85; c.strokeStyle = P.red; c.lineWidth = 3; G.circle(c, lx, CY, 30 - k2 * 8, null, P.red, 3); c.beginPath(); c.moveTo(lx - 40, CY); c.lineTo(lx - 22, CY); c.moveTo(lx + 22, CY); c.lineTo(lx + 40, CY); c.moveTo(lx, CY - 40); c.lineTo(lx, CY - 22); c.stroke(); c.fillStyle = "rgba(229,72,77,.15)"; c.fillRect(lx - 34, 0, 68, G.H); }
        var dx = e.x, dy = e.y;
        c.fillStyle = "rgba(35,31,32,.2)"; c.beginPath(); c.ellipse(dx, CY + 10, 26, 7, 0, 0, 7); c.fill();
        [-1, 1].forEach(function (s3) { c.fillStyle = P.ink; c.fillRect(dx + s3 * 22 - 12, dy - 22, 24, 3 + Math.abs(Math.sin(t * 40)) * 2); c.fillRect(dx + s3 * 22 - 1, dy - 20, 3, 10); });
        G.box(c, dx - 24, dy - 12, 48, 26, "#d8d2c4", { shadow: 3 });
        G.circle(c, dx, dy + 1, 7, e.st === "idle" ? P.mustard : P.red, P.ink, 2);
        G.box(c, dx + 18, dy - 46, 80, 22, P.card, { shadow: 2, lw: 2 }); G.text(c, "SUPPORT \u2192 seed?", dx + 58, dy - 35, 8, P.ink, "center");
        break;
      case "tds":
        [e.real, e.fake].forEach(function (l, k) {
          var x = LX[l], fake = k === 1, fl = fake && Math.sin(t * 17) > 0.7;
          var ch = fake && e.chomp != null && e.chomp < 0.5 ? Math.sin(e.chomp * 30) * 6 : 0;
          G.box(c, x - 32, y - 70 + ch, 64, 70, fl ? "#ffd2c7" : P.card, { shadow: 3 });
          c.fillStyle = fake ? P.red : P.teal2; c.fillRect(x - 32, y - 70 + ch, 64, 12);
          G.text(c, fake ? "VERIFY" : "BANK", x, y - 64 + ch, 8, P.card, "center");
          if (!fake) { G.text(c, "$20.00", x, y - 46, 12, P.ink, "center"); G.text(c, "DEMO SHOP", x, y - 32, 8, P.grey, "center"); c.fillStyle = P.ink; c.fillRect(x - 6, y - 20, 12, 9); c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 20, 4, Math.PI, 0); c.stroke(); }
          else { G.text(c, "CARD", x, y - 48 + ch, 10, P.red, "center"); G.text(c, "BLOCKED!", x, y - 36 + ch, 10, P.red, "center"); G.text(c, "verif-y.co", x, y - 20 + ch, 8, P.grey, "center", 700); }
        });
        var wl2 = LX[e.wall]; for (var r3 = 0; r3 < 4; r3++) for (var c3 = 0; c3 < 3; c3++) G.box(c, wl2 - 33 + c3 * 22 + (r3 % 2) * 6, y - 70 + r3 * 18, 20, 16, "#c96b4a", { shadow: 0, lw: 2 });
        break;
      case "gas":
        for (var l3 = 0; l3 < 3; l3++) {
          var h3 = gasH(e, l3, t), hh = Math.max(0, (h3 + 0.2) / 1.2) * 46;
          c.fillStyle = P.night; c.fillRect(LX[l3] - 34, y - 6, 68, 12);
          for (var s4 = 0; s4 < 4; s4++) { var bx2 = LX[l3] - 30 + s4 * 16; c.fillStyle = h3 > 0.55 ? P.red : h3 > 0.1 ? P.orange : P.mustard; c.beginPath(); c.moveTo(bx2, y); c.lineTo(bx2 + 6, y - hh - 4); c.lineTo(bx2 + 12, y); c.closePath(); c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2; c.stroke(); }
        }
        G.text(c, "GAS", TR + 14, y - 30, 10, P.card, "left");
        break;
      case "chest":
        var x4 = LX[e.lane], ot = e.openT != null ? Math.min(1, e.openT * 4) : 0;
        for (var g2 = 0; g2 < 5; g2++) { var a2 = t * 2 + g2 * 1.26, rr = 30 + Math.sin(t * 5 + g2) * 6; c.fillStyle = P.mustard; c.save(); c.translate(x4 + Math.cos(a2) * rr, y - 16 + Math.sin(a2) * rr * 0.6); c.rotate(t * 3); c.fillRect(-3, -3, 6, 6); c.restore(); }
        G.box(c, x4 - 26, y - 22, 52, 30, "#b8742f", { shadow: 3 });
        c.save(); c.translate(x4 - 26, y - 22); c.rotate(-ot * 0.9); G.box(c, 0, -14, 52, 16, "#d08a3c", { shadow: 0 }); c.restore();
        G.circle(c, x4, y - 8, 8, P.mustard, P.ink, 2); G.text(c, "\u221E", x4, y - 8, 12, P.ink, "center");
        if (ot > 0) { c.fillStyle = P.night; c.beginPath(); c.ellipse(x4, y - 22, 22 * ot, 8 * ot, 0, 0, 7); c.fill(); }
        G.box(c, x4 - 30, y + 12, 60, 14, P.card, { shadow: 0, lw: 2 }); G.text(c, "APPROVE \u221E", x4, y + 19, 8, P.ink, "center");
        break;
      case "storm":
        if (e.phase == null) break;
        var ph = e.phase, gd = e.gdir;
        if (ph > 0.35) { c.strokeStyle = "rgba(255,250,240," + (ph > 0.75 ? 0.95 : 0.6) + ")"; c.lineWidth = 3; for (var w2 = 0; w2 < 14 + (G.wide ? 22 : 0); w2++) { var SPN = G.W + 100 + 2 * G.OX, wy = (w2 * 47 + G.time * 200) % G.H, wx = ((w2 * 97 + t * 500 * gd) % SPN + SPN) % SPN - 50 - G.OX; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx - gd * (ph > 0.75 ? 70 : 30), wy); c.stroke(); } }
        if (ph > 0.35 && ph < 0.75) { G.box(c, gd > 0 ? 18 : 270, 70, 72, 24, P.card, { shadow: 2, lw: 2 }); G.text(c, gd > 0 ? "FEES \u2192" : "\u2190 FEES", gd > 0 ? 54 : 306, 82, 11, P.ink, "center"); }
        break;
      case "bridge":
        var y0 = sy(e.at), y1 = sy(e.end), yc = sy(e.crack);
        c.fillStyle = P.night; c.fillRect(TL, Math.max(-10, y1), 84 - 8, Math.min(G.H + 10, y0) - Math.max(-10, y1));
        for (var py = y1; py < y0; py += 22) { if (py < -30 || py > G.H + 30) continue; var cr = Math.abs(py - yc) < 12; c.save(); if (cr) { c.translate(LX[0], py); c.rotate(Math.sin(G.time * 18) * 0.06); c.translate(-LX[0], -py); } G.box(c, TL + 4, py - 8, 68, 16, cr ? "#a9683d" : "#c98a52", { shadow: 0, lw: 2 }); if (cr) { c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(TL + 20, py - 8); c.lineTo(TL + 30, py); c.lineTo(TL + 26, py + 8); c.stroke(); } c.restore(); }
        if (e.broke && yc > -20 && yc < G.H + 20) { c.fillStyle = P.night; c.fillRect(TL + 2, yc - 10, 72, 20); }
        c.fillStyle = P.ink; c.fillRect(TL + 76, Math.max(-10, y1), 4, Math.min(G.H + 10, y0) - Math.max(-10, y1));
        if (y0 > 0 && y0 < G.H + 60) { G.box(c, TL + 6, y0 + 16, 64, 26, P.teal2, { shadow: 3, lw: 2 }); G.text(c, "\u00AB x2", TL + 38, y0 + 29, 12, P.card, "center"); }
        break;
    }
  }
  function draw(c) {
    ground(c);
    // vault at the end
    var vy = sy(R.len - 160);
    if (vy > -200) { G.box(c, TL - 6, vy - 120, TR - TL + 12, 110, "#9aa7b3", { shadow: 0 }); G.circle(c, 180, vy - 64, 40, "#c6ced6", P.ink, 4); G.cog(c, 180, vy - 64, 16, R.t * (R.state === "vault" ? 6 : 0.5), P.ink); G.text(c, "WALLET", 180, vy - 128 + 0, 12, P.card, "center"); }
    var order = R.ents.slice().sort(function (a, b) { return a.at - b.at; }).reverse();
    order.forEach(function (e) { if (e.type === "bridge") drawEnt(c, e); });
    order.forEach(function (e) { if (e.type !== "bridge" && e.type !== "drone" && e.type !== "storm") drawEnt(c, e); });
    // coin
    if (R.state !== "done") {
      var r = coinR(), sh = 1 - Math.min(0.5, R.z / 120);
      var hidden = R.state === "vault" && R.stT > 0.6;
      if (!hidden) {
        c.fillStyle = "rgba(35,31,32,.28)"; c.beginPath(); c.ellipse(R.cx, CY + r * 0.7, r * sh, r * 0.35 * sh, 0, 0, 7); c.fill();
        var sx = 1 + R.sq * 0.25, syy = 1 - R.sq * 0.18;
        if (R.duckT > 0) { syy *= 0.62; sx *= 1.2; }
        var lift = R.z, scl = 1 + R.z / 160;
        var vy2 = R.state === "vault" ? CY - R.stT * 120 : CY;
        if (R.state === "lost") { sx *= Math.max(0.05, 1 - R.stT); syy *= Math.max(0.05, 1 - R.stT); }
        G.drawCoin(c, R.cx, vy2 - lift, r * scl, R.coin, { sx: sx, sy: syy, spin: R.spin });
        if (R.held) { G.box(c, R.cx + r - 2, vy2 - lift - r - 8, 58, 18, R.held.ok ? P.mustard : "#d9c08a", { shadow: 2, lw: 2 }); G.text(c, R.held.t, R.cx + r + 27, vy2 - lift - r + 1, 8, P.ink, "center"); }
        if (R.mult > 1) G.text(c, "x2", R.cx + r + 6, vy2 - lift + r, 12, P.teal2);
      }
    }
    order.forEach(function (e) { if (e.type === "drone" || e.type === "storm") drawEnt(c, e); });
  }
  function topHud(c) {
    G.box(c, 8, 8, 344, 44, P.card, { shadow: 3 });
    G.drawCoin(c, 32, 30, 13, R.coin, { spin: R.spin });
    G.text(c, R.coin.name, 52, 22, 11, P.ink); G.text(c, R.coin.title, 52, 38, 8, P.grey);
    // value bar
    c.fillStyle = P.paper2; c.fillRect(128, 16, 120, 12); c.fillStyle = R.value > 50 ? P.teal : R.value > 25 ? P.mustard : P.red; c.fillRect(128, 16, 120 * R.value / 100, 12); c.strokeStyle = P.ink; c.lineWidth = 2; c.strokeRect(128, 16, 120, 12);
    G.text(c, "VALUE " + Math.round(R.value) + (R.mult > 1 ? " x2" : ""), 128, 40, 9, P.ink);
    // progress + time
    var pr = Math.min(1, R.d / (R.len - 160)); c.fillStyle = P.paper2; c.fillRect(258, 16, 84, 6); c.fillStyle = P.ink; c.fillRect(258, 16, 84 * pr, 6);
    R.ents.forEach(function (e) { if (e.trap) { var k = e.at / (R.len - 160); c.fillStyle = e.failed ? P.red : e.okd ? P.teal : P.grey; c.fillRect(258 + 84 * k - 1, 24, 3, 5); } });
    G.text(c, R.t.toFixed(1) + "s / " + R.par + "s", 342, 40, 9, R.t > R.par ? P.red : P.ink, "right");
  }
  var RLAB = { lanes: "network", portals: "address", door: "memo", drone: "support", claw: "claw link", tds: "3DS", gas: "gas", chest: "approval", storm: "fee storm" };
  function hudWide(c) {
    var EX = G.OX, PW = Math.max(150, Math.min(290, EX - 70)), xL = 24 - EX, xR = G.W + EX - 24 - PW, kb = G.hintMode() !== "touch";
    // left: run card
    G.box(c, xL, 24, PW, 172, P.card, { shadow: 4 });
    G.drawCoin(c, xL + 34, 62, 17, R.coin, { spin: R.spin });
    G.text(c, R.coin.name, xL + 62, 54, 18, P.ink); G.text(c, R.coin.title, xL + 62, 74, 9, P.grey);
    var bw = PW - 28;
    G.text(c, "VALUE", xL + 14, 104, 9, P.grey); G.text(c, Math.round(R.value) + (R.mult > 1 ? "  x2" : ""), xL + PW - 14, 104, 12, P.ink, "right");
    c.fillStyle = P.paper2; c.fillRect(xL + 14, 114, bw, 14); c.fillStyle = R.value > 50 ? P.teal : R.value > 25 ? P.mustard : P.red; c.fillRect(xL + 14, 114, bw * R.value / 100, 14); c.strokeStyle = P.ink; c.lineWidth = 2; c.strokeRect(xL + 14, 114, bw, 14);
    G.text(c, "TIME", xL + 14, 152, 9, P.grey); G.text(c, R.t.toFixed(1) + "s", xL + PW - 14, 150, 18, R.t > R.par ? P.red : P.ink, "right"); G.text(c, "par " + R.par + "s", xL + PW - 14, 172, 9, P.grey, "right");
    // left: live star goals
    G.box(c, xL, 210, PW, 112, P.card, { shadow: 4 });
    G.text(c, "STAR GOALS", xL + 14, 226, 9, P.grey);
    var failed = R.ents.filter(function (e) { return e.trap && e.failed; }).length, goals = [[R.hits.length === 0, "NO HITS"], [R.t <= R.par, "UNDER PAR"], [failed === 0, "ALL TRAPS " + R.caught.length + "/" + R.traps]];
    goals.forEach(function (g, i) { G.star(c, xL + 26, 252 + i * 26, 9, g[0]); G.text(c, g[1], xL + 44, 252 + i * 26, 11, g[0] ? P.ink : P.grey); });
    // left: controls (keyboard keys on desktop; swipe/click hints on touch screens)
    if (kb) {
      G.box(c, xL, 336, PW, 168, P.card, { shadow: 4 }); G.text(c, "CONTROLS", xL + 14, 352, 9, P.grey);
      G.keycap(c, xL + 26, 378, "\u2190"); G.keycap(c, xL + 54, 378, "\u2192"); G.text(c, "lane", xL + 80, 378, 11, P.ink); G.text(c, "A D", xL + PW - 14, 378, 9, P.grey, "right");
      G.keycap(c, xL + 26, 408, "\u2191"); G.text(c, "jump", xL + 80 - 26, 408, 11, P.ink); G.text(c, "W SPACE", xL + PW - 14, 408, 9, P.grey, "right");
      G.keycap(c, xL + 26, 438, "\u2193"); G.text(c, "duck", xL + 80 - 26, 438, 11, P.ink); G.text(c, "S", xL + PW - 14, 438, 9, P.grey, "right");
      G.keycap(c, xL + 26, 468, "P"); G.text(c, "pause", xL + 80 - 26, 468, 11, P.ink); G.text(c, "ESC", xL + PW - 14, 468, 9, P.grey, "right");
    } else {
      G.box(c, xL, 336, PW, 104, P.card, { shadow: 4 }); G.text(c, "CONTROLS", xL + 14, 352, 9, P.grey);
      G.text(c, "swipe \u2190 \u2192  lane", xL + 14, 378, 11, P.ink); G.text(c, "swipe \u2191  jump", xL + 14, 402, 11, P.ink); G.text(c, "swipe \u2193  duck", xL + 14, 426, 11, P.ink);
    }
    // right: route mini-map, finish at the top, start at the bottom
    G.box(c, xR, 24, PW, 592, P.card, { shadow: 4 });
    G.text(c, "ROUTE", xR + 14, 42, 9, P.grey); G.text(c, R.coin.name, xR + PW - 14, 42, 12, P.ink, "right");
    var y0 = 86, y1 = 586, lx = xR + 34, total = R.len - 160;
    function ry(d) { return y1 - Math.max(0, Math.min(1, d / total)) * (y1 - y0); }
    c.fillStyle = P.ink; c.fillRect(lx - 4, y0, 8, y1 - y0); c.fillStyle = P.paper2; c.fillRect(lx - 2, y0, 4, y1 - y0);
    var cy = ry(R.d); c.fillStyle = P.teal; c.fillRect(lx - 2, cy, 4, y1 - cy);
    R.ents.forEach(function (e) { if (e.type === "rods" || e.type === "piston" || e.type === "crack") { c.fillStyle = e.at < R.d ? P.grey : P.ink; c.fillRect(lx - 8, ry(e.at) - 1, 16, 2); } });
    R.ents.forEach(function (e) { if (e.type === "bridge") { var ya = ry(e.at), yb2 = ry(e.end); c.fillStyle = e.on ? P.teal : P.mustard; c.fillRect(lx - 18, yb2, 4, ya - yb2); G.text(c, "\u00BB", lx - 16, yb2 - 6, 9, P.ink, "center"); } });
    R.ents.forEach(function (e) {
      if (!e.trap) return; var y = ry(e.at), res = e.failed ? 2 : e.okd ? 1 : 0;
      c.fillStyle = res === 2 ? P.red : res === 1 ? P.teal : P.card; c.fillRect(lx - 8, y - 8, 16, 16); c.strokeStyle = P.ink; c.lineWidth = 2; c.strokeRect(lx - 8, y - 8, 16, 16);
      G.text(c, res === 2 ? "\u2717" : res === 1 ? "\u2713" : "?", lx, y, 10, res ? P.card : P.grey, "center");
      if (res) G.text(c, (RLAB[e.type] || e.type) + (res === 2 ? " \u2717" : " \u2713"), lx + 16, y, 9, res === 2 ? P.red : P.teal2, "left");
    });
    G.box(c, xR + 14, y0 - 30, 40, 18, P.mustard, { shadow: 2, lw: 2 }); G.text(c, "WALLET", xR + 34, y0 - 21, 7, P.ink, "center");
    G.text(c, "CARD", lx, y1 + 14, 8, P.grey, "center");
    G.drawCoin(c, lx, cy, 9, R.coin, { spin: R.spin });
  }
  function drawHints(c) {
    if (G.wide) return;   // the side CONTROLS panel is already the hint on a wide screen
    var first = !(G.save.runs > 0), mode = G.hintMode();
    var show = first ? (R.state === "count" || (R.state === "go" && !R.moved && R.t < 7)) : (R.state === "count" && R.stT < 1.2);
    if (!show) return;
    if (!first) { G.text(c, (mode === "touch" ? "swipe " : "") + "\u2190 \u2192 lanes   \u2191 jump   \u2193 duck", 180, 350, 11, P.card, "center"); return; }
    G.box(c, 56, 344, 248, 118, P.card, { shadow: 4 });
    if (mode === "touch") {
      G.text(c, "swipe \u2190 \u2192   change lane", 76, 366, 12, P.ink); G.text(c, "swipe \u2191     jump", 76, 394, 12, P.ink); G.text(c, "swipe \u2193     duck", 76, 422, 12, P.ink); G.text(c, "or tap a side of the track", 76, 448, 9, P.grey, "left", 700);
    } else {
      G.keycap(c, 84, 366, "\u2190"); G.keycap(c, 112, 366, "\u2192"); G.text(c, "lane   A / D", 136, 366, 11, P.ink);
      G.keycap(c, 84, 392, "\u2191"); G.text(c, "jump   W / SPACE", 136 - 24, 392, 11, P.ink);
      G.keycap(c, 84, 418, "\u2193"); G.text(c, "duck   S", 136 - 24, 418, 11, P.ink);
      G.keycap(c, 84, 444, "P"); G.text(c, "pause  ESC", 136 - 24, 444, 11, P.ink);
    }
  }
  function hud(c) {
    if (G.wide) hudWide(c); else topHud(c);
    if (G.wide) { G.text(c, "fan demo \u00B7 not affiliated with MoonPay", 24 - G.OX, 602, 9, "rgba(255,250,240,.9)", "left", 700); G.text(c, "no real money", 24 - G.OX, 616, 9, "rgba(255,250,240,.9)", "left", 700); }
    else G.text(c, "fan demo \u00B7 not affiliated with MoonPay \u00B7 no real money", 180, 630, 8, "rgba(255,250,240,.8)", "center", 700);
    if (R.state === "count") { var n = 3 - Math.floor(R.stT / 0.4); G.box(c, 130, 250, 100, 70, P.mustard); G.text(c, n > 0 ? String(n) : "GO", 180, 286, 36, P.ink, "center"); }
    drawHints(c);
  }
})();
