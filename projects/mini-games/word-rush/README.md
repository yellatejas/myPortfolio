# Word Rush

**[Play Word Rush in your browser](https://yellatejas.github.io/myPortfolio/projects/mini-games/word-rush/)**

Find as many synonyms or antonyms as you can in **three minutes**. There’s one clock for the game. Each question stays on screen until you answer or the game ends.

Open [index.html](index.html) in a browser to play offline. No installation or build tools are needed.

| Set up a game | Try a word |
| --- | --- |
| ![Word Rush menu with Synonym and Easy selected.](screenshots/menu.png) | ![A Hard question asks for a synonym of ephemeral.](screenshots/round.png) |

## How to play

1. Choose **Synonym** for a similar meaning or **Antonym** for the opposite. Choose a difficulty and select **Start game**.
2. Click the speaker beside the word to hear it. The game prefers a local English voice. If your browser uses an online voice, its speech service may receive the displayed word. You can skip the speaker. Choose an answer by clicking it or pressing **1–4**. You can switch modes before you answer.
3. If you need a clue, wait five seconds for an example sentence or ten seconds for the definition. The game clock keeps running.
4. A correct answer earns one point and a burst of confetti. The next word appears automatically after one second. A wrong answer turns red, the correct answer turns green, and the next word appears automatically after five seconds. The three-minute clock runs during both kinds of feedback.
5. Select **Pause** or press **P** for a break. Switching tabs also pauses the game. The circular arrow restarts the game and clears the current score.

When time runs out or you finish every word in your difficulty, check your score, accuracy, and personal best. Open **Review answers** to revisit the words, definitions, and examples. Select **Play again** to use the same settings.

| Celebrate a correct answer | Learn from a missed answer | Check your results |
| --- | --- | --- |
| ![Confetti celebrates a correct answer.](screenshots/correct.png) | ![Fleeting is the correct synonym for ephemeral. The definition and example appear below.](screenshots/feedback.png) | ![Results with score, personal best, accuracy, and an answer review.](screenshots/results.png) |

## Vocabulary

The collection includes 650 distinct words. Each one works in both Synonym and Antonym modes.

| Difficulty | Prompts | Examples |
| --- | ---: | --- |
| Easy | 215 | tiny, brave, cheerful, speedy |
| Medium | 215 | abundant, reluctant, genuine, gradual |
| Hard | 220 | ephemeral, meticulous, corroborate, circumspect |

The best score is saved by difficulty in the current browser, across both modes. If browser storage is blocked, it lasts until you close or reload the page.

## Where to start in the code

- [index.html](index.html) contains the setup screen, quiz, pause dialog, and results.
- [styles.css](styles.css) controls layout, animation, and answer colors. [book.svg](book.svg) is the mascot and [stars.svg](stars.svg) is the night sky. The [fonts folder](fonts/) contains Fredoka and its license.
- [words.js](words.js) holds the vocabulary. Each entry describes one sense of a word and provides the four choices.
- [game.js](game.js) runs the game. Follow `startGame()` to see how it shuffles the deck. Each call to `askQuestion()` removes a prompt. When the deck is empty, the game shows your results instead of repeating a word.
- In the same file, `tick()` checks the deadline and shows hints. `answer()` scores a choice once. `finishGame()` calculates accuracy and builds the review.

## Add a word

Add a row like this inside the appropriate difficulty list in [words.js](words.js).

```js
entry("tranquil", "peaceful", "chaotic", "spacious", "familiar", "Calm and free from disturbance.", "The lake was tranquil at dawn."),
```

Keep the order as prompt, synonym, antonym, two other choices, definition, and sentence. Choose words that fit the same part of speech, and check that only one choice is correct in each mode.
