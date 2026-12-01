# Black Tide — Pirate Captain

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/lala1224488686/pirate-game-20261130/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/lala1224488686/pirate-game-20261130/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

A complete pirate game in a single HTML5 canvas page: sail a brig across a
charted sea, mind the wind, trade cargo and crew against speed and guns,
sink five waves of enemy sloops, brigs and galleons, and haul in the
treasure they guard. No build step, no network requests, no libraries —
plain static files that run offline in any desktop browser.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html`.

## How to play

- **W / S** — unfurl or furl the sails (speed)
- **A / D** — helm, turn the ship
- **Mouse** — aim the cannons; the dotted arc on the water shows where the
  next volley will fly
- **Click or Space** — fire a broadside (3 balls, 4 from wave 4)
- **C** — sell all cargo (60 gold per crate, ship sails light again)
- **E** — drink a barrel of rum (+15 hull, costs one barrel)
- **P** — pause, **R** — restart, **M** — mute

The wind turns slowly and trims your speed: a tailwind is worth +45%, a
headwind costs you. Salvage crates pay 50 gold when picked up but weigh
the ship down — each crate costs 4% of top speed until you sell the lot
with C for 60 gold a crate. Hits below half hull can cost you a sailor,
and a short crew turns slower and loads the guns slower; rum barrels
bring a sailor back. Enemy ships close in, hold a firing lane and shoot
back — hurt ones break off and re-approach from a new angle, brigs cut
across your bow to rake you, galleons rake with wide 5-ball broadsides,
sloops will ram your hull if you let them close in, and their aim leads
you, so keep turning. Islands will ground you and cost hull. A heavy hit
shakes the camera. Sail over floating chests (+150 gold) and rum barrels
(+40 gold, +8 hull on pickup — drinking one with E heals +15 instead).
Clearing a wave pays a +100 × wave bonus. Clear all five waves
or reach 2,500 points to become a Pirate Legend; lose your hull and the
tide takes you. Cannon, coin and sea sounds are synthesized live — no
audio files.

The crew & cargo panel (top right) tracks crew, cargo, rum, sails, speed,
guns and ships sunk; the wind compass (left) shows where the wind blows
from; the minimap (bottom right) charts islands, treasure and foemen.

## Demo scenes

For screenshots and testing, the page takes URL parameters:

- `?scene=title|battle|treasure|victory&seed=7` — jump to a fixed scene
- `&freeze=1` — settle the scene and hold it still (deterministic shots)

Example: `game/index.html?scene=battle&seed=7&freeze=1`

## Layout

- `game/index.html` — page shell, canvas, hint bar
- `game/src/config.js` — tuning: ships, waves, wind, palette
- `game/src/random.js` — seeded RNG and demo URL parameters
- `game/src/input.js` — keyboard + mouse state
- `game/src/audio.js` — synthesized WebAudio effects, no audio files
- `game/src/world.js` — wind, islands, treasure, particles
- `game/src/ships.js` — player helm and enemy AI
- `game/src/shots.js` — cannonballs and the aim arc
- `game/src/render.js` — all canvas drawing: sea, ships, HUD
- `game/src/main.js` — game loop, waves, collisions, demo scenes
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` (run with
  `MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `screenshots/` — four real renders of the game (title, battle, treasure,
  victory), the first by name is the cover

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=golden-tapir-16-5561&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
