# Math Quiz Challenge

**[Play Math Quiz Challenge in your browser](https://yellatejas.github.io/myPortfolio/projects/mini-games/math-quiz-challenge/)**

How many problems can you solve in one minute? Open [index.html](index.html) in a browser to play locally. All game files, artwork, and fonts work offline.

![Insane mode with a 60-second timer and two linear equations to solve for x.](screenshots/insane.png)

| Mode | Challenge |
| --- | --- |
| Easy | Add or subtract whole numbers. |
| Hard | Multiply or divide using factors from 2 to 12. |
| Insane | Solve two simultaneous linear equations for the requested variable. |

## How to play

The first round starts when you open the game. Changing difficulty starts a fresh minute with a score of zero. Enter a number and press **Enter** or select **Check**. In Insane mode, enter only the value of the requested variable. For example, type **9** for **x = 9**.

- **Show hint** suggests a strategy without using an attempt. Try again as long as time remains.
- **Attempts** counts numeric guesses for this question. **Solved** counts correct answers in the current minute.
- A correct answer earns one point. The next question appears after one second. Select **New question** to skip ahead. The same clock keeps running either way.
- In Insane mode, choose **Show steps** after a correct answer to review the solution. The clock keeps running while you read. Select **New question** to continue.
- At **0:00**, the game shows your score and the last answer. You can still review the steps in Insane mode. Select **Play again** when you're ready for another minute.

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
- [game.js](game.js) starts with the controls and round length. Look for `startRound()` to follow a round, `makeQuestion()` for arithmetic, `makeSystem()` for linear equations, and `checkGuess()` for scoring.

The algebra generator picks the solution first. It scales the first equation’s coefficients and increases one coefficient by a nonzero amount. It then calculates each right-hand side from the chosen solution. This ensures elimination always leaves one variable with a nonzero coefficient, so the solution is unique.

To change the round length, edit `roundSeconds` near the top of [game.js](game.js) and reload the page.
