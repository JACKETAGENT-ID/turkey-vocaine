# THE LONG WAY HOME · A Turkey Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/JACKETAGENT-ID/turkey-vocaine/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/JACKETAGENT-ID/turkey-vocaine/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Thanksgiving is coming, and one turkey has decided not to be dinner. Run
the long way home across three stages — the farmyard at dawn, the autumn
forest, and the riverbank — while the farmer hunts you with his lantern,
the farmhouse oven glows hot, and the carving knife glides loose between
the picnic tables. All offline, in a desktop browser, from static files
under `game/`.

## How to play

Open `game/index.html` (or serve `game/` with any static server) and press
**Enter** to run. Keyboard + mouse.

| Key | Action |
| --- | --- |
| W / A / S / D or arrows | Run |
| Shift / Space | Dash (costs stamina) |
| Mouse click | Walk to that spot |
| P | Pause · R restart · M mute · Enter start |

Stand still inside a bush and the turkey vanishes from the farmer's sight —
until he gets close. His lantern cone is your warning: cross it and his
suspicion climbs; let it fill and he chases. The oven roasts anything that
lingers in its glow, and a nick from a carving knife costs a life. Three
lives. Reach the gap in the far fence to clear a stage.

## The three stages

1. **The Farmyard** — the farmhouse kitchen glows, the knife patrols the
   picnic tables, and the farmer walks his morning rounds.
2. **The Autumn Forest** — pines, fallen logs and thick brush to hide in;
   the farmer walks faster and two knives cross the trails.
3. **The Riverbank** — cross only on the logs, mind the knives on the
   bank, and slip past the lantern one last time to reach home.

Corn, acorns and berries are worth 10 points each; clearing a stage is
250, plus a time bonus for escaping quickly. Caught three times and dinner
is served; clear all three stages and the turkey is home free.

## Files

- `game/index.html` — the page; loads the game modules, nothing else.
- `game/src/config.js` — tuning constants, palette, and the three stage layouts.
- `game/src/rng.js` — a small seeded random generator for repeatable scenes.
- `game/src/stages.js` — stage construction, solid tests, and bush lookup.
- `game/src/turkey.js` — the turkey: running, dashing, stamina, hiding, heat.
- `game/src/farmer.js` — the farmer: patrol, suspicion, chase, search, lantern.
- `game/src/hazards.js` — the oven's heat and the carving knives' patrols.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesised gobbles, alarms and fanfares (WebAudio, no files).
- `game/src/render.js` — all canvas art: farm, forest, river, turkey, farmer, HUD, screens.
- `game/src/shots.js` — the four deterministic screenshot scenes.
- `game/src/main.js` — game loop, screens, and the rules.
- `main.ts` — the entry program; copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` (Node 22, stdlib only).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

Screenshots in `screenshots/` are real renders of this game's own code,
taken in a desktop browser (`?shot=cover` … `?shot=forest` stage each scene).
