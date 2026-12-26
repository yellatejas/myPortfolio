# Math Olympiad Challenge

Open [index.html](index.html) in a modern browser, or serve the portfolio as static files. All fonts, artwork, scripts and questions are local. Playing requires no installation, login or network service.

## Playing

On a shared device, choose **Settings → Play as guest** before starting. Guest progress ends when you leave guest mode or reload. **Clear history** removes completed sets. **Clear progress** also resets personal bests and the question deck. Both keep settings. When copying the game for offline play, include its sibling `shared/` folder.

Pick a school level for a timed set, or open **Practice Mode** for unlimited time and free hints. **Tutorial** includes a sample question that leaves personal bests and question history untouched.

- Solve five increasingly challenging problems. A timed question has 60 seconds and starts at 5 marks. Each hint costs 1 mark. The clock continues while hints are open.
- Choose a letter with the mouse, by touch or with A–D. Type a number or exact fraction for number entry. For example, `3/4` and `0.75` are equivalent. Use the diagram itself for shaded tiles, coordinates, clocks and number lines.
- Submit to reveal the worked solution. A miss or timeout earns zero. The next clock starts only after you advance.
- Earn Gold with 23–25, Silver with 19–22 or Bronze with 15–18. Lower scores receive Keep Practicing.
- Open **History** to revisit the last 100 completed sets and their worked solutions. Timed and practice bests are kept separately for each level. All data stays in this browser’s local storage under `math-olympiad.v1`. Private browsing, clearing site data or switching between a local file and a website can change what history is available.

## Question bank

Each school level has 40 original problem families with five cases each. A full draw cycle contains 200 distinct question IDs. Timed and practice sets share the same pool within a school level. A question counts as seen when it appears. Leaving early preserves all unseen questions.

The level files in [questions](questions/) contain the source and the exported JSON. A hosted page loads only the selected JSON file. When opened directly from disk, the page runs the same question definitions locally, avoiding file access restrictions on browser requests. Keep both formats when publishing to GitHub Pages.

### Editing questions

1. Edit the appropriate `questions/easy.js`, `questions/medium.js` or `questions/hard.js` definition. Keep existing family keys and case order stable so saved reviews still refer to the right problems.
2. A family uses `f(key, category, type, makeCase)`. The type is `choice`, `number` or `graphic`. Each case returns `q(prompt, answer, guide, visual, alternative, distractors)`. Use a vertical bar to separate three progressive hints and at least two worked steps in the guide. For multiple choice, supply three distinct distractors or let the exporter create nearby integer choices.
3. Use the helpers in [source.js](questions/source.js) for visual metadata. Keep selectable answers on the displayed grid. Coordinate answers use `(x, y)` with a space after the comma. A tile answer is the number shaded. [diagrams.js](diagrams.js) renders the interactive and solved versions.
4. Keep the five ranks balanced. If expanding the bank, add families evenly across ranks, update the rank size and test counts, and extend the separate answer key and prompt checks. Normal sets use one problem per rank, five different categories and all three answer formats. At the end of a cycle, partial sets left by earlier exits are combined using the remaining questions.
5. Regenerate the exported files and run the tests from this folder with Node.js 22 or newer.

```sh
node tools/build.cjs
node --test tests/*.cjs
```

The tests compare every JSON record with its source, check answers against a separate key, recalculate results from the numbers in the prompts, check hint and solution structure, and exercise scoring, medal thresholds, exact fractions and no-repeat draws. Review the wording and reasoning when adding or changing a problem.

## Files

- [engine.js](engine.js) handles selection, number comparison, marks and results.
- [app.js](app.js) manages the game, timer, review screens and saved state.
- [ui.js](ui.js), [diagrams.js](diagrams.js) and [styles.css](styles.css) render the menu, controls, visual exercises and feedback.
- [fonts](fonts/) includes DM Sans and Russo One with their Open Font Licenses.
