# Word Scramble

**[Play Word Scramble in your browser](https://yellatejas.github.io/myPortfolio/projects/mini-games/word-scramble/)** · No download or installation needed.

Can you turn **M O E L N** into a word in 15 seconds? Use every letter once and type your guess before the timer runs out.

There are **420 puzzles**, each with its own hint.

| Level | Puzzles | Letters | Time per word |
| --- | ---: | ---: | ---: |
| Easy | 210 | 5 | 15 seconds |
| Hard | 210 | 7 or 8 | 25 seconds |

## Screenshots

| 1. Get a clue | 2. Check your guess |
| :---: | :---: |
| [![Easy round with the letters M O E L N, 12 seconds left, and the hint “A sour yellow citrus fruit.”](screenshots/show-hint.png)](screenshots/show-hint.png) | [![Green tiles spell LEMON under confetti. The first guess was correct and the solved count is now one.](screenshots/correct-guess.png)](screenshots/correct-guess.png) |
| **Show hint** gives you a clue without using an attempt. | Press **Enter** to submit. A correct guess stops the clock. |

## How to play

1. [Open the game](https://yellatejas.github.io/myPortfolio/projects/mini-games/word-scramble/). The first round starts right away.
2. Choose **Easy** for five letters in 15 seconds or **Hard** for seven or eight letters in 25 seconds.
3. Type a guess and press **Enter** or click **Check**.

- **Shuffle** rearranges the same letters. **Show hint** reveals a clue. Both are free.
- **Attempts** counts nonblank guesses for the current word, including the correct guess. Capitalization and extra spaces at either end are ignored.
- The countdown starts as soon as a word appears. The bar turns red for the last five seconds. If time runs out, read the answer and click **New word** to continue.
- A correct guess stops the clock, turns the tiles green, and triggers a small confetti burst. The next puzzle starts automatically after 2.5 seconds.
- **New word** skips a puzzle or the celebration. Changing difficulty also starts a fresh round.
- **Solved** counts wins across both levels until you reload the page.

## Where to start in the code

To run your own copy offline, clone or [download the portfolio](https://github.com/yellatejas/myPortfolio/archive/refs/heads/main.zip), extract the ZIP if needed, and open `projects/mini-games/word-scramble/index.html` in a browser.

| File | What to look for |
| --- | --- |
| [index.html](index.html) | The difficulty controls, tile container, guess form, and counters. |
| [styles.css](styles.css) | The page layout, colors, tilted tiles, keyboard focus styles, and rules for narrow screens. |
| [words.js](words.js) | The answers and hints, sorted alphabetically within each difficulty. |
| [game.js](game.js) | The round data, game rules, and button actions. |
| [star.svg](star.svg) | The star illustration beside the title. |
| [screenshots/](screenshots/) | The two gameplay images shown above. |
| [fonts/](fonts/) | A local copy of Fredoka and its [SIL Open Font License](fonts/OFL.txt). |

## How the game was built

The first step was an HTML form. A form lets the player press Enter or click Check to perform the same action. CSS turns each letter into a tile and stacks the input and button when the window gets narrow. JavaScript connects the controls to the rules using event listeners.

To follow one round, start at the last line of [game.js](game.js) and trace these functions:

1. **`startRound()`** reads the selected difficulty, excludes the previous word, and picks a random answer and hint. It clears the input and resets attempts while keeping the solved total.
2. **`shuffleLetters()`** splits the answer into individual letters. Starting at the end, it swaps each letter with a randomly chosen letter at or before its position. This is called a Fisher-Yates shuffle. It tries again if the result shows the answer or repeats the previous arrangement. Each letter then gets its own HTML element.
3. **`showHint()`** shows or hides the clue and updates the button label.
4. **`checkGuess()`** stops the browser from reloading the form, trims spaces, and converts the guess to lowercase. A wrong guess lets the player try again. A match earns one point and locks the form until the next round.
5. **`updateTimer()`** measures the time left until the round deadline. Change `roundSeconds` near the top of the script to adjust the limits.
6. **`celebrate()`** animates colorful pieces of confetti. The game uses `setTimeout` to call `playNextWord()` after `nextRoundDelay` milliseconds. Players who prefer reduced motion get the same pause without the confetti or fades.

## Try a small change

In [words.js](words.js), add this entry to the `easy` list and reload the page:

```js
{ answer: "clock", hint: "It tells you the time." },
```

Use five lowercase letters for Easy or seven to eight for Hard. Write a matching clue and check that another answer doesn’t already use the same set of letters. For example, “melon” would use the same tiles as “lemon.”

## Quick manual test

Try submitting a blank guess, then a wrong guess. Attempts should read **1**. Shuffle the letters and reveal the hint. The counter should stay at **1**. Solve the word and wait for the next puzzle. Attempts should return to **0** and Solved should stay at **1**. Let the timer run out on the next word and check that the answer appears without adding a point.
