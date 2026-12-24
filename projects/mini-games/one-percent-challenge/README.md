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
2. You have **30 seconds** from the moment each question appears. Click, tap or press **A–D** or **1–4** to answer right away. The first choice is final.
3. Read Nova’s explanation and select **Next round** when you’re ready.
4. A miss or timeout ends your run. You can see which answer was correct, how many players are left and where you placed. **Play Again** draws a new set of puzzles.
5. Answer all 15 correctly to win, even if you’re already alone. If two contestants solve the 1% question, each earns a virtual $500,000. If you’re the only winner, you get the full virtual million.

Use the pause icon or **P** for a break. Switching tabs during a question also pauses the game. The music and clock resume where you left off. The circular arrow restarts the game.

Nova’s messages appear on screen. Background music plays continuously through questions and explanations. Use the speaker button to turn the music off or on. If your browser blocks playback, tap **Play music** beside Nova.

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
| [host.js](host.js) | Displays Nova’s messages and provides diagram descriptions for screen readers. |
| [Thinking Time](audio/Thinking-Time.mp3) | Loops the original instrumental across rounds. |
| [game.js](game.js) | Handles the clock, question decks, sound, controls and screen changes. |
| [art/](art/) | Contains Nova, the gold coins, stars and stage lighting as SVGs. |
| [fonts/](fonts/) | Includes Fredoka and Russo One with their open font licenses. |

Start with the call to `menu()` at the end of [game.js](game.js). **Start Game** calls `startGame()`, which creates the field and calls `askQuestion()`. Each level draws from its own shuffled deck, and answer positions are shuffled separately. The choices are available immediately, and `startClock()` starts the countdown. A choice or timeout calls `resolve()` once. After a correct answer, `advance()` starts the next round. An elimination or final win leads to `showResults()`.

## Check the game

Start a game and check that the clock starts at 30 seconds with all four choices available. Pause for a few seconds and resume. The clock should keep its remaining time. Answer correctly and select **Next round**. The music should continue without restarting. Submit a wrong answer and check the explanation, your rank and the zero prize.

With Node.js installed, run `node tests/check.mjs` in this folder to check the puzzles and diagram descriptions, simulate 1,000 competitions, and verify eliminations, ties and jackpot splits. Node.js is only used for these development checks.
