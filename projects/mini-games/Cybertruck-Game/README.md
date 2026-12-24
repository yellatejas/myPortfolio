# Cybertruck: Beyond the Road

Open [index.html](index.html) in your browser. The default Lite renderer uses Canvas 2D. Three.js, fonts, models and sounds are bundled locally. No build step or server is needed. Drag the truck on the title screen or use the left and right arrow keys to inspect it.

![The stainless steel truck on the showroom turntable](preview.jpg)

## How to play

- **Adventure Mode** takes you from City Highway through Arizona Desert, Forest Adventure and Snowy Banff to Cyber City. Finish each challenge and reach the gate to unlock the next route. Missing a challenge adds 400 metres of road. Minor hits cost health. A wreck or rollover returns you to your last checkpoint after two seconds with full health, your remaining battery and a two-second shield. An empty battery requires a stage retry.
- **Infinite Rush** increases the difficulty every mile. Level 10 starts at mile nine and continues until a collision, rollover or depleted battery ends the run.
- **Tutorial** has ten interactive exercises. Each one waits for your first driving input. You can skip, restart or leave exercises in the pause menu.

| Control | Action |
| --- | --- |
| W or Up | Accelerate |
| S or Down | Brake, then reverse |
| A and D or Left and Right | Steer |
| S + A or S + D | Hold a drift, then release to score |
| Q | Spin once while driving forward at 10 mph or faster |
| Shift | Use nitro |
| Space | Handbrake |
| C | Cycle chase, high chase and hood views |
| P or Escape | Pause or resume |
| M | Toggle sound |

On touchscreens, hold W and S as pedals. Use the 360° button to spin, the lightning bolt for nitro and H for the handbrake. Multi-touch supports drifting and boosting while steering.

A spin protects you from moving vehicles for one revolution. Trees, barriers and rocks can still wreck the truck. Spin again after the three-second cooldown. Chain tricks within four seconds for up to a 10× multiplier.

Follow the trail signs to leave the highway. The map shows the next 250 metres. Watch for white vehicles, red obstacles, yellow jumps, blue nitro, green battery pickups and green charging bays. Straighten out before landing a jump.

Records, unlocked stages and settings are saved in this browser when local storage is available. Opening the game from a different site or browser uses a separate save.

## Graphics and power

**Lite** is the default for new and existing players. It draws the route in perspective on a 2D canvas and uses pre-rendered views of the vehicle models. It targets 60 FPS at up to 518,400 pixels, then reduces the resolution before falling back to 30 FPS if necessary. The dashboard stays at the browser's native resolution.

Pause and open **Settings & Controls** to check the drawing resolution, average frame rate and **Longest frame gap** for the last complete two-second sample. At a steady 60 FPS, frames are about 17 ms apart. A larger gap can reveal a brief stutter even when the average looks good.

Use **Renderer** to switch between Lite and Full 3D without losing your current drive. Both modes share the same physics, controls, routes and records.

**Full 3D** loads the local Three.js files on demand and requires WebGL. Its quality options have these limits.

| Mode | Frame rate limit | Maximum 3D pixels per frame |
| --- | ---: | ---: |
| Battery saver | 20 FPS | 230,400 |
| Eco | 30 FPS | 518,400 |
| Smooth | 60 FPS | 921,600 |

If the frame rate falls behind for a sustained period, the game switches to a lighter setting for the session. The title screen uses a still render until you rotate the truck or start a drive. Rotation draws on demand. Pausing, switching away or waiting to start a drive stops continuous rendering.

## Implementation

The vehicle is built from original Three.js geometry. The axle positions and overhangs use [Tesla’s published Cybertruck dimensions](https://www.tesla.com/ownersmanual/cybertruck/en_us/GUID-12A976DD-EB60-431B-AFF1-5A37E95006DB.html). The stainless steel and glass use a procedural horizon for reflections in a single rendering pass. The driving model uses a 120 Hz simulation with spring damping, traction, elevation, steering assistance around bends and arcade collision responses.

- `drive.js` handles vehicle dynamics, traffic, terrain, challenges, stunts and scoring.
- `lite.js` projects the road and scenery onto the canvas. `tools/bake.js` renders the vehicle sheets from the Three.js models offline.
- `truck.js`, `vehicles.js` and `scenery.js` build the truck, traffic, worlds, lighting and cameras.
- `game.js` handles input, menus, audio, the dashboard and local saves.
- `performance.js` caps resolution and frame rate and adapts to slow frames.

Run the simulation and performance tests from this directory with Node.js.

```sh
node --test tests/*.test.js
```

[Three.js](vendor/THREE-LICENSE.txt) is distributed under the MIT license. [Anton](fonts/Anton-OFL.txt) and [DM Sans](fonts/DMSans-OFL.txt) use the SIL Open Font License. The motor, tire, skid and impact effects were generated for this game with Sound.
