# Math Quiz Challenge

**[Play Math Quiz Challenge in your browser](https://yellatejas.github.io/myPortfolio/projects/mini-games/math-quiz-challenge/)**

Pick a difficulty and race the clock. Open [index.html](index.html) in a browser to play locally. All game files, artwork, and fonts work offline.

![Insane mode with a 60-second timer and two linear equations to solve for x.](screenshots/insane.png)

| Mode | Time per question | Challenge |
| --- | --- | --- |
| Easy | 15 seconds | Add or subtract whole numbers. |
| Hard | 25 seconds | Multiply or divide using factors from 2 to 12. |
| Insane | 60 seconds | Solve two simultaneous linear equations for the requested variable. |

## How to play

Enter a number and press **Enter** or select **Check**. In Insane mode, enter only the value of the requested variable. For example, type **9** for **x = 9**.

- **Show hint** suggests a strategy without using an attempt. Try again as long as time remains.
- **Attempts** counts numeric guesses for this question. **Solved** counts wins across all three modes until you reload.
- A correct answer starts the next question after 2.5 seconds. If time runs out, the answer appears and the game waits for **New question**.
- In Insane mode, select **Show steps** after a win or timeout to review the solution. This pauses automatic advancement. Select **New question** to continue.

| Get a hint | Score a point |
| --- | --- |
| ![A hint breaks 19 plus 2 into two additions.](screenshots/hint.png) | ![Confetti celebrates the correct answer of 21.](screenshots/solved.png) |

## Try an Insane round

Find **x** given these two equations.

```text
 x +  2y = 25
3x + 10y = 107
```

<details>
<summary>See the four steps</summary>

1. Multiply the first equation by 3 to get **3x + 6y = 75**.
2. Subtract that equation from the second. The x terms cancel, leaving **4y = 32**.
3. Divide by 4 to get **y = 8**.
4. Substitute 8 into the first equation. **x = 25 − 2 × 8 = 9**.

</details>

## How it works

The quiz uses HTML, CSS, and plain JavaScript. It builds on Word Scramble’s round timer and scoring with a new arcade layout and generated math problems.

- [index.html](index.html) defines the difficulty controls, timer, equation area, and answer form.
- [styles.css](styles.css) sets the layout, colors, and animations. The background and logo are drawn in [skyline.svg](skyline.svg) and [bolt.svg](bolt.svg). The [fonts folder](fonts/) contains Russo One and its license.
- [game.js](game.js) starts with the controls and time limits. Look for `startRound()` to follow a round, `makeQuestion()` for arithmetic, `makeSystem()` for linear equations, and `checkGuess()` for scoring.

The algebra generator picks the solution first. It scales the first equation’s coefficients and increases one coefficient by a nonzero amount. It then calculates each right-hand side from the chosen solution. This ensures elimination always leaves one variable with a nonzero coefficient, so the solution is unique.

To change the time limits, edit `roundSeconds` near the top of [game.js](game.js) and reload the page.
