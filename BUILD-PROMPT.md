# Build prompt: Ramp Run

Copy everything below the line into a coding AI to build the game from scratch.

---

Build **Ramp Run**, a complete browser arcade game, from scratch. Deliver a folder that runs by opening `index.html`, with no build step. Follow this specification closely; where it gives numbers, colours or text, use them exactly.

## 1. Concept and theme

Ramp Run is a top-down, three-lane endless-style runner about getting a crypto payment "from card to wallet" safely. The player steers a coin up a scrolling track and past animated traps based on real payment and crypto scams: wrong-network sends, address poisoning, missing memos/tags, fake support, phishing "claim" links, fake 3DS pages, gas spikes, unlimited token approvals and fee storms. **Every decision is a movement**: the player steers, jumps or ducks the coin into the right lane, portal, door or tag.

There are four coin routes of rising difficulty (USDT, XRP, ETH, BTC) and a bonus motion-illusion round, **Signal in the Noise**, that teaches hash → sign → verify.

**Design principles**
- Show, don't tell. On-screen text is limited to signs inside the world (wallet badge, addresses, tag numbers), 1–3 word captions with an icon, and a recap card at the end.
- The coin's size is its value. Each hit knocks a wedge-shaped chunk off the coin, and the coin visibly shrinks.
- Every trap is telegraphed ahead of time (signs, reticles, wind streaks, cog spin).
- Risk and reward without gambling: an optional shortcut doubles the delivered value if a skill check is passed. No random payouts, loot or betting.

**Disclaimer (required).** This is a MoonPay-inspired fan demo, not affiliated with or endorsed by MoonPay. There are no real payments, wallets, cards or keys. The game never asks the player to type anything and collects no data. Show "fan demo · not affiliated with MoonPay · no real money" (or a shortened form) at the bottom of the menu, the run HUD and the results screen, and on the share card. Do not use MoonPay's logo.

## 2. Technical constraints

- Plain JavaScript (ES5-style IIFEs are fine), HTML and CSS, drawing on one `<canvas id="game">`. No frameworks, libraries, bundlers, images, fonts or audio files. Everything is drawn or synthesised in code.
- Must work when `index.html` is opened directly from disk (`file://`) and from any static server. Do not use ES modules, `fetch` of local files, or `crypto.subtle` (it is unavailable or async on `file://`). Include a small synchronous SHA-256 implementation instead.
- Scripts load in this order: `js/data.js`, `js/core.js`, `js/runner.js`, `js/crypto.js`, `js/menu.js`, `js/bot.js`, `js/main.js`. They share one global `window.G`.
- Page: `<title>Ramp Run · fan demo</title>`, viewport meta with `maximum-scale=1,user-scalable=no`, body background `#17151f`, flex-centred canvas, `touch-action:none`, no text selection, canvas `box-shadow: 0 0 0 4px #231f20`.
- Game loop: `requestAnimationFrame`, with dt clamped to 0.05 s. Scene changes use a 0.25 s "dip through dark": the old frame fades to ink, then the new scene fades in. No wipe.
- Persistence: `localStorage` key `rampRunV2` stores `{ stars: { usdt, xrp, eth, btc, crypto }, played, runs }`. Nothing else is stored. Wrap access in try/catch.

## 3. Canvas, layouts and rendering

- Logical height is always **640**. Lane centres are at x = 110, 180 and 250. The track runs from x = 62 to 298, with 6 px ink rails. The coin sits at y = 500 (CY). Entities scroll downward toward the coin: screen y = CY − (entity position − distance travelled).
- **Portrait layout** (window aspect < 1.25): the view is exactly **360×640**. CSS height = min(window height, window width × 16/9).
- **Widescreen layout** (aspect ≥ 1.25): the view is VW × 640, where VW = min(1536, floor(640 × aspect)). The same 360-wide play column is centred (offset OX = (VW − 360)/2), and HUD panels and scenery fill the sides. CSS height = window height.
- Backing store = CSS size × devicePixelRatio, capped at 2400 px tall and 3840 px wide, for crisp hi-dpi output. Re-fit on resize, orientation change and devicePixelRatio changes.
- Menu and crypto round are "full width" scenes that use the whole view. The run and result scenes use column coordinates.

## 4. Visual style

