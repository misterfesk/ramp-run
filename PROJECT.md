# Ramp Run: Project Context

## Why it was made

Ramp Run is a **MoonPay-inspired** browser game made as an entry for a MoonPay contest, with a deadline of **December 15, 2026**.

It turns common mistakes in crypto on- and off-ramps into game mechanics. Each trap stands for a real risk, such as sending on the wrong network, address poisoning, a missing memo or tag, fake support, phishing links, fake 3DS pages, gas spikes, unlimited token approvals and fee spikes. If you fall for one, the results screen shows a one-line lesson, for example "Check the whole address, not just the first and last 4."

> **Disclaimer:** This is a fan demo. It is not affiliated with or endorsed by MoonPay. There are no real payments, wallets, cards or keys, and the game never asks you to type anything or collects any data.

## Design goals and concept

- **Every decision is a movement.** Instead of quiz questions, you steer the coin into the right lane, portal, door or tag. Getting it wrong has a visible consequence: a chunk is knocked off the coin.
- **Show, don't tell.** On-screen text is limited to signs inside the game world (the wallet badge, portal addresses, tag numbers), short fail captions with an icon, and a recap card at the end.
- **The coin's size is its value.** Each hit knocks a chunk off with an animation specific to that trap, so losses are easy to see.
- **Fair challenges.** Every trap gives a warning at least a second ahead (a sign, a targeting reticle, wind streaks, spinning cogs), and the difficulty rises from USDT to BTC.
- **Risk and reward without gambling.** The cracked-bridge shortcut is a skill check with a visible tell. Success doubles the delivered value. There are no random payouts, loot or betting.
- **Cryptography you can feel.** The "Signal in the Noise" round is a motion illusion: the coin is made of the same static as the background and is only visible while it moves. It walks through hash, sign and verify.
- **Playable anywhere.** It works on touch phones and on keyboard and mouse desktops, with no install and no account.

## Tech stack and architecture

- **Stack:** plain JavaScript, HTML and CSS, drawing to a single HTML5 canvas. There are no frameworks, libraries, build step or runtime network requests.
- **Scenes:** the game moves between scenes (menu, run, crypto round, result) with a short fade through dark. `main.js` starts the menu.
- **Rendering:** the play area is a 360×640 logical canvas, scaled to fit the window. The canvas backing store uses the device pixel ratio for sharp graphics on high-DPI screens, and it re-fits on resize or orientation change.
- **Input:** pointer events handle swipes, taps and drags. Keyboard events map to the same actions. Hints follow whichever input was used last (keycaps for keyboard or mouse, swipe text for touch).
- **Sound:** short effects are generated with the WebAudio API. There is no music.
- **Saving:** each coin's best star count and a "played" flag are kept in `localStorage` under one key.
- **Data:** `js/data.js` holds a trimmed snapshot of MoonPay's public `/v3/currencies` endpoint (no API key). The traps use it for real address and memo-tag formats.
- **Crypto round:** the hash-fingerprint glyphs are computed with a real, built-in SHA-256 implementation.
- **Autopilot:** `bot.js` and the runner's autopilot logic let the game play itself when `?bot=1` is set.

## Layouts

- **Portrait:** used when the window's aspect ratio is below 1.25:1, typically phones. It is a 360×640 column, controlled with swipes.
- **Widescreen:** used at 1.25:1 or wider, typically laptops and desktops. The canvas becomes VW × 640, where VW = floor(640 × aspect), up to 1536. The 360×640 play column stays in the centre with identical lanes and hitboxes, and the extra width is used rather than letterboxed:
  - **Left panel:** run card (coin, value, time and par), live star goals, and controls.
  - **Right panel:** a route minimap whose traps are revealed as you pass them.
  - **Sides:** wider ground with parallax scenery (lamps, crates, signposts).
  - **Menu:** four tall coin cards with hover effects, plus a wide crypto-round card.
  - **Crypto round:** the static fills the whole view, and the mouse or trackpad steers by hovering.

## Useful URL flags

Add these to the end of the URL, for example `index.html?unlock=all`.

| Flag | Effect |
|---|---|
| `?unlock=all` | Unlock every coin and the crypto round. |
| `?seed=123` | Use a fixed route seed, so the same run can be replayed. |
| `?bot=1` | Let the autopilot play the run or crypto round. |
| `?layout=portrait` | Force the portrait layout on a wide screen. |
| `?hint=kb` or `?hint=touch` | Force keyboard or touch control hints. |
| `?nosave=1` | Don't read or write saved progress. |

## File structure

```
ramp-run/
├── index.html          Page shell; loads the scripts
├── style.css           Page and canvas styling
├── README.md           The game: how to play, controls, features, how to run
├── PROJECT.md          This file: project context, design, tech, deployment
└── js/
    ├── data.js         Currency data snapshot (address and tag formats)
    ├── core.js         Canvas setup and layout, input, sound, pause, scene transitions, URL flags
    ├── runner.js       The runner: coins, traps, scoring, stars
    ├── crypto.js       The "Signal in the Noise" crypto round
    ├── menu.js         Coin select, results screen, share card
    ├── bot.js          Optional autopilot (?bot=1)
    └── main.js         Starts the game
```

## Run and deploy

**Run locally:** open `index.html` in a browser, or serve the folder with `python3 -m http.server 8000`.

The game is a fully static site, so any static host works.

**Cloudflare Workers (static assets):** from this folder, run
```
npx wrangler deploy --assets ./ --name ramp-run --compatibility-date 2026-12-01
```

**Cloudflare Pages:**
```
npx wrangler pages deploy . --project-name ramp-run
```

**Other hosts:** upload `index.html`, `style.css` and `js/` to GitHub Pages, Netlify, Vercel or any web server.

## Credits

- Currency address and tag formats come from MoonPay's public `/v3/currencies` API.
- All graphics are drawn in code on the canvas, and all sound effects are generated with WebAudio. No external art, fonts or audio files are used.
- MoonPay is a trademark of its owner. It is referenced only to describe the inspiration for this fan demo.
