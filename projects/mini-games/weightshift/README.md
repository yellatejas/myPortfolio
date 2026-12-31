# Weightshift: Kinetic Gallery

Original learning-first educational game for ages 11–18. Restore a virtual collection of kinetic sculptures by moving counterweights, with three untimed guided lessons, 12 collection exhibits, Daily Sculpture, and Free Studio. Move a selected jewel by dragging it, tapping a ruler mark, keyboard arrows, or step buttons. Locked weights cannot move. Compare the left and right effects to balance. Gold targets encourage efficient placements but there is no timer or loss penalty.

## Physics
For an ideal, horizontal, mass-balanced beam with uniform gravity, a vertical weight produces a turning effect proportional to mass times horizontal distance from the pivot. The comparison reads kg·m; actual torque is force × perpendicular lever arm in N·m. Weight at the pivot contributes zero torque; opposing torques cancel at static rotational equilibrium. The pivot provides support, and the animated tilt is illustrative, not a complete physical simulation. Mystery weight can be inferred using its effect and distance.

References: OpenStax Physics, 6.3 Rotational Motion (https://openstax.org/books/physics/pages/6-3-rotational-motion), and OpenStax College Physics 2e, 9.2 The Second Condition for Equilibrium (https://openstax.org/books/college-physics-2e/pages/9-2-the-second-condition-for-equilibrium). Explanations paraphrased.

## Implementation
Plain HTML, CSS and JavaScript. Four original generated gallery backgrounds packed in a single preloaded vertical WebP atlas, plus a gameplay-derived cover. Room changes adjust the same image position rather than fetching another file. Canvas sculpture uses a bounded adaptive foreground with full-resolution CSS backdrop, redraws during tilt and input, stops when settled/paused. Original local procedural Clockwork Gallery 36-second stereo score and cues, independent sound switches, silent-device routing opt-in where supported. Assets preload; no runtime libraries, internet APIs, accounts, trackers, location, or camera. Only bounded placement records and independent sound preferences in localStorage. Clear records in-game or clear game-specific records and audio prefs on the portfolio privacy page.

Run repository tests with `node _checks/verify.cjs`. Browser suite: `node _checks/weightshift-browser.cjs` with pinned test-only Playwright installed. Playwright browser profiles do not establish actual physical-device compatibility or independent student learning outcomes.