Flat, poster-like style with heavy ink outlines (2–3 px) and hard offset drop shadows (a dark rectangle 3–6 px down-right) on boxes. All text uses a monospace stack: `ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono","DejaVu Sans Mono",monospace`, weight 900 by default.

**Palette**
| Name | Hex |
|---|---|
| paper | #f4ecd8 |
| paper2 | #e6d9b6 |
| ink | #231f20 |
| orange | #ff6b35 |
| teal | #1f9d8f |
| teal2 | #157568 |
| mustard | #f2b134 |
| sky | #bfe3dc |
| card | #fffaf0 |
| red | #e5484d |
| blue | #3b82f6 |
| grey | #8a8577 |
| night | #17151f |
| green | #3fbf6f |

**Coins.** Each coin is a disc with an ink outline, its colour, 10 short radial edge ticks, an inner light ring and a letter:
- USDT: T, #26a17b
- XRP: X, #34343f
- ETH: E, #6b7fd7
- BTC: B, #f7931a

These are simple letters, not brand logos.

**Run world.** Teal ground (#1f9d8f) beside the track, a paper-coloured track with faint horizontal bands every 60 px and faint staggered paving seams, dashed lane dividers at x = 145 and 215, and mustard bolts on the rails every 100 px. Bushes, lamp posts, crates and signposts scroll on the sides at 0.82× track speed for parallax. In widescreen, the sides become a 40 px checker of teal/darker teal, plus extra scenery columns further out, each scrolling slower and kept clear of the side panels. At the end of the track is a grey vault door labelled "WALLET", with a cog that spins faster when the coin arrives.

**Juice**
- Screen shake.
- A 70 ms hit-stop (freeze) on hits.
- A red flash.
- Wedge-shaped coin-chunk particles.
- Squash and stretch on lane change, landing and ducking.
- A caption banner near y = 150, tilted −0.05 rad. It pops in, lasts about 1.6 s, then shrinks and lifts away.
- A particle burst and a teal "✓" caption when a trap is beaten.

## 5. Audio

Four short WebAudio oscillator blips, with no music. The AudioContext is created or resumed on the first input.
| Sound | Wave | Frequency | Duration | Gain | Used for |
|---|---|---|---|---|---|
| swish | triangle | 520 → 300 Hz | 0.08 s | 0.07 | lane change, jump, flick |
| catch | square | 660 → 1320 Hz | 0.16 s | 0.06 | trap beaten, star earned, vault |
| hit | sawtooth | 160 → 50 Hz | 0.22 s | 0.12 | hits |
| stamp | square | 220 → 110 Hz | 0.12 s | 0.09 | start, tag pickup, pause, share |

Each sound's gain ramps exponentially to silence. **M** toggles mute. The menu footer shows "♪ on" or "♪ off", and tapping it toggles mute.

## 6. Input and controls

Pointer events are mapped into logical coordinates. A swipe is a drag of more than 26 px while held, in the dominant direction. A tap is a release within 400 ms that moved less than 14 px.

**Runner**
| Action | Keyboard | Touch / pointer |
|---|---|---|
| Move left / right one lane | ← → or A D | Swipe left / right, or tap the left third (x < 145) or right third (x > 215) of the track |
| Jump | ↑, W or Space | Swipe up |
| Duck / brace | ↓ or S | Swipe down |
| Back to menu | Q | |
| Pause | P or Esc | |

**Global**
- M toggles sound.
- Pause happens automatically on window blur or when the tab is hidden.
- Ignore keys pressed with Ctrl, Meta or Alt. Ignore key auto-repeat.

**Jump and duck physics**
- Jump: initial vertical velocity 470, gravity 1500.
- Duck: lasts 0.55 s and squashes the coin. If pressed in the air, it slams the coin down.

**Menus**
- Arrow keys, or A/D/W/S, move the selection. Enter or Space starts the selected card. Tapping a card starts it.
- In the widescreen menu, Down moves to the crypto card and Up returns to the last coin.

**Results**
- Enter, or tapping RETRY, restarts.
- Space, P, Q or tapping COINS goes to the menu.
- Tapping SHARE downloads the share card.

**Pause overlay**
- A dark translucent backdrop with a "PAUSED" card and three buttons: RESUME (P), MENU (Q) and SOUND ON/OFF (M). Buttons highlight on mouse hover. The caption reads "your run is frozen".
- While paused, P, Enter or Space resumes and Q goes to the menu.

**Crypto round**
- Touch: drag to steer. The target is 70 px above the finger, and a small ring shows the finger position.
- Mouse or trackpad: just move the pointer (no button).
- Arrow keys or WASD: steer. Pressing a key clears the pointer target.
- Flick a fake: tap the fake itself on touch, click (flicks the nearest fake to the coin) or Space on desktop.
- Q goes back to the menu.

**Hints** follow the last input device: keycaps for keyboard or mouse, swipe text for touch. Before any input, use the coarse-pointer media query.

## 7. Screens

### 7.1 Menu (coin select)
- Teal background with a scrolling diagonal checker. Title card: **"RAMP RUN"** with the subtitle "card → coin → wallet. dodge the scams." A small coin rolls across under the title.
- Five cards: USDT, XRP, ETH, BTC and the crypto round.
  - Each coin card shows the coin, name, route title, "~30s · easy · 3 traps"-style meta, difficulty squares (1–4 filled orange), and best stars (0–3).
  - Meta labels: USDT "~30s · easy", XRP "~25s · fast", ETH "~30s · tricky", BTC "~70s · heavy", crypto "~20s · drag".
  - The crypto card is dark (night) with a patch of static, titled "SIGNAL IN THE NOISE", with "hash · sign · verify".
- **Portrait:** stacked cards at x = 24, width 312, height 78, starting at y = 140 with an 88 px step. The selected card shifts left 4 px and gets wider by 8 px.
- **Widescreen:** four tall coin cards side by side (gap 16, width up to 250, height 292, y = 142), and a wide crypto card below (height 92).
  - The selected card gets a mustard outline, lifts 8 px and shows "PLAY ▸".
  - Coin cards list their trap types, two per line: network lanes, poisoned address, memo lock, fake support, claw link, fake 3DS door, gas waves, approval chest, fee storm, shortcut bridge.
  - The crypto card has an animated static patch and the line "hash · sign · verify — the coin only shows while it moves".
  - Footer keycaps: ← → choose, ↵ play, M sound (or "tap a card to play" for touch).
  - Mouse hover selects a card. The cursor is pointer on unlocked cards and not-allowed on locked ones.
- **Unlock rules:**
  - USDT is always open.
  - XRP needs 1★ on USDT.
  - ETH needs 1★ on XRP.
  - BTC needs 6★ in total across the four coins.
  - The crypto round needs any completed coin run (`played`).
  - Locked cards are dimmed with a mustard lock label: "1★ on USDT", "1★ on XRP", "6★ total", "finish any coin". Trying to start a locked card shakes the screen and plays the hit sound.

### 7.2 Run
- Starts with a 1.2 s countdown card showing 3, 2, 1, GO (mustard box).
- **Portrait HUD** (top bar x 8–352, y 8–52): coin icon, name and route title, a value bar with "VALUE n" (plus " x2" when doubled), a progress bar with tick marks for each trap (grey upcoming, teal beaten, red failed), and "t.ts / par s" (red when over par).
- **Widescreen HUD:**
  - Left panel: run card (coin, name, title, VALUE bar, TIME and par), STAR GOALS (NO HITS, UNDER PAR, ALL TRAPS caught/total, each with a star that greys out when lost), and CONTROLS (keycaps, or swipe text on touch).
  - Right panel: a vertical ROUTE minimap from CARD at the bottom to WALLET at the top, showing the coin's progress, filler ticks, the shortcut, and trap squares marked "?" (upcoming), "✓" (beaten) or "✗" (failed) with labels.
  - Panel width = clamp(150, OX − 70, 290).
  - Disclaimer at bottom left in two lines.
- **First-run hints (portrait only):** a controls card is shown during the countdown, and until the first move or 7 s. Later runs show a one-line hint during the countdown only.
- Reaching the vault (distance ≥ length − 160) plays the catch sound and a mustard flash. After 1.3 s the run finishes as a success. Losing all value slows the track to a stop and shrinks the coin, then finishes as a loss after 1.6 s.

### 7.3 Results
- Card with a header band: **DELIVERED** or **RUN LOST** for runs, **VERIFIED** or **COMPROMISED** for the crypto round (teal on success, red on failure).
- The coin is drawn at its remaining size.
- Three stars appear one by one (0.35 s apart, starting at 0.5 s), with a burst and sound for each earned star.
  - Run stars: NO HITS, UNDER PAR, ALL TRAPS.
  - Crypto stars: NO HITS, UNDER 70s, NO FORGERY.
- Run stats: DELIVERED (shown as "value x2 = total" if doubled), TRAPS CAUGHT n/m, TIME "t.s / par s".
- Up to 3 lesson cards for the traps that hit the player (see the lessons table). If there were none: "Clean run. Every trap read and dodged."
- Crypto recap: "Hash = fingerprint.", "Private key signs.", "Public key verifies.", "Never share the private key." (last line red), then "forgeries flicked n · t.s".
- Buttons: RETRY, COINS, SHARE.

### 7.4 Share card
SHARE renders a 1200×675 PNG on an offscreen canvas and downloads it as `ramp-run.png`. It shows the title, the route name, stars, the coin, "delivered N · caught n/m traps" (or "run lost"), "fell for: …" or "fell for nothing.", and the disclaimer. For the crypto round it shows "hash · sign · verify ✓/✗" and "never share the private key."

## 8. Runner mechanics

### 8.1 Coins
| Coin | Title | Speed (px/s) | Lane-follow rate | Difficulty | Fillers per gap | Gap | Segments (the first stays first; the rest are shuffled by seed) |
|---|---|---|---|---|---|---|---|
| USDT | STARTER | 250 | 14 | 1 | 1 | 180 | rods, lanes_usdt, piston, portal_evm, crack, shortcut, claw |
| XRP | MEMO DASH | 320 | 16 | 2 | 1 | 200 | piston, memo, drone, claw, memo, shortcut, rods |
| ETH | GAS VALLEY | 270 | 12 | 3 | 1 | 180 | gas, chest, lanes_eth, rods, tds, gas, chest, piston |
| BTC | LONG HAUL | 265 | 5.5 (heavy) | 4 | 2 | 220 | storm, portal_btc, crack, drone, tds, claw, gas, storm, shortcut, rods, piston |

- **Seed:** each run picks a seed (`?seed=` or random). The RNG is seeded with seed + coinId.charCodeAt(0) × 7919, using a mulberry32 generator.
- **Layout of the track:** segments start at position 520. Between segments, insert 1 filler (2 for BTC) chosen at random from rods, piston and crack. Each segment adds its own length plus the gap. The track length is the final position + 200.
- **Par time** = round(track length / speed + 5).
- The coin's x eases toward its lane centre at the lane-follow rate. Its drawn radius = 9 + 15 × value/100.

### 8.2 Value, hits and scoring
- Start value: 100.
- A trap hit costs 30, except the fee storm (25 if pushed into a rail, 15 if pushed into another lane), the bridge fall (20), and filler hits (12).
- A hit adds the hit name to the hits list, shakes, freezes for 70 ms, flashes red, plays the hit sound, throws wedge particles and shows a red caption with the hit name.
- Value 0 means the run is lost.
- **Delivered** = round(remaining value × multiplier). The multiplier is 2 if the shortcut was completed, otherwise 1. A lost run delivers 0.
- **Stars** (successful runs only):
  - No hits: the hits list is empty.
  - Under par: time ≤ par.
  - All traps: the number of traps beaten equals the number of traps on the route.
- Save the best star count per coin.

### 8.3 Traps and obstacles
Each trap is beaten ("caught") when passed correctly. That plays the catch sound, a burst and a teal caption.

| Segment | Length | Look | Rule | Fail / success captions |
|---|---|---|---|---|
| **rods** (filler) | 260 | Overhead mustard bars with black hazard stripes across 2 lanes, leaving 1 lane free | Hitting a blocked lane without ducking costs 12 | OUCH (↓ icon) |
| **piston** (filler) | 240 | A side piston from the left or right rail that extends on a 1.3 s cycle (period per lane side chosen at random) | If it is extended (> 0.5) when you cross in its lane: 12 damage, pushed to the middle lane | OUCH |
| **crack** (filler) | 240 | Dark jagged floor cracks in 2 lanes | Crossing a cracked lane without being airborne (z > 8) costs 12 | OUCH (↑ icon) |
| **claw** | 300 | A claw on a rope with a red "CLAIM!" tag. It cycles lanes every 1.5 s and drops | If you are in its lane while it is down (> 0.6): 30 damage | HOOKED / DODGED |
| **lanes_usdt** | 520 | A "WALLET" sign with a shortened address and a network chip, then three arch gates with spinning cogs labelled TRC-20, ERC-20 or BEP-20 in shuffled order. The wallet address is a Tron "T…" address for TRC, otherwise "0x…" | Take the gate matching the wallet's network | WRONG NETWORK (the wrong gate's floor drops open) / RIGHT NETWORK |
| **lanes_eth** | 500 | Same, with gates ETHEREUM, BASE, ARBITRUM and a "0x" address (the same format on every chain, so the chip matters) | Same | Same |
| **portal_evm** / **portal_btc** | 540 | A "SEND TO ● Rafi" sign showing the contact's address with its middle highlighted, then two oval portals (real teal, fake purple and wobbling/shimmering). Each portal shows its address, split into head, middle and tail. The third lane is a brick wall | The fake keeps the same head (first 6, or 8 for bc1) and last 4 characters, with a different middle. Take the real portal. The wall costs 12 and moves you to the real lane. The fake costs 30 | POISONED (☠) / REAL ADDRESS |
| **memo** (XRP) | 600 | Three mustard tag tokens over the lanes: the correct 8-digit tag, the same tag with a leading "0", and the tag with its last two digits swapped. Then a steel exchange door labelled "EXCHANGE · TAG nnnnnnnn" | Passing a tag picks it up (shown next to the coin). At the door, the correct tag opens it. Otherwise the door slams, the coin bounces back 140 px and loses 30. Tags are validated with XRP's tag regex `^((?!0)[0-9]{1,19})$` | NO MEMO (#) / TAG OK |
| **drone** | 820 | A quadcopter with a "SUPPORT → seed?" bubble follows your lane (idle 1.0 s), locks a red reticle on it (0.85 s), then dives | If you are still in the locked lane when it dives: 30 damage. It repeats until the segment ends. If it never hit, it counts as beaten | PHISHED (?) / IGNORED |
| **tds** | 380 | Two doors plus a brick wall, in shuffled lanes. The real door is labelled "BANK" with "$20.00", "DEMO SHOP" and a padlock. The fake door is labelled "VERIFY" with "CARD BLOCKED!" and "verif-y.co", and flickers | Real door: beaten. Fake door: 30. Wall: 12, moved to the real lane | FAKE 3DS / REAL 3DS |
| **gas** | 360 | Rows of 4 spikes per lane that rise and fall as a sine wave, out of phase by 2.1 rad per lane: h = sin(t·2.4 + phase + lane·2.1). Colour goes mustard → orange → red as they rise. "GAS" label | h > 0.55: 30. h > 0.1 and not airborne: 30. Otherwise beaten | GAS BURN (▲) / LOW GAS |
| **chest** | 320 | A glittering wooden chest with "∞" and an "APPROVE ∞" label in one lane, plus rods in another lane | Crossing the chest's lane on the ground: 30. Jumping over it or using another lane is safe | APPROVAL DRAIN (∞) / NOT TODAY |
| **storm** (BTC) | 800 | Wind streaks across the screen, and a "FEES →" / "← FEES" sign showing the gust direction. Gusts come every 2.0 s and alternate direction | At each gust (phase 0.75), unless ducking: the coin is pushed one lane in the gust direction. If pushed past a rail, 25 damage; otherwise 15 | BLOWN OFF (~) / BRACED |
| **shortcut** | 760 | A plank bridge in the left lane over a dark gap, with a "« x2" sign. One plank is cracked and wobbles | Enter the bridge in lane 0 to get on it. Speed ×1.35 while on it. Leaving lane 0 drops you off. At the cracked plank, jump or fall (20 damage, back to lane 1). Reaching the end while still on it sets the multiplier to 2 and shows "x2 VALUE" | FELL |

