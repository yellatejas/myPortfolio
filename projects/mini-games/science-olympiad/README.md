# Science Olympiad Challenge

Open [index.html](index.html) in a current browser, or serve the portfolio on GitHub Pages. The game includes its question bank, fonts and illustrations. No account, build step or external service is needed to play.

## Start exploring

On a shared device, choose **Settings → Play as guest** before starting. Guest progress ends when you leave guest mode or reload. **Clear history** removes completed sets. **Clear progress** also resets personal bests and the question deck. Both keep settings. When copying the game for offline play, include its sibling `shared/` folder.

- **Tutorial** gives you a practice drive with a rover. The sample leaves your records untouched.
- **Easy, Medium and Hard** offer elementary, middle school and high school challenges. Each set starts with an observation and builds toward a virtual experiment.
- **Practice Mode** removes the time limit and hint costs.
- **Virtual Science Lab** gives you eight instruments per level with no timer or score. In the Moon tracker, turn on eclipse alignment and compare steps 0 and 4. In the middle school Circuit builder, switch the setup from a lamp to a coil, close the circuit and vary the voltage.
- **History** lets you revisit completed sets and their worked solutions. **Settings** controls chimes, motion and text size.

Use the mouse, touch or keyboard. Select answers with **1–4**, pick diagram markers with **A–E**, and enter an exact decimal or fraction for number questions. Select a bar to read its measurement. Drag labels into slots or select a label and then its destination. A filled slot can be cleared. Use the slider or the **−** and **+** buttons to set an experiment. **Enter** submits a number and **Escape** leaves the current screen.

## Scoring and progress

Each timed question starts at 5 marks and lasts 60 seconds. Each of the three hints costs 1 mark and the clock keeps running. An incorrect answer or timeout earns zero. Once a solution appears, you can replay the illustration and read the explanation for as long as you like.

| Marks out of 25 | Award |
| --- | --- |
| 23–25 | Gold Scientist |
| 19–22 | Silver Scientist |
| 15–18 | Bronze Scientist |
| 0–14 | Scientist in Training |

The results compare average marks by subject within the set. The game saves preferences, the remaining questions for each school level, personal bests and the 100 most recent completed sets in this browser under `science-olympiad.v1`. Timed and practice scores have separate records. They share a question pool for each school level. A question counts as attempted when displayed. Leaving early keeps unseen questions available. Clearing browser data resets these records. A local file and a published site have separate storage.

## Editing the game

There are 200 question IDs per level, arranged in 40 families of five cases each. Each case has a prompt, category, rank, input type, answer, choices where applicable, three hints, explanation steps, a fact, an application and a visual configuration. The same underlying scene can support several different investigations.

1. Edit the relevant source in [questions](questions/). Use `plates.js` for identification, missing steps, matching and ordering, `field.js` for observations and predictions, `charts.js` for numerical problems and `instruments.js` for experiments. The shared builders are in [source.js](questions/source.js). Keep existing IDs stable for saved reviews.
2. For a new diagram, use the 400 × 250 coordinate system in [draw.js](draw.js) and [plates.js](plates.js). The diagram positions and their teaching clues belong together in the corresponding question definition. [diagrams.js](diagrams.js) also renders the charts and observation tables.
3. For a new instrument, add the measurement rule to [science.js](science.js), the visual to [experiments.js](experiments.js) and its key to `labSymbols` in [app.js](app.js). Check that one control setting satisfies the entire prompt. The challenge, replay and free lab use the same rules.
4. [engine.js](engine.js) shuffles complete sets across five different subjects and selects one identification, one observation, one graph, one matching or ordering task and one experiment. It sorts by rank and recombines leftover questions after early exits. When expanding the bank, keep families balanced across these groups and update the checks in [tests](tests/).
5. Regenerate the JSON and run the tests from this folder using Node.js.

```sh
node tools/build.cjs
node --test tests/*.cjs
```

Publish the whole folder with the portfolio. A hosted page fetches only the JSON file for the chosen level. A local file runs the same source definitions directly to avoid browser restrictions on local JSON requests. The tests compare these paths, recalculate answers from data, check the controls and diagrams, and exercise scoring, deadlines and question selection.

## Science notes and further reading

The datasets are teaching examples. Distances, colors, time scales, field lines and particle motion are schematic. Use the labeled values when making calculations. The models isolate a small number of variables, such as a steady current in a constant resistance or a falling object in a vacuum.

- Compare the Moon tracker with NASA’s guides to [lunar phases](https://science.nasa.gov/moon/moon-phases/) and [eclipse alignment](https://science.nasa.gov/eclipses/types/). The orbital clock models a circular orbit around a Sun-mass star using [Kepler’s laws](https://openstax.org/books/university-physics-volume-1/pages/13-5-keplers-laws-of-planetary-motion). NASA’s [black hole anatomy](https://science.nasa.gov/universe/black-holes/anatomy/) explains the features in the accretion disk diagram.
- The USGS explains the pathways in the [water cycle](https://www.usgs.gov/water-science-school/water-cycle) and the distinction between an earthquake’s [focus and epicenter](https://www.usgs.gov/programs/earthquake-hazards/science-earthquakes). The arrival-time challenge uses constant speeds for each wave type.
- The plant diagrams draw on the organization of [eukaryotic cells](https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells) and [photosynthesis](https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis). The inheritance model uses [complete dominance](https://openstax.org/books/biology-2e/pages/12-2-characteristics-and-traits) and shows expected counts.
- The Circuit builder uses [Ohm’s law](https://openstax.org/books/university-physics-volume-2/pages/9-4-ohms-law). The heat calculations assume [constant specific heat without a phase change](https://openstax.org/books/university-physics-volume-2/pages/1-4-heat-transfer-specific-heat-and-calorimetry).
- The piston uses an [ideal gas](https://openstax.org/books/chemistry-2e/pages/9-2-relating-pressure-volume-amount-and-temperature-the-ideal-gas-law) at fixed temperature. The acidity scale uses the dilute-solution approximation for [pH and pOH at 25 °C](https://openstax.org/books/chemistry-2e/pages/14-2-ph-and-poh).

The portfolio’s Math Olympiad game supplied the visual theme, trophy and sky. See the [artwork notes and generation prompt](art/README.md) for the custom menu exhibits. DM Sans and Russo One are bundled with their [Open Font Licenses](fonts/).
