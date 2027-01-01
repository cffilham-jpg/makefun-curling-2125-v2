# Last Stone at Kestrel Hall — 8 ends, 16 stones an end, hammer on the line

A complete overhead curling match in an original timber club hall: eight ends, eight stones per team, correct hammer changes, five-rock free guard zone, six shot types, a lookahead AI rival, and match statistics. Built for [make.fun](https://make.fun) and the [best curling game bounty](https://make.fun/bounty/best-curling-game-20261228-2125).

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/cffilham-jpg/makefun-curling-2125-v2/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/cffilham-jpg/makefun-curling-2125-v2/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Serve `game/` with any static server. No packages, build step, network assets, fonts, or audio files are needed. Run `node main.ts` with Node 22+ to create the hand-in at `MAKEFUN_OUTPUT_DIR` (default `/output`).

Move the pointer over the sheet to aim. Choose a shot with 1–6, change curl with Q/E, drag the weight meter or hold/release Space, then throw. During delivery, hold Space or the mouse to sweep. Arrows fine-tune aim and weight. P/Esc pauses, R restarts, M mutes, and S opens statistics. All menus support keyboard controls.

The four reproducible screenshot scenes use `?shot=cover|aim|sweep|score&seed=7`. They stage the same match objects and rendering used in normal play. Physics uses a fixed step, equal-mass collision impulses, slow-speed curl and sweep-dependent friction. AI trials run this same simulation and consider replies on higher difficulties.

Club Night searches one delivery, League searches an opponent reply, and Championship also searches a continuation. The seven best initial candidates receive the deeper search. This is a bounded tactical rival; it does not solve all remaining stones in an end. The sheet uses readable, compressed sporting geometry and an arcade-scale physical model rather than calibrated real-world ice measurements.

Verification covers physical draw and take-out deliveries, collision energy and momentum, sweeping, five-rock guard protection, counters and biting stones, hammer changes, a full simulated sixteen-stone end, regulation wins and losses, tied matches and extra ends, and legal AI search at all three difficulties. Chromium checks cover the normal title, all four poses, and live keyboard play. The deterministic hand-in is also checked with read-only source as UID 65534, with both an explicit output directory and the default `/output`.