**Lessons** shown on the results screen:
| Hit | Lesson |
|---|---|
| WRONG NETWORK | Match the network to the wallet, not just the coin. |
| POISONED | Check the whole address, not just the first and last 4. |
| NO MEMO | Exchanges need your memo/tag to credit you. |
| PHISHED | Real support never asks for your seed or key. |
| HOOKED | "Claim now" links are bait. |
| FAKE 3DS | Real 3DS shows the exact amount and merchant. |
| GAS BURN | Fees rise and fall. Timing matters. |
| APPROVAL DRAIN | Unlimited approval can spend your whole token balance. |
| BLOWN OFF | Fee spikes pass. Brace, don't panic-send. |

OUCH and FELL have no lesson.

**Trap count** per route counts only these entity types: lanes, portals, door, drone, claw, tds, gas, chest, storm.

### 8.4 Addresses
Generate addresses that match real formats, and check them against the regexes in `js/data.js`:
- Tron: `T` + 33 base58 characters.
- EVM: `0x` + 40 hex characters.
- Bitcoin: `bc1q` + 38 bech32 characters.
- XRP: `r` + 30 base58 characters.

`js/data.js` defines `window.SNAP`, a trimmed snapshot of MoonPay's public `/v3/currencies` endpoint (no key), with `code`, `name`, `network`, `minBuy`, `regex` (address regex), `supportsTag` and `tagRegex` for btc, eth, eth_arbitrum, eth_base, usdt, usdt_bsc, usdt_trx and xrp. Example regexes:
- btc: `^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$|^(bc1)[0-9A-Za-z]{39,59}$`
- EVM: `^(0x)[0-9A-Fa-f]{40}$`
- usdt_trx: `^T[1-9A-HJ-NP-Za-km-z]{33}$`
- xrp: `^r[1-9A-HJ-NP-Za-km-z]{25,34}$`
- xrp tagRegex: `^((?!0)[0-9]{1,19})$`

