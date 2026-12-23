# Mystery Reveal – Solve, Reveal & Guess!

**[Play Mystery Reveal in your browser](https://yellatejas.github.io/myPortfolio/projects/mini-games/mystery-reveal/)**

Can you recognize a face from just a few squares? Solve puzzles to uncover a hidden portrait, then guess the name before the two-minute countdown ends.

Open [index.html](index.html) in a browser to play. The game includes the images, scripts and font, so it works offline with no installation. Keep the folders together if you copy it to another computer.

| Pick a level | Look for clues | Check your score |
| --- | --- | --- |
| [![The level menu with Easy selected](screenshots/menu.png)](screenshots/menu.png) | [![A shape puzzle next to 19 open tiles](screenshots/round.png)](screenshots/round.png) | [![The complete portrait, a fact and a round summary](screenshots/results.png)](screenshots/results.png) |

## How to play

1. Choose a level and select **Start game**. Each round begins with all 36 tiles covered.
2. Pick an answer or type it and press Enter. You can also use keys **1–4** when you aren't typing. A correct answer opens one random tile. Misses and skips show the solution and leave the picture unchanged.
3. Watch for clues. After 6 tiles you get a category, after 12 a personal clue, and after 20 the first letter of the name.
4. Type a name in **Who is it?** and press Enter or **Guess personality** at any time. A complete first or last name is enough. For example, **Elizabeth** works for **Queen Elizabeth II**, while **Queen** or **Eliz** alone won’t count. Many nicknames work too. Capitalization, punctuation, spaces and accents do not matter.
5. A correct name wins. If you open every tile you still need to name the person. When the clock runs out, you see the full picture, the answer, a fact and your results.

Select **Pause** or press **P** outside a text box to take a break. Switching tabs also pauses the round. The circular arrow starts a fresh challenge. **Play again** keeps the level.

## Levels and puzzles

| Level | Picture pool | Sample challenges |
| --- | ---: | --- |
| Easy · Elementary school | 34 | Everyday words, addition, repeating shapes |
| Medium · Middle school | 74 | Fractions, geography, multi-step reasoning |
| Hard · High school | 81 | Algebra, advanced vocabulary, spatial transformations |

The pools overlap. The full library contains 81 different pictures. Each set of ten puzzles mixes synonyms or antonyms, fill in the blank, word scrambles, math, logic, visual patterns, matching, general knowledge, number sequences and riddles. A deck holds six sets and refills if needed.

## Scoring

| Action | Effect |
| --- | --- |
| Solve a puzzle | +10 points and one tile |
| Miss or skip a puzzle | No points or tiles |
| Guess the wrong name | Lose 5 seconds |
| Guess the right name | +100 points, plus 2 per remaining second rounded up and 5 per covered tile |

For example, identifying the picture after 19 correct answers with 56 seconds left earns 190 + 100 + 112 + 85 = **487 points**. Accuracy counts correct puzzles divided by attempted puzzles, including skips. Name guesses are separate. Time played excludes pauses and penalties. The best score across all levels stays in the current browser, or just the current session if storage is blocked.

## How the game works

The game uses plain HTML, CSS and JavaScript. Start by opening [index.html](index.html) and finding the three scripts near the top. They run in order after the HTML has loaded.

- [people.js](people.js) pairs each image with its accepted names, clues, biography, fact and framing. The image is a still portrait throughout the game.
- [puzzles.js](puzzles.js) holds the question banks and puzzle generators. In a choice row, the first answer after the question is the solution. The game shuffles the choices before displaying them.
- [game.js](game.js) starts a round after the picture loads. Follow the path from `startGame()` to `nextPuzzle()`, `submitPuzzle()` and `finish()`. The clock uses a deadline so delayed browser updates do not add extra time.
- [styles.css](styles.css) lays out the two panels, the six-by-six grid and the narrow-screen version. Only the covers fade away. The picture underneath stays still. Reduced-motion preferences turn off the transitions and confetti.

The first 20 reveals mix center and edge tiles so students see some facial details by the halfway point. The rest are shuffled together. To add another picture, put a permitted image in [portraits/](portraits/), add a profile in [people.js](people.js), and include the source, creator and license in [credits.html](credits.html).

## Art and credits

The menu illustration is [mystery.svg](mystery.svg). The star background and local Fredoka font follow the portfolio’s Word Rush theme. See the [font license](fonts/OFL.txt) and [individual picture credits](credits.html) for sources and reuse terms. The fictional characters use historical storybook illustrations.
