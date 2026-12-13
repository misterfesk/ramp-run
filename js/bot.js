// Autopilot for the crypto round (?bot=1).
(function () {
  if (!G.flags.bot) return;
  G.cryptoBot = function (C, dt) {
    var co = C.coin, t = C.t, tx, ty, X0 = G.VW / 2; G.botMouse = G.botMouse || { x: 0, y: 0, click: false };
    if (C.beat === 0) {
      if (!C.stamped) { var k = Math.min(1, C.bt / 2.6); tx = X0 + Math.sin(t * 3) * 50 * (1 - k); ty = 540 - (540 - 180) * k; }
      else { tx = X0 + Math.cos(t * 2.4) * 60; ty = 175 + Math.sin(t * 2.4) * 40; }
    } else if (C.beat === 1) {
      tx = C.slitX + Math.sin(t * 5) * 6; ty = C.bt < 2.8 ? 380 + Math.sin(t * 4) * 20 : 220;
      if (C.bt < 2.8) tx = X0 + Math.sin(t * 2) * 80;
    } else {
      tx = X0 + Math.sin(t * 1.8) * 50; ty = Math.max(120, 560 - C.bt * 68);
      // flick forgeries one at a time, once they are well inside the screen, so each flick reads on camera
      C.botFl = (C.botFl || 0) - dt;
      if (C.botFl <= 0 && C.bt < 5.2) { var cand = C.forg.filter(function (f) { return !f.dead && f.age > 0.8 && f.x > 50 && f.x < G.VW - 50 && f.y > 190 && f.y < 540; })[0];
        if (cand) { if (G.flags.ext) G.botMouse.click = true; else G.cryptoFlick(cand.x, cand.y); C.botFl = 1.1; G.botTap = { x: cand.x, y: cand.y, t: 0 }; } }
      if (G.botTap) { G.botTap.t += dt; if (G.botTap.t > 0.3) G.botTap = null; }
    }
    if (G.flags.ext) { G.botMouse.x = tx; G.botMouse.y = ty; } else { C.tgt = { x: tx, y: ty }; G.botFinger = { x: tx, y: ty + 70 }; }
  };
})();