Short display: head = first 6 characters (4 for Tron-style), then the next 5 as the middle, then "…" and the last 4.

## 9. Crypto round: Signal in the Noise

**Motion illusion.** The whole view is static made of 3×3 px cells (a 120 × 214 cell buffer in portrait, wider in widescreen), recoloured at random with 40% probability each frame, from a dark palette with orange, mustard, teal, paper, blue and pink accents.
- The coin is a disc of radius 11 cells with its own high-contrast texture (bright paper, deep ink, teal) and a bright rim.
- Each cell of the coin is drawn with probability equal to its coherence, which follows its speed (coherence ≈ speed/110, smoothed).
- At rest the coin is plain background noise and invisible, so the player must keep moving.
- The coin eases toward its target with a max speed of 380 and is clamped to x ∈ [20, VW − 20], y ∈ [70, 600].

**Setup.** The coin's bytes are the UTF-8 string "ramp-run coin | 20.00 USD | to: Rafi". The decoy is the same string with the last byte's lowest bit flipped. Compute SHA-256 of both with the built-in implementation.

**UI.** Three step tabs at the top: "1 HASH", "2 SIGN", "3 VERIFY" (mustard = current, teal = done), and a thin value bar under them. Start value 100. Between steps, a mustard wipe sweeps across and the coin resets to the bottom centre.

