# Cybertruck: Beyond the Road

Open [index.html](index.html) in your browser. The default Lite renderer uses Canvas 2D. Three.js, fonts, models and sounds are bundled locally. No build step or server is needed. Drag the truck on the title screen or use the left and right arrow keys to inspect it.

![The stainless steel truck on the showroom turntable](preview.jpg)

## How to play

- **Adventure Mode** has 50 races across five worlds. Meet the required finish position and any listed mission to unlock the next race. Chase up to 150 stars by completing the two bonus goals in each event.
- **Infinite Rush** increases the difficulty every mile. Level 10 starts at mile nine and continues until a collision, rollover or depleted battery ends the run.
- **Tutorial** has ten interactive exercises. Each one waits for your first driving input. You can skip, restart or leave exercises in the pause menu.

## Adventure races

| World | First race | Finale |
| --- | --- | --- |
| City Highway | Harbor Sprint | Harbor Bridge |
| Arizona Desert | Red Sand Run | Red Rock Pass |
| Forest Adventure | Timberline | Pine Ridge |
| Snowy Banff | First Frost | Glacier Peak |
| Cyber City | Neon Launch | Neon Terminal |

Select a world and a race to preview its goals, distance and field size. Each world has ten races. Win the finale to open the next world. The clock and your three to five rivals start on your first driving input. Rivals have gold name tags and gold arrows on the map. A blue strip on the rear of a rival means they are using nitro. They save a charge for the final 230 metres. White vehicles are regular traffic.

Each race has a fixed finish line. In Battery Park, for example, you need to finish in the top three with more than 80% battery. Check the position display during a race. It turns green when you reach the required place. Collision limits count hits across checkpoint returns, even when your health resets.

You can retry a race to collect missing stars, and stars earned on earlier successful attempts stay yours. The race map saves your best finish and fastest successful time for each event. Older saves keep access to the first race of each previously unlocked world.

Minor hits cost health. A wreck or rollover returns you to your last checkpoint after two seconds with full health, your remaining battery and a two-second shield. The clock and rivals keep moving. If the battery runs out or you miss the required goal, retry the race. A spin can knock a rival out temporarily. Each rival awards takedown points only once per race.

## Controls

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

In Adventure and Infinite Rush, overtakes and near misses restore less nitro while boosting. Release Shift before a pass to bank more nitro, or use pickups, stunts and takedowns for a full recharge reward.

Follow the trail signs to leave the highway. The map shows the next 250 metres. Watch for red obstacles, yellow jumps, blue nitro, green battery pickups and green charging bays. Straighten out before landing a jump.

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

- `campaign.js` defines the races, objective checks, star records and unlocks. `tour.js` draws the race map and world previews.
- `rivals.js` handles racing opponents, lane choices and finish order. Opponents plan at staggered eight-per-second intervals and move on the same physics clock as the truck.
- `drive.js` handles vehicle dynamics, traffic, terrain, challenges, stunts and scoring.
- `lite.js` projects the road and scenery onto the canvas. `tools/bake.js` renders the vehicle sheets from the Three.js models offline.
- `truck.js`, `vehicles.js` and `scenery.js` build the truck, traffic, worlds, lighting and cameras.
- `game.js` handles input, menus, audio, the dashboard and local saves.
- `performance.js` caps resolution and frame rate and adapts to slow frames.

Run the simulation and performance tests from this directory with Node.js. The campaign test drives all 50 races using the normal steering, pedal, nitro and spin inputs.

```sh
node --test tests/*.test.js
```

[Three.js](vendor/THREE-LICENSE.txt) is distributed under the MIT license. [Anton](fonts/Anton-OFL.txt) and [DM Sans](fonts/DMSans-OFL.txt) use the SIL Open Font License. The motor, tire, skid and impact effects were generated for this game with Sound.
