# Echo Strike

Open [index.html](index.html) in a browser or choose **Echo Strike** on the [Mini Games](../index.html) page. Everything runs locally, including the seven bots. The game needs no installation, network connection or server.

## Quick match

Choose Skyport, Red Mesa or Nightfall, then pick a bot difficulty and select **Deploy**. Blue armor marks squadmates and orange armor marks opponents. Walk over green packs to recover health and primary ammo. The minimap shows the arena, teammates, recently spotted opponents and objectives.

| Mode | Goal |
| --- | --- |
| Team Deathmatch | Reach 30 eliminations as a team of four. |
| Capture the Flag | Get three captures. Bring the orange flag back while the blue flag is home. Touch a dropped blue flag to return it. |
| Free for All | Compete with seven bots to reach 15 eliminations. |

The highest score wins when the clock runs out. Ties end in a draw. You respawn after 2.5 seconds with a short shield that ends as soon as you fire or take a flag.

## Missions

Open **Missions** to play any challenge. Each one sets the arena, difficulty and time limit. Gold markers show where to go. Your objective replaces the normal match score limit.

- **First contact** — Get six eliminations yourself.
- **Courier run** — Activate three relays in order.
- **No backup** — Get three eliminations in a single life.
- **Flag runner** — Personally capture the orange flag.
- **Hardpoint** — Spend 24 uncontested seconds in the center zone across any number of lives.
- **Blackout** — Collect three cores in any order, then reach extraction.

Every successful mission pays coins, including replays. Recruit pays 50, Regular pays 100, Veteran pays 300 and Elite pays 500. Your first clear also earns bonus XP. The game saves your career, coins, inventory, loadout, quest progress and preferences in the current browser when local storage is available.

## Armory and quests

Choose one weapon per slot in **Armory**. Each slot offers ten weapons, two each at Common, Uncommon, Epic, Legendary and Mythic rarity. Inspect an item to see its stats, price and how many coins you still need. Confirm a purchase to equip it immediately. Switching between owned weapons is free.

| Slot | Starter | How it plays |
| --- | --- | --- |
| 1 · Primary | VX-28 | One full magazine and three spare magazines per life. Green packs can restore a magazine. |
| 2 · Secondary | Pioneer | Unlimited ammunition, no reload and 8% faster movement. |
| 3 · Melee | Scout | Knives and swords deal 80–125 damage per hit at close range. Move 17% faster with a blade equipped. |

The weapon that lands the final hit determines your coins. Primary kills earn 5 coins with Common guns (1×), 10 with Uncommon (2×), 15 with Epic (3×), 25 with Legendary (5×) and 50 with Mythic (10×). Secondary and melee kills always earn 5 coins.

Quick match wins earn 45 coins. In both quick matches and missions, you also earn coins for eliminations and 20 coins per personal flag capture. Paid weapons start at 450 coins.

Open **Quests** to track eight repeatable goals and claim coin rewards. For example, earn 75 coins for 20 eliminations or 100 coins for eight melee eliminations. If you get 23 eliminations before claiming the first reward, you start the next round of that quest with three already counted.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move | W A S D |
| Look | Mouse or arrow keys |
| Fire or swing | Left mouse button or F |
| Primary, secondary, melee | 1, 2, 3 or scroll the mouse wheel |
| Aim through the sight | Hold right mouse button or E |
| Sprint | Hold Shift |
| Dash | Space |
| Reload | R |
| Scoreboard | Hold Tab |
| Pause | P or Escape |
| Sound | M |

Click the arena to capture the mouse. If the browser blocks mouse capture, drag to look or use the arrow keys. On touchscreens, use the left stick to move, swipe to look and tap a weapon at the bottom to switch. The buttons on the right control aiming, attacks, dashing and reloading.

## Development

- `arena.js` contains the fixed-step simulation, bot navigation, damage, flags and mission rules.
- `arsenal.js` defines weapons, prices, rewards, quests and loadout validation.
- `locker.js` and `armory.css` provide the Armory, Quests and weapon selector.
- `view.js` renders first-person views with Canvas 2D raycasting, cached materials, an animated squad sprite sheet and a minimap. The draw resolution adapts independently of the simulation.
- `game.js` handles input, menus, local saves, match results and synthesized sound effects.
- `art/` contains original game artwork. Font licenses are included in `fonts/`.

Run `node --test arena.test.cjs arsenal.test.cjs` from this directory to check match rules, bot navigation, every mission, all 30 weapons, purchases, rewards and save restoration.