**Step 1: HASH**
- A press labelled "HASH" sits at the top centre, with a dashed target box. A pulsing mustard chevron points to it.
- Entering the press (within 40 px horizontally and 36 px vertically of (centre, 180)) stamps the coin: "HASHED" caption, stamp sound, shake.
- A card then shows two mirrored 5×3-bit glyphs side by side, "YOURS" and "1 BIT OFF", plus the first 8 hex characters of each hash with "≠" between them. Each glyph's colour comes from the first hash byte, and its bits are mirrored left-right.
- A decoy coin appears and wanders. Touching it costs 25 with a "SWAPPED" caption (1 s cooldown).
- The step ends 4.2 s after stamping.

**Step 2: SIGN**
- A horizontal wall at y = 300 with a narrow slit (half-width 30) labelled "⚿ PRIV". The slit slides: x = centre + sin(t·1.1) × 105 (× 250 in widescreen).
- Hitting the wall outside the slit pushes the coin back down.
- After 1.5 s, a hand labelled "support: key pls?" enters from the right and slowly chases the coin. Touching it costs 30 with a "PHISHED" caption (2.5 s cooldown, during which it drifts away).
- Passing above the wall gives the coin a mustard ring mark: "SIGNED" caption. The step ends 1 s later.

**Step 3: VERIFY**
- A wide-open gate labelled "PUBLIC KEY" near the top. Gate width = 280 in portrait, min(VW − 120, 560) in widescreen.
- Forged coins spawn every 1.3 s from alternating sides, at most 3 alive. They are red-tinted static with a broken X, visible only while moving, and drift upward toward the gate.
- Flick: a touch tap within 48 px of a fake, or a click/Space on the nearest fake within 260 px of the coin. A flicked fake flies off with a burst and rings.
- A forgery reaching the gate (y < 150) counts as leaked: "INVALID SIG" caption, and the gate flashes red.
- Touching a forgery costs 20: "FORGED".
- The player's coin reaching y < 150 after 1 s (and, in widescreen, within the gate width) wins: "VERIFIED", green flash and burst.

