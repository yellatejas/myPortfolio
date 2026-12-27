# Prism Break: three-mode crystal arcade
Original responsive arcade game. Use mouse, touch, arrows or A/D to move the paddle and Space/Launch to begin. Campaign contains 15 progressively deeper layouts with seven crystal silhouettes (circles, triangles, inverted triangles, diamonds, hexagons and asymmetric faceted prisms/shards), actual swept-disk collisions and angled deflections, moving rows, red falling bombs, temporary phase crystals, teleport portals, three-hit cores, armor, burst chains, steel obstacles and six falling bonuses (including a piercing shot). Reactor Rush is a 60-second high-score mode with smaller escalating waves, +500 points per cleared wave and automatic relaunch. Bomb Run challenges you to survive 60 seconds of targeted bomb rain that increases in frequency while you keep the ball alive. Both timed modes keep counting when a ball is docked after a miss, but pause during explicit pause or help.

## Learn first
A four-step playable, untimed tutorial teaches movement, launching and real ball collision, catching a bonus, and dodging a falling bomb with no penalties. Practice is isolated from records. How to Play remains available during gameplay. The top-right Fullscreen control uses native fullscreen where supported and a fit-to-window fallback elsewhere; exit using the same control or Escape.

## Privacy and security
Static HTML/CSS/JS and original vector art, optimized local WebP cover. No accounts, ads, PII, analytics, audio, external runtime dependencies or gameplay network. Restrictive CSP, bounded versioned local record schema (prism-break.v1, supports legacy campaign-only records), game-specific reset in game and portfolio Privacy page. Full QA and explicit owner PR approval before publishing.

## QA
Run node --test projects/mini-games/prism-break/logic.test.cjs and node _checks/verify.cjs. Pinned test-only browser workflow validates Chromium and WebKit desktop/mobile, real tutorial interactions, both challenge modes, fullscreen, help, pause and exit, isolated record deletion, zero prohibited network attempts, screenshots and catalog integration. Browser emulation is not physical device coverage.
