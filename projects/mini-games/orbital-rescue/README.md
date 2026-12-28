# Orbital Rescue: Signal Lost

An original real-time arcade rescue adventure that introduces momentum, gravity, braking, resource management and risk/reward. Recover stranded crew and dock safely through twenty handcrafted sectors, three spacecraft and three difficulty settings. Each flight starts with a 30-second countdown. Sectors 13–16 have one optional pink time heart and sectors 17–20 have two; collect each once for five additional seconds (up to 40 seconds total). Replay for higher session medals and scores.

- **Steer:** WASD, arrows, on-screen direction buttons, or hold/drag in the starfield.
- **Brake:** Space or Brake. Pods require slow approach and the docking ring requires lower speed. **Boost:** Shift or Boost; it consumes fuel and raises reactor heat.
- Avoid 7–45 moving asteroid fragments per sector, multiple strong gravity wells, and pulsing thermal zones. Expert sectors add drifting rescue pods, faster debris, moving thermal fields and strategically placed time hearts. Overheat disables boost and extreme heat damages the hull. Watch gravity, the predicted coast path, fuel, hull integrity, and rescue timer. Recover supply cells or make a slow refueling stop at the station.
- The game uses original SVG and procedurally rendered Canvas; the portfolio tile is original generated artwork served locally; optional sound effects are synthesized on-device only after toggling Sound. No music, third-party assets, network calls, accounts, tracking or persistent storage.
- Desktop and touch controls, reduced-motion preference, pause on hidden tab, and session-only achievements. Use the four-corner control inside the flight instruments for game-only fullscreen. Native fullscreen targets the flight panel, with a fit-to-viewport fallback on unsupported browsers; surrounding portfolio and mission menus disappear, the 16:9 field scales without distortion, and timer, steering, brake/boost, pause/restart, sound and help remain accessible. Escape or the same control exits while preserving mission state.

## Test

From the repository root, run `node --test projects/mini-games/orbital-rescue/logic.test.cjs`. The tests verify twenty complete simulation flights, all 180 configurations, physics, resource bounds, heat, collision handling, collection, failure, scoring, exact countdown expiry and thermal hazards. GitHub Actions also runs full portfolio checks and Chromium/WebKit browser checks; do not merge until all review gates are met.