**End.** After 1.4 s, go to the results. Stars on success: no hits; time ≤ 70 s; no leaked forgeries. Value 0 means "COMPROMISED".

Hints: at the start, "drag to steer · still = invisible" or "move the mouse, or use arrows · still = invisible". In VERIFY, "tap a red fake to flick it" or "click or SPACE flicks the nearest fake".

## 10. Optional autopilot (`?bot=1`)

- **Runner:** scores each lane by upcoming dangers within 520 px (weighted by closeness), prefers the shortcut, avoids the drone's locked lane, moves at most every 0.16 s, jumps cracks and the cracked plank, ducks rods, and ducks before storm gusts. Player input is ignored while the autopilot runs.
- **Crypto round:** steers through the press and around the decoy, through the slit while avoiding the hand, up to the gate, and flicks forgeries.

## 11. URL flags

| Flag | Effect |
|---|---|
| `?unlock=all` | All cards unlocked |
| `?seed=N` | Fixed run seed |
| `?bot=1` | Autopilot |
| `?layout=portrait` | Force the portrait layout |
| `?hint=kb` / `?hint=touch` | Force the hint style |
| `?nosave=1` | Do not read or write localStorage |
| `?scale=N` | Fixed device-pixel scale |
| `?manual=1` | No automatic stepping (for external frame stepping) |
| `?ext=1` | The autopilot queues its actions instead of applying them, so external input can drive them |

