# Golden Turf — Comets vs Wolves

![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/auliazqva/golden-turf-soccer/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/auliazqva/golden-turf-soccer/reward.svg)

An original arcade soccer game built for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).

**Golden Turf** is a full match under the lights: the Azure Comets (you, in blue)
against the Crimson Wolves (in red) — 6-a-side with goalkeepers, on a striped
pitch in a packed stadium. Dribble, pass, press, shoot and score before the
90-minute clock runs out.

## Play

Open `game/index.html` in a desktop browser (it runs fully offline), or serve it:

```
node serve.ts   # then open http://localhost:8080
```

- **WASD / arrows** — move your player (the gold ring)
- **Shift** — sprint (watch your stamina)
- **K / Space** — pass to the best-placed teammate
- **L / mouse click** — shoot (aim with the mouse)
- **J** — tackle
- **Enter** — kick off · **R** — rematch at full time

## What's inside

- `game/` — the game itself: plain static files, no build step, no network.
  - `src/world.js` — the match: ball, goals, clock, score, celebrations
  - `src/ai.js` — teammates, pressing opponents and both goalkeepers
  - `src/render.js` — stadium, crowd, pitch, kits, scoreboard and banners
  - `src/audio.js` — synthesized whistle, kicks and crowd (Web Audio, no files)
  - `src/shots.js` — the staged scenes behind the screenshots
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game: kickoff, an attack, a goal,
  and the full-time panel.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed.
