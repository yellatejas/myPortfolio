# Summit 2048

Choose a climb. Make a 2048 tile, fight a dragon, build stacks or defuse bombs. In every mode, two matching numbers combine into their sum.

**[Play Summit 2048](https://yellatejas.github.io/myPortfolio/projects/mini-games/2048/)** · [Browse the other mini games](https://yellatejas.github.io/myPortfolio/projects/mini-games/)

To play offline, keep this folder together and double-click `index.html`. The artwork, fonts and code are included.

| Classic | Dragon Raid |
| --- | --- |
| [![Classic 2048 at sunset](screenshots/sunset.png)](screenshots/sunset.png) | [![Dragon health, hearts and a marked fire zone](screenshots/dragon.png)](screenshots/dragon.png) |
| **Tile Drop** | **Bomb Rush** |
| [![A preview of the next tile landing in a column](screenshots/meadow.png)](screenshots/meadow.png) | [![Numbered tiles carrying timed bombs](screenshots/aurora.png)](screenshots/aurora.png) |

## Choose your mode

**Classic** starts with two tiles. Use a swipe, a mouse drag, arrow keys, WASD or the on-screen arrows. A tile can merge once per slide. Each successful slide adds a new 2 or 4. Reach 2048, then keep playing for a higher score.

**Dragon Raid** gives you three hearts against a dragon with 2048 HP. Slide as in Classic. Each merge deals its value in damage. Clear the marked edge before the countdown ends or lose a heart. Fire strikes before a new 16 or 32 arrives. At half health the dragon attacks every two slides. Land the final hit to win and try to beat your fastest victory.

**Tile Drop** lets you pick where the next piece lands. Tap a column or press **1–4**. You can also aim with the left and right arrows and drop with the down arrow. Tap **Swap tiles** or press **X** to trade the current piece for the reserve. Equal neighbors merge down or left, and tiles fall into gaps. Try the first column for a chain of three merges. Make 2048 before the board fills.

**Bomb Rush** challenges you to survive as many fuses as possible. Your first successful slide starts the clock. Match a bomb tile with the same number to defuse it. A fresh bomb appears every fourth slide or when you defuse the last one. Up to three can tick at once. Each pair of defusals shortens new fuses by one second, from 15 seconds down to 7. One explosion ends your run. Your record is the number of bombs defused.

## Controls and saves

- Use **Undo** or **Z** for up to 12 turns in Classic, Dragon Raid and Tile Drop. In Bomb Rush, use **Pause** or **P** to freeze the fuses. They also pause in menus and when you leave the tab.
- Select **Modes** or press **M** to switch games. Each mode saves its own board and record in this browser. A resumed Bomb Rush waits for your next move.
- **New game** restarts the current mode and keeps its record. Open **?** for the current rules. Select the landscape name to change the theme or tile font.

## Code

[engine.js](engine.js) handles slides and merges. [puzzle.js](puzzle.js) applies the mode rules and keeps the random seed with the board for repeatable undo. [game.js](game.js) handles controls, animations, fuse timing and saves. Each move commits its final board before playing its animations, so quick inputs can finish a chain early without losing a turn.

Run `node --test` from this folder to check movement, game rules, saved boards and replays. The game itself needs only a browser.

## Artwork and fonts

The three original mountain backgrounds were created with OpenAI image generation. The logo and interface icons are drawn in SVG. The bundled [Jersey 10](fonts/Jersey10-OFL.txt) and [Space Grotesk](fonts/SpaceGrotesk-OFL.txt) fonts include their SIL Open Font Licenses. Mono uses the device’s monospaced font.
