# Mini-Football

[Play Mini-Football](https://yellatejas.github.io/myPortfolio/projects/mini-games/mini-soccer/) · [Browse all mini games](https://yellatejas.github.io/myPortfolio/projects/mini-games/)

Play a two-minute soccer match against the computer or a friend. Choose **1v1, 2v2, 3v3 or 4v4** in Single Player or Two Player. Each side gets one extra goalkeeper who plays automatically. You control one outfield player at a time and change ends after the first minute.

To play offline, keep this folder together and double-click `index.html`. The art, fonts, sounds and scripts are included. No server, package install or account is needed.

| Choose a mode | Play a match |
| --- | --- |
| [![Main menu with a player volleying a ball](screenshots/menu.png)](screenshots/menu.png) | [![Brazil playing Argentina on the pitch](screenshots/match.png)](screenshots/match.png) |
| **Learn to dribble** | **Follow the knockout draw** |
| [![Training cones and three numbered targets](screenshots/training.png)](screenshots/training.png) | [![Eight-country tournament bracket](screenshots/world-cup.png)](screenshots/world-cup.png) |

## First match

1. Choose **Tutorial** to practice moving, dribbling, passing, shooting, sprinting, tackling and switching. Complete each task to move on automatically. Replay, skip or exit at any time. The last exercise is a 30-second match against Easy AI.
2. Choose **Single Player** or **Two Player**, then [pick your countries and team size](screenshots/teams.png). The visiting team wears a change strip if the jerseys look alike. When playing the computer, Easy gives you more space, Medium plays a balanced game and Hard reacts quickly to passing lanes.
3. Follow the lime triangle. Player 1 attacks right in the first half, then left in the second. Player 2 has a blue marker and attacks the other way. The clock stops for goals, restarts and halftime.
4. At full time, compare shots, completed passes and possession. **World Cup** is always 3v3 plus a goalkeeper on each side. Beat three opponents in a row to win the trophy. A tied knockout match goes to golden goal. The next goal wins. Other matches can end in a draw.

## Controls

| Action | Solo or Player 1 | Player 2 |
| --- | --- | --- |
| Move and dribble | W A S D | Arrow keys |
| Shoot | Hold Space, then release | Hold Enter, then release |
| Pass | E | L |
| Switch player | Q | O |
| Sprint | Left Shift | Right Shift |
| Tackle | F | K |
| Pause or resume | P or Escape | P or Escape |
| View controls | C | C |

Solo players can also use the arrow keys and either Shift key. On a touchscreen, use the stick and action buttons for solo matches, the tutorial and the Cup. Two Player uses one shared keyboard.

- **Pass into space.** Aim toward a teammate while passing. Control follows the receiver. Without a direction, the game looks for a teammate in an open lane. In 1v1, Pass sends the ball back to your keeper for a return pass. You stay in control of the striker.
- **Pick a corner.** Aim up or down as you release Shoot. The power bar fills in 0.72 seconds. Try passing out wide before shooting.
- **Time your challenge.** Get close before tackling. A missed lunge takes a moment to recover from. Let go of Sprint to restore stamina.
- **Watch the lines.** Sideline exits lead to kick-ins. A ball over the end line leads to a goal kick or corner. Keepers make their own saves and distributions. The game uses simplified rules without fouls or offside.

## How the code works

| File | Where to start |
| --- | --- |
| [index.html](index.html) | Defines the menus, scoreboard, training instructions and canvas. |
| [styles.css](styles.css) | Handles the sports poster design, layouts, buttons and animations. |
| [football.js](football.js) | Stores the countries and their game ratings. `Match.tick()` advances the clock, moves players and resolves collisions. `plan()` and `planKeeper()` decide where the computer players go. |
| [stadium.js](stadium.js) | Draws the stadium once, then draws moving players, training targets, the ball and celebrations each frame. |
| [game.js](game.js) | Connects keys, touch input, match audio, lessons, the tournament and results. `frame()` runs the simulation at 120 small steps per second. |
| [tests/check.mjs](tests/check.mjs) | Checks the eight lessons, goals, keeper saves, ball physics, team colors, extra time and 12 full matches across all team sizes and AI levels. |

For a first experiment, look at the `levels` array near the top of [football.js](football.js). Raising the Easy reaction time makes defenders wait longer between decisions. Save, then reload the page. If you have Node.js installed, run `node tests/check.mjs` from this folder to check the simulation.

## Credits

The menu uses an [original AI-generated illustration](art/README.md) and a custom [shield](art/crest.svg). The match graphics and national flags are drawn in code. Crowd ambience, the goal celebration, the referee whistle and the ball strike are original generated sound effects. The team ratings are game design choices. [Anton](fonts/Anton-OFL.txt) and [DM Sans](fonts/DMSans-OFL.txt) are bundled under their open font licenses.
