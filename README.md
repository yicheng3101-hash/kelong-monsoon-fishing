# kelong-monsoon-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yicheng3101-hash/kelong-monsoon-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yicheng3101-hash/kelong-monsoon-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Kelong Monsoon** — one day of fishing from a kelong, a stilt platform standing
out at sea off Malaysia, while monsoon squalls roll through. Entered in
make.fun's [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)
bounty by [@yicheng-ong](https://make.fun/@yicheng-ong).

Bounty page: https://make.fun/bounty/best-fishing-game-20261213-1200
Entrant profile: https://make.fun/@yicheng-ong

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no downloads — all art is canvas, all sound is WebAudio.

- **Aim & cast** — mouse or ←/→ aims; hold Space or the mouse to charge the
  cast, release to throw. Where the bobber lands decides the fishing:
  **Shallows** (quick, small), **Reef Edge** (the money water) or
  **Deep Channel** (slow bites, heavy fish).
- **Bait** — Q/E swaps Prawn (fast bites), Squid Strip (bigger fish) and the
  reusable Glow Jig (rare fish, sings in a squall).
- **The bite** — small bobber dips are nibbles; strike with Space/click when
  the **!** shows. A fast strike is a perfect hook and starts the fight calm.
- **The fight** — hold to reel, watch the line-tension meter, and **release
  when the fish surges** or the line snaps. Tired fish surge less.
- **Weather & tide** — the day runs 06:00–19:00 with a turning sky; monsoon
  squalls bring rain, lightning, faster bites and rare fish, but wilder
  fights. The tide quietly speeds and slows the bites.
- **Sell & upgrade** — B opens Mak Cik's jetty shop: sell the basket (it has a
  capacity), buy bait, braided line, a fast reel, a rain lamp and a bigger
  basket. L shows the catch log. Goal: bring in **RM 320** of fish by 19:00.

14 species with Malay market names (Tamban, Kembung, Siakap, Jenahak, Kerapu,
Tenggiri, Pari, the golden Sagai Emas…), each with its own shape, colours,
weight range, rarity and fight strength.

## Layout

- `game/index.html` — page shell; loads the modules below, nothing else.
- `game/src/data.js` — species, baits, shop stock, cast zones.
- `game/src/audio.js` — synthesised sound effects and rain (WebAudio).
- `game/src/art.js` — every pixel: sky, sea, kelong, fish, HUD, panels.
- `game/src/game.js` — state and rules: cast, bite, tension fight, shop, day.
- `main.ts` — Node 22 entrypoint: copies `game/` + `screenshots/` to
  `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader) and writes
  `dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.
- `screenshots/` — 4 real renders of the game (cover first): a squall fight
  with a leaping Tenggiri, a reef-edge cast, the catch log, the jetty shop.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
# play: open game/index.html in Chrome, or:  npx serve game
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