Also expose `window.__advance(ms)`, which steps the simulation in 1/60 s increments and renders, for deterministic testing.

## 12. File structure

```
ramp-run/
├── index.html      canvas + script tags
├── style.css       page styling
└── js/
    ├── data.js     window.SNAP currency snapshot
    ├── core.js     flags, palette, canvas/layout, RNG, storage, audio, particles/captions, drawing helpers, input, pause, scenes, loop
    ├── runner.js   coins, lessons, addresses, segment builders, run scene, collisions, autopilot, world drawing, HUD
    ├── crypto.js   noise field, SHA-256, glyphs, crypto round
    ├── menu.js     menu (portrait + widescreen), unlocks, results, share card
    ├── bot.js      crypto-round autopilot
    └── main.js     G.setScene(G.Menu); G.start();
```

## 13. Acceptance criteria

1. `index.html` opens from `file://` and from a static server with no console errors, in portrait and widescreen windows.
2. The menu shows 5 cards. On a fresh save, only USDT is unlocked, and the lock labels match the unlock rules. Progress persists across reloads.
3. The layout switches at aspect 1.25, with the play column unchanged and side panels in widescreen.
4. Keyboard, swipe and tap controls all work in the runner. Pause works with P/Esc, the pause buttons, and automatically on blur. M mutes.
5. Each trap behaves as specified, with its damage, captions and lessons. The coin shrinks as value drops, and value 0 ends the run.
6. The shortcut doubles the delivered value only if completed. Stars are awarded for no hits, under par and all traps, and unlock the next coins correctly.
7. Routes are reproducible with the same `?seed`, and vary between seeds.
8. The crypto round: the coin is invisible when still, HASH shows two different glyphs for a one-bit difference, SIGN requires the moving slit and avoids the hand, and VERIFY requires flicking or avoiding forgeries. Stars and the recap appear at the end.
9. The results screen shows the correct header, stars, stats and lessons. RETRY, COINS and SHARE work, and SHARE downloads a 1200×675 PNG.
10. `?bot=1&unlock=all` plays runs and the crypto round without input.
11. The disclaimer is visible on the menu, HUD, results and share card. No real payment, wallet or key entry exists anywhere.
