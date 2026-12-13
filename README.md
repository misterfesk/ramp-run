<div align="center">

# RAMP RUN

**Card → Coin → Wallet. Steer past real-world crypto & payment scams in a zero-dependency HTML5 arcade game.**

[![License: MIT](https://img.shields.io/badge/License-MIT-1f9d8f?style=flat-square)](LICENSE)
[![Vanilla JS](https://img.shields.io/badge/Vanilla_JS-Zero_Deps-f2b134?style=flat-square&labelColor=231f20)](#architecture--dev-flags)
[![HTML5 Canvas](https://img.shields.io/badge/HTML5-Canvas_%2B_WebAudio-ff6b35?style=flat-square&labelColor=231f20)](#architecture--dev-flags)
[![Responsive](https://img.shields.io/badge/Layout-Desktop_%26_Mobile-3b82f6?style=flat-square&labelColor=231f20)](#screenshots)

<br>

<img src="assets/gameplay.gif" alt="Ramp Run widescreen gameplay showing address poisoning portals, wallet network lanes, and live route minimap" width="760">

<sub>Widescreen desktop view: three-lane track with live stats, star goals, controls, and route minimap.</sub>

</div>

> **Disclaimer:** MoonPay-inspired fan demo — not affiliated with or endorsed by MoonPay. No real payments, wallets, cards, or keys are used, and no data is collected.

---

## Quick Start

Zero build step, zero dependencies, and works straight from `file://`.

```bash
# 1. Open directly in any browser
open index.html          # macOS  (Windows: start index.html)

# 2. Or serve locally
python3 -m http.server 8000   # then visit http://localhost:8000
# npx serve .                 # Node alternative
```

Deploy anywhere static files are hosted (GitHub Pages, Cloudflare Pages/Workers, Netlify, Vercel) — see [PROJECT.md](PROJECT.md) for deployment commands.

---

## Screenshots

<table align="center">
  <tr>
    <td align="center" width="56%">
      <img src="assets/menu.png" alt="Widescreen coin select menu" width="100%"><br>
      <sub><b>Coin Select</b> — 4 routes + bonus crypto round</sub>
    </td>
    <td align="center" width="44%">
      <img src="assets/signal-in-the-noise.gif" alt="Signal in the Noise motion-illusion bonus round" width="100%"><br>
      <sub><b>Signal in the Noise</b> — motion-illusion hash · sign · verify</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="assets/portrait-run.png" alt="Mobile portrait gameplay on ETH Gas Valley" width="230"><br>
      <sub><b>Mobile Portrait</b> — swipe controls &amp; ETH Gas Valley</sub>
    </td>
    <td align="center">
      <img src="assets/results.png" alt="Run results card with stars and share PNG export" width="230"><br>
      <sub><b>Recap &amp; Share Card</b> — stars, trap lessons &amp; PNG export</sub>
    </td>
  </tr>
</table>

---

## How It Plays

Your coin starts at **100 value** and visually shrinks with every hit (**−30** per scam trap, **−12** per obstacle; reach **0** and the run ends). Every trap telegraphs its tell ahead of time so every security decision is a movement.

### Coins & Progression

Routes shuffle trap order on each run. Earn up to **3★** per route (**No Hits** · **Under Par** · **All Traps**); progress saves locally in `localStorage`.

| Coin | Route | Pace | Unlock | Featured Traps |
|---|---|---|---|---|
| **USDT** | Starter | ~30s · Easy | Unlocked | Network lanes, poisoned portals, phishing claw, shortcut |
| **XRP** | Memo Dash | ~25s · Fast | 1★ on USDT | Memo lock ×2, fake-support drone, phishing claw, shortcut |
| **ETH** | Gas Valley | ~30s · Tricky | 1★ on XRP | Gas waves ×2, approval chest ×2, network lanes, fake 3DS |
| **BTC** | Long Haul | ~70s · Heavy | 6★ total | Fee storm ×2, poisoned portals, drone, claw, fake 3DS, gas, shortcut |

### Traps & Mechanics

| Trap | Visual Tell | Counter |
|---|---|---|
| **Network lanes** | Wallet sign shows target network chip (`TRC-20` / `ERC-20` / `BEP-20`, or `Ethereum` / `Base` / `Arbitrum`) | Take the matching arch gate |
| **Poisoned portals** | Contact address vs. two portals sharing the same first & last 4 chars (fake shimmers) | Check the middle characters; take the real portal |
| **Memo lock** *(XRP)* | Floating destination tags before an exchange door | Pick up the exact matching tag |
| **Fake-support drone** | Hovering drone asking for your seed locks onto your lane | Switch lanes after lock-on |
| **Phishing claw** | `"CLAIM!"` claw drops on a repeating rhythm | Time your crossing or avoid its lane |
| **Fake 3DS door** | Real door shows exact amount + bank lock; fake cries `"card BLOCKED"` | Take the verified bank door |
| **Gas waves** *(ETH)* | Out-of-phase spike waves rising across lanes | Cross at a trough or jump a low crest |
| **Approval chest** | Glittering `∞` chest tempting an unlimited token approval | Ignore it and steer around |
| **Fee storm** *(BTC)* | Wind streaks telegraph a lateral gust | Duck to brace against the push |

> **Filler obstacles & shortcut:** Dodge side pistons, duck overhead rods, jump floor cracks. Take the optional left-lane **cracked bridge** and jump the wobbling plank to **double (`×2`)** delivered value.

### Bonus Round: Signal in the Noise

Unlocks after finishing any coin. The coin is drawn from the same animated static as the background — **it disappears whenever it stops moving**.

1. **HASH** — Steer into the press to stamp a real **SHA-256** fingerprint glyph and dodge a 1-bit-flipped decoy.
2. **SIGN** — Thread the moving private-key slit while dodging a creeping `"support: key pls?"` hand.
3. **VERIFY** — Cross the open public-key gate and flick away forged coins drifting in from the sides.

---

## Controls

| Action | Desktop | Mobile / Touch |
|---|---|---|
| **Change lane** | `←` `→` or `A` `D` | Swipe left / right (or tap side) |
| **Jump** | `↑` / `W` / `Space` | Swipe up |
| **Duck / brace** | `↓` / `S` | Swipe down |
| **Signal in the Noise** | Mouse move or arrows · Click / `Space` to flick fakes | Drag to steer · Tap fake to flick |
| **Pause / Menu / Mute** | `P` or `Esc` · `Q` · `M` | Tap pause buttons / audio toggle |

Auto-pauses automatically when the tab loses focus or is hidden. Results screens include a **SHARE** button that downloads a `1200×675` PNG run summary card.

---

## Architecture & Dev Flags

Built with plain JavaScript, HTML, and CSS on a single hi-DPI `<canvas>` with WebAudio synthesized SFX and a built-in synchronous SHA-256 implementation — zero runtime network calls.

```text
ramp-run/
├── index.html          # Page shell & ordered script tags
├── style.css           # Canvas framing & touch-action rules
├── js/
│   ├── data.js         # Trimmed public MoonPay /v3/currencies address & tag regexes
│   ├── core.js         # Responsive 360×640 / widescreen canvas, loop, input, WebAudio, FX
│   ├── runner.js       # 3-lane runner, traps, scoring, minimap HUD, autopilot
│   ├── crypto.js       # "Signal in the Noise" static illusion + sync SHA-256
│   ├── menu.js         # Coin select, results recap & 1200×675 PNG share card
│   ├── bot.js          # Autopilot controller for the crypto round (?bot=1)
│   └── main.js         # Entry point
├── PROJECT.md          # Design context, layouts, tech details & Cloudflare deploy
└── BUILD-PROMPT.md     # Single-prompt specification to rebuild from scratch
```

<details>
<summary><b>URL query flags for testing &amp; demos</b> (e.g. <code>index.html?unlock=all&amp;bot=1</code>)</summary>

| Flag | Effect |
|---|---|
| `?unlock=all` | Unlock all four coins and *Signal in the Noise* immediately |
| `?seed=123` | Pin the PRNG seed for deterministic trap layouts |
| `?bot=1` | Enable autopilot for runner routes and the crypto round |
| `?layout=portrait` | Force 360×640 mobile layout on widescreen displays |
| `?hint=kb` / `?hint=touch` | Force keyboard or touch control hints |
| `?nosave=1` | Disable reading/writing `localStorage` |

</details>

---

## License

MIT © 2026 [misterfesk](https://github.com/misterfesk) — see [LICENSE](LICENSE).
