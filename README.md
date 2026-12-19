# SLINGLINE

[![make.fun bounty](https://make.fun/api/badges/best-flight-game-20261219-1200/bounty.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![make.fun entry](https://make.fun/api/badges/best-flight-game-20261219-1200/entry.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![make.fun](https://make.fun/api/badges/best-flight-game-20261219-1200/makefun.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Fly bush freight through the North Atlantic in 1974. Pay out a live winch cable to work above ships, skerries,
and rigs. Read the gusts, keep the pendulum under control, and get the aircraft home to a crosswind strip.
Maren Lind at Kestrel Base clears six sorties across the Basalt Reach.

Run `node serve.ts` with Node 22 and open `http://localhost:8080`.

| Control | Action |
| --- | --- |
| Mouse or arrow keys | Pitch and bank. Select the yoke scheme on the title screen. |
| W / S | Increase or decrease throttle. |
| A / D | Rudder and heading trim. |
| Scroll or R / F | Hoist or pay out the winch cable. |
| Space | Latch in the capture cone. Hold for 0.35 seconds to release a load. A valid drop releases instantly. |
| J twice | Jettison the load and enter recovery. |
| V | Switch between chase and cockpit. |
| 1 / 2 or click | Choose a dispatch option at a stage gate. |
| Shift | Brake on rollout. |
| G | Go around during recovery. |
| I / M | Invert pitch or mute audio. |
| Enter | Open the hangar, dispatch, or close the debrief. |

## Structure

- `game/index.html` loads the Canvas game and its relative ES modules.
- `game/src/` contains the campaign data, fixed-step simulation, renderers, input, procedural audio, and QA fixtures.
- `shots.json` maps the four screenshot names to deterministic QA scenes.
- `main.ts` packages the game and separately captured screenshots with the vendored make.fun dossier builder.

Use `?scene=cover`, `?scene=cockpit`, `?scene=hangar`, `?scene=debrief`, or `?scene=flight`
to open a frozen QA frame.

The gust strip shows the next twelve seconds. Time the sling pass for the trough, then reel the cable in
before the runway. Press G on a work leg to ask Maren for another pass.
