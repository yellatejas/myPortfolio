# The 1% Challenge

[Play The 1% Challenge](https://yellatejas.github.io/myPortfolio/projects/mini-games/one-percent-challenge/) · [Browse all mini games](https://yellatejas.github.io/myPortfolio/projects/mini-games/)

One gold seat, 99 computer contestants and a virtual **$1,000,000** jackpot. Nova, the robot host, guides you through 15 rounds of logic, observation, wordplay, patterns, riddles and spatial reasoning.

Open [index.html](index.html) in a browser. All the game files are local. No install, server, sign-in or paid service is needed. Keep the folder together if you copy the game to a different computer.

| Meet Nova | Solve a puzzle |
| --- | --- |
| [![Start screen with Nova and the 100 seats](screenshots/stage.png)](screenshots/stage.png) | [![A visual puzzle in the 35% round](screenshots/puzzle.png)](screenshots/puzzle.png) |
| **Check your reasoning** | **Reach the jackpot** |
| [![Nova explains the correct arrow as the field shrinks](screenshots/explanation.png)](screenshots/explanation.png) | [![Confetti and the final prize breakdown](screenshots/victory.png)](screenshots/victory.png) |

## How to play

1. Choose **Start Game**. Your seat is gold. Green seats are still playing, and dim gray seats are out.
2. Nova reads the whole question, including any diagram. When he finishes, the answers unlock, the music starts and you get **30 seconds** to choose. Click, tap or press **A–D** or **1–4**. The first choice is final.
3. Read Nova’s explanation and select **Next round** when you’re ready.
4. A miss or timeout ends your run. You can see which answer was correct, how many players are left and where you placed. **Play Again** draws a new set of puzzles.
5. Answer all 15 correctly to win, even if you’re already alone. If two contestants solve the 1% question, each earns a virtual $500,000. If you’re the only winner, you get the full virtual million.

Use the pause icon or **P** for a break. Switching tabs also pauses the game. If you interrupt a reading, Nova starts the same question over. If you pause during the countdown, the music and clock resume together. The circular arrow restarts the game.

The speaker button controls Nova, the music and sound effects. Nova uses your browser’s speech engine and prefers a British male voice such as Daniel. The exact voice depends on your device. When muted or without speech support, you get a short silent reading period before the clock starts. If your browser blocks automatic music, tap **Play music** beside Nova.

## How the competition works

The levels are 90%, 80%, 70%, 60%, 50%, 45%, 40%, 35%, 30%, 25%, 20%, 15%, 10%, 5% and 1%. These are difficulty labels for the game. They are not survey results.

Each computer player gets a seat number and a random skill level that lasts for the whole game. On each round, the program compares that skill with the puzzle level. A player who can’t reason out the answer guesses among the four choices. Each active player answers independently, so the number eliminated varies.

Everyone eliminated on the same question shares the rank just below the survivors. For example, if 18 people remain after your elimination, you place 19th. All winners share first place. The prize is divided equally and displayed to the nearest cent. Your personal best is the most questions you have answered correctly in one run. It stays in this browser when local storage is available.

## Find your way around the code

| File | What it does |
| --- | --- |
| [index.html](index.html) | Defines the stage, controls, question panel and results. |
| [styles.css](styles.css) | Arranges the grid, mobile layout, countdown and animations. |
| [questions.js](questions.js) | Stores 20 puzzles at each of 15 levels. Each has four choices, an explanation and an optional diagram. |
| [simulation.js](simulation.js) | Creates contestants, simulates answers and calculates ranks and prizes. |
| [host.js](host.js) | Turns diagrams into spoken words, chooses a voice and reports when Nova finishes. |
| [Thinking Time](audio/Thinking-Time.mp3) | Plays the original 30-second instrumental during the countdown. |
| [game.js](game.js) | Handles the clock, question decks, sound, controls and screen changes. |
| [art/](art/) | Contains Nova, the gold coins, stars and stage lighting as SVGs. |
| [fonts/](fonts/) | Includes Fredoka and Russo One with their open font licenses. |

Start with the call to `menu()` at the end of [game.js](game.js). **Start Game** calls `startGame()`, which creates the field and calls `askQuestion()`. Each level draws from its own shuffled deck, and answer positions are shuffled separately. The choices stay disabled during `readQuestion()`. When the narration ends, `beginAnswering()` unlocks them and starts the clock. A choice or timeout calls `resolve()` once. After a correct answer, `advance()` starts the next round. An elimination or final win leads to `showResults()`.

## Check the game

Try pressing **A** while Nova reads. The buttons should stay locked and the clock should show 30 seconds. When the music starts, pause for a few seconds and resume. The clock should keep its remaining time. Submit a wrong answer and check the explanation, your rank and the zero prize.

With Node.js installed, run `node tests/check.mjs` in this folder to check the puzzles, narration scripts and voice preferences, simulate 1,000 competitions, and verify eliminations, ties and jackpot splits. Node.js is only used for these development checks.
