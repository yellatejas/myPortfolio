# Grid Courier
A local pathfinding puzzle for middle and high school students. Plan a route around obstacles, use arrows/WASD or touch buttons, and deliver the parcel to the star. Three deterministic levels. BFS computes each target and hints. Scoring rewards fewer moves; hints cost points. No accounts, storage, external APIs or dependencies.

- index.html: game UI and restrictive CSP.
- game.css: responsive layout and reduced motion handling.
- logic.js: level data, BFS, movement and scoring.
- game.js: UI interaction.
- thumbnail.svg: original vector illustration.
- logic.test.cjs: local rules tests.

Run: node --test projects/mini-games/grid-courier/logic.test.cjs. Serve with a local static HTTP server for browser validation. No personal data collected; no external assets or libraries. Dry-run candidate only; never publish before owner review and passing release gates.